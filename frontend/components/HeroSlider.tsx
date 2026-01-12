"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { heroSlides } from "@/data/heroSlides";

export default function HeroSlider() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % heroSlides.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  return (
    /* 🔹 FIX: We use 'min-h' instead of 'h-vh' to ensure it never collapses on Android.
       The pt-20 keeps it clear of the Navbar. 
    */
    <section className="relative w-full bg-white pt-20 overflow-hidden">
      
      {/* 🔹 MAIN WRAPPER: 
          On Mobile: The height is fixed to 250px so it doesn't look like a "huge wall".
          On Desktop: It expands to 500px for a premium banner feel.
      */}
      <div className="relative w-full h-[250px] sm:h-[350px] md:h-[450px] lg:h-[500px]">
        {heroSlides.map((slide, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === current ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* 🔹 IMAGE LOGIC: 
                On Android: 'object-contain' ensures your logo and text aren't cut off.
                On Desktop: 'object-cover' ensures it fills the wide screen.
            */}
            <Image
              src="/BS_assets/hero_img.jpg" 
              alt="Brownsugar Skincare"
              fill
              priority={index === 0}
              className="object-contain md:object-cover lg:object-fill"
            />
          </div>
        ))}

        {/* 🔹 NAVIGATION DOTS: Positioned higher up so they don't overlap your "Best Sellers" text */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3 z-20">
          {heroSlides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrent(index)}
              className={`h-[2px] transition-all duration-500 bg-black ${
                index === current ? "w-10" : "w-4 opacity-20"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}