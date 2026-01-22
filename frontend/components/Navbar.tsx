"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { supabase } from '@/lib/supabase'; // 🔹 Ensure your supabase client is imported

const Navbar = () => {
  const router = useRouter();
  const { cartCount } = useCart();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  
  // 🔹 AUTH & PROFILE STATES
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [initials, setInitials] = useState("");

  // 🔹 FETCH AUTH STATUS AND PROFILE
  useEffect(() => {
    const getAuthData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        setUser(session.user);
        
        // Fetch initials from profiles table
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', session.user.id)
          .single();

        if (profile?.full_name) {
          const names = profile.full_name.trim().split(" ");
          const firstInitial = names[0]?.[0] || "";
          const lastInitial = names[names.length - 1]?.[0] || "";
          setInitials((firstInitial + lastInitial).toUpperCase());
        }
      } else {
        setUser(null);
        setInitials("");
      }
    };

    getAuthData();

    // Listen for auth changes (login/logout)
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session) {
        setUser(session.user);
        getAuthData();
      } else {
        setUser(null);
        setInitials("");
      }
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  return (
    <nav className="fixed top-0 w-full bg-white z-[100] border-b border-gray-100">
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

          <div className="hidden lg:flex items-center gap-5 xl:gap-8 text-[11px] font-bold uppercase tracking-[0.15em] text-black">
            <Link href="/shop" className="hover:opacity-40 transition-opacity">Shop</Link>
            <Link href="/#best-sellers" className="hover:opacity-40 transition-opacity whitespace-nowrap">Best Sellers</Link>
            <Link href="/category/dry-skin" className="hover:opacity-40 transition-opacity whitespace-nowrap">Dry Skin</Link>
            <Link href="/category/dull-skin" className="hover:opacity-40 transition-opacity whitespace-nowrap">Dull Skin</Link>
          </div>
        </div>

        {/* RIGHT: TRACK ORDER -> SEARCH -> ICONS */}
        <div className="flex items-center gap-2 md:gap-5">
          <Link href="/track-order" className="text-[9px] md:text-[11px] font-bold uppercase tracking-widest text-black hover:opacity-40 border-b border-black md:border-none pb-0.5 md:pb-0">
            Track Order
          </Link>

          {/* Search Tab */}
          <div className={`flex items-center bg-gray-50 rounded-full transition-all duration-300 ${isSearchOpen ? 'px-3 py-1.5 w-32 md:w-48' : 'w-8 h-8 justify-center'}`}>
             <button onClick={() => setIsSearchOpen(!isSearchOpen)} className="text-black shrink-0">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
             </button>
             {isSearchOpen && (
               <input type="text" placeholder="Search" className="bg-transparent border-none outline-none ml-2 text-[10px] w-full" autoFocus />
             )}
          </div>

          <div className="flex items-center gap-2 md:gap-4 border-l border-gray-100 pl-2 md:pl-4">
            
            {/* PROFILE HOVER DROPDOWN */}
            <div 
              className="relative"
              onMouseEnter={() => setIsProfileOpen(true)}
              onMouseLeave={() => setIsProfileOpen(false)}
            >
              <button 
                onClick={() => !user && router.push('/login')} 
                className="flex items-center justify-center p-1 transition-transform hover:scale-105"
              >
                {user && initials ? (
                  /* 🔹 SHOW INITIALS ICON WHEN LOGGED IN */
                  <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-black text-white flex items-center justify-center text-[9px] md:text-[10px] font-black tracking-tighter">
                    {initials}
                  </div>
                ) : (
                  /* 🔹 SHOW DEFAULT SVG WHEN LOGGED OUT */
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-black">
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                  </svg>
                )}
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 top-full w-48 bg-white border border-gray-100 shadow-xl z-[110] py-4 flex flex-col animate-in fade-in slide-in-from-top-2">
                  {!user ? (
                    <>
                      <p className="text-[9px] text-gray-400 uppercase font-black px-4 mb-2 tracking-widest">Welcome</p>
                      <Link href="/login" className="text-[11px] font-bold uppercase tracking-widest hover:bg-gray-50 px-4 py-3 transition-colors">Login / Sign Up</Link>
                    </>
                  ) : (
                    <>
                      <p className="text-[9px] text-gray-400 uppercase font-black px-4 mb-2 tracking-widest">My Account</p>
                      <Link href="/profile" className="text-[11px] font-bold uppercase tracking-widest hover:bg-gray-50 px-4 py-3">Profile Details</Link>
                      <Link href="/orders" className="text-[11px] font-bold uppercase tracking-widest hover:bg-gray-50 px-4 py-3">My Orders</Link>
                      <button 
                        onClick={handleLogout}
                        className="text-[11px] font-bold uppercase tracking-widest text-red-500 hover:bg-gray-50 px-4 py-3 text-left transition-colors mt-2 border-t border-gray-50"
                      >
                        Logout
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Cart Icon */}
            <Link href="/cart" className="text-black relative p-1 hover:opacity-70 transition-opacity">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
              <span className="absolute top-0 right-0 bg-black text-white text-[7px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-bold">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>
      </div>

      <div className="lg:hidden flex items-center justify-center gap-6 py-2 border-t border-gray-50 bg-white overflow-x-auto scrollbar-hide px-4">
          <Link href="/category/dry-skin" className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap text-gray-500">Dry Skin</Link>
          <Link href="/category/dull-skin" className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap text-gray-500">Dull Skin</Link>
          <Link href="/shop" className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap text-gray-500">Shop All</Link>
      </div>
    </nav>
  );
};

export default Navbar;