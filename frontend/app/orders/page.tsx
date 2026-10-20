"use client";

import React, { useEffect, useState, Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import PaymentModeBadge from '@/components/PaymentModeBadge';
import { Clock, Package, CheckCircle2, ChevronDown, ChevronUp, Truck, AlertCircle, Loader2 } from 'lucide-react';

function OrderContent() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrders() {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        router.push('/?openAuth=true&next=/orders');
        return;
      }

      // Fetch Orders sorted by created_at descending (recent first)
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error("Error fetching orders:", error.message);
      } else {
        setOrders(data || []);
      }
      setLoading(false);
    }

    fetchOrders();

    // Set up Realtime Subscription for Live Order Status Updates
    const channel = supabase
      .channel('active-orders-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          // Listen to changes and dynamically update the frontend state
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
  }, [router]);

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to cancel this order? This action cannot be undone.")) return;

    setCancellingOrderId(orderId);
    try {
      const res = await fetch('/api/orders/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to cancel order');
      }

      alert(data.message || 'Order cancelled successfully.');
      setOrders(current => current.map(o => o.id === orderId ? { ...o, status: 'cancelled' } : o));
    } catch (err: any) {
      console.error("Error cancelling order:", err);
      alert(err.message || "Failed to cancel order. Please contact support.");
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

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-500 gap-4">
        <Loader2 className="animate-spin w-8 h-8 text-black" />
        <p className="text-sm font-medium uppercase tracking-widest text-gray-400">Loading Orders...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f9f9f9] py-12 px-4 sm:px-6 lg:px-8 font-sans transition-all duration-300">
      <div className="max-w-[1000px] mx-auto mt-10">
        <div className="mb-8 border-b border-gray-200 pb-6">
          <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
          <p className="text-gray-500 text-sm mt-2">View and track all your orders.</p>
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-gray-100">
            <Package className="mx-auto h-12 w-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No orders found</h3>
            <p className="text-sm text-gray-500 mt-2 mb-6">You haven't placed any orders yet.</p>
            <button onClick={() => router.push('/')} className="px-6 py-2.5 bg-black text-white rounded-full text-sm font-medium hover:bg-gray-800 transition-colors">
              Continue Shopping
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
                            <p className="font-semibold text-gray-900 text-sm sm:text-base line-clamp-2 leading-tight">{item.name}</p>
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
                    <div className="text-left sm:text-right mt-1">
                      <PaymentModeBadge paymentId={order.razorpay_payment_id} />
                    </div>
                  </div>
                </div>

                {/* ORDER BODY */}
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                    <div className="flex items-center gap-4">
                      {order.status === 'processing' || order.status === 'pending' || order.status === 'paid' ? (
                        <div className="w-10 h-10 rounded-full bg-blue-50 flex-shrink-0 flex items-center justify-center border border-blue-100 shadow-sm">
                          <Clock size={20} className="text-blue-500" />
                        </div>
                      ) : order.status === 'shipped' ? (
                        <div className="w-10 h-10 rounded-full bg-purple-50 flex-shrink-0 flex items-center justify-center border border-purple-100 shadow-sm">
                          <Truck size={20} className="text-purple-500" />
                        </div>
                      ) : order.status === 'delivered' ? (
                        <div className="w-10 h-10 rounded-full bg-green-50 flex-shrink-0 flex items-center justify-center border border-green-100 shadow-sm">
                          <CheckCircle2 size={20} className="text-green-500" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-orange-50 flex-shrink-0 flex items-center justify-center border border-orange-100 shadow-sm">
                          <Clock size={20} className="text-orange-500" />
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 capitalize text-sm">{order.status || 'Processing'}</p>
                        <div className="text-xs text-gray-500 mt-1.5 space-y-0.5">
                          <p className="truncate">Order ID: <span className="font-mono text-gray-700 bg-gray-50 px-1 rounded border border-gray-100">{order.razorpay_order_id || 'N/A'}</span></p>
                          <p className="truncate">Payment ID: <span className="font-mono text-gray-700 bg-gray-50 px-1 rounded border border-gray-100">{order.razorpay_payment_id || 'N/A'}</span></p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 w-full sm:w-auto mt-4 sm:mt-0">
                      <button
                        onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                        className="w-full sm:w-auto px-5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-black transition-all flex justify-center items-center gap-2"
                      >
                        {expandedOrder === order.id ? 'Hide Details' : 'Track Order'}
                        {expandedOrder === order.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* EXPANDED TRACKING & DETAILS */}
                  {expandedOrder === order.id && (
                    <div className="mt-8 pt-6 border-t border-gray-100 animate-in slide-in-from-top-2 duration-300">

                      {/* TRACKING TIMELINE */}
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
                                <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center border-4 border-white shadow-sm flex-shrink-0">
                                  <CheckCircle2 size={20} />
                                </div>
                                <div className="sm:text-center">
                                  <p className="text-sm font-semibold text-gray-900">Order Placed</p>
                                  <p className="text-xs text-gray-500 mt-1">We received your order</p>
                                </div>
                              </div>

                              {/* Step 2: Processing */}
                              <div className="flex sm:flex-col items-center gap-4 sm:gap-3 w-full sm:w-1/4">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm flex-shrink-0 transition-colors duration-500 delay-100 ${['processing', 'shipped', 'delivered'].includes(order.status) ? 'bg-black text-white' : 'bg-gray-100 text-gray-400'
                                  }`}>
                                  {['processing', 'shipped', 'delivered'].includes(order.status) ? <CheckCircle2 size={20} /> : <div className="w-2.5 h-2.5 rounded-full bg-gray-300"></div>}
                                </div>
                                <div className="sm:text-center">
                                  <p className={`text-sm font-semibold ${['processing', 'shipped', 'delivered'].includes(order.status) ? 'text-gray-900' : 'text-gray-400'
                                    }`}>Processing</p>
                                  <p className="text-xs text-gray-500 mt-1">Preparing for ship</p>
                                </div>
                              </div>

                              {/* Step 3: Shipped */}
                              <div className="flex sm:flex-col items-center gap-4 sm:gap-3 w-full sm:w-1/4">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm flex-shrink-0 transition-colors duration-500 delay-200 ${['shipped', 'delivered'].includes(order.status) ? 'bg-black text-white' : 'bg-gray-100 text-gray-400'
                                  }`}>
                                  {['shipped', 'delivered'].includes(order.status) ? <CheckCircle2 size={20} /> : <div className="w-2.5 h-2.5 rounded-full bg-gray-300"></div>}
                                </div>
                                <div className="sm:text-center">
                                  <p className={`text-sm font-semibold ${['shipped', 'delivered'].includes(order.status) ? 'text-gray-900' : 'text-gray-400'
                                    }`}>Shipped</p>
                                  <p className="text-xs text-gray-500 mt-1">On the way</p>
                                </div>
                              </div>

                              {/* Step 4: Delivered */}
                              <div className="flex sm:flex-col items-center gap-4 sm:gap-3 w-full sm:w-1/4">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm flex-shrink-0 transition-colors duration-500 delay-300 ${order.status === 'delivered' ? 'bg-black text-white' : 'bg-gray-100 text-gray-400'
                                  }`}>
                                  {order.status === 'delivered' ? <CheckCircle2 size={20} /> : <div className="w-2.5 h-2.5 rounded-full bg-gray-300"></div>}
                                </div>
                                <div className="sm:text-center">
                                  <p className={`text-sm font-semibold ${order.status === 'delivered' ? 'text-gray-900' : 'text-gray-400'
                                    }`}>Delivered</p>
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
                              <><AlertCircle size={16} /> Cancel Order</>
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
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-500 gap-4">
        <Loader2 className="animate-spin w-8 h-8 text-black" />
        <p className="text-sm font-medium uppercase tracking-widest text-gray-400">Loading...</p>
      </div>
    }>
      <OrderContent />
    </Suspense>
  );
}
