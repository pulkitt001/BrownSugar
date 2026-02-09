"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronRight, ShieldCheck, Lock, Eye } from "lucide-react";

export default function PrivacyNoticePage() {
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
              Privacy Notice
            </h1>
            <p className="text-lg text-zinc-500 leading-relaxed">
              We value your trust. This document outlines how we collect, use, and protect your personal data in a transparent and secure manner.
            </p>
            <div className="mt-8 flex items-center gap-4 text-xs font-bold uppercase tracking-widest text-zinc-400">
              <span>Last Updated: February 2024</span>
              <span>•</span>
              <span>Version 2.1</span>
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
                { id: "key-terms", label: "Key Terms" },
                { id: "rights", label: "Your Rights & Choices" },
                { id: "collection", label: "Data We Collect" },
                { id: "usage", label: "How We Use Data" },
                { id: "cookies", label: "Cookies & Tracking" },
                { id: "sharing", label: "Sharing & Disclosure" },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className={`block w-full text-left px-3 py-2 text-[11px] font-bold uppercase tracking-widest transition-all border-l-2 ${
                    activeSection === item.id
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
                This Privacy Notice describes Our policies and procedures on the collection, use, and disclosure of Your information when You use the Service and tells You about Your privacy rights and how the law protects You. We use Your Personal data to provide and improve the Service. By using the Service, You agree to the collection and use of information in accordance with this Privacy Notice.
              </p>
            </section>

            {/* Key Terms - Styled as a Grid */}
            <section id="key-terms" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Key Terms You Should Know
              </h2>
              <div className="grid md:grid-cols-2 gap-x-12 gap-y-10">
                <Term 
                  title="Account" 
                  desc="A unique account created for You to access our Service or parts of our Service." 
                />
                <Term 
                  title="Personal Data" 
                  desc="Any information that relates to an identified or identifiable individual. This includes name, email, phone number, etc." 
                />
                <Term 
                  title="Cookies" 
                  desc="Small files that are placed on Your computer, mobile device or any other device by a website, containing the details of Your browsing history." 
                />
                <Term 
                  title="Data Controller" 
                  desc="Refers to the company as the legal person which alone or jointly with others determines the purposes and means of the processing of Personal Data." 
                />
                <Term 
                  title="Service Provider" 
                  desc="Any natural or legal person who processes the data on behalf of the Company. Third-party companies employed to facilitate the Service." 
                />
                <Term 
                  title="Usage Data" 
                  desc="Data collected automatically, either generated by the use of the Service or from the Service infrastructure itself (e.g., duration of a page visit)." 
                />
              </div>
            </section>

            {/* Your Rights */}
            <section id="rights" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Your Rights & Choices
              </h2>
              <div className="bg-zinc-50 p-8 rounded-sm border border-zinc-100 space-y-6">
                <p className="text-sm text-zinc-500 mb-4">You have specific rights regarding your personal information:</p>
                <ul className="space-y-4">
                  <RightItem title="Right to Access" desc="You can request copies of your personal data." />
                  <RightItem title="Right to Rectification" desc="You can request that we correct any information you believe is inaccurate." />
                  <RightItem title="Right to Erasure" desc="You can request that we erase your personal data, under certain conditions." />
                  <RightItem title="Right to Object" desc="You have the right to object to our processing of your personal data." />
                </ul>
              </div>
            </section>

            {/* Data Collection */}
            <section id="collection" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                What Personal Data is Collected?
              </h2>
              <div className="space-y-8 text-zinc-600">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-black mb-3">Personally Identifiable Information (PII)</h3>
                  <p className="text-sm leading-relaxed mb-4">
                    While using Our Service, We may ask You to provide Us with certain personally identifiable information that can be used to contact or identify You. This may include, but is not limited to:
                  </p>
                  <ul className="list-disc pl-5 space-y-2 text-sm marker:text-zinc-300">
                    <li>Email address</li>
                    <li>First name and last name</li>
                    <li>Phone number</li>
                    <li>Address, State, Province, ZIP/Postal code, City</li>
                    <li>Usage Data & Cookies</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-black mb-3">Ways in Which We Collect Data</h3>
                  <p className="text-sm leading-relaxed">
                    We collect data directly when you register, make a purchase, or sign up for newsletters. We also collect data automatically through cookies and tracking technologies when you browse our store.
                  </p>
                </div>
              </div>
            </section>

            {/* Usage */}
            <section id="usage" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                How We Use Your Information
              </h2>
              <div className="grid md:grid-cols-3 gap-6">
                <UsageCard icon={<Lock size={20} />} title="Provide Service" desc="To monitor the usage of our Service and facilitate payments." />
                <UsageCard icon={<Eye size={20} />} title="Improve Experience" desc="To understand how users interact with our website to improve UX." />
                <UsageCard icon={<ShieldCheck size={20} />} title="Security" desc="To detect, prevent and address technical issues and fraud." />
              </div>
            </section>

            {/* Cookies */}
            <section id="cookies" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Cookies & Tracking Technologies
              </h2>
              <p className="text-zinc-600 leading-7 mb-6">
                We use Cookies and similar tracking technologies to track the activity on Our Service and store certain information. Tracking technologies used are beacons, tags, and scripts to collect and track information and to improve and analyze Our Service.
              </p>
              <div className="p-6 bg-yellow-50/50 border border-yellow-100 rounded-sm">
                 <h4 className="text-xs font-bold uppercase tracking-widest text-yellow-700 mb-2">Note on Consent</h4>
                 <p className="text-xs text-yellow-800 leading-relaxed">
                   You can instruct Your browser to refuse all Cookies or to indicate when a Cookie is being sent. However, if You do not accept Cookies, You may not be able to use some parts of our Service.
                 </p>
              </div>
            </section>

             {/* Sharing */}
             <section id="sharing" className="scroll-mt-32 pb-20">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Sharing and Disclosure
              </h2>
              <p className="text-zinc-600 leading-7">
                We may share Your personal information in the following situations: 
                <br /><br />
                <strong>With Service Providers:</strong> To monitor and analyze the use of our Service, to contact You.
                <br />
                <strong>For business transfers:</strong> In connection with, or during negotiations of, any merger, sale of Company assets, financing, or acquisition of all or a portion of Our business to another company.
                <br />
                <strong>With Affiliates:</strong> In which case we will require those affiliates to honor this Privacy Notice.
              </p>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}

// --- Helper Components for Cleaner Code ---

const Term = ({ title, desc }: { title: string; desc: string }) => (
  <div>
    <h3 className="text-xs font-black uppercase tracking-widest text-zinc-900 mb-2">{title}</h3>
    <p className="text-sm text-zinc-500 leading-relaxed border-l-2 border-zinc-100 pl-3">{desc}</p>
  </div>
);

const RightItem = ({ title, desc }: { title: string; desc: string }) => (
  <li className="flex items-start gap-3">
    <div className="mt-1 min-w-[16px] text-zinc-400">
      <ChevronRight size={16} />
    </div>
    <div>
      <span className="text-sm font-bold text-zinc-900 block mb-0.5">{title}</span>
      <span className="text-xs text-zinc-500">{desc}</span>
    </div>
  </li>
);

const UsageCard = ({ icon, title, desc }: { icon: any; title: string; desc: string }) => (
  <div className="bg-zinc-50 p-6 rounded-sm border border-zinc-100 hover:border-zinc-300 transition-colors group">
    <div className="text-zinc-400 mb-4 group-hover:text-black transition-colors">{icon}</div>
    <h3 className="text-xs font-black uppercase tracking-widest text-zinc-900 mb-2">{title}</h3>
    <p className="text-xs text-zinc-500 leading-relaxed">{desc}</p>
  </div>
);