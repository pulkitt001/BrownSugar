'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import {
    ArrowLeft,
    Package,
    User,
    Building,
    MapPin,
    CreditCard,
    RefreshCw,
    Tag,
    AlertTriangle,
    CheckCircle2,
    XCircle
} from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import Image from 'next/image';

import PaymentModeBadge from '@/components/PaymentModeBadge';
import { getOrderPlacementDetails, getOrderCancellationDetails } from '@/lib/order-status';

interface OrderDetail {
    id: string;
    created_at: string;
    amount: number;
    status: string;
    payment_status?: string;
    items: any;
    shipping_address: any;
    user_id: string;
    delivered_at?: string;
    cancelled_by?: string;
    cancellation_reason?: string;
    exchange_status?: string;
    exchange_requested_at?: string;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    coupon_code?: string | null;
    discount_amount?: number | null;
    subtotal?: number | null;
    applied_discounts?: any;
    shipping_charges?: number | null;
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
    const [isUpdating, setIsUpdating] = useState(false);

    const fetchOrderDetails = useCallback(async () => {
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
    }, [orderId]);

    useEffect(() => {
        fetchOrderDetails();
    }, [fetchOrderDetails]);

    const updateStatus = async (newStatus: string) => {
        try {
            setIsUpdating(true);
            const updates: any = { status: newStatus };

            if (newStatus === 'cancelled') {
                const promptReason = window.prompt(
                    'Enter reason for cancelling this order (or leave default):',
                    'Cancelled by Brownsugar Admin'
                );
                if (promptReason === null) {
                    setIsUpdating(false);
                    return; // Admin clicked cancel on prompt
                }
                updates.cancellation_reason = promptReason.trim() || 'Cancelled by Brownsugar Admin';
            }

            if (newStatus === 'delivered') {
                updates.delivered_at = new Date().toISOString();
            }

            // Get session token to pass to API
            const { data: { session } } = await supabase.auth.getSession();
            const res = await fetch('/api/admin/orders/status', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {})
                },
                body: JSON.stringify({ orderId, updates })
            });

            if (res.ok) {
                await fetchOrderDetails();
                return;
            }

            // Fallback to direct client Supabase if API returns error
            const { error } = await supabase
                .from('orders')
                .update(updates)
                .eq('id', orderId);

            if (error) throw error;
            await fetchOrderDetails();
        } catch (error: any) {
            console.error('Error updating status:', error);
            alert('Failed to update status: ' + (error.message || 'Unknown error'));
        } finally {
            setIsUpdating(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-[60vh] flex-col items-center justify-center p-4">
                <div className="w-8 h-8 border-4 border-gray-200 border-t-black rounded-full animate-spin mb-4"></div>
                <p className="text-gray-500 font-semibold uppercase tracking-widest text-sm">Loading Order Details...</p>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="p-8 text-center space-y-4">
                <p className="text-gray-500 font-medium">Order not found.</p>
                <Link href="/admin/orders" className="inline-block px-4 py-2 bg-black text-white text-xs font-bold rounded-lg">
                    Back to Orders
                </Link>
            </div>
        );
    }

    const placement = getOrderPlacementDetails(order);
    const cancellation = getOrderCancellationDetails(order);

    // Parse items if string
    let items = [];
    try {
        items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
    } catch (e) {
        console.error('Error parsing items', e);
    }

    // Parse address if string
    let address: any = {};
    try {
        address = typeof order.shipping_address === 'string' ? JSON.parse(order.shipping_address) : (order.shipping_address || {});
    } catch (e) {
        console.error('Error parsing address', e);
    }

    // Discount & Offer details
    const discountMeta = address?.order_discounts || {};
    const appliedDiscounts: any[] = order.applied_discounts || discountMeta.applied_discounts || [];
    const couponCode = order.coupon_code || discountMeta.coupon_code || null;

    const rawItemsTotal = (items || []).reduce((sum: number, it: any) => sum + (Number(it.price || 0) * Number(it.quantity || 1)), 0);
    const subtotal = Number(order.subtotal || discountMeta.subtotal || rawItemsTotal);
    const discountAmount = Number(order.discount_amount ?? discountMeta.discount_amount ?? Math.max(0, subtotal - Number(order.amount)));
    const shippingCharge = Number(order.shipping_charges ?? (order.amount > subtotal - discountAmount ? Number(order.amount) - (subtotal - discountAmount) : 0));

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-12">
            {/* Top Navigation & Status Buttons */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center space-x-3">
                    <Link
                        href="/admin/orders"
                        className="p-2 text-gray-500 hover:text-black hover:bg-gray-100 rounded-lg transition-colors"
                        title="Back to Orders List"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                                Order #{order.id.slice(0, 8).toUpperCase()}
                            </h1>
                            {!placement.isPlaced ? (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 text-amber-900 border border-amber-300">
                                    Not Placed
                                </span>
                            ) : cancellation ? (
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${cancellation.badgeColor}`}>
                                    {cancellation.label}
                                </span>
                            ) : (
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${
                                    order.status === 'delivered' ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-blue-100 text-blue-900 border-blue-200'
                                }`}>
                                    {order.status.toUpperCase()}
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-gray-400 font-mono mt-0.5">
                            Full ID: {order.id}
                        </p>
                    </div>
                </div>

                {/* Admin Status Manipulator Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-xl shadow-sm border border-gray-200">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-2">Update Status:</span>
                    {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((statusOption) => {
                        const isCurrent = order.status === statusOption;
                        return (
                            <button
                                key={statusOption}
                                onClick={() => updateStatus(statusOption)}
                                disabled={isUpdating}
                                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                                    isCurrent
                                        ? statusOption === 'delivered'
                                            ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300'
                                            : statusOption === 'cancelled'
                                                ? 'bg-red-600 text-white shadow-sm ring-2 ring-red-300'
                                                : 'bg-black text-white shadow-sm'
                                        : 'bg-transparent text-gray-600 hover:bg-gray-100'
                                } ${isUpdating ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                {statusOption.toUpperCase()}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Timestamps */}
            <p className="text-xs text-gray-500">
                Initiated on {format(new Date(order.created_at), 'MMMM dd, yyyy')} at {format(new Date(order.created_at), 'hh:mm a')}
            </p>

            {/* NOTIFICATION BANNERS */}

            {/* 1. Abandoned / Incomplete Checkout Warning Banner */}
            {!placement.isPlaced && (
                <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start gap-3.5 shadow-sm">
                    <AlertTriangle className="text-amber-600 w-5 h-5 mt-0.5 shrink-0" />
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-amber-950 font-black text-sm uppercase tracking-wide">
                                Incomplete Checkout / Order Not Placed
                            </h3>
                            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-amber-200 text-amber-950">
                                Gateway Abandoned
                            </span>
                        </div>
                        <p className="text-amber-900 text-xs mt-1.5 leading-relaxed">
                            The customer initiated checkout and opened the Razorpay payment modal (Razorpay Order:{' '}
                            <span className="font-mono font-bold">{order.razorpay_order_id}</span>), but closed the gateway before paying. 
                            <strong> No payment was captured</strong> and this order was never confirmed.
                        </p>
                        <p className="text-amber-700 text-[11px] mt-1 font-medium">
                            • Excluded from Actual Revenue | Do not dispatch items for this order.
                        </p>
                    </div>
                </div>
            )}

            {/* 2. Cancellation Details Banner */}
            {order.status === 'cancelled' && (
                <div className={`border-l-4 p-4 rounded-r-xl flex items-start gap-3.5 shadow-sm ${
                    cancellation?.cancelledBy === 'customer'
                        ? 'bg-purple-50 border-purple-500'
                        : 'bg-rose-50 border-rose-500'
                }`}>
                    {cancellation?.cancelledBy === 'customer' ? (
                        <User className="text-purple-600 w-5 h-5 mt-0.5 shrink-0" />
                    ) : (
                        <Building className="text-rose-600 w-5 h-5 mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <h3 className={`font-black text-sm uppercase tracking-wide ${
                                cancellation?.cancelledBy === 'customer' ? 'text-purple-950' : 'text-rose-950'
                            }`}>
                                {cancellation?.cancelledBy === 'customer' ? 'Order Cancelled by Customer' : 'Order Cancelled by Brownsugar Admin'}
                            </h3>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                cancellation?.cancelledBy === 'customer'
                                    ? 'bg-purple-200 text-purple-950'
                                    : 'bg-rose-200 text-rose-950'
                            }`}>
                                {cancellation?.label || 'Cancelled'}
                            </span>
                        </div>
                        {cancellation?.reason && (
                            <p className={`text-xs mt-1 font-medium ${cancellation?.cancelledBy === 'customer' ? 'text-purple-900' : 'text-rose-900'}`}>
                                <strong>Reason:</strong> {cancellation.reason}
                            </p>
                        )}
                        {cancellation?.cancelledAt && (
                            <p className={`text-[11px] mt-0.5 ${cancellation?.cancelledBy === 'customer' ? 'text-purple-700' : 'text-rose-700'}`}>
                                Cancelled on: {format(new Date(cancellation.cancelledAt), 'MMMM dd, yyyy • hh:mm a')}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* 3. Delivered & Realized Revenue Banner */}
            {order.status === 'delivered' && (
                <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3.5 shadow-sm">
                    <CheckCircle2 className="text-emerald-600 w-5 h-5 mt-0.5 shrink-0" />
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-emerald-950 font-black text-sm uppercase tracking-wide">
                                Order Delivered & Revenue Realized
                            </h3>
                            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-200 text-emerald-950">
                                Counted in Actual Revenue
                            </span>
                        </div>
                        <p className="text-emerald-900 text-xs mt-1">
                            This order is fulfilled. The revenue of <strong>₹{Number(order.amount).toLocaleString('en-IN')}</strong> is officially counted towards your dashboard Actual Revenue.
                            {order.delivered_at && ` (Delivered on ${format(new Date(order.delivered_at), 'MMMM dd, yyyy • hh:mm a')})`}
                        </p>
                    </div>
                </div>
            )}

            {/* 4. Exchange Requested Banner */}
            {order.exchange_status === 'requested' && (
                <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start gap-3">
                    <RefreshCw className="text-amber-500 w-5 h-5 mt-0.5" />
                    <div>
                        <h3 className="text-amber-800 font-bold">Exchange Requested</h3>
                        <p className="text-amber-700 text-sm mt-1">
                            The customer has requested an exchange for this order on {order.exchange_requested_at ? format(new Date(order.exchange_requested_at), 'MMM dd, yyyy') : 'Recently'}.
                        </p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">

                {/* Left Column: Items & Financial Breakdown */}
                <div className="md:col-span-2 space-y-6">
                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200/80">
                        <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center">
                            <Package className="w-5 h-5 mr-2 text-amber-900" />
                            Order Items
                        </h2>
                        <div className="divide-y divide-gray-100">
                            {items && items.length > 0 ? items.map((item: any, idx: number) => (
                                <div key={idx} className="flex py-4">
                                    <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200 relative bg-gray-50">
                                        <Image
                                            src={item.image || 'https://via.placeholder.com/64'}
                                            alt={item.name}
                                            fill
                                            className="object-cover object-center"
                                        />
                                    </div>
                                    <div className="ml-4 flex flex-1 flex-col justify-center">
                                        <div className="flex justify-between text-sm font-semibold text-gray-900">
                                            <h3>{item.name}</h3>
                                            <p className="ml-4">₹{Number(item.price || 0) * Number(item.quantity || 1)}</p>
                                        </div>
                                        <p className="text-xs text-gray-500 mt-0.5">Qty: {item.quantity}</p>
                                    </div>
                                </div>
                            )) : (
                                <p className="text-gray-500 text-sm py-4">No items data recorded.</p>
                            )}
                        </div>

                        {/* Financial Price Breakdown */}
                        <div className="border-t border-gray-100 mt-4 pt-4 space-y-2.5 text-xs">
                            <div className="flex justify-between text-gray-600">
                                <span>Items Subtotal</span>
                                <span className="font-semibold text-gray-900">₹{subtotal.toLocaleString('en-IN')}</span>
                            </div>

                            {discountAmount > 0 && (
                                <div className="flex justify-between text-emerald-800 font-semibold bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
                                    <span className="flex items-center gap-1.5">
                                        <Tag size={13} /> Total Discount Savings
                                    </span>
                                    <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
                                </div>
                            )}

                            <div className="flex justify-between text-gray-600">
                                <span>Shipping Charges</span>
                                <span className="font-semibold text-gray-900">
                                    {shippingCharge === 0 ? (
                                        <span className="text-emerald-700 font-bold uppercase text-[11px]">Free Shipping</span>
                                    ) : (
                                        `₹${shippingCharge}`
                                    )}
                                </span>
                            </div>

                            <div className="border-t border-gray-200 pt-3 flex justify-between items-center text-sm">
                                <span className="font-bold text-gray-900">
                                    {order.status === 'delivered' ? 'Revenue Realized' : 'Total Amount Due'}
                                </span>
                                <span className="text-2xl font-black text-gray-900">
                                    ₹{Number(order.amount).toLocaleString('en-IN')}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Applied Offers & Promotions Card */}
                    <div className="bg-white rounded-xl shadow-sm p-6 border border-emerald-100">
                        <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
                            <h2 className="text-sm font-bold text-emerald-950 flex items-center">
                                <Tag className="w-4 h-4 mr-2 text-emerald-600" />
                                Customer Offers & Discounts Applied
                            </h2>
                            {couponCode && (
                                <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full font-mono font-bold text-xs tracking-wider border border-emerald-200">
                                    COUPON: {couponCode}
                                </span>
                            )}
                        </div>

                        {appliedDiscounts.length > 0 ? (
                            <div className="space-y-2.5">
                                {appliedDiscounts.map((disc: any, i: number) => (
                                    <div key={i} className="flex justify-between items-center p-3 rounded-lg bg-emerald-50/70 border border-emerald-100 text-xs">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-200 text-emerald-900">
                                                    {disc.type === 'coupon' ? 'Coupon Code' : disc.type === 'tier' ? 'Volume Tier' : 'Offer'}
                                                </span>
                                                <span className="font-semibold text-gray-900">
                                                    {disc.name || (disc.type === 'coupon' ? `Coupon (${disc.coupon_code})` : 'Promotional Offer')}
                                                </span>
                                            </div>
                                            {disc.discount_value && (
                                                <p className="text-[11px] text-gray-500 mt-0.5">
                                                    {disc.discount_type === 'percentage' ? `${disc.discount_value}% Discount` : `₹${disc.discount_value} Flat Off`}
                                                </p>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <span className="font-bold text-emerald-800">-₹{disc.amount}</span>
                                        </div>
                                    </div>
                                ))}

                                <div className="flex justify-between items-center pt-2 px-1 text-xs text-gray-500">
                                    <span>Total Savings Claimed by Customer:</span>
                                    <span className="font-bold text-emerald-800 text-sm">-₹{discountAmount}</span>
                                </div>
                            </div>
                        ) : discountAmount > 0 ? (
                            <div className="p-3.5 rounded-lg bg-emerald-50/70 border border-emerald-100 space-y-1 text-xs">
                                <div className="flex justify-between items-center">
                                    <span className="font-semibold text-emerald-950">
                                        {couponCode ? `Coupon applied: ${couponCode}` : 'Promotional Offer Discount'}
                                    </span>
                                    <span className="font-bold text-emerald-800">-₹{discountAmount}</span>
                                </div>
                                <p className="text-[11px] text-emerald-700">Subtotal was ₹{subtotal}, customer paid ₹{order.amount}.</p>
                            </div>
                        ) : (
                            <div className="text-xs text-gray-400 bg-gray-50 p-4 rounded-lg text-center font-medium">
                                No promotional discounts or coupons were applied to this order.
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column: Customer, Shipping & Payment */}
                <div className="space-y-6">
                    {/* Customer Info */}
                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200/80">
                        <h2 className="text-sm font-bold text-gray-900 mb-4 flex items-center">
                            <User className="w-4 h-4 mr-2 text-amber-900" />
                            Customer Details
                        </h2>
                        <div className="space-y-3 text-xs">
                            <div>
                                <p className="text-gray-400 uppercase font-bold text-[10px] tracking-wider">Name</p>
                                <p className="font-semibold text-gray-900 mt-0.5">
                                    {address?.full_name || address?.name || user?.full_name || 'N/A'}
                                </p>
                            </div>
                            <div>
                                <p className="text-gray-400 uppercase font-bold text-[10px] tracking-wider">Email</p>
                                <p className="font-semibold text-gray-900 mt-0.5">
                                    {address?.email || user?.email || 'N/A'}
                                </p>
                            </div>
                            <div>
                                <p className="text-gray-400 uppercase font-bold text-[10px] tracking-wider">Phone</p>
                                <p className="font-semibold text-gray-900 mt-0.5">
                                    {address?.phone || address?.mobile || user?.mobile_number || 'N/A'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Shipping Address */}
                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200/80">
                        <h2 className="text-sm font-bold text-gray-900 mb-4 flex items-center">
                            <MapPin className="w-4 h-4 mr-2 text-amber-900" />
                            Shipping Address
                        </h2>
                        <div className="text-xs text-gray-600 space-y-1">
                            <p>{address?.line1 || address?.address || ''}</p>
                            {address?.line2 && <p>{address.line2}</p>}
                            <p>{[address?.city, address?.state, address?.postal_code || address?.pincode].filter(Boolean).join(', ')}</p>
                            <p>{address?.country || 'India'}</p>
                        </div>
                    </div>

                    {/* Payment Info */}
                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200/80">
                        <h2 className="text-sm font-bold text-gray-900 mb-4 flex items-center">
                            <CreditCard className="w-4 h-4 mr-2 text-amber-900" />
                            Payment Method
                        </h2>
                        <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Mode</span>
                            {!placement.isPlaced ? (
                                <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-orange-100 text-orange-900 border border-orange-200">
                                    Incomplete Checkout
                                </span>
                            ) : (
                                <PaymentModeBadge paymentId={order.razorpay_payment_id} />
                            )}
                        </div>
                        
                        <div className="mt-4 space-y-3 text-xs">
                             <div>
                                 <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-0.5">Payment Verification</p>
                                 <p className="text-xs font-bold">
                                     {!placement.isPlaced ? (
                                         <span className="text-amber-800">⚠️ Unpaid (Customer exited gateway)</span>
                                     ) : order.razorpay_payment_id === 'COD' ? (
                                         <span className="text-amber-900">Cash on Delivery (Collect on delivery)</span>
                                     ) : order.razorpay_payment_id ? (
                                         <span className="text-emerald-800">✓ Prepaid Online Payment Captured</span>
                                     ) : (
                                         <span className="text-gray-500">Pending</span>
                                     )}
                                 </p>
                             </div>
                             <div>
                                 <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-0.5">Razorpay Order ID</p>
                                 <p className="text-[11px] font-mono text-gray-800 bg-gray-50 p-2 rounded-lg border border-gray-100 select-all break-all">
                                      {order.razorpay_order_id || 'N/A'}
                                 </p>
                             </div>
                             <div>
                                 <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-0.5">Razorpay Payment ID</p>
                                 <p className="text-[11px] font-mono text-gray-800 bg-gray-50 p-2 rounded-lg border border-gray-100 select-all break-all">
                                      {order.razorpay_payment_id || 'N/A (No payment made)'}
                                 </p>
                             </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
