"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

type ProductCardProps = {
  slug: string;
  name: string;
  price: string;
  images: string[];
  concern?: string;
};

export default function ProductCard({
  slug,
  name,
  price,
  images,
  concern,
}: ProductCardProps) {
  const [currentIdx, setCurrentIdx] = useState(0);

  // 🔹 Forward Slide
  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    setCurrentIdx((prev) => (prev + 1) % images.length);
  };

  // 🔹 Backward Slide
  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    setCurrentIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  return (
    <div className="w-full group border border-gray-200 bg-white transition-shadow hover:shadow-sm overflow-hidden flex flex-col h-full relative snap-start">
      
      {/* PRODUCT IMAGE SECTION */}
      <div className="relative w-full bg-[#FBFBFB] aspect-[4/5] overflow-hidden border-b border-gray-100">
        <Link href={`/product/${slug}`}>
          {/* 🔹 SLIDING IMAGE WRAPPER */}
          <div 
            className="flex w-full h-full transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${currentIdx * 100}%)` }}
          >
            {images.map((img, idx) => (
              <div key={idx} className="relative min-w-full h-full">
                <Image
                  src={img}
                  alt={`${name} - view ${idx + 1}`}
                  fill
                  className="object-cover p-2"
                  sizes="(max-width: 768px) 50vw, 25vw"
                />
              </div>
            ))}
          </div>
        </Link>

        {/* ⬅️ LEFT ARROW */}
        {images.length > 1 && (
          <button
            onClick={prevImage}
            className="absolute left-1 top-1/2 -translate-y-1/2 z-10 bg-white/50 backdrop-blur-sm p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black hover:text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
        )}

        {/* ➡️ RIGHT ARROW */}
        {images.length > 1 && (
          <button
            onClick={nextImage}
            className="absolute right-1 top-1/2 -translate-y-1/2 z-10 bg-white/50 backdrop-blur-sm p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black hover:text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        )}

        {/* Clinical Badge  */}
        <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm px-2 py-0.5 text-[8px] font-black uppercase tracking-widest border border-gray-300">
          Derma Tested
        </div>
      </div>

      {/* PRODUCT TEXT SECTION */}
      <div className="mt-3 text-left px-3 flex-grow">
          <h3 className="text-[12px] font-bold tracking-tight text-black uppercase line-clamp-2 [cite: 88, 153]">
            {name}
          </h3>
          {concern && (
            <p className="mt-1 text-[11px] text-gray-500 font-medium italic truncate [cite: 5, 84]">
                {concern}
            </p>
          )}
          <div className="mt-2 flex items-center gap-2">
              <span className="text-[13px] font-black text-black">₹{price}</span>
              <span className="text-[10px] text-gray-400 line-through">MRP ₹{Number(price) + 250}</span>
          </div>
      </div>

      {/* ADD TO CART BUTTON */}
      <div className="px-3 pb-3">
        <button className="w-full bg-black text-white py-2.5 mt-3 text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-gray-800 transition-colors">
          Add to Cart
        </button>
      </div>
    </div>
  );
}