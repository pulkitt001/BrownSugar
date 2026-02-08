"use client";
import React, { useState } from 'react';
import ProductCard from '@/components/ProductCard';
import { products } from '@/data/products';

export default function ShopPage() {
  const [filter, setFilter] = useState('All');
  
  // 🔹 Unique concerns for the clinical filter menu
  const categories = ['All', ...new Set(products.map(p => p.concern))];

  const filteredProducts = filter === 'All' 
    ? products 
    : products.filter(p => p.concern === filter);

  return (
    <main className="w-full max-w-[1440px] mx-auto px-4 md:px-10 py-10 md:py-24 bg-white text-black selection:bg-black selection:text-white">
      
      {/* --- HEADER SECTION --- */}
      <header className="flex flex-col items-center mb-12 md:mb-20 text-center">
        <h2 className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.6em] text-zinc-400 mb-4">
          Professional Range
        </h2>
        <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter mb-6">
          The Clinical Collection
        </h1>
        <p className="max-w-2xl text-sm md:text-base text-zinc-500 font-medium leading-relaxed">
          Explore our range of high-potency facial kits, formulated with pure actives to deliver 
          visible results for every skin concern.
        </p>
      </header>

      {/* --- FILTER BAR (Responsive Horizontal Scroll) --- */}
      <div className="flex items-center gap-4 overflow-x-auto pb-8 mb-12 scrollbar-hide border-b border-zinc-100">
        <span className="text-[10px] font-black uppercase tracking-widest shrink-0 text-zinc-900">
          Filter By Concern:
        </span>
        <div className="flex gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-full border transition-all whitespace-nowrap ${
                filter === cat 
                ? "bg-black text-white border-black" 
                : "bg-white text-zinc-400 border-zinc-200 hover:border-black hover:text-black"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* --- PRODUCT GRID --- 
          🔹 2 Columns on Mobile (Android/iOS)
          🔹 3 Columns on Tablets
          🔹 4 Columns on Desktop
      */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8 lg:gap-10">
        {filteredProducts.map((product) => (
          <div key={product.slug} className="w-full">
            <ProductCard {...product} />
          </div>
        ))}
      </div>

      {/* --- EMPTY STATE --- */}
      {filteredProducts.length === 0 && (
        <div className="py-32 text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.3em] text-zinc-400">
            No products found in this category.
          </p>
          <button 
            onClick={() => setFilter('All')}
            className="mt-6 text-[10px] font-black uppercase border-b border-black"
          >
            Show All Products
          </button>
        </div>
      )}

      {/* --- FOOTER TRUST SECTION --- */}
      <section className="mt-32 pt-20 border-t border-zinc-100 grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
        <div>
          <h4 className="text-[11px] font-black uppercase tracking-widest mb-3">Free Shipping</h4>
          <p className="text-xs text-zinc-500 uppercase font-bold">On all orders across India</p>
        </div>
        <div>
          <h4 className="text-[11px] font-black uppercase tracking-widest mb-3">Clinical Grade</h4>
          <p className="text-xs text-zinc-500 uppercase font-bold">Tested for high efficacy</p>
        </div>
        <div>
          <h4 className="text-[11px] font-black uppercase tracking-widest mb-3">Secure Checkout</h4>
          <p className="text-xs text-zinc-500 uppercase font-bold">Encrypted Razorpay Payments</p>
        </div>
      </section>

    </main>
  );
}