'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
    LayoutDashboard,
    ShoppingBag,
    Users,
    Package,
    LogOut,
    Menu,
    X,
    Mail,
    Star,
    Eye,
    MessageSquare,
    Layers,
    Tag,
    Image as ImageIcon
} from 'lucide-react';

export default function AdminShell({ children }: { children: React.ReactNode }) {
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const router = useRouter();

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.push('/');
    };

    const navItems = [
        { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
        { name: 'Banners', href: '/admin/banners', icon: ImageIcon },
        { name: 'Products', href: '/admin/products', icon: ShoppingBag },
        { name: 'Categories', href: '/admin/categories', icon: Layers },
        { name: 'Discounts', href: '/admin/discounts', icon: Tag },
        { name: 'Blogs', href: '/admin/blogs', icon: Eye },
        { name: 'Comments', href: '/admin/comments', icon: MessageSquare },
        { name: 'Orders', href: '/admin/orders', icon: Package },
        { name: 'Customers', href: '/admin/users', icon: Users },
        { name: 'Messages', href: '/admin/messages', icon: Mail },
        { name: 'Distributor Queries', href: '/admin/distributor-queries', icon: Package },
        { name: 'Reviews', href: '/admin/reviews', icon: Star },
    ];

    return (
        <div className="flex h-screen bg-gray-100">
            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 z-20 bg-black bg-opacity-50 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                ></div>
            )}

            {/* Sidebar */}
            <aside className={`
                fixed inset-y-0 left-0 z-30 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-auto
                ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                <div className="flex items-center justify-between h-16 px-6 bg-amber-900 text-white">
                    <span className="text-xl font-semibold tracking-wide">Brownsugar Admin</span>
                    <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white" aria-label="Close sidebar">
                        <X size={24} />
                    </button>
                </div>

                <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
                    {navItems.map((item) => (
                        <Link
                            key={item.name}
                            href={item.href}
                            className="flex items-center px-4 py-3 text-gray-700 rounded-lg hover:bg-amber-50 hover:text-amber-900 transition-colors"
                            onClick={() => setSidebarOpen(false)}
                        >
                            <item.icon className="w-5 h-5 mr-3" />
                            <span className="font-medium">{item.name}</span>
                        </Link>
                    ))}
                </nav>

                <div className="p-4 border-t border-gray-200">
                    <button
                        onClick={handleSignOut}
                        className="flex items-center w-full px-4 py-2 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                    >
                        <LogOut className="w-5 h-5 mr-3" />
                        <span className="font-medium">Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="flex items-center justify-between h-16 px-6 bg-white shadow-sm lg:hidden">
                    <button onClick={() => setSidebarOpen(true)} className="text-gray-700" aria-label="Open sidebar">
                        <Menu size={24} />
                    </button>
                    <span className="text-lg font-semibold text-gray-800">Admin Panel</span>
                    <div className="w-6"></div>
                </header>

                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 p-6">
                    <div className="container mx-auto">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
