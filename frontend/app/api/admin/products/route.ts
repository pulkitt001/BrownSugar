import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase';

// 🔹 POST: Create Product
export async function POST(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      name,
      slug,
      title = '',
      price,
      mrp,
      category = '',
      stock = 10,
      concern = '',
      ph_value = '',
      suitable_for = '',
      skin_type = '',
      how_to_use = '',
      shipping_info = 'Free Shipping on all orders above ₹499',
      images = [],
      benefits = [],
      potency = [],
      key_ingredients = [],
      pack_of_4_enabled = false,
      pack_of_4_image = null,
      pack_of_4_mrp = null,
      pack_of_4_price = null,
      pack_of_6_enabled = false,
      pack_of_6_image = null,
      pack_of_6_mrp = null,
      pack_of_6_price = null,
    } = body;

    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: 'Product name is required.' }, { status: 400 });
    }

    if (!slug || !String(slug).trim()) {
      return NextResponse.json({ error: 'Product slug is required.' }, { status: 400 });
    }

    if (price === undefined || price === null || isNaN(Number(price))) {
      return NextResponse.json({ error: 'Valid selling price is required.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    const parsedPrice = parseFloat(price);
    const parsedMrp = mrp ? parseFloat(mrp) : parsedPrice;
    const parsedStock = parseInt(stock) || 0;

    // Filter and clean images array
    const cleanedImages = Array.isArray(images)
      ? images.map((img: any) => String(img).trim()).filter((img: string) => img.length > 0)
      : [];

    const payload = {
      name: String(name).trim(),
      slug: String(slug).trim().toLowerCase(),
      title: String(title).trim(),
      price: parsedPrice,
      mrp: parsedMrp,
      category: String(category).trim(),
      stock: parsedStock,
      concern: String(concern).trim(),
      ph_value: String(ph_value).trim(),
      suitable_for: String(suitable_for).trim(),
      skin_type: String(skin_type).trim(),
      how_to_use: String(how_to_use).trim(),
      shipping_info: String(shipping_info).trim(),
      images: cleanedImages,
      benefits: Array.isArray(benefits) ? benefits.map((b) => String(b).trim()).filter(Boolean) : [],
      potency: Array.isArray(potency) ? potency.map((p) => String(p).trim()).filter(Boolean) : [],
      key_ingredients: Array.isArray(key_ingredients) ? key_ingredients.map((k) => String(k).trim()).filter(Boolean) : [],
      pack_of_4_enabled: Boolean(pack_of_4_enabled),
      pack_of_4_image: pack_of_4_enabled && pack_of_4_image ? String(pack_of_4_image).trim() : null,
      pack_of_4_mrp: pack_of_4_enabled && pack_of_4_mrp ? parseFloat(pack_of_4_mrp) : null,
      pack_of_4_price: pack_of_4_enabled && pack_of_4_price ? parseFloat(pack_of_4_price) : null,
      pack_of_6_enabled: Boolean(pack_of_6_enabled),
      pack_of_6_image: pack_of_6_enabled && pack_of_6_image ? String(pack_of_6_image).trim() : null,
      pack_of_6_mrp: pack_of_6_enabled && pack_of_6_mrp ? parseFloat(pack_of_6_mrp) : null,
      pack_of_6_price: pack_of_6_enabled && pack_of_6_price ? parseFloat(pack_of_6_price) : null,
      rating_average: 5.0,
      rating_count: 0,
    };

    const { data: newProduct, error } = await adminSupabase
      .from('products')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('[admin/products] insert error:', error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Automatically map product to category in categories table if category name matches or categoryId is given
    if (newProduct?.id && category) {
      try {
        const { data: cat } = await adminSupabase
          .from('categories')
          .select('id, product_ids')
          .ilike('name', String(category).trim())
          .limit(1)
          .single();

        if (cat) {
          const currentIds = Array.isArray(cat.product_ids) ? cat.product_ids : [];
          if (!currentIds.includes(newProduct.id)) {
            await adminSupabase
              .from('categories')
              .update({ product_ids: [...currentIds, newProduct.id] })
              .eq('id', cat.id);
          }
        }
      } catch (catErr) {
        console.warn('Auto category mapping non-fatal notice:', catErr);
      }
    }

    return NextResponse.json({ success: true, product: newProduct }, { status: 201 });
  } catch (err: any) {
    console.error('[admin/products] exception:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

// 🔹 PUT: Update Product
export async function PUT(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, ...updateFields } = body;

    if (!id) {
      return NextResponse.json({ error: 'Product ID is required for update.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    if (updateFields.price !== undefined) {
      updateFields.price = parseFloat(updateFields.price);
    }
    if (updateFields.mrp !== undefined) {
      updateFields.mrp = parseFloat(updateFields.mrp);
    }
    if (updateFields.stock !== undefined) {
      updateFields.stock = parseInt(updateFields.stock) || 0;
    }
    if (Array.isArray(updateFields.images)) {
      updateFields.images = updateFields.images
        .map((img: any) => String(img).trim())
        .filter((img: string) => img.length > 0);
    }

    if (updateFields.pack_of_4_mrp !== undefined) {
      updateFields.pack_of_4_mrp = updateFields.pack_of_4_mrp ? parseFloat(updateFields.pack_of_4_mrp) : null;
    }
    if (updateFields.pack_of_4_price !== undefined) {
      updateFields.pack_of_4_price = updateFields.pack_of_4_price ? parseFloat(updateFields.pack_of_4_price) : null;
    }
    if (updateFields.pack_of_6_mrp !== undefined) {
      updateFields.pack_of_6_mrp = updateFields.pack_of_6_mrp ? parseFloat(updateFields.pack_of_6_mrp) : null;
    }
    if (updateFields.pack_of_6_price !== undefined) {
      updateFields.pack_of_6_price = updateFields.pack_of_6_price ? parseFloat(updateFields.pack_of_6_price) : null;
    }

    const { data: updatedProduct, error } = await adminSupabase
      .from('products')
      .update(updateFields)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[admin/products] update error:', error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Auto category mapping on update if category is provided
    if (id && updateFields.category) {
      try {
        const { data: cat } = await adminSupabase
          .from('categories')
          .select('id, product_ids')
          .ilike('name', String(updateFields.category).trim())
          .limit(1)
          .single();

        if (cat) {
          const currentIds = Array.isArray(cat.product_ids) ? cat.product_ids : [];
          if (!currentIds.includes(id)) {
            await adminSupabase
              .from('categories')
              .update({ product_ids: [...currentIds, id] })
              .eq('id', cat.id);
          }
        }
      } catch (catErr) {
        console.warn('Auto category mapping on update non-fatal notice:', catErr);
      }
    }

    return NextResponse.json({ success: true, product: updatedProduct });
  } catch (err: any) {
    console.error('[admin/products] exception:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

// 🔹 DELETE: Delete Product
export async function DELETE(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Product ID is required for deletion.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    const { error } = await adminSupabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[admin/products] delete error:', error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[admin/products] exception on delete:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

