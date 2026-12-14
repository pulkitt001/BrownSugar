import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase";
import { invalidateBannersCache, normalizeBannerUrl } from "@/lib/banners";

const VALID_OBJECT_FITS = new Set(["cover", "contain", "fill"]);

function sanitizeBannerPayload(body: any) {
  const image_url = typeof body.image_url === "string" ? body.image_url.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const subtitle = typeof body.subtitle === "string" ? body.subtitle.trim() : "";
  const target_url = normalizeBannerUrl(body.target_url);
  const button_text =
    typeof body.button_text === "string" && body.button_text.trim()
      ? body.button_text.trim()
      : "Shop Now";
  const show_button = Boolean(body.show_button);
  const object_fit = VALID_OBJECT_FITS.has(body.object_fit) ? body.object_fit : "contain";

  const parsedDuration = Number(body.duration_ms);
  const duration_ms = Number.isFinite(parsedDuration) && parsedDuration >= 1000
    ? Math.round(parsedDuration)
    : 5000;

  const parsedOrder = Number(body.sort_order);
  const sort_order = Number.isFinite(parsedOrder) ? Math.round(parsedOrder) : 0;

  const is_active = body.is_active !== undefined ? Boolean(body.is_active) : true;

  return {
    image_url,
    title,
    subtitle,
    target_url,
    show_button,
    button_text,
    object_fit,
    duration_ms,
    sort_order,
    is_active,
  };
}

// 🔹 GET: List all banners (admin) or fetch single banner by id
export async function GET(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const adminSupabase = createAdminClient();

  if (id) {
    const { data, error } = await adminSupabase
      .from("banners")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ banner: data });
  }

  const { data, error } = await adminSupabase
    .from("banners")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ banners: data || [] });
}

// 🔹 POST: Create a new banner
export async function POST(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const payload = sanitizeBannerPayload(body);

    if (!payload.image_url) {
      return NextResponse.json({ error: "Banner image is required." }, { status: 400 });
    }

    const adminSupabase = createAdminClient();
    const { data, error } = await adminSupabase
      .from("banners")
      .insert([payload])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateBannersCache();
    revalidatePath("/");

    return NextResponse.json({ success: true, banner: data }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}

// 🔹 PUT: Update an existing banner (or toggle active / sort order)
export async function PUT(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: "Banner ID is required." }, { status: 400 });
    }

    const updates: Record<string, any> = {};

    if (body.image_url !== undefined) {
      const trimmed = String(body.image_url || "").trim();
      if (!trimmed) {
        return NextResponse.json({ error: "Banner image URL cannot be empty." }, { status: 400 });
      }
      updates.image_url = trimmed;
    }
    if (body.title !== undefined) updates.title = String(body.title || "").trim();
    if (body.subtitle !== undefined) updates.subtitle = String(body.subtitle || "").trim();
    if (body.target_url !== undefined) updates.target_url = normalizeBannerUrl(body.target_url);
    if (body.show_button !== undefined) updates.show_button = Boolean(body.show_button);
    if (body.button_text !== undefined) {
      updates.button_text = String(body.button_text || "").trim() || "Shop Now";
    }
    if (body.object_fit !== undefined) {
      updates.object_fit = VALID_OBJECT_FITS.has(body.object_fit) ? body.object_fit : "contain";
    }
    if (body.duration_ms !== undefined) {
      const parsedDuration = Number(body.duration_ms);
      updates.duration_ms = Number.isFinite(parsedDuration) && parsedDuration >= 1000
        ? Math.round(parsedDuration)
        : 5000;
    }
    if (body.sort_order !== undefined) {
      const parsedOrder = Number(body.sort_order);
      updates.sort_order = Number.isFinite(parsedOrder) ? Math.round(parsedOrder) : 0;
    }
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No fields provided to update." }, { status: 400 });
    }

    const adminSupabase = createAdminClient();
    const { data, error } = await adminSupabase
      .from("banners")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateBannersCache();
    revalidatePath("/");

    return NextResponse.json({ success: true, banner: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}

// 🔹 DELETE: Delete a banner
export async function DELETE(request: Request) {
  const adminUser = await verifyAdminRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Banner ID is required." }, { status: 400 });
  }

  try {
    const adminSupabase = createAdminClient();
    const { error } = await adminSupabase
      .from("banners")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateBannersCache();
    revalidatePath("/");

    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}

