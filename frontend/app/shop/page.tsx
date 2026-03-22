import { supabase } from '@/lib/supabase';
import ShopClient from '@/components/ShopClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Shop All Clinical Kits | Brownsugar",
  description: "Explore our range of high-potency facial kits, formulated with pure actives to deliver visible results for every skin concern.",
};

// 🔹 SERVER COMPONENT FOR FASTEST CATALOG LOAD
export default async function ShopPage() {
  // Fetch ALL products for instantaneous client-side filtering without round-trips
  const { data: products } = await supabase.from('products').select('*');
  
  // Fetch ALL concerns
  const { data: concernsData } = await supabase.from('concerns').select('id, name, product_ids');
  
  // Filter out any concerns like 'Acne' that are hidden globally
  const concerns = concernsData ? concernsData.filter(c => c.name.toLowerCase() !== 'acne') : [];

  return <ShopClient initialProducts={products || []} concerns={concerns} />;
}