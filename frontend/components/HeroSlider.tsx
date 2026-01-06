"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { heroSlides } from "@/data/heroSlides";

export default function HeroSlider() {
  const [current, setCurrent] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  // 🔹 Auto slide effect
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % heroSlides.length);
    }, 4500);

    return () => clearInterval(interval);
  }, []);

  // 🔹 Scroll shrink effect
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 80);
    };

    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      className={`relative w-full overflow-hidden transition-all duration-700 bg-[#F3F3F3] ${
        scrolled ? "h-[65vh]" : "h-[75vh]"
      }`}
    >
      {heroSlides.map((slide, index) => (
        <div
          key={index}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            index === current ? "opacity-100" : "opacity-0"
          }`}
        >
          {/* FIX: Changed 'object-cover' to 'object-contain' to prevent cropping.
            Added 'object-center' to keep the product/model focused.
          */}
          <Image
            src="/BS_assets/hero_img.jpg"
            alt="Brownsugar Skincare"
            fill
            priority={index === 0}
            className="object-contain object-center p-4 md:p-8" 
          />

          {/* Minimalist Text Overlay - Sourced from Catalogue */}
          {/* <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 bg-black/5">
             <span className="text-black text-[12px] font-bold uppercase tracking-[0.3em] mb-4">
               Ever Dermatological Tested [cite: 3]
             </span>
             <h1 className="text-3xl md:text-5xl font-black text-black uppercase tracking-tighter mb-6">
               Expertly Crafted [cite: 4] <br/> For Every Skin [cite: 4]
             </h1>
             <button className="border-2 border-black px-8 py-3 text-sm font-bold uppercase tracking-widest hover:bg-black hover:text-white transition-all">
               Shop the Collection
             </button>
          </div> */}
        </div>
      ))}

      {/* Slider Dots */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-3">
        {heroSlides.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrent(index)}
            className={`h-1 transition-all duration-500 bg-black ${
              index === current ? "w-12" : "w-6 opacity-20"
            }`}
          />
        ))}
      </div>
    </section>
  );
}