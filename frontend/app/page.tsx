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
  const [concerns, setConcerns] = useState<any[]>([]);
  const [concernsLoading, setConcernsLoading] = useState(true);
  // 🔹 Future-safe: video story content lives in data, not markup
  const videoStories = [
    {
      src: "/BS_assets/v1.mp4",
      label: "Clinical",
      title: "From kitchen ritual to clinical-grade care",
      description:
        "Brown Sugar started as a family recipe, refined with dermatologists to bring slow beauty rituals into your everyday routine.",
    },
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
  

  const [scrollProgress, setScrollProgress] = useState(0);

  // --- NEW: State & Ref for Concerns Slider ---
  const concernsScrollRef = useRef<HTMLDivElement>(null);
  const [concernsScrollProgress, setConcernsScrollProgress] = useState(0);

  const checkScroll = () => {
    // Best Sellers Slider
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
      
      const maxScroll = scrollWidth - clientWidth;
      const progress = maxScroll > 0 ? scrollLeft / maxScroll : 0;
      setScrollProgress(progress);
    }
    
    // Concerns Slider
    if (concernsScrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = concernsScrollRef.current;
      const maxScroll = scrollWidth - clientWidth;
      const progress = maxScroll > 0 ? scrollLeft / maxScroll : 0;
      setConcernsScrollProgress(progress);
    }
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

    const fetchConcerns = async () => {
      setConcernsLoading(true);
      const { data } = await supabase
        .from('concerns')
        .select('id, name, image_url')
        .order('created_at', { ascending: true });
      if (data) {
        setConcerns(data.filter(c => c.name.toLowerCase() !== 'acne'));
      }
      setConcernsLoading(false);
    };

    fetchTopProducts();
    fetchConcerns();
  }, []);

  useEffect(() => {
    checkScroll();
    const bRef = scrollRef.current;
    const cRef = concernsScrollRef.current;
    
    bRef?.addEventListener("scroll", checkScroll);
    cRef?.addEventListener("scroll", checkScroll);
    window.addEventListener("resize", checkScroll);
    
    return () => {
      bRef?.removeEventListener("scroll", checkScroll);
      cRef?.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [homeProducts, concerns]);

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

        {/* PROGRESS BAR INDICATOR (Custom animated slider indicator) */}
        <div className="max-w-[200px] mx-auto mt-6 md:mt-8">
          <div className="h-[2px] w-full bg-gray-200 relative overflow-hidden">
             {/* Use absolute positioning to move a fixed-width indicator along the track, similar to BeMinimalist */}
             <div 
                className="absolute top-0 left-0 h-full w-[30%] bg-black transition-transform duration-300 ease-out"
                style={{ transform: `translateX(${scrollProgress * (100 / 0.3 - 100)}%)` }}
             />
          </div>
        </div>

        {/* VIEW ALL PRODUCTS BUTTON */}
        <div className="flex justify-center mt-12">
          <Link
            href="/shop"
            className="inline-block border border-black px-14 py-4 text-[13px] font-bold text-black hover:bg-black hover:text-white transition-all duration-500 ease-in-out uppercase tracking-widest"
          >
            View all products
          </Link>
        </div>
      </section>

      {/* DYNAMIC SHOP BY CONCERNS SECTION */}
      <section id="concerns" className="py-12 md:py-16 px-4 md:px-10 max-w-[1440px] mx-auto scroll-mt-28">
        <h2 className="text-3xl font-bold tracking-tight mb-8 md:mb-10 text-center md:text-left">
          Shop by Concerns
        </h2>

        {concernsLoading ? (
            <div className="flex justify-center py-10">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-black"></div>
            </div>
        ) : concerns.length === 0 ? (
             <div className="text-center py-10 text-gray-400">
                No concerns available at the moment.
             </div>
        ) : (
            <>
              <div 
                ref={concernsScrollRef}
                className="flex flex-nowrap md:justify-center gap-4 md:gap-6 overflow-x-auto md:overflow-hidden scrollbar-hide snap-x md:snap-none snap-mandatory pb-6 px-1"
              >
                  {concerns.map((concern) => (
                      <Link 
                          key={concern.id} 
                          href={`/shop?concern_id=${concern.id}&concern_name=${encodeURIComponent(concern.name)}`}
                          className="
                              group flex flex-col items-center justify-center
                              min-w-[calc(50%-8px)] 
                              md:min-w-[calc(33.3333%-16px)] 
                              lg:min-w-[calc(25%-18px)] 
                              snap-start
                          "
                      >
                          <div className="w-[85%] md:w-[80%] aspect-square relative bg-transparent overflow-hidden mb-4">
                              {concern.image_url ? (
                                  <img 
                                      src={concern.image_url} 
                                      alt={concern.name}
                                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-700 ease-in-out" 
                                  />
                              ) : (
                                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                                      No Image
                                  </div>
                              )}
                          </div>
                          <p className="text-sm font-medium text-center text-gray-800 group-hover:underline underline-offset-4 decoration-1">
                              {concern.name}
                          </p>
                      </Link>
                  ))}
              </div>

              {/* PROGRESS BAR INDICATOR FOR CONCERNS */}
              <div className="max-w-[200px] mx-auto mt-2 md:mt-4 md:hidden">
                <div className="h-[2px] w-full bg-gray-200 relative overflow-hidden">
                   <div 
                      className="absolute top-0 left-0 h-full w-[30%] bg-black transition-transform duration-300 ease-out"
                      style={{ transform: `translateX(${concernsScrollProgress * (100 / 0.3 - 100)}%)` }}
                   />
                </div>
              </div>
            </>
        )}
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
