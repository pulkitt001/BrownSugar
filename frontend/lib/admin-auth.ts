import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createAdminClient } from '@/lib/supabase';

// In-memory cache for admin role status to ensure instantaneous 0ms loading time on subsequent navigations
const adminCache = new Map<string, { isAdmin: boolean; email?: string; expiresAt: number }>();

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

function parseAuthTokenValue(cookieVal: string): { id: string; email?: string } | null {
  if (!cookieVal) return null;
  try {
    let cleanVal = cookieVal;
    if (cleanVal.startsWith('base64-')) {
      cleanVal = Buffer.from(cleanVal.slice(7), 'base64').toString('utf8');
    } else if (cleanVal.startsWith('base64url-')) {
      cleanVal = Buffer.from(cleanVal.slice(10), 'base64url').toString('utf8');
    }

    let parsed: any;
    try {
      parsed = JSON.parse(cleanVal);
    } catch {
      // If not JSON, it might directly be a JWT string
      const payload = decodeJwt(cleanVal);
      if (payload?.sub && (!payload.exp || payload.exp * 1000 > Date.now())) {
        return { id: payload.sub, email: payload.email };
      }
      return null;
    }

    // Case: parsed object is an array [access_token, refresh_token, ...]
    if (Array.isArray(parsed) && typeof parsed[0] === 'string') {
      const payload = decodeJwt(parsed[0]);
      if (payload?.sub && (!payload.exp || payload.exp * 1000 > Date.now())) {
        return { id: payload.sub, email: payload.email };
      }
    }

    // Case: parsed.access_token
    if (parsed?.access_token) {
      const payload = decodeJwt(parsed.access_token);
      if (payload?.sub && (!payload.exp || payload.exp * 1000 > Date.now())) {
        return { id: payload.sub, email: payload.email || parsed?.user?.email };
      }
    }

    // Case: parsed.user
    if (parsed?.user?.id) {
      return { id: parsed.user.id, email: parsed.user.email };
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export async function extractUserFromCookies(cookieStoreParam?: any): Promise<{ id: string; email?: string } | null> {
  try {
    const cookieStore = cookieStoreParam || (await cookies());
    const allCookies = cookieStore.getAll();

    // 1. Try finding all sb-*-auth-token cookies (both chunked and single)
    const authCookies = allCookies.filter(
      (c: any) => c.name.startsWith('sb-') && c.name.includes('-auth-token') && !c.name.includes('code-verifier')
    );

    if (authCookies.length > 0) {
      let combinedVal = '';
      const hasChunkSuffix = authCookies.some((c: any) => /\.\d+$/.test(c.name));
      if (hasChunkSuffix) {
        // Sort numerically by chunk index (.0, .1, .2, etc.)
        authCookies.sort((a: any, b: any) => {
          const idxA = parseInt(a.name.split('.').pop() || '0', 10);
          const idxB = parseInt(b.name.split('.').pop() || '0', 10);
          return idxA - idxB;
        });
        combinedVal = authCookies.map((c: any) => c.value).join('');
      } else {
        combinedVal = authCookies[0].value;
      }

      const userFromVal = parseAuthTokenValue(combinedVal);
      if (userFromVal) return userFromVal;
    }

    // 2. Try generic cookie names: sb-access-token, supabase-auth-token
    const altCookie = allCookies.find((c: any) => c.name === 'sb-access-token' || c.name === 'supabase-auth-token');
    if (altCookie) {
      const userFromVal = parseAuthTokenValue(altCookie.value);
      if (userFromVal) return userFromVal;
    }

    // 3. Fallback to @supabase/ssr createServerClient
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jweurbexkqithdczftuz.supabase.co';
    const supabaseAnonKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3ZXVyYmV4a3FpdGhkY3pmdHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzMDIzNzIsImV4cCI6MjA4Mzg3ODM3Mn0.w5wdjsBK7iC6XCrO3a4cg-Hbu9lRFrlACta_KeP1MKg';

    const ssrClient = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {},
      },
    });

    const {
      data: { user },
    } = await ssrClient.auth.getUser();

    if (user?.id) {
      return { id: user.id, email: user.email };
    }
  } catch (err) {
    console.error('[admin-auth] extractUserFromCookies error:', err);
  }
  return null;
}

/**
 * Checks whether the user has role === 'admin' strictly in the profiles table in Supabase.
 * Uses in-memory caching to eliminate repeated slow DB queries and make navigation instantaneous.
 */
async function checkAdminRole(userId: string, userEmail?: string): Promise<{ id: string; email?: string } | null> {
  // 1. FAST PATH: Check memory cache for instant 0ms response
  const cached = adminCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.isAdmin ? { id: userId, email: cached.email || userEmail } : null;
  }

  // 2. Query 'profiles' table directly in Supabase using the Service Role Key
  try {
    const adminSupabase = createAdminClient();
    const { data: profile, error } = await adminSupabase
      .from('profiles')
      .select('id, role, email')
      .eq('id', userId)
      .single();

    if (!error && profile) {
      const isAdmin = profile.role === 'admin';
      const effectiveEmail = profile.email || userEmail;

      // Cache admin role status: 5 minutes for confirmed admins, 30 seconds for non-admins
      adminCache.set(userId, {
        isAdmin,
        email: effectiveEmail,
        expiresAt: Date.now() + (isAdmin ? 5 * 60 * 1000 : 30 * 1000),
      });

      if (isAdmin) {
        return { id: userId, email: effectiveEmail };
      }
    } else {
      // If profile not found or query error, cache briefly to prevent hammering
      adminCache.set(userId, {
        isAdmin: false,
        expiresAt: Date.now() + 15 * 1000,
      });
    }
  } catch (err) {
    console.error('[admin-auth] checkAdminRole DB error:', err);
  }

  return null;
}

/**
 * Fast admin verification helper for API routes:
 * 1. Checks Bearer token or session cookies.
 * 2. Checks memory cache or queries 'profiles' table for role === 'admin'.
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

  // 2. Try parsing from request cookie header
  if (!userId) {
    const cookieHeader = request.headers.get('cookie') || '';
    if (cookieHeader) {
      const cookieMap = new Map<string, string>();
      cookieHeader.split(';').forEach((c) => {
        const [k, ...v] = c.trim().split('=');
        if (k) cookieMap.set(k, decodeURIComponent(v.join('=')));
      });

      const fakeCookieStore = {
        getAll: () => Array.from(cookieMap.entries()).map(([name, value]) => ({ name, value })),
        get: (name: string) => {
          const val = cookieMap.get(name);
          return val ? { name, value: val } : undefined;
        },
      };

      const cookieUser = await extractUserFromCookies(fakeCookieStore);
      if (cookieUser) {
        userId = cookieUser.id;
        userEmail = cookieUser.email;
      }
    }
  }

  // 3. Fallback to Next.js cookies()
  if (!userId) {
    try {
      const cookieUser = await extractUserFromCookies();
      if (cookieUser) {
        userId = cookieUser.id;
        userEmail = cookieUser.email;
      }
    } catch {
      // not in server component context
    }
  }

  if (!userId) {
    return null;
  }

  return checkAdminRole(userId, userEmail);
}

/**
 * Fast admin verification helper for Server Component layouts (layout.tsx)
 * Validates session cookies and verifies role === 'admin' in profiles table with 0ms memory cache.
 */
export async function verifyAdminSession(): Promise<{ id: string; email?: string } | null> {
  const cookieUser = await extractUserFromCookies();
  if (!cookieUser) {
    return null;
  }
  return checkAdminRole(cookieUser.id, cookieUser.email);
}
