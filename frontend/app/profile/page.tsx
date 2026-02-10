"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { MapPin, Package, User, Plus, Trash2, Edit2, CheckCircle2 } from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'details' | 'addresses' | 'orders'>('details');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Core Profile State
  const [profile, setProfile] = useState({ id: "", full_name: "", mobile_number: "", email: "" });
  
  // Address States
  const [addresses, setAddresses] = useState<any[]>([]);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    line1: "", line2: "", city: "", state: "", pincode: "", country: "India", landmark: "", instructions: "", delivery_time: "Morning (8 AM - 12 PM)"
  });

  useEffect(() => {
    fetchUserData();
  }, []);

  async function fetchUserData() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/login?redirect=/profile');
      return;
    }

    // Fetch Profile
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    // Fetch Addresses
    const { data: addr } = await supabase.from('addresses').select('*').eq('user_id', session.user.id).order('is_default', { ascending: false });

    setProfile({
      id: session.user.id,
      full_name: prof?.full_name || "",
      mobile_number: prof?.mobile_number || session.user.phone || "",
      email: prof?.email || session.user.email || ""
    });
    if (addr) setAddresses(addr);
    setLoading(false);
  }

  const handleUpdateProfile = async () => {
    setSaving(true);
    try {
      // Combine both into one object to update the database in one go
      const { error } = await supabase.from('profiles').upsert({ 
        id: profile.id, 
        full_name: profile.full_name,
        mobile_number: profile.mobile_number // Fixed the typo here
      });
  
      if (error) throw error;
      alert("Profile identity updated successfully.");
    } catch (err: any) {
      console.error("Update Error:", err.message);
      alert("Failed to update profile: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from('addresses').insert([{
      user_id: profile.id,
      ...newAddress,
      is_default: addresses.length === 0 // First address is default
    }]);

    if (!error) {
      setIsAddingAddress(false);
      fetchUserData();
    }
    setSaving(false);
  };

  const deleteAddress = async (id: string) => {
    if (!confirm("Delete this address?")) return;
    await supabase.from('addresses').delete().eq('id', id);
    fetchUserData();
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center font-black uppercase tracking-[0.4em] text-[10px] animate-pulse">
      Syncing Clinical Data...
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-10 py-24 bg-white min-h-screen font-sans">
      <div className="flex flex-col lg:flex-row gap-16">
        
        {/* SIDEBAR NAVIGATION */}
        <aside className="w-full lg:w-72">
          <div className="mb-10">
            <h1 className="text-3xl font-light tracking-tighter italic lowercase text-zinc-900">My Workspace</h1>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mt-2">Manage your clinical identity</p>
          </div>
          
          <nav className="flex flex-col space-y-1">
            <NavItem icon={<User size={16}/>} label="Personal Details" active={activeTab === 'details'} onClick={() => setActiveTab('details')} />
            <NavItem icon={<MapPin size={16}/>} label="Address Book" active={activeTab === 'addresses'} onClick={() => setActiveTab('addresses')} />
            <NavItem icon={<Package size={16}/>} label="Order History" active={activeTab === 'orders'} onClick={() => setActiveTab('orders')} />
            <button 
              onClick={async () => { await supabase.auth.signOut(); router.push('/'); }}
              className="flex items-center gap-4 px-4 py-4 text-[11px] font-bold uppercase tracking-widest text-red-500 hover:bg-red-50 transition-all mt-8 border-t border-zinc-100"
            >
              Sign Out
            </button>
          </nav>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="flex-grow">
          
          {/* TAB 1: PERSONAL DETAILS */}
          {activeTab === 'details' && (
            <div className="max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-sm font-black uppercase tracking-[0.2em] mb-10 border-b pb-4">Identity Verification</h2>
              <div className="grid gap-8">
                <div className="group border-b border-zinc-100 focus-within:border-black transition-all">
                  <label className="text-[9px] font-black uppercase text-zinc-400">Full Name</label>
                  <input 
                    type="text" 
                    value={profile.full_name} 
                    className="w-full py-3 bg-transparent outline-none font-medium text-zinc-800"
                    onChange={(e) => setProfile({...profile, full_name: e.target.value})}
                  />
                </div>
                <div className="border-b border-zinc-50 opacity-60">
                  <label className="text-[9px] font-black uppercase text-zinc-300">Verified Email (Static)</label>
                  <p className="py-3 text-sm text-zinc-400 font-medium italic">{profile.email}</p>
                </div>
                <div className="group border-b border-zinc-100 focus-within:border-black transition-all">
                  <label className="text-[9px] font-black uppercase text-zinc-400">Verified Mobile</label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-zinc-400">+91</span>
                    <input 
                      type="tel" 
                      value={profile.mobile_number} 
                      placeholder="10-digit number"
                      className="w-full py-3 bg-transparent outline-none font-medium text-zinc-800"
                      onChange={(e) => setProfile({...profile, mobile_number: e.target.value})}
                    />
                  </div>
                </div>
                <button 
                  onClick={handleUpdateProfile}
                  disabled={saving}
                  className="bg-black text-white px-10 py-5 text-[10px] font-black uppercase tracking-[0.3em] hover:bg-zinc-800 transition-all w-fit"
                >
                  {saving ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: ADDRESS BOOK */}
          {activeTab === 'addresses' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex justify-between items-center mb-10 border-b pb-4">
                <h2 className="text-sm font-black uppercase tracking-[0.2em]">Shipping Destinations</h2>
                <button 
                  onClick={() => setIsAddingAddress(!isAddingAddress)}
                  className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-black transition-all"
                >
                  <Plus size={14}/> Add New Address
                </button>
              </div>

              {isAddingAddress && (
                <form onSubmit={handleAddAddress} className="mb-12 p-8 bg-zinc-50 border border-zinc-100 grid md:grid-cols-2 gap-6 animate-in zoom-in-95 duration-300">
                  <div className="md:col-span-2"><input required placeholder="House/Flat/Street (Line 1)" className="addr-input" onChange={e => setNewAddress({...newAddress, line1: e.target.value})}/></div>
                  <div className="md:col-span-2"><input placeholder="Apartment/Suite (Line 2) - Optional" className="addr-input" onChange={e => setNewAddress({...newAddress, line2: e.target.value})}/></div>
                  <input required placeholder="City" className="addr-input" onChange={e => setNewAddress({...newAddress, city: e.target.value})}/>
                  <input required placeholder="State" className="addr-input" onChange={e => setNewAddress({...newAddress, state: e.target.value})}/>
                  <input required placeholder="Pincode" className="addr-input" onChange={e => setNewAddress({...newAddress, pincode: e.target.value})}/>
                  <input required placeholder="Landmark" className="addr-input" onChange={e => setNewAddress({...newAddress, landmark: e.target.value})}/>
                  
                  <div className="md:col-span-2 space-y-4 pt-4">
                    <label className="text-[9px] font-black uppercase text-zinc-400 tracking-widest">Delivery Preferences</label>
                    <select className="addr-input" onChange={e => setNewAddress({...newAddress, delivery_time: e.target.value})}>
                      <option>Morning (8 AM - 12 PM)</option>
                      <option>Afternoon (12 PM - 5 PM)</option>
                      <option>Evening (5 PM - 9 PM)</option>
                    </select>
                    <textarea placeholder="Special Instructions (e.g., Leave at the gate)" className="addr-input h-20" onChange={e => setNewAddress({...newAddress, instructions: e.target.value})}/>
                  </div>
                  
                  <div className="flex gap-4">
                    <button type="submit" className="bg-black text-white px-8 py-4 text-[10px] font-black uppercase tracking-widest">Save Address</button>
                    <button type="button" onClick={() => setIsAddingAddress(false)} className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Cancel</button>
                  </div>
                </form>
              )}

              <div className="grid md:grid-cols-2 gap-6">
                {addresses.map((addr) => (
                  <div key={addr.id} className={`p-6 border ${addr.is_default ? 'border-black' : 'border-zinc-100'} relative group`}>
                    {addr.is_default && (
                      <span className="absolute top-4 right-4 text-[8px] font-black uppercase bg-black text-white px-2 py-1">Default</span>
                    )}
                    <div className="space-y-1 text-sm font-medium text-zinc-800 pr-10">
                      <p>{addr.line1}</p>
                      {addr.line2 && <p>{addr.line2}</p>}
                      <p>{addr.city}, {addr.state} - {addr.pincode}</p>
                      <p className="text-[10px] text-zinc-400 uppercase tracking-widest pt-4 italic">"{addr.instructions || 'No instructions'}"</p>
                    </div>
                    <div className="mt-6 flex gap-4 border-t border-zinc-50 pt-4">
                      <button className="text-[9px] font-black uppercase tracking-widest text-zinc-400 hover:text-black flex items-center gap-1"><Edit2 size={12}/> Edit</button>
                      <button onClick={() => deleteAddress(addr.id)} className="text-[9px] font-black uppercase tracking-widest text-red-300 hover:text-red-500 flex items-center gap-1"><Trash2 size={12}/> Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: ORDERS */}
          {activeTab === 'orders' && (
            <div className="text-center py-20 animate-in fade-in duration-700">
               <Package size={48} className="mx-auto text-zinc-100 mb-4" />
               <p className="text-[11px] font-black uppercase tracking-[0.3em] text-zinc-300">Archive Empty</p>
               <p className="text-xs text-zinc-400 mt-2">Your clinical orders will be cataloged here.</p>
            </div>
          )}
        </main>
      </div>
      
      <style jsx>{`
        .addr-input {
          width: 100%;
          border-bottom: 2px solid #f4f4f5;
          padding: 0.75rem 0;
          outline: none;
          background: transparent;
          font-size: 0.875rem;
          font-weight: 500;
          transition: all 0.3s ease;
        }
        .addr-input:focus {
          border-color: #000;
        }
      `}</style>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-4 px-4 py-4 text-[11px] font-bold uppercase tracking-widest transition-all ${active ? 'bg-black text-white shadow-xl translate-x-2' : 'text-zinc-500 hover:bg-zinc-50'}`}
    >
      {icon} {label}
    </button>
  );
}