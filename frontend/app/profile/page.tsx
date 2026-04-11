"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Package, User, CheckCircle2, ChevronRight, LogOut, Loader2 } from 'lucide-react';

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<'details' | 'orders'>('details');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Core Profile State
  const [profile, setProfile] = useState({ id: "", full_name: "", mobile_number: "", email: "" });

  // Order State
  const [orders, setOrders] = useState<any[]>([]);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);

  useEffect(() => {
    fetchUserData();
    if (searchParams.get('view') === 'orders') {
      setActiveTab('orders');
    }

    // Set up Realtime Subscription for Live Order Status Updates
    const channel = supabase
      .channel('profile-orders-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          setOrders((currentOrders) =>
            currentOrders.map((order) =>
              order.id === payload.new.id ? { ...order, ...payload.new } : order
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [searchParams]);

  async function fetchUserData() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/?openAuth=true&next=/profile');
      return;
    }

    // Fetch Profile
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();

    // Fetch Orders
    const { data: ords } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', session.user.id)
      .in('status', ['delivered', 'completed', 'cancelled']) // Show only finished orders
      .order('created_at', { ascending: false });

    setProfile({
      id: session.user.id,
      full_name: prof?.full_name || "",
      mobile_number: prof?.mobile_number || session.user.phone || "",
      email: prof?.email || session.user.email || ""
    });

    if (ords) setOrders(ords);
    setLoading(false);
  }

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to cancel this order? This action cannot be undone.")) return;

    setCancellingOrderId(orderId);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: 'cancelled' })
        .eq('id', orderId);

      if (error) throw error;

      setOrders(current => current.map(o => o.id === orderId ? { ...o, status: 'cancelled' } : o));
    } catch (err) {
      console.error("Error cancelling order:", err);
      alert("Failed to cancel order. Please try again or contact support.");
    } finally {
      setCancellingOrderId(null);
    }
  };

  const handleExchangeRequest = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to request an exchange for this order?")) return;

    try {
      const { error } = await supabase
        .from('orders')
        .update({ 
          exchange_status: 'requested', 
          exchange_requested_at: new Date().toISOString() 
        })
        .eq('id', orderId);

      if (error) throw error;
      alert("Exchange request submitted successfully. We will contact you soon.");
      setOrders(current => current.map(o => o.id === orderId ? { ...o, exchange_status: 'requested' } : o));
    } catch (err) {
      console.error("Error requesting exchange:", err);
      alert("Failed to submit exchange request. Please contact support.");
    }
  };

  const handleUpdateProfile = async () => {
    setSaving(true);
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: profile.id,
        full_name: profile.full_name,
        mobile_number: profile.mobile_number
      });

      if (error) throw error;
      alert("Profile updated successfully.");
    } catch (err: any) {
      console.error("Update Error:", err.message);
      alert("Failed to update profile: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-500 gap-4">
        <Loader2 className="animate-spin w-8 h-8 text-black" />
        <p className="text-sm font-medium uppercase tracking-widest text-gray-400">Loading Profile...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f9f9f9] py-8 lg:py-12 px-2 sm:px-6 lg:px-8 font-sans transition-all duration-300">
      <div className="max-w-[1200px] mx-auto flex flex-row gap-4 lg:gap-8 mt-4 lg:mt-10">

        {/* SIDEBAR NAVIGATION */}
        <aside className="w-[70px] md:w-80 flex-shrink-0">
          {/* We hide the large avatar card on mobile, or could show a condensed version */}
          {/* <div className="hidden md:flex bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6 flex-col items-center text-center">
            <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-4 text-gray-300 border border-gray-100 shadow-inner">
              <User size={40} strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">{profile.full_name || "Guest User"}</h2>
            <p className="text-sm text-gray-500 mt-1">{profile.email}</p>
          </div> */}

          {/* Navigation for both Mobile & Desktop */}
          <nav className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
            <NavItem
              icon={<User size={18} />}
              label="Profile Details"
              active={activeTab === 'details'}
              onClick={() => setActiveTab('details')}
            />
            <NavItem
              icon={<Package size={18} />}
              label="Orders"
              active={activeTab === 'orders'}
              onClick={() => setActiveTab('orders')}
            />
            <button
              onClick={handleSignOut}
              className="w-full flex items-center justify-between px-6 py-4 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100"
            >
              <div className="flex items-center gap-3 whitespace-nowrap justify-center md:justify-start w-full">
                <LogOut size={18} className="md:mr-2" />
                <span className="hidden md:inline">Sign Out</span>
              </div>
            </button>
          </nav>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 w-full max-w-full overflow-hidden">
          {/* TAB 1: PERSONAL DETAILS */}
          {activeTab === 'details' && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-8 lg:p-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8 border-b border-gray-100 pb-6">
                <h1 className="text-2xl font-bold text-gray-900">Personal Information</h1>
                <p className="text-gray-500 text-sm mt-2">Manage your personal details and contact information.</p>
              </div>

              <div className="max-w-xl space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                  <input
                    type="text"
                    value={profile.full_name}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className="w-full px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 cursor-not-allowed"
                  />
                  <p className="text-xs text-gray-400 mt-2">Your email address is verified and securely linked.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mobile Number</label>
                  <div className="flex">
                    <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-gray-200 bg-gray-50 text-gray-500 sm:text-sm font-medium">
                      +91
                    </span>
                    <input
                      type="tel"
                      value={profile.mobile_number}
                      placeholder="10-digit mobile number"
                      className="flex-1 min-w-0 block w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-none rounded-r-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                      onChange={(e) => setProfile({ ...profile, mobile_number: e.target.value })}
                    />
                  </div>
                </div>

                <div className="pt-6">
                  <button
                    onClick={handleUpdateProfile}
                    disabled={saving}
                    className="w-full sm:w-auto px-10 py-3.5 bg-black text-white text-sm font-medium rounded-xl hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black transition-all flex items-center justify-center gap-2"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="animate-spin w-4 h-4" /> Saving Changes...
                      </>
                    ) : (
                      "Save Changes"
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ORDERS */}
          {activeTab === 'orders' && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-8 lg:p-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-6 sm:mb-8 border-b border-gray-100 pb-4 sm:pb-6">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Order History</h1>
                <p className="text-gray-500 text-xs sm:text-sm mt-1 sm:mt-2">View and track your previous orders.</p>
              </div>

              {orders.length === 0 ? (
                <div className="text-center py-20 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                  <Package className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900">No orders yet</h3>
                  <p className="text-sm text-gray-500 mt-2 mb-6">When you place an order, it will appear here.</p>
                  <button onClick={() => router.push('/')} className="px-6 py-2.5 bg-black text-white rounded-full text-sm font-medium hover:bg-gray-800 transition-colors">
                    Start Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {orders.map((order) => (
                    <div key={order.id} className="border border-gray-100 shadow-sm rounded-2xl overflow-hidden hover:border-gray-300 transition-all bg-white relative">

                      {/* ORDER HEADER WITH ALL ITEMS SHOWN EXPLICITLY */}
                      <div className="bg-white p-5 sm:p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between gap-6">
                        {/* Items List (Left Side) - Amazon Style */}
                        <div className="flex-1 min-w-0 flex flex-col gap-4">
                          {order.items && order.items.length > 0 ? (
                            order.items.map((item: any, idx: number) => (
                              <div key={idx} className="flex items-start gap-4">
                                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-center flex-shrink-0 overflow-hidden p-2">
                                  {item.image ? (
                                    <img src={item.image} alt={item.name} className="w-full h-full object-contain mix-blend-multiply" />
                                  ) : (
                                    <Package size={24} className="text-gray-300" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0 pt-1">
                                  <p className="font-bold text-gray-900 text-sm sm:text-base line-clamp-2 leading-tight">{item.name}</p>
                                  <div className="flex flex-wrap items-center gap-2 mt-2 text-sm">
                                    <span className="font-medium text-gray-600 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-md text-xs">Qty: {item.quantity}</span>
                                    <span className="font-bold text-gray-900 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-md text-xs">₹{item.price * item.quantity}</span>
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="flex items-start gap-5">
                              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-center flex-shrink-0 p-2">
                                <Package size={28} className="text-gray-400" />
                              </div>
                              <div className="flex-1 min-w-0 pt-1">
                                <p className="font-bold text-gray-900 text-base sm:text-lg">Order #{order.razorpay_order_id || order.id.slice(0, 8).toUpperCase()}</p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Order Metadata (Right Side) */}
                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-4 sm:gap-6 sm:w-auto w-full pt-4 sm:pt-0 border-t sm:border-t-0 border-gray-100 flex-shrink-0">
                          <div className="text-left sm:text-right">
                            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">Order Placed</p>
                            <p className="font-medium text-gray-900 text-sm">{new Date(order.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                          </div>
                          <div className="text-left sm:text-right">
                            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">Order Total</p>
                            <p className="font-black text-gray-900 text-lg sm:text-xl leading-none">₹{order.amount}</p>
                          </div>
                        </div>
                      </div>

                      {/* ORDER BODY SUMMARY */}
                      <div className="p-5 sm:p-6">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-green-50 flex-shrink-0 flex items-center justify-center border border-green-100 shadow-sm">
                              <CheckCircle2 size={20} className="text-green-500" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 capitalize text-sm">{order.status}</p>
                              <p className="text-xs text-gray-500 mt-1 truncate">Payment ID: <span className="font-mono text-gray-700">{order.razorpay_payment_id || 'N/A'}</span></p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 w-full sm:w-auto">
                            <button
                              onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                              className="w-full sm:w-auto px-5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-black transition-all"
                            >
                              {expandedOrder === order.id ? 'Hide Details' : 'View Details'}
                            </button>
                            <button className="w-full sm:w-auto px-5 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-gray-800 transition-all shadow-sm">
                              Track Package
                            </button>
                          </div>
                        </div>

                        {/* EXPANDED DETAILS */}
                        {expandedOrder === order.id && (
                          <div className="mt-8 pt-6 border-t border-gray-100 animate-in slide-in-from-top-2 duration-300">
                            <div className="mb-10">
                              <h4 className="font-semibold text-gray-900 mb-6">Tracking Timeline</h4>

                              {order.status === 'cancelled' ? (
                                <div className="p-4 bg-red-50 border border-red-100 rounded-xl">
                                  <p className="text-sm font-medium text-red-700">This order has been cancelled.</p>
                                </div>
                              ) : (
                                <div className="relative pt-4 sm:pt-0">
                                  {/* Mobile Tracking Line (Vertical) */}
                                  <div className="absolute top-[20px] left-[19px] bottom-[40px] w-0.5 bg-gray-200 z-0 sm:hidden">
                                    <div className="absolute top-0 left-0 w-full bg-black transition-all duration-1000 ease-out"
                                      style={{
                                        height:
                                          order.status === 'delivered' ? '100%' :
                                            order.status === 'shipped' ? '66%' :
                                              order.status === 'processing' ? '33%' : '0%'
                                      }}>
                                    </div>
                                  </div>

                                  {/* Desktop Tracking Line (Horizontal) */}
                                  <div className="hidden sm:block absolute top-[20px] left-[12%] right-[12%] h-0.5 bg-gray-200 z-0">
                                    <div className="absolute top-0 left-0 h-full bg-black transition-all duration-1000 ease-out"
                                      style={{
                                        width:
                                          order.status === 'delivered' ? '100%' :
                                            order.status === 'shipped' ? '66%' :
                                              order.status === 'processing' ? '33%' : '0%'
                                      }}>
                                    </div>
                                  </div>

                                  <div className="flex flex-col sm:flex-row justify-between relative z-10 gap-8 sm:gap-0">
                                    {/* Step 1: Placed */}
                                    <div className="flex sm:flex-col items-center gap-4 sm:gap-3 w-full sm:w-1/4">
                                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm flex-shrink-0 transition-colors duration-500 bg-black text-white`}>
                                        <CheckCircle2 size={20} />
                                      </div>
                                      <div className="sm:text-center">
                                        <p className="text-sm font-semibold text-gray-900">Order Placed</p>
                                        <p className="text-xs text-gray-500 mt-1">We received your order</p>
                                      </div>
                                    </div>

                                    {/* Step 2: Processing */}
                                    <div className="flex sm:flex-col items-center gap-4 sm:gap-3 w-full sm:w-1/4">
                                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm flex-shrink-0 transition-colors duration-500 delay-100 ${['processing', 'shipped', 'delivered'].includes(order.status) ? 'bg-black text-white' : 'bg-gray-100 text-gray-400'}`}>
                                        {['processing', 'shipped', 'delivered'].includes(order.status) ? <CheckCircle2 size={20} /> : <div className="w-2.5 h-2.5 rounded-full bg-gray-300"></div>}
                                      </div>
                                      <div className="sm:text-center">
                                        <p className={`text-sm font-semibold ${['processing', 'shipped', 'delivered'].includes(order.status) ? 'text-gray-900' : 'text-gray-400'}`}>Processing</p>
                                        <p className="text-xs text-gray-500 mt-1">Preparing for ship</p>
                                      </div>
                                    </div>

                                    {/* Step 3: Shipped */}
                                    <div className="flex sm:flex-col items-center gap-4 sm:gap-3 w-full sm:w-1/4">
                                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm flex-shrink-0 transition-colors duration-500 delay-200 ${['shipped', 'delivered'].includes(order.status) ? 'bg-black text-white' : 'bg-gray-100 text-gray-400'}`}>
                                        {['shipped', 'delivered'].includes(order.status) ? <CheckCircle2 size={20} /> : <div className="w-2.5 h-2.5 rounded-full bg-gray-300"></div>}
                                      </div>
                                      <div className="sm:text-center">
                                        <p className={`text-sm font-semibold ${['shipped', 'delivered'].includes(order.status) ? 'text-gray-900' : 'text-gray-400'}`}>Shipped</p>
                                        <p className="text-xs text-gray-500 mt-1">On the way</p>
                                      </div>
                                    </div>

                                    {/* Step 4: Delivered */}
                                    <div className="flex sm:flex-col items-center gap-4 sm:gap-3 w-full sm:w-1/4">
                                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm flex-shrink-0 transition-colors duration-500 delay-300 ${order.status === 'delivered' ? 'bg-black text-white' : 'bg-gray-100 text-gray-400'}`}>
                                        {order.status === 'delivered' ? <CheckCircle2 size={20} /> : <div className="w-2.5 h-2.5 rounded-full bg-gray-300"></div>}
                                      </div>
                                      <div className="sm:text-center">
                                        <p className={`text-sm font-semibold ${order.status === 'delivered' ? 'text-gray-900' : 'text-gray-400'}`}>Delivered</p>
                                        <p className="text-xs text-gray-500 mt-1">Package arrived</p>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* EXCHANGE ORDER ACTION (Only allowed for delivered within 3 days) */}
                            {order.status === 'delivered' && (
                              <div className="mt-4 pt-6 border-t border-gray-100 flex flex-col items-end gap-2">
                                {order.exchange_status === 'requested' ? (
                                    <p className="text-sm font-medium text-amber-600 bg-amber-50 px-4 py-2 rounded-lg">Exchange Requested</p>
                                ) : order.delivered_at && (new Date().getTime() - new Date(order.delivered_at).getTime() <= 3 * 24 * 60 * 60 * 1000) ? (
                                    <div className="flex flex-col items-end gap-2">
                                      <button
                                        onClick={() => handleExchangeRequest(order.id)}
                                        className="px-5 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-gray-800 transition-all shadow-sm"
                                      >
                                        Request Exchange
                                      </button>
                                      <p className="text-[10px] text-gray-500 italic max-w-sm text-right">Returns are not accepted after delivery. You can request an exchange within 3 days of delivery.</p>
                                    </div>
                                ) : (
                                    <p className="text-[11px] text-gray-500 italic">Exchange window has closed (3 days past delivery). Returns are not accepted.</p>
                                )}
                              </div>
                            )}

                            {/* CANCEL ORDER ACTION (Only allowed for pending/processing) */}
                            {(order.status === 'pending' || order.status === 'processing' || order.status === 'paid') && (
                              <div className="mt-4 pt-6 border-t border-gray-100 flex flex-col items-end gap-2">
                                <button
                                  onClick={() => handleCancelOrder(order.id)}
                                  disabled={cancellingOrderId === order.id}
                                  className="px-5 py-2.5 bg-red-50 text-red-600 rounded-xl text-sm font-medium hover:bg-red-100 hover:text-red-700 transition-all flex items-center justify-center gap-2 border border-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {cancellingOrderId === order.id ? (
                                    <><span className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></span> Cancelling...</>
                                  ) : (
                                    <>Cancel Order</>
                                  )}
                                </button>
                                <p className="text-[10px] text-gray-400">Cancellations are only allowed before the order is shipped.</p>
                              </div>
                            )}

                          </div>
                        )}


                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-500 gap-4">
        <Loader2 className="animate-spin w-8 h-8 text-black" />
        <p className="text-sm font-medium uppercase tracking-widest text-gray-400">Loading...</p>
      </div>
    }>
      <ProfileContent />
    </Suspense>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex-shrink-0 flex items-center justify-center md:justify-between px-4 md:px-6 py-4 text-sm font-medium transition-colors border-b border-gray-100 last:border-b-0
        ${active
          ? 'bg-gray-50 text-black border-l-4 border-l-black'
          : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900 border-l-4 border-l-transparent'
        }`}
    >
      <div className="flex items-center gap-3 whitespace-nowrap justify-center md:justify-start w-full">
        <span className={active ? 'text-black' : 'text-gray-400'}>{icon}</span>
        <span className="hidden md:inline">{label}</span>
      </div>
      <ChevronRight size={16} className={`hidden md:block ${active ? 'text-black' : 'text-gray-300'}`} />
    </button>
  );
}
