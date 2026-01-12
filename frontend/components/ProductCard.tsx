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

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    setCurrentIdx((prev) => (prev + 1) % images.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    setCurrentIdx((prev) =>
      prev === 0 ? images.length - 1 : prev - 1
    );
  };

  return (
    <div className="w-full bg-white border border-gray-200 flex flex-col h-full overflow-hidden snap-start">

      {/* IMAGE SECTION */}
      <div className="relative group w-full aspect-[4/5] bg-[#FBFBFB] overflow-hidden border-b border-gray-100">
        <Link href={`/product/${slug}`} className="block h-full">
          <div
            className="flex h-full transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${currentIdx * 100}%)` }}
          >
            {images.map((img, idx) => (
              <div key={idx} className="relative min-w-full h-full">
                <Image
                  src={img}
                  alt={`${name} image ${idx + 1}`}
                  fill
                  className="object-cover p-2"
                  sizes="(max-width: 640px) 50vw, 25vw"
                />

                {/* DOT INDICATORS */}
                {images.length > 1 && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                    {images.map((_, dotIdx) => (
                      <span
                        key={dotIdx}
                        className={`h-1.5 w-1.5 rounded-full transition ${
                          dotIdx === currentIdx
                            ? "bg-gray-700"
                            : "bg-gray-300"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Link>

        {/* LEFT ARROW */}
        {images.length > 1 && (
          <button
            onClick={prevImage}
            className="
              absolute left-1 top-1/2 -translate-y-1/2 z-10
              bg-white p-2 rounded-full border border-gray-200 shadow
              opacity-100 md:opacity-0 md:group-hover:opacity-100
              transition
            "
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="black"
              strokeWidth="2.5"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        )}

        {/* RIGHT ARROW */}
        {images.length > 1 && (
          <button
            onClick={nextImage}
            className="
              absolute right-1 top-1/2 -translate-y-1/2 z-10
              bg-white p-2 rounded-full border border-gray-200 shadow
              opacity-100 md:opacity-0 md:group-hover:opacity-100
              transition
            "
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="black"
              strokeWidth="2.5"
            >
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        )}

        {/* BADGE */}
        <div className="absolute top-2 left-2 bg-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-black border border-gray-200">
          Derma Tested
        </div>
      </div>

      {/* TEXT SECTION */}
      <div className="px-3 pt-3 flex flex-col flex-grow">

        {/* FIXED TITLE HEIGHT */}
        <h3
          className="
            text-[12px]
            font-bold
            uppercase
            tracking-tight
            leading-snug
            line-clamp-2
            min-h-[32px]
          "
        >
          {name}
        </h3>

        {/* FIXED CONCERN HEIGHT */}
        <p className="mt-1 text-[11px] text-gray-500 italic line-clamp-1 min-h-[16px]">
          {concern || ""}
        </p>

        {/* PRICE (FIXED HEIGHT) */}
        <div className="mt-2 flex items-center gap-2 min-h-[24px]">
          <span className="text-[13px] font-black">₹{price}</span>
          <span className="text-[10px] text-gray-400 line-through">
            MRP ₹{Number(price) + 250}
          </span>
        </div>

        {/* CTA */}
        <button className="w-full bg-black text-white py-2.5 mt-auto text-[10px] font-bold uppercase tracking-widest hover:bg-gray-800 transition">
          Add to Cart
        </button>
      </div>
    </div>
  );
}
