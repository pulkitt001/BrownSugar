"use client";
import React from 'react';

export default function KnowledgeBase() {
  const articles = [
    { title: "Understanding Ceramides", excerpt: "How essential lipids maintain the skin barrier integrity." },
    { title: "The pH Balance", excerpt: "Why we formulate all products between pH 4.5 and 6.0." }
  ];

  return (
    <main className="max-w-[1440px] mx-auto px-6 py-20 bg-white">
      <h1 className="text-4xl font-black uppercase tracking-tighter mb-20 text-center">Clinical Knowledge Base</h1>
      <div className="grid md:grid-cols-2 gap-10 max-w-5xl mx-auto">
        {articles.map((a, i) => (
          <div key={i} className="p-8 bg-zinc-50 hover:bg-zinc-100 transition-colors cursor-pointer group">
            <h2 className="text-xl font-bold mb-4 group-hover:underline underline-offset-4">{a.title}</h2>
            <p className="text-sm text-zinc-500 mb-6">{a.excerpt}</p>
            <span className="text-[10px] font-black uppercase tracking-widest">Read Protocol →</span>
          </div>
        ))}
      </div>
    </main>
  );
}