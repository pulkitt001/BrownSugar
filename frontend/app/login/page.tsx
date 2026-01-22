"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  
  // 🔹 ALL HOOKS MUST BE INSIDE THE FUNCTION
  const [step, setStep] = useState(1); 
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    address: ""
  });

  // 🔹 1. AUTO-REDIRECT IF ALREADY LOGGED IN
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        // If user is already logged in, send them to their intended destination
        const params = new URLSearchParams(window.location.search);
        const dest = params.get('redirect') || '/';
        router.push(dest);
      }
    };
    checkSession();
  }, [router]);

  // 🔹 2. OTP INPUT LOGIC (Auto-focus)
  const handleOtpChange = (value: string, index: number) => {
    if (isNaN(Number(value))) return;
    const newCode = [...code];
    newCode[index] = value.substring(value.length - 1);
    setCode(newCode);
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // 🔹 3. REQUEST OTP
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch('/api/auth/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (res.ok) {
      setStep(2);
    } else {
      const err = await res.json();
      setError(err.error || "Failed to send code");
    }
    setLoading(false);
  };

  // 🔹 4. VERIFY OTP
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token: code.join("") }),
      });
      
      const result = await res.json();

      if (res.ok && result.session) {
        // Manually sync session to frontend
        await supabase.auth.setSession({
          access_token: result.session.access_token,
          refresh_token: result.session.refresh_token,
        });

        // Check for profile
        const { data: { user } } = await supabase.auth.getUser();
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user?.id)
          .single();

        if (profile?.full_name) {
          const params = new URLSearchParams(window.location.search);
          router.push(params.get('redirect') || '/');
          router.refresh();
        } else {
          setStep(3); // Go to complete profile
        }
      } else {
        setError(result.error || "Invalid code");
      }
    } catch (err) {
      setError("Verification failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  // 🔹 5. SAVE PROFILE
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase.from('profiles').update({
      full_name: `${formData.firstName} ${formData.lastName}`,
      mobile_number: formData.phone,
      address: formData.address,
      updated_at: new Date()
    }).eq('id', user?.id);

    if (!error) {
      const params = new URLSearchParams(window.location.search);
      router.push(params.get('redirect') || '/');
      router.refresh();
    } else {
      setError("Failed to save profile");
    }
    setLoading(false);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 min-h-[80vh] flex items-center justify-center pt-20">
      <div className="w-full max-w-[400px]">
        {error && <div className="mb-6 p-4 bg-red-50 text-red-600 text-[10px] font-bold uppercase text-center border border-red-100">{error}</div>}

        {step === 1 && (
          <form onSubmit={handleEmailSubmit} className="space-y-8">
            <h1 className="text-3xl font-black uppercase text-center">Login</h1>
            <input type="email" required placeholder="EMAIL ADDRESS" className="w-full border-b-2 py-4 outline-none focus:border-black font-bold text-sm" onChange={e => setEmail(e.target.value)} />
            <button disabled={loading} className="w-full bg-black text-white py-5 font-bold uppercase tracking-[0.3em] text-[11px] disabled:bg-gray-200">
              {loading ? "SENDING..." : "GET CODE"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerify} className="space-y-10">
            <h1 className="text-3xl font-black uppercase text-center">Verify</h1>
            <div className="flex justify-between gap-2">
              {code.map((digit, i) => (
                <input key={i} ref={el => { inputRefs.current[i] = el }} type="text" maxLength={1} value={digit} className="w-full aspect-square border-2 text-center text-xl font-black outline-none focus:border-black" 
                onChange={e => handleOtpChange(e.target.value, i)} onKeyDown={e => handleKeyDown(e, i)} />
              ))}
            </div>
            <button disabled={loading} className="w-full bg-black text-white py-5 font-bold uppercase tracking-[0.3em] text-[11px] disabled:bg-gray-200">
              {loading ? "VERIFYING..." : "CONFIRM"}
            </button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleProfileSubmit} className="space-y-6">
            <h1 className="text-3xl font-black uppercase text-center">Complete Profile</h1>
            <input required placeholder="FIRST NAME" className="w-full border-b-2 py-3 outline-none text-sm font-bold focus:border-black" onChange={e => setFormData({...formData, firstName: e.target.value})} />
            <input required placeholder="LAST NAME" className="w-full border-b-2 py-3 outline-none text-sm font-bold focus:border-black" onChange={e => setFormData({...formData, lastName: e.target.value})} />
            <input required placeholder="PHONE NUMBER" className="w-full border-b-2 py-3 outline-none text-sm font-bold focus:border-black" onChange={e => setFormData({...formData, phone: e.target.value})} />
            <textarea required placeholder="ADDRESS" className="w-full border-b-2 py-3 outline-none text-sm font-bold focus:border-black h-24" onChange={e => setFormData({...formData, address: e.target.value})} />
            <button disabled={loading} className="w-full bg-black text-white py-5 font-bold uppercase tracking-[0.3em] text-[11px]">
              {loading ? "SAVING..." : "SAVE & CONTINUE"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}