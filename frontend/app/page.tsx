import { supabase } from "@/lib/supabase";
import { getActiveBanners } from "@/lib/banners";
import HomeClient from "@/components/HomeClient";
import { products as fallbackProducts } from "@/data/products";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Brownsugar - Advanced skincare kits",
  description: "Advanced skincare kits expertly crafted for Indian skin.",
};

// 🔹 SERVER COMPONENT FOR MAXIMUM SEO & SPEED
export const dynamic = 'force-dynamic'; // Ensures admin price changes reflect instantly
export default async function Home() {
  // Fetch Top Products Server-Side
  let { data: products } = await supabase
    .from('products')
    .select('*')
    .order('price', { ascending: true })
    .limit(50);

  if (!products || products.length === 0) {
    products = fallbackProducts;
  }

  // Fetch categories server-side.
  const { data: categoriesData, error: categoriesError } = await supabase
    .from('categories')
    .select('id, name, image_url, product_ids')
    .order('created_at', { ascending: true });

  if (categoriesError) {
    console.error('Failed to load categories:', categoriesError);
  }

  // Create a product map to find images for categories without explicit cover images
  const productMap = new Map((products || []).map((p: any) => [p.id, p]));

  const categories = (categoriesData || []).map((category: any) => {
    let img = category.image_url ? String(category.image_url).trim().replace(/\\/g, '/') : '';
    // If no cover image uploaded, use the first product image mapped to this category
    if (!img && Array.isArray(category.product_ids) && category.product_ids.length > 0) {
      for (const pid of category.product_ids) {
        const prod = productMap.get(pid);
        if (prod && Array.isArray(prod.images) && prod.images.length > 0 && prod.images[0]) {
          img = String(prod.images[0]).replace(/\\/g, '/');
          break;
        }
      }
    }
    // Fallback to the first available product image or asset logo if still empty
    if (!img && products && products.length > 0 && products[0]?.images?.[0]) {
      img = String(products[0].images[0]).replace(/\\/g, '/');
    }
    return {
      ...category,
      image_url: img || '/BS_assets/BS_LOGO.PNG',
    };
  });

  // Fetch Approved Reviews to calculate dynamic stars
  const { data: reviews } = await supabase.from('reviews').select('product_id, rating').eq('status', 'approved');
  if (reviews) {
    const reviewStats: Record<string, { sum: number; count: number }> = {};
    for (const r of reviews) {
      if (!reviewStats[r.product_id]) reviewStats[r.product_id] = { sum: 0, count: 0 };
      reviewStats[r.product_id].sum += r.rating;
      reviewStats[r.product_id].count += 1;
    }
    products.forEach((p: any) => {
      const stats = reviewStats[p.id];
      if (stats && stats.count > 0) {
        p.ratingStats = { average: Number((stats.sum / stats.count).toFixed(1)), totalCount: stats.count };
      } else {
        p.ratingStats = { average: 5, totalCount: 0 };
      }
    });
  }

  // Fetch active banners server-side (in-memory cached, invalidated instantly on admin mutations)
  const banners = await getActiveBanners();

  return (
    <HomeClient
      initialProducts={products}
      initialCategories={categories}
      initialBanners={banners}
    />
  );
}
