import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

const BLOG_IMAGE_BUCKET = 'blog_images';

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

  let file: File | null = null;
  try {
    const formData = await request.formData();
    const candidate = formData.get('file');
    if (candidate instanceof File) {
      file = candidate;
    }
  } catch (error) {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

  const adminSupabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { persistSession: false },
  });

  const arrayBuffer = await file.arrayBuffer();
  const { error: uploadError } = await adminSupabase.storage
    .from(BLOG_IMAGE_BUCKET)
    .upload(fileName, arrayBuffer, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });

  if (uploadError) {
    const message = uploadError.message?.includes('Bucket not found')
      ? `Supabase storage bucket "${BLOG_IMAGE_BUCKET}" not found. Please create it in Supabase Storage.`
      : uploadError.message || 'Failed to upload image';
    console.error('[admin/upload] upload failed', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const { data } = adminSupabase.storage.from(BLOG_IMAGE_BUCKET).getPublicUrl(fileName);
  if (!data?.publicUrl) {
    return NextResponse.json({ error: 'Unable to get public URL for uploaded image.' }, { status: 500 });
  }

  return NextResponse.json({ url: data.publicUrl }, { status: 201 });
}
