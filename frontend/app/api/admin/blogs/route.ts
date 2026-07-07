import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const adminSupabase = supabaseServiceRoleKey
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false },
    })
  : null;

async function getAuthenticatedUser(request: Request) {
  // Prefer the access token sent in the Authorization header (most reliable),
  // and fall back to reading the session from cookies.
  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';

  if (bearerToken) {
    const tokenClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });
    const { data, error } = await tokenClient.auth.getUser(bearerToken);
    if (!error && data.user) {
      return data.user;
    }
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // No-op for API auth flow.
      },
    },
  });

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  return data.user;
}

async function verifyAdminUser(request: Request) {
  if (!supabaseServiceRoleKey) {
    return null;
  }

  const user = await getAuthenticatedUser(request);
  if (!user) {
    return null;
  }

  const adminSupabase = createClient(supabaseUrl, supabaseServiceRoleKey);
  const { data: profile, error } = await adminSupabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (error || !profile || profile.role !== 'admin') {
    return null;
  }

  return user;
}

export async function POST(request: Request) {
  console.log('[admin/blogs] POST start', {
    serviceRoleKeyPresent: Boolean(supabaseServiceRoleKey),
    serviceRoleKeyLoaded: Boolean(supabaseServiceRoleKey?.length),
    supabaseUrl: supabaseUrl,
  });

  if (!supabaseServiceRoleKey || !adminSupabase) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY is not configured on the server.' },
      { status: 500 }
    );
  }

  const adminUser = await verifyAdminUser(request);
  console.log('[admin/blogs] verifyAdminUser result', { adminUserId: adminUser?.id ?? null });
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let payload;

  try {
    payload = await request.json();
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const { data, error } = await adminSupabase.from('blogs').insert([payload]).select().single();

  if (error) {
    const errorPayload = {
      error: error.message || 'Failed to create blog',
      details: error.details || null,
      hint: error.hint || null,
      code: error.code || null,
    };
    console.error('[admin/blogs] insert failed', errorPayload);
    return NextResponse.json(errorPayload, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
