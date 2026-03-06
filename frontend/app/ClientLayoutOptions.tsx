"use client";

import React from 'react';
import { usePathname } from 'next/navigation';
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function ClientLayoutOptions({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();

    // Check if current route is an admin route
    const isAdminRoute = pathname?.startsWith('/admin');

    return (
        <>
            {!isAdminRoute && <Navbar />}
            <main className={!isAdminRoute ? "pt-24 min-h-screen" : "min-h-screen"}>
                {children}
            </main>
            {!isAdminRoute && <Footer />}
        </>
    );
}
