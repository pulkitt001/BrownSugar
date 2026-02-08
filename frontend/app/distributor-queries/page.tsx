"use client";
import React from 'react';

export default function DistributorQueries() {
  return (
    <main className="max-w-[1440px] mx-auto px-6 py-20 bg-white">
      <div className="max-w-xl mx-auto border border-black p-10">
        <h1 className="text-2xl font-black uppercase tracking-tighter mb-8">Partner With Brownsugar</h1>
        <form className="space-y-6">
          <div><label className="text-[10px] font-black uppercase tracking-widest">Business Name</label><input type="text" className="w-full border-b border-zinc-300 py-2 focus:border-black outline-none transition-colors" /></div>
          <div><label className="text-[10px] font-black uppercase tracking-widest">GST Number</label><input type="text" className="w-full border-b border-zinc-300 py-2 focus:border-black outline-none transition-colors" /></div>
          <button className="w-full bg-black text-white py-4 font-black uppercase tracking-widest text-[11px] hover:bg-zinc-800 transition-all">Submit Application</button>
        </form>
      </div>
    </main>
  );
}