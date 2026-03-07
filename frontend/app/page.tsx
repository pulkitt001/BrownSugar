"use client";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link"; // ADDED THIS IMPORT
import HeroSlider from "@/components/HeroSlider";
import ProductCard from "@/components/ProductCard";
import { products as fallbackProducts } from "@/data/products";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [homeProducts, setHomeProducts] = useState<any[]>([]);

  // 🔹 Future-safe: video story content lives in data, not markup
  const videoStories = [
    {
      src: "/Amez/HBF_vdo.mp4",
      label: "Clinical",
      title: "From kitchen ritual to clinical-grade care",
      description:
        "Brown Sugar started as a family recipe, refined with dermatologists to bring slow beauty rituals into your everyday routine.",
    },
    {
      src: "/Amez/KFK_vdo.mp4",
      label: "Texture",
      title: "Real skin. Real textures. Real results.",
      description:
        "We formulate for acne, pigmentation, and sensitivity with actives that respect your barrier — no filters, no unrealistic promises.",
    },
    {
      src: "/Amez/SVC_vdo.mp4",
      label: "Science",
      title: "Ingredients you can actually pronounce",
      description:
        "Each formula balances science-backed actives with nourishing botanicals, so your skin gets the best of both worlds.",
    }
  ];

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
  };

  useEffect(() => {
    const fetchTopProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('price', { ascending: true }) // Optional ordering
        .limit(10);

      if (!error && data && data.length > 0) {
        setHomeProducts(data);
      } else {
        setHomeProducts(fallbackProducts); // Fallback to local if empty/error
      }
    };

    fetchTopProducts();
  }, []);

  useEffect(() => {
    checkScroll();
    const ref = scrollRef.current;
    ref?.addEventListener("scroll", checkScroll);
    return () => ref?.removeEventListener("scroll", checkScroll);
  }, [homeProducts]);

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

      <section id="best-sellers" className="relative py-16 px-4 md:px-10 max-w-[1440px] mx-auto scroll-mt-28">
        <div className="mb-10 text-center">
          {/* Updated typography to match your preference for non-capitalized looks */}
          <h2 className="text-[20px] font-black tracking-tighter uppercase">
            Best Sellers
          </h2>
          <p className="text-[11px] text-gray-400 font-bold uppercase tracking-[0.2em] mt-1">
            Clinical results at home
          </p>
        </div>

        {/* ⬅ LEFT ARROW */}
        <button
          onClick={() => scroll("left")}
          disabled={!canScrollLeft}
          className={`absolute left-4 top-[55%] -translate-y-1/2 z-40 bg-white border p-3 rounded-full hidden lg:flex transition-all
            ${canScrollLeft ? "hover:bg-black hover:text-white shadow-md border-gray-200" : "opacity-10 cursor-not-allowed border-gray-100"}`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        {/*  PRODUCT ROW */}
        <div
          ref={scrollRef}
          className="flex flex-nowrap gap-[6px] sm:gap-3 md:gap-4 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-6"
        >
          {homeProducts.map((product) => (
            <div
              key={product.slug}
              className="
                min-w-[48%]      /* 2 products visible on Android */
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
          className={`absolute right-4 top-[55%] -translate-y-1/2 z-40 bg-white border p-3 rounded-full hidden lg:flex transition-all
            ${canScrollRight ? "hover:bg-black hover:text-white shadow-md border-gray-200" : "opacity-10 cursor-not-allowed border-gray-100"}`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>

        {/* VIEW ALL PRODUCTS BUTTON */}
        <div className="flex justify-center mt-12 md:mt-20">
          <Link
            href="/shop"
            className="inline-block border border-black px-14 py-4 text-[13px] font-bold text-black hover:bg-black hover:text-white transition-all duration-500 ease-in-out uppercase tracking-widest"
          >
            View all products
          </Link>
        </div>
      </section>

      {/* CONCERN SECTION (placeholder for future filter-based content) */}
      <section id="concerns" className="bg-[#FAF7F2] border-y border-gray-200 py-16 px-4 md:px-10 mt-4 scroll-mt-28">
        <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row items-start md:items-center gap-10">
          <div className="md:w-1/2">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-400">
              Skin concerns
            </p>
            <h2 className="mt-3 text-[22px] md:text-[26px] font-black tracking-tight leading-snug">
              Start with what your skin is trying to tell you.
            </h2>
            <p className="mt-4 text-[13px] md:text-[14px] text-gray-700 leading-relaxed">
              Whether you are dealing with breakouts, dullness, dark spots or sensitivity, Brown
              Sugar is designed to slot into your existing routine instead of replacing it
              overnight. Very soon, you&apos;ll be able to browse the range by concern and build a
              calm, targeted ritual around what your skin actually needs.
            </p>
            <p className="mt-4 text-[12px] text-gray-500">
              We are currently working with dermatologists and real customer feedback to map every
              formula to specific concerns like acne, pigmentation, dehydration and barrier repair.
              Stay tuned — this space will soon become your starting point to shop by concern.
            </p>
          </div>
          <div className="md:w-1/2 grid grid-cols-2 gap-3 text-[11px] text-gray-800">
            <div className="border border-gray-200 bg-white px-4 py-4 rounded-md">
              <p className="font-semibold uppercase tracking-[0.18em]">Acne &amp; breakouts</p>
              <p className="mt-2 text-[11px] text-gray-600">
                Gentle actives that help reduce congestion without stripping or stinging.
              </p>
            </div>
            <div className="border border-gray-200 bg-white px-4 py-4 rounded-md">
              <p className="font-semibold uppercase tracking-[0.18em]">Dark spots &amp; marks</p>
              <p className="mt-2 text-[11px] text-gray-600">
                Brightening botanicals and clinically studied actives for stubborn pigmentation.
              </p>
            </div>
            <div className="border border-gray-200 bg-white px-4 py-4 rounded-md">
              <p className="font-semibold uppercase tracking-[0.18em]">Sensitive barrier</p>
              <p className="mt-2 text-[11px] text-gray-600">
                Barrier-respecting formulas that calm irritation instead of overwhelming your skin.
              </p>
            </div>
            <div className="border border-gray-200 bg-white px-4 py-4 rounded-md">
              <p className="font-semibold uppercase tracking-[0.18em]">Dull, tired skin</p>
              <p className="mt-2 text-[11px] text-gray-600">
                Hydrating, glow-supporting textures that feel like a reset at the end of the day.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* VIDEO STORIES SECTION (dynamic, card-style zig-zag layout) */}
      <section className="bg-black text-white py-20 overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-4 md:px-10">
          <div className="mb-20 text-center md:text-left">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-gray-500">Inside Brown Sugar</p>
            <h2 className="mt-4 text-3xl md:text-5xl font-black tracking-tighter max-w-3xl">The intersection of ritual and clinical science.</h2>
          </div>

          <div className="space-y-32">
            {videoStories.map((video, index) => {
              const isReversed = index % 2 === 1;
              return (
                <div
                  key={index}
                  className={`flex flex-col items-center gap-10 md:gap-20 ${isReversed ? "md:flex-row-reverse" : "md:flex-row"
                    }`}
                >
                  {/* Video Block (Wide Aspect) */}
                  <div className="w-full md:w-[60%] aspect-video bg-neutral-900 relative group overflow-hidden">
                    <video
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-700"
                      src={video.src}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <div className="absolute bottom-6 left-6">
                      <p className="text-white text-[10px] uppercase font-black tracking-[0.3em] opacity-60 group-hover:opacity-100 transition-opacity">
                        {video.label} Footage
                      </p>
                    </div>
                    {/* Minimalist Play Icon purely for aesthetic */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500">
                      <div className="w-16 h-16 border border-white/20 rounded-full flex items-center justify-center backdrop-blur-md">
                        <div className="w-0 h-0 border-t-[8px] border-t-transparent border-l-[12px] border-l-white border-b-[8px] border-b-transparent ml-1" />
                      </div>
                    </div>
                  </div>

                  {/* Text Block */}
                  <div className="w-full md:w-[40%] text-center md:text-left">
                    <h3 className="text-2xl md:text-4xl font-black tracking-tighter mb-6 leading-[1.1]">
                      {video.title}
                    </h3>
                    <p className="text-gray-400 text-sm md:text-lg leading-relaxed mb-8 font-medium">
                      {video.description}
                    </p>
                    <div className="inline-block border border-gray-800 px-6 py-3 text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
                      Standard Verified Formula
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}