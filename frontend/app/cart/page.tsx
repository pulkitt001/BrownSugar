"use client";
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { supabase } from '@/lib/supabase'; // 🔹 Import your client

export default function CartPage() {
  const router = useRouter();
  const { cartItems, updateQuantity, removeFromCart } = useCart();
  
  // 🔹 AUTH STATES
  const [user, setUser] = useState<any>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // 🔹 SYNC AUTH STATE
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);
      setIsAuthLoading(false);
    };

    checkAuth();

    // Listen for sign-in/sign-out events
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      setIsAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const subtotal = cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const savings = cartItems.length > 0 ? 115 : 0; 

  const handleCheckout = () => {
    if (!user) {
      // 🔹 Redirect with "redirect" param so Login knows where to return
      router.push('/login?redirect=/checkout');
    } else {
      router.push('/checkout');
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6">
        <h2 className="text-xl font-bold uppercase tracking-widest mb-4">Your cart is empty</h2>
        <Link href="/shop" className="bg-black text-white px-8 py-3 text-sm font-bold uppercase tracking-widest hover:opacity-80 transition-opacity">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-4 md:px-10 py-12 flex flex-col lg:flex-row gap-12 pt-24 md:pt-32">
      {/* LEFT: ITEM LIST */}
      <div className="lg:w-2/3 space-y-8">
        <h1 className="text-2xl font-black uppercase tracking-tighter border-b border-gray-100 pb-6">
          Your Cart ({cartItems.length} items)
        </h1>

        {cartItems.map((item) => (
          <div key={item.slug} className="flex gap-4 md:gap-6 border-b border-gray-50 pb-8">
            <div className="relative w-24 h-32 bg-[#FBFBFB] shrink-0 border border-gray-100 rounded-sm overflow-hidden">
              <Image src={item.image} alt={item.name} fill className="object-contain p-2" />
            </div>
            
            <div className="flex-grow flex flex-col justify-between py-1">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-[13px] font-black uppercase tracking-tight leading-tight">{item.name}</h3>
                  <p className="text-[10px] text-gray-400 mt-1 uppercase font-bold tracking-[0.2em]">Clinical Strength</p>
                </div>
                <button 
                  onClick={() => removeFromCart(item.slug)} 
                  className="text-gray-300 hover:text-black transition-colors p-1"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                </button>
              </div>

              <div className="flex justify-between items-center mt-4">
                <div className="flex items-center border border-gray-100 bg-white shadow-sm">
                  <button onClick={() => updateQuantity(item.slug, -1)} className="w-8 h-8 flex items-center justify-center hover:bg-gray-50 transition-colors">-</button>
                  <span className="px-3 text-[11px] font-black">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.slug, 1)} className="w-8 h-8 flex items-center justify-center hover:bg-gray-50 transition-colors">+</button>
                </div>
                <div className="text-right">
                  <p className="text-[15px] font-black tracking-tight">₹{item.price * item.quantity}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* RIGHT: SUMMARY SECTION */}
      <div className="lg:w-1/3 space-y-6">
        <div className="bg-[#FBFBFB] p-6 border border-gray-50 sticky top-32 rounded-sm">
          {/* Coupon Input */}
          <div className="flex gap-2 mb-8">
            <input 
              type="text" 
              placeholder="COUPON CODE" 
              className="flex-grow bg-white border border-gray-100 px-4 py-3 text-[10px] uppercase font-black outline-none focus:border-black transition-all" 
            />
            <button className="bg-black text-white px-5 py-3 text-[10px] font-black uppercase tracking-widest hover:bg-zinc-800 transition-all">Apply</button>
          </div>

          <div className="space-y-4 border-b border-gray-100 pb-8 mb-8">
            <div className="flex justify-between text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400">
              <span>Subtotal</span>
              <span className="text-black font-black">₹{subtotal}</span>
            </div>
            <div className="flex justify-between text-[11px] font-bold uppercase tracking-[0.15em] text-[#10B981]">
              <span>Savings</span>
              <span className="font-black">-₹{savings}</span>
            </div>
            <div className="flex justify-between text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400">
              <span>Shipping</span>
              <span className="text-[10px] font-black text-black">FREE</span>
            </div>
          </div>

          {/* TOTAL SUMMARY */}
          <div className="mb-10">
            <div className="flex justify-between items-end">
              <span className="text-[12px] font-black uppercase tracking-[0.2em] text-zinc-400">Estimated Total</span>
              <span className="text-2xl font-black tracking-tighter leading-none">₹{subtotal - savings}</span>
            </div>
          </div>

          <button 
            onClick={handleCheckout}
            disabled={isAuthLoading}
            className="w-full bg-black text-white py-5 font-black uppercase tracking-[0.3em] text-[11px] hover:bg-zinc-800 transition-all flex items-center justify-center gap-3 disabled:bg-gray-200"
          >
            {isAuthLoading ? "CHECKING AUTH..." : "PROCEED TO CHECKOUT"}
            {!isAuthLoading && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>}
          </button>
          
          <div className="mt-8 flex flex-col items-center gap-3">
             <p className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-300">Secure Razorpay Checkout</p>
             <div className="flex gap-4 opacity-20 grayscale transition-all hover:opacity-40">
                <div className="w-8 h-4 bg-black rounded-[2px]"></div>
                <div className="w-8 h-4 bg-black rounded-[2px]"></div>
                <div className="w-8 h-4 bg-black rounded-[2px]"></div>
             </div>
          </div>
        </div>
      </div>
    </main>
  );
}