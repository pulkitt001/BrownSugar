"use client";
// import React, { useState, use } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { products } from '@/data/products';
import { useCart } from '@/context/CartContext';
import ProductCard from '@/components/ProductCard';
import { notFound } from 'next/navigation';
import React, { useState, use, useRef, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { products as fallbackProducts } from '@/data/products';

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [allProducts, setAllProducts] = useState<any[]>([]);

  useEffect(() => {
    const loadProductContext = async () => {
      // Fetch current product
      const { data: currentProduct, error: productError } = await supabase
        .from('products')
        .select('*')
        .eq('slug', slug)
        .single();

      if (!productError && currentProduct) {
        setProduct(currentProduct);
      } else {
        // Fallback for demo purposes if DB misses
        const fallback = (fallbackProducts as any[]).find((p: any) => p.slug === slug);
        if (fallback) setProduct(fallback);
      }

      // Fetch related products for slider
      const { data: related, error: relatedErr } = await supabase
        .from('products')
        .select('name, slug, images, price, mrp, concern')
        .neq('slug', slug)
        .limit(10);

      if (!relatedErr && related) {
        setAllProducts(related);
      } else {
        setAllProducts((fallbackProducts as any[]).filter((p: any) => p.slug !== slug));
      }

      setLoading(false);
    };

    loadProductContext();
  }, [slug]);

  const { addToCart } = useCart();
  const [mainImage, setMainImage] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const sliderRef = useRef<HTMLDivElement>(null);
  const mainGalleryRef = useRef<HTMLDivElement>(null);

  // Initialize main image safely when product loads
  useEffect(() => {
    if (product?.images?.length > 0) {
      setMainImage(product.images[0]);
    }
  }, [product]);

  if (loading) return <div className="min-h-screen flex items-center justify-center font-black uppercase text-[10px] tracking-[0.3em] bg-white text-zinc-400">Loading Product...</div>;
  if (!product) return notFound();

  // Dynamic calculations based on DB fields
  const sellingPrice = Number(product.price);
  const mrp = product.mrp ? Number(product.mrp) : sellingPrice + 300;
  const discount = mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;
  const saveAmount = mrp - sellingPrice;

  // 🔹 Navigation Logic for Sliding
  const scroll = (direction: 'left' | 'right') => {
    if (sliderRef.current) {
      const { scrollLeft, clientWidth } = sliderRef.current;
      const scrollTo = direction === 'left'
        ? scrollLeft - clientWidth
        : scrollLeft + clientWidth;

      sliderRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  return (
    <main className="w-full max-w-[1440px] mx-auto px-4 md:px-10 py-6 md:py-20 bg-white text-black selection:bg-black selection:text-white overflow-x-hidden">

      {/* --- SECTION 1: HERO (Stacked on Mobile, 2-col on Desktop) --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-24 items-start mb-16 md:mb-32">

        {/* GALLERY AREA */}
        <div className="w-full space-y-4 md:space-y-6">
          <div 
            ref={mainGalleryRef}
            className="flex w-full aspect-square bg-[#FBFBFB] overflow-x-auto snap-x snap-mandatory scrollbar-hide rounded-sm border border-gray-50"
            onScroll={(e) => {
              const element = e.currentTarget;
              const index = Math.round(element.scrollLeft / element.clientWidth);
              if (product.images[index] && product.images[index] !== mainImage) {
                setMainImage(product.images[index]);
              }
            }}
          >
            {product.images.map((img: string, idx: number) => (
              <div key={idx} className="relative min-w-full h-full flex-shrink-0 snap-center">
                <Image
                  src={img}
                  alt={`${product.name} - ${idx + 1}`}
                  fill
                  className="object-contain"
                  priority={idx === 0}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            ))}
          </div>
          {/* Thumbnails */}
          <div className="flex gap-2 md:gap-4 overflow-x-auto py-2 px-1 scrollbar-hide justify-start w-full">
            {product.images.map((img: string, idx: number) => (
              <button
                key={idx}
                onClick={() => {
                  setMainImage(img);
                  if (mainGalleryRef.current) {
                    mainGalleryRef.current.scrollTo({
                      left: mainGalleryRef.current.clientWidth * idx,
                      behavior: 'smooth'
                    });
                  }
                }}
                className={`relative flex-shrink-0 w-16 h-16 md:w-20 md:h-20 border transition-all opacity-100 ${mainImage === img ? "border-black/10 scale-105" : "border-transparent"
                  }`}
              >
                <Image src={img} alt="Thumbnail" fill className="object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* --- RIGHT: CONTENT AREA --- */}
        <div className="flex flex-col w-full">
          <h1 className="text-2xl md:text-4xl font-bold tracking-tight text-black leading-tight">
            {product.name}
          </h1>

          <div className="flex items-center gap-2 mt-3 md:mt-4">
            <div className="flex items-center gap-0.5">
              {[...Array(5)].map((_, i) => (
                <svg key={i} width="12" height="12" viewBox="0 0 24 24" fill={i < 4 ? "black" : "none"} stroke="black" strokeWidth="2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              ))}
            </div>
            <span className="text-[10px] md:text-[11px] font-black uppercase tracking-widest ml-1 border-b border-black cursor-pointer">
              {product.rating_count !== undefined ? product.rating_count : (product.ratingStats?.totalCount || 0)} Reviews
            </span>
          </div>

          <p className="text-sm md:text-lg text-gray-500 mt-4 md:mt-6 leading-relaxed font-medium">
            {product.title || product.category}
          </p>

          {/* 🔹 PRICE BLOCK: Responsive Flex (Vertical on tiny phones) */}
          <div className="mt-8 md:mt-12 relative border border-gray-400 p-6 md:p-8 rounded-sm w-full">
            <span className="absolute -top-2 left-6 bg-white px-2 text-[10px] font-black uppercase text-black tracking-widest">
              PRICE
            </span>

            <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-bold uppercase text-black">MRP</span>
                  <span className="text-base md:text-lg font-medium italic line-through text-gray-400">₹{mrp}</span>
                </div>
                <p className="text-[9px] font-bold uppercase tracking-tighter text-gray-400 mt-0.5">(Incl. of all taxes)</p>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-4xl md:text-5xl font-black tracking-tighter text-black">₹{product.price}</span>
                {discount > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="bg-black text-white text-[9px] font-black uppercase px-2 py-1 rounded-sm">{discount}% OFF</span>
                    <span className="text-[9px] font-black text-black uppercase tracking-tighter">Save ₹{saveAmount}</span>
                  </div>
                )}
              </div>
            </div>

            {/* 🔹 DYNAMIC SHIPPING INFO */}
            {product.shipping_info && (
              <div className="mt-6 flex items-center gap-2 text-[10px] md:text-xs font-bold uppercase tracking-widest text-gray-500 border-t border-gray-100 pt-4">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11"></path><path d="M14 9h4l4 4v4c0 .6-.4 1-1 1h-2"></path><circle cx="7" cy="18" r="2"></circle><circle cx="17" cy="18" r="2"></circle>
                </svg>
                {product.shipping_info}
              </div>
            )}
          </div>

          {/* 🔹 BUTTONS: Fixed Cutting Issue with w-full */}
          <div className="mt-8 md:mt-10 flex flex-col sm:flex-row gap-4 w-full">
            <div className="flex items-center justify-between border border-gray-400 rounded-sm overflow-hidden bg-white w-full sm:w-40 h-14 md:h-16">
              <button onClick={() => setQuantity(prev => Math.max(1, prev - 1))} className="flex-1 h-full hover:bg-gray-50 text-xl font-light">−</button>
              <div className="flex-1 text-center font-bold text-sm">{quantity}</div>
              <button onClick={() => setQuantity(prev => prev + 1)} className="flex-1 h-full hover:bg-gray-50 text-xl font-light">+</button>
            </div>

            <button
              onClick={() => addToCart({ ...product, image: product.images[0], quantity })}
              className="flex-grow bg-black text-white h-14 md:h-16 font-bold uppercase tracking-[0.2em] text-[11px] md:text-[12px] hover:bg-gray-800 transition-all active:scale-[0.98]"
            >
              Add to cart
            </button>
          </div>

          {product.benefits && product.benefits.length > 0 && (
            <div className="mt-10 md:mt-12 space-y-4">
              <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-400">Key Benefits</h4>
              <ul className="space-y-4 w-full">
                {product.benefits.map((benefit: string, i: number) => (
                  <li key={i} className="flex items-start gap-3 text-sm md:text-[15px] font-semibold text-gray-700">
                    <div className="mt-1.5 shrink-0 w-2 h-2 bg-black rounded-full" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* --- SECTION 2: POTENCY --- */}
      {product.potency && product.potency.length > 0 && (
        <section className="py-12 md:py-16 border-t w-full">
          <h2 className="text-2xl md:text-3xl font-black text-center mb-10 md:mb-16">What Makes It Potent</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {product.potency.map((point: string, i: number) => (
              <div key={i} className="p-6 border border-gray-100 rounded-sm bg-[#fafafa]">
                <div className="text-2xl md:text-3xl font-black mb-3 text-black">0{i + 1}</div>
                <p className="text-sm text-gray-600 leading-relaxed font-medium">{point}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* --- SECTION 3: SUITABILITY --- */}
      <section className="py-12 md:py-16 bg-gray-50 -mx-4 md:-mx-10 px-4 md:px-10 border-t border-gray-100 overflow-hidden">
        <div className="flex flex-col items-center mb-10 text-center">
          <h2 className="text-[10px] font-black uppercase tracking-[0.6em] text-gray-400 mb-2">Suitability</h2>
          <h3 className="text-2xl md:text-4xl font-black uppercase tracking-tight">Who Is It For?</h3>
        </div>
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {[
            { label: "Target Age", value: product.suitable_for || product.suitableFor || "All Ages" },
            { label: "Skin Type", value: product.skin_type || product.skinType || "All Skin Types" },
            { label: "Primary Concern", value: product.concern || "Daily Care" }
          ].map((item, idx) => (
            <div key={idx} className="bg-white border border-gray-200 p-6 md:p-10 text-center transition hover:border-black">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400 mb-3">{item.label}</p>
              <p className="text-lg font-black uppercase tracking-tight text-black">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* --- SECTION 4: THE RITUAL --- */}
      <section className="py-12 md:py-24 border-t border-gray-100 w-full overflow-hidden">
        <div className="flex flex-col items-center mb-10 md:mb-16 text-center">
          <h2 className="text-[11px] font-black uppercase tracking-[0.6em] text-gray-400 mb-4">Usage Ritual</h2>
          <h3 className="text-3xl md:text-4xl font-black uppercase tracking-tight">The Ritual</h3>
        </div>
        <div className="max-w-5xl mx-auto bg-black text-white rounded-sm overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2">
            <div className="p-8 md:p-16 flex flex-col justify-center">
              <p className="text-[11px] font-black uppercase tracking-[0.4em] text-gray-400 mb-6">How To Use</p>
              <p className="text-xl md:text-3xl font-bold leading-relaxed italic">“{product.how_to_use || product.howToUse || 'Apply gently onto clean skin.'}”</p>
            </div>
            <div className="bg-[#111111] p-8 md:p-16 flex flex-col justify-center gap-8">
              {["Cleanse thoroughly before application.", "Apply evenly and allow absorption.", "Follow with a moisturizer."].map((step, idx) => (
                <div key={idx} className="flex gap-4 items-start">
                  <span className="text-2xl font-black text-white/20">0{idx + 1}</span>
                  <p className="text-sm font-semibold leading-relaxed text-gray-200">{step}</p>
                </div>
              ))}
              <div className="pt-6 border-t border-white/10">
                <span className="inline-block text-[10px] font-black uppercase tracking-[0.3em] text-black bg-white px-4 py-2">
                  Recommended Once in 15 Days
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- SECTION 5: COMPLIMENTS --- */}
      <section className="py-12 md:py-20 border-t bg-gray-50 border-gray-100 overflow-hidden">
        <div className="max-w-6xl mx-auto mb-10 px-4">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <h2 className="text-[11px] font-black uppercase tracking-[0.6em] text-gray-400 mb-3">Social Proof</h2>
            </div>
          </div>
        </div>
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 px-4">
          {[1, 2, 3].map((review) => (
            <div key={review} className="bg-white border border-gray-200 p-6 md:p-10 transition hover:border-black">
              <div className="text-black mb-4 text-xs tracking-widest">★★★★★</div>
              <p className="text-sm md:text-base font-medium leading-relaxed text-gray-700 mb-8 italic">
                “Absolutely clinical results. My skin barrier felt restored after just one session. Texture improved noticeably.”
              </p>
              <div className="flex items-center gap-4 pt-6 border-t border-gray-100">
                <div className="w-10 h-10 bg-black text-white flex items-center justify-center font-black text-xs rounded-full">AK</div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-black">Aman Kumar</p>
                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Verified Buyer</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* --- SECTION 6: YOU MIGHT ALSO LIKE (Complete with Slider Buttons) --- */}
      <section className="py-16 md:py-24 border-t border-gray-100 w-full overflow-hidden px-4 md:px-10 relative group">
        <div className="flex flex-col items-center mb-10 md:mb-16 text-center text-black">
          <h2 className="text-[11px] font-black uppercase tracking-[0.5em] text-gray-400 mb-4">Discover More</h2>
          <h3 className="text-3xl md:text-4xl font-black uppercase tracking-tight">You Might Also Like</h3>
        </div>

        {/* 🔹 Slider Container with Ref */}
        <div
          ref={sliderRef}
          className="flex gap-4 md:gap-8 overflow-x-auto pb-10 scrollbar-hide snap-x snap-mandatory"
        >
          {allProducts.map((item) => (
            <div
              key={item.slug}
              className="min-w-[calc(50%-8px)] md:min-w-[calc(25%-24px)] snap-start"
            >
              <ProductCard {...item} />
            </div>
          ))}
        </div>

        {/* 🔹 Navigation Buttons (Visible on Desktop hover) */}
        <div className="hidden md:block">
          <button
            onClick={() => scroll('left')}
            className="absolute left-4 top-[60%] -translate-y-1/2 bg-white border border-gray-200 w-12 h-12 rounded-full flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:bg-black hover:text-white"
          >
            <span className="text-xl">←</span>
          </button>
          <button
            onClick={() => scroll('right')}
            className="absolute right-4 top-[60%] -translate-y-1/2 bg-white border border-gray-200 w-12 h-12 rounded-full flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:bg-black hover:text-white"
          >
            <span className="text-xl">→</span>
          </button>
        </div>
      </section>

    </main>
  );
}