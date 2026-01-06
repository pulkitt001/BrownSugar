"use client";
import React, { useRef, useState, useEffect } from 'react';
import HeroSlider from "@/components/HeroSlider";
import ProductCard from "@/components/ProductCard";
import { products } from "@/data/products";

export default function Home() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // 🔹 Function to check scroll position
  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      // If scrollLeft is 0, we can't go further left
      setCanScrollLeft(scrollLeft > 0);
      // If scrollLeft + clientWidth is equal to scrollWidth, we can't go further right
      // We use a 1px margin of error for browser rounding
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
    }
  };

  useEffect(() => {
    checkScroll(); // Check on initial load
    const currentRef = scrollRef.current;
    if (currentRef) {
      currentRef.addEventListener("scroll", checkScroll);
    }
    return () => currentRef?.removeEventListener("scroll", checkScroll);
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { clientWidth } = scrollRef.current;
      const scrollAmount = direction === 'left' ? -clientWidth : clientWidth;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <>
      <HeroSlider />

      <section className="relative py-20 px-4 md:px-10 max-w-[1440px] mx-auto group">
        <div className="mb-12 text-center">
          <h2 className="text-[20px] font-bold uppercase tracking-[0.3em] text-black">
            Best Sellers
          </h2>
        </div>

        {/* ⬅️ MAIN LEFT ARROW */}
        <button 
          onClick={() => scroll('left')}
          disabled={!canScrollLeft}
          className={`absolute left-4 top-[60%] -translate-y-1/2 z-40 bg-white border border-gray-200 p-4 shadow-xl rounded-full transition-all hidden lg:flex items-center justify-center
            ${canScrollLeft 
              ? "opacity-100 cursor-pointer hover:bg-black hover:text-white" 
              : "opacity-20 cursor-not-allowed" // "Light" state when disabled
            }`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 18l-6-6 6-6" /></svg>
        </button>

        {/* 🔹 HORIZONTAL PRODUCT ROW */}
        <div 
          ref={scrollRef}
          className="flex flex-nowrap gap-4 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-10"
        >
          {products.map((product) => (
            <div key={product.slug} className="min-w-[75%] sm:min-w-[45%] lg:min-w-[calc(25%-12px)] snap-start">
              <ProductCard {...product} />
            </div>
          ))}
        </div>

        {/* ➡️ MAIN RIGHT ARROW */}
        <button 
          onClick={() => scroll('right')}
          disabled={!canScrollRight}
          className={`absolute right-4 top-[60%] -translate-y-1/2 z-40 bg-white border border-gray-200 p-4 shadow-xl rounded-full transition-all hidden lg:flex items-center justify-center
            ${canScrollRight 
              ? "opacity-100 cursor-pointer hover:bg-black hover:text-white" 
              : "opacity-20 cursor-not-allowed" // "Light" state when disabled
            }`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 18l6-6-6-6" /></svg>
        </button>
      </section>
    </>
  );
}