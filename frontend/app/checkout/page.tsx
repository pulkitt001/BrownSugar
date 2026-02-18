"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';

export default function CheckoutPage() {
  const router = useRouter();

  // 🔹 Destructuring cartItems and cartTotal to match your Context
  // const { cartItems, cartTotal, clearCart } = useCart(); 
  const { cartItems = [], cartTotal = 0, clearCart } = useCart() as any;

  const [loading, setLoading] = useState(true);
  const [payLoading, setPayLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    const initializeCheckout = async () => {
      // 1. Check Session
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        // If no session, redirect to login with this page as the target
        router.push('/login?redirect=/checkout');
        return;
      }

      setUser(session.user);

      // 2. Fetch Profile Address/Phone from Supabase
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      setProfile(profileData);
      setLoading(false);
    };

    initializeCheckout();
  }, [router]);

  // --- RAZORPAY SDK LOADER ---
  const loadScript = (src: string) => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayment = async () => {
    // Basic validation
    if (!cartItems || cartItems.length === 0) {
      alert("Your cart is empty");
      return;
    }

    setPayLoading(true);
    const isScriptLoaded = await loadScript("https://checkout.razorpay.com/v1/checkout.js");

    if (!isScriptLoaded) {
      alert("Razorpay SDK failed to load. Please check your connection.");
      setPayLoading(false);
      return;
    }

    try {
      // 1. Create order on your backend API
      // const res = await fetch("/api/checkout/create-order", {
      //   method: "POST",
      //   headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify({ amount: cartTotal }), 
      // });
      const res = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // 🔹 Ensure cartTotal is passed as a valid number
        body: JSON.stringify({ amount: Number(cartTotal) }),
      });

      const orderData = await res.json();

      if (!res.ok) throw new Error(orderData.error || "Order creation failed");

      // 2. Razorpay Modal Options
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Brownsugar Clinical",
        description: "Premium Skincare Purchase",
        order_id: orderData.id,
        handler: async function (response: any) {
          // 🔹 SUCCESS: Record order in Supabase
          const { error } = await supabase.from('orders').insert({
            user_id: user.id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            amount: cartTotal,
            currency: 'INR', // Added currency field
            status: 'paid',
            items: cartItems // Save snapshot of items
          });

          if (!error) {
            // Clear the cart globally and go to success page
            if (clearCart) clearCart();
            router.push('/orders?success=true');
          } else {
            console.error("Database Error:", error.message);
            alert("Payment recorded, but failed to update order history: " + error.message);
          }
        },
        prefill: {
          name: profile?.full_name || "",
          email: user?.email || "",
          contact: profile?.mobile_number || "",
        },
        theme: { color: "#000000" },
      };

      const paymentObject = new (window as any).Razorpay(options);
      paymentObject.open();
    } catch (err: any) {
      console.error("Payment initiation failed:", err.message);
      alert(`Payment Error: ${err.message}`);
    } finally {
      setPayLoading(false);
    }
  };

  // --- LOADING VIEW ---
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center font-black uppercase text-[10px] tracking-[0.3em] bg-white">
      Verifying Brownsugar Session...
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-32 bg-white">
      <h1 className="text-4xl font-black uppercase tracking-tighter mb-16">Checkout</h1>

      <div className="grid lg:grid-cols-12 gap-16">
        {/* LEFT: SHIPPING & PAYMENT */}
        <div className="lg:col-span-7 space-y-12">
          <section>
            <h2 className="text-[11px] font-black uppercase tracking-[0.2em] mb-6 text-zinc-400">01. Shipping Address</h2>
            <div className="p-8 border-2 border-zinc-100 rounded-sm space-y-2">
              {profile ? (
                <>
                  <p className="font-black text-lg uppercase">{profile.full_name}</p>
                  <p className="text-zinc-600 text-sm leading-relaxed max-w-md">{profile.address}</p>
                  <p className="text-zinc-600 text-sm font-bold pt-2">{profile.mobile_number}</p>
                </>
              ) : (
                <p className="text-sm italic text-red-500">Address not found. Please update your profile.</p>
              )}
              <button
                onClick={() => router.push('/profile')}
                className="text-[9px] font-black uppercase border-b border-black mt-4 hover:opacity-50 transition-all"
              >
                Edit Address
              </button>
            </div>
          </section>

          <section>
            <h2 className="text-[11px] font-black uppercase tracking-[0.2em] mb-6 text-zinc-400">02. Payment Method</h2>
            <div className="p-8 bg-zinc-50 rounded-sm">
              <p className="text-xs font-bold uppercase tracking-tight mb-6">Razorpay Secure (UPI, Cards, NetBanking)</p>
              <button
                onClick={handlePayment}
                disabled={payLoading || !cartItems?.length}
                className="w-full bg-black text-white py-5 font-black uppercase tracking-[0.3em] text-[11px] hover:bg-zinc-900 transition-all disabled:bg-zinc-300"
              >
                {payLoading ? "PROCESSING..." : `PAY ₹${cartTotal}`}
              </button>
            </div>
          </section>
        </div>

        {/* RIGHT: ORDER SUMMARY */}
        <div className="lg:col-span-5">
          <div className="sticky top-32 bg-zinc-50 p-8 rounded-sm">
            <h2 className="text-[11px] font-black uppercase tracking-[0.2em] mb-8">Order Summary</h2>
            <div className="space-y-6 mb-8 border-b pb-8 border-zinc-200">
              {/* 🔹 FIXED: Using optional chaining and correct variable name */}
              {cartItems?.map((item: any) => (
                <div key={item.slug || item.id} className="flex justify-between items-center">
                  <div>
                    <p className="text-xs font-black uppercase">{item.name}</p>
                    <p className="text-[10px] text-zinc-400 font-bold uppercase">Qty: {item.quantity}</p>
                  </div>
                  <p className="text-xs font-black">₹{item.price * item.quantity}</p>
                </div>
              ))}

              {!cartItems?.length && (
                <p className="text-[10px] uppercase font-bold text-zinc-400">Your cart is currently empty</p>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex justify-between text-xs font-bold uppercase text-zinc-500">
                <span>Shipping</span>
                <span className="text-black">FREE</span>
              </div>
              <div className="flex justify-between text-lg font-black uppercase pt-4 border-t border-zinc-100 mt-4">
                <span>Total</span>
                <span>₹{cartTotal}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}