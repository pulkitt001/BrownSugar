"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import StarRating from "@/components/StarRating";

type ProductCardProps = {
  slug: string;
  name: string;
  price: string;
  mrp?: string | number;
  images: string[];
  concern?: string;
  ratingStats?: {
    average: number;
    totalCount: number;
  };
};

export default function ProductCard({
  slug,
  name,
  price,
  mrp,
  images,
  concern,
  ratingStats,
}: ProductCardProps) {
  const { addToCart, cartItems, updateQuantity } = useCart();
  const [currentIdx, setCurrentIdx] = useState(0);

  const sellingPrice = Number(price);
  const parsedMrp = mrp != null ? Number(mrp) : NaN;
  const displayMrp = !isNaN(parsedMrp) && parsedMrp > sellingPrice ? parsedMrp : sellingPrice;
  const discount = displayMrp > sellingPrice ? Math.round(((displayMrp - sellingPrice) / displayMrp) * 100) : 0;

  // Check if item is already in cart to toggle UI
  const cartItem = cartItems.find((item) => item.slug === slug);
  const isInCart = !!cartItem;

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    setCurrentIdx((prev) => (prev + 1) % images.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    setCurrentIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  return (
    <div className="w-full bg-white border border-gray-200 flex flex-col h-full overflow-hidden snap-start hover:shadow-md transition-shadow">

      {/* IMAGE SECTION */}
      <div className="relative group w-full aspect-[4/5] bg-[#FBFBFB] overflow-hidden border-b border-gray-100">
        {discount > 0 && (
          <div className="absolute top-3 left-0 z-20 pointer-events-none">
            <div className="relative bg-[#E8F5E9] text-[#2E7D32] text-[13px] sm:text-[14px] font-bold tracking-wide pl-3.5 pr-4 py-1.5 sm:py-2 rounded-r-md shadow-[0_2px_8px_rgba(46,125,50,0.18)] ring-1 ring-[#C8E6C9]">
              {discount}% OFF
              <span
                className="absolute left-0 -bottom-[5px] w-0 h-0 border-t-[5px] border-t-[#A5D6A7] border-r-[5px] border-r-transparent"
                aria-hidden
              />
            </div>
          </div>
        )}
        <Link href={`/product/${slug}`} className="block h-full">
          <div
            className="flex h-full transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${currentIdx * 100}%)` }}
          >
            {images.map((img, idx) => (
              <div key={idx} className="relative min-w-full h-full">
                <Image
                  src={img.replace(/\\/g, '/')}
                  alt={`${name} image ${idx + 1}`}
                  fill
                  className="object-contain p-4"
                  sizes="(max-width: 640px) 50vw, 25vw"
                />
                {images.length > 1 && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
                    {images.map((_, dotIdx) => (
                      <span
                        key={dotIdx}
                        className={`h-1 w-1 rounded-full transition-all ${dotIdx === currentIdx ? "bg-black w-3" : "bg-gray-300"
                          }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Link>

        {images.length > 1 && (
          <>
            <button
              onClick={prevImage}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-30 bg-white/90 p-2.5 rounded-full shadow-md md:opacity-0 md:group-hover:opacity-100 transition-opacity active:scale-95"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="3">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              onClick={nextImage}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-30 bg-white/90 p-2.5 rounded-full shadow-md md:opacity-0 md:group-hover:opacity-100 transition-opacity active:scale-95"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="3">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* TEXT SECTION */}
      <div className="flex flex-col flex-grow">
        <div className="px-4 pt-4">
          <h3 className="text-[12px] font-semibold text-gray-900 leading-tight line-clamp-2 min-h-[40px]">
            {name}
            <p className="mt-1 text-[12px] text-gray-500 line-clamp-1">{concern}</p>
          </h3>

          <div className="flex items-center gap-1 mt-1">
            <StarRating rating={ratingStats?.average || 5} size={10} />
            <span className="text-[10px] font-bold text-gray-900">{ratingStats?.average || 0}</span>
            <span className="text-[10px] text-gray-400">({ratingStats?.totalCount || 0} reviews)</span>
          </div>

          <div className="mt-3 flex items-baseline gap-2 pb-4">
            {displayMrp > sellingPrice && (
              <>
                <span className="text-[14px] font-semibold text-black"> MRP </span>
                <span className="text-[12px] text-gray-400 line-through">₹{displayMrp}</span>
              </>
            )}
            <span className="text-[16px] font-bold text-black">₹{price}</span>
          </div>
        </div>

        {/* 🔹 DYNAMIC BUTTON SECTION */}
        <div className="mt-auto flex border-t border-black h-12 overflow-hidden group/btn">
          {isInCart ? (
            <>
              {/* Quantity Selector (Left 1/3) */}
              <div className="flex w-1/3 items-center justify-between bg-gray-100 border-r border-black">
                {cartItem.quantity <= 1 ? (
                  <button
                    onClick={() => updateQuantity(slug, -1)}
                    className="flex-1 h-full flex items-center justify-center hover:bg-red-50 text-gray-500 hover:text-red-500 transition-colors"
                    aria-label="Remove from cart"
                  >
                    <Trash2 size={14} />
                  </button>
                ) : (
                  <button
                    onClick={() => updateQuantity(slug, -1)}
                    className="flex-1 h-full flex items-center justify-center hover:bg-gray-200 transition-colors text-lg"
                  >
                    −
                  </button>
                )}
                <span className="font-bold text-[12px]">{cartItem.quantity}</span>
                <button
                  onClick={() => updateQuantity(slug, 1)}
                  className="flex-1 h-full flex items-center justify-center hover:bg-gray-200 transition-colors text-lg"
                >
                  +
                </button>
              </div>
              {/* Go to Cart / Added Info (Right 2/3) */}
              <Link
                href="/cart"
                className="w-2/3 bg-black text-white flex items-center justify-center text-[11px] font-black uppercase tracking-widest hover:bg-gray-800 transition-all active:scale-95"
              >
                View in Cart
              </Link>
            </>
          ) : (
            /* Main Add to Cart Button (Full Width initially) */
            <button
              onClick={(e) => {
                e.preventDefault();
                addToCart({ slug, name, price, image: images[0]?.replace(/\\/g, '/') || '' });
              }}
              className="w-full bg-black text-white flex items-center justify-center text-[11px] font-black uppercase tracking-widest hover:bg-gray-800 transition-all active:scale-95 transform group-hover/btn:translate-y-[-2px] shadow-[0_4px_0_0_rgba(0,0,0,1)] hover:shadow-none"
            >
              Add to cart
            </button>
          )}
        </div>
      </div>
    </div>
  );
}