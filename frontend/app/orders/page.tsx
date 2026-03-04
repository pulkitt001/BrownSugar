"use client";

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Package, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';

export default function OrderPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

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
        .neq('status', 'completed') // Show only active orders
        .order('created_at', { ascending: false });

      if (error) {
        console.error("Error fetching orders:", error.message);
      } else {
        setOrders(data || []);
      }
      setLoading(false);
    }

    fetchOrders();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center font-black uppercase tracking-[0.4em] text-[10px] animate-pulse">
        Loading History...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-32 bg-white min-h-screen">
      <h1 className="text-3xl font-light tracking-tighter italic lowercase text-zinc-900 mb-2">Order Archive</h1>
      <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mb-16">Global history of your clinical acquisitions</p>

      {orders.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-zinc-200">
          <Package size={48} className="mx-auto text-zinc-200 mb-4" />
          <p className="text-[11px] font-black uppercase tracking-[0.3em] text-zinc-300">No Orders Found</p>
          <p className="text-xs text-zinc-400 mt-2">Your history remains empty.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {orders.map((order) => (
            <div key={order.id} className="border border-zinc-100 p-8 hover:shadow-lg transition-all duration-500 bg-zinc-50/30 group">
              <div className="flex flex-wrap justify-between items-center gap-6 mb-6">
                <div>
                  <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">Order ID</p>
                  <p className="font-mono text-xs font-bold text-zinc-800">{order.razorpay_order_id || order.id}</p>
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">Date</p>
                  <p className="text-xs font-medium">{new Date(order.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">Total</p>
                  <p className="text-sm font-black">₹{order.amount}</p>
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mb-1">Status</p>
                  <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${order.status === 'delivered' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                      order.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-100' :
                        'bg-amber-50 text-amber-700 border-amber-100'
                    }`}>
                    {order.status || 'pending'}
                  </span>
                </div>
                <button
                  onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                  className="px-4 py-2 flex items-center gap-2 rounded-sm bg-black text-white text-xs font-bold uppercase tracking-widest hover:bg-zinc-800 transition-all"
                >
                  Track Order {expandedOrder === order.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>

              {/* EXPANDED DETAILS */}
              {expandedOrder === order.id && (
                <div className="mt-8 pt-8 border-t border-zinc-100 animate-in slide-in-from-top-4 duration-300">

                  {/* Order Tracking Timeline */}
                  <div className="mb-10">
                    <h4 className="text-[9px] font-black uppercase tracking-widest mb-6 text-zinc-400">Tracking Information</h4>

                    {order.status === 'cancelled' ? (
                      <div className="p-4 bg-red-50 border border-red-100 rounded-sm">
                        <p className="text-sm font-bold text-red-700">This order has been cancelled.</p>
                      </div>
                    ) : (
                      <div className="relative">
                        {/* Connecting Line */}
                        <div className="absolute top-4 left-4 right-4 h-0.5 bg-zinc-200 -z-10">
                          <div
                            className="absolute top-0 left-0 h-full bg-black transition-all duration-1000 ease-out"
                            style={{
                              width:
                                order.status === 'delivered' ? '100%' :
                                  order.status === 'shipped' ? '66%' :
                                    order.status === 'processing' ? '33%' :
                                      '0%'
                            }}
                          ></div>
                        </div>

                        <div className="flex justify-between relative z-10 text-center">
                          {/* Step 1: Placed */}
                          <div className="flex flex-col items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center border-4 border-white shadow-sm">✓</div>
                            <div className="w-24">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-black">Order Placed</p>
                            </div>
                          </div>

                          {/* Step 2: Processing */}
                          <div className="flex flex-col items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-4 border-white shadow-sm transition-colors duration-500 delay-100 ${['processing', 'shipped', 'delivered'].includes(order.status) ? 'bg-black text-white' : 'bg-zinc-200 text-transparent'
                              }`}>✓</div>
                            <div className="w-24">
                              <p className={`text-[10px] font-bold uppercase tracking-wider ${['processing', 'shipped', 'delivered'].includes(order.status) ? 'text-black' : 'text-zinc-400'
                                }`}>In Warehouse</p>
                            </div>
                          </div>

                          {/* Step 3: Shipped */}
                          <div className="flex flex-col items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-4 border-white shadow-sm transition-colors duration-500 delay-200 ${['shipped', 'delivered'].includes(order.status) ? 'bg-black text-white' : 'bg-zinc-200 text-transparent'
                              }`}>✓</div>
                            <div className="w-24">
                              <p className={`text-[10px] font-bold uppercase tracking-wider ${['shipped', 'delivered'].includes(order.status) ? 'text-black' : 'text-zinc-400'
                                }`}>Shipped</p>
                            </div>
                          </div>

                          {/* Step 4: Delivered */}
                          <div className="flex flex-col items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-4 border-white shadow-sm transition-colors duration-500 delay-300 ${order.status === 'delivered' ? 'bg-black text-white' : 'bg-zinc-200 text-transparent'
                              }`}>✓</div>
                            <div className="w-24">
                              <p className={`text-[10px] font-bold uppercase tracking-wider ${order.status === 'delivered' ? 'text-black' : 'text-zinc-400'
                                }`}>Delivered</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Order Contents */}
                  <div className="pt-6 border-t border-zinc-100">
                    <h4 className="text-[9px] font-black uppercase tracking-widest mb-6 text-zinc-400">Order Contents</h4>
                    <div className="space-y-4">
                      {order.items && Array.isArray(order.items) && order.items.length > 0 ? (
                        order.items.map((item: any, idx: number) => (
                          <div key={idx} className="flex justify-between text-xs items-center py-2 border-b border-dashed border-zinc-100 last:border-0">
                            <div className="flex items-center gap-3">
                              <span className="font-bold text-zinc-800">{item.name}</span>
                              <span className="px-2 py-0.5 bg-zinc-100 text-[9px] font-bold rounded text-zinc-500">x{item.quantity}</span>
                            </div>
                            <span className="font-medium font-mono">₹{item.price * item.quantity}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs italic text-zinc-400 py-2">No item details available (Items column might be missing or empty).</p>
                      )}
                    </div>

                    <div className="mt-8 pt-6 border-t border-zinc-100 flex justify-between items-center">
                      <p className="text-[9px] uppercase tracking-widest text-zinc-400">Payment {order.payment_status}: {order.razorpay_payment_id || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
