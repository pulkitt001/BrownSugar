import { supabase } from "@/lib/supabase";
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
    .limit(10);

  if (!products || products.length === 0) {
    products = fallbackProducts;
  }

  // Fetch Concerns Server-Side
  let { data: concernsData } = await supabase
    .from('concerns')
    .select('id, name, image_url')
    .order('created_at', { ascending: true });

  // Filter out 'acne' as requested previously
  const concerns = concernsData ? concernsData.filter(c => c.name.toLowerCase() !== 'acne') : [];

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

  return <HomeClient initialProducts={products} initialConcerns={concerns} />;
}
