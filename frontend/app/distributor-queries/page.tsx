"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, Mail, MapPin, Building, Phone, User, Globe, MessageSquare } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function DistributorQueriesPage() {
  const [activeSection, setActiveSection] = useState("guidelines");

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    company_name: "",
    country: "",
    state: "",
    city: "",
    message: "",
    website_url: "" // Honeypot field for anti-bot spam
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Handle scroll spy for active section in TOC
  useEffect(() => {
    const handleScroll = () => {
      const sections = document.querySelectorAll("section[id]");
      let current = "guidelines";

      sections.forEach((section) => {
        const sectionTop = (section as HTMLElement).offsetTop;
        if (window.scrollY >= sectionTop - 150) {
          current = section.getAttribute("id") || "guidelines";
        }
      });
      setActiveSection(current);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      window.scrollTo({
        top: element.offsetTop - 100,
        behavior: "smooth",
      });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    // 🔹 1. Honeypot check (Bots fill hidden fields automatically)
    if (formData.website_url && formData.website_url.trim().length > 0) {
      console.warn('[Distributor] Bot submission trapped via honeypot');
      setSubmitSuccess(true);
      return;
    }

    // 🔹 2. Input validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setSubmitError("Please provide a valid email address.");
      return;
    }

    if (formData.message.trim().length < 10) {
      setSubmitError("Please provide a message with at least 10 characters.");
      return;
    }

    // 🔹 3. Submission cooldown / rate-limit check (15 seconds)
    const lastSubmit = sessionStorage.getItem("last_distributor_submit");
    const now = Date.now();
    if (lastSubmit && now - parseInt(lastSubmit, 10) < 15000) {
      setSubmitError("Please wait a few seconds before submitting another inquiry.");
      return;
    }

    setIsSubmitting(true);
    setSubmitSuccess(false);

    try {
      const payload = {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone?.trim() || null,
        company_name: formData.company_name?.trim() || null,
        country: formData.country.trim(),
        state: formData.state?.trim() || null,
        city: formData.city?.trim() || null,
        message: formData.message.trim(),
        status: 'pending'
      };

      const { error } = await supabase
        .from('distributor_queries')
        .insert([payload]);

      if (error) {
        throw error;
      }

      sessionStorage.setItem("last_distributor_submit", String(now));
      setSubmitSuccess(true);
      setFormData({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        company_name: "",
        country: "",
        state: "",
        city: "",
        message: "",
        website_url: ""
      });
    } catch (err: any) {
      console.error("Error submitting query:", err);
      setSubmitError(err.message || "Something went wrong. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="bg-zinc-50 border-b border-zinc-100 py-16 md:py-20">
        <div className="max-w-[1440px] mx-auto px-4 md:px-10">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400 mb-4">
              <Globe size={16} />
              <span>Partnerships</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-light tracking-tight text-zinc-900 mb-6">
              Distribution Inquiries
            </h1>
            <p className="text-lg text-zinc-500 leading-relaxed">
              We believe our products should be accessible to all, but we will never compromise on quality. Join us in our mission to bring authentic, affordable skincare to everywhere.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 md:px-10 py-12">
        <div className="flex flex-col lg:flex-row gap-16 relative">

          {/* Sidebar Navigation (Sticky) */}
          <aside className="hidden lg:block w-64 shrink-0 relative">
            <div className="sticky top-32 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-4 px-3">Contents</p>
              {[
                { id: "guidelines", label: "Partnership Guidelines" },
                { id: "application", label: "Application Form" },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className={`block w-full text-left px-3 py-2 text-[11px] font-bold uppercase tracking-widest transition-all border-l-2 ${activeSection === item.id
                      ? "border-black text-black bg-zinc-50"
                      : "border-transparent text-zinc-400 hover:text-zinc-600 hover:border-zinc-200"
                    }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 max-w-4xl space-y-20">

            {/* Partnership Guidelines */}
            <section id="guidelines">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100 flex items-center gap-3">
                <ShieldCheck size={24} className="text-zinc-900" />
                Partnership Guidelines
              </h2>

              <div className="space-y-6 text-zinc-600 leading-relaxed">
                <p>
                  At Brownsugar, we are constantly expanding our footprint. We look for partners who share our commitment to transparency, efficacy, and making premium skincare accessible.
                </p>

                <div className="bg-zinc-50 border border-zinc-100 p-6 rounded-sm">
                  <h4 className="text-sm font-bold uppercase tracking-widest text-zinc-900 mb-3 flex items-center gap-2">
                    How it works
                  </h4>
                  <ul className="list-disc pl-5 space-y-2 text-sm">
                    <li>Fill out the detailed application form below.</li>
                    <li>Our partnership team will review your application within 5-7 business days.</li>
                    <li>If there is a mutual fit, we will reach out to discuss the next steps, including vetting and documentation.</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Application Form */}
            <section id="application" className="scroll-mt-32 pb-20">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Application Form
              </h2>

              {submitSuccess ? (
                <div className="bg-green-50 border border-green-200 p-8 rounded-sm text-center">
                  <ShieldCheck size={32} className="text-green-600 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-green-800 mb-2">Application Submitted Successfully</h3>
                  <p className="text-green-700">
                    Thank you for your interest in partnering with Brownsugar. Our team will review your details and get back to you shortly.
                  </p>
                  <button
                    onClick={() => setSubmitSuccess(false)}
                    className="mt-6 px-6 py-2 bg-white text-green-700 border border-green-300 rounded-sm text-sm font-bold uppercase tracking-widest hover:bg-green-100 transition-colors"
                  >
                    Submit Another Query
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-8">
                  {/* Honeypot field for anti-bot spam */}
                  <input
                    type="text"
                    name="website_url"
                    value={formData.website_url}
                    onChange={handleInputChange}
                    className="hidden"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                  />
                  {submitError && (
                    <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-sm text-sm">
                      {submitError}
                    </div>
                  )}

                  {/* Personal Contact */}
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-zinc-900 mb-4 pb-2 border-b border-zinc-100">Personal Contact</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                          <User size={14} /> First Name *
                        </label>
                        <input
                          type="text"
                          name="first_name"
                          required
                          value={formData.first_name}
                          onChange={handleInputChange}
                          className="w-full bg-zinc-50 border border-zinc-200 px-4 py-3 rounded-sm focus:border-black focus:ring-1 focus:ring-black outline-none transition-all text-sm"
                          placeholder="John"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                          Last Name *
                        </label>
                        <input
                          type="text"
                          name="last_name"
                          required
                          value={formData.last_name}
                          onChange={handleInputChange}
                          className="w-full bg-zinc-50 border border-zinc-200 px-4 py-3 rounded-sm focus:border-black focus:ring-1 focus:ring-black outline-none transition-all text-sm"
                          placeholder="Doe"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                          <Mail size={14} /> Email Address *
                        </label>
                        <input
                          type="email"
                          name="email"
                          required
                          value={formData.email}
                          onChange={handleInputChange}
                          className="w-full bg-zinc-50 border border-zinc-200 px-4 py-3 rounded-sm focus:border-black focus:ring-1 focus:ring-black outline-none transition-all text-sm"
                          placeholder="john@example.com"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                          <Phone size={14} /> Phone Number
                        </label>
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          className="w-full bg-zinc-50 border border-zinc-200 px-4 py-3 rounded-sm focus:border-black focus:ring-1 focus:ring-black outline-none transition-all text-sm"
                          placeholder="+1 (555) 000-0000"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Business Details */}
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-zinc-900 mb-4 pb-2 border-b border-zinc-100">Business Details</h3>
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                          <Building size={14} /> Company Name
                        </label>
                        <input
                          type="text"
                          name="company_name"
                          value={formData.company_name}
                          onChange={handleInputChange}
                          className="w-full bg-zinc-50 border border-zinc-200 px-4 py-3 rounded-sm focus:border-black focus:ring-1 focus:ring-black outline-none transition-all text-sm"
                          placeholder="Company LLC"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2 md:col-span-1">
                          <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                            <MapPin size={14} /> Country *
                          </label>
                          <input
                            type="text"
                            name="country"
                            required
                            value={formData.country}
                            onChange={handleInputChange}
                            className="w-full bg-zinc-50 border border-zinc-200 px-4 py-3 rounded-sm focus:border-black focus:ring-1 focus:ring-black outline-none transition-all text-sm"
                            placeholder="India"
                          />
                        </div>
                        <div className="space-y-2 md:col-span-1">
                          <label className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                            State/Province
                          </label>
                          <input
                            type="text"
                            name="state"
                            value={formData.state}
                            onChange={handleInputChange}
                            className="w-full bg-zinc-50 border border-zinc-200 px-4 py-3 rounded-sm focus:border-black focus:ring-1 focus:ring-black outline-none transition-all text-sm"
                            placeholder="Maharashtra"
                          />
                        </div>
                        <div className="space-y-2 md:col-span-1">
                          <label className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                            City
                          </label>
                          <input
                            type="text"
                            name="city"
                            value={formData.city}
                            onChange={handleInputChange}
                            className="w-full bg-zinc-50 border border-zinc-200 px-4 py-3 rounded-sm focus:border-black focus:ring-1 focus:ring-black outline-none transition-all text-sm"
                            placeholder="Mumbai"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-zinc-900 mb-4 pb-2 border-b border-zinc-100">Proposal</h3>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                        <MessageSquare size={14} /> Tell us about your distribution capabilities *
                      </label>
                      <textarea
                        name="message"
                        required
                        rows={5}
                        value={formData.message}
                        onChange={handleInputChange}
                        className="w-full bg-zinc-50 border border-zinc-200 px-4 py-3 rounded-sm focus:border-black focus:ring-1 focus:ring-black outline-none transition-all text-sm resize-none"
                        placeholder="Please include details about your current brand portfolio, distribution channels (online/offline), and target regions..."
                      ></textarea>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-black text-white px-8 py-4 rounded-sm text-sm font-bold uppercase tracking-widest hover:bg-zinc-800 transition-colors disabled:bg-zinc-300 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Application"}
                  </button>
                </form>
              )}
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}