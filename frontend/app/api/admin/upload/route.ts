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
  let targetBucket = BLOG_IMAGE_BUCKET;
  try {
    const formData = await request.formData();
    const candidate = formData.get('file');
    if (candidate instanceof File) {
      file = candidate;
    }
    const bucketParam = formData.get('bucket')?.toString()?.trim();
    if (bucketParam === 'concerns' || bucketParam === 'blog_images' || bucketParam === 'products') {
      targetBucket = bucketParam;
    }
  } catch (error) {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  // 🔹 File Security Checks (MIME whitelist, extension whitelist, 5MB limit)
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: 'File size exceeds maximum allowed limit of 5MB.' },
      { status: 400 }
    );
  }

  const ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
  ];
  const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'];

  const rawExt = (file.name.split('.').pop() || '').toLowerCase().trim();
  const fileMime = (file.type || '').toLowerCase().trim();

  if (!ALLOWED_EXTENSIONS.includes(rawExt) || (fileMime && !ALLOWED_MIME_TYPES.includes(fileMime))) {
    return NextResponse.json(
      { error: 'Invalid file format. Only JPEG, PNG, WEBP, GIF, and AVIF images are permitted.' },
      { status: 400 }
    );
  }

  const fileExt = rawExt;
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

  const adminSupabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { persistSession: false },
  });

  const arrayBuffer = await file.arrayBuffer();
  const { error: uploadError } = await adminSupabase.storage
    .from(targetBucket)
    .upload(fileName, arrayBuffer, {
      contentType: file.type || 'image/jpeg',
      upsert: false,
    });

  if (uploadError) {
    const message = uploadError.message?.includes('Bucket not found')
      ? `Supabase storage bucket "${targetBucket}" not found. Please create it in Supabase Storage.`
      : uploadError.message || 'Failed to upload image';
    console.error('[admin/upload] upload failed', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const { data } = adminSupabase.storage.from(targetBucket).getPublicUrl(fileName);
  if (!data?.publicUrl) {
    return NextResponse.json({ error: 'Unable to get public URL for uploaded image.' }, { status: 500 });
  }

  return NextResponse.json({ url: data.publicUrl }, { status: 201 });
}

