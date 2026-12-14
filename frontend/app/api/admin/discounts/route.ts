import { NextResponse } from 'next/server';
import { DEFAULT_DISCOUNT_TIERS, invalidatePublicDiscountsCache } from '@/app/api/discounts/route';
import { verifyAdminRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase';

// Fast in-memory cache for discount list (30s TTL)
let cachedDiscounts: { data: any; expiresAt: number } | null = null;

// 🔹 GET: List all discounts for admin panel
export async function GET(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Return cached discounts list for instant 0ms response
    if (!id && cachedDiscounts && cachedDiscounts.expiresAt > Date.now()) {
      return NextResponse.json(cachedDiscounts.data);
    }

    const adminSupabase = createAdminClient();

    if (id) {
      const { data, error } = await adminSupabase
        .from('discounts')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      return NextResponse.json({ discount: data });
    }

    const { data, error } = await adminSupabase
      .from('discounts')
      .select('*')
      .order('min_purchase_amount', { ascending: true });

    if (error) {
      // Return default tiers if table not created yet
      return NextResponse.json({
        discounts: DEFAULT_DISCOUNT_TIERS,
        tableCreated: false,
        error: error.message,
      });
    }

    const responsePayload = {
      discounts: data || [],
      tableCreated: true,
    };
    cachedDiscounts = { data: responsePayload, expiresAt: Date.now() + 5 * 60 * 1000 };

    return NextResponse.json(responsePayload);
  } catch (err: any) {
    console.error('[admin/discounts] GET error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

// 🔹 POST: Create new discount rule
export async function POST(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      name,
      description = '',
      discount_type = 'percentage',
      discount_value,
      min_purchase_amount = 0,
      applies_to = 'all',
      product_ids = [],
      coupon_code = null,
      first_order_only = false,
      is_active = true,
      display_type = 'both',
      priority = 0,
    } = body;

    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: 'Discount name is required.' }, { status: 400 });
    }

    const parsedVal = parseFloat(discount_value);
    if (isNaN(parsedVal) || parsedVal <= 0) {
      return NextResponse.json({ error: 'Valid discount value greater than 0 is required.' }, { status: 400 });
    }

    if (discount_type === 'percentage' && parsedVal > 100) {
      return NextResponse.json({ error: 'Percentage discount cannot exceed 100%.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    const payload = {
      name: String(name).trim(),
      description: description ? String(description).trim() : null,
      discount_type,
      discount_value: parsedVal,
      min_purchase_amount: parseFloat(min_purchase_amount) || 0,
      applies_to,
      product_ids: Array.isArray(product_ids) ? product_ids : [],
      coupon_code: coupon_code ? String(coupon_code).trim().toUpperCase() : null,
      first_order_only: Boolean(first_order_only),
      is_active: Boolean(is_active),
      display_type,
      priority: parseInt(priority) || 0,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await adminSupabase
      .from('discounts')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('[admin/discounts] insert error:', error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    cachedDiscounts = null; // Invalidate cache
    invalidatePublicDiscountsCache();
    return NextResponse.json({ success: true, discount: data }, { status: 201 });
  } catch (err: any) {
    console.error('[admin/discounts] POST exception:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

// 🔹 PUT: Update discount rule
export async function PUT(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, ...updateFields } = body;

    if (!id) {
      return NextResponse.json({ error: 'Discount ID is required for update.' }, { status: 400 });
    }

    if (updateFields.discount_value !== undefined) {
      const parsedVal = parseFloat(updateFields.discount_value);
      if (isNaN(parsedVal) || parsedVal <= 0) {
        return NextResponse.json({ error: 'Valid discount value is required.' }, { status: 400 });
      }
      if (updateFields.discount_type === 'percentage' && parsedVal > 100) {
        return NextResponse.json({ error: 'Percentage discount cannot exceed 100%.' }, { status: 400 });
      }
      updateFields.discount_value = parsedVal;
    }

    if (updateFields.min_purchase_amount !== undefined) {
      updateFields.min_purchase_amount = parseFloat(updateFields.min_purchase_amount) || 0;
    }

    if (updateFields.coupon_code !== undefined) {
      updateFields.coupon_code = updateFields.coupon_code
        ? String(updateFields.coupon_code).trim().toUpperCase()
        : null;
    }

    if (updateFields.first_order_only !== undefined) {
      updateFields.first_order_only = Boolean(updateFields.first_order_only);
    }

    updateFields.updated_at = new Date().toISOString();

    const adminSupabase = createAdminClient();

    const { data, error } = await adminSupabase
      .from('discounts')
      .update(updateFields)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[admin/discounts] update error:', error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    cachedDiscounts = null; // Invalidate cache
    invalidatePublicDiscountsCache();
    return NextResponse.json({ success: true, discount: data });
  } catch (err: any) {
    console.error('[admin/discounts] PUT exception:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

// 🔹 DELETE: Delete discount rule
export async function DELETE(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Discount ID is required for deletion.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    const { error } = await adminSupabase
      .from('discounts')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[admin/discounts] delete error:', error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    cachedDiscounts = null; // Invalidate cache
    invalidatePublicDiscountsCache();
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[admin/discounts] DELETE exception:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
