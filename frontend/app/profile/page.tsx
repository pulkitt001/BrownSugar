"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { MapPin, Package, User, Plus, Trash2, Edit2, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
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

  // Order State
  const [orders, setOrders] = useState<any[]>([]);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  useEffect(() => {
    fetchUserData();
    if (searchParams.get('view') === 'orders') {
      setActiveTab('orders');
    }
  }, [searchParams]);

  async function fetchUserData() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/?openAuth=true&next=/profile');
      return;
    }

    // Fetch Profile
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    // Fetch Addresses
    const { data: addr } = await supabase.from('addresses').select('*').eq('user_id', session.user.id).order('is_default', { ascending: false });
    // Fetch Orders - NOW INCLUDING ITEMS
    const { data: ords } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', session.user.id)
      .eq('status', 'completed') // Show only completed history
      .order('created_at', { ascending: false });

    setProfile({
      id: session.user.id,
      full_name: prof?.full_name || "",
      mobile_number: prof?.mobile_number || session.user.phone || "",
      email: prof?.email || session.user.email || ""
    });
    if (addr) setAddresses(addr);
    if (ords) setOrders(ords);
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
            <h1 className="text-3xl font-light tracking-tighter italic lowercase text-black">My Workspace</h1>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-2">Manage your clinical identity</p>
          </div>

          <nav className="flex flex-col space-y-1">
            <NavItem icon={<User size={16} />} label="Personal Details" active={activeTab === 'details'} onClick={() => setActiveTab('details')} />
            <NavItem icon={<MapPin size={16} />} label="Address Book" active={activeTab === 'addresses'} onClick={() => setActiveTab('addresses')} />
            <NavItem icon={<Package size={16} />} label="Order History" active={activeTab === 'orders'} onClick={() => setActiveTab('orders')} />
            <button
              onClick={async () => { await supabase.auth.signOut(); router.push('/'); }}
              className="flex items-center gap-4 px-4 py-4 text-[11px] font-bold uppercase tracking-widest text-red-500 hover:bg-red-50 transition-all mt-8 border-t border-gray-100"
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
                <div className="group border-b border-gray-100 focus-within:border-black transition-all">
                  <label className="text-[9px] font-black uppercase text-gray-400">Full Name</label>
                  <input
                    type="text"
                    value={profile.full_name}
                    className="w-full py-3 bg-transparent outline-none font-medium text-black"
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  />
                </div>
                <div className="border-b border-gray-50 opacity-60">
                  <label className="text-[9px] font-black uppercase text-gray-300">Verified Email (Static)</label>
                  <p className="py-3 text-sm text-gray-400 font-medium italic">{profile.email}</p>
                </div>
                <div className="group border-b border-gray-100 focus-within:border-black transition-all">
                  <label className="text-[9px] font-black uppercase text-gray-400">Verified Mobile</label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-400">+91</span>
                    <input
                      type="tel"
                      value={profile.mobile_number}
                      placeholder="10-digit number"
                      className="w-full py-3 bg-transparent outline-none font-medium text-black"
                      onChange={(e) => setProfile({ ...profile, mobile_number: e.target.value })}
                    />
                  </div>
                </div>
                <button
                  onClick={handleUpdateProfile}
                  disabled={saving}
                  className="bg-black text-white px-10 py-5 text-[10px] font-black uppercase tracking-[0.3em] hover:bg-gray-800 transition-all w-fit"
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
                  className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-black transition-all"
                >
                  <Plus size={14} /> Add New Address
                </button>
              </div>

              {isAddingAddress && (
                <form onSubmit={handleAddAddress} className="mb-12 p-8 bg-gray-50 border border-gray-100 grid md:grid-cols-2 gap-6 animate-in zoom-in-95 duration-300">
                  <div className="md:col-span-2"><input required placeholder="House/Flat/Street (Line 1)" className="addr-input" onChange={e => setNewAddress({ ...newAddress, line1: e.target.value })} /></div>
                  <div className="md:col-span-2"><input placeholder="Apartment/Suite (Line 2) - Optional" className="addr-input" onChange={e => setNewAddress({ ...newAddress, line2: e.target.value })} /></div>
                  <input required placeholder="City" className="addr-input" onChange={e => setNewAddress({ ...newAddress, city: e.target.value })} />
                  <input required placeholder="State" className="addr-input" onChange={e => setNewAddress({ ...newAddress, state: e.target.value })} />
                  <input required placeholder="Pincode" className="addr-input" onChange={e => setNewAddress({ ...newAddress, pincode: e.target.value })} />
                  <input required placeholder="Landmark" className="addr-input" onChange={e => setNewAddress({ ...newAddress, landmark: e.target.value })} />

                  <div className="md:col-span-2 space-y-4 pt-4">
                    <label className="text-[9px] font-black uppercase text-gray-400 tracking-widest">Delivery Preferences</label>
                    <select className="addr-input" onChange={e => setNewAddress({ ...newAddress, delivery_time: e.target.value })}>
                      <option>Morning (8 AM - 12 PM)</option>
                      <option>Afternoon (12 PM - 5 PM)</option>
                      <option>Evening (5 PM - 9 PM)</option>
                    </select>
                    <textarea placeholder="Special Instructions (e.g., Leave at the gate)" className="addr-input h-20" onChange={e => setNewAddress({ ...newAddress, instructions: e.target.value })} />
                  </div>

                  <div className="flex gap-4">
                    <button type="submit" className="bg-black text-white px-8 py-4 text-[10px] font-black uppercase tracking-widest">Save Address</button>
                    <button type="button" onClick={() => setIsAddingAddress(false)} className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">Cancel</button>
                  </div>
                </form>
              )}

              <div className="grid md:grid-cols-2 gap-6">
                {addresses.map((addr) => (
                  <div key={addr.id} className={`p-6 border ${addr.is_default ? 'border-black' : 'border-gray-100'} relative group`}>
                    {addr.is_default && (
                      <span className="absolute top-4 right-4 text-[8px] font-black uppercase bg-black text-white px-2 py-1">Default</span>
                    )}
                    <div className="space-y-1 text-sm font-medium text-gray-800 pr-10">
                      <p>{addr.line1}</p>
                      {addr.line2 && <p>{addr.line2}</p>}
                      <p>{addr.city}, {addr.state} - {addr.pincode}</p>
                      <p className="text-[10px] text-gray-400 uppercase tracking-widest pt-4 italic">"{addr.instructions || 'No instructions'}"</p>
                    </div>
                    <div className="mt-6 flex gap-4 border-t border-gray-50 pt-4">
                      <button className="text-[9px] font-black uppercase tracking-widest text-gray-400 hover:text-black flex items-center gap-1"><Edit2 size={12} /> Edit</button>
                      <button onClick={() => deleteAddress(addr.id)} className="text-[9px] font-black uppercase tracking-widest text-red-300 hover:text-red-500 flex items-center gap-1"><Trash2 size={12} /> Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: ORDERS */}
          {activeTab === 'orders' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-sm font-black uppercase tracking-[0.2em] mb-10 border-b pb-4">Clinical Archive</h2>

              {orders.length === 0 ? (
                <div className="text-center py-20">
                  <Package size={48} className="mx-auto text-gray-100 mb-4" />
                  <p className="text-[11px] font-black uppercase tracking-[0.3em] text-gray-300">Archive Empty</p>
                  <p className="text-xs text-gray-400 mt-2">Your clinical orders will be cataloged here.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {orders.map((order) => (
                    <div key={order.id} className="border border-gray-100 p-6 hover:shadow-sm transition-all bg-gray-50/50">
                      <div className="flex flex-wrap justify-between items-center gap-4 mb-4">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Order ID</p>
                          <p className="font-mono text-xs font-bold">{order.razorpay_order_id || order.id}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Date</p>
                          <p className="text-xs font-medium">{new Date(order.created_at).toLocaleDateString()}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Total</p>
                          <p className="text-sm font-black">₹{order.amount}</p>
                        </div>
                        <div>
                          <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${order.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                            {order.status}
                          </span>
                        </div>

                      </div>

                      {/* TRACK ORDER BUTTON */}
                      <div className="mb-4 flex justify-end">
                        <button className="text-[9px] font-black uppercase tracking-widest text-gray-400 hover:text-black hover:underline transition-all">
                          Track Order
                        </button>
                      </div>

                      {/* EXPANDED DETAILS */}
                      {expandedOrder === order.id && (
                        <div className="mt-6 pt-6 border-t border-gray-200 animate-in slide-in-from-top-2">
                          <h4 className="text-[10px] font-black uppercase tracking-widest mb-4 text-gray-500">Order Contents</h4>
                          <div className="space-y-3">
                            {order.items && Array.isArray(order.items) ? (
                              order.items.map((item: any, idx: number) => (
                                <div key={idx} className="flex justify-between text-xs items-center">
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold">{item.name}</span>
                                    <span className="text-gray-400 text-[10px]">x{item.quantity}</span>
                                  </div>
                                  <span className="font-medium">₹{item.price * item.quantity}</span>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs italic text-gray-400">No item details available for this order.</p>
                            )}
                          </div>

                          <div className="mt-6 pt-4 border-t border-gray-100 flex justify-between items-center">
                            <p className="text-[10px] uppercase text-gray-400">Payment ID: {order.razorpay_payment_id}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
          }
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

export default function ProfilePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center font-black uppercase tracking-[0.4em] text-[10px] animate-pulse">
        Syncing Clinical Data...
      </div>
    }>
      <ProfileContent />
    </Suspense>
  );
}

function NavItem({ icon, label, active, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-4 px-4 py-4 text-[11px] font-bold uppercase tracking-widest transition-all ${active ? 'bg-black text-white shadow-xl translate-x-2' : 'text-gray-500 hover:bg-gray-50'}`}
    >
      {icon} {label}
    </button>
  );
}