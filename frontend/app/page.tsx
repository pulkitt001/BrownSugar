import { supabase } from "@/lib/supabase";
import HomeClient from "@/components/HomeClient";
import { products as fallbackProducts } from "@/data/products";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Brownsugar - Advanced skincare kits",
  description: "Advanced skincare kits expertly crafted for Indian skin.",
};

// 🔹 SERVER COMPONENT FOR MAXIMUM SEO & SPEED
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

  return <HomeClient initialProducts={products} initialConcerns={concerns} />;
}
