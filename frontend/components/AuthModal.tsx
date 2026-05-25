"use client";

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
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

  // 1. Google Login (Client Side)
  const handleGoogleSuccess = async (credentialResponse: any) => {
    setLoading(true);
    setError("");

    try {
      const idToken = credentialResponse.credential;
      if (!idToken) throw new Error("No ID token received from Google");

      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: idToken,
      });

      if (error) throw error;

      // Check Profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, full_name, mobile_number')
        .eq('id', data.user.id)
        .single();

      const isProfileComplete = profile && 
                                profile.full_name && 
                                profile.full_name.trim() !== "" && 
                                profile.full_name.trim() !== "Google User" && 
                                profile.mobile_number && 
                                profile.mobile_number.trim() !== "";

      if (isProfileComplete) {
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
        // Prefill name if available
        if (profile?.full_name && profile.full_name !== 'Google User') {
          setFullName(profile.full_name);
        } else if (data.user?.user_metadata?.full_name || data.user?.user_metadata?.name) {
          setFullName(data.user.user_metadata.full_name || data.user.user_metadata.name);
        }

        // Prefill phone if available
        if (profile?.mobile_number) {
          setPhone(profile.mobile_number);
        } else if (data.user?.phone) {
          setPhone(data.user.phone);
        }

        setStep("REGISTER");
      }
    } catch (err: any) {
      setError(err.message || "Failed to login with Google");
    } finally {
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
        .select('id, full_name, mobile_number')
        .eq('id', data.user.id)
        .single();

      const isProfileComplete = profile && 
                                profile.full_name && 
                                profile.full_name.trim() !== "" && 
                                profile.full_name.trim() !== "Google User" && 
                                profile.mobile_number && 
                                profile.mobile_number.trim() !== "";

      if (isProfileComplete) {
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
        // Prefill name if available
        if (profile?.full_name && profile.full_name !== 'Google User') {
          setFullName(profile.full_name);
        } else if (data.user?.user_metadata?.full_name || data.user?.user_metadata?.name) {
          setFullName(data.user.user_metadata.full_name || data.user.user_metadata.name);
        }

        // Prefill phone if available
        if (profile?.mobile_number) {
          setPhone(profile.mobile_number);
        } else if (data.user?.phone) {
          setPhone(data.user.phone);
        }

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
                <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "63972782709-cmi23632kpgsmu7rd0kk0h3392kakqlk.apps.googleusercontent.com"}>
                  <div className="flex justify-center w-full">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() => setError("Google login was canceled or failed")}
                      useOneTap
                      theme="outline"
                      size="large"
                      text="continue_with"
                      shape="rectangular"
                      width="350"
                    />
                  </div>
                </GoogleOAuthProvider>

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