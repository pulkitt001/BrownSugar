'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, Package, User, MapPin, CreditCard, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import Image from 'next/image';

import PaymentModeBadge from '@/components/PaymentModeBadge';

interface OrderDetail {
    id: string;
    created_at: string;
    amount: number;
    status: string;
    payment_status: string;
    items: any;
    shipping_address: any;
    user_id: string;
    delivered_at?: string;
    exchange_status?: string;
    exchange_requested_at?: string;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
}

interface UserProfile {
    full_name: string;
    email: string;
    mobile_number: string;
}

export default function OrderDetails({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = React.use(params);
    const orderId = resolvedParams.id;

    const [order, setOrder] = useState<OrderDetail | null>(null);
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchOrderDetails = async () => {
            setLoading(true);

            // 1. Fetch Order
            const { data: orderData, error: orderError } = await supabase
                .from('orders')
                .select('*')
                .eq('id', orderId)
                .single();

            if (orderError) {
                console.error('Error fetching order:', orderError);
                setLoading(false);
                return;
            }

            setOrder(orderData);

            // 2. Fetch User Profile if user_id exists
            if (orderData.user_id) {
                const { data: userData, error: userError } = await supabase
                    .from('profiles')
                    .select('full_name, email, mobile_number')
                    .eq('id', orderData.user_id)
                    .single();

                if (!userError) setUser(userData);
            }

            setLoading(false);
        };

        fetchOrderDetails();
    }, [orderId, supabase]);

    const updateStatus = async (newStatus: string) => {
        try {
            const updates: any = { status: newStatus };
            if (newStatus === 'delivered') {
                updates.delivered_at = new Date().toISOString();
            }

            const { error } = await supabase
                .from('orders')
                .update(updates)
                .eq('id', orderId);
            if (error) throw error;
            setOrder((prev: any) => prev ? { ...prev, ...updates } : null);
        } catch (error) {
            console.error('Error updating status:', error);
            alert('Failed to update status');
        }
    };

    if (loading) return <div className="p-6">Loading details...</div>;
    if (!order) return <div className="p-6">Order not found.</div>;

    // Parse items if string
    let items = [];
    try {
        items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
    } catch (e) { console.error("Error parsing items", e); }

    // Parse address if string
    let address = {};
    try {
        address = typeof order.shipping_address === 'string' ? JSON.parse(order.shipping_address) : order.shipping_address;
    } catch (e) { console.error("Error parsing address", e); }

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-10">
            {order.exchange_status === 'requested' && (
                <div className="bg-amber-50 border-l-4 border-amber-500 p-4 mb-4 rounded-r-md flex items-start gap-3">
                    <RefreshCw className="text-amber-500 w-5 h-5 mt-0.5" />
                    <div>
                        <h3 className="text-amber-800 font-bold">Exchange Requested</h3>
                        <p className="text-amber-700 text-sm mt-1">
                            The customer has requested an exchange for this order on {order.exchange_requested_at ? format(new Date(order.exchange_requested_at), 'MMM dd, yyyy') : 'Recently'}.
                        </p>
                    </div>
                </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center space-x-4">
                    <Link href="/admin/orders" className="text-gray-500 hover:text-gray-700">
                        <ArrowLeft className="w-6 h-6" />
                    </Link>
                    <h1 className="text-2xl font-bold text-gray-800">Order #{order.id}</h1>
                </div>

                {/* Admin Status Manipulator Buttons */}
                <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-lg shadow-sm border border-gray-200">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-2">Update Status:</span>
                    {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((statusOption) => {
                        const isDisabled = order.status === 'cancelled' && (statusOption === 'shipped' || statusOption === 'delivered');
                        return (
                            <button
                                key={statusOption}
                                onClick={() => updateStatus(statusOption)}
                                disabled={isDisabled}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${order.status === statusOption
                                    ? statusOption === 'delivered' ? 'bg-green-500 text-white shadow-sm'
                                        : statusOption === 'cancelled' ? 'bg-red-500 text-white shadow-sm'
                                            : 'bg-black text-white shadow-sm'
                                    : 'bg-transparent text-gray-500 hover:bg-gray-100'
                                    } ${isDisabled ? 'opacity-30 cursor-not-allowed hover:bg-transparent' : ''}`}
                            >
                                {statusOption.toUpperCase()}
                            </button>
                        );
                    })}
                </div>
            </div>

            <p className="text-gray-500 ml-10">
                Placed on {format(new Date(order.created_at), 'MMMM dd, yyyy')} at {format(new Date(order.created_at), 'hh:mm a')}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">

                {/* Left Column: Items */}
                <div className="md:col-span-2 space-y-6">
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                            <Package className="w-5 h-5 mr-2 text-amber-900" />
                            Order Items
                        </h2>
                        <div className="divide-y divide-gray-100">
                            {items && items.length > 0 ? items.map((item: any, idx: number) => (
                                <div key={idx} className="flex py-4">
                                    <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border border-gray-200 relative bg-gray-50">
                                        <Image
                                            src={item.image || 'https://via.placeholder.com/64'}
                                            alt={item.name}
                                            fill
                                            className="object-cover object-center"
                                        />
                                    </div>
                                    <div className="ml-4 flex flex-1 flex-col">
                                        <div>
                                            <div className="flex justify-between text-base font-medium text-gray-900">
                                                <h3>{item.name}</h3>
                                                <p className="ml-4">₹{item.price * item.quantity}</p>
                                            </div>
                                            <p className="mt-1 text-sm text-gray-500">Qty {item.quantity}</p>
                                        </div>
                                    </div>
                                </div>
                            )) : (
                                <p className="text-gray-500">No items data found.</p>
                            )}
                        </div>
                        <div className="border-t border-gray-100 mt-4 pt-4 flex justify-between items-center">
                            <span className="font-semibold text-gray-900">Total Amount</span>
                            <span className="text-xl font-bold text-gray-900">₹{order.amount}</span>
                        </div>
                    </div>
                </div>

                {/* Right Column: Customer & Shipping */}
                <div className="space-y-6">
                    {/* Customer Info */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                            <User className="w-5 h-5 mr-2 text-amber-900" />
                            Customer Details
                        </h2>
                        <div className="space-y-3 text-sm">
                            <div>
                                <p className="text-gray-500">Name</p>
                                <p className="font-medium text-gray-900">{user?.full_name || 'N/A'}</p>
                            </div>
                            <div>
                                <p className="text-gray-500">Email</p>
                                <p className="font-medium text-gray-900">{user?.email || 'N/A'}</p>
                            </div>
                            <div>
                                <p className="text-gray-500">Phone</p>
                                <p className="font-medium text-gray-900">{user?.mobile_number || 'N/A'}</p>
                            </div>
                        </div>
                    </div>

                    {/* Shipping Address */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                            <MapPin className="w-5 h-5 mr-2 text-amber-900" />
                            Shipping Address
                        </h2>
                        <div className="text-sm text-gray-600 space-y-1">
                            {/* Access properties safely using type assertion or checking existence */}
                            <p>{(address as any)?.line1 || ''}</p>
                            <p>{(address as any)?.line2 || ''}</p>
                            <p>{(address as any)?.city || ''}, {(address as any)?.state || ''} {(address as any)?.postal_code || ''}</p>
                            <p>{(address as any)?.country || ''}</p>
                        </div>
                    </div>

                    {/* Payment Info */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                            <CreditCard className="w-5 h-5 mr-2 text-amber-900" />
                            Payment Method
                        </h2>
                        <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                            <span className="text-sm font-semibold text-gray-500 uppercase tracking-widest">Mode</span>
                            <PaymentModeBadge paymentId={order.razorpay_payment_id} />
                        </div>
                        
                        <div className="mt-4 space-y-3">
                             <div>
                                 <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-0.5">Razorpay Order ID</p>
                                 <p className="text-xs font-mono text-gray-800 bg-gray-50 p-1.5 rounded border border-gray-100 select-all">
                                      {order.razorpay_order_id || 'N/A'}
                                 </p>
                             </div>
                             <div>
                                 <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-0.5">Razorpay Payment ID</p>
                                 <p className="text-xs font-mono text-gray-800 bg-gray-50 p-1.5 rounded border border-gray-100 select-all">
                                      {order.razorpay_payment_id || 'N/A'}
                                 </p>
                             </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
