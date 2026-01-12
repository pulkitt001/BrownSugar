"use client";
import React, { useState, use } from 'react';
import Image from 'next/image';
import { products } from '@/data/products';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/ProductCard';

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  // Safe unwrapping of params
  const resolvedParams = use(params);
  const slug = resolvedParams?.slug;
  
  const product = products.find((p) => p.slug === slug);
  const [activeImg, setActiveImg] = useState(0);

  if (!product) return notFound();

  const ritualSteps = [
    { title: "Cleanser", desc: "Start with a clean slate to maximize absorption." },
    { title: "Exfoliate", desc: "Remove dead skin cells for a smoother texture." },
    { title: "Toner", desc: "Balance pH levels and prep the skin." },
    { title: "Serum", desc: "High-concentration actives for deep treatment." },
    { title: "Massage", desc: "Stimulate blood flow and lift facial muscles." },
    { title: "Mask", desc: "Intense nourishment with futuristic skin technology." },
    { title: "Protect", desc: "Seal in the goodness with a barrier-repair cream." },
  ];

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 lg:py-12 bg-white">
      
      {/* SECTION 1: TOP HERO GALLERY */}
      <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
        <div className="w-full lg:w-3/5 flex flex-col md:flex-row gap-4">
          
          {/* LEFT THUMBNAILS: Now visible as a scrollable row on mobile */}
          <div className="flex flex-row md:flex-col gap-3 order-2 md:order-1 overflow-x-auto md:overflow-y-auto md:max-h-[600px] scrollbar-hide py-2 md:py-0">
            {product.images.map((img, i) => (
              <button 
                key={i} 
                onClick={() => setActiveImg(i)}
                className={`relative flex-shrink-0 w-[65px] h-[80px] md:w-[70px] md:h-[90px] border-2 transition-all ${activeImg === i ? 'border-black' : 'border-transparent'}`}
              >
                <Image src={img} alt={`view ${i}`} fill className="object-cover" />
              </button>
            ))}
          </div>

          {/* MAIN IMAGE */}
          <div className="flex-grow order-1 md:order-2 relative aspect-[4/5] bg-[#FBFBFB] border border-gray-100">
            <Image 
              src={product.images[activeImg]} 
              alt={product.name} 
              fill 
              className="object-contain p-4 md:p-6" 
              priority 
            />
          </div>
        </div>

        {/* PRODUCT INFO */}
        <div className="w-full lg:w-2/5 space-y-6">
          <p className="text-[10px] font-bold tracking-[0.3em] text-gray-500 uppercase">Ever Dermatologically Tested</p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tighter uppercase leading-tight text-black">
            {product.name}
          </h1>
          <p className="text-gray-800 text-sm leading-relaxed">{product.concern}</p>
          
          <div className="flex items-baseline gap-4 pt-6 border-t border-gray-200">
            <span className="text-3xl font-black text-black">₹{product.price}</span>
            <span className="text-gray-500 line-through text-sm font-medium">
              MRP ₹{Number(product.price) + 250}
            </span>
          </div>

          <button className="w-full bg-black text-white py-5 font-bold uppercase tracking-widest hover:bg-gray-900 transition-all active:scale-[0.98]">
            Add to Bag
          </button>

          <div className="pt-6 grid grid-cols-3 gap-2 text-[9px] font-bold uppercase tracking-tighter text-center">
            <div className="p-2 border border-gray-200 text-gray-900 bg-gray-50">✓ Fragrance Free</div>
            <div className="p-2 border border-gray-200 text-gray-900 bg-gray-50">✓ Essential Oil Free</div>
            <div className="p-2 border border-gray-200 text-gray-900 bg-gray-50">✓ Non-comedogenic</div>
          </div>
        </div>
      </div>

      {/* SECTION 2: THE RITUAL */}
      <section className="mt-20 md:mt-32 bg-[#FBFBFB] py-16 px-6 md:px-10 border-y border-gray-100">
        <h2 className="text-2xl font-bold uppercase tracking-tighter mb-12 text-center italic text-black">The Ritual</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {ritualSteps.map((step, i) => (
            <div key={i} className="space-y-3">
              <span className="text-4xl md:text-5xl font-black text-gray-300">0{i+1}</span>
              <h4 className="font-bold uppercase text-[12px] tracking-widest border-l-2 border-black pl-3 text-black">{step.title}</h4>
              <p className="text-[13px] text-gray-700 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: REVIEWS */}
      <section className="mt-20 md:mt-32 max-w-5xl mx-auto py-10 px-4">
        <h2 className="text-center text-xl font-bold uppercase tracking-widest mb-12 text-black">Customer Reviews</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 border-t border-gray-200 pt-12">
          <div className="flex flex-col items-center md:items-start">
            <div className="flex items-center gap-6 mb-8">
              <div className="text-6xl md:text-7xl font-black italic text-black">{product.ratingStats.average}</div>
              <div>
                <div className="flex gap-1 text-black text-xl">
                  {[...Array(5)].map((_, i) => (
                    <span key={i}>{i < Math.floor(product.ratingStats.average) ? "★" : "☆"}</span>
                  ))}
                </div>
                <p className="text-[10px] uppercase font-bold text-gray-600 mt-1">Based on {product.ratingStats.totalCount.toLocaleString()} reviews</p>
              </div>
            </div>
            <div className="w-full space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = product.ratingStats.distribution[star as keyof typeof product.ratingStats.distribution];
                const percentage = (count / product.ratingStats.totalCount) * 100;
                return (
                  <div key={star} className="flex items-center gap-4 text-[11px] font-bold text-black">
                    <div className="flex items-center gap-1 w-8">{star} ★</div>
                    <div className="flex-grow h-2 bg-gray-200 rounded-full">
                      <div className="h-full bg-black" style={{ width: `${percentage}%` }} />
                    </div>
                    <div className="w-10 text-gray-600 text-right">{count}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="bg-[#FBFBFB] p-6 border border-gray-200">
            <p className="italic text-gray-800 text-[15px] leading-relaxed font-medium">"{product.featuredReview.comment}"</p>
            <div className="mt-6">
              <span className="font-bold text-black uppercase text-[10px] tracking-widest">— {product.featuredReview.user}</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: RELATED PRODUCTS (REUSING PRODUCT CARD) */}
      <section className="mt-20 md:mt-32 border-t border-gray-200 pt-16 pb-16">
        <div className="flex justify-between items-center mb-10">
          <h2 className="text-xl md:text-2xl font-bold uppercase tracking-tighter text-black">You Might Also Like</h2>
          <div className="hidden md:flex gap-2">
            <button onClick={() => document.getElementById('related-slider')?.scrollBy({left: -320, behavior: 'smooth'})}
              className="p-2.5 border border-gray-300 rounded-full hover:bg-black hover:text-white transition-all">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <button onClick={() => document.getElementById('related-slider')?.scrollBy({left: 320, behavior: 'smooth'})}
              className="p-2.5 border border-gray-300 rounded-full hover:bg-black hover:text-white transition-all">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 18l6-6-6-6" /></svg>
            </button>
          </div>
        </div>

        <div id="related-slider" className="flex flex-nowrap gap-4 md:gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-4">
          {products.filter(p => p.slug !== slug).map((item) => (
            <div key={item.slug} className="min-w-[calc(50%-8px)] sm:min-w-[280px] md:min-w-[300px] lg:min-w-[320px] snap-start">
              <ProductCard 
                slug={item.slug}
                name={item.name}
                price={item.price}
                images={item.images}
                concern={item.concern}
              />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}