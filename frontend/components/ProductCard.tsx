import Image from "next/image";
import Link from "next/link";

type ProductCardProps = {
  slug: string;
  name: string;
  price: string;
  image: string;
  concern?: string;
};

export default function ProductCard({
  slug,
  name,
  price,
  image,
  concern,
}: ProductCardProps) {
  return (
    <div className="w-full">
      
      {/* PRODUCT IMAGE (TALL LIKE MINIMALIST) */}
      <Link href={`/product/${slug}`}>
        <div className="relative w-full bg-gray-100 aspect-[3/4]">
          <Image
            src={image}
            alt={name}
            fill
            className="object-contain"
          />
        </div>
      </Link>

      {/* PRODUCT TEXT */}
      <div className="mt-4 text-left">
            <h3 className="text-[14px] font-medium leading-snug">
            {name}
            </h3>

            {concern && (
            <p className="mt-2 text-[13px] text-gray-600 leading-snug">
                {concern}
            </p>
            )}

            <p className="mt-2 text-[14px] font-medium">
            On sale from {price}
            </p>
      </div>

      {/* ADD TO CART BUTTON (ALWAYS VISIBLE) */}
      <button
        className="
          w-full bg-black text-white
          py-4 mt-4
          text-[13px] uppercase tracking-[0.15em]"
        >
        Add to Cart
      </button>
    </div>
  );
}
