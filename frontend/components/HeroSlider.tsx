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
      className={`relative w-full overflow-hidden transition-all duration-700 ${
        scrolled ? "h-[55vh]" : "h-[50vh]"
      }`}
    >
      {heroSlides.map((slide, index) => (
        <div
          key={index}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            index === current ? "opacity-100" : "opacity-0"
          }`}
        >
          {/* Image */}
          <Image
            src={slide.image}
            alt={slide.title}
            fill
            priority={index === 0}
            className="object-cover"
          />

          {/* Overlay */}
          <div className="absolute inset-0 bg-black/20" />

          {/* Text */}
          <div className="absolute inset-0 flex items-center justify-center text-center">
            <div className="max-w-xl px-6 text-white">
              <h1 className="text-[28px] md:text-[34px] font-medium uppercase tracking-[0.18em]">
                {slide.title}
              </h1>
              <p className="mt-6 text-[13px] uppercase tracking-[0.15em] opacity-80">
                {slide.subtitle}
              </p>
            </div>
          </div>
        </div>
      ))}

      {/* Slider Dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
        {heroSlides.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrent(index)}
            className={`h-2 rounded-full transition-all duration-300 ${
              index === current
                ? "w-4 bg-white"
                : "w-2 bg-white/50"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
