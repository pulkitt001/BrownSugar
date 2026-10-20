import { cookies } from 'next/headers';
import { createAdminClient } from '@/lib/supabase';

// In-memory cache for admin verification (5 minutes TTL) to prevent repeated slow network roundtrips
const adminCache = new Map<string, { isAdmin: boolean; expiresAt: number }>();

function decodeJwt(token: string): { sub?: string; email?: string; exp?: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return payload;
  } catch {
    return null;
  }
}

/**
 * Fast admin verification helper for API routes:
 * 1. Checks Bearer token or session cookies without slow external auth calls.
 * 2. Checks in-memory cache for admin role status (0ms latency).
 * 3. Fallback to single direct query with Service Role Key.
 */
export async function verifyAdminRequest(request: Request): Promise<{ id: string; email?: string } | null> {
  let userId: string | null = null;
  let userEmail: string | undefined = undefined;

  // 1. Try Authorization header Bearer token (JWT)
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    const payload = decodeJwt(token);
    if (payload?.sub) {
      if (!payload.exp || payload.exp * 1000 > Date.now()) {
        userId = payload.sub;
        userEmail = payload.email;
      }
    }
  }

  // 2. If no valid Bearer token, inspect cookies directly
  if (!userId) {
    const cookieUser = await extractUserFromCookies();
    if (cookieUser) {
      userId = cookieUser.id;
      userEmail = cookieUser.email;
    }
  }

  if (!userId) {
    return null;
  }

  return checkAdminRole(userId, userEmail);
}

/**
 * Fast admin verification helper for Server Component layouts (layout.tsx)
 */
export async function verifyAdminSession(): Promise<{ id: string; email?: string } | null> {
  const cookieUser = await extractUserFromCookies();
  if (!cookieUser) {
    return null;
  }
  return checkAdminRole(cookieUser.id, cookieUser.email);
}

async function extractUserFromCookies(): Promise<{ id: string; email?: string } | null> {
  try {
    const cookieStore = await cookies();
    const allCookies = cookieStore.getAll();

    // Find Supabase auth token cookie (sb-*-auth-token or sb-*-auth-token.0)
    const authCookie = allCookies.find((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'));
    if (!authCookie) {
      return null;
    }

    let cookieVal = authCookie.value;
    if (authCookie.name.endsWith('.0')) {
      const prefix = authCookie.name.slice(0, -2);
      const chunks = allCookies
        .filter((c) => c.name.startsWith(prefix))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((c) => c.value);
      cookieVal = chunks.join('');
    }

    try {
      let parsed: any;
      if (cookieVal.startsWith('base64-')) {
        parsed = JSON.parse(Buffer.from(cookieVal.slice(7), 'base64').toString('utf8'));
      } else {
        parsed = JSON.parse(cookieVal);
      }

      if (parsed?.access_token) {
        const payload = decodeJwt(parsed.access_token);
        if (payload?.sub && (!payload.exp || payload.exp * 1000 > Date.now())) {
          return { id: payload.sub, email: payload.email };
        }
      } else if (parsed?.user?.id) {
        return { id: parsed.user.id, email: parsed.user.email };
      }
    } catch {
      // Fallback
    }
  } catch {
    // Cookie error
  }
  return null;
}

async function checkAdminRole(userId: string, userEmail?: string): Promise<{ id: string; email?: string } | null> {
  // Check memory cache for admin status (INSTANT 0ms response!)
  const cached = adminCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.isAdmin ? { id: userId, email: userEmail } : null;
  }

  try {
    const adminSupabase = createAdminClient();

    const { data: profile, error } = await adminSupabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      return null;
    }

    const isAdmin = profile.role === 'admin';
    adminCache.set(userId, { isAdmin, expiresAt: Date.now() + 5 * 60 * 1000 });

    return isAdmin ? { id: userId, email: userEmail } : null;
  } catch (err) {
    console.error('Failed to verify admin role from DB:', err);
    return null;
  }
}
