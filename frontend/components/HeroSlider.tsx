"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { Banner } from "@/lib/banners";

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export default function HeroSlider({ initialBanners = [] }: { initialBanners?: Banner[] }) {
  const [banners, setBanners] = useState<Banner[]>(initialBanners);
  const [current, setCurrent] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync if server props change
  useEffect(() => {
    setBanners(initialBanners);
    setCurrent((prev) => (prev >= initialBanners.length ? 0 : prev));
  }, [initialBanners]);

  // Live refresh helper called by Supabase Realtime subscription
  const refreshBanners = useCallback(async () => {
    const { data, error } = await supabase
      .from("banners")
      .select(
        "id, image_url, title, subtitle, target_url, show_button, button_text, object_fit, duration_ms, sort_order, is_active, created_at, updated_at"
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (!error && Array.isArray(data)) {
      setBanners(data as Banner[]);
      setCurrent((prev) => (data.length === 0 ? 0 : prev >= data.length ? 0 : prev));
    }
  }, []);

  // Subscribe to Supabase Realtime for instant live updates across open user tabs
  useEffect(() => {
    const channel = supabase
      .channel("public-banners-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "banners" },
        () => {
          refreshBanners();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshBanners]);

  const hasMultipleSlides = banners.length > 1;
  const slidesWithClone = hasMultipleSlides ? [...banners, banners[0]] : banners;

  const getSlideDuration = (index: number) => {
    if (banners.length === 0) return 5000;
    const slideIndex = index >= banners.length ? 0 : index;
    return banners[slideIndex]?.duration_ms ?? 5000;
  };

  const nextSlide = useCallback(() => {
    if (!hasMultipleSlides) return;
    setIsTransitioning(true);
    setCurrent((prev) => prev + 1);
  }, [hasMultipleSlides]);

  // Auto-advance using this slide's duration
  useEffect(() => {
    if (!hasMultipleSlides) return;
    if (current === slidesWithClone.length - 1) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      nextSlide();
    }, getSlideDuration(current));
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [current, hasMultipleSlides, slidesWithClone.length, banners, nextSlide]);

  // Handle seamless jump from clone back to real first slide
  useEffect(() => {
    if (!hasMultipleSlides) return;
    if (current === slidesWithClone.length - 1) {
      const timer = setTimeout(() => {
        setIsTransitioning(false);
        setCurrent(0);
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [current, hasMultipleSlides, slidesWithClone.length]);

  const prevSlide = () => {
    if (!hasMultipleSlides) return;
    setIsTransitioning(true);
    if (current === 0) {
      setIsTransitioning(false);
      setCurrent(banners.length);
      setTimeout(() => {
        setIsTransitioning(true);
        setCurrent(banners.length - 1);
      }, 10);
    } else {
      setCurrent((prev) => prev - 1);
    }
  };

  // --- TOUCH SWIPE EVENT HANDLERS ---
  const minSwipeDistance = 50;

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    if (distance > minSwipeDistance) nextSlide();
    if (distance < -minSwipeDistance) prevSlide();
  };

  if (banners.length === 0) {
    return null;
  }

  return (
    <section className="relative w-full bg-white pt-16 md:pt-20 overflow-hidden">
      <div className="w-full group">
        <div
          className="relative w-full aspect-[2.3/1] overflow-hidden bg-white"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* SLIDER TRACK */}
          <div
            className={`flex w-full h-full ${
              isTransitioning ? "transition-transform duration-700 ease-in-out" : ""
            }`}
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {slidesWithClone.map((slide, index) => {
              const fitClass =
                slide.object_fit === "fill"
                  ? "object-fill"
                  : slide.object_fit === "cover"
                  ? "object-cover"
                  : "object-contain";

              const targetUrl = (slide.target_url || "").trim();
              const hasLink = Boolean(targetUrl);
              const showButton = hasLink && Boolean(slide.show_button);
              const makeWholeBannerClickable = hasLink && !slide.show_button;
              const external = isExternalUrl(targetUrl);
              const buttonLabel = (slide.button_text || "").trim() || "Shop Now";

              const imageElement = (
                <Image
                  src={slide.image_url}
                  alt={slide.title || `Banner ${index + 1}`}
                  fill
                  priority={index === 0}
                  className={fitClass}
                  sizes="(max-width: 1440px) 100vw, 1440px"
                />
              );

              return (
                <div
                  key={`${slide.id}-${index}`}
                  className="relative w-full h-full flex-shrink-0 bg-white"
                >
                  {makeWholeBannerClickable ? (
                    external ? (
                      <a
                        href={targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative block w-full h-full cursor-pointer"
                        aria-label={slide.title || `Banner ${index + 1}`}
                      >
                        {imageElement}
                      </a>
                    ) : (
                      <Link
                        href={targetUrl}
                        className="relative block w-full h-full cursor-pointer"
                        aria-label={slide.title || `Banner ${index + 1}`}
                      >
                        {imageElement}
                      </Link>
                    )
                  ) : (
                    imageElement
                  )}

                  {/* Overlaid "Shop Now" button — only rendered when link exists AND show_button is enabled */}
                  {showButton &&
                    (external ? (
                      <a
                        href={targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute bottom-4 sm:bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 z-20 px-5 sm:px-7 py-2 sm:py-2.5 rounded-full bg-black text-white text-xs sm:text-sm font-medium tracking-wide shadow-md hover:bg-neutral-800 transition-colors"
                      >
                        {buttonLabel}
                      </a>
                    ) : (
                      <Link
                        href={targetUrl}
                        className="absolute bottom-4 sm:bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 z-20 px-5 sm:px-7 py-2 sm:py-2.5 rounded-full bg-black text-white text-xs sm:text-sm font-medium tracking-wide shadow-md hover:bg-neutral-800 transition-colors"
                      >
                        {buttonLabel}
                      </Link>
                    ))}
                </div>
              );
            })}
          </div>

          {/* LEFT / RIGHT ARROWS */}
          {hasMultipleSlides && (
            <>
              <button
                onClick={prevSlide}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 flex items-center justify-center bg-white/80 backdrop-blur-sm rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-white"
                aria-label="Previous slide"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="black"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>

              <button
                onClick={nextSlide}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 flex items-center justify-center bg-white/80 backdrop-blur-sm rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-white"
                aria-label="Next slide"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="black"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </>
          )}
        </div>

        {/* NAVIGATION DOTS */}
        {hasMultipleSlides && (
          <div className="flex justify-center gap-2 mt-4 z-20">
            {banners.map((banner, index) => {
              const isActive =
                current === index || (current === banners.length && index === 0);
              return (
                <button
                  key={banner.id}
                  onClick={() => {
                    setIsTransitioning(true);
                    setCurrent(index);
                  }}
                  aria-label={`Go to slide ${index + 1}`}
                  className={`h-[2px] transition-all duration-500 ${
                    isActive ? "w-10 bg-black" : "w-3 bg-gray-300 hover:bg-gray-400"
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
