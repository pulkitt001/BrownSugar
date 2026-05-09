import { supabase } from '@/lib/supabase';
import ShopClient from '@/components/ShopClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Shop All Clinical Kits | Brownsugar",
  description: "Explore our range of high-potency facial kits, formulated with pure actives to deliver visible results for every skin concern.",
};

// 🔹 SERVER COMPONENT FOR FASTEST CATALOG LOAD
export const dynamic = 'force-dynamic'; // Ensures admin price changes reflect instantly
export default async function ShopPage() {
  // Fetch ALL products for instantaneous client-side filtering without round-trips
  let { data: products } = await supabase.from('products').select('*');
  products = products || [];
  
  // Fetch ALL concerns
  const { data: concernsData } = await supabase.from('concerns').select('id, name, product_ids');
  
  // Filter out any concerns like 'Acne' that are hidden globally
  const concerns = concernsData ? concernsData.filter(c => c.name.toLowerCase() !== 'acne') : [];

  // Fetch Approved Reviews to calculate dynamic stars
  const { data: reviews } = await supabase.from('reviews').select('product_id, rating').eq('status', 'approved');
  
  const reviewStats: Record<string, { sum: number; count: number }> = {};
  if (reviews) {
    for (const r of reviews) {
      if (!reviewStats[r.product_id]) reviewStats[r.product_id] = { sum: 0, count: 0 };
      reviewStats[r.product_id].sum += r.rating;
      reviewStats[r.product_id].count += 1;
    }
  }

  products.forEach((p: any) => {
    const stats = reviewStats[p.id];
    if (stats && stats.count > 0) {
      p.ratingStats = { average: Number((stats.sum / stats.count).toFixed(1)), totalCount: stats.count };
    } else {
      p.ratingStats = { average: 5, totalCount: 0 }; // Default 5 stars with 0 reviews
    }
  });

  return <ShopClient initialProducts={products} concerns={concerns} />;
}