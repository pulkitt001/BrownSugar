"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Eye, EyeOff, X, ArrowRight, Loader2, Mail, Phone, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';


interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  // const [view, setView] = useState<'SIGN_IN' | 'REGISTER' | 'VERIFY' | 'FORGOT'>('SIGN_IN');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<'EMAIL' | 'OTP'>('EMAIL');

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // useEffect(() => { setError(""); }, [view]);

  if (!isOpen) return null;

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/request-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Failed to send OTP");
    } else {
      setStep("OTP"); // 👈 MOVE TO OTP SCREEN
    }

    setLoading(false);
  };


  // const handleRequestOtp = async (e: React.FormEvent) => {
  //   e.preventDefault()
  //   setLoading(true)
  //   setError('')

  //   const res = await fetch('/api/auth/request-otp', {
  //     method: 'POST',
  //     headers: { 'Content-Type': 'application/json' },
  //     body: JSON.stringify({ email }),
  //   })

  //   const data = await res.json()

  //   if (!res.ok) {
  //     setError(data.error || 'Failed to send OTP')
  //   } else {
  //     setStep('OTP') // 🔥 switch UI
  //   }

  //   setLoading(false)
  // }



  const handleVerifyOtp = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);
  setError("");

  const res = await fetch("/api/auth/verify-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, token: otp }),
  });

  const data = await res.json();

  if (!res.ok) {
    setError(data.error || "Invalid OTP");
    setLoading(false);
    return;
  }

  /**
   * 🔥 CRITICAL FIX
   * This forces Supabase client to re-read auth cookies
   * and emit SIGNED_IN event
   */
  await supabase.auth.getUser(); // 👈 REQUIRED

  // Close modal
  onClose();
  setLoading(false);
};






  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` }
    });
    if (error) setError(error.message);
  };

  // const handleSignIn = async (e: React.FormEvent) => {
  //   e.preventDefault();
  //   setLoading(true);
  //   const { error } = await supabase.auth.signInWithPassword({ email, password });
  //   if (error) {
  //     setError("Invalid credentials. Please try again.");
  //   } else {
  //     onClose();
  //     window.location.reload();
  //   }
  //   setLoading(false);
  // };

  // const handleRegister = async (e: React.FormEvent) => {
  //   e.preventDefault();
  //   if (password !== confirmPassword) return setError("Passwords do not match.");
  //   setLoading(true);
  //   const { data, error } = await supabase.auth.signUp({
  //     email,
  //     password,
  //     options: {
  //       emailRedirectTo: `${window.location.origin}/auth/callback`,
  //       data: {
  //         phone_number: phone
  //       }
  //     }
  // //   });

  //   if (error) {
  //     setError(error.message);
  //   } else if (data.user && data.user.identities?.length === 0) {
  //     setError("This email is already registered.");
  //   } else {
  //     setError("Check your email to verify your account before logging in.");
  //   }
  //   setLoading(false);
  // };
  
  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#0a0a0a]/90 backdrop-blur-md"
        />

        {/* Modal Content */}
        <motion.div 
          initial={{ scale: 0.98, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.98, opacity: 0 }}
          className="relative w-full max-w-[440px] bg-white shadow-2xl overflow-hidden rounded-sm"
        >
          <button onClick={onClose} className="absolute right-6 top-6 text-zinc-400 hover:text-black z-10">
            <X size={20} />
          </button>

          <div className="p-10 lg:p-14">
            <div className="mb-10">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.4em] text-zinc-400 mb-2">Brownsugar</h2>
              <h1 className="text-3xl font-light tracking-tight text-zinc-900 italic lowercase">
                {/* {view === 'SIGN_IN' ? 'member login' : view === 'REGISTER' ? 'new account' : 'verification'} */}
              </h1>
            </div>

            {error && (
              <div className="mb-6 text-[10px] font-bold text-red-500 uppercase tracking-widest bg-red-50 p-3 border-l-2 border-red-500">
                {error}
              </div>
            )}

            <form
              onSubmit={step === "EMAIL" ? handleEmailLogin : handleVerifyOtp}
              className="space-y-6"
            >
              {/* EMAIL FIELD */}
              <div className="border-b border-zinc-100">
                <label className="text-[9px] font-black uppercase text-zinc-400">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  disabled={step === "OTP"} // 👈 LOCK EMAIL AFTER OTP SENT
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full py-2 bg-transparent outline-none text-sm disabled:opacity-50"
                />
              </div>

              {/* OTP FIELD */}
              {step === "OTP" && (
                <div className="border-b border-zinc-100">
                  <label className="text-[9px] font-black uppercase text-zinc-400">
                    Enter OTP
                  </label>
                  <input
                    type="text"
                    placeholder="6-digit code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                    className="w-full py-2 bg-transparent outline-none text-sm tracking-widest"
                  />
                </div>
              )}

              <button disabled={loading} className="w-full bg-black text-white py-5">
                {loading
                  ? "PLEASE WAIT..."
                  : step === "EMAIL"
                  ? "SEND OTP"
                  : "VERIFY & LOGIN"}
              </button>
            </form>



          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}