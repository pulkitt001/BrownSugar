"use client";
import React from 'react';

export default function Disclaimer() {
  return (
    <main className="max-w-[1440px] mx-auto px-6 py-20 bg-white">
      <div className="max-w-3xl mx-auto space-y-8">
        <h1 className="text-4xl font-black uppercase tracking-tighter border-b pb-8">Medical Disclaimer</h1>
        <p className="text-sm text-zinc-600 leading-relaxed font-medium">
          Brownsugar Clinical products are for topical use only. Our kits contain active clinical ingredients which may cause sensitivity. Information provided is for educational purposes and is not intended to substitute for professional medical advice, diagnosis, or treatment.
        </p>
        <p className="text-sm text-zinc-600 leading-relaxed font-medium">
          Always perform a patch test before first application. If irritation occurs, discontinue use immediately and consult a dermatologist.
        </p>
      </div>
    </main>
  );
}