"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'details' | 'orders'>('details');
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({
    full_name: "",
    mobile_number: "",
    email: ""
  });

  // 🔹 BACKEND: Fetch user profile data on mount
  useEffect(() => {
    async function getProfile() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select(`full_name, mobile_number, email`)
        .eq('id', user.id)
        .single();

      if (data) {
        setProfile({
          full_name: data.full_name || "",
          mobile_number: data.mobile_number || "",
          email: user.email || ""
        });
      }
      setLoading(false);
    }
    getProfile();
  }, [router]);

  // 🔹 BACKEND: Update profile data
  async function updateProfile(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from('profiles').upsert({
      id: user?.id,
      full_name: profile.full_name,
      mobile_number: profile.mobile_number,
      updated_at: new Date().toISOString(),
    });

    if (error) alert(error.message);
    else alert("Profile updated!");
    setLoading(false);
  }

  if (loading) return <div className="pt-40 text-center font-black uppercase tracking-widest text-[10px]">Loading Profile...</div>;

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-10 py-24 bg-white min-h-screen">
      <div className="flex flex-col md:flex-row gap-12">
        <aside className="w-full md:w-64 space-y-2">
          <h1 className="text-2xl font-black uppercase tracking-tighter mb-8">My Account</h1>
          <nav className="flex flex-col gap-1">
            <button onClick={() => setActiveTab('details')} className={`text-left px-4 py-3 text-[11px] font-bold uppercase tracking-widest ${activeTab === 'details' ? 'bg-black text-white' : 'text-gray-500 hover:bg-gray-50'}`}>Details</button>
            <button onClick={() => setActiveTab('orders')} className={`text-left px-4 py-3 text-[11px] font-bold uppercase tracking-widest ${activeTab === 'orders' ? 'bg-black text-white' : 'text-gray-500 hover:bg-gray-50'}`}>Orders</button>
            <button onClick={async () => { await supabase.auth.signOut(); router.push('/'); }} className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-red-500 mt-4">Logout</button>
          </nav>
        </aside>

        <section className="flex-grow bg-[#FBFBFB] p-6 md:p-10 border border-gray-100">
          {activeTab === 'details' && (
            <form onSubmit={updateProfile} className="max-w-md space-y-6">
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase tracking-widest text-gray-400">Full Name</label>
                <input type="text" value={profile.full_name} onChange={(e) => setProfile({...profile, full_name: e.target.value})} className="w-full bg-transparent border-b border-gray-200 py-2 outline-none font-bold text-sm" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase tracking-widest text-gray-400">Mobile Number</label>
                <input type="text" value={profile.mobile_number} onChange={(e) => setProfile({...profile, mobile_number: e.target.value})} className="w-full bg-transparent border-b border-gray-200 py-2 outline-none font-bold text-sm" />
              </div>
              <button disabled={loading} className="bg-black text-white px-8 py-3 text-[10px] font-bold uppercase tracking-widest mt-4">
                {loading ? "Saving..." : "Update Profile"}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}