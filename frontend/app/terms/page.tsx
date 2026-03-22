"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronRight, ShieldCheck, Lock, Eye, AlertTriangle } from "lucide-react";

export default function TermsPage() {
  const [activeSection, setActiveSection] = useState("intro");

  // Handle scroll spy for active section in TOC
  useEffect(() => {
    const handleScroll = () => {
      const sections = document.querySelectorAll("section[id]");
      let current = "intro";

      sections.forEach((section) => {
        const sectionTop = (section as HTMLElement).offsetTop;
        if (window.scrollY >= sectionTop - 150) {
          current = section.getAttribute("id") || "intro";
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

  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="bg-zinc-50 border-b border-zinc-100 py-16 md:py-20">
        <div className="max-w-[1440px] mx-auto px-4 md:px-10">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400 mb-4">
              <ShieldCheck size={16} />
              <span>Legal & Compliance</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-light tracking-tight text-zinc-900 mb-6">
              Terms & Conditions
            </h1>
            <p className="text-lg text-zinc-500 leading-relaxed">
              These Terms & Conditions govern your access to and use of the Brownsugar website. By accessing and/or using the Website, You agree to be bound by these Terms.
            </p>
            <div className="mt-8 flex items-center gap-4 text-xs font-bold uppercase tracking-widest text-zinc-400">
              <span>Last Updated: March 2026</span>
              <span>•</span>
              <span>Version 1.0</span>
            </div>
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
                { id: "intro", label: "Introduction" },
                { id: "eligibility", label: "Eligibility" },
                { id: "account", label: "Account Registration" },
                { id: "conduct", label: "User Conduct" },
                { id: "ip", label: "Intellectual Property" },
                { id: "links", label: "Third-Party Links" },
                { id: "disclaimer", label: "Skincare Disclaimer" },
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

            {/* Intro */}
            <section id="intro">
              <p className="text-zinc-600 leading-7">
                This is an agreement between you (&apos;You/User&apos;) and Gracea Cosmetics Private Limited (here in after referred to as &apos;Brownsugar&apos;). These Terms &amp; Conditions govern your access to and use of our Website. By accessing and/or using the Website, You agree to be bound by these Terms. The Terms may be updated by Gracea Cosmetics Private Limited from time to time without notice.
              </p>
            </section>

            {/* Eligibility */}
            <section id="eligibility" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Eligibility
              </h2>
              <ul className="space-y-4">
                <RightItem desc="The Website is only to be accessed and/or used by persons who are competent to contract under laws in force in India." />
                <RightItem desc="Not with standing the above, minors, i.e., persons below the age of 18, and persons with disability, can only access and/or use the Website when under the supervision and/or with prior permission of, a parent and/or such legal guardian." />
                <RightItem desc="By using/accessing the Website, You represent and warrant that you meet the eligibility requirement." />
              </ul>
            </section>

            {/* Account Registration */}
            <section id="account" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Account Registration
              </h2>
              <div className="bg-zinc-50 p-8 rounded-sm border border-zinc-100 space-y-6">
                <p className="text-sm text-zinc-500 mb-4">To access certain features, you may be required to create an account. By registering, you agree to:</p>
                <ul className="space-y-4">
                  <RightItem desc="Provide true, accurate, and complete information." />
                  <RightItem desc="Maintain the confidentiality of your login credentials." />
                  <RightItem desc="Accept responsibility for all activities conducted through your account." />
                </ul>
              </div>
            </section>

            {/* User Conduct */}
            <section id="conduct" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                User Conduct
              </h2>
              <p className="text-zinc-600 leading-7 mb-6">You agree not to:</p>
              <ul className="list-disc pl-5 space-y-2 text-zinc-600 marker:text-zinc-300 mb-8">
                <li>Use the website for unlawful or fraudulent purposes.</li>
                <li>Post or transmit any harmful, abusive, defamatory, or misleading content.</li>
                <li>Interfere with the security, functionality, or performance of the website.</li>
                <li>Attempt unauthorized access to our systems or other user accounts.</li>
              </ul>
              <div className="p-6 bg-red-50/50 border border-red-100 rounded-sm">
                <h4 className="text-xs font-bold uppercase tracking-widest text-red-700 mb-2 flex items-center gap-2">
                  <AlertTriangle size={14} />
                  Notice on Violations
                </h4>
                <p className="text-xs text-red-800 leading-relaxed">
                  Any violation of these Terms may result in suspension or permanent restriction of access.
                </p>
              </div>
            </section>

            {/* Intellectual Property */}
            <section id="ip" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Intellectual Property
              </h2>
              <p className="text-zinc-600 leading-7 mb-6">
                All content available on this website, including but not limited to text, graphics, logos, product descriptions, formulations, images, branding elements, and design, is the exclusive property of Brownsugar and Gracea Cosmetics Private Limited, and is protected under applicable intellectual property laws.
              </p>
              <p className="text-zinc-600 leading-7 font-semibold">
                No content may be copied, reproduced, distributed, modified, or used for commercial purposes without prior written consent from the Company.
              </p>
            </section>

            {/* Third-Party Links */}
            <section id="links" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Links to Third-Party Websites
              </h2>
              <p className="text-zinc-600 leading-7">
                Our website may contain links to third-party websites for your convenience. These external websites are not controlled or operated by the Company. We are not responsible for the content, privacy practices, or policies of any third-party websites. Accessing such links is at your own risk.
              </p>
            </section>

            {/* Skincare Disclaimer */}
            <section id="disclaimer" className="scroll-mt-32 pb-20">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Skincare Disclaimer
              </h2>
              <p className="text-zinc-600 leading-7 mb-6 font-medium">
                Our products are intended for cosmetic use only. Individual results may vary depending on skin type, condition, and usage.
              </p>
              <div className="bg-zinc-50 p-8 rounded-sm border border-zinc-100 space-y-6 mb-8">
                <p className="text-sm text-zinc-500 mb-4 font-bold uppercase tracking-widest">We Recommend:</p>
                <ul className="space-y-4">
                  <RightItem desc="Performing a patch test before applying any product." />
                  <RightItem desc="Reviewing ingredient lists carefully for potential allergens." />
                  <RightItem desc="Consulting a qualified dermatologist in case of sensitive skin or existing skin conditions." />
                </ul>
              </div>
              <p className="text-sm text-zinc-500 leading-relaxed italic border-l-2 border-zinc-200 pl-4">
                The Company shall not be held liable for adverse reactions arising from improper use or failure to follow product instructions.
              </p>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}

// --- Helper Components ---

const RightItem = ({ title, desc }: { title?: string; desc: string }) => (
  <li className="flex items-start gap-3">
    <div className="mt-1 min-w-[16px] text-zinc-400">
      <ChevronRight size={16} />
    </div>
    <div>
      {title && <span className="text-sm font-bold text-zinc-900 block mb-0.5">{title}</span>}
      <span className="text-sm text-zinc-600 leading-relaxed">{desc}</span>
    </div>
  </li>
);