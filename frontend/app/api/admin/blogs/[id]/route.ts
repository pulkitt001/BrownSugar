import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/admin-auth';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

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

  const adminUser = await verifyAdminRequest(request);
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

  const adminUser = await verifyAdminRequest(request);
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
