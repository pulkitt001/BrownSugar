"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Package, User, CheckCircle2, ChevronRight, LogOut, Loader2 } from 'lucide-react';

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<'details' | 'orders'>('details');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Profile Details State
  const [profile, setProfile] = useState({ id: "", full_name: "", mobile_number: "", email: "" });

  useEffect(() => {
    fetchUserData();
  }, [searchParams]);

  async function fetchUserData() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/?openAuth=true&next=/profile');
      return;
    }

    // Fetch Profile
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();

    setProfile({
      id: session.user.id,
      full_name: prof?.full_name || "",
      mobile_number: prof?.mobile_number || session.user.phone || "",
      email: prof?.email || session.user.email || ""
    });

    setLoading(false);
  }



  const handleUpdateProfile = async () => {
    setSaving(true);
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: profile.id,
        full_name: profile.full_name,
        mobile_number: profile.mobile_number
      });

      if (error) throw error;
      alert("Profile updated successfully.");
    } catch (err: any) {
      console.error("Update Error:", err.message);
      alert("Failed to update profile: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-500 gap-4">
        <Loader2 className="animate-spin w-8 h-8 text-black" />
        <p className="text-sm font-medium uppercase tracking-widest text-gray-400">Loading Profile...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f9f9f9] py-8 lg:py-12 px-2 sm:px-6 lg:px-8 font-sans transition-all duration-300">
      <div className="max-w-[1200px] mx-auto flex flex-row gap-4 lg:gap-8 mt-4 lg:mt-10">

        {/* SIDEBAR NAVIGATION */}
        <aside className="w-[70px] md:w-80 flex-shrink-0">
          {/* We hide the large avatar card on mobile, or could show a condensed version */}
          {/* <div className="hidden md:flex bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6 flex-col items-center text-center">
            <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-4 text-gray-300 border border-gray-100 shadow-inner">
              <User size={40} strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">{profile.full_name || "Guest User"}</h2>
            <p className="text-sm text-gray-500 mt-1">{profile.email}</p>
          </div> */}

          {/* Navigation for both Mobile & Desktop */}
          <nav className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
            <NavItem
              icon={<User size={18} />}
              label="Profile Details"
              active={activeTab === 'details'}
              onClick={() => setActiveTab('details')}
            />

            <button
              onClick={handleSignOut}
              className="w-full flex items-center justify-between px-6 py-4 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100"
            >
              <div className="flex items-center gap-3 whitespace-nowrap justify-center md:justify-start w-full">
                <LogOut size={18} className="md:mr-2" />
                <span className="hidden md:inline">Sign Out</span>
              </div>
            </button>
          </nav>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 w-full max-w-full overflow-hidden">
          {/* TAB 1: PERSONAL DETAILS */}
          {activeTab === 'details' && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-8 lg:p-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8 border-b border-gray-100 pb-6">
                <h1 className="text-2xl font-bold text-gray-900">Personal Information</h1>
                <p className="text-gray-500 text-sm mt-2">Manage your personal details and contact information.</p>
              </div>

              <div className="max-w-xl space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                  <input
                    type="text"
                    value={profile.full_name}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className="w-full px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 cursor-not-allowed"
                  />
                  <p className="text-xs text-gray-400 mt-2">Your email address is verified and securely linked.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mobile Number</label>
                  <div className="flex">
                    <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-gray-200 bg-gray-50 text-gray-500 sm:text-sm font-medium">
                      +91
                    </span>
                    <input
                      type="tel"
                      value={profile.mobile_number}
                      placeholder="10-digit mobile number"
                      className="flex-1 min-w-0 block w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-none rounded-r-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                      onChange={(e) => setProfile({ ...profile, mobile_number: e.target.value })}
                    />
                  </div>
                </div>

                <div className="pt-6">
                  <button
                    onClick={handleUpdateProfile}
                    disabled={saving}
                    className="w-full sm:w-auto px-10 py-3.5 bg-black text-white text-sm font-medium rounded-xl hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black transition-all flex items-center justify-center gap-2"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="animate-spin w-4 h-4" /> Saving Changes...
                      </>
                    ) : (
                      "Save Changes"
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}


        </main>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-500 gap-4">
        <Loader2 className="animate-spin w-8 h-8 text-black" />
        <p className="text-sm font-medium uppercase tracking-widest text-gray-400">Loading...</p>
      </div>
    }>
      <ProfileContent />
    </Suspense>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex-shrink-0 flex items-center justify-center md:justify-between px-4 md:px-6 py-4 text-sm font-medium transition-colors border-b border-gray-100 last:border-b-0
        ${active
          ? 'bg-gray-50 text-black border-l-4 border-l-black'
          : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900 border-l-4 border-l-transparent'
        }`}
    >
      <div className="flex items-center gap-3 whitespace-nowrap justify-center md:justify-start w-full">
        <span className={active ? 'text-black' : 'text-gray-400'}>{icon}</span>
        <span className="hidden md:inline">{label}</span>
      </div>
      <ChevronRight size={16} className={`hidden md:block ${active ? 'text-black' : 'text-gray-300'}`} />
    </button>
  );
}
