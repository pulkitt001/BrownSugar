import HeroSlider from "@/components/HeroSlider";
import ProductCard from "@/components/ProductCard";
import { products } from "@/data/products";

export default function Home() {
  return (
    <>
      {/* HERO SECTION */}
      <HeroSlider />

      {/* PRODUCTS SECTION */}
      <section className="max-w-[1400px] mx-auto px-6 py-20">
        <div className="mb-16 text-center">
          <h2 className="text-[24px] font-semibold uppercase tracking-wide">
            Our Products
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-10 gap-y-20">
          {products.map((product) => (
            <ProductCard key={product.slug} {...product} />
          ))}
        </div>
      </section>
    </>
  );
}
