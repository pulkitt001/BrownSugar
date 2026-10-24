"use client";

import Image from "next/image";
import { useEffect, useState, useRef } from "react";
import { heroSlides } from "@/data/heroSlides";

export default function HeroSlider() {
  const slidesWithClone = [...heroSlides, heroSlides[0]];
  const [current, setCurrent] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const getSlideDuration = (index: number) => {
    const slideIndex = index >= heroSlides.length ? 0 : index;
    return heroSlides[slideIndex]?.durationMs ?? 5000;
  };

  const nextSlide = () => {
    setIsTransitioning(true);
    setCurrent((prev) => prev + 1);
  };

  // Auto-advance using this slide's duration (new banner stays 8s)
  useEffect(() => {
    if (current === slidesWithClone.length - 1) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      nextSlide();
    }, getSlideDuration(current));
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [current, slidesWithClone.length]);

  // Handle the "Jump" from clone back to real first slide for seamlessness
  useEffect(() => {
    if (current === slidesWithClone.length - 1) {
      const timer = setTimeout(() => {
        setIsTransitioning(false);
        setCurrent(0);
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [current, slidesWithClone.length]);

  const prevSlide = () => {
    setIsTransitioning(true);
    if (current === 0) {
      // If at start, jump to clone instantly then slide to last real image
      setIsTransitioning(false);
      setCurrent(heroSlides.length);
      setTimeout(() => {
        setIsTransitioning(true);
        setCurrent(heroSlides.length - 1);
      }, 10);
    } else {
      setCurrent((prev) => prev - 1);
    }
  };

  // --- TOUCH SWIPE EVENT HANDLERS ---
  const minSwipeDistance = 50;

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null); // otherwise the swipe is fired even with usual touch events
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    
    if (isLeftSwipe) {
      nextSlide();
    }
    if (isRightSwipe) {
      prevSlide();
    }
  };

  return (
    <section className="relative w-full bg-white pt-16 md:pt-20 overflow-hidden">
      {/* Container aligned with Navbar Content (1440px) */}
      <div className="w-full group">
        <div 
          className="relative w-full aspect-[2.3/1] overflow-hidden bg-white"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >

          {/* SLIDER TRACK */}
          <div
            className={`flex w-full h-full ${isTransitioning ? "transition-transform duration-700 ease-in-out" : ""}`}
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {slidesWithClone.map((slide, index) => {
              const fitClass = slide.objectFit === "fill"
                ? "object-fill"
                : slide.objectFit === "cover"
                ? "object-cover"
                : "object-contain";

              return (
                <div 
                  key={index} 
                  className="relative w-full h-full flex-shrink-0 bg-white"
                >
                  <Image
                    src={slide.image}
                    alt={`Banner ${index + 1}`}
                    fill
                    priority={index === 0}
                    className={fitClass}
                    sizes="(max-width: 1440px) 100vw, 1440px"
                  />
                </div>
              );
            })}
          </div>

          {/* 🔹 LEFT BUTTON */}
          <button
            onClick={prevSlide}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 flex items-center justify-center bg-white/80 backdrop-blur-sm rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-white"
            aria-label="Previous slide"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
          </button>

          {/* 🔹 RIGHT BUTTON */}
          <button
            onClick={nextSlide}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 flex items-center justify-center bg-white/80 backdrop-blur-sm rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-white"
            aria-label="Next slide"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
          </button>
        </div>

        {/* NAVIGATION DOTS BELOW THE SLIDER */}
        <div className="flex justify-center gap-2 mt-4 z-20">
          {heroSlides.map((_, index) => {
            const isActive = current === index || (current === heroSlides.length && index === 0);
            return (
              <button
                key={index}
                onClick={() => {
                  setIsTransitioning(true);
                  setCurrent(index);
                }}
                className={`h-[2px] transition-all duration-500 ${
                  isActive ? "w-10 bg-black" : "w-3 bg-gray-300 hover:bg-gray-400"
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
