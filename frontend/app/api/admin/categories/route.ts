import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase';

const CATEGORY_IMAGE_BUCKET = 'concerns';

// Fast in-memory cache for categories list (30s TTL)
let cachedCategories: { data: any; expiresAt: number } | null = null;

// 🔹 GET: List categories or fetch single category by id
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  // Return cached categories for instant 0ms responses
  if (!id && cachedCategories && cachedCategories.expiresAt > Date.now()) {
    return NextResponse.json(cachedCategories.data);
  }

  const adminSupabase = createAdminClient();

  if (id) {
    const { data, error } = await adminSupabase
      .from('categories')
      .select('id, name, image_url, product_ids, created_at')
      .eq('id', id)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ category: data });
  }

  const { data, error } = await adminSupabase
    .from('categories')
    .select('id, name, image_url, product_ids, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const responsePayload = { categories: data || [] };
  cachedCategories = { data: responsePayload, expiresAt: Date.now() + 5 * 60 * 1000 };

  return NextResponse.json(responsePayload);
}

// 🔹 POST: Create new category
export async function POST(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, image_url = '', product_ids = [] } = body;

    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    const { data, error } = await adminSupabase
      .from('categories')
      .insert([
        {
          name: String(name).trim(),
          image_url: image_url ? String(image_url).trim() : '',
          product_ids: Array.isArray(product_ids) ? product_ids : [],
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    cachedCategories = null; // Invalidate cache
    return NextResponse.json({ success: true, category: data }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

// 🔹 PUT: Update category
export async function PUT(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, name, image_url, product_ids } = body;

    if (!id) {
      return NextResponse.json({ error: 'Category ID is required for updating.' }, { status: 400 });
    }

    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    const updatePayload: Record<string, any> = {
      name: String(name).trim(),
      image_url: image_url !== undefined ? String(image_url).trim() : '',
      product_ids: Array.isArray(product_ids) ? product_ids : [],
    };

    const { data, error } = await adminSupabase
      .from('categories')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    cachedCategories = null; // Invalidate cache
    return NextResponse.json({ success: true, category: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

// 🔹 DELETE: Delete category
export async function DELETE(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
  }

  try {
    let id: string | null = null;
    const { searchParams } = new URL(request.url);
    id = searchParams.get('id');

    if (!id) {
      const body = await request.json().catch(() => ({}));
      id = body?.id || null;
    }

    if (!id) {
      return NextResponse.json({ error: 'Category ID is required for deletion.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // Fetch existing category to get image_url for cleanup
    const { data: existing } = await adminSupabase
      .from('categories')
      .select('image_url')
      .eq('id', id)
      .single();

    const { error: deleteError } = await adminSupabase
      .from('categories')
      .delete()
      .eq('id', id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 400 });
    }

    // Best-effort cleanup of associated image file if hosted in concerns bucket
    if (existing?.image_url && existing.image_url.includes(CATEGORY_IMAGE_BUCKET)) {
      const fileName = existing.image_url.split('/').pop();
      if (fileName) {
        await adminSupabase.storage.from(CATEGORY_IMAGE_BUCKET).remove([fileName]).catch(() => null);
      }
    }

    cachedCategories = null; // Invalidate cache
    return NextResponse.json({ success: true, message: 'Category deleted successfully.' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
