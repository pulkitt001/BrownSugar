"use client";

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Mail, Phone, MapPin, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';

export default function ContactPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    order_id: '',
    subject: 'Feedback / Query',
    message: '',
    website_url: '' // Honeypot field for bot spam detection
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // 🔹 1. Honeypot Bot Trap: If hidden website_url is filled, bot is detected
    if (formData.website_url && formData.website_url.trim().length > 0) {
      console.warn('[Contact] Bot spam detected via honeypot.');
      setSuccess(true);
      return;
    }

    // 🔹 2. Input validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setError('Please provide a valid email address.');
      return;
    }

    if (formData.message.trim().length < 10) {
      setError('Please enter a message with at least 10 characters.');
      return;
    }

    // 🔹 3. Cooldown / Rate-limit prevention
    const lastSubmit = sessionStorage.getItem('last_contact_submit');
    const now = Date.now();
    if (lastSubmit && now - parseInt(lastSubmit) < 15000) {
      setError('Please wait a few seconds before submitting another message.');
      return;
    }

    setLoading(true);

    try {
      const { error: dbError } = await supabase
        .from('contact_messages')
        .insert([{
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone?.trim() || null,
          order_id: formData.order_id?.trim() || null,
          subject: formData.subject,
          message: formData.message.trim(),
          status: 'new'
        }]);

      if (dbError) throw dbError;

      sessionStorage.setItem('last_contact_submit', String(now));
      setSuccess(true);
      setFormData({
        name: '', email: '', phone: '', order_id: '', subject: 'Feedback / Query', message: '', website_url: ''
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err.message || 'Failed to submit form. Please try again or email us directly.');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="bg-white min-h-screen pt-12 pb-24">
      {/* HEADER SECTION */}
      <div className="max-w-4xl mx-auto px-6 text-center mb-16">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.3em] text-gray-500 mb-4">Support & Inquiries</h2>
        <h1 className="text-4xl sm:text-5xl font-light tracking-tight text-gray-900 mb-6 italic ">
          Get in Touch
        </h1>
        <p className="text-base text-gray-600 max-w-2xl mx-auto leading-relaxed">
          We believe in complete transparency. Whether you have a question about ingredients, need help building a routine, or have an issue with your order, our dedicated skincare advisors are here to help.
        </p>
      </div>

      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row gap-16 lg:gap-24">

          {/* CONTACT INFO SIDEBAR */}
          <div className="lg:w-1/3 space-y-12">
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-6">Contact Information</h3>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-orange-50 rounded-full flex items-center justify-center flex-shrink-0 text-[#fb6900]">
                    <Mail size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900 mb-1">Email Us</p>
                    <a href="mailto:graceacosmetics@gmail.com" className="text-sm text-gray-600 hover:text-[#fb6900] transition-colors">graceacosmetics@gmail.com</a>
                    <p className="text-xs text-gray-400 mt-1">We aim to respond within 24-48 hours.</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-orange-50 rounded-full flex items-center justify-center flex-shrink-0 text-[#fb6900]">
                    <Phone size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900 mb-1">Call Us (Retail Only)</p>
                    <a href="tel:+91" className="text-sm text-gray-600 hover:text-[#fb6900] transition-colors">+91 7017100603</a>
                    <p className="text-xs text-gray-400 mt-1">Mon-Fri, 10:00 AM - 6:00 PM (IST)</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-orange-50 rounded-full flex items-center justify-center flex-shrink-0 text-[#fb6900]">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900 mb-1">Office Address</p>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      Gracea Cosmetics Private Limited<br />
                      C 109, First Floor, Metro Plaza Delhi Road<br />
                      Meerut, Uttar Pradesh, India
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
              <h4 className="text-sm font-bold text-gray-900 mb-2">Distributor Queries?</h4>
              <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                If you are looking to become an authorized distributor or stockist, please reach out to our B2B team directly.
              </p>
              <a href="mailto:graceacosmetics@gmail.com?subject=Distributor%20Query" className="inline-flex items-center text-sm font-bold text-[#fb6900] hover:text-black transition-colors group">
                Email B2B Team <ArrowRight size={16} className="ml-1 transform group-hover:translate-x-1 transition-transform" />
              </a>
            </div>
          </div>

          {/* FORM SECTION */}
          <div className="lg:w-2/3 bg-white border border-gray-200 rounded-3xl p-8 sm:p-12 shadow-sm relative">
            {success ? (
              <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-8 text-center rounded-3xl animate-in fade-in duration-500">
                <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 size={40} />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">Message Sent!</h3>
                <p className="text-gray-600 max-w-md mx-auto mb-8">
                  Thank you for reaching out to Brownsugar. Our customer support team has received your message and will get back to you shortly at {formData.email || 'your email'}.
                </p>
                <button
                  onClick={() => setSuccess(false)}
                  className="bg-black text-white px-8 py-3 rounded-xl text-sm font-bold hover:bg-gray-800 transition-colors"
                >
                  Send Another Message
                </button>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Honeypot anti-spam field */}
              <input
                type="text"
                name="website_url"
                value={formData.website_url}
                onChange={handleChange}
                className="hidden"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />
              <div className="flex items-center gap-2 mb-8 border-b border-gray-100 pb-4">
                <h3 className="text-lg font-bold text-gray-900">Send us a message</h3>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 ml-1">Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Jane Doe"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all text-sm text-gray-900 placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 ml-1">Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="jane@example.com"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all text-sm text-gray-900 placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 ml-1">Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+91"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all text-sm text-gray-900 placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 ml-1">Order ID (if applicable)</label>
                  <input
                    type="text"
                    name="order_id"
                    value={formData.order_id}
                    onChange={handleChange}
                    placeholder="e.g. order_XXXXX"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all text-sm text-gray-900 placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="relative">
                  <select
                    name="subject"
                    required
                    value={formData.subject}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all text-sm text-gray-900 appearance-none cursor-pointer"
                  >
                    <option value="Feedback / Query" disabled>Select Subject *</option>
                    <option value="Order Tracking / Status">Order Tracking / Status</option>
                    <option value="Return / Refund Request">Return / Refund Request</option>
                    <option value="Product Usage Query">Product Usage Query</option>
                    <option value="Feedback / Query">General Feedback / Query</option>
                    <option value="Distributor Inquiry">Distributor Inquiry</option>
                    <option value="Other">Other</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-gray-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 ml-1">Your Message *</label>
                <textarea
                  name="message"
                  required
                  value={formData.message}
                  onChange={handleChange}
                  rows={5}
                  placeholder="How can we help you today?"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all text-sm text-gray-900 placeholder:text-gray-400 resize-none"
                ></textarea>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#fb6900] text-white py-4 rounded-xl font-bold uppercase tracking-widest text-sm hover:bg-[#e05e00] transition-colors shadow-sm disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? <><Loader2 size={18} className="animate-spin" /> SENDING...</> : 'SEND MESSAGE'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}