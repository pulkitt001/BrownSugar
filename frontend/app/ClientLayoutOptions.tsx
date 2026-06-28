"use client";

import React from 'react';
import { usePathname } from 'next/navigation';
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function ClientLayoutOptions({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();

    // Check if current route is an admin route
    const isAdminRoute = pathname?.startsWith('/admin');
    // Blog routes use a minimal logo-only header (see app/blogs/layout.tsx),
    // so the main navbar is hidden there.
    const isBlogRoute = pathname?.startsWith('/blogs');
    const hideNavbar = isAdminRoute || isBlogRoute;

    return (
        <>
            {!hideNavbar && <Navbar />}
            <main className={hideNavbar ? "min-h-screen" : "pt-24 min-h-screen"}>
                {children}
            </main>
            {!isAdminRoute && <Footer />}
        </>
    );
}
