"use client";

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { products as fallbackProducts } from '@/data/products';
import { supabase } from '@/lib/supabase';
import AuthModal from './AuthModal';

type NavCategory = {
  id: string;
  name: string;
  image_url?: string;
  product_ids?: string[];
};

const Navbar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { cartCount } = useCart();

  const [categories, setCategories] = useState<NavCategory[]>([]);
  const [hasVisibleCategories, setHasVisibleCategories] = useState(false);
  const [isCategoriesHovered, setIsCategoriesHovered] = useState(false);
  const [isMobileCategoriesOpen, setIsMobileCategoriesOpen] = useState(false);
  const categoriesHoverTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleCategoriesClick = (e: React.MouseEvent) => {
    setIsCategoriesHovered(false);
    setIsMobileMenuOpen(false);

    if (pathname === '/') {
      const el = document.getElementById('categories');
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: 'smooth' });
        window.history.pushState(null, '', '/#categories');
        return;
      }
    }
    router.push('/#categories');
  };

  const navItems = [
    { name: 'Home', href: '/' },
    { name: 'Best Sellers', href: '/#best-sellers' },
    ...(hasVisibleCategories ? [{ name: 'Categories', href: '/#categories' }] : []),
    { name: 'Blogs', href: '/blogs' },
    { name: 'About Us', href: '/about' },
  ];

  // 🔹 SEARCH STATES
  // Removed isSearchOpen toggling since it's now static
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const searchRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const desktopProfileRef = useRef<HTMLDivElement>(null);
  const mobileProfileRef = useRef<HTMLDivElement>(null);

  // 🔹 AUTH & PROFILE STATES
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [profileName, setProfileName] = useState<string>("");
  const [authInitialStep, setAuthInitialStep] = useState<'EMAIL' | 'OTP' | 'REGISTER'>('EMAIL');
  const [authInitialEmail, setAuthInitialEmail] = useState("");
  const [authInitialName, setAuthInitialName] = useState("");
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  /** Blocks openAuth URL from reopening the modal after a single dismiss click */
  const dismissedAuthKeyRef = useRef<string | null>(null);

  const getAuthOpenKey = (params: URLSearchParams) =>
    params.get('authTs') ||
    `${params.get('next') || ''}|${params.get('authReason') || ''}|open`;

  const openAuthModal = (message: string | null = null) => {
    dismissedAuthKeyRef.current = null;
    setAuthMessage(message);
    setIsAuthOpen(true);
  };

  /** Close auth and strip openAuth query so dismiss sticks and checkout can reopen it */
  const handleAuthClose = (options?: { fromSuccess?: boolean }) => {
    setIsAuthOpen(false);
    setAuthInitialStep('EMAIL');
    setAuthInitialEmail("");
    setAuthInitialName("");
    setAuthMessage(null);

    // Successful login navigates away; do not clear redirect or rewrite URL here
    if (options?.fromSuccess) return;

    try {
      sessionStorage.removeItem('redirectAfterLogin');
    } catch {
      // ignore
    }

    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('openAuth') === 'true') {
      // Mark this open request dismissed so sticky query cannot reopen modal
      dismissedAuthKeyRef.current = getAuthOpenKey(url.searchParams);
    }

    const authParams = ['openAuth', 'next', 'authReason', 'authTs'];
    let changed = false;
    authParams.forEach((param) => {
      if (url.searchParams.has(param)) {
        url.searchParams.delete(param);
        changed = true;
      }
    });
    if (changed) {
      const nextUrl = url.pathname + (url.search ? url.search : '');
      // Sync clear first — router.replace alone is async and re-opens modal (needs 2 clicks)
      window.history.replaceState(window.history.state, '', nextUrl);
      router.replace(nextUrl, { scroll: false });
    }
  };

  // 🔹 MOBILE UI STATES
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  // 🔹 FETCH PRODUCTS FOR SEARCH
  useEffect(() => {
    const fetchSearchProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('name, slug, images, price, concern');

      if (!error && data) {
        setAllProducts(data);
      } else {
        setAllProducts(fallbackProducts); // fallback to local if DB fails
      }
    };
    fetchSearchProducts();

    const fetchVisibleCategories = async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('id, name, image_url, product_ids')
        .order('created_at', { ascending: true });

      if (!error && data && data.length > 0) {
        setCategories(data);
        setHasVisibleCategories(true);
      } else {
        setCategories([]);
        setHasVisibleCategories(false);
      }
    };
    fetchVisibleCategories();
  }, []);

  // 🔹 LIVE SEARCH LOGIC
  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      const filtered = allProducts.filter(p =>
        p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.concern?.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 5);
      setSearchResults(filtered);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery, allProducts]);

  // 🔹 CLOSE SEARCH RESULTS ON CLICK OUTSIDE
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchResults([]); // Just clear results, don't close the bar
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 🔹 CLOSE PROFILE DROPDOWN ON CLICK OUTSIDE
  useEffect(() => {
    const handleClickOutsideProfile = (event: MouseEvent) => {
      const isOutsideMobile = mobileProfileRef.current ? !mobileProfileRef.current.contains(event.target as Node) : true;
      const isOutsideDesktop = desktopProfileRef.current ? !desktopProfileRef.current.contains(event.target as Node) : true;
      
      if (isOutsideMobile && isOutsideDesktop) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutsideProfile);
    return () => document.removeEventListener("mousedown", handleClickOutsideProfile);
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

  // 🔹 SEARCH PARAMS HANDLER (Extracted for Suspense)
  const NavbarSearchParamsHandler = () => {
    const searchParams = useSearchParams();

    useEffect(() => {
      if (searchParams.get('openAuth') !== 'true') return;

      const openKey = getAuthOpenKey(searchParams);
      // Ignore the same openAuth request the user just dismissed (fixes double-click close)
      if (dismissedAuthKeyRef.current === openKey) return;

      dismissedAuthKeyRef.current = null;
      setIsAuthOpen(true);
      const next = searchParams.get('next');
      if (next) {
        sessionStorage.setItem('redirectAfterLogin', next);
      }
      if (searchParams.get('authReason') === 'checkout') {
        setAuthMessage('To proceed with checkout, please login or sign up first.');
      }
    }, [searchParams]);

    return null;
  };

  // 🔹 FETCH PROFILE NAME (for mobile sidebar footer)
  useEffect(() => {
    const fetchProfileName = async () => {
      if (!user?.id) {
        setProfileName("");
        return;
      }

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('full_name, email, mobile_number')
          .eq('id', user.id)
          .single();

        const fullName = (data as any)?.full_name?.trim?.() || "";
        const mobileNumber = (data as any)?.mobile_number?.trim?.() || "";
        const email = (data as any)?.email?.trim?.() || user?.email || "";

        const isProfileIncomplete = error || 
                                    !data || 
                                    fullName === "" || 
                                    fullName === "Google User" || 
                                    mobileNumber === "";

        if (isProfileIncomplete) {
          // User logged in but profile is incomplete -> Trigger Registration
          setAuthInitialStep('REGISTER');
          setAuthInitialEmail(user.email || email || "");

          // Try to get name from metadata or existing profile
          const metaName = fullName && fullName !== "Google User" 
            ? fullName 
            : (user.user_metadata?.full_name || user.user_metadata?.name || "");
          setAuthInitialName(metaName);

          setIsAuthOpen(true);
          setProfileName(email || "");
          return;
        }

        setProfileName(fullName || email || "");
      } catch {
        setProfileName(user?.email || "");
      }
    };

    fetchProfileName();
  }, [user?.id, user?.email]);

  // 🔹 MOBILE OVERLAYS: lock body scroll
  useEffect(() => {
    const shouldLock = isMobileMenuOpen || isMobileSearchOpen;
    if (!shouldLock) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMobileMenuOpen, isMobileSearchOpen]);

  // 🔹 MOBILE SEARCH: focus input when opened
  useEffect(() => {
    if (!isMobileSearchOpen) return;
    const t = window.setTimeout(() => mobileSearchInputRef.current?.focus(), 50);
    return () => window.clearTimeout(t);
  }, [isMobileSearchOpen]);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setIsProfileOpen(false);
      setIsMobileMenuOpen(false);
      router.push('/');
      router.refresh();
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  const accountLabel =
    profileName ||
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.email as string | undefined) ||
    "";

  return (
    <>
      <Suspense fallback={null}>
        <NavbarSearchParamsHandler />
      </Suspense>
      <nav className="fixed top-0 w-full bg-white z-[100] border-b border-gray-100 font-sans [.pack-modal-open_&]:hidden">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-20 md:h-24 flex items-center justify-between relative">

          {/* 1. LEFT: MOBILE HAMBURGER + LOGO */}
          <div className="flex items-center gap-2 md:gap-0 z-20 shrink-0">
            <button
              type="button"
              className="md:hidden p-2 -ml-2 text-black hover:opacity-60 transition-opacity"
              aria-label="Open menu"
              onClick={() => {
                setIsMobileSearchOpen(false);
                setSearchQuery("");
                setIsMobileMenuOpen(true);
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <Link href="/" className="relative flex items-center shrink-0 w-[120px] md:w-[170px] lg:w-[190px]">
              <img
                src="/BS_assets/BS_LOGO.PNG"
                alt="Brownsugar"
                className="w-full h-auto object-contain max-h-12 md:max-h-20"
              />
            </Link>
          </div>

          {/* 2. CENTER: NAVIGATION TABS */}
          <div className="hidden lg:flex flex-1 items-center justify-center gap-6 xl:gap-8 px-4 z-10">
            {navItems.map((item) => {
              if (item.name === 'Categories') {
                return (
                  <div
                    key={item.name}
                    className="relative py-2"
                    onMouseEnter={() => {
                      if (categoriesHoverTimerRef.current) {
                        clearTimeout(categoriesHoverTimerRef.current);
                      }
                      setIsCategoriesHovered(true);
                    }}
                    onMouseLeave={() => {
                      categoriesHoverTimerRef.current = setTimeout(() => {
                        setIsCategoriesHovered(false);
                      }, 200);
                    }}
                  >
                    <button
                      type="button"
                      onClick={handleCategoriesClick}
                      className="flex items-center gap-1.5 text-[15px] xl:text-[16px] font-medium tracking-[0.08em] xl:tracking-[0.12em] text-black hover:text-gray-500 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>{item.name}</span>
                      <svg
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isCategoriesHovered ? 'rotate-180 text-black' : 'text-gray-400'
                        }`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </button>

                    {/* HOVER DROPDOWN FOR CATEGORIES */}
                    <div
                      className={`absolute left-1/2 -translate-x-1/2 top-full pt-2 w-64 transition-all duration-200 z-50 ${
                        isCategoriesHovered
                          ? 'opacity-100 translate-y-0 pointer-events-auto visible'
                          : 'opacity-0 -translate-y-2 pointer-events-none invisible'
                      }`}
                    >
                      <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-gray-100 py-2.5 overflow-hidden ring-1 ring-black/5">
                        <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                            Collections
                          </span>
                          <span className="text-[10px] font-semibold text-gray-400">
                            {categories.length} Types
                          </span>
                        </div>

                        <div className="py-1 max-h-72 overflow-y-auto">
                          {categories.map((cat) => (
                            <Link
                              key={cat.id}
                              href={`/shop?category_id=${cat.id}&category_name=${encodeURIComponent(cat.name)}`}
                              onClick={() => setIsCategoriesHovered(false)}
                              className="flex items-center justify-between px-4 py-2.5 text-[13px] font-medium text-gray-800 hover:text-black hover:bg-gray-50 transition-colors group/item"
                            >
                              <span className="group-hover/item:translate-x-1 transition-transform duration-150">
                                {cat.name}
                              </span>
                              <span className="text-gray-300 group-hover/item:text-black text-xs transition-colors">
                                →
                              </span>
                            </Link>
                          ))}
                        </div>

                        <div className="border-t border-gray-100 mt-1 pt-1 bg-gray-50/50">
                          <button
                            type="button"
                            onClick={handleCategoriesClick}
                            className="w-full text-left px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-black hover:bg-gray-100 transition-colors flex items-center justify-between cursor-pointer"
                          >
                            <span>View All in Page</span>
                            <span className="text-xs">↓</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className="text-[15px] xl:text-[16px] font-medium tracking-[0.08em] xl:tracking-[0.12em] text-black hover:text-gray-500 transition-colors whitespace-nowrap"
                >
                  {item.name}
                </Link>
              );
            })}
          </div>

          {/* 3. RIGHT: TOOLS */}
          <div className="flex items-center gap-4 md:gap-6 z-20 bg-white pl-2 shrink-0">

            {/* MOBILE TOOLBAR (Android size) */}
            <div className="md:hidden flex items-center gap-4">
              {/* Search icon (opens full search mode) */}
              <button
                type="button"
                className="text-black p-1 hover:opacity-60 transition-opacity"
                aria-label="Search"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsProfileOpen(false);
                  setIsMobileSearchOpen(true);
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              </button>

              {/* Profile icon */}
              <div className="relative" ref={mobileProfileRef}>
                {user ? (
                  <button
                    type="button"
                    aria-label="Account"
                    onClick={() => setIsProfileOpen((v) => !v)}
                    className="flex items-center justify-center p-0.5 rounded-full border-2 border-transparent hover:border-black transition-all cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                      </svg>
                    </div>
                  </button>
                ) : (
                  <button
                    onClick={() => openAuthModal()}
                    className="text-black p-1 hover:opacity-60 transition-opacity"
                    aria-label="Login Account"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                  </button>
                )}

                {/* Dropdown Menu (tap) */}
                {user && isProfileOpen && (
                  <div className="absolute right-0 top-full pt-2 w-48 z-[110]">
                    <div className="bg-white border border-gray-100 shadow-xl py-4 flex flex-col animate-in fade-in slide-in-from-top-1">
                      <p className="text-[9px] text-gray-400 uppercase font-black px-4 mb-2 tracking-widest border-b pb-2">My Account</p>
                      <Link onClick={() => setIsProfileOpen(false)} href="/profile" className="text-[11px] font-bold uppercase tracking-widest hover:bg-gray-50 px-4 py-3 transition-colors">Profile Details</Link>
                      <Link onClick={() => setIsProfileOpen(false)} href="/orders" className="text-[11px] font-bold uppercase tracking-widest hover:bg-gray-50 px-4 py-3 transition-colors">My Orders</Link>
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

              {/* Cart icon */}
              <Link href="/cart" className="text-black relative p-1 hover:opacity-60 transition-opacity" aria-label="Cart">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
                  <path d="M3 6h18"></path>
                  <path d="M16 10a4 4 0 0 1-8 0"></path>
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-black text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold border border-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            </div>

            {/* SEARCH TAB (Desktop/Tablet) */}
            <div ref={searchRef} className="relative hidden md:block">
              <div className="flex items-center bg-gray-50 rounded-full px-3 py-2 w-[180px] md:w-[240px] border border-transparent focus-within:border-gray-200 transition-all">
                <div className="text-black-400 shrink-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                </div>
                <input
                  type="text"
                  placeholder="Search..."
                  className="bg-transparent border-none outline-none ml-2 text-[12px] w-full font-medium tracking-wide placeholder:text-gray-400 text-black"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* SEARCH RESULTS OVERLAY */}
              {searchQuery.length > 0 && (
                <div className="absolute right-0 mt-2 w-[300px] md:w-[340px] bg-white border border-gray-100 shadow-2xl z-[120] py-2 animate-in fade-in slide-in-from-top-2 rounded-sm">
                  {searchResults.length > 0 ? (
                    searchResults.map((product) => (
                      <Link
                        key={product.slug}
                        href={`/product/${product.slug}`}
                        onClick={() => setSearchQuery("")}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors group"
                      >
                        <div className="w-10 h-10 bg-gray-50 relative shrink-0">
                          {product.images?.[0] ? (
                            <Image src={product.images[0].replace(/\\/g, '/')} alt={product.name} fill className="object-contain p-1" />
                          ) : (
                            <div className="w-full h-full text-[8px] flex items-center justify-center font-bold text-gray-300">IMG</div>
                          )}
                        </div>
                        <div className="flex flex-col">
                          <p className="text-[13px] font-semibold leading-tight group-hover:underline text-black">{product.name}</p>
                          <p className="text-[10px] text-gray-500 font-medium uppercase mt-1">₹{product.price}</p>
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

            <div className="hidden md:flex items-center gap-3 md:gap-5 border-l border-gray-100 pl-3 md:pl-6 h-8">

              {/* 🔹 AUTH SECTION */}
              <div
                className="relative"
                ref={desktopProfileRef}
              >
                {user ? (
                  /* 🔹 LOGGED IN: Filled Icon */
                  <button
                    type="button"
                    onClick={() => setIsProfileOpen((v) => !v)}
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
                  /* 🔹 LOGGED OUT: Outline Icon */
                  <button
                    onClick={() => openAuthModal()}
                    className="text-black p-1 hover:opacity-60 transition-opacity"
                    aria-label="Login Account"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                  </button>
                )}

                {/* Dropdown Menu */}
                {user && isProfileOpen && (
                  <div className="absolute right-0 top-full pt-2 w-48 z-[110]">
                    <div className="bg-white border border-gray-100 shadow-xl py-4 flex flex-col animate-in fade-in slide-in-from-top-1">
                      <p className="text-[9px] text-gray-400 uppercase font-black px-4 mb-2 tracking-widest border-b pb-2">My Account</p>
                      <Link onClick={() => setIsProfileOpen(false)} href="/profile" className="text-[11px] font-bold uppercase tracking-widest hover:bg-gray-50 px-4 py-3 transition-colors">Profile Details</Link>
                      <Link onClick={() => setIsProfileOpen(false)} href="/orders" className="text-[11px] font-bold uppercase tracking-widest hover:bg-gray-50 px-4 py-3 transition-colors">My Orders</Link>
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
              <Link href="/cart" className="text-black relative p-1 hover:opacity-60 transition-opacity">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
                  <path d="M3 6h18"></path>
                  <path d="M16 10a4 4 0 0 1-8 0"></path>
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-black text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold border border-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>

      </nav>

      {/* MOBILE SEARCH MODE (hides everything) */}
      {isMobileSearchOpen && (
        <div className="fixed inset-0 z-[200] bg-white md:hidden">
          <div className="h-20 px-4 flex items-center gap-3 border-b border-gray-100">
            <button
              type="button"
              className="p-2 -ml-2 text-black hover:opacity-60 transition-opacity"
              aria-label="Close search"
              onClick={() => {
                setIsMobileSearchOpen(false);
                setSearchResults([]);
                setSearchQuery("");
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            <div ref={searchRef} className="relative flex-1">
              <div className="flex items-center bg-gray-50 rounded-full px-3 py-3 w-full border border-transparent focus-within:border-gray-200 transition-all">
                <div className="text-black-400 shrink-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                </div>
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  placeholder="Search..."
                  className="bg-transparent border-none outline-none ml-2 text-[13px] w-full font-medium tracking-wide placeholder:text-gray-400 text-black"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* SEARCH RESULTS OVERLAY (mobile) */}
              {searchQuery.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white border border-gray-100 shadow-2xl z-[220] py-2 animate-in fade-in slide-in-from-top-2 rounded-sm max-h-[70vh] overflow-auto">
                  {searchResults.length > 0 ? (
                    searchResults.map((product) => (
                      <Link
                        key={product.slug}
                        href={`/product/${product.slug}`}
                        onClick={() => {
                          setSearchQuery("");
                          setIsMobileSearchOpen(false);
                        }}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors group"
                      >
                        <div className="w-10 h-10 bg-gray-50 relative shrink-0">
                          {product.images?.[0] ? (
                            <Image src={product.images[0].replace(/\\/g, '/')} alt={product.name} fill className="object-contain p-1" />
                          ) : (
                            <div className="w-full h-full text-[8px] flex items-center justify-center font-bold text-gray-300">IMG</div>
                          )}
                        </div>
                        <div className="flex flex-col">
                          <p className="text-[13px] font-semibold leading-tight group-hover:underline text-black">{product.name}</p>
                          <p className="text-[10px] text-gray-500 font-medium uppercase mt-1">₹{product.price}</p>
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
          </div>
        </div>
      )}

      {/* MOBILE SIDEBAR (Hamburger) */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[190] md:hidden">
          <button
            type="button"
            aria-label="Close menu overlay"
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <aside className="absolute left-0 top-0 h-full w-[82vw] max-w-[340px] bg-white shadow-2xl border-r border-gray-100 flex flex-col">
            <div className="h-20 px-4 flex items-center justify-between border-b border-gray-100">
              <p className="text-[10px] font-black uppercase tracking-[0.35em] text-gray-400">Menu</p>
              <button
                type="button"
                className="p-2 -mr-2 text-black hover:opacity-60 transition-opacity"
                aria-label="Close menu"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <nav className="flex-1 px-2 py-4">
              {navItems.map((item) => {
                if (item.name === 'Categories') {
                  return (
                    <div key={item.name} className="border-b border-gray-100/60">
                      <div className="flex items-center justify-between px-4 py-4 text-[12px] font-bold uppercase tracking-widest text-gray-800 hover:bg-gray-50 transition-colors">
                        <button
                          type="button"
                          onClick={handleCategoriesClick}
                          className="flex-1 text-left flex items-center justify-between pr-2 cursor-pointer"
                        >
                          <span>{item.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsMobileCategoriesOpen((prev) => !prev)}
                          className="p-1 -mr-1 text-gray-400 hover:text-black transition-colors cursor-pointer"
                          aria-label="Toggle categories submenu"
                        >
                          <svg
                            className={`w-4 h-4 transition-transform duration-200 ${
                              isMobileCategoriesOpen ? 'rotate-180 text-black' : ''
                            }`}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="6 9 12 15 18 9"></polyline>
                          </svg>
                        </button>
                      </div>

                      {isMobileCategoriesOpen && (
                        <div className="bg-gray-50/80 px-4 py-2 space-y-1 rounded-xl mb-2 mx-2">
                          {categories.map((cat) => (
                            <Link
                              key={cat.id}
                              href={`/shop?category_id=${cat.id}&category_name=${encodeURIComponent(cat.name)}`}
                              onClick={() => {
                                setIsMobileMenuOpen(false);
                                setIsMobileCategoriesOpen(false);
                              }}
                              className="flex items-center justify-between py-2.5 px-3 text-[12px] font-medium text-gray-700 hover:text-black rounded-lg hover:bg-gray-100 transition-colors"
                            >
                              <span>{cat.name}</span>
                              <span className="text-gray-300 text-xs">→</span>
                            </Link>
                          ))}
                          <button
                            type="button"
                            onClick={handleCategoriesClick}
                            className="w-full text-left py-2.5 px-3 text-[11px] font-bold uppercase tracking-wider text-black border-t border-gray-200 mt-1 flex items-center justify-between cursor-pointer"
                          >
                            <span>View All in Page</span>
                            <span className="text-xs">↓</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between px-4 py-4 text-[12px] font-bold uppercase tracking-widest text-gray-800 hover:bg-gray-50 transition-colors"
                  >
                    <span>{item.name}</span>
                    <span className="text-gray-300">→</span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-gray-100 p-4">
              {user ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">Logged in as</p>
                    <p className="text-[12px] font-bold text-black truncate">{accountLabel}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-[10px] font-black uppercase tracking-widest text-red-500 hover:opacity-70 transition-opacity"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    openAuthModal();
                  }}
                  className="w-full bg-black text-white py-4 text-[10px] font-black uppercase tracking-[0.25em] hover:bg-gray-800 transition-colors"
                >
                  Login / Sign up
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* 🔹 AUTH MODAL COMPONENT */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={handleAuthClose}
        initialStep={authInitialStep}
        initialEmail={authInitialEmail}
        initialName={authInitialName}
        message={authMessage}
      />
    </>
  );
};

export default Navbar;