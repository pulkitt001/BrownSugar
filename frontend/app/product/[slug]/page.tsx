import { supabase } from '@/lib/supabase';
import { notFound } from 'next/navigation';
import ProductClient from '@/components/ProductClient';
import { products as fallbackProducts } from '@/data/products';
import { Metadata, ResolvingMetadata } from 'next';

export const dynamic = 'force-dynamic';

// Generate dynamic metadata for SEO
export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;

  const { data: product } = await supabase
    .from('products')
    .select('name, title, category, images, slug')
    .eq('slug', slug)
    .maybeSingle();

  if (!product) {
    const fallback = (fallbackProducts as any[]).find((p: any) => p.slug === slug);
    if (!fallback) return { title: 'Product Not Found - Brownsugar' };
    return {
      title: `${fallback.name} | Brownsugar`,
      description: fallback.title || fallback.category || "Advanced skincare kits",
    };
  }

  return {
    title: `${product.name} - Buy Online | Brownsugar`,
    description: product.title || product.category || `Buy ${product.name} online at Brownsugar. Clinical grade formulas for your skin.`,
    openGraph: {
      title: `${product.name} | Brownsugar`,
      description: product.title || product.category || `Buy ${product.name} online.`,
      images: product.images && product.images.length > 0 ? [product.images[0]] : [],
    },
  };
}

// Server Component fetches data serverside for performance
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  // 1. Fetch current product (maybeSingle avoids hard-fail on 0 rows)
  const { data: dbProduct, error: productError } = await supabase
    .from('products')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (productError) {
    console.error('[product page] supabase error for slug', slug, productError.message);
  }

  let product: any = dbProduct;

  if (!product) {
    product = (fallbackProducts as any[]).find((p: any) => p.slug === slug);
    if (!product) {
      console.error('[product page] not found for slug', slug);
      return notFound();
    }
  }

  // Ensure images is always an array for the client gallery
  if (!Array.isArray(product.images)) {
    product.images = product.images ? [product.images] : [];
  }

  // 1b. Fetch dynamic reviews for this product
  if (product?.id) {
    const { data: reviews } = await supabase.from('reviews').select('rating').eq('product_id', product.id).eq('status', 'approved');
    const ratingCount = reviews ? reviews.length : 0;
    const ratingAvg = ratingCount > 0 ? Number((reviews!.reduce((a, c) => a + c.rating, 0) / ratingCount).toFixed(1)) : 5;

    product.rating_count = ratingCount;
    product.rating_avg = ratingAvg;
  }

  // 2. Fetch related products for the slider
  let { data: allProducts } = await supabase
    .from('products')
    .select('name, slug, images, price, mrp, concern')
    .neq('slug', slug)
    .limit(50);

  if (!allProducts) {
    allProducts = (fallbackProducts as any[]).filter((p: any) => p.slug !== slug);
  }

  // 3. Render the Client UI with pre-fetched data
  return <ProductClient product={product} allProducts={allProducts || []} />;
}
