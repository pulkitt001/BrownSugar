"use client";
import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const Footer = () => {
  return (
    <footer className="bg-black text-white pt-20 pb-10 px-6 md:px-12 mt-20">
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-12 border-b border-gray-800 pb-16">

        {/* COLUMN 1: COMPANY OVERVIEW */}
        <div className="space-y-6">
          <h4 className="text-[14px] font-bold uppercase tracking-widest text-gray-400">Company Overview</h4>
          <ul className="flex flex-col gap-3 text-[13px] font-medium tracking-wide">
            <Link href="/about" className="hover:text-gray-400 transition-colors">About Us</Link>
            <Link href="/values" className="hover:text-gray-400 transition-colors">Our Values</Link>
            <Link href="/privacy-policy" className="hover:text-gray-400 transition-colors">Privacy Notice</Link>
            <Link href="/terms" className="hover:text-gray-400 transition-colors">Terms & Conditions</Link>
            <Link href="/disclaimer" className="hover:text-gray-400 transition-colors">Disclaimer</Link>
            <Link href="/distributor-queries" className="hover:text-gray-400 transition-colors">Distributor Queries</Link>
          </ul>
        </div>

        {/* COLUMN 2: QUICK LINKS */}
        <div className="space-y-6">
          <h4 className="text-[14px] font-bold uppercase tracking-widest text-gray-400">Quick Links</h4>
          <ul className="flex flex-col gap-3 text-[13px] font-medium tracking-wide">
            <Link href="/knowledge-center" className="hover:text-gray-400 transition-colors">Knowledge</Link>
            <Link href="/faqs" className="hover:text-gray-400 transition-colors">FAQs</Link>
            <Link href="/shipping-policy" className="hover:text-gray-400 transition-colors">Shipping Policy</Link>
            <Link href="/return-policy" className="hover:text-gray-400 transition-colors">Return & Refund Policy</Link>
            <Link href="/track-order" className="hover:text-gray-400 transition-colors">Track Order</Link>
          </ul>
        </div>

        {/* COLUMN 3: CONTACT US */}
        <div className="space-y-6">
          <h4 className="text-[14px] font-bold uppercase tracking-widest text-gray-400">Contact Us</h4>
          <div className="text-[13px] font-medium leading-relaxed space-y-4">
            <p>Need help fast? Fill out <Link href="/contact" className="underline underline-offset-4">our form</Link> or email <br />
              <span className="font-bold">graceacosmetics@gmail.com</span></p>

            <p>For distributor inquiries, write to us at <br />
              <span className="font-bold">graceacosmetics@gmail.com</span></p>
          </div>

          {/* SOCIAL ICONS */}
          <div className="flex gap-6 pt-4">
            <Link href="https://instagram.com/brownsugarskincare_" target="_blank" className="hover:opacity-50">
              <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849s-.011 3.584-.069 4.849c-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07s-3.584-.012-4.849-.07c-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849s.012-3.584.07-4.849c.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948s.014 3.667.072 4.947c.2 4.337 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072s3.667-.014 4.947-.072c4.337-.2 6.78-2.618 6.98-6.98.058-1.28.072-1.689.072-4.948s-.014-3.667-.072-4.947c-.2-4.337-2.618-6.78-6.98-6.98-1.281-.058-1.689-.072-4.948-.072zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.162 6.162 6.162 6.162-2.759 6.162-6.162-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /></svg>
            </Link>
            <Link href="https://facebook.com" className="hover:opacity-50">
              <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M9 8H6v4h3v12h5V12h3.642L18 8h-4V6.333C14 5.378 14.192 5 15.115 5H18V0h-3.808C10.596 0 9 1.583 9 4.615V8z" /></svg>
            </Link>
            <Link href="https://youtube.com/@brownsugarskincare?si=FlUbjVmVTVUrj7ap" className="hover:opacity-50">
              <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" /></svg>
            </Link>
          </div>
        </div>
      </div>

      {/* BOTTOM COPYRIGHT */}
      <div className="max-w-[1440px] mx-auto pt-8 flex justify-between items-center text-[12px] font-medium text-gray-500">
        <p>Copyright © 2026 Brownsugar Skincare.</p>
        <p>Expertly Crafted For Indian Skin.</p>
      </div>
    </footer>
  );
};

export default Footer;