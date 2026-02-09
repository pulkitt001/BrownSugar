"use client";

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Define the steps for the modal flow
type AuthStep = 'EMAIL' | 'OTP' | 'REGISTER';

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const [step, setStep] = useState<AuthStep>('EMAIL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Form State
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  
  // New Registration State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  if (!isOpen) return null;

  // 1. Request OTP
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to send OTP");

      setStep("OTP"); // Move to OTP
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 2. Verify OTP & Check Profile
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token: otp }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid OTP");

      // ✅ FIX: Manually set the session using the data from the API
      // This forces the client to recognize the user immediately.
      const { error: sessionError } = await supabase.auth.setSession(data.session);
      if (sessionError) throw sessionError;

      // 🔍 CHECK IF PROFILE EXISTS
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', data.user.id) // Use data.user.id directly from API response
        .single();

      if (profile) {
        // User exists -> Login Complete
        onClose();
        window.location.reload(); 
      } else {
        // User is new -> Move to Registration Form
        setStep("REGISTER");
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  // 3. Complete Registration (Create Profile)
  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) throw new Error("No authenticated user found");

      // Insert into profiles table
      const { error: dbError } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          email: email, // Pre-filled from previous steps
          full_name: fullName,
          mobile_number: phone,
          updated_at: new Date().toISOString(),
        });

      if (dbError) throw dbError;

      // Success
      onClose();
      window.location.reload();

    } catch (err: any) {
      setError(err.message || "Failed to save profile");
    } finally {
      setLoading(false);
    }
  };

  // Helper to reset modal when closed
  const handleClose = () => {
    setStep('EMAIL');
    setError("");
    setEmail("");
    setOtp("");
    setFullName("");
    setPhone("");
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={handleClose}
          className="absolute inset-0 bg-[#0a0a0a]/90 backdrop-blur-md"
        />

        {/* Modal Content */}
        <motion.div 
          initial={{ scale: 0.98, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.98, opacity: 0 }}
          className="relative w-full max-w-[440px] bg-white shadow-2xl overflow-hidden rounded-sm"
        >
          <button onClick={handleClose} className="absolute right-6 top-6 text-zinc-400 hover:text-black z-10">
            <X size={20} />
          </button>

          <div className="p-10 lg:p-14">
            <div className="mb-10">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.4em] text-zinc-400 mb-2">Brownsugar</h2>
              <h1 className="text-3xl font-light tracking-tight text-zinc-900 italic lowercase">
                {step === 'REGISTER' ? 'finish setup' : step === 'OTP' ? 'verification' : 'member login'}
              </h1>
            </div>

            {error && (
              <div className="mb-6 text-[10px] font-bold text-red-500 uppercase tracking-widest bg-red-50 p-3 border-l-2 border-red-500">
                {error}
              </div>
            )}

            <form
              onSubmit={
                step === "EMAIL" ? handleEmailLogin : 
                step === "OTP" ? handleVerifyOtp : 
                handleCompleteRegistration
              }
              className="space-y-6"
            >
              {/* STEP 1 & 2: EMAIL (Always visible but disabled in REGISTER) */}
              <div className="border-b border-zinc-100">
                <label className="text-[9px] font-black uppercase text-zinc-400">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  disabled={step !== "EMAIL"} // Lock email after first step
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full py-2 bg-transparent outline-none text-sm disabled:opacity-50 disabled:cursor-not-allowed text-zinc-800"
                />
              </div>

              {/* STEP 2: OTP */}
              {step === "OTP" && (
                <div className="border-b border-zinc-100 animate-in fade-in slide-in-from-bottom-2">
                  <label className="text-[9px] font-black uppercase text-zinc-400">
                    Enter OTP
                  </label>
                  <input
                    type="text"
                    placeholder="6-digit code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                    autoFocus
                    className="w-full py-2 bg-transparent outline-none text-sm tracking-widest"
                  />
                </div>
              )}

              {/* STEP 3: REGISTRATION DETAILS */}
              {step === "REGISTER" && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                  <div className="border-b border-zinc-100">
                    <label className="text-[9px] font-black uppercase text-zinc-400">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      autoFocus
                      className="w-full py-2 bg-transparent outline-none text-sm"
                    />
                  </div>
                  <div className="border-b border-zinc-100">
                    <label className="text-[9px] font-black uppercase text-zinc-400">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      placeholder="+91..."
                      className="w-full py-2 bg-transparent outline-none text-sm"
                    />
                  </div>
                </div>
              )}

              <button disabled={loading} className="w-full bg-black text-white py-5 hover:bg-zinc-800 transition-colors text-[11px] font-bold uppercase tracking-widest">
                {loading
                  ? "PLEASE WAIT..."
                  : step === "EMAIL"
                  ? "SEND OTP"
                  : step === "OTP"
                  ? "VERIFY & LOGIN"
                  : "COMPLETE SIGNUP"}
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}