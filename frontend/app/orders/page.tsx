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
                  <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${order.status === 'paid'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                    : 'bg-amber-50 text-amber-700 border-amber-100'
                    }`}>
                    {order.status}
                  </span>
                </div>
                <button
                  onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-zinc-100 text-zinc-400 group-hover:bg-black group-hover:text-white transition-all"
                >
                  {expandedOrder === order.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>

              {/* EXPANDED DETAILS */}
              {expandedOrder === order.id && (
                <div className="mt-8 pt-8 border-t border-zinc-100 animate-in slide-in-from-top-4 duration-300">
                  <h4 className="text-[9px] font-black uppercase tracking-widest mb-6 text-zinc-400">Order Contents</h4>
                  <div className="space-y-4">
                    {/* Check if items exists and is an array */}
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
                    <p className="text-[9px] uppercase tracking-widest text-zinc-400">Payment Ref: {order.razorpay_payment_id}</p>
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
