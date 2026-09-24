import { supabase } from '@/lib/supabase';
import ShopClient from '@/components/ShopClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Shop All Clinical Kits | Brownsugar",
  description: "Explore our range of high-potency facial kits, formulated with pure actives to deliver visible results across every category.",
};

// 🔹 SERVER COMPONENT FOR FASTEST CATALOG LOAD
export const dynamic = 'force-dynamic'; // Ensures admin price changes reflect instantly
export default async function ShopPage() {
  // Fetch ALL products for instantaneous client-side filtering without round-trips
  let { data: products, error: productsError } = await supabase.from('products').select('*');
  if (productsError) {
    console.error('Failed to load products:', productsError);
  }
  products = products || [];

  // Fetch categories and their product mappings.
  const { data: categoriesData, error: categoriesError } = await supabase
    .from('categories')
    .select('id, name, product_ids')
    .order('created_at', { ascending: true });
  if (categoriesError) {
    console.error('Failed to load categories:', categoriesError);
  }
  const categories = categoriesData || [];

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

  return <ShopClient initialProducts={products} categories={categories} />;
}