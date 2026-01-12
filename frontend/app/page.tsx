"use client";
import React, { useRef, useState, useEffect } from "react";
import HeroSlider from "@/components/HeroSlider";
import ProductCard from "@/components/ProductCard";
import { products } from "@/data/products";

export default function Home() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
  };

  useEffect(() => {
    checkScroll();
    const ref = scrollRef.current;
    ref?.addEventListener("scroll", checkScroll);
    return () => ref?.removeEventListener("scroll", checkScroll);
  }, []);

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === "left" ? -scrollRef.current.clientWidth : scrollRef.current.clientWidth,
      behavior: "smooth",
    });
  };

  return (
    <>
      <HeroSlider />

      <section className="relative py-16 px-4 md:px-10 max-w-[1440px] mx-auto">
        <div className="mb-10 text-center">
          <h2 className="text-[18px] font-bold uppercase tracking-[0.3em]">
            Best Sellers
          </h2>
        </div>

        {/* ⬅ LEFT ARROW */}
        <button
          onClick={() => scroll("left")}
          disabled={!canScrollLeft}
          className={`absolute left-4 top-[60%] -translate-y-1/2 z-40 bg-white border p-3 rounded-full hidden lg:flex
            ${canScrollLeft ? "hover:bg-black hover:text-white" : "opacity-30"}`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        {/* 🔹 PRODUCT ROW (FIXED) */}
        <div
          ref={scrollRef}
          className="flex flex-nowrap gap-[6px] sm:gap-3 md:gap-4 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-6"
        >
          {products.map((product) => (
            <div
              key={product.slug}
              className="
                min-w-[48%]      /* ✅ 2 products visible on Android */
                sm:min-w-[40%]
                md:min-w-[32%]
                lg:min-w-[calc(25%-12px)]
                snap-start
              "
            >
              <ProductCard {...product} />
            </div>
          ))}
        </div>

        {/* ➡ RIGHT ARROW */}
        <button
          onClick={() => scroll("right")}
          disabled={!canScrollRight}
          className={`absolute right-4 top-[60%] -translate-y-1/2 z-40 bg-white border p-3 rounded-full hidden lg:flex
            ${canScrollRight ? "hover:bg-black hover:text-white" : "opacity-30"}`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </section>
    </>
  );
}
