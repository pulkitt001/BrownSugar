"use client";

import React, { useState, useEffect } from "react";
import { Truck, AlertCircle, Phone, MapPin, Package, Globe } from "lucide-react";

export default function ShippingPolicyPage() {
  const [activeSection, setActiveSection] = useState("delivery-coverage");

  // Handle scroll spy for active section in TOC
  useEffect(() => {
    const handleScroll = () => {
      const sections = document.querySelectorAll("section[id]");
      let current = "delivery-coverage";

      sections.forEach((section) => {
        const sectionTop = (section as HTMLElement).offsetTop;
        if (window.scrollY >= sectionTop - 150) {
          current = section.getAttribute("id") || "delivery-coverage";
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
              <Truck size={16} />
              <span>Logistics & Shipping</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-light tracking-tight text-zinc-900 mb-6">
              Shipping Policy
            </h1>
            <p className="text-lg text-zinc-500 leading-relaxed">
              We ensure fast, reliable delivery so your skincare essentials reach you securely. This document outlines our shipping practices, timelines, and coverage across India and globally.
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
                { id: "delivery-coverage", label: "Delivery Coverage & Processing" },
                { id: "delivery-contact", label: "Delivery & Contact" },
                { id: "fees-cases", label: "Fees & Special Cases" },
                { id: "handling", label: "Order & Address Handling" },
                { id: "attempts-multiple", label: "Attempts & Multiple Products" },
                { id: "international", label: "International Shipping" },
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

            {/* Delivery Coverage and Processing */}
            <section id="delivery-coverage" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Delivery Coverage and Processing
              </h2>
              <div className="grid md:grid-cols-2 gap-x-12 gap-y-10">
                <Term
                  title="Delivery Coverage"
                  desc="Brownsugar delivers products to over 20,000 unique Pin Codes across India."
                />
                <Term
                  title="Shipping Timeframe"
                  desc="Orders are typically shipped within 48 working hours after receipt. Delivery by our logistics partner usually takes 2 to 10 days."
                />
                <Term
                  title="Major Cities"
                  desc="Customers in major cities like Delhi, Mumbai, Kolkata, and Bangalore can expect delivery within 3 days."
                />
                <Term
                  title="Variables"
                  desc="Delivery times may vary based on location, accessibility, or unforeseen circumstances like natural calamities."
                />
              </div>
            </section>

            {/* Delivery and Contact */}
            <section id="delivery-contact" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Delivery and Contact
              </h2>
              <div className="space-y-8 text-zinc-600">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-black mb-3 flex items-center gap-2"><Phone size={16} /> Delivery Issues</h3>
                  <p className="text-sm leading-relaxed mb-4">
                    If you haven't received your order within 10 days, contact us at <a href="mailto:graceacsometics@gmail.com" className="text-black font-semibold hover:underline">graceacsometics@gmail.com</a> or <strong>+91 7017100603</strong>.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-black mb-3 flex items-center gap-2"><MapPin size={16} /> Undeliverable Pin Codes</h3>
                  <p className="text-sm leading-relaxed">
                    We check deliverability to your location based on the Pin Code at the time of order placement and also subsequently. In case you are able to place your order and subsequently the Pin Code becomes unserviceable, we will cancel your order and refund your money (in case of pre-paid orders) within 48 hours.
                  </p>
                </div>
              </div>
            </section>

            {/* Fees and Special Cases */}
            <section id="fees-cases" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Shipping Fees and Special Cases
              </h2>
              <div className="grid md:grid-cols-2 gap-6">
                <UsageCard
                  icon={<AlertCircle size={20} />}
                  title="Cash on Delivery Fee"
                  desc="An additional ₹40 shipping fee applies for Cash on Delivery orders to process the handling fee on behalf of our logistics delivery partners."
                />
                <UsageCard
                  icon={<Package size={20} />}
                  title="Damaged / Different Products"
                  desc="If you receive a damaged or incorrect product, contact us at graceacsometics@gmail.com or +91 7017100603; refer to our Return Policy. Delivery partners will not be able to assist in such cases."
                />
              </div>
            </section>

            {/* Order and Address Handling */}
            <section id="handling" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Order and Address Handling
              </h2>
              <div className="bg-zinc-50 p-8 rounded-sm border border-zinc-100 space-y-6">
                <p className="text-sm text-zinc-500 mb-4">Critical policies regarding your order addressing:</p>
                <ul className="space-y-4">
                  <RightItem title="Address Accuracy" desc="Ensure full and correct addresses including Pin Code are provided. Each order ships to a single specified address." />
                  <RightItem title="No Changes Post-Placement" desc="Orders and addresses cannot be changed post-placement of order. Please verify carefully before checkout." />
                  <RightItem title="Order Cancellation" desc="In exceptional cases, orders may be cancelled due to unserviceability, and refunds for prepaid orders will be credited within 48 hours of cancellation." />
                </ul>
              </div>
            </section>

            {/* Delivery Attempts and Multiple Products */}
            <section id="attempts-multiple" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                Delivery Attempts and Multiple Products
              </h2>
              <div className="space-y-8 text-zinc-600">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-black mb-3 flex items-center gap-2"><Truck size={16} /> Delivery Attempts</h3>
                  <p className="text-sm leading-relaxed mb-4">
                    Couriers and delivery partners make three delivery attempts. On failure, we'll contact you to arrange delivery before the package is returned to our fulfillment facility.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-black mb-3 flex items-center gap-2"><Package size={16} /> Multiple Products</h3>
                  <p className="text-sm leading-relaxed mb-4">
                    Orders with multiple products may ship in separate packages with individual tracking numbers, potentially extending delivery time.
                  </p>
                </div>
              </div>
            </section>

            {/* International */}
            <section id="international" className="scroll-mt-32">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8 pb-4 border-b border-zinc-100">
                International Shipping
              </h2>
              <div className="p-6 bg-blue-50/50 border border-blue-100 rounded-sm mb-6">
                <h4 className="text-xs font-bold uppercase tracking-widest text-blue-700 mb-2 flex items-center gap-2"><Globe size={14} /> Global Availability</h4>
                <p className="text-xs text-blue-800 leading-relaxed">
                  We ship internationally to countries like the US, UK, UAE, Malaysia, and Indonesia from the nearest warehouse for faster delivery.
                </p>
              </div>
              <p className="text-zinc-600 leading-7 mb-6">
                For location-specific international shipping options, visit our global website at <a href="https://global.beBrownsugar.co/" className="text-blue-600 hover:underline">https://global.beBrownsugar.co/</a>.
              </p>
            </section>

            {/* Contact */}
            <section className="scroll-mt-32 pb-20 border-t border-zinc-100 pt-16">
              <h2 className="text-2xl font-light tracking-tight text-zinc-900 mb-8">
                Contact for Assistance
              </h2>
              <p className="text-zinc-600 leading-7">
                For shipping queries or concerns, you can contact us securely at:
                <br /><br />
                <strong>Email:</strong> <a href="mailto:graceacsometics@gmail.com" className="text-black font-semibold hover:underline">graceacsometics@gmail.com</a>
                <br />
                <strong>Phone:</strong> +91 7017100603
                <br /><br />
                <span className="text-xs text-zinc-400 italic">Notes: Delivery times are estimates and subject to factors affecting logistics. Refer to our Return Policy for return-related details.</span>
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
    <div className="mt-1 min-w-[32px] w-8 h-8 rounded-full border border-zinc-200 flex items-center justify-center text-zinc-400 text-xs font-black">
      !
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