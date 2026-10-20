'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, ShoppingBag, ArrowLeft, HelpCircle } from 'lucide-react';

export default function NotFound() {
  const pathname = usePathname();
  const isAdminPath = pathname?.startsWith('/admin');

  return (
    <div className="min-h-screen bg-white text-black flex flex-col justify-between selection:bg-black selection:text-white">
      {/* Sleek top header when standard Navbar is hidden (e.g. /admin routes) */}
      {isAdminPath && (
        <header className="w-full border-b border-zinc-100 py-5 px-6 sm:px-12 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-50">
          <Link href="/" className="text-xl font-black tracking-tight text-black uppercase">
            Brownsugar.
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-zinc-600 hover:text-black tracking-widest uppercase transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Store
          </Link>
        </header>
      )}

      {/* Main 404 Hero Content */}
      <main className="flex-1 flex items-center justify-center px-6 py-16 sm:py-24">
        <div className="max-w-xl w-full text-center">
          {/* Subtle Tag */}
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-zinc-100 text-zinc-800 text-[10px] font-black uppercase tracking-[0.25em] mb-8 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-900 animate-pulse"></span>
            Error 404 • Not Found
          </div>

          {/* Large Stylized 404 */}
          <h1 className="text-7xl sm:text-9xl font-black tracking-tighter text-black mb-4 select-none leading-none">
            404
          </h1>

          {/* Heading */}
          <h2 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-zinc-900 mb-4">
            Page Not Found
          </h2>

          {/* Descriptive text */}
          <p className="text-zinc-600 text-base sm:text-lg font-medium leading-relaxed mb-10 max-w-md mx-auto">
            The page you are looking for doesn’t exist, has been removed, or is not accessible.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-black text-white hover:bg-zinc-800 text-xs font-black uppercase tracking-[0.2em] transition-all duration-300 shadow-md hover:shadow-lg active:scale-[0.98]"
            >
              <Home className="w-4 h-4" />
              Return Home
            </Link>

            <Link
              href="/shop"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-white text-black border-2 border-black hover:bg-zinc-50 text-xs font-black uppercase tracking-[0.2em] transition-all duration-300 active:scale-[0.98]"
            >
              <ShoppingBag className="w-4 h-4" />
              Explore Shop
            </Link>
          </div>

          {/* Support helper */}
          <div className="mt-14 pt-8 border-t border-zinc-100 flex items-center justify-center gap-6 text-xs text-zinc-600">
            <Link href="/faqs" className="hover:text-black transition-colors flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" />
              FAQs
            </Link>
            <span className="text-zinc-300">•</span>
            <Link href="/contact" className="hover:text-black transition-colors">
              Contact Support
            </Link>
            <span className="text-zinc-300">•</span>
            <Link href="/track-order" className="hover:text-black transition-colors">
              Track Order
            </Link>
          </div>
        </div>
      </main>

      {/* Subtle minimal bottom footer for admin path */}
      {isAdminPath && (
        <footer className="py-6 border-t border-zinc-100 text-center text-xs text-zinc-600">
          © {new Date().getFullYear()} Brownsugar Skincare. All rights reserved.
        </footer>
      )}
    </div>
  );
}
