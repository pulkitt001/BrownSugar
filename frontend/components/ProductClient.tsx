"use client";
import Image from 'next/image';
import Link from 'next/link';
import { Check, Trash2, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import ProductCard from '@/components/ProductCard';
import ProductReviews from '@/components/ProductReviews';
import StarRating from '@/components/StarRating';
import React, { useState, useRef, useEffect } from 'react';

type PackKey = 'pack4' | 'pack6';

type PackOption = {
  key: PackKey;
  label: string;
  image: string;
  mrp: number;
  price: number;
  units: number;
};

function buildPackOptions(product: any): PackOption[] {
  const options: PackOption[] = [];

  if (product.pack_of_4_enabled && product.pack_of_4_price != null) {
    options.push({
      key: 'pack4',
      label: 'Pack of 4',
      image: (product.pack_of_4_image || product.images?.[0] || '').replace(/\\/g, '/'),
      mrp: Number(product.pack_of_4_mrp ?? product.pack_of_4_price),
      price: Number(product.pack_of_4_price),
      units: 4,
    });
  }

  if (product.pack_of_6_enabled && product.pack_of_6_price != null) {
    options.push({
      key: 'pack6',
      label: 'Pack of 6',
      image: (product.pack_of_6_image || product.images?.[0] || '').replace(/\\/g, '/'),
      mrp: Number(product.pack_of_6_mrp ?? product.pack_of_6_price),
      price: Number(product.pack_of_6_price),
      units: 6,
    });
  }

  return options;
}

export default function ProductClient({ product, allProducts }: { product: any, allProducts: any[] }) {
  const { addToCart, cartItems, removeFromCart } = useCart();
  const [mainImage, setMainImage] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [hoveredPack, setHoveredPack] = useState<PackKey | null>(null);
  const [modalPack, setModalPack] = useState<PackKey | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [packToast, setPackToast] = useState<string | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const mainGalleryRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const packOptions = buildPackOptions(product);
  const singleCartItem = cartItems.find(item => item.slug === product.slug);
  const showViewInCart = !!singleCartItem && singleCartItem.quantity === quantity;

  const activeModalPack = modalPack
    ? packOptions.find(p => p.key === modalPack) || null
    : null;
  const modalPackInCart = modalPack
    ? cartItems.find(i => i.slug === `${product.slug}__${modalPack}`)
    : null;

  const sellingPrice = Number(product.price);
  const parsedMrp = product.mrp != null ? Number(product.mrp) : NaN;
  const mrp = !isNaN(parsedMrp) && parsedMrp > sellingPrice ? parsedMrp : sellingPrice;
  const discount = mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;
  const saveAmount = mrp - sellingPrice;

  const galleryPack = hoveredPack
    ? packOptions.find(p => p.key === hoveredPack) || null
    : null;
  const displayImage = galleryPack?.image || mainImage;

  useEffect(() => {
    if (product?.images?.length > 0) {
      setMainImage(product.images[0]);
    }
  }, [product]);

  useEffect(() => {
    const item = cartItems.find(i => i.slug === product.slug);
    if (item) setQuantity(item.quantity);
  }, [product.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lock scroll + hide navbar while pack modal is open
  useEffect(() => {
    if (!modalPack) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('pack-modal-open');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalPack(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('pack-modal-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [modalPack]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (sliderRef.current) {
      const { scrollLeft, clientWidth } = sliderRef.current;
      sliderRef.current.scrollTo({
        left: direction === 'left' ? scrollLeft - clientWidth : scrollLeft + clientWidth,
        behavior: 'smooth',
      });
    }
  };

  const openPackModal = (key: PackKey) => {
    const inCart = cartItems.find(i => i.slug === `${product.slug}__${key}`);
    setModalQty(inCart ? inCart.quantity : 1);
    setModalPack(key);
  };

  const showToast = (message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setPackToast(message);
    toastTimer.current = setTimeout(() => setPackToast(null), 3500);
  };

  const handleAddSingle = () => {
    addToCart({
      ...product,
      productSlug: product.slug,
      packType: null,
      image: (product.images?.[0] || '').replace(/\\/g, '/'),
      quantity,
      mrp,
      replaceQuantity: true,
    });
  };

  const handleAddPackFromModal = () => {
    if (!activeModalPack || !modalPack) return;
    addToCart({
      ...product,
      productSlug: product.slug,
      slug: `${product.slug}__${modalPack}`,
      packType: modalPack,
      name: `${product.name} (${activeModalPack.label})`,
      price: activeModalPack.price,
      mrp: activeModalPack.mrp,
      image: (activeModalPack.image || product.images?.[0] || '').replace(/\\/g, '/'),
      quantity: modalQty,
      id: `${product.id}__${modalPack}`,
      replaceQuantity: true,
    });
    setModalPack(null);
    showToast(`${activeModalPack.label} added to cart`);
  };

  const modalDiscount = activeModalPack && activeModalPack.mrp > activeModalPack.price
    ? Math.round(((activeModalPack.mrp - activeModalPack.price) / activeModalPack.mrp) * 100)
    : 0;
  const modalPricePerPc = activeModalPack
    ? Math.round(activeModalPack.price / activeModalPack.units)
    : 0;

  return (
    <main className="w-full max-w-[1440px] mx-auto px-4 md:px-10 py-6 md:py-20 bg-white text-black selection:bg-black selection:text-white overflow-x-hidden">

      {/* Pack added confirmation toast */}
      {packToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[310] animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-3 bg-white border border-green-200 shadow-lg px-4 py-3 rounded-sm min-w-[280px] max-w-[90vw]">
            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-green-100 text-green-600 shrink-0">
              <Check size={18} strokeWidth={3} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-black uppercase tracking-wide text-green-700 truncate">
                {packToast}
              </p>
              <Link href="/cart" className="text-[10px] font-bold uppercase tracking-widest text-gray-500 hover:text-black underline">
                View cart
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setPackToast(null)}
              className="text-gray-400 hover:text-black p-1"
              aria-label="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-24 items-start mb-16 md:mb-32">

        {/* GALLERY */}
        <div className="w-full space-y-4 md:space-y-6">
          {galleryPack?.image ? (
            <div className="relative w-full aspect-square bg-[#FBFBFB] rounded-sm border border-gray-50">
              <Image
                src={(displayImage || '').replace(/\\/g, '/')}
                alt={galleryPack.label}
                fill
                className="object-contain"
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
              />
            </div>
          ) : (
            <div
              ref={mainGalleryRef}
              className="flex w-full aspect-square bg-[#FBFBFB] overflow-x-auto snap-x snap-mandatory scrollbar-hide rounded-sm border border-gray-50"
              onScroll={(e) => {
                const element = e.currentTarget;
                const index = Math.round(element.scrollLeft / element.clientWidth);
                if (product.images[index] && product.images[index] !== mainImage) {
                  setMainImage(product.images[index]);
                }
              }}
            >
              {product.images.map((img: string, idx: number) => (
                <div key={idx} className="relative min-w-full h-full flex-shrink-0 snap-center">
                  <Image
                    src={img.replace(/\\/g, '/')}
                    alt={`${product.name} - ${idx + 1}`}
                    fill
                    className="object-contain"
                    priority={idx === 0}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2 md:gap-4 overflow-x-auto py-2 px-1 scrollbar-hide justify-start w-full">
            {product.images.map((img: string, idx: number) => (
              <button
                key={idx}
                onClick={() => {
                  setHoveredPack(null);
                  setMainImage(img);
                  if (mainGalleryRef.current) {
                    mainGalleryRef.current.scrollTo({
                      left: mainGalleryRef.current.clientWidth * idx,
                      behavior: 'smooth',
                    });
                  }
                }}
                className={`relative flex-shrink-0 w-16 h-16 md:w-20 md:h-20 border transition-all ${!galleryPack && mainImage === img ? 'border-black/10 scale-105' : 'border-transparent'}`}
              >
                <Image src={img.replace(/\\/g, '/')} alt="Thumbnail" fill className="object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* RIGHT CONTENT */}
        <div className="flex flex-col w-full">
          <h1 className="text-2xl md:text-4xl font-bold tracking-tight text-black leading-tight">
            {product.name}
          </h1>

          <div className="flex items-center gap-2 mt-3 md:mt-4">
            <StarRating rating={product.rating_avg !== undefined ? product.rating_avg : 5} size={12} />
            <a href="#reviews" className="text-[10px] md:text-[11px] font-black uppercase tracking-widest ml-1 border-b border-black cursor-pointer hover:text-gray-500 transition-colors">
              {product.rating_count !== undefined ? product.rating_count : (product.ratingStats?.totalCount || 0)} Reviews
            </a>
          </div>

          <p className="text-sm md:text-lg text-gray-500 mt-4 md:mt-6 leading-relaxed font-medium">
            {product.title || product.category}
          </p>

          {/* Compact pack cards — open popup on click */}
          {packOptions.length > 0 && (
            <div className="mt-8 md:mt-10 space-y-3">
              <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-400">
                Save more with packs
              </h4>
              <div className="flex flex-wrap gap-3">
                {packOptions.map((pack) => {
                  const packDiscount = pack.mrp > pack.price
                    ? Math.round(((pack.mrp - pack.price) / pack.mrp) * 100)
                    : 0;
                  const packInCart = cartItems.find(i => i.slug === `${product.slug}__${pack.key}`);
                  const pricePerPc = Math.round(pack.price / pack.units);

                  return (
                    <button
                      key={pack.key}
                      type="button"
                      onClick={() => openPackModal(pack.key)}
                      onMouseEnter={() => setHoveredPack(pack.key)}
                      onMouseLeave={() => setHoveredPack(null)}
                      className="flex flex-col w-[112px] sm:w-[120px] text-left transition-all border border-gray-200 hover:border-black rounded-sm overflow-hidden"
                    >
                      {packDiscount > 0 && (
                        <span className="w-full bg-white text-green-600 text-[9px] font-black uppercase tracking-wide text-center py-1 border-b border-gray-100">
                          {packDiscount}% Discount
                        </span>
                      )}
                      <div className="relative w-full h-[72px] sm:h-[80px] bg-[#FBFBFB] border-b border-gray-100">
                        {pack.image ? (
                          <Image src={pack.image} alt={pack.label} fill className="object-contain p-1" sizes="120px" />
                        ) : null}
                        {packInCart && (
                          <span className="absolute bottom-1 left-1 right-1 bg-black/80 text-white text-[8px] font-black uppercase text-center py-0.5 rounded-sm">
                            In cart ×{packInCart.quantity}
                          </span>
                        )}
                      </div>
                      <div className="px-2 py-1.5 space-y-0.5">
                        <p className="text-[10px] font-bold uppercase tracking-tight">{pack.label}</p>
                        <p className="text-[13px] font-black tracking-tight">₹{pack.price}</p>
                        {pack.mrp > pack.price && (
                          <p className="text-[10px] italic line-through text-gray-400">₹{pack.mrp}</p>
                        )}
                        <p className="text-[10px] text-gray-400">(₹{pricePerPc}/1pc)</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-gray-400">Tap a pack to choose quantity and add it — singles stay separate.</p>
            </div>
          )}

          {/* Single product PRICE — always */}
          <div className="mt-8 md:mt-12 relative border border-gray-400 p-6 md:p-8 rounded-sm w-full">
            <span className="absolute -top-2 left-6 bg-white px-2 text-[10px] font-black uppercase text-black tracking-widest">
              PRICE
            </span>
            <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
              <div className="flex flex-col">
                {mrp > sellingPrice && (
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-bold uppercase text-black">MRP</span>
                    <span className="text-base md:text-lg font-medium italic line-through text-gray-400">₹{mrp}</span>
                  </div>
                )}
                <p className="text-[9px] font-bold uppercase tracking-tighter text-gray-400 mt-0.5">(Incl. of all taxes)</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-4xl md:text-5xl font-black tracking-tighter text-black">₹{sellingPrice}</span>
                {discount > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="bg-black text-white text-[9px] font-black uppercase px-2 py-1 rounded-sm">{discount}% OFF</span>
                    <span className="text-[9px] font-black text-black uppercase tracking-tighter">Save ₹{saveAmount}</span>
                  </div>
                )}
              </div>
            </div>
            {product.shipping_info && (
              <div className="mt-6 flex items-center gap-2 text-[10px] md:text-xs font-bold uppercase tracking-widest text-gray-500 border-t border-gray-100 pt-4">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11"></path><path d="M14 9h4l4 4v4c0 .6-.4 1-1 1h-2"></path><circle cx="7" cy="18" r="2"></circle><circle cx="17" cy="18" r="2"></circle>
                </svg>
                {product.shipping_info}
              </div>
            )}
          </div>

          {/* Simple single qty + Add to cart */}
          {typeof product.stock === 'number' && product.stock <= 0 ? (
            <div className="mt-8 md:mt-10 w-full">
              <div className="w-full bg-zinc-100 text-zinc-500 border border-zinc-200 h-14 md:h-16 font-bold uppercase tracking-[0.2em] text-[11px] md:text-[12px] flex items-center justify-center rounded-sm">
                Out of Stock
              </div>
              <p className="text-[11px] text-zinc-400 mt-2 font-medium">This product is currently sold out. Please check back soon.</p>
            </div>
          ) : (
            <div className="mt-8 md:mt-10 flex flex-col sm:flex-row gap-4 w-full">
              <div className="flex items-center justify-between border border-gray-400 rounded-sm overflow-hidden bg-white w-full sm:w-40 h-14 md:h-16">
                {quantity <= 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (singleCartItem) removeFromCart(product.slug);
                      setQuantity(1);
                    }}
                    className="flex-1 h-full hover:bg-red-50 text-gray-400 hover:text-red-500 flex items-center justify-center"
                    aria-label="Remove from cart"
                  >
                    <Trash2 size={16} />
                  </button>
                ) : (
                  <button onClick={() => setQuantity(prev => Math.max(1, prev - 1))} className="flex-1 h-full hover:bg-gray-50 text-xl font-light">−</button>
                )}
                <div className="flex-1 text-center font-bold text-sm">{quantity}</div>
                <button 
                  onClick={() => setQuantity(prev => typeof product.stock === 'number' ? Math.min(product.stock, prev + 1) : prev + 1)} 
                  className="flex-1 h-full hover:bg-gray-50 text-xl font-light"
                >+</button>
              </div>

              {showViewInCart ? (
                <Link
                  href="/cart"
                  className="flex-grow bg-black text-white h-14 md:h-16 font-bold uppercase tracking-[0.2em] text-[11px] md:text-[12px] hover:bg-gray-800 transition-all active:scale-[0.98] flex items-center justify-center"
                >
                  View in cart
                </Link>
              ) : (
                <button
                  onClick={handleAddSingle}
                  className="flex-grow bg-black text-white h-14 md:h-16 font-bold uppercase tracking-[0.2em] text-[11px] md:text-[12px] hover:bg-gray-800 transition-all active:scale-[0.98]"
                >
                  Add to cart
                </button>
              )}
            </div>
          )}

          {product.benefits && product.benefits.length > 0 && (
            <div className="mt-10 md:mt-12 space-y-4">
              <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-400">Key Benefits</h4>
              <ul className="space-y-4 w-full">
                {product.benefits.map((benefit: string, i: number) => (
                  <li key={i} className="flex items-start gap-3 text-sm md:text-[15px] font-semibold text-gray-700">
                    <div className="mt-1.5 shrink-0 w-2 h-2 bg-black rounded-full" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* PACK MODAL */}
      {activeModalPack && modalPack && (
        <div
          className="fixed inset-0 z-[300] flex justify-center bg-black/50 overflow-y-auto overscroll-contain px-4 py-8 sm:px-6 sm:py-10"
          onClick={() => setModalPack(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeModalPack.label}
        >
          <div
            className="relative w-full max-w-md my-auto bg-white rounded-sm shadow-2xl max-h-[calc(100dvh-4rem)] sm:max-h-[calc(100dvh-5rem)] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalPack(null)}
              className="absolute top-3 right-3 z-20 w-9 h-9 flex items-center justify-center bg-white border border-gray-200 rounded-full hover:bg-gray-50 shadow-sm"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="overflow-y-auto overscroll-contain flex-1 min-h-0 [-webkit-overflow-scrolling:touch]">
              {modalDiscount > 0 && (
                <div className="bg-white text-green-600 text-[11px] font-black uppercase tracking-wide text-center py-2 border-b border-gray-100 pr-12">
                  {modalDiscount}% Discount
                </div>
              )}

              <div className="relative w-full aspect-square max-h-[200px] sm:max-h-[220px] bg-[#FBFBFB]">
                {activeModalPack.image ? (
                  <Image
                    src={activeModalPack.image}
                    alt={activeModalPack.label}
                    fill
                    className="object-contain p-4"
                    sizes="400px"
                  />
                ) : null}
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-1">
                    {product.name}
                  </p>
                  <h3 className="text-xl font-black uppercase tracking-tight">{activeModalPack.label}</h3>
                </div>

                <div className="flex items-end gap-3 flex-wrap">
                  <span className="text-3xl font-black tracking-tighter">₹{activeModalPack.price}</span>
                  {activeModalPack.mrp > activeModalPack.price && (
                    <span className="text-base italic line-through text-gray-400 mb-1">₹{activeModalPack.mrp}</span>
                  )}
                  <span className="text-[12px] text-gray-400 mb-1">(₹{modalPricePerPc}/1pc)</span>
                </div>

                {packOptions.length > 1 && (
                  <div className="flex gap-2">
                    {packOptions.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => openPackModal(p.key)}
                        className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest border rounded-sm transition-colors ${
                          p.key === modalPack ? 'border-black bg-black text-white' : 'border-gray-200 hover:border-gray-400'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-2">Quantity</p>
                  <div className="flex items-center justify-between border border-gray-300 rounded-sm overflow-hidden bg-white h-12 w-36">
                    <button
                      type="button"
                      onClick={() => setModalQty(q => Math.max(1, q - 1))}
                      className="flex-1 h-full hover:bg-gray-50 text-xl font-light"
                    >
                      −
                    </button>
                    <span className="flex-1 text-center font-bold text-sm">{modalQty}</span>
                    <button
                      type="button"
                      onClick={() => setModalQty(q => q + 1)}
                      className="flex-1 h-full hover:bg-gray-50 text-xl font-light"
                    >
                      +
                    </button>
                  </div>
                  {modalPackInCart && (
                    <p className="text-[10px] text-gray-400 mt-2">
                      Currently in cart: ×{modalPackInCart.quantity} — adding will update that line.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleAddPackFromModal}
                  className="w-full bg-black text-white h-14 font-bold uppercase tracking-[0.2em] text-[12px] hover:bg-gray-800 transition-all active:scale-[0.98]"
                >
                  Add pack to cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {product.potency && product.potency.length > 0 && (
        <section className="py-12 md:py-16 border-t w-full">
          <h2 className="text-2xl md:text-3xl font-black text-center mb-10 md:mb-16">What Makes It Potent</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {product.potency.map((point: string, i: number) => (
              <div key={i} className="p-6 border border-gray-100 rounded-sm bg-[#fafafa]">
                <div className="text-2xl md:text-3xl font-black mb-3 text-black">0{i + 1}</div>
                <p className="text-sm text-gray-600 leading-relaxed font-medium">{point}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="py-12 md:py-16 bg-gray-50 -mx-4 md:-mx-10 px-4 md:px-10 border-t border-gray-100 overflow-hidden">
        <div className="flex flex-col items-center mb-10 text-center">
          <h2 className="text-[10px] font-black uppercase tracking-[0.6em] text-gray-400 mb-2">Suitability</h2>
          <h3 className="text-2xl md:text-4xl font-black uppercase tracking-tight">Who Is It For?</h3>
        </div>
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {[
            { label: "Target Age", value: product.suitable_for || product.suitableFor || "All Ages" },
            { label: "Skin Type", value: product.skin_type || product.skinType || "All Skin Types" },
            { label: "Primary Concern", value: product.concern || "Daily Care" }
          ].map((item, idx) => (
            <div key={idx} className="bg-white border border-gray-200 p-6 md:p-10 text-center transition hover:border-black">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400 mb-3">{item.label}</p>
              <p className="text-lg font-black uppercase tracking-tight text-black">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="py-12 md:py-24 border-t border-gray-100 w-full overflow-hidden">
        <div className="flex flex-col items-center mb-10 md:mb-16 text-center">
          <h2 className="text-[11px] font-black uppercase tracking-[0.6em] text-gray-400 mb-4">Usage Ritual</h2>
          <h3 className="text-3xl md:text-4xl font-black uppercase tracking-tight">The Ritual</h3>
        </div>
        <div className="max-w-5xl mx-auto bg-black text-white rounded-sm overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2">
            <div className="p-8 md:p-16 flex flex-col justify-center">
              <p className="text-[11px] font-black uppercase tracking-[0.4em] text-gray-400 mb-6">How To Use</p>
              <p className="text-xl md:text-3xl font-bold leading-relaxed italic">“{product.how_to_use || product.howToUse || 'Apply gently onto clean skin.'}”</p>
            </div>
            <div className="bg-[#111111] p-8 md:p-16 flex flex-col justify-center gap-8">
              {["Cleanse thoroughly before application.", "Apply evenly and allow absorption.", "Follow with a moisturizer."].map((step, idx) => (
                <div key={idx} className="flex gap-4 items-start">
                  <span className="text-2xl font-black text-white/20">0{idx + 1}</span>
                  <p className="text-sm font-semibold leading-relaxed text-gray-200">{step}</p>
                </div>
              ))}
              <div className="pt-6 border-t border-white/10">
                <span className="inline-block text-[10px] font-black uppercase tracking-[0.3em] text-black bg-white px-4 py-2">
                  Recommended Once in 15 Days
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div id="reviews">
        <ProductReviews productId={product.id} />
      </div>

      <section className="py-16 md:py-24 border-t border-gray-100 w-full overflow-hidden px-4 md:px-10 relative group">
        <div className="flex flex-col items-center mb-10 md:mb-16 text-center text-black">
          <h2 className="text-[11px] font-black uppercase tracking-[0.5em] text-gray-400 mb-4">Discover More</h2>
          <h3 className="text-3xl md:text-4xl font-black uppercase tracking-tight">You Might Also Like</h3>
        </div>
        <div ref={sliderRef} className="flex gap-4 md:gap-8 overflow-x-auto pb-10 scrollbar-hide snap-x snap-mandatory">
          {allProducts.map((item) => (
            <div key={item.slug} className="min-w-[calc(50%-8px)] md:min-w-[calc(25%-24px)] snap-start">
              <ProductCard {...item} />
            </div>
          ))}
        </div>
        <div className="hidden md:block">
          <button
            onClick={() => scroll('left')}
            className="absolute left-4 top-[60%] -translate-y-1/2 bg-white border border-gray-200 w-12 h-12 rounded-full flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:bg-black hover:text-white"
          >
            <span className="text-xl">←</span>
          </button>
          <button
            onClick={() => scroll('right')}
            className="absolute right-4 top-[60%] -translate-y-1/2 bg-white border border-gray-200 w-12 h-12 rounded-full flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:bg-black hover:text-white"
          >
            <span className="text-xl">→</span>
          </button>
        </div>
      </section>
    </main>
  );
}
