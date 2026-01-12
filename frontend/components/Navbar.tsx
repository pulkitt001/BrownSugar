"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const Navbar = () => {
  const router = useRouter();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <nav className="fixed top-0 w-full bg-white z-[100] border-b border-gray-100">
      {/* 🔹 Height reduced to h-16 on mobile / h-20 on desktop to stop it looking "lengthy" */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-16 md:h-20 flex items-center justify-between">
        
        {/* LEFT: LOGO & LINKS */}
        <div className="flex items-center gap-4 md:gap-8">
          <Link href="/" className="relative flex items-center h-12 md:h-16 w-24 md:w-40 pl-1 md:pl-4 overflow-hidden shrink-0">
            <img
              src="/BS_assets/BS_LOGO.PNG"
              alt="Brownsugar"
              className="w-full h-full object-contain scale-[2.2] md:scale-[2.4]"
            />
          </Link>

          {/* 🔹 Desktop Links: Tightened gaps to prevent lengthy look */}
          <div className="hidden lg:flex items-center gap-5 xl:gap-8 text-[11px] font-bold uppercase tracking-[0.15em] text-black">
            <Link href="/shop" className="hover:opacity-40 transition-opacity">Shop</Link>
            <Link href="/#best-sellers" className="hover:opacity-40 transition-opacity whitespace-nowrap">Best Sellers</Link>
            <Link href="/category/dry-skin" className="hover:opacity-40 transition-opacity whitespace-nowrap">Dry Skin</Link>
            <Link href="/category/dull-skin" className="hover:opacity-40 transition-opacity whitespace-nowrap">Dull Skin</Link>
          </div>
        </div>

        {/* RIGHT: TRACK ORDER -> SEARCH -> ICONS */}
        <div className="flex items-center gap-2 md:gap-5">
          
          {/* 🔹 Track Order: Now visible on Android with smaller text */}
          <Link href="/track-order" className="text-[9px] md:text-[11px] font-bold uppercase tracking-widest text-black hover:opacity-40 border-b border-black md:border-none pb-0.5 md:pb-0">
            Track Order
          </Link>

          {/* 🔹 Search Tab (Right of Track Order) */}
          <div className={`flex items-center bg-gray-50 rounded-full transition-all duration-300 ${isSearchOpen ? 'px-3 py-1.5 w-32 md:w-48' : 'w-8 h-8 justify-center'}`}>
             <button onClick={() => setIsSearchOpen(!isSearchOpen)} className="text-black shrink-0">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
             </button>
             {isSearchOpen && (
               <input type="text" placeholder="Search" className="bg-transparent border-none outline-none ml-2 text-[10px] w-full" autoFocus />
             )}
          </div>

          <div className="flex items-center gap-2 md:gap-4 border-l border-gray-100 pl-2 md:pl-4">
            {/* Account Icon */}
            <button onClick={() => router.push('/login')} className="text-black p-1">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            </button>

            {/* Cart Icon */}
            <button className="text-black relative p-1">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
              <span className="absolute top-0 right-0 bg-black text-white text-[7px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-bold">0</span>
            </button>
          </div>
        </div>
      </div>

      {/* 🔹 MOBILE CATEGORY BAR: Visible on Android for Dry/Dull Skin */}
      <div className="lg:hidden flex items-center justify-center gap-6 py-2 border-t border-gray-50 bg-white overflow-x-auto scrollbar-hide px-4">
          <Link href="/category/dry-skin" className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap text-gray-500">Dry Skin</Link>
          <Link href="/category/dull-skin" className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap text-gray-500">Dull Skin</Link>
          <Link href="/shop" className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap text-gray-500">Shop All</Link>
      </div>
    </nav>
  );
};

export default Navbar;