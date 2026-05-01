"use client";

import React, { useState, useEffect } from "react";
import { ShieldAlert, AlertTriangle, ShieldCheck, Info } from "lucide-react";

export default function DisclaimerPage() {
  const [activeSection, setActiveSection] = useState("fraud-warning");

  // Handle scroll spy for active section in TOC
  useEffect(() => {
    const handleScroll = () => {
      const sections = document.querySelectorAll("section[id]");
      let current = "fraud-warning";

      sections.forEach((section) => {
        const sectionTop = (section as HTMLElement).offsetTop;
        if (window.scrollY >= sectionTop - 150) {
          current = section.getAttribute("id") || "fraud-warning";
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
              <ShieldAlert size={16} />
              <span>Legal & Compliance</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-light tracking-tight text-zinc-900 mb-6">
              Disclaimer
            </h1>
            <p className="text-lg text-zinc-500 leading-relaxed">
              Important notices regarding fraudulent communications and medical guidance for our products. Please read carefully.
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
                { id: "fraud-warning", label: "Fraud Warning" },
                { id: "medical-disclaimer", label: "Medical Disclaimer" },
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

            {/* Fraud Warning */}
            <section id="fraud-warning">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100 flex items-center gap-3">
                <AlertTriangle size={24} className="text-red-500" />
                Fraud Warning & Communications
              </h2>

              <div className="space-y-6 text-zinc-600 leading-relaxed">
                <p>
                  It has come to the notice of Brownsugar that calls and communications are being sent in its name inviting customers to purchase products from our website (Brownsugar - Honest, Authentic & Affordable Skincare Products - www.brownsugarcosmetics.com) in exchange for gifts. Further, it has also come to our notice that such invitations are being made to transfer payments to bank accounts not belonging to Brownsugar. We clarify that we have not and will not make any calls or communications of such nature.
                </p>

                <div className="bg-red-50/50 border border-red-100 p-6 rounded-sm">
                  <h4 className="text-sm font-bold uppercase tracking-widest text-red-700 mb-3 flex items-center gap-2">
                    <ShieldCheck size={16} />
                    Customer Caution
                  </h4>
                  <p className="text-sm text-red-800 leading-relaxed mb-4">
                    We caution customers against responding to such offers and communications in any manner or make any remittance consequent to such offers or communications. These offers are fraudulent, and we urge the customers to immediately intimate our customer support at <strong>graceacsometics@gmail.com</strong> and/or register a complaint with the local police or cyber-crime authorities when you receive such offers or become victim of any such fraud.
                  </p>
                  <p className="text-sm text-red-800 font-semibold border-t border-red-200/50 pt-4">
                    Brownsugar does not take any responsibility for recovering moneys remitted in response to such bogus communication.
                  </p>
                </div>
              </div>
            </section>

            {/* Medical Disclaimer */}
            <section id="medical-disclaimer" className="scroll-mt-32 pb-20">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100 flex items-center gap-3">
                <Info size={24} className="text-black" />
                Medical & Product Disclaimer
              </h2>

              <div className="bg-zinc-50 p-8 rounded-sm border border-zinc-100 space-y-6">
                <p className="text-zinc-600 leading-7">
                  Brownsugar Clinical products are for <strong>topical use only</strong>. Our kits contain active clinical ingredients which may cause sensitivity. Information provided is for educational purposes and is not intended to substitute for professional medical advice, diagnosis, or treatment.
                </p>

                <div className="pl-4 border-l-2 border-zinc-200">
                  <p className="text-sm text-zinc-500 leading-relaxed font-bold uppercase tracking-widest mb-1">Recommendation:</p>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    Always perform a patch test before first application. If irritation occurs, discontinue use immediately and consult a dermatologist.
                  </p>
                </div>
              </div>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}