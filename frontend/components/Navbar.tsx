"use client";
import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const Navbar = () => {
  const router = useRouter();

  return (
    <nav className="fixed top-0 w-full bg-white z-[100] border-b border-gray-400">
      {/* max-w-full and px-4/10 ensures the logo sits on the far left */}
      <div className="max-w-full mx-auto px-4 md:px-10 h-24 flex items-center justify-between">
        
        {/* LEFT: LOGO & LINKS */}
        <div className="flex items-center gap-10 md:gap-16">
          <Link href="/" className="relative flex items-center overflow-hidden h-24 w-36 md:w-48">
            {/* Scale adjusted to zoom in on the 'BrownSugar' text within your 4320x4320 square */}
            <img 
              src="/BS_assets/BS_LOGO.PNG" 
              alt="Brownsugar" 
              className="absolute inset-0 w-full h-full object-contain scale-[2.8] transition-transform duration-300 hover:scale-[3.0]" 
            />
          </Link>

          {/* Increased text size to 14px and bold for better readability */}
          <div className="hidden lg:flex items-center gap-10 text-[14px] font-bold uppercase tracking-[0.15em] text-black">
            <Link href="/shop" className="hover:opacity-40 transition-opacity">Shop</Link>
            <Link href="/best-sellers" className="hover:opacity-40 transition-opacity">Best Sellers</Link>
            <Link href="/about" className="hover:opacity-40 transition-opacity">Our Story</Link>
          </div>
        </div>

        {/* RIGHT: UTILITY ICONS */}
        <div className="flex items-center gap-6 md:gap-10">
          <Link href="/track-order" className="hidden md:block text-[14px] font-bold uppercase tracking-[0.15em] text-black hover:opacity-40">
            Track Order
          </Link>

          <div className="flex items-center gap-6">
            {/* Larger Search Icon */}
            <button className="text-black hover:scale-110 transition-transform">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            </button>

            {/* Account Icon */}
            <button onClick={() => router.push('/login')} className="text-black hover:scale-110 transition-transform">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            </button>

            {/* Larger Cart Icon */}
            <button className="text-black hover:scale-110 transition-transform relative">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
              <span className="absolute -top-1 -right-2 bg-black text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-black">0</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;