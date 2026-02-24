'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ArrowUpRight, DollarSign, Package, ShoppingBag, Users } from 'lucide-react';

export default function AdminDashboard() {
    const [stats, setStats] = useState({
        totalSales: 0,
        totalOrders: 0,
        totalProducts: 0,
        totalUsers: 0
    });
    const [loading, setLoading] = useState(true);


    useEffect(() => {
        const fetchStats = async () => {
            try {
                console.log("Fetching admin stats... v2 - PLEASE CHECK IF THIS LOG APPEARS");

                // Fetch Orders
                const { data: orders, error: ordersError } = await supabase
                    .from('orders')
                    .select('amount, status');

                if (ordersError) {
                    console.error("Orders fetch error:", ordersError);
                    throw new Error(`Orders: ${ordersError.message}`);
                }

                const totalOrders = orders?.length || 0;
                const totalSales = orders?.reduce((sum, order) => sum + (Number(order.amount) || 0), 0) || 0;

                // Fetch Products Count
                const { count: productsCount, error: productsError } = await supabase
                    .from('products')
                    .select('*', { count: 'exact', head: true });

                if (productsError) {
                    console.error("Products fetch error:", productsError);
                    throw new Error(`Products: ${productsError.message}`);
                }

                // Fetch Users Count
                const { count: usersCount, error: usersError } = await supabase
                    .from('profiles')
                    .select('*', { count: 'exact', head: true });

                if (usersError) {
                    console.error("Profiles fetch error:", usersError);
                    throw new Error(`Profiles: ${usersError.message}`);
                }

                setStats({
                    totalSales,
                    totalOrders,
                    totalProducts: productsCount || 0,
                    totalUsers: usersCount || 0
                });
            } catch (error: any) {
                console.error('Error fetching admin stats full object:', error);
                // alert(`Admin Stats Error: ${error.message || JSON.stringify(error)}`);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, [supabase]);

    if (loading) {
        return <div className="p-4">Loading stats...</div>;
    }

    const statCards = [
        {
            title: 'Total Revenue',
            value: `₹${stats.totalSales.toLocaleString()}`,
            icon: DollarSign,
            color: 'bg-green-100 text-green-600',
        },
        {
            title: 'Total Orders',
            value: stats.totalOrders,
            icon: Package,
            color: 'bg-blue-100 text-blue-600',
        },
        {
            title: 'Products',
            value: stats.totalProducts,
            icon: ShoppingBag,
            color: 'bg-purple-100 text-purple-600',
        },
        {
            title: 'Customers',
            value: stats.totalUsers,
            icon: Users,
            color: 'bg-orange-100 text-orange-600',
        },
    ];

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {statCards.map((stat) => (
                    <div key={stat.title} className="bg-white rounded-xl shadow-sm p-6 flex items-center transition-transform hover:scale-105">
                        <div className={`p-4 rounded-full ${stat.color} mr-4`}>
                            <stat.icon className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">{stat.title}</p>
                            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                {/* Placeholder for Recent Orders Chart or List */}
                <div className="bg-white rounded-xl shadow-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-gray-800">Recent Activity</h2>
                        <button className="text-sm text-amber-600 hover:text-amber-700">View All</button>
                    </div>
                    <div className="space-y-4">
                        <p className="text-gray-500 text-sm text-center py-8">No recent activity loaded.</p>
                    </div>
                </div>

                {/* Placeholder for another widget */}
                <div className="bg-white rounded-xl shadow-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-gray-800">Quick Actions</h2>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <button className="p-4 bg-gray-50 rounded-lg text-center hover:bg-gray-100 transition-colors">
                            <span className="block font-medium text-gray-700">Add Product</span>
                        </button>
                        <button className="p-4 bg-gray-50 rounded-lg text-center hover:bg-gray-100 transition-colors">
                            <span className="block font-medium text-gray-700">View Orders</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
