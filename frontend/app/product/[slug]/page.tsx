"use client";
import React, { useState, use } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { products } from '@/data/products';
import { notFound } from 'next/navigation';

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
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
    <main className="max-w-[1440px] mx-auto px-6 py-12 bg-white">
      
      {/* SECTION 1: TOP HERO GALLERY */}
      <div className="flex flex-col lg:flex-row gap-12">
        <div className="lg:w-3/5 flex gap-4">
          <div className="hidden md:flex flex-col gap-3 max-h-[600px] overflow-y-auto scrollbar-hide">
            {product.images.map((img, i) => (
              <button key={i} onClick={() => setActiveImg(i)}
                className={`relative min-w-[70px] h-[90px] border-2 transition-all ${activeImg === i ? 'border-black' : 'border-transparent hover:border-gray-200'}`}>
                <Image src={img} alt={`view ${i}`} fill className="object-cover" />
              </button>
            ))}
          </div>
          <div className="flex-grow relative aspect-[4/5] bg-[#FBFBFB] border border-gray-100">
            <Image src={product.images[activeImg]} alt={product.name} fill className="object-contain p-6" priority />
          </div>
        </div>

        <div className="lg:w-2/5 space-y-6">
          <p className="text-[10px] font-bold tracking-[0.3em] text-gray-400 uppercase">Ever Dermatologically Tested</p>
          <h1 className="text-4xl font-bold tracking-tighter uppercase leading-tight">{product.name}</h1>
          <p className="text-gray-600 text-sm">{product.concern}</p>
          <div className="flex items-baseline gap-4 pt-6 border-t border-gray-100">
            <span className="text-3xl font-black">₹{product.price}</span>
            <span className="text-gray-400 line-through text-sm">MRP ₹{Number(product.price) + 250}</span>
          </div>
          <button className="w-full bg-black text-white py-5 font-bold uppercase tracking-widest hover:opacity-90">Add to Bag</button>
          <div className="pt-6 grid grid-cols-3 gap-2 text-[9px] font-bold uppercase tracking-tighter text-center">
            <div className="p-2 border border-gray-100">✓ Fragrance Free</div>
            <div className="p-2 border border-gray-100">✓ Essential Oil Free</div>
            <div className="p-2 border border-gray-100">✓ Non-comedogenic</div>
          </div>
        </div>
      </div>

      {/* SECTION 2: DYNAMIC RITUAL */}
      <section className="mt-32 bg-[#FBFBFB] py-20 px-10 border-y border-gray-100">
        <h2 className="text-2xl font-bold uppercase tracking-tighter mb-16 text-center italic">The Ritual</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 text-left">
          {ritualSteps.map((step, i) => (
            <div key={i} className="space-y-3">
              <span className="text-5xl font-black text-gray-200">0{i+1}</span>
              <h4 className="font-bold uppercase text-[12px] tracking-widest border-l-2 border-black pl-3">{step.title}</h4>
              <p className="text-[12px] text-gray-600 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: DYNAMIC REVIEWS */}
      <section className="mt-32 max-w-5xl mx-auto py-10 px-6">
        <h2 className="text-center text-xl font-bold uppercase tracking-widest mb-16">Customer Reviews</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 border-t border-gray-100 pt-16">
          <div className="flex flex-col items-center md:items-start">
            <div className="flex items-center gap-6 mb-8">
              <div className="text-7xl font-black italic">{product.ratingStats.average}</div>
              <div>
                <div className="flex gap-1 text-black text-xl">
                  {[...Array(5)].map((_, i) => <span key={i}>{i < Math.floor(product.ratingStats.average) ? "★" : "☆"}</span>)}
                </div>
                <p className="text-[10px] uppercase font-bold text-gray-400 mt-1">Based on {product.ratingStats.totalCount.toLocaleString()} reviews</p>
              </div>
            </div>
            <div className="w-full space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = product.ratingStats.distribution[star as keyof typeof product.ratingStats.distribution];
                const percentage = (count / product.ratingStats.totalCount) * 100;
                return (
                  <div key={star} className="flex items-center gap-4 text-[11px] font-bold">
                    <div className="flex items-center gap-1 w-8">{star} ★</div>
                    <div className="flex-grow h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-black transition-all duration-1000" style={{ width: `${percentage}%` }} />
                    </div>
                    <div className="w-10 text-gray-400 text-right">{count}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="bg-[#FBFBFB] p-8 border border-gray-100 relative h-fit">
            <div className="text-[10px] font-black uppercase text-gray-400 mb-4">✦ AI-generated from reviews</div>
            <p className="italic text-gray-600 text-[14px] leading-relaxed">"{product.featuredReview.comment}"</p>
            <div className="mt-6 flex justify-between items-center">
              <span className="font-bold text-black uppercase text-[10px] tracking-widest">— {product.featuredReview.user} ({product.featuredReview.date})</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: RELATED PRODUCTS */}
      <section className="mt-32 border-t border-gray-100 pt-20 pb-20">
        <div className="flex justify-between items-end mb-12">
          <h2 className="text-2xl font-bold uppercase tracking-tighter">You Might Also Like</h2>
          <div className="hidden md:flex gap-2">
            <button onClick={() => document.getElementById('related-slider')?.scrollBy({left: -300, behavior: 'smooth'})}
              className="p-3 border border-gray-200 rounded-full hover:bg-black hover:text-white transition-all">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <button onClick={() => document.getElementById('related-slider')?.scrollBy({left: 300, behavior: 'smooth'})}
              className="p-3 border border-gray-200 rounded-full hover:bg-black hover:text-white transition-all">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
            </button>
          </div>
        </div>
        <div id="related-slider" className="flex flex-nowrap gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory">
          {products.filter(p => p.slug !== slug).map((item) => (
            <Link href={`/product/${item.slug}`} key={item.slug} className="min-w-[280px] md:min-w-[320px] snap-start group/card">
              <div className="relative aspect-[4/5] bg-[#FBFBFB] border border-gray-100 overflow-hidden">
                <Image src={item.images[0]} alt={item.name} fill className="object-cover p-4 group-hover/card:scale-105 transition-transform duration-700" />
              </div>
              <div className="mt-4">
                <h3 className="text-[12px] font-bold uppercase tracking-tight">{item.name}</h3>
                <p className="text-[14px] font-black mt-1">₹{item.price}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}


