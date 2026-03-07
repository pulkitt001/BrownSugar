"use client";
import React, { useState, useEffect } from 'react';
import ProductCard from '@/components/ProductCard';
import { supabase } from '@/lib/supabase';

interface Product {
  slug: string;
  name: string;
  title: string;
  price: string | number;
  mrp?: string | number;
  concern?: string;
  images: string[];
  ratingStats?: { average: number; totalCount: number };
  [key: string]: any;
}

export default function ShopPage() {
  const [filter, setFilter] = useState('All');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      const { data, error } = await supabase.from('products').select('*');

      if (!error && data) {
        setProducts(data);
      } else {
        console.error("Error fetching shop products:", error);
      }
      setLoading(false);
    };

    fetchProducts();
  }, []);

  // 🔹 Unique concerns for the clinical filter menu
  const categories = ['All', ...new Set(products.map(p => p.concern).filter(Boolean) as string[])];

  const filteredProducts = filter === 'All'
    ? products
    : products.filter(p => p.concern === filter);

  return (
    <main className="w-full max-w-[1440px] mx-auto px-4 md:px-10 py-10 md:py-24 bg-white text-black selection:bg-black selection:text-white">

      {/* --- HEADER SECTION --- */}
      <header className="flex flex-col items-center mb-12 md:mb-20 text-center">
        <h2 className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.6em] text-gray-400 mb-4">
          Professional Range
        </h2>
        <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter mb-6">
          The Clinical Collection
        </h1>
        <p className="max-w-2xl text-sm md:text-base text-gray-500 font-medium leading-relaxed">
          Explore our range of high-potency facial kits, formulated with pure actives to deliver
          visible results for every skin concern.
        </p>
      </header>

      {/* --- FILTER BAR (Responsive Horizontal Scroll) --- */}
      <div className="flex items-center gap-4 overflow-x-auto pb-8 mb-12 scrollbar-hide border-b border-gray-100">
        <span className="text-[10px] font-black uppercase tracking-widest shrink-0 text-black">
          Filter By Concern:
        </span>
        <div className="flex gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-full border transition-all whitespace-nowrap ${filter === cat
                ? "bg-black text-white border-black"
                : "bg-white text-gray-400 border-gray-200 hover:border-black hover:text-black"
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
      {loading ? (
        <div className="py-20 text-center flex flex-col items-center justify-center">
          <div className="w-8 h-8 border-4 border-gray-200 border-t-black rounded-full animate-spin mb-4"></div>
          <p className="text-[11px] font-black uppercase tracking-[0.3em] text-gray-400">Loading Clinical Grade Products...</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8 lg:gap-10">
          {filteredProducts.map((product) => (
            <div key={product.slug} className="w-full">
              <ProductCard {...product} price={product.price?.toString()} />
            </div>
          ))}
        </div>
      )}

      {/* --- EMPTY STATE --- */}
      {filteredProducts.length === 0 && (
        <div className="py-32 text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.3em] text-gray-400">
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
      <section className="mt-32 pt-20 border-t border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
        <div>
          <h4 className="text-[11px] font-black uppercase tracking-widest mb-3">Free Shipping</h4>
          <p className="text-xs text-gray-500 uppercase font-bold">On all orders across India</p>
        </div>
        <div>
          <h4 className="text-[11px] font-black uppercase tracking-widest mb-3">Clinical Grade</h4>
          <p className="text-xs text-gray-500 uppercase font-bold">Tested for high efficacy</p>
        </div>
        <div>
          <h4 className="text-[11px] font-black uppercase tracking-widest mb-3">Secure Checkout</h4>
          <p className="text-xs text-gray-500 uppercase font-bold">Encrypted Razorpay Payments</p>
        </div>
      </section>

    </main>
  );
}