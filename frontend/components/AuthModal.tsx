"use client";

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialStep?: AuthStep;
  initialEmail?: string;
  initialName?: string;
}

type AuthStep = 'EMAIL' | 'OTP' | 'REGISTER';

export default function AuthModal({ isOpen, onClose, initialStep, initialEmail, initialName }: AuthModalProps) {
  const [step, setStep] = useState<AuthStep>('EMAIL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Form State
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");

  // Registration State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  // Initialize from props
  React.useEffect(() => {
    if (isOpen && initialStep) {
      setStep(initialStep);
    }
    if (isOpen && initialEmail) {
      setEmail(initialEmail);
    }
    if (isOpen && initialName) {
      setFullName(initialName);
    }

    // Check for auth error from URL
    const params = new URLSearchParams(window.location.search);
    const authError = params.get('error');
    if (isOpen && authError === 'auth_code_error') {
      setError("Authentication failed. Please try again.");
    }

    if (!isOpen) {
      // Optional: Reset when closed, or handle via existing handleClose
    }
  }, [isOpen, initialStep, initialEmail, initialName]);

  if (!isOpen) return null;

  // --- HANDLERS ---

  // 1. Google Login (Reduces Friction)
  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");

    const next = sessionStorage.getItem('redirectAfterLogin');
    // Use the exact production URL if deployed, otherwise fallback to localhost for development
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const redirectUrl = next
      ? `${baseUrl}/auth/callback?next=${next}`
      : `${baseUrl}/auth/callback`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        // Redirects to app/auth/callback/route.ts
        redirectTo: redirectUrl,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  // 2. Email Login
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

      setStep("OTP");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 3. Verify OTP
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

      // Sync Session
      const { error: sessionError } = await supabase.auth.setSession(data.session);
      if (sessionError) throw sessionError;

      // Check Profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', data.user.id)
        .single();

      if (profile) {
        onClose();
        onClose();
        const next = sessionStorage.getItem('redirectAfterLogin');
        if (next) {
          sessionStorage.removeItem('redirectAfterLogin');
          window.location.href = next;
        } else {
          window.location.reload();
        }
      } else {
        setStep("REGISTER");
      }

    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  // 4. Complete Registration
  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No authenticated user found");

      const { error: dbError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          email: email,
          full_name: fullName,
          mobile_number: phone,
          updated_at: new Date().toISOString(),
        });

      if (dbError) throw dbError;

      onClose();
      onClose();
      const next = sessionStorage.getItem('redirectAfterLogin');
      if (next) {
        sessionStorage.removeItem('redirectAfterLogin');
        window.location.href = next;
      } else {
        window.location.reload();
      }

    } catch (err: any) {
      setError(err.message || "Failed to save profile");
    } finally {
      setLoading(false);
    }
  };

  // Helper to reset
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
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={handleClose}
          className="absolute inset-0 bg-[#0a0a0a]/90 backdrop-blur-md"
        />

        <motion.div
          initial={{ scale: 0.98, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.98, opacity: 0 }}
          className="relative w-full max-w-[420px] bg-white shadow-2xl overflow-hidden rounded-2xl"
        >
          <button onClick={handleClose} className="absolute right-4 top-4 text-gray-400 hover:text-black z-10 transition-colors bg-white/50 backdrop-blur-sm p-1 rounded-full">
            <X size={20} />
          </button>

          {/* Modal Header/Banner */}
          <div className="bg-gray-1  p-6 sm:p-8 text-center relative">
            <img src="/BS_assets/BS_LOGO.PNG" alt="Brownsugar" className="h-8 md:h-18 w-auto mx-auto mb-4 object-contain" />
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              {step === 'REGISTER' ? 'Complete Profile' : step === 'OTP' ? 'Verify OTP' : 'Login \/ Signup'}
            </h1>
            <p className="text-sm text-gray-500 mt-2">
              {step === 'REGISTER' ? 'Just a few more details' : step === 'OTP' ? `Sent exclusively to ${email}` : 'Access your skincare journey'}
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {error && (
              <div className="mb-6 flex p-4 text-sm text-red-800 rounded-xl bg-red-50 border border-red-200 shadow-sm items-center gap-2">
                <span className="font-semibold text-red-900 uppercase tracking-widest text-[10px]">Error:</span> {error}
              </div>
            )}

            {/* --- GOOGLE BUTTON (Only visible on Step 1) --- */}
            {step === 'EMAIL' && (
              <div className="mb-8">
                <button
                  onClick={handleGoogleLogin}
                  className="w-full flex items-center justify-center gap-3 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-black transition-all py-3.5 shadow-sm group"
                >
                  {/* Google SVG Logo */}
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  <span className="text-sm font-semibold text-gray-700 group-hover:text-black transition-colors">
                    Continue with Google
                  </span>
                </button>

                <div className="relative flex items-center justify-center mt-6 mb-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-100"></div>
                  </div>
                  <div className="relative bg-white px-4">
                    <span className="text-xs text-gray-400 font-medium">or use your email</span>
                  </div>
                </div>
              </div>
            )}

            <form
              onSubmit={
                step === "EMAIL" ? handleEmailLogin :
                  step === "OTP" ? handleVerifyOtp :
                    handleCompleteRegistration
              }
              className="space-y-5"
            >
              {/* EMAIL FIELD */}
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-black-500 ml-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  disabled={step !== "EMAIL"}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Enter your email"
                  className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all text-sm disabled:opacity-50 disabled:bg-gray-50 text-gray-900 placeholder:text-gray-300"
                />
              </div>

              {/* OTP FIELD */}
              {step === "OTP" && (
                <div className="space-y-1 animate-in fade-in slide-in-from-bottom-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 ml-1">
                    Enter OTP
                  </label>
                  <input
                    type="text"
                    placeholder="6-digit secure code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                    autoFocus
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all text-sm tracking-[0.2em] font-medium text-gray-900 placeholder:text-gray-300"
                  />
                  <p className="text-xs text-center text-gray-400 mt-3 pt-2">Please check your inbox & spam folder.</p>
                </div>
              )}

              {/* REGISTER FIELDS */}
              {step === "REGISTER" && (
                <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 ml-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      autoFocus
                      placeholder="Enter full name"
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all text-sm text-gray-900 placeholder:text-gray-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 ml-1">
                      Phone Number
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-gray-200 bg-gray-50 text-gray-500 sm:text-sm font-medium">
                        +91
                      </span>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        placeholder="10-digit mobile number"
                        className="flex-1 min-w-0 block w-full px-4 py-3 bg-white border border-gray-200 rounded-none rounded-r-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all text-sm text-gray-900 placeholder:text-gray-300"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button disabled={loading} className="w-full bg-[#fb6900] text-white py-3.5 mt-2 rounded-xl border border-transparent shadow-sm hover:shadow-md hover:bg-[#e05e00] transition-all text-sm font-bold uppercase tracking-widest disabled:opacity-70 disabled:cursor-not-allowed">
                {loading
                  ? "PROCESSING..."
                  : step === "EMAIL"
                    ? "CONTINUE"
                    : step === "OTP"
                      ? "VERIFY & LOGIN"
                      : "COMPLETE SETUP"}
              </button>
            </form>

            {step === "EMAIL" && (
              <p className="text-[10px] text-center text-gray-400 mt-6 leading-relaxed">
                By continuing, you agree to Brownsugar's <br /> <a href="/terms" className="underline hover:text-gray-600">Terms of Service</a> and <a href="/privacy-policy" className="underline hover:text-gray-600">Privacy Policy</a>
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}