"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function ProfilePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'details' | 'orders'>('details');
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ full_name: "", mobile_number: "", email: "" });

  useEffect(() => {
    async function getProfile() {
      const { data: { session } } = await supabase.auth.getSession();

      // ✅ FIXED: Use router.push instead of window.location
      if (!session) {
        router.push('/login?redirect=/profile');
        return;
      }

      const { data, error } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();

      setProfile({
        full_name: data?.full_name || "",
        mobile_number: data?.mobile_number || session.user.phone?.replace('+91', '') || "",
        email: data?.email || session.user.email || "Mobile User"
      });
      setLoading(false);
    }
    getProfile();
  }, [router]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center font-black uppercase tracking-[0.4em] text-[10px] animate-pulse">Loading Profile...</div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-10 py-24 bg-white min-h-screen">
      <div className="flex flex-col md:flex-row gap-12">
        <aside className="w-full md:w-64">
          <h1 className="text-2xl font-black uppercase tracking-tighter mb-8">Account</h1>
          <nav className="flex flex-col gap-1">
            <button onClick={() => setActiveTab('details')} className={`text-left px-4 py-3 text-[11px] font-bold uppercase tracking-widest ${activeTab === 'details' ? 'bg-black text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>Details</button>
            <button onClick={() => setActiveTab('orders')} className={`text-left px-4 py-3 text-[11px] font-bold uppercase tracking-widest ${activeTab === 'orders' ? 'bg-black text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>Orders</button>
            <button onClick={async () => { 
              await supabase.auth.signOut(); 
              router.push('/'); // ✅ Use router
            }} className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-red-500 mt-4">Logout</button>
          </nav>
        </aside>

        <section className="flex-grow bg-[#FBFBFB] p-10 border border-zinc-100">
          {activeTab === 'details' && (
            <div className="max-w-md space-y-8">
              <div>
                <label className="text-[9px] font-black uppercase text-zinc-400">Full Name</label>
                <p className="border-b-2 py-2 font-bold text-sm">{profile.full_name}</p>
              </div>
              <div>
                <label className="text-[9px] font-black uppercase text-zinc-400">Verified Mobile</label>
                <p className="border-b-2 py-2 font-bold text-sm text-zinc-500">{profile.mobile_number}</p>
              </div>
              <div>
                <label className="text-[9px] font-black uppercase text-zinc-400">Verified Email</label>
                <p className="border-b-2 py-2 font-bold text-sm text-zinc-500">{profile.email}</p>
              </div>
            </div>
          )}
          {activeTab === 'orders' && (
            <div className="text-center text-zinc-400 text-sm">
              Orders will appear here
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
