"use client";

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/lib/supabase';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

interface AuthModalProps {
  isOpen: boolean;
  onClose: (options?: { fromSuccess?: boolean }) => void;
  initialStep?: AuthStep;
  initialEmail?: string;
  initialName?: string;
  /** Shown on login step when auth was required for an action (e.g. checkout) */
  message?: string | null;
}

type AuthStep = 'EMAIL' | 'OTP' | 'REGISTER';

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "63972782709-cmi23632kpgsmu7rd0kk0h3392kakqlk.apps.googleusercontent.com";

export default function AuthModal({ isOpen, onClose, initialStep, initialEmail, initialName, message }: AuthModalProps) {
  const [step, setStep] = useState<AuthStep>('EMAIL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll while open (desktop + mobile)
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && initialStep) {
      setStep(initialStep);
    }
    if (isOpen && initialEmail) {
      setEmail(initialEmail);
    }
    if (isOpen && initialName) {
      setFullName(initialName);
    }

    const params = new URLSearchParams(window.location.search);
    const authError = params.get('error');
    if (isOpen && authError === 'auth_code_error') {
      setError("Authentication failed. Please try again.");
    }
  }, [isOpen, initialStep, initialEmail, initialName]);

  const finishAuthAndRedirect = () => {
    let next: string | null = null;
    try {
      next = sessionStorage.getItem('redirectAfterLogin');
      if (next) sessionStorage.removeItem('redirectAfterLogin');
    } catch {
      // ignore
    }
    onClose({ fromSuccess: true });
    if (next) {
      window.location.href = next;
    } else {
      window.location.reload();
    }
  };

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

      const googleEmail = data.user?.email || "";
      if (googleEmail) {
        setEmail(googleEmail);
      }

      if (isProfileComplete) {
        finishAuthAndRedirect();
      } else {
        if (profile?.full_name && profile.full_name !== 'Google User') {
          setFullName(profile.full_name);
        } else if (data.user?.user_metadata?.full_name || data.user?.user_metadata?.name) {
          setFullName(data.user.user_metadata.full_name || data.user.user_metadata.name);
        }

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

      const { error: sessionError } = await supabase.auth.setSession(data.session);
      if (sessionError) throw sessionError;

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
        finishAuthAndRedirect();
      } else {
        if (profile?.full_name && profile.full_name !== 'Google User') {
          setFullName(profile.full_name);
        } else if (data.user?.user_metadata?.full_name || data.user?.user_metadata?.name) {
          setFullName(data.user.user_metadata.full_name || data.user.user_metadata.name);
        }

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

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No authenticated user found");

      const targetEmail = (email && email.trim() !== '') ? email.trim() : (user.email || '');
      const { error: dbError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          email: targetEmail,
          full_name: fullName.trim(),
          mobile_number: phone.trim(),
          updated_at: new Date().toISOString(),
        });

      if (dbError) throw dbError;

      finishAuthAndRedirect();
    } catch (err: any) {
      setError(err.message || "Failed to save profile");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep('EMAIL');
    setError("");
    setEmail("");
    setOtp("");
    setFullName("");
    setPhone("");
    onClose();
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-end justify-center sm:items-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Login or signup"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-[#0a0a0a]/90 backdrop-blur-md"
          />

          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative z-10 w-full max-w-[420px] bg-white shadow-2xl rounded-t-2xl sm:rounded-2xl max-h-[min(92dvh,920px)] flex flex-col overflow-hidden"
          >
            {/* Sticky close — always visible on desktop + mobile, including checkout */}
            <div className="sticky top-0 z-20 flex justify-end shrink-0 bg-white/95 backdrop-blur-sm px-3 pt-3 pb-1">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleClose();
                }}
                aria-label="Close login"
                className="text-gray-500 hover:text-black transition-colors bg-gray-100 hover:bg-gray-200 p-2 rounded-full"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain flex-1 px-6 pb-6 sm:px-8 sm:pb-8">
              <div className="text-center relative -mt-1">
                <img
                  src="/BS_assets/BS_LOGO.PNG"
                  alt="Brownsugar"
                  className="h-8 md:h-14 w-auto mx-auto mb-3 object-contain"
                />
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                  {step === 'REGISTER' ? 'Complete Profile' : step === 'OTP' ? 'Verify OTP' : 'Login / Signup'}
                </h1>
                <p className="text-sm text-gray-500 mt-2">
                  {step === 'REGISTER'
                    ? 'Just a few more details'
                    : step === 'OTP'
                      ? `Sent exclusively to ${email}`
                      : 'Access your skincare journey'}
                </p>
              </div>

              <div className="mt-5">
                {message && step === 'EMAIL' && (
                  <div className="mb-4 p-3 text-sm text-gray-800 rounded-xl bg-gray-50 border border-gray-200">
                    {message}
                  </div>
                )}
                {error && (
                  <div className="mb-4 flex p-3 text-sm text-red-800 rounded-xl bg-red-50 border border-red-200 shadow-sm items-center gap-2">
                    <span className="font-semibold text-red-900 uppercase tracking-widest text-[10px]">Error:</span> {error}
                  </div>
                )}

                {step === 'EMAIL' && (
                  <div className="mb-6">
                    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                      <div className="flex justify-center w-full overflow-hidden">
                        <GoogleLogin
                          onSuccess={handleGoogleSuccess}
                          onError={() => setError("Google login was canceled or failed")}
                          useOneTap={false}
                          theme="outline"
                          size="large"
                          text="continue_with"
                          shape="rectangular"
                          width="350"
                        />
                      </div>
                    </GoogleOAuthProvider>

                    <div className="relative flex items-center justify-center mt-5 mb-1">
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

                  <button
                    disabled={loading}
                    className="w-full bg-[#fb6900] text-white py-3.5 mt-2 rounded-xl border border-transparent shadow-sm hover:shadow-md hover:bg-[#e05e00] transition-all text-sm font-bold uppercase tracking-widest disabled:opacity-70 disabled:cursor-not-allowed"
                  >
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
                    By continuing, you agree to Brownsugar&apos;s <br />{' '}
                    <a href="/terms" className="underline hover:text-gray-600">Terms of Service</a>
                    {' '}and{' '}
                    <a href="/privacy-policy" className="underline hover:text-gray-600">Privacy Policy</a>
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
