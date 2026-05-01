"use client";

import React, { useState, useEffect } from "react";
import { CopyX, CheckCircle2, RotateCcw, Box, Mail, Send, Camera, AlertCircle } from "lucide-react";

export default function ReturnPolicyPage() {
  const [activeSection, setActiveSection] = useState("philosophy");

  // Handle scroll spy for active section in TOC
  useEffect(() => {
    const handleScroll = () => {
      const sections = document.querySelectorAll("section[id]");
      let current = "philosophy";

      sections.forEach((section) => {
        const sectionTop = (section as HTMLElement).offsetTop;
        if (window.scrollY >= sectionTop - 150) {
          current = section.getAttribute("id") || "philosophy";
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
              <RotateCcw size={16} />
              <span>Customer Satisfaction</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-light tracking-tight text-zinc-900 mb-6">
              Return & Refund Policy
            </h1>
            <p className="text-lg text-zinc-500 leading-relaxed">
              We stand by the quality of our Dermatologist-recommended formulations. Below are the precise guidelines and processes for returning a product or initiating a refund if things don't go exactly as planned.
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
                { id: "philosophy", label: "Our Guarantee" },
                { id: "conditions", label: "Eligible Cases" },
                { id: "process", label: "How to Initiate Return" },
                { id: "cancellations", label: "Cancellations" },
                { id: "resolution", label: "Resolution & Refunds" },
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

            {/* Our Guarantee */}
            <section id="philosophy" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Our Guarantee to You
              </h2>
              <p className="text-zinc-600 leading-7">
                We at <strong>Brownsugar</strong> have formulated each product to deliver the best possible results with Dermatologist-recommended formulations. We hope you will love our products as much as we do. But in case you wish to return a product, please reach out to us and we will take care of everything for you.
              </p>
            </section>

            {/* Eligible Cases */}
            <section id="conditions" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Eligible Cases for Refund or Replacement
              </h2>
              <p className="text-zinc-600 leading-7 mb-6">
                We offer refunds or replacements in the following cases <strong>ONLY</strong>:
              </p>
              <div className="grid md:grid-cols-2 gap-6">
                <UsageCard icon={<CopyX size={20} />} title="Wrong Product" desc="You received a product different from what you ordered." />
                <UsageCard icon={<Box size={20} className="text-red-500" />} title="Damaged Product" desc="The product arrived damaged or leaked during transit." />
                <UsageCard icon={<AlertCircle size={20} className="text-yellow-600" />} title="Expired Product" desc="The product received has passed its expiry date." />
                <UsageCard icon={<Box size={20} className="opacity-40 hover:opacity-100" />} title="Empty Package" desc="You received a package with nothing inside." />
              </div>
            </section>

            {/* How to Initiate Return */}
            <section id="process" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                How to Initiate a Return
              </h2>
              <div className="space-y-8 text-zinc-600">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-black mb-3 flex items-center gap-2"><Mail size={16} /> Reporting the Issue</h3>
                  <p className="text-sm leading-relaxed mb-4">
                    In case you have received a wrong, damaged or expired product, please send us an email at <a href="mailto:graceacsometics@gmail.com" className="text-black font-semibold hover:underline">graceacsometics@gmail.com</a> or contact us at <strong>7017100603</strong> requesting return/replacement, along with relevant documentary proof such as pictures and relevant emails, within <strong>7 (seven) days</strong> from the date of delivery.
                  </p>
                  <div className="p-4 bg-red-50/50 border border-red-100 rounded-sm">
                    <p className="text-xs text-red-800 leading-relaxed font-semibold">
                      No return or replacement will be entertained by us after the expiration of 7 days from the delivery of the product.
                    </p>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-black mb-3 flex items-center gap-2"><Camera size={16} /> Empty Package Claims</h3>
                  <p className="text-sm leading-relaxed">
                    In cases where you have received a package which seems without weight in the first instance, please <strong>record a video of unboxing</strong> of the package by you to serve as valid proof.
                  </p>
                </div>
              </div>
            </section>

            {/* Cancellations */}
            <section id="cancellations" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Cancellations
              </h2>
              <div className="bg-zinc-50 p-8 rounded-sm border border-zinc-100 space-y-4">
                <p className="text-sm leading-7 text-zinc-600">
                  Orders once shipped out of our dispatch facility <strong>cannot be cancelled</strong>.
                </p>
                <p className="text-sm leading-7 text-zinc-600">
                  However, orders which have not yet been shipped can be safely cancelled from your account dashboard or by contacting support.
                </p>
              </div>
            </section>

            {/* Resolution and Refunds */}
            <section id="resolution" className="scroll-mt-32 pb-20 border-b border-zinc-100">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Resolution & Processing
              </h2>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full border border-zinc-200 flex items-center justify-center shrink-0 mt-1">1</div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900">Request Review</h4>
                    <p className="text-sm text-zinc-500 mt-1 leading-relaxed">Please allow us 48 hours to review your request. Once the request is approved, we will initiate a reverse pickup.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full border border-zinc-200 flex items-center justify-center shrink-0 mt-1">2</div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900">Reverse Pickup</h4>
                    <p className="text-sm text-zinc-500 mt-1 leading-relaxed">Our courier partner will arrive to pick the order up directly from your doorsteps.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center shrink-0 mt-1"><CheckCircle2 size={16} /></div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900">Refund Processing</h4>
                    <p className="text-sm text-zinc-500 mt-1 leading-relaxed">Upon receiving the returned order, our service team will review the same. If the issues described by you are verified, our team will officially initiate a refund within <strong>24 hours</strong>.</p>
                  </div>
                </div>
              </div>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}

// --- Helper Components ---

const UsageCard = ({ icon, title, desc }: { icon: any; title: string; desc: string }) => (
  <div className="bg-zinc-50 p-6 rounded-sm border border-zinc-100 hover:border-zinc-300 transition-colors group">
    <div className="text-zinc-400 mb-4 group-hover:text-black transition-colors">{icon}</div>
    <h3 className="text-xs font-black uppercase tracking-widest text-zinc-900 mb-2">{title}</h3>
    <p className="text-xs text-zinc-500 leading-relaxed">{desc}</p>
  </div>
);