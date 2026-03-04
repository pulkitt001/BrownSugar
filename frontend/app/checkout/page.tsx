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
  const [saveLoading, setSaveLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<any>(null);
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);
  const [addressForm, setAddressForm] = useState({
    full_name: '',
    mobile_number: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    is_default: false
  });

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

      // 2. Fetch User Profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();
      setProfile(profileData);

      // 3. Fetch User Addresses
      const { data: addrData } = await supabase
        .from('user_addresses')
        .select('*')
        .eq('user_id', session.user.id)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });

      if (addrData && addrData.length > 0) {
        setAddresses(addrData);
        setSelectedAddress(addrData[0]); // Select the first one (usually default)
      } else {
        // Fallback: If no addresses in addresses book, try to seed one from profile if it has full address data
        if (profileData && profileData.address && profileData.address.trim() !== '') {
          const fallbackAddr = {
            id: 'fallback-profile',
            full_name: profileData.full_name,
            mobile_number: profileData.mobile_number,
            address: profileData.address,
            city: profileData.city || '',
            state: profileData.state || '',
            pincode: profileData.pincode || ''
          };
          setAddresses([fallbackAddr]);
          setSelectedAddress(fallbackAddr);
        } else {
          setIsAddingNewAddress(true);
        }
      }
      setLoading(false);
    };

    initializeCheckout();
  }, [router]);

  const saveNewAddress = async () => {
    if (!addressForm.full_name || !addressForm.mobile_number || !addressForm.address) {
      alert("Please fill out all required fields.");
      return;
    }
    setSaveLoading(true);

    const isFirstAddress = addresses.length === 0;

    const newAddrObj = {
      user_id: user.id,
      full_name: addressForm.full_name,
      mobile_number: addressForm.mobile_number,
      address: addressForm.address,
      city: addressForm.city,
      state: addressForm.state,
      pincode: addressForm.pincode,
      is_default: addressForm.is_default || isFirstAddress // Make default if it's the first time
    };

    const { data, error } = await supabase
      .from('user_addresses')
      .insert([newAddrObj])
      .select()
      .single();

    setSaveLoading(false);

    // Check if error is because table doesn't exist yet (admin hasn't run sql script)
    if (error && error.message.includes('relation "public.user_addresses" does not exist')) {
      alert("System Error: The user_addresses table has not been created in the database yet. Please run the create_user_addresses_table.sql script.");
      return;
    } else if (error) {
      alert("Error saving address: " + error.message);
    } else if (data) {
      const newAddressesList = [data, ...addresses];
      setAddresses(newAddressesList);
      setSelectedAddress(data);
      setIsAddingNewAddress(false);

      // Reset form
      setAddressForm({ full_name: '', mobile_number: '', address: '', city: '', state: '', pincode: '', is_default: false });
    }
  };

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
            items: cartItems, // Save snapshot of items
            shipping_address: {
              line1: selectedAddress?.address || "",
              city: selectedAddress?.city || "",
              state: selectedAddress?.state || "",
              postal_code: selectedAddress?.pincode || "",
              country: "India"
            } // Save snapshot of address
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
          name: selectedAddress?.full_name || user?.user_metadata?.full_name || "",
          email: user?.email || "",
          contact: selectedAddress?.mobile_number || "",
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
    <div className="min-h-screen flex items-center justify-center font-black uppercase text-[10px] tracking-[0.3em] bg-white text-zinc-400">
      Verifying Secure Session...
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-10 py-12 pt-24 md:pt-32 min-h-screen bg-white">
      {/* HEADER */}
      <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tighter mb-8 md:mb-12 flex items-center gap-4 text-zinc-900 border-b border-zinc-100 pb-6">
        Secure Checkout
      </h1>

      <div className="grid lg:grid-cols-12 gap-12 lg:gap-20">
        {/* LEFT: SHIPPING & PAYMENT */}
        <div className="lg:col-span-7 space-y-12">

          {/* STEP 1: SHIPPING ADDRESS */}
          <section className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h2 className="text-[11px] font-black uppercase tracking-[0.2em] mb-6 text-zinc-400 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center text-[9px]">1</span>
              Shipping Complete Address
            </h2>

            <div className="border border-zinc-200 bg-zinc-50/50 relative group transition-colors">
              <div className="absolute top-0 left-0 w-1 h-full bg-black z-10"></div>

              {!isAddingNewAddress && addresses.length > 0 ? (
                <div className="p-6 md:p-8">
                  {/* Address List */}
                  <div className="space-y-4 mb-6">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        onClick={() => setSelectedAddress(addr)}
                        className={`p-4 border cursor-pointer transition-all ${selectedAddress?.id === addr.id ? 'border-zinc-900 bg-zinc-100/50' : 'border-zinc-200 bg-white hover:border-zinc-400'}`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-3">
                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${selectedAddress?.id === addr.id ? 'border-black' : 'border-zinc-300'}`}>
                              {selectedAddress?.id === addr.id && <div className="w-2 h-2 rounded-full bg-black"></div>}
                            </div>
                            <p className="font-black text-sm uppercase tracking-wider text-zinc-900 flex items-center gap-2">
                              {addr.full_name}
                              {addr.is_default && <span className="px-2 py-0.5 bg-zinc-200 text-zinc-600 text-[8px] rounded-sm">DEFAULT</span>}
                            </p>
                          </div>
                        </div>
                        <div className="pl-7 space-y-2">
                          <p className="text-zinc-500 text-[13px] leading-relaxed max-w-sm font-medium">
                            {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                          </p>
                          <p className="text-zinc-600 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                            {addr.mobile_number}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => setIsAddingNewAddress(true)}
                    className="mt-4 text-[10px] font-black uppercase tracking-widest text-zinc-600 hover:text-black hover:bg-zinc-100 transition-colors flex items-center gap-2 px-4 py-3 border border-zinc-200 bg-white"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    Add New Address
                  </button>
                </div>
              ) : (
                <div className="p-6 md:p-8 bg-white border-l border-transparent relative z-0">
                  <h3 className="text-xs font-bold uppercase tracking-widest mb-4">Add New Address</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">Full Name</label>
                      <input
                        type="text"
                        value={addressForm.full_name}
                        onChange={(e) => setAddressForm({ ...addressForm, full_name: e.target.value })}
                        className="w-full border border-zinc-200 px-4 py-3 text-sm focus:outline-none focus:border-black transition-colors"
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={addressForm.mobile_number}
                        onChange={(e) => setAddressForm({ ...addressForm, mobile_number: e.target.value })}
                        className="w-full border border-zinc-200 px-4 py-3 text-sm focus:outline-none focus:border-black transition-colors"
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">Complete Address (House No, Building, Street)</label>
                      <input
                        type="text"
                        value={addressForm.address}
                        onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })}
                        className="w-full border border-zinc-200 px-4 py-3 text-sm focus:outline-none focus:border-black transition-colors"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">City</label>
                      <input
                        type="text"
                        value={addressForm.city}
                        onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                        className="w-full border border-zinc-200 px-4 py-3 text-sm focus:outline-none focus:border-black transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">State</label>
                      <input
                        type="text"
                        value={addressForm.state}
                        onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                        className="w-full border border-zinc-200 px-4 py-3 text-sm focus:outline-none focus:border-black transition-colors"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">Pincode</label>
                      <input
                        type="text"
                        value={addressForm.pincode}
                        onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                        className="w-full border border-zinc-200 px-4 py-3 text-sm focus:outline-none focus:border-black transition-colors"
                      />
                    </div>
                    <div className="md:col-span-2 flex items-center gap-2 mt-2">
                      <input
                        type="checkbox"
                        id="default_addr"
                        checked={addressForm.is_default || addresses.length === 0}
                        onChange={(e) => setAddressForm({ ...addressForm, is_default: e.target.checked })}
                        className="w-4 h-4 accent-black"
                      />
                      <label htmlFor="default_addr" className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 cursor-pointer">Set as default address</label>
                    </div>
                  </div>
                  <div className="mt-6 flex gap-4">
                    <button
                      onClick={saveNewAddress}
                      disabled={saveLoading}
                      className="bg-black text-white px-6 py-3 text-[10px] font-bold uppercase tracking-widest hover:bg-zinc-800 transition-colors disabled:opacity-50"
                    >
                      {saveLoading ? 'Saving...' : 'Save & Use This Address'}
                    </button>
                    {addresses.length > 0 && (
                      <button
                        onClick={() => setIsAddingNewAddress(false)}
                        className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500 hover:text-black transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* STEP 2: PAYMENT METHOD */}
          <section className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150 fill-mode-both">
            <h2 className="text-[11px] font-black uppercase tracking-[0.2em] mb-6 text-zinc-400 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full border border-zinc-300 text-zinc-400 flex items-center justify-center text-[9px]">2</span>
              Payment Processing
            </h2>

            <div className="border border-zinc-200 p-6 md:p-8">
              <div className="flex items-start md:items-center justify-between flex-col md:flex-row gap-6 mb-8">
                <div>
                  <h3 className="text-[13px] font-black uppercase tracking-widest text-zinc-900 flex items-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2" /><line x1="1" y1="10" x2="23" y2="10" /></svg>
                    Razorpay Secure
                  </h3>
                  <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest mt-2">Cards / UPI / NetBanking / Wallets</p>
                </div>

                <div className="flex gap-2">
                  <div className="w-10 h-6 border border-zinc-200 rounded flex items-center justify-center text-[8px] font-black text-zinc-400">UPI</div>
                  <div className="w-10 h-6 border border-zinc-200 rounded flex items-center justify-center text-[8px] font-black text-zinc-400">VISA</div>
                  <div className="w-10 h-6 border border-zinc-200 rounded flex items-center justify-center text-[8px] font-black text-zinc-400">MC</div>
                </div>
              </div>

              <div className="bg-zinc-50 p-4 border border-zinc-100 flex items-center gap-3 mb-8">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><polyline points="9 12 11 14 15 10" /></svg>
                <p className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold">Encrypted 256-bit SSL Connection</p>
              </div>

              <button
                onClick={handlePayment}
                disabled={payLoading || !cartItems?.length || !selectedAddress || isAddingNewAddress}
                className="w-full bg-black text-white py-6 font-black uppercase tracking-[0.3em] text-[11px] hover:bg-zinc-800 transition-all disabled:bg-zinc-300 disabled:cursor-not-allowed flex items-center justify-center gap-3 shadow-xl hover:shadow-2xl active:scale-[0.98]"
              >
                {payLoading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    PROCESSING...
                  </span>
                ) : (
                  <>AUTHORIZE PAYMENT — ₹{cartTotal}</>
                )}
                {!payLoading && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>}
              </button>
            </div>
          </section>
        </div>

        {/* RIGHT: ORDER SUMMARY */}
        <div className="lg:col-span-5 relative">
          <div className="sticky top-32 bg-zinc-50 border border-zinc-200 p-8 md:p-10 animate-in fade-in slide-in-from-right-8 duration-700">
            <h2 className="text-[11px] font-black uppercase tracking-[0.2em] mb-8 text-black border-b border-zinc-200 pb-4 flex justify-between items-end">
              Order Summary
              <span className="text-[9px] text-zinc-400 tracking-widest">{cartItems?.length || 0} ITEMS</span>
            </h2>

            <div className="space-y-6 mb-10 min-h-[150px]">
              {cartItems?.map((item: any) => (
                <div key={item.slug || item.id} className="flex gap-4 group">
                  <div className="w-16 h-20 bg-white border border-zinc-100 flex-shrink-0 relative overflow-hidden flex items-center justify-center">
                    {/* Placeholder div if no image loaded from cart contextual structure; in Brownsugar usually item.image exists */}
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-contain p-2 mix-blend-multiply group-hover:scale-110 transition-transform duration-500" />
                    ) : (
                      <div className="text-[8px] font-bold text-zinc-300 uppercase">IMG</div>
                    )}
                    <span className="absolute top-0 right-0 bg-black text-white text-[8px] font-black w-4 h-4 flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>

                  <div className="flex-1 flex flex-col justify-between py-1">
                    <p className="text-[11px] font-black uppercase leading-tight text-zinc-900 tracking-wider">
                      {item.name}
                    </p>
                    <p className="text-[12px] font-bold text-zinc-900 tracking-tight">
                      ₹{item.price * item.quantity}
                    </p>
                  </div>
                </div>
              ))}

              {!cartItems?.length && (
                <div className="h-full flex flex-col items-center justify-center text-center py-8">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-zinc-300 mb-3"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
                  <p className="text-[9px] uppercase font-black tracking-widest text-zinc-400">Cart is empty</p>
                </div>
              )}
            </div>

            <div className="space-y-4 text-[11px] font-bold uppercase tracking-widest text-zinc-500 border-t border-zinc-200 pt-8">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-zinc-900">₹{cartTotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-green-600 font-black">COMPLIMENTARY</span>
              </div>

              <div className="flex justify-between text-sm md:text-base font-black uppercase tracking-tighter text-black pt-6 mt-4 border-t border-zinc-200">
                <span>Total Due</span>
                <span>₹{cartTotal}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}