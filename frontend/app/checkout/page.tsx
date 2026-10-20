"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';

export default function CheckoutPage() {
  const router = useRouter();

  const {
    cartItems = [],
    subtotal = 0,
    cartTotal = 0,
    discountAmount = 0,
    appliedDiscount = null,
    appliedDiscounts = [],
    appliedCouponCode = null,
    shippingCharge = 0,
    finalTotal = 0,
    clearCart,
  } = useCart() as any;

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

  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'prepaid' | 'cod'>('prepaid');

  useEffect(() => {
    const initializeCheckout = async () => {
      // 1. Check Session
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        // Stay on cart with auth modal — closing must not strand user on home
        router.push('/cart?openAuth=true&next=/checkout&authReason=checkout');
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

    const addrDataObj = {
      user_id: user.id,
      full_name: addressForm.full_name,
      mobile_number: addressForm.mobile_number,
      address: addressForm.address,
      city: addressForm.city,
      state: addressForm.state,
      pincode: addressForm.pincode,
      is_default: addressForm.is_default || isFirstAddress
    };

    let response;
    
    if (editingAddressId) {
      // UPDATE EXISTING
      response = await supabase
        .from('user_addresses')
        .update(addrDataObj)
        .eq('id', editingAddressId)
        .select()
        .single();
    } else {
      // INSERT NEW
      response = await supabase
        .from('user_addresses')
        .insert([addrDataObj])
        .select()
        .single();
    }

    const { data, error } = response;

    setSaveLoading(false);

    if (error && error.message.includes('relation "public.user_addresses" does not exist')) {
      alert("System Error: The user_addresses table has not been created in the database yet. Please run the create_user_addresses_table.sql script.");
      return;
    } else if (error) {
      alert(`Error ${editingAddressId ? 'updating' : 'saving'} address: ` + error.message);
    } else if (data) {
      if (editingAddressId) {
        // Update local state list
        const updatedAddresses = addresses.map(a => a.id === editingAddressId ? data : a);
        setAddresses(updatedAddresses);
        if (selectedAddress?.id === editingAddressId) {
          setSelectedAddress(data);
        }
      } else {
        // Add to local state list
        const newAddressesList = [data, ...addresses];
        setAddresses(newAddressesList);
        setSelectedAddress(data);
      }
      
      setIsAddingNewAddress(false);
      setEditingAddressId(null);

      // Reset form
      setAddressForm({ full_name: '', mobile_number: '', address: '', city: '', state: '', pincode: '', is_default: false });
    }
  };

  const handleEditAddress = (e: React.MouseEvent, addr: any) => {
    e.stopPropagation(); // prevent selecting the address container
    setAddressForm({
      full_name: addr.full_name || '',
      mobile_number: addr.mobile_number || '',
      address: addr.address || '',
      city: addr.city || '',
      state: addr.state || '',
      pincode: addr.pincode || '',
      is_default: addr.is_default || false
    });
    setEditingAddressId(addr.id);
    setIsAddingNewAddress(true);
  };

  const handleDeleteAddress = async (e: React.MouseEvent, addrId: string) => {
    e.stopPropagation(); // prevent selecting the address container
    
    if (!window.confirm("Are you sure you want to delete this address?")) return;
    
    setIsDeleting(addrId);
    
    const { error } = await supabase
      .from('user_addresses')
      .delete()
      .eq('id', addrId);
      
    setIsDeleting(null);
    
    if (error) {
       alert("Error deleting address: " + error.message);
    } else {
       const newAddresses = addresses.filter(a => a.id !== addrId);
       setAddresses(newAddresses);
       
       // If we deleted the currently selected address, drop the selection
       if (selectedAddress?.id === addrId) {
          setSelectedAddress(newAddresses.length > 0 ? newAddresses[0] : null);
       }
       
       if (newAddresses.length === 0) {
         setIsAddingNewAddress(true);
       }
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

    if (paymentMethod === 'cod') {
      try {
        const res = await fetch("/api/orders/cod", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: finalTotal,
            shipping_charges: shippingCharge,
            currency: "INR",
            items: cartItems,
            coupon_code: appliedCouponCode || undefined,
            shipping_address: {
              name: selectedAddress?.full_name || "",
              line1: selectedAddress?.address || "",
              city: selectedAddress?.city || "",
              state: selectedAddress?.state || "",
              postal_code: selectedAddress?.pincode || "",
              country: "India",
              phone: selectedAddress?.mobile_number || "",
            },
          }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          if (clearCart) clearCart();
          router.push('/orders?success=true');
        } else {
          console.error("Backend Error:", data.error);
          alert("Order failed to save: " + data.error);
        }
      } catch (error: any) {
        console.error("API Error:", error.message);
        alert("Failed to reach backend API: " + error.message);
      } finally {
        setPayLoading(false);
      }
      return; // Stop right here
    }

    // PREPAID LOGIC
    const isScriptLoaded = await loadScript("https://checkout.razorpay.com/v1/checkout.js");

    if (!isScriptLoaded) {
      alert("Razorpay SDK failed to load. Please check your connection.");
      setPayLoading(false);
      return;
    }

    try {
      // 1. Create order on your backend API and save it as a PENDING order locally
      const res = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
            amount: Number(finalTotal),
            shipping_charges: shippingCharge, 
            currency: "INR",
            items: cartItems,
            coupon_code: appliedCouponCode || undefined,
            shipping_address: {
                name: selectedAddress?.full_name || "",
                line1: selectedAddress?.address || "",
                city: selectedAddress?.city || "",
                state: selectedAddress?.state || "",
                postal_code: selectedAddress?.pincode || "",
                country: "India",
                phone: selectedAddress?.mobile_number || "",
            }
        }),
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
          // 🔹 SUCCESS: Record order and trigger Shiprocket securely via backend
          try {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                amount: finalTotal, 
                shipping_charges: shippingCharge,
                currency: "INR",
                items: cartItems,
                coupon_code: appliedCouponCode || undefined,
                shipping_address: {
                  name: selectedAddress?.full_name || "",
                  line1: selectedAddress?.address || "",
                  city: selectedAddress?.city || "",
                  state: selectedAddress?.state || "",
                  postal_code: selectedAddress?.pincode || "",
                  country: "India",
                  phone: selectedAddress?.mobile_number || "",
                },
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyRes.ok && verifyData.success) {
              if (clearCart) clearCart();
              router.push('/orders?success=true');
            } else {
              console.error("Backend Error:", verifyData.error);
              alert("Payment successful but failed to save order: " + verifyData.error);
            }
          } catch (error: any) {
            console.error("API Error:", error.message);
            alert("Payment recorded, but failed to reach backend API: " + error.message);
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

  const renderPaymentMethod = (isMobile = false) => (
    <section className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150 fill-mode-both space-y-6">
      <h2 className="text-[11px] font-black uppercase tracking-[0.2em] mb-4 text-zinc-400 flex items-center gap-2">
        <span className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center text-[9px]">2</span>
        Payment Method
      </h2>
      <div className="flex flex-col gap-3">
        <label className={`border p-4 cursor-pointer flex items-center gap-3 transition-all ${paymentMethod === 'prepaid' ? 'border-zinc-900 bg-zinc-100/50' : 'border-zinc-200'}`}>
          <input 
            type="radio" 
            name={isMobile ? "payment_mobile" : "payment_desktop"} 
            checked={paymentMethod === 'prepaid'} 
            onChange={() => setPaymentMethod('prepaid')} 
            className="w-4 h-4 accent-black" 
          />
          <span className="font-bold text-sm tracking-widest uppercase">Prepaid (Razorpay)</span>
        </label>
        <label className={`border p-4 cursor-pointer flex items-center gap-3 transition-all ${paymentMethod === 'cod' ? 'border-zinc-900 bg-zinc-100/50' : 'border-zinc-200'}`}>
          <input 
            type="radio" 
            name={isMobile ? "payment_mobile" : "payment_desktop"} 
            checked={paymentMethod === 'cod'} 
            onChange={() => setPaymentMethod('cod')} 
            className="w-4 h-4 accent-black" 
          />
          <span className="font-bold text-sm tracking-widest uppercase">Cash on Delivery (COD)</span>
        </label>
      </div>
    </section>
  );

  const renderPaymentButton = (isMobile = false) => (
    <button
      onClick={handlePayment}
      disabled={payLoading || !cartItems?.length || !selectedAddress || isAddingNewAddress}
      className={`w-full bg-black text-white py-4 px-6 hover:bg-zinc-800 transition-all disabled:bg-zinc-300 disabled:cursor-not-allowed flex items-center justify-between shadow-lg hover:shadow-xl active:scale-[0.99] border border-black rounded-sm ${isMobile ? 'py-3.5 px-4' : ''}`}
    >
      {/* Left Side: Text and Price */}
      <div className="flex items-center gap-2 sm:gap-3">
        {payLoading ? (
          <span className="flex items-center gap-2 font-black uppercase tracking-[0.2em] text-[11px] sm:text-[12px]">
            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            PROCESSING...
          </span>
        ) : (
          <span className="font-black uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[11px] sm:text-[12px] flex items-center gap-2 sm:gap-3">
            {paymentMethod === 'cod' ? 'CONFIRM ORDER' : 'AUTHORIZE PAYMENT'} 
            <span className="text-zinc-400">|</span> 
            ₹{finalTotal}
          </span>
        )}
      </div>

      {/* Right Side: Gokwik Accepted Payments Image */}
      {!payLoading && paymentMethod === 'prepaid' && (
        <div className="flex items-center gap-2 sm:gap-3 border-l border-zinc-700 pl-3 sm:pl-4 py-1">
          <span className="text-[9px] uppercase tracking-widest text-zinc-400 font-bold hidden sm:block">Pay securely via</span>
          <img 
            src="https://pdp.gokwik.co/assets/icons/checkout-btn-icon.svg" 
            alt="Accepted Payment Methods" 
            className="h-4 sm:h-5 w-auto"
          />
        </div>
      )}
    </button>
  );

  // --- LOADING VIEW ---
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center font-black uppercase text-[10px] tracking-[0.3em] bg-white text-zinc-400">
      Verifying Secure Session...
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-10 py-12 pb-36 sm:pb-40 lg:pb-12 pt-24 md:pt-32 min-h-screen bg-white">
      {/* HEADER */}
      <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tighter mb-8 md:mb-12 flex items-center gap-4 text-zinc-900 border-b border-zinc-100 pb-6">
        Secure Checkout
      </h1>

      <div className="grid lg:grid-cols-12 gap-12 lg:gap-20">
        {/* LEFT: SHIPPING & (ON DESKTOP: PAYMENT METHOD & PAYMENT BUTTON) */}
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
                        className={`p-4 border cursor-pointer transition-all relative group ${selectedAddress?.id === addr.id ? 'border-zinc-900 bg-zinc-100/50' : 'border-zinc-200 bg-white hover:border-zinc-400'}`}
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
                          
                          {/* ACTIONS: Edit & Delete (visible on hover or always on mobile) */}
                          <div className="flex items-center gap-3 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                             <button 
                               onClick={(e) => handleEditAddress(e, addr)}
                               className="text-zinc-500 hover:text-black transition-colors"
                               title="Edit Address"
                             >
                               <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                             </button>
                             <button 
                               onClick={(e) => handleDeleteAddress(e, addr.id)}
                               disabled={isDeleting === addr.id}
                               className={`${isDeleting === addr.id ? 'text-zinc-300' : 'text-red-500 hover:text-red-700'} transition-colors`}
                               title="Delete Address"
                             >
                               {isDeleting === addr.id ? (
                                   <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                               ) : (
                                   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                               )}
                             </button>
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
                    onClick={() => {
                        setEditingAddressId(null);
                        setAddressForm({ full_name: '', mobile_number: '', address: '', city: '', state: '', pincode: '', is_default: false });
                        setIsAddingNewAddress(true);
                    }}
                    className="mt-4 text-[10px] font-black uppercase tracking-widest text-zinc-600 hover:text-black hover:bg-zinc-100 transition-colors flex items-center gap-2 px-4 py-3 border border-zinc-200 bg-white"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    Add New Address
                  </button>
                </div>
              ) : (
                <div className="p-6 md:p-8 bg-white border-l border-transparent relative z-0">
                  <h3 className="text-xs font-bold uppercase tracking-widest mb-4">
                      {editingAddressId ? 'Edit Address' : 'Add New Address'}
                  </h3>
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
                      {saveLoading ? 'Saving...' : (editingAddressId ? 'Update & Use This Address' : 'Save & Use This Address')}
                    </button>
                    {addresses.length > 0 && (
                      <button
                        onClick={() => {
                            setIsAddingNewAddress(false);
                            setEditingAddressId(null);
                        }}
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

          {/* DESKTOP ONLY: PAYMENT METHOD & PAYMENT BUTTON */}
          <div className="hidden lg:block space-y-12">
            {renderPaymentMethod(false)}

            {/* STEP 3: PAYMENT BUTTON */}
            <section className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150 fill-mode-both pt-4">
              {renderPaymentButton(false)}
            </section>
          </div>
        </div>

        {/* RIGHT: ORDER SUMMARY */}
        <div className="lg:col-span-5 relative">
          <div className="lg:sticky lg:top-32 space-y-8">
            <div className="bg-zinc-50 border border-zinc-200 p-8 md:p-10 animate-in fade-in slide-in-from-right-8 duration-700">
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
                        <img src={(item.image || '').replace(/\\/g, '/')} alt={item.name} className="w-full h-full object-contain p-2 mix-blend-multiply group-hover:scale-110 transition-transform duration-500" />
                      ) : (
                        <div className="text-[8px] font-bold text-zinc-300 uppercase">IMG</div>
                      )}
                      <span className="absolute top-0 right-0 bg-black text-white text-[8px] font-black w-4 h-4 flex items-center justify-center">
                        {item.quantity}
                      </span>
                    </div>

                    <div className="flex-1 flex flex-col justify-between py-1">
                      <p className="text-[12px] font-semibold leading-tight text-zinc-900 tracking-wider">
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
                  <span className="text-zinc-900">₹{subtotal || cartTotal}</span>
                </div>
                {appliedDiscounts && appliedDiscounts.length > 0 ? (
                  <div className="space-y-1.5">
                    {appliedDiscounts.map((disc: any, i: number) => (
                      <div
                        key={disc.rule?.id || i}
                        className="flex justify-between text-emerald-700 bg-emerald-50 px-2 py-1.5 -mx-1 rounded font-bold animate-in fade-in"
                      >
                        <span>
                          {disc.type === 'coupon'
                            ? `Coupon (${disc.rule?.coupon_code})`
                            : disc.rule?.name}
                        </span>
                        <span>-₹{disc.amount}</span>
                      </div>
                    ))}
                    {appliedDiscounts.length > 1 && (
                      <div className="flex justify-between text-[10px] text-emerald-800 font-black px-1">
                        <span>Total Savings</span>
                        <span>-₹{discountAmount}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 bg-emerald-50 px-2 py-1.5 -mx-1 rounded font-bold animate-in fade-in">
                      <span>{appliedDiscount?.name || 'Discount Offer'}</span>
                      <span>-₹{discountAmount}</span>
                    </div>
                  )
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className={shippingCharge === 0 ? "text-green-600 font-black" : "text-zinc-900"}>
                    {shippingCharge === 0 ? "COMPLIMENTARY" : `₹${shippingCharge}`}
                  </span>
                </div>

                <div className="flex justify-between text-sm md:text-base font-black uppercase tracking-tighter text-black pt-6 mt-4 border-t border-zinc-200">
                  <span>Total Due</span>
                  <span>₹{finalTotal}</span>
                </div>
              </div>
            </div>

            {/* MOBILE ONLY: PAYMENT METHOD AFTER ORDER SUMMARY (Android / screen < lg) */}
            <div className="block lg:hidden">
              <section className="space-y-3">
                <h2 className="text-[11px] font-black uppercase tracking-[0.2em] mb-3 text-zinc-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center text-[9px]">2</span>
                  Payment Method
                </h2>

                <div className="border border-zinc-200 bg-zinc-50/50 p-5 sm:p-6 relative group transition-colors">
                  <div className="absolute top-0 left-0 w-1 h-full bg-black z-10"></div>
                  <div className="flex flex-col gap-3">
                    <label className={`border p-4 cursor-pointer flex items-center gap-3 transition-all ${paymentMethod === 'prepaid' ? 'border-zinc-900 bg-zinc-100/80 shadow-xs' : 'border-zinc-200 bg-white hover:border-zinc-400'}`}>
                      <input 
                        type="radio" 
                        name="payment_mobile" 
                        checked={paymentMethod === 'prepaid'} 
                        onChange={() => setPaymentMethod('prepaid')} 
                        className="w-4 h-4 accent-black cursor-pointer" 
                      />
                      <div className="flex-1 flex items-center justify-between">
                        <span className="font-bold text-xs uppercase tracking-widest text-zinc-900">Prepaid (Razorpay)</span>
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded uppercase tracking-wider">Fast & Secure</span>
                      </div>
                    </label>

                    <label className={`border p-4 cursor-pointer flex items-center gap-3 transition-all ${paymentMethod === 'cod' ? 'border-zinc-900 bg-zinc-100/80 shadow-xs' : 'border-zinc-200 bg-white hover:border-zinc-400'}`}>
                      <input 
                        type="radio" 
                        name="payment_mobile" 
                        checked={paymentMethod === 'cod'} 
                        onChange={() => setPaymentMethod('cod')} 
                        className="w-4 h-4 accent-black cursor-pointer" 
                      />
                      <div className="flex-1 flex items-center justify-between">
                        <span className="font-bold text-xs uppercase tracking-widest text-zinc-900">Cash on Delivery (COD)</span>
                        <span className="text-[9px] font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded uppercase tracking-wider">Pay at Door</span>
                      </div>
                    </label>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE STICKY BOTTOM BAR (Visible strictly on Android / mobile screens < lg) */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-zinc-200 px-4 py-3 shadow-[0_-4px_25px_rgba(0,0,0,0.12)] lg:hidden pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="max-w-[1440px] mx-auto">
          {renderPaymentButton(true)}
        </div>
      </div>
    </div>
  );
}