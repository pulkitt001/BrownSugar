"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { supabase } from '@/lib/supabase';
import { Trash2, ShieldCheck, Lock, Truck, Tag, Sparkles } from 'lucide-react';
import { useNavigationLoading } from '@/components/NavigationLoading';

export default function CartPage() {
  const router = useRouter();
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    subtotal,
    mrpTotal,
    discountAmount,
    appliedDiscount,
    appliedDiscounts,
    tierDiscount,
    couponDiscount,
    nextTier,
    shippingCharge,
    finalTotal,
    applyCoupon,
    removeCoupon,
    clearCouponError,
    appliedCouponCode,
    couponError,
  } = useCart();
  const { startLoading } = useNavigationLoading();

  // 🔹 AUTH STATES
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // 🔹 COUPON INPUT STATE
  const [couponInput, setCouponInput] = useState('');
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  // Clear couponSuccess if coupon was removed
  useEffect(() => {
    if (!appliedCouponCode) {
      setCouponSuccess(null);
    }
  }, [appliedCouponCode]);

  // 🔹 SYNC AUTH STATE & PROFILE
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);

      if (session?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('address')
          .eq('id', session.user.id)
          .single();
        setProfile(profileData);
      } else {
        setProfile(null);
      }
      setIsAuthLoading(false);
    };

    checkAuth();

    // Listen for sign-in/sign-out events
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user || null);
      if (session?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('address')
          .eq('id', session.user.id)
          .single();
        setProfile(profileData);
      } else {
        setProfile(null);
      }
      setIsAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const totalProductSavings = Math.max(0, mrpTotal - subtotal);
  const savingsPercent = mrpTotal > 0 ? Math.round((totalProductSavings / mrpTotal) * 100) : 0;
  const isFreeShipping = shippingCharge === 0;
  const grandTotal = finalTotal;
  const isCouponApplied = Boolean(appliedCouponCode && couponDiscount);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = await applyCoupon(couponInput);
    if (res.success) {
      setCouponSuccess(res.message);
      setCouponInput('');
      setTimeout(() => setCouponSuccess(null), 3500);
    }
  };

  const handleCheckout = () => {
    if (!user) {
      router.push(`/cart?openAuth=true&next=/checkout&authReason=checkout&authTs=${Date.now()}`);
      return;
    }
    startLoading();
    router.push('/checkout');
  };

  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="1.5"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
        </div>
        <h2 className="text-xl font-black uppercase tracking-widest mb-2">Your cart is empty</h2>
        <p className="text-xs text-gray-500 mb-8 max-w-xs leading-relaxed uppercase tracking-wide">
          Looks like you haven&apos;t added anything to your cart yet.
        </p>
        <Link href="/shop" className="bg-black text-white px-10 py-4 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-gray-800 transition-all active:scale-95">
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-4 md:px-10 py-12 pt-24 md:pt-32 min-h-screen bg-white">
      {/* HEADER */}
      <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tighter mb-8 md:mb-12 flex items-center gap-4">
        Shopping Bag <span className="text-gray-300 text-lg font-bold">({cartItems.length} items)</span>
      </h1>

      <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">
        {/* LEFT: ITEM LIST & OFFERS */}
        <div className="lg:w-2/3 space-y-6">
          {/* DYNAMIC TIER PROMOTION UNLOCKED BANNER */}
          {tierDiscount && (
            <div className="bg-gradient-to-r from-emerald-50 via-emerald-50/70 to-amber-50/60 border border-emerald-200 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <Sparkles size={18} />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-emerald-900">
                    {tierDiscount.rule.name}
                  </p>
                  <p className="text-[11px] text-emerald-700 font-medium">
                    You unlocked an extra <span className="font-bold">₹{tierDiscount.amount.toLocaleString('en-IN')} OFF</span> ({tierDiscount.rule.discount_type === 'percentage' ? `${tierDiscount.rule.discount_value}%` : `₹${tierDiscount.rule.discount_value}`}) on this purchase!
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-emerald-700 text-white text-[10px] font-black uppercase tracking-widest rounded-md shrink-0">
                Offer Applied
              </span>
            </div>
          )}

          {/* NEXT TIER UNLOCK PROGRESS BAR */}
          {nextTier && (
            <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl space-y-2.5 animate-in fade-in">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-gray-900 flex items-center gap-1.5">
                  <Tag size={14} className="text-amber-900" />
                  <span>Next Offer: {nextTier.rule.name}</span>
                </span>
                <span className="text-[11px] font-black text-amber-900 uppercase tracking-wider">
                  Add ₹{nextTier.amountNeeded.toLocaleString('en-IN')} more
                </span>
              </div>
              <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-amber-900 h-full rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${nextTier.currentProgressPercent}%` }}
                />
              </div>
              <p className="text-[10px] text-gray-500 font-medium">
                Current subtotal is ₹{subtotal.toLocaleString('en-IN')}. Reach ₹{nextTier.rule.min_purchase_amount.toLocaleString('en-IN')} to unlock this {nextTier.rule.discount_type === 'percentage' ? `${nextTier.rule.discount_value}%` : `₹${nextTier.rule.discount_value}`} discount!
              </p>
            </div>
          )}

          {/* FREE SHIPPING BANNER */}
          {!isFreeShipping && cartItems.length > 0 && (
            <div className="bg-gray-50 border border-gray-100 p-4 flex items-center gap-3 animate-in fade-in slide-in-from-top-1">
              <Truck size={18} className="text-black" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">
                Add <span className="text-black font-black">₹{500 - subtotal}</span> more for <span className="text-green-600">Free Shipping</span>
              </p>
            </div>
          )}
          {isFreeShipping && cartItems.length > 0 && (
            <div className="bg-green-50 border border-green-100 p-4 flex items-center gap-3 animate-in fade-in slide-in-from-top-1">
              <ShieldCheck size={18} className="text-green-600 dashed" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-green-700">
                You&apos;ve unlocked Free Express Shipping!
              </p>
            </div>
          )}

          {/* CART ITEMS */}
          <div className="space-y-6 pt-2">
            {cartItems.map((item) => {
              const productHref = `/product/${item.productSlug || item.slug.replace(/__(pack4|pack6)$/, '')}`;
              const parsedMrp = item.mrp != null ? Number(item.mrp) : NaN;
              const itemMrp = !isNaN(parsedMrp) && parsedMrp > item.price ? parsedMrp : item.price;
              const linePrice = item.price * item.quantity;
              const lineMrp = itemMrp * item.quantity;
              const itemSave = (itemMrp - item.price) * item.quantity;
              const imageSrc = (item.image || '').replace(/\\/g, '/');
              const hasDiscount = itemMrp > item.price;

              return (
                <div key={item.slug} className="flex gap-3 sm:gap-5 md:gap-6 border-b border-gray-100 pb-6 sm:pb-8 group">
                  <Link href={productHref} className="relative w-[88px] h-[112px] sm:w-24 sm:h-32 md:w-32 md:h-40 bg-[#FBFBFB] shrink-0 border border-gray-100 overflow-hidden block">
                    {imageSrc ? (
                      <Image
                        src={imageSrc}
                        alt={item.name}
                        fill
                        sizes="(max-width: 768px) 88px, 128px"
                        unoptimized={!imageSrc.startsWith('/') && !imageSrc.includes('jweurbexkqithdczftuz.supabase.co')}
                        className="object-contain p-1.5 sm:p-2 group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : null}
                  </Link>

                  <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5 gap-3">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 sm:gap-4">
                      <div className="min-w-0 space-y-1">
                        <Link href={productHref}>
                          <h3 className="text-[13px] sm:text-[14px] md:text-[15px] font-semibold tracking-tight leading-snug break-words hover:underline">
                            {item.name}
                          </h3>
                        </Link>
                        <p className="text-[9px] text-green-600 font-bold uppercase tracking-widest flex items-center gap-1">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" /> In Stock
                        </p>
                      </div>

                      <div className="sm:text-right shrink-0">
                        <p className="text-[14px] sm:text-[15px] font-black tracking-tight">₹{linePrice}</p>
                        {hasDiscount && (
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 sm:flex-col sm:items-end sm:gap-0 mt-0.5">
                            <p className="text-[11px] text-gray-400 line-through font-medium">₹{lineMrp}</p>
                            <p className="text-[9px] text-green-600 font-bold uppercase tracking-tighter">
                              You Save ₹{itemSave}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center border border-gray-200 bg-white h-9 shrink-0">
                        {item.quantity <= 1 ? (
                          <button
                            onClick={() => removeFromCart(item.slug)}
                            className="w-9 h-full flex items-center justify-center hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                            aria-label="Remove item"
                          >
                            <Trash2 size={14} />
                          </button>
                        ) : (
                          <button
                            onClick={() => updateQuantity(item.slug, -1)}
                            className="w-9 h-full flex items-center justify-center hover:bg-gray-50 text-gray-500 hover:text-black transition-colors"
                          >
                            −
                          </button>
                        )}
                        <span className="w-8 text-center text-[11px] font-black">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.slug, 1)}
                          className="w-9 h-full flex items-center justify-center hover:bg-gray-50 text-gray-500 hover:text-black transition-colors"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.slug)}
                        className="text-[9px] font-bold uppercase tracking-widest text-gray-400 hover:text-red-500 hover:bg-red-50 px-2 py-2 transition-all flex items-center gap-1.5 shrink-0"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: ORDER SUMMARY */}
        <div className="lg:w-1/3 space-y-6">
          <div className="bg-gray-50 p-5 sm:p-8 border border-gray-100 sticky top-24 md:top-32 rounded-xl">
            <h2 className="text-[11px] font-black uppercase tracking-[0.2em] mb-6 sm:mb-8 text-gray-400 border-b border-gray-200 pb-4">
              Order Summary
            </h2>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between text-[11px] font-bold uppercase tracking-[0.1em] text-gray-500">
                <span>Items Total (MRP)</span>
                <span className="text-gray-400 line-through decoration-gray-400">₹{mrpTotal}</span>
              </div>
              {totalProductSavings > 0 && (
                <div className="flex justify-between text-[11px] font-bold uppercase tracking-[0.1em] text-green-600 bg-green-50 px-2 py-1 -mx-2 rounded-sm">
                  <span>Product Savings ({savingsPercent}% OFF)</span>
                  <span className="font-black">-₹{totalProductSavings}</span>
                </div>
              )}
              <div className="flex justify-between text-[11px] font-bold uppercase tracking-[0.1em] text-gray-800 pt-2">
                <span>Cart Subtotal</span>
                <span className="font-black">₹{subtotal}</span>
              </div>

              {/* APPLIED OFFERS & DISCOUNTS BREAKDOWN */}
              {appliedDiscounts && appliedDiscounts.length > 0 && (
                <div className="space-y-2 py-1">
                  {appliedDiscounts.map((disc, idx) => (
                    <div
                      key={disc.rule.id || idx}
                      className="flex justify-between items-start text-[11px] font-bold uppercase tracking-[0.1em] text-emerald-700 bg-emerald-50/90 p-2.5 -mx-2 rounded-lg border border-emerald-200 animate-in fade-in"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          {disc.type === 'coupon' ? (
                            <Tag size={12} className="text-emerald-800 shrink-0" />
                          ) : (
                            <Sparkles size={12} className="text-emerald-800 shrink-0" />
                          )}
                          <span className="block font-black text-emerald-950">
                            {disc.type === 'coupon'
                              ? `Coupon (${disc.rule.coupon_code})`
                              : disc.rule.name}
                          </span>
                        </div>
                        <span className="text-[9px] text-emerald-600 lowercase font-medium pl-4 block">
                          {disc.rule.discount_type === 'percentage'
                            ? `${disc.rule.discount_value}% off eligible items`
                            : `₹${disc.rule.discount_value} flat off`}
                        </span>
                      </div>
                      <span className="font-black text-xs text-emerald-800 shrink-0 ml-2">
                        -₹{disc.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                  {appliedDiscounts.length > 1 && (
                    <div className="flex justify-between text-[11px] font-black uppercase tracking-[0.1em] text-emerald-800 px-1 pt-0.5">
                      <span>Total Offer Savings</span>
                      <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between text-[11px] font-bold uppercase tracking-[0.1em] text-gray-500">
                <span>Shipping</span>
                {isFreeShipping ? (
                  <span className="text-[10px] font-black text-green-600">FREE</span>
                ) : (
                  <span className="text-[10px] font-black text-black">+₹40</span>
                )}
              </div>
            </div>

            {/* PROMO CODE / COUPON VOUCHER BOX */}
            <div className="mb-6 pt-4 border-t border-gray-200">
              {isCouponApplied && couponDiscount ? (
                <div className="flex items-center justify-between p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <Tag size={13} className="text-amber-900" />
                    <span className="font-mono font-bold text-amber-900">{appliedCouponCode}</span>
                    <span className="text-[10px] text-green-700 font-semibold">
                      Applied (-₹{couponDiscount.amount.toLocaleString('en-IN')})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-gray-400 hover:text-red-600 transition p-1 cursor-pointer"
                    title="Remove coupon"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponError) clearCouponError();
                      }}
                      placeholder="Promo / Coupon Code"
                      className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-mono uppercase tracking-wider text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-black"
                    />
                    <button
                      type="submit"
                      disabled={!couponInput.trim()}
                      className="px-4 py-2 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-zinc-800 disabled:opacity-40 transition cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError && (
                    <div className="flex items-start justify-between gap-1 text-[10px] text-red-600 font-medium pl-1 bg-red-50/70 p-2 rounded-lg border border-red-200 animate-in fade-in">
                      <span className="leading-tight">{couponError}</span>
                      <button
                        type="button"
                        onClick={clearCouponError}
                        className="text-gray-400 hover:text-red-700 shrink-0 text-xs ml-1 cursor-pointer"
                        title="Dismiss"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                  {couponSuccess && (
                    <p className="text-[10px] text-emerald-600 font-medium pl-1">{couponSuccess}</p>
                  )}
                </form>
              )}
            </div>

            {/* GRAND TOTAL */}
            <div className="border-t border-gray-200 pt-6 mb-8">
              <div className="flex justify-between items-end">
                <span className="text-[12px] font-black uppercase tracking-[0.2em] text-black">Total Amount</span>
                <span className="text-2xl font-black tracking-tighter leading-none">₹{grandTotal}</span>
              </div>
              <p className="text-[9px] text-gray-400 uppercase font-bold tracking-widest text-right mt-1">Inclusive of all taxes</p>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isAuthLoading}
              className="w-full bg-black text-white py-5 font-black uppercase tracking-[0.3em] text-[11px] hover:bg-zinc-800 transition-all flex items-center justify-center gap-3 disabled:bg-gray-300 disabled:cursor-not-allowed shadow-xl active:scale-[0.98]"
            >
              {isAuthLoading ? "VERIFYING..." : (!user ? "PROCEED TO PAY" : (!profile?.address || profile.address.trim() === '' ? "ADD ADDRESS TO CONTINUE" : "PROCEED TO PAY"))}
              {!isAuthLoading && <Lock size={14} />}
            </button>

            {/* SECURITY BADGES */}
            <div className="mt-8 pt-8 border-t border-gray-200 flex flex-col items-center gap-4 text-center">
              <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.15em] text-gray-400 mb-2">
                <ShieldCheck size={14} className="text-green-600" /> 100% Secure Payments
              </div>

              <div className="flex items-center gap-1 opacity-60 grayscale hover:grayscale-0 transition-all duration-500 cursor-pointer">
                <span className="text-lg font-bold text-blue-900 tracking-tight">Razorpay</span>
                <span className="px-1.5 py-0.5 bg-blue-100 text-[8px] font-bold text-blue-800 uppercase rounded ml-1">Trusted</span>
              </div>

              <p className="text-[9px] text-gray-400 leading-relaxed max-w-[200px]">
                Your card details are securely encrypted and processed by Razorpay.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}