"use client";
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { products } from '@/data/products';
import { supabase } from '@/lib/supabase';
import AuthModal from './AuthModal'; // 🔹 Ensure this path is correct

const Navbar = () => {
  const router = useRouter();
  const { cartCount } = useCart();
  
  // 🔹 SEARCH STATES
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const searchRef = useRef<HTMLDivElement>(null);
  
  // 🔹 AUTH & PROFILE STATES
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false); // 🔹 Modal State
  const [user, setUser] = useState<any>(null);

  // 🔹 LIVE SEARCH LOGIC
  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      const filtered = products.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.concern?.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 5);
      setSearchResults(filtered);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  // 🔹 CLOSE SEARCH ON CLICK OUTSIDE
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 🔹 FETCH AUTH STATUS
  useEffect(() => {
    const syncSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);
    };

    syncSession();

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user || null);
      });

    return () => subscription.unsubscribe();
  }, []);


  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setIsProfileOpen(false);
      router.push('/');
      router.refresh();
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  return (
    <>
      <nav className="fixed top-0 w-full bg-white z-[100] border-b border-gray-100 font-sans">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-16 md:h-20 flex items-center justify-between">
          
          {/* LEFT: LOGO & LINKS */}
          <div className="flex items-center gap-4 md:gap-8">
            <Link href="/" className="relative flex items-center h-14 md:h-18 w-26 md:w-42 pl-1 md:pl-4 overflow-hidden shrink-0">
              <img
                src="/BS_assets/BS_LOGO.PNG"
                alt="Brownsugar"
                className="w-full h-full object-contain scale-[2.2] md:scale-[2.4]"
              />
            </Link>

            <div className="hidden lg:flex items-center gap-5 xl:gap-8 text-[11px] font-bold uppercase tracking-[0.15em] text-black">
              <Link href="/shop" className="hover:opacity-40 transition-opacity">Shop</Link>
              <Link href="/#best-sellers" className="hover:opacity-40 transition-opacity whitespace-nowrap">Best Sellers</Link>
              <Link href="/category/dry-skin" className="hover:opacity-40 transition-opacity whitespace-nowrap">Dry Skin</Link>
              <Link href="/category/dull-skin" className="hover:opacity-40 transition-opacity whitespace-nowrap">Dull Skin</Link>
            </div>
          </div>

          {/* RIGHT: TOOLS */}
          <div className="flex items-center gap-2 md:gap-5">
            <Link href="/trackOrder" className="hidden sm:block text-[9px] md:text-[11px] font-bold uppercase tracking-widest text-black hover:opacity-40 border-b border-black md:border-none pb-0.5 md:pb-0">
              Track Order
            </Link>

            {/* SEARCH TAB */}
            <div ref={searchRef} className="relative">
              <div className={`flex items-center bg-gray-50 rounded-full transition-all duration-300 ${isSearchOpen ? 'px-3 py-1.5 w-32 md:w-48' : 'w-8 h-8 justify-center'}`}>
                 <button onClick={() => setIsSearchOpen(!isSearchOpen)} className="text-black shrink-0">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                 </button>
                 {isSearchOpen && (
                   <input 
                    type="text" 
                    placeholder="Search" 
                    className="bg-transparent border-none outline-none ml-2 text-[10px] w-full font-bold" 
                    autoFocus 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                 )}
              </div>

              {/* SEARCH RESULTS OVERLAY */}
              {isSearchOpen && searchQuery.length > 0 && (
                <div className="absolute right-0 mt-4 w-[280px] md:w-[320px] bg-white border border-gray-100 shadow-2xl z-[120] py-2 animate-in fade-in slide-in-from-top-2">
                  {searchResults.length > 0 ? (
                    searchResults.map((product) => (
                      <Link 
                        key={product.slug} 
                        href={`/product/${product.slug}`}
                        onClick={() => {setIsSearchOpen(false); setSearchQuery("");}}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors group"
                      >
                        <div className="w-10 h-10 bg-gray-50 relative shrink-0">
                          <Image src={product.images[0]} alt={product.name} fill className="object-contain p-1" />
                        </div>
                        <div className="flex flex-col">
                          <p className="text-[10px] font-black uppercase leading-tight group-hover:underline">{product.name}</p>
                          <p className="text-[9px] text-gray-400 font-bold uppercase mt-1">₹{product.price}</p>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="px-4 py-6 text-center">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">No results found</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 md:gap-4 border-l border-gray-100 pl-2 md:pl-4">
              
              {/* 🔹 AUTH SECTION */}
              <div 
                className="relative"
                onMouseEnter={() => user && setIsProfileOpen(true)}
                onMouseLeave={() => setIsProfileOpen(false)}
              >
                {user ? (
                  /* 🔹 LOGGED IN: Filled Icon (Indicates Active Session) */
                  <button 
                    type="button"
                    className="flex items-center justify-center p-0.5 rounded-full border-2 border-transparent hover:border-black transition-all cursor-pointer"
                  >
                    <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-black text-white flex items-center justify-center">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                      </svg>
                    </div>
                  </button>
                ) : (
                  /* 🔹 LOGGED OUT: Outline Icon (Triggers AuthModal) */
                  <button 
                    onClick={() => setIsAuthOpen(true)}
                    className="text-black p-1 hover:opacity-60 transition-opacity"
                    aria-label="Login Account"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                  </button>
                )}

                {/* Dropdown Menu (Only accessible if logged in) */}
                {user && isProfileOpen && (
                  <div className="absolute right-0 top-full pt-2 w-48 z-[110]">
                    <div className="bg-white border border-gray-100 shadow-xl py-4 flex flex-col animate-in fade-in slide-in-from-top-1">
                      <p className="text-[9px] text-gray-400 uppercase font-black px-4 mb-2 tracking-widest border-b pb-2">My Account</p>
                      <Link href="/profile" className="text-[11px] font-bold uppercase tracking-widest hover:bg-gray-50 px-4 py-3 transition-colors">Profile Details</Link>
                      <Link href="/profile/orders" className="text-[11px] font-bold uppercase tracking-widest hover:bg-gray-50 px-4 py-3 transition-colors">My Orders</Link>
                      <button 
                        onClick={handleLogout}
                        className="text-[11px] font-bold uppercase tracking-widest text-red-500 hover:bg-gray-50 px-4 py-3 text-left transition-colors mt-2 border-t border-gray-50 pt-4"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Cart Icon */}
              <Link href="/cart" className="text-black relative p-1 hover:opacity-70 transition-opacity">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
                  <path d="M3 6h18"></path>
                  <path d="M16 10a4 4 0 0 1-8 0"></path>
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-black text-white text-[7px] w-4 h-4 rounded-full flex items-center justify-center font-black border-2 border-white animate-in zoom-in">
                    {cartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>

        {/* Mobile Sub-menu */}
        <div className="lg:hidden flex items-center justify-center gap-6 py-2 border-t border-gray-50 bg-white overflow-x-auto scrollbar-hide px-4">
            <Link href="/category/dry-skin" className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap text-gray-500">Dry Skin</Link>
            <Link href="/category/dull-skin" className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap text-gray-500">Dull Skin</Link>
            <Link href="/shop" className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap text-gray-500">Shop All</Link>
        </div>
      </nav>

      {/* 🔹 AUTH MODAL COMPONENT */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
    </>
  );
};

export default Navbar;