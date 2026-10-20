'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { DollarSign, Package, ShoppingBag, Users, Mail, Building, Star, Clock, Eye, Layers } from 'lucide-react';
import Link from 'next/link';

import { getOrderPlacementDetails, getOrderCancellationDetails } from '@/lib/order-status';

type ActivityType = 'order' | 'message' | 'distributor' | 'review';

interface Activity {
    id: string;
    type: ActivityType;
    title: string;
    subtitle: string;
    status: string;
    badgeClass?: string;
    created_at: string;
    link: string;
}

const formatTimeAgo = (dateStr: string) => {
    const dates = new Date(dateStr).getTime();
    const now = new Date().getTime();
    const diff = now - dates;

    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} mins ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} hours ago`;
    return `${Math.floor(diff / 86400000)} days ago`;
};

export default function AdminDashboard() {
    const [stats, setStats] = useState({
        totalSales: 0,
        totalOrders: 0,
        deliveredOrders: 0,
        totalProducts: 0,
        totalUsers: 0,
        totalCategories: 0,
    });
    const [loading, setLoading] = useState(true);
    const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
    const [notifications, setNotifications] = useState<Activity[]>([]);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                // Fetch Orders for revenue calculation
                const { data: orders, error: ordersError } = await supabase
                    .from('orders')
                    .select('amount, status');

                if (ordersError) console.error("Orders fetch error:", ordersError);

                const totalOrders = orders?.length || 0;
                // Only count DELIVERED orders for actual fulfilled revenue
                const deliveredOrders = orders?.filter((o: any) => o.status === 'delivered') || [];
                const totalSales = deliveredOrders.reduce((sum: number, order: any) => sum + (Number(order.amount) || 0), 0);
                const deliveredOrdersCount = deliveredOrders.length;

                // Fetch Products Count
                const { count: productsCount, error: productsError } = await supabase
                    .from('products')
                    .select('*', { count: 'exact', head: true });

                if (productsError) console.error("Products fetch error:", productsError);

                // Fetch Users Count
                const { count: usersCount, error: usersError } = await supabase
                    .from('profiles')
                    .select('*', { count: 'exact', head: true });

                if (usersError) console.error("Profiles fetch error:", usersError);

                // Fetch Categories Count
                const { count: categoriesCount, error: categoriesError } = await supabase
                    .from('categories')
                    .select('*', { count: 'exact', head: true });

                if (categoriesError) console.error("Categories fetch error:", categoriesError);

                setStats({
                    totalSales,
                    totalOrders,
                    deliveredOrders: deliveredOrdersCount,
                    totalProducts: productsCount || 0,
                    totalUsers: usersCount || 0,
                    totalCategories: categoriesCount || 0,
                });

                // Fetch Activity Data Parallelly (orders, messages, queries, reviews)
                const [
                    { data: latestOrders },
                    { data: latestMessages },
                    { data: latestQueries },
                    { data: latestReviews }
                ] = await Promise.all([
                    supabase.from('orders').select('id, amount, status, created_at, user_id, razorpay_order_id, razorpay_payment_id, shipping_address').order('created_at', { ascending: false }).limit(20),
                    supabase.from('contact_messages').select('id, name, email, subject, status, created_at').order('created_at', { ascending: false }).limit(20),
                    supabase.from('distributor_queries').select('id, first_name, last_name, company_name, status, created_at').order('created_at', { ascending: false }).limit(20),
                    supabase.from('reviews').select('id, user_name, comment, rating, status, created_at').order('created_at', { ascending: false }).limit(20)
                ]);

                const activities: Activity[] = [];

                latestOrders?.forEach((o: any) => {
                    const placement = getOrderPlacementDetails(o);
                    const cancellation = getOrderCancellationDetails(o);

                    let statusLabel = o.status;
                    let badgeClass = 'bg-gray-100 text-gray-700 border-gray-200';
                    let subtitleText = `Amount: ₹${Number(o.amount || 0).toLocaleString('en-IN')}`;

                    if (!placement.isPlaced) {
                        statusLabel = 'Not Placed';
                        badgeClass = 'bg-orange-100 text-orange-800 border-orange-200';
                        subtitleText = `Amount: ₹${o.amount} • Payment Gateway Incomplete`;
                    } else if (cancellation) {
                        statusLabel = cancellation.cancelledBy === 'customer' ? 'Cancelled (Customer)' : 'Cancelled (Admin)';
                        badgeClass = cancellation.cancelledBy === 'customer' ? 'bg-purple-100 text-purple-800 border-purple-200' : 'bg-rose-100 text-rose-800 border-rose-200';
                        subtitleText = `Amount: ₹${o.amount} • ${cancellation.label}`;
                    } else if (o.status === 'delivered') {
                        statusLabel = 'Delivered';
                        badgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-200';
                        subtitleText = `Amount: ₹${o.amount} • Delivered (Realized)`;
                    } else if (placement.type === 'COD') {
                        statusLabel = 'COD (Placed)';
                        badgeClass = 'bg-amber-100 text-amber-800 border-amber-200';
                    } else if (placement.type === 'PREPAID') {
                        statusLabel = 'Paid Online';
                        badgeClass = 'bg-blue-100 text-blue-800 border-blue-200';
                    }

                    activities.push({
                        id: o.id,
                        type: 'order',
                        title: !placement.isPlaced ? `Incomplete Order #${o.id.toString().slice(0, 8)}` : `Order #${o.id.toString().slice(0, 8)}`,
                        subtitle: subtitleText,
                        status: statusLabel,
                        badgeClass,
                        created_at: o.created_at,
                        link: `/admin/orders`
                    });
                });

                latestMessages?.forEach((m: any) => activities.push({
                    id: m.id,
                    type: 'message',
                    title: `Message from ${m.name}`,
                    subtitle: m.subject,
                    status: m.status,
                    created_at: m.created_at,
                    link: `/admin/messages`
                }));

                latestQueries?.forEach((q: any) => activities.push({
                    id: q.id,
                    type: 'distributor',
                    title: `Distributor Query: ${q.company_name || q.first_name}`,
                    subtitle: `${q.first_name} ${q.last_name}`,
                    status: q.status,
                    created_at: q.created_at,
                    link: `/admin/distributor-queries`
                }));

                latestReviews?.forEach((r: any) => activities.push({
                    id: r.id,
                    type: 'review',
                    title: `Review by ${r.user_name}`,
                    subtitle: `${r.rating} Stars - ${r.comment?.slice(0, 30)}${r.comment?.length > 30 ? '...' : ''}`,
                    status: r.status,
                    created_at: r.created_at,
                    link: `/admin/reviews`
                }));

                // Sort everything chronologically by creation timestamp descending
                activities.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

                // Set Recent Activities to top 10 maximum universally
                setRecentActivities(activities.slice(0, 10));

                // Process Notifications strictly confined to the last 2 days (48 Hours)
                const twoDaysAgo = new Date();
                twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
                const recentNotifs = activities.filter(a => new Date(a.created_at) >= twoDaysAgo);
                setNotifications(recentNotifs);

            } catch (error: any) {
                console.error('Error fetching admin dashboard data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    if (loading) {
        return (
            <div className="flex h-[60vh] flex-col items-center justify-center p-4">
                <div className="w-8 h-8 border-4 border-gray-200 border-t-black rounded-full animate-spin mb-4"></div>
                <p className="text-gray-500 font-semibold uppercase tracking-widest text-sm">Building Dashboard...</p>
            </div>
        );
    }

    const statCards = [
        {
            title: 'Actual Revenue',
            subtitle: `${stats.deliveredOrders} Delivered Orders`,
            value: `₹${stats.totalSales.toLocaleString('en-IN')}`,
            icon: DollarSign,
            color: 'bg-emerald-100 text-emerald-700',
            link: '/admin/orders'
        },
        {
            title: 'Total Orders',
            subtitle: `All Orders & Attempts`,
            value: stats.totalOrders,
            icon: Package,
            color: 'bg-blue-100 text-blue-600',
            link: '/admin/orders'
        },
        {
            title: 'Products',
            value: stats.totalProducts,
            icon: ShoppingBag,
            color: 'bg-purple-100 text-purple-600',
            link: '/admin/products'
        },
        {
            title: 'Categories',
            value: stats.totalCategories,
            icon: Layers,
            color: 'bg-amber-100 text-amber-900',
            link: '/admin/categories'
        },
        {
            title: 'Customers',
            value: stats.totalUsers,
            icon: Users,
            color: 'bg-orange-100 text-orange-600',
            link: '/admin/users'
        },
    ];

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {statCards.map((stat) => (
                    <Link href={stat.link} key={stat.title} className="bg-white rounded-xl shadow-sm p-5 flex items-center transition-transform hover:scale-105 hover:shadow-md cursor-pointer border border-transparent hover:border-gray-200 block">
                        <div className={`p-3.5 rounded-full ${stat.color} mr-3.5 shrink-0`}>
                            <stat.icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider truncate">{stat.title}</p>
                            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                            {stat.subtitle && (
                                <p className="text-[11px] font-semibold text-emerald-700 truncate mt-0.5">{stat.subtitle}</p>
                            )}
                        </div>
                    </Link>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
                {/* Recent Activity List */}
                <div className="bg-white rounded-xl shadow-sm p-6 lg:col-span-2 flex flex-col h-[500px]">
                    <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-4">
                        <h2 className="text-lg font-bold uppercase tracking-tight text-gray-900">Recent Activity</h2>
                        <Link href="/admin/orders" className="text-xs font-bold uppercase tracking-widest text-amber-600 hover:text-amber-800 transition-colors bg-amber-50 px-3 py-1.5 rounded-md">View Orders</Link>
                    </div>
                    <div className="space-y-2 overflow-y-auto pr-2 flex-1 scrollbar-thin">
                        {recentActivities.length === 0 ? (
                            <p className="text-gray-500 text-sm text-center py-8 font-semibold uppercase tracking-widest">No recent activity found.</p>
                        ) : (
                            recentActivities.map((activity, idx) => (
                                <Link href={activity.link} key={`${activity.type}-${activity.id}-${idx}`} className="flex items-start gap-4 p-3 hover:bg-gray-50 rounded-xl transition-all border border-transparent hover:border-gray-200">
                                    <div className="mt-1 shadow-sm">
                                        {activity.type === 'order' && <div className="p-2.5 bg-blue-50 border border-blue-100 rounded-full text-blue-600"><Package size={16} /></div>}
                                        {activity.type === 'message' && <div className="p-2.5 bg-purple-50 border border-purple-100 rounded-full text-purple-600"><Mail size={16} /></div>}
                                        {activity.type === 'distributor' && <div className="p-2.5 bg-orange-50 border border-orange-100 rounded-full text-orange-600"><Building size={16} /></div>}
                                        {activity.type === 'review' && <div className="p-2.5 bg-yellow-50 border border-yellow-100 rounded-full text-yellow-600"><Star size={16} /></div>}
                                    </div>
                                    <div className="flex-1 min-w-0 pt-0.5">
                                        <p className="text-sm font-bold text-gray-900 truncate">{activity.title}</p>
                                        <p className="text-[12px] font-medium text-gray-500 truncate mt-0.5">{activity.subtitle}</p>
                                    </div>
                                    <div className="text-right flex flex-col items-end gap-1">
                                        <p className="text-[10px] text-gray-400 font-bold uppercase">{formatTimeAgo(activity.created_at)}</p>
                                        <span className={`text-[9px] font-black px-2 py-0.5 inline-block rounded-sm uppercase tracking-widest border ${activity.badgeClass || 'bg-gray-100 text-gray-600 border-gray-200'}`}>{activity.status}</span>
                                    </div>
                                </Link>
                            ))
                        )}
                    </div>
                </div>

                {/* Quick Actions & Notifications */}
                <div className="bg-white rounded-xl shadow-sm p-6 flex flex-col h-[500px]">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold uppercase tracking-tight text-gray-900">Quick Actions</h2>
                    </div>

                    {/* Operational Buttons */}
                    <div className="grid grid-cols-2 gap-3 mb-6">
                        {/* <Link href="/admin/products/add" className="p-4 bg-orange-50/50 border border-orange-200 rounded-xl text-center hover:bg-orange-50 transition-colors flex flex-col items-center justify-center gap-2 group">
                            <Package className="w-5 h-5 text-orange-600 group-hover:scale-110 transition-transform" />
                            <span className="block text-[11px] font-black text-orange-900 uppercase tracking-widest">Add Product</span>
                        </Link> */}
                        <Link href="/admin/orders" className="p-4 bg-blue-50/50 border border-blue-200 rounded-xl text-center hover:bg-blue-50 transition-colors flex flex-col items-center justify-center gap-2 group">
                            <ShoppingBag className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
                            <span className="block text-[11px] font-black text-blue-900 uppercase tracking-widest">Orders</span>
                        </Link>
                        <Link href="/admin/blogs" className="p-4 bg-amber-50/50 border border-amber-200 rounded-xl text-center hover:bg-amber-50 transition-colors flex flex-col items-center justify-center gap-2 group">
                            <Eye className="w-5 h-5 text-amber-600 group-hover:scale-110 transition-transform" />
                            <span className="block text-[11px] font-black text-amber-900 uppercase tracking-widest">Blogs</span>
                        </Link>
                    </div>

                    <div className="flex items-center justify-between mb-3 border-t border-gray-100 pt-5">
                        <h3 className="text-[11px] font-black text-gray-800 flex items-center gap-2 uppercase tracking-widest">
                            Notifications <span className="bg-red-500 text-white text-[9px] px-2 py-0.5 rounded-sm">{notifications.length} New</span>
                        </h3>
                        <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Last 48 Hours</span>
                    </div>

                    {/* Notifications Scroll */}
                    <div className="flex-1 space-y-2 overflow-y-auto pr-2 scrollbar-thin">
                        {notifications.length === 0 ? (
                            <div className="text-center py-6 text-gray-500 mt-4 border border-dashed border-gray-200 rounded-xl bg-gray-50/50 p-4">
                                <Clock size={20} className="mx-auto text-gray-300 mb-2" />
                                <p className="text-[10px] font-bold uppercase tracking-widest">All caught up!</p>
                            </div>
                        ) : (
                            notifications.map((notif, idx) => (
                                <Link href={notif.link} key={`notif-${notif.id}-${idx}`} className="flex gap-3 items-start p-3 bg-gray-50/80 rounded-lg group hover:bg-black transition-colors border border-gray-100">
                                    <div className="mt-1">
                                        <div className="w-2 h-2 rounded-full bg-red-500 group-hover:bg-white shadow-[0_0_8px_rgba(239,68,68,0.6)]"></div>
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-[11px] font-bold text-gray-900 group-hover:text-white transition-colors">{notif.title}</p>
                                        <p className="text-[10px] font-medium text-gray-500 group-hover:text-gray-400 transition-colors mt-0.5">
                                            {formatTimeAgo(notif.created_at)}
                                        </p>
                                    </div>
                                </Link>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
