'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Eye, Search, AlertTriangle, CheckCircle2, XCircle, User, Building, Clock, RefreshCw, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { getOrderPlacementDetails, getOrderCancellationDetails } from '@/lib/order-status';

interface Order {
    id: string;
    created_at: string;
    amount: number;
    status: string;
    payment_status?: string;
    user_id: string;
    items: any;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    shipping_address?: any;
    delivered_at?: string;
    cancelled_by?: string;
    cancellation_reason?: string;
    coupon_code?: string;
    discount_amount?: number;
    subtotal?: number;
}

type FilterTab = 'all' | 'delivered' | 'active' | 'abandoned' | 'cancelled';

export default function OrdersManagement() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterTab, setFilterTab] = useState<FilterTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [isUpdating, setIsUpdating] = useState<string | null>(null);

    const fetchOrders = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching orders:', error);
        } else {
            setOrders(data || []);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const updateStatus = async (id: string, newStatus: string) => {
        try {
            setIsUpdating(id);
            const { data: { session } } = await supabase.auth.getSession();
            
            let cancellationReason = 'Cancelled by Brownsugar Admin';
            if (newStatus === 'cancelled') {
                const promptReason = window.prompt('Enter reason for cancelling this order (or leave default):', 'Cancelled by Brownsugar Admin');
                if (promptReason === null) {
                    setIsUpdating(null);
                    return; // Admin clicked cancel on prompt
                }
                cancellationReason = promptReason.trim() || 'Cancelled by Brownsugar Admin';
            }

            const updates: any = { status: newStatus };
            if (newStatus === 'cancelled') {
                updates.cancellation_reason = cancellationReason;
            }
            if (newStatus === 'delivered') {
                updates.delivered_at = new Date().toISOString();
            }

            const res = await fetch('/api/admin/orders/status', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {})
                },
                body: JSON.stringify({ orderId: id, updates })
            });

            if (res.ok) {
                // Refresh data to obtain updated metadata
                await fetchOrders();
                return;
            }

            // Fallback direct supabase
            const { error } = await supabase
                .from('orders')
                .update(updates)
                .eq('id', id);

            if (error) throw error;
            await fetchOrders();
        } catch (error: any) {
            console.error('Error updating status:', error);
            alert('Failed to update status: ' + (error.message || 'Unknown error'));
        } finally {
            setIsUpdating(null);
        }
    };

    // Calculate dynamic stats for filters
    const stats = useMemo(() => {
        let deliveredCount = 0;
        let deliveredRevenue = 0;
        let activeCount = 0;
        let abandonedCount = 0;
        let cancelledCount = 0;
        let cancelledCustomerCount = 0;
        let cancelledAdminCount = 0;

        orders.forEach((o) => {
            const placement = getOrderPlacementDetails(o);
            const cancellation = getOrderCancellationDetails(o);

            if (o.status === 'delivered') {
                deliveredCount++;
                deliveredRevenue += (Number(o.amount) || 0);
            }

            if (o.status === 'cancelled') {
                cancelledCount++;
                if (cancellation?.cancelledBy === 'customer') {
                    cancelledCustomerCount++;
                } else if (cancellation?.cancelledBy === 'admin') {
                    cancelledAdminCount++;
                }
            }

            if (!placement.isPlaced) {
                abandonedCount++;
            } else if (['pending', 'processing', 'shipped'].includes(o.status)) {
                activeCount++;
            }
        });

        return {
            all: orders.length,
            deliveredCount,
            deliveredRevenue,
            activeCount,
            abandonedCount,
            cancelledCount,
            cancelledCustomerCount,
            cancelledAdminCount
        };
    }, [orders]);

    // Filter and search
    const filteredOrders = useMemo(() => {
        return orders.filter((o) => {
            const placement = getOrderPlacementDetails(o);

            // Tab filtering
            if (filterTab === 'delivered' && o.status !== 'delivered') return false;
            if (filterTab === 'active' && (!placement.isPlaced || !['pending', 'processing', 'shipped'].includes(o.status))) return false;
            if (filterTab === 'abandoned' && placement.isPlaced) return false;
            if (filterTab === 'cancelled' && o.status !== 'cancelled') return false;

            // Search filtering
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const orderId = (o.id || '').toLowerCase();
                const rzpOrder = (o.razorpay_order_id || '').toLowerCase();
                const rzpPay = (o.razorpay_payment_id || '').toLowerCase();

                let addrString = '';
                try {
                    const addr = typeof o.shipping_address === 'string' ? JSON.parse(o.shipping_address) : (o.shipping_address || {});
                    addrString = `${addr.full_name || ''} ${addr.email || ''} ${addr.phone || addr.mobile || ''} ${addr.city || ''}`.toLowerCase();
                } catch {}

                return orderId.includes(q) || rzpOrder.includes(q) || rzpPay.includes(q) || addrString.includes(q);
            }

            return true;
        });
    }, [orders, filterTab, searchQuery]);

    if (loading) {
        return (
            <div className="flex h-[60vh] flex-col items-center justify-center p-4">
                <div className="w-8 h-8 border-4 border-gray-200 border-t-black rounded-full animate-spin mb-4"></div>
                <p className="text-gray-500 font-semibold uppercase tracking-widest text-sm">Loading Orders...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header with Revenue Overview */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Orders Management</h1>
                    <p className="text-sm text-gray-500 mt-0.5">
                        Track placed customer purchases, abandoned checkouts, and cancellation origins.
                    </p>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-3">
                    <div className="p-2 bg-emerald-500 text-white rounded-lg shadow-sm">
                        <CheckCircle2 size={18} />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">Actual Realized Revenue</p>
                        <p className="text-xl font-black text-emerald-950">
                            ₹{stats.deliveredRevenue.toLocaleString('en-IN')}{' '}
                            <span className="text-xs font-normal text-emerald-700 font-sans">
                                ({stats.deliveredCount} delivered)
                            </span>
                        </p>
                    </div>
                </div>
            </div>

            {/* Filter Tabs & Search Bar */}
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200/80 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Filter Tabs */}
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={() => setFilterTab('all')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                filterTab === 'all'
                                    ? 'bg-black text-white shadow-sm'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            All ({stats.all})
                        </button>

                        <button
                            onClick={() => setFilterTab('delivered')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                filterTab === 'delivered'
                                    ? 'bg-emerald-600 text-white shadow-sm'
                                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                            }`}
                        >
                            <CheckCircle2 size={13} />
                            Delivered ({stats.deliveredCount})
                        </button>

                        <button
                            onClick={() => setFilterTab('active')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                filterTab === 'active'
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200'
                            }`}
                        >
                            <ShoppingBag size={13} />
                            Active & Placed ({stats.activeCount})
                        </button>

                        <button
                            onClick={() => setFilterTab('abandoned')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                filterTab === 'abandoned'
                                    ? 'bg-amber-600 text-white shadow-sm'
                                    : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
                            }`}
                            title="Users who opened the Razorpay gateway modal but closed without paying"
                        >
                            <AlertTriangle size={13} />
                            Incomplete / Not Placed ({stats.abandonedCount})
                        </button>

                        <button
                            onClick={() => setFilterTab('cancelled')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                filterTab === 'cancelled'
                                    ? 'bg-red-600 text-white shadow-sm'
                                    : 'bg-red-50 text-red-800 hover:bg-red-100 border border-red-200'
                            }`}
                        >
                            <XCircle size={13} />
                            Cancelled ({stats.cancelledCount})
                        </button>
                    </div>

                    {/* Search Input */}
                    <div className="relative min-w-[240px] max-w-xs w-full">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search Order, ID, Customer..."
                            className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:bg-white transition-all"
                        />
                    </div>
                </div>

                {/* Sub-notice if on Incomplete or Cancelled tabs */}
                {filterTab === 'abandoned' && (
                    <div className="bg-amber-50 border-l-4 border-amber-500 p-3 rounded-r-md text-xs text-amber-900 flex items-start gap-2">
                        <AlertTriangle size={15} className="text-amber-600 shrink-0 mt-0.5" />
                        <div>
                            <span className="font-bold">What is an Incomplete / Not Placed order?</span> When a user clicks &quot;Pay&quot; during checkout, Razorpay pre-creates an intent order. If the customer closes the popup, cancels the payment app, or exits without paying, the order remains unplaced. These are separated so they never distort your actual store revenue or fulfillment counts.
                        </div>
                    </div>
                )}

                {filterTab === 'cancelled' && (
                    <div className="bg-gray-50 border border-gray-200 p-2.5 rounded-lg text-xs text-gray-600 flex flex-wrap items-center gap-4">
                        <span className="font-bold text-gray-700">Cancellation Origin Breakdown:</span>
                        <span className="inline-flex items-center gap-1 text-purple-700 font-semibold bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                            <User size={11} /> Cancelled by Customer: {stats.cancelledCustomerCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-rose-700 font-semibold bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                            <Building size={11} /> Cancelled by Admin: {stats.cancelledAdminCount}
                        </span>
                    </div>
                )}
            </div>

            {/* Orders Table */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-5 py-3.5 font-bold text-xs uppercase tracking-wider text-gray-600">Order ID & Origin</th>
                                <th className="px-5 py-3.5 font-bold text-xs uppercase tracking-wider text-gray-600">Date & Time</th>
                                <th className="px-5 py-3.5 font-bold text-xs uppercase tracking-wider text-gray-600">Customer</th>
                                <th className="px-5 py-3.5 font-bold text-xs uppercase tracking-wider text-gray-600">Status</th>
                                <th className="px-5 py-3.5 font-bold text-xs uppercase tracking-wider text-gray-600">Payment</th>
                                <th className="px-5 py-3.5 font-bold text-xs uppercase tracking-wider text-gray-600">Amount</th>
                                <th className="px-5 py-3.5 font-bold text-xs uppercase tracking-wider text-gray-600 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-xs">
                            {filteredOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-gray-400 font-medium">
                                        No orders found matching this filter.
                                    </td>
                                </tr>
                            ) : (
                                filteredOrders.map((order) => {
                                    const placement = getOrderPlacementDetails(order);
                                    const cancellation = getOrderCancellationDetails(order);

                                    let address: any = {};
                                    try {
                                        address = typeof order.shipping_address === 'string'
                                            ? JSON.parse(order.shipping_address)
                                            : (order.shipping_address || {});
                                    } catch {}

                                    const customerName = address.full_name || address.name || 'Anonymous';
                                    const customerCity = address.city || address.state || '';

                                    return (
                                        <tr key={order.id} className="hover:bg-gray-50/80 transition-colors">
                                            {/* Order ID & Placement Status */}
                                            <td className="px-5 py-4 font-medium text-gray-900">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono font-bold text-gray-900">
                                                        #{order.id.slice(0, 8).toUpperCase()}
                                                    </span>
                                                    {order.status === 'delivered' && (
                                                        <span className="p-0.5 rounded-full bg-emerald-100 text-emerald-700" title="Delivered & Realized">
                                                            <CheckCircle2 size={12} />
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Incomplete / Abandoned Gateway Badge */}
                                                {!placement.isPlaced ? (
                                                    <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                                        <AlertTriangle size={11} className="text-amber-600 shrink-0" />
                                                        <span>Not Placed (Gateway Abandoned)</span>
                                                    </div>
                                                ) : cancellation ? (
                                                    <div className="mt-1.5 inline-flex items-center gap-1">
                                                        {cancellation.cancelledBy === 'customer' ? (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-200">
                                                                <User size={10} className="text-purple-600" /> Cancelled by Customer
                                                            </span>
                                                        ) : cancellation.cancelledBy === 'admin' ? (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-200">
                                                                <Building size={10} className="text-rose-600" /> Cancelled by Admin
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-900 border border-red-200">
                                                                Cancelled
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="mt-1.5">
                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${placement.badgeColor}`}>
                                                            {placement.type === 'COD' ? '✓ Placed (COD)' : '✓ Placed (Prepaid)'}
                                                        </span>
                                                    </div>
                                                )}

                                                {/* Gateway Reference IDs */}
                                                <div className="mt-1 text-[10px] font-mono text-gray-400">
                                                    {order.razorpay_order_id && <div>Ord: {order.razorpay_order_id.slice(0, 16)}...</div>}
                                                    {order.razorpay_payment_id && <div>Pay: {order.razorpay_payment_id.slice(0, 16)}...</div>}
                                                </div>
                                            </td>

                                            {/* Date */}
                                            <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                                                <div className="font-medium text-gray-800">
                                                    {format(new Date(order.created_at), 'MMM dd, yyyy')}
                                                </div>
                                                <div className="text-[11px] text-gray-400">
                                                    {format(new Date(order.created_at), 'hh:mm a')}
                                                </div>
                                            </td>

                                            {/* Customer */}
                                            <td className="px-5 py-4 text-gray-800">
                                                <div className="font-semibold text-gray-900 truncate max-w-[150px]">
                                                    {customerName}
                                                </div>
                                                {customerCity && (
                                                    <div className="text-[11px] text-gray-500 truncate max-w-[150px]">
                                                        {customerCity}
                                                    </div>
                                                )}
                                            </td>

                                            {/* Status Dropdown */}
                                            <td className="px-5 py-4">
                                                <div className="flex flex-col gap-1 items-start">
                                                    <select
                                                        value={order.status}
                                                        disabled={isUpdating === order.id}
                                                        onChange={(e) => updateStatus(order.id, e.target.value)}
                                                        className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer outline-none border transition-all ${
                                                            order.status === 'delivered'
                                                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                                                : order.status === 'shipped'
                                                                    ? 'bg-blue-50 text-blue-800 border-blue-300'
                                                                    : order.status === 'cancelled'
                                                                        ? 'bg-red-50 text-red-800 border-red-300'
                                                                        : !placement.isPlaced
                                                                            ? 'bg-amber-50 text-amber-900 border-amber-300'
                                                                            : 'bg-yellow-50 text-yellow-800 border-yellow-300'
                                                        } ${isUpdating === order.id ? 'opacity-50 pointer-events-none' : ''}`}
                                                    >
                                                        <option value="pending">Pending</option>
                                                        <option value="processing">Processing</option>
                                                        <option value="shipped">Shipped</option>
                                                        <option value="delivered">Delivered</option>
                                                        <option value="cancelled">Cancelled</option>
                                                    </select>

                                                    {/* Cancellation Reason Tooltip / Subtitle */}
                                                    {cancellation?.reason && (
                                                        <span className="text-[10px] text-gray-500 italic max-w-[140px] truncate" title={cancellation.reason}>
                                                            {cancellation.reason}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Payment Mode */}
                                            <td className="px-5 py-4 whitespace-nowrap">
                                                {!placement.isPlaced ? (
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-orange-100 text-orange-900 border border-orange-200">
                                                        Incomplete (Unpaid)
                                                    </span>
                                                ) : order.razorpay_payment_id === 'COD' ? (
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-200">
                                                        Cash on Delivery
                                                    </span>
                                                ) : order.razorpay_payment_id?.startsWith('pay_') ? (
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-200">
                                                        Prepaid Online
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700 border border-gray-200">
                                                        Pending
                                                    </span>
                                                )}
                                            </td>

                                            {/* Amount */}
                                            <td className="px-5 py-4 whitespace-nowrap">
                                                <div className="font-bold text-gray-900">
                                                    ₹{Number(order.amount).toLocaleString('en-IN')}
                                                </div>
                                                {order.status === 'delivered' ? (
                                                    <span className="text-[10px] font-bold text-emerald-700 block">
                                                        Realized Revenue
                                                    </span>
                                                ) : !placement.isPlaced ? (
                                                    <span className="text-[10px] font-medium text-amber-700 block">
                                                        Uncollected
                                                    </span>
                                                ) : order.status === 'cancelled' ? (
                                                    <span className="text-[10px] font-medium text-red-600 block">
                                                        Cancelled
                                                    </span>
                                                ) : (
                                                    <span className="text-[10px] font-medium text-gray-400 block">
                                                        Pending Delivery
                                                    </span>
                                                )}
                                            </td>

                                            {/* Actions */}
                                            <td className="px-5 py-4 text-right whitespace-nowrap">
                                                <Link
                                                    href={`/admin/orders/${order.id}`}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg font-semibold transition-colors border border-blue-200"
                                                    title="View Full Order Details"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                    <span>View</span>
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
