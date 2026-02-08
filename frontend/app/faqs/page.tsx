"use client";
import React, { useState } from 'react';

export default function FAQPage() {
  const [open, setOpen] = useState<number | null>(null);
  const faqs = [
    { q: "Is the Hydra Boost kit safe for daily use?", a: "No, our kits are high-potency professional treatments. We recommend use once every 15 days." },
    { q: "Do products contain parabens?", a: "Brownsugar kits are formulated without parabens, sulfates, or artificial fragrances." }
  ];

  return (
    <main className="max-w-[1440px] mx-auto px-6 py-20 bg-white">
      <h1 className="text-4xl font-black uppercase tracking-tighter text-center mb-20">Frequently Asked Questions</h1>
      <div className="max-w-2xl mx-auto">
        {faqs.map((f, i) => (
          <div key={i} className="border-b border-zinc-100">
            <button onClick={() => setOpen(open === i ? null : i)} className="w-full py-6 flex justify-between items-center text-sm font-bold uppercase tracking-tight text-left">
              {f.q} <span>{open === i ? '—' : '+'}</span>
            </button>
            {open === i && <p className="pb-8 text-sm text-zinc-500 leading-relaxed">{f.a}</p>}
          </div>
        ))}
      </div>
    </main>
  );
}