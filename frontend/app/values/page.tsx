"use client";
import React from 'react';

export default function OurValues() {
  const values = [
    { title: "Transparency", desc: "Full disclosure of all ingredients and their concentrations." },
    { title: "Efficacy", desc: "Formulations backed by clinical science to ensure visible results." },
    { title: "Clean Science", desc: "Fragrance-free and essential oil-free kits for skin safety." }
  ];

  return (
    <main className="max-w-[1440px] mx-auto px-6 py-20 bg-white text-black">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="text-[11px] font-black uppercase tracking-[0.5em] text-zinc-400 mb-4">Core Principles</h2>
        <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter mb-16">The Brownsugar Standard</h1>
        <div className="grid md:grid-cols-3 gap-12 text-left">
          {values.map((v, i) => (
            <div key={i} className="border-t border-black pt-8">
              <h3 className="text-sm font-black uppercase tracking-widest mb-4">{v.title}</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}