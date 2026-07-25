"use client";

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { NavigationLoadingProvider } from "@/components/NavigationLoading";

function LayoutShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();

    const isAdminRoute = pathname?.startsWith('/admin');
    const isBlogRoute = pathname?.startsWith('/blogs');
    const hideNavbar = isAdminRoute || isBlogRoute;

    return (
        <NavigationLoadingProvider>
            {!hideNavbar && <Navbar />}
            <main className={hideNavbar ? "min-h-screen" : "pt-24 min-h-screen"}>
                {children}
            </main>
            {!isAdminRoute && <Footer />}
        </NavigationLoadingProvider>
    );
}

export default function ClientLayoutOptions({ children }: { children: React.ReactNode }) {
    return (
        <Suspense fallback={<>{children}</>}>
            <LayoutShell>{children}</LayoutShell>
        </Suspense>
    );
}
