"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Search,
  AlertCircle,
  MapPin,
  Calendar,
  CreditCard,
  ShoppingBag,
  ArrowRight,
  Loader2
} from 'lucide-react';

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  image?: string;
}

interface TrackedOrder {
  id: string;
  display_id: string;
  status: string;
  created_at: string;
  amount: number;
  currency: string;
  payment_method: string;
  items: OrderItem[];
  destination: {
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
  };
  shiprocket_order_id?: string | null;
  shiprocket_shipment_id?: string | null;
  tracking_url?: string | null;
  live_tracking?: any;
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrderId = searchParams.get('orderId') || searchParams.get('id') || '';

  const [orderId, setOrderId] = useState(initialOrderId);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const fetchTracking = async (idToSearch: string, phoneToSearch: string) => {
    if (!idToSearch.trim()) {
      setError('Please enter your Order ID or Tracking Number.');
      return;
    }

    setLoading(true);
    setError(null);
    setOrder(null);

    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: idToSearch.trim(),
          phone: phoneToSearch.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Unable to find an order with this ID.');
      }

      setOrder(data.order);
    } catch (err: any) {
      setError(err.message || 'Something went wrong while fetching order status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderId) {
      fetchTracking(initialOrderId, '');
    }
  }, [initialOrderId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(orderId, phone);
  };

  const getStepStatus = (stepIndex: number, currentStatus: string) => {
    const normalized = (currentStatus || '').toLowerCase();
    if (normalized === 'cancelled') return 'cancelled';

    const statusMap: { [key: string]: number } = {
      pending: 1,
      processing: 2,
      paid: 2,
      confirmed: 2,
      shipped: 3,
      in_transit: 3,
      delivered: 4,
    };

    const currentLevel = statusMap[normalized] || 1;
    if (currentLevel > stepIndex) return 'completed';
    if (currentLevel === stepIndex) return 'current';
    return 'upcoming';
  };

  const steps = [
    { index: 1, title: 'Order Placed', desc: 'Received & verified' },
    { index: 2, title: 'Confirmed', desc: 'Packed & ready' },
    { index: 3, title: 'Dispatched', desc: 'On its way' },
    { index: 4, title: 'Delivered', desc: 'Delivered to you' },
  ];

  return (
    <div className="min-h-screen bg-[#FBFBFB] py-12 md:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        {/* HEADER */}
        <div className="text-center max-w-xl mx-auto mb-10 md:mb-14">
          <p className="text-xs uppercase tracking-[0.25em] text-gray-500 font-bold mb-3">Shipment Tracking</p>
          <h1 className="text-3xl md:text-5xl font-light tracking-tight text-gray-900 mb-4 italic">
            Track Your Order
          </h1>
          <p className="text-sm md:text-base text-gray-600">
            Enter your Order ID (from your confirmation email or SMS) to check the real-time status of your delivery.
          </p>
        </div>

        {/* SEARCH BOX CARD */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-10 shadow-sm mb-10">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-600 ml-1">
                  Order ID or Razorpay ID *
                </label>
                <div className="relative">
                  <Package size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    required
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="e.g. order_Pt65... or UUID"
                    className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black text-sm text-gray-900 placeholder:text-gray-400 transition-all font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-600 ml-1">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit Mobile"
                  className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black text-sm text-gray-900 placeholder:text-gray-400 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <p className="text-xs text-gray-500">
                Need help finding your order? Check your order confirmation email or{' '}
                <Link href="/orders" className="underline font-semibold hover:text-black">
                  My Orders
                </Link>
                .
              </p>
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-8 py-3.5 bg-black text-white text-sm font-bold uppercase tracking-wider rounded-2xl hover:bg-gray-800 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search size={16} />
                    Track Shipment
                  </>
                )}
              </button>
            </div>
          </form>

          {/* ERROR ALERT */}
          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-sm text-red-800 animate-in fade-in">
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" />
              <div>
                <p className="font-semibold">Unable to find order</p>
                <p className="text-xs text-red-700 mt-0.5">{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* ORDER DETAILS & TRACKING STATUS */}
        {order && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-3 duration-500">
            
            {/* STATUS BANNER */}
            <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold uppercase tracking-widest text-gray-500">Order</span>
                    <span className="font-mono font-bold text-sm bg-gray-100 px-2.5 py-1 rounded-md text-gray-900">
                      {order.display_id}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-2 flex items-center gap-1.5">
                    <Calendar size={13} />
                    Placed on {order.created_at ? new Date(order.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : 'Recent'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider ${
                    order.status === 'delivered'
                      ? 'bg-green-100 text-green-800'
                      : order.status === 'shipped' || order.status === 'in_transit'
                      ? 'bg-blue-100 text-blue-800'
                      : order.status === 'cancelled'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {order.status}
                  </span>
                </div>
              </div>

              {/* TIMELINE STEPPER */}
              {order.status === 'cancelled' ? (
                <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-2xl text-center">
                  <p className="text-sm font-semibold text-red-700">This order has been cancelled.</p>
                  <p className="text-xs text-red-600 mt-1">If this was a prepaid order, refund will be processed within 5-7 business days.</p>
                </div>
              ) : (
                <div className="mt-8 pt-2">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-0 relative">
                    {steps.map((step) => {
                      const state = getStepStatus(step.index, order.status);
                      const isComplete = state === 'completed';
                      const isCurrent = state === 'current';

                      return (
                        <div key={step.index} className="flex flex-col items-center text-center relative z-10 px-2">
                          <div
                            className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm mb-3 transition-colors ${
                              isComplete
                                ? 'bg-black text-white ring-4 ring-gray-100'
                                : isCurrent
                                ? 'bg-[#fb6900] text-white ring-4 ring-orange-100'
                                : 'bg-gray-100 text-gray-400'
                            }`}
                          >
                            {isComplete ? (
                              <CheckCircle2 size={20} />
                            ) : isCurrent ? (
                              step.index === 3 ? <Truck size={20} /> : <Clock size={20} />
                            ) : (
                              step.index
                            )}
                          </div>
                          <p className={`text-xs font-bold uppercase tracking-wider ${isCurrent || isComplete ? 'text-gray-900' : 'text-gray-400'}`}>
                            {step.title}
                          </p>
                          <p className="text-[11px] text-gray-500 mt-0.5">{step.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SHIPROCKET INTEGRATION BUTTON */}
              {order.tracking_url && (
                <div className="mt-8 pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-orange-50/60 p-4 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#fb6900]/10 text-[#fb6900] rounded-xl flex items-center justify-center shrink-0">
                      <Truck size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-gray-900">Shiprocket Tracking Available</p>
                      <p className="text-xs text-gray-600">Track real-time courier checkpoints and live GPS delivery status.</p>
                    </div>
                  </div>
                  <a
                    href={order.tracking_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-5 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-gray-800 transition-colors inline-flex items-center justify-center gap-2 shrink-0"
                  >
                    Track on Shiprocket <ExternalLink size={14} />
                  </a>
                </div>
              )}
            </div>

            {/* ORDER DETAILS & ITEMS SUMMARY */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* ITEMS LIST (2 COLS) */}
              <div className="md:col-span-2 bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-6 flex items-center gap-2">
                  <ShoppingBag size={18} />
                  Items in this Order ({order.items?.length || 0})
                </h3>

                <div className="divide-y divide-gray-100">
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="relative w-14 h-14 bg-gray-50 border border-gray-100 rounded-xl overflow-hidden shrink-0">
                          {item.image ? (
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-300">
                              <Package size={20} />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900 line-clamp-1">{item.name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">Quantity: {item.quantity}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-gray-900">₹{(item.price * item.quantity).toLocaleString('en-IN')}</p>
                        <p className="text-xs text-gray-400">₹{item.price} each</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SUMMARY INFO CARD (1 COL) */}
              <div className="space-y-6">
                <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 pb-2 border-b border-gray-100">
                    Order Summary
                  </h4>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between text-gray-600">
                      <span>Total Amount:</span>
                      <span className="font-bold text-gray-900 text-sm">₹{Number(order.amount).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Payment Method:</span>
                      <span className="font-semibold text-gray-900">{order.payment_method}</span>
                    </div>
                    {order.destination?.city && (
                      <div className="flex justify-between text-gray-600">
                        <span>Destination:</span>
                        <span className="font-semibold text-gray-900 text-right">
                          {order.destination.city}{order.destination.state ? `, ${order.destination.state}` : ''}
                          {order.destination.pincode ? ` (${order.destination.pincode})` : ''}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 border border-gray-100 rounded-3xl p-6 text-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-1">Have Questions?</p>
                  <p className="text-xs text-gray-500 mb-4">Our dedicated support team is available Mon-Fri, 10am-6pm IST.</p>
                  <Link
                    href="/contact"
                    className="inline-flex items-center text-xs font-bold text-[#fb6900] hover:text-black transition-colors gap-1"
                  >
                    Contact Customer Care <ArrowRight size={13} />
                  </Link>
                </div>
              </div>

            </div>

          </div>
        )}

      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#FBFBFB]">
        <div className="text-center">
          <Loader2 size={32} className="animate-spin mx-auto text-black mb-3" />
          <p className="text-xs uppercase tracking-widest text-gray-500 font-bold">Loading Order Tracking...</p>
        </div>
      </div>
    }>
      <TrackOrderContent />
    </Suspense>
  );
}