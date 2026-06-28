import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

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

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  console.log('[admin/blogs/[id]] PATCH start', {
    serviceRoleKeyPresent: Boolean(supabaseServiceRoleKey),
    serviceRoleKeyLoaded: Boolean(supabaseServiceRoleKey?.length),
    blogId: id,
  });

  if (!supabaseServiceRoleKey) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY is not configured on the server.' },
      { status: 500 }
    );
  }

  const adminUser = await verifyAdminUser(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let payload;

  try {
    payload = await request.json();
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const adminSupabase = createClient(supabaseUrl, supabaseServiceRoleKey);
  const { data, error } = await adminSupabase
    .from('blogs')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message || 'Failed to update blog' }, { status: 500 });
  }

  return NextResponse.json(data, { status: 200 });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  console.log('[admin/blogs/[id]] DELETE start', {
    serviceRoleKeyPresent: Boolean(supabaseServiceRoleKey),
    serviceRoleKeyLoaded: Boolean(supabaseServiceRoleKey?.length),
    blogId: id,
  });

  if (!supabaseServiceRoleKey) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY is not configured on the server.' },
      { status: 500 }
    );
  }

  const adminUser = await verifyAdminUser(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const adminSupabase = createClient(supabaseUrl, supabaseServiceRoleKey);
  const { data, error } = await adminSupabase
    .from('blogs')
    .delete()
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message || 'Failed to delete blog' }, { status: 500 });
  }

  return NextResponse.json(data, { status: 200 });
}
