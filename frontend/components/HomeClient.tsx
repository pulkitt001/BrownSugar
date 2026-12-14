"use client";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import HeroSlider from "@/components/HeroSlider";
import ProductCard from "@/components/ProductCard";
import type { Banner } from "@/lib/banners";

export default function HomeClient({
  initialProducts,
  initialCategories,
  initialBanners = [],
}: {
  initialProducts: any[];
  initialCategories: any[];
  initialBanners?: Banner[];
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [homeProducts, setHomeProducts] = useState<any[]>(initialProducts);
  const categories = (initialCategories || []).filter((category) =>
    Boolean(category?.name && String(category.name).trim())
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#categories') {
      const timer = setTimeout(() => {
        document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, []);
  // 🔹 Future-safe: video story content lives in data, not markup
  const videoStories = [
    {
      src: "/BS_assets/v1.mp4",
      label: "Clinical",
      title: "From Proven Molecules to Visible Results.",
      description:
        "Clinically tested formulations designed for real, visible skin results.",
    },
    {
      src: "/Amez/HBF_vdo.mp4",
      label: "Clinical",
      title: "From Dermatological Testing to Visible Result.",
      description:
        "Backed by careful testing to ensure performance beyond the surface.",
    },
    {
      src: "/Amez/KFK_vdo.mp4",
      label: "Texture",
      title: "Where Every Texture Tells a Story.",
      description:
        " From the first touch to final glow, every step is made to elevate your skin.",
    },
    {
      src: "/Amez/SVC_vdo.mp4",
      label: "Science",
      title: "Real skin. Real care. Real results.",
      description:
        "We formulate for concerns like acne, dullness, and sensitivity with actives that respect your skin barrier — no filters, no unrealistic promises.",
    }
  ];


  const [scrollProgress, setScrollProgress] = useState(0);

  const categoriesScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollCategoriesLeft, setCanScrollCategoriesLeft] = useState(false);
  const [canScrollCategoriesRight, setCanScrollCategoriesRight] = useState(true);
  const [categoriesScrollProgress, setCategoriesScrollProgress] = useState(0);

  const updateSlider = (
    element: HTMLDivElement,
    setLeft: (value: boolean) => void,
    setRight: (value: boolean) => void,
    setProgress: (value: number) => void,
  ) => {
    const { scrollLeft, scrollWidth, clientWidth } = element;
    setLeft(scrollLeft > 0);
    setRight(scrollLeft + clientWidth < scrollWidth - 1);
    const maxScroll = scrollWidth - clientWidth;
    setProgress(maxScroll > 0 ? scrollLeft / maxScroll : 0);
  };

  const checkScroll = () => {
    if (scrollRef.current) {
      updateSlider(scrollRef.current, setCanScrollLeft, setCanScrollRight, setScrollProgress);
    }
    if (categoriesScrollRef.current) {
      updateSlider(
        categoriesScrollRef.current,
        setCanScrollCategoriesLeft,
        setCanScrollCategoriesRight,
        setCategoriesScrollProgress,
      );
    }
  };



  useEffect(() => {
    checkScroll();
    const bRef = scrollRef.current;
    const cRef = categoriesScrollRef.current;

    bRef?.addEventListener("scroll", checkScroll);
    cRef?.addEventListener("scroll", checkScroll);
    window.addEventListener("resize", checkScroll);

    return () => {
      bRef?.removeEventListener("scroll", checkScroll);
      cRef?.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [homeProducts, categories]);

  const scrollRow = (ref: React.RefObject<HTMLDivElement | null>, dir: "left" | "right") => {
    if (!ref.current) return;
    ref.current.scrollBy({
      left: dir === "left" ? -ref.current.clientWidth : ref.current.clientWidth,
      behavior: "smooth",
    });
  };

  return (
    <>
      <HeroSlider initialBanners={initialBanners} />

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
          onClick={() => scrollRow(scrollRef, "left")}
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
          onClick={() => scrollRow(scrollRef, "right")}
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

      {categories.length > 0 && (
      <section id="categories" className="relative py-16 px-4 md:px-10 max-w-[1440px] mx-auto scroll-mt-28">
        <div className="mb-10 text-center">
          <h2 className="text-[20px] font-black tracking-tighter uppercase">
            Categories
          </h2>
          <p className="text-[11px] text-gray-400 font-bold uppercase tracking-[0.2em] mt-1">
            Shop by collection
          </p>
        </div>
            <button
              onClick={() => scrollRow(categoriesScrollRef, "left")}
              disabled={!canScrollCategoriesLeft}
              className={`absolute left-4 top-[55%] -translate-y-1/2 z-40 bg-white border p-3 rounded-full hidden lg:flex transition-all
                ${canScrollCategoriesLeft ? "hover:bg-black hover:text-white shadow-md border-gray-200" : "opacity-10 cursor-not-allowed border-gray-100"}`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <div
              ref={categoriesScrollRef}
              className="flex flex-nowrap items-start gap-4 md:gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-6"
            >
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/shop?category_id=${category.id}&category_name=${encodeURIComponent(category.name)}`}
                  className="group flex w-[168px] sm:w-[210px] md:w-[250px] lg:w-[300px] shrink-0 flex-col items-center snap-start"
                >
                  <div className="relative mb-4 aspect-square w-full overflow-hidden bg-transparent">
                    <img
                      src={(category.image_url || '/BS_assets/BS_LOGO.PNG').replace(/\\/g, '/')}
                      alt={category.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
                    />
                  </div>
                  <p className="text-sm font-medium text-center text-gray-800 group-hover:underline underline-offset-4 decoration-1">
                    {category.name}
                  </p>
                </Link>
              ))}
            </div>

            <button
              onClick={() => scrollRow(categoriesScrollRef, "right")}
              disabled={!canScrollCategoriesRight}
              className={`absolute right-4 top-[55%] -translate-y-1/2 z-40 bg-white border p-3 rounded-full hidden lg:flex transition-all
                ${canScrollCategoriesRight ? "hover:bg-black hover:text-white shadow-md border-gray-200" : "opacity-10 cursor-not-allowed border-gray-100"}`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>

            <div className="max-w-[200px] mx-auto mt-6 md:mt-8">
              <div className="h-[2px] w-full bg-gray-200 relative overflow-hidden">
                <div
                  className="absolute top-0 left-0 h-full w-[30%] bg-black transition-transform duration-300 ease-out"
                  style={{ transform: `translateX(${categoriesScrollProgress * (100 / 0.3 - 100)}%)` }}
                />
              </div>
            </div>
      </section>
      )}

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
