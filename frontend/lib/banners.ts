import { createAdminClient } from "@/lib/supabase";
import { heroSlides } from "@/data/heroSlides";

export type BannerObjectFit = "cover" | "contain" | "fill";

export type Banner = {
  id: string;
  image_url: string;
  title: string;
  subtitle: string;
  target_url: string;
  show_button: boolean;
  button_text: string;
  object_fit: BannerObjectFit;
  duration_ms: number;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
};

// In-memory cache shared across SSR & API routes within the Node process.
// Invalidated instantaneously on any admin POST / PUT / DELETE mutation.
let activeBannersCache: { data: Banner[]; expiresAt: number } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes safety TTL; mutations bust immediately

export function invalidateBannersCache() {
  activeBannersCache = null;
}

export function getFallbackBanners(): Banner[] {
  return heroSlides.map((slide, index) => ({
    id: `fallback-${index}`,
    image_url: slide.image,
    title: slide.title,
    subtitle: slide.subtitle,
    target_url: "",
    show_button: false,
    button_text: "Shop Now",
    object_fit: slide.objectFit ?? "contain",
    duration_ms: slide.durationMs ?? 5000,
    sort_order: index,
    is_active: true,
  }));
}

export function normalizeBannerUrl(rawUrl?: string | null): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";
  // Allow relative app paths (/product/..., /shop, etc.) and http(s) URLs only
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return "";
}

/**
 * Fetches active banners for the storefront with instant in-memory caching.
 * Falls back to static `heroSlides` only if the `banners` table query fails.
 */
export async function getActiveBanners(): Promise<Banner[]> {
  if (activeBannersCache && activeBannersCache.expiresAt > Date.now()) {
    return activeBannersCache.data;
  }

  try {
    const adminSupabase = createAdminClient();
    const { data, error } = await adminSupabase
      .from("banners")
      .select(
        "id, image_url, title, subtitle, target_url, show_button, button_text, object_fit, duration_ms, sort_order, is_active, created_at, updated_at"
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      console.error("[banners] Failed to fetch active banners:", error.message);
      return getFallbackBanners();
    }

    const banners = (data || []) as Banner[];
    activeBannersCache = {
      data: banners,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };
    return banners;
  } catch (err: any) {
    console.error("[banners] Unexpected error fetching banners:", err?.message || err);
    return getFallbackBanners();
  }
}

