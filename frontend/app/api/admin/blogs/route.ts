import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/admin-auth';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const adminSupabase = supabaseServiceRoleKey
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false },
    })
  : null;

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

  const adminUser = await verifyAdminRequest(request);
  console.log('[admin/blogs] verifyAdminRequest result', { adminUserId: adminUser?.id ?? null });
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
