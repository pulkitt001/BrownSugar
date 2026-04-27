"use client";
import React, { useState } from 'react';

export default function FAQPage() {
  const [open, setOpen] = useState<number | null>(null);
  const faqs = [
    { q: "How often should I use the facial kit?", a: "For best results, it is recommended to use the facial kit once every 2–3 weeks." },
    { q: "Can I use this facial kit on sensitive skin?", a: "Since it is dermatologically tested, it is generally safe for sensitive skin. However, we recommend doing a patch test before full application." },
    { q: "Is this facial kit suitable for all skin types?", a: "Yes, the Brownsugar Facial Kit is formulated to suit all skin types, including dry, oily, combination, and sensitive skin." },
    { q: "Does it contain harmful chemicals?", a: "At Brownsugar, we are committed to using only skin-friendly ingredients in all our formulations. Every product is dermatologically approved to ensure safety and effectiveness. We also follow a strict quality practice where each batch is personally tested by our team before it is introduced in the market or listed on our website, so you can trust what you’re putting on your skin." },
    { q: "Can it be used on acne-prone skin?", a: "Brownsugar offers specific products specially formulated for acne-prone skin. Only those targeted products are recommended for this skin type. Other products in the range may not be suitable for extremely acne-prone or sensitive skin. For such concerns, we have developed gel-based formulations with very mild, skin-friendly ingredients to ensure gentle care." },
    { q: "Do I need professional help to use this kit?", a: "No, the kit is easy to use at home with step-by-step instructions included. Now “Be your own Glow Expert” with brownsugar at home" },
    { q: "Can I use makeup after using the facial kit?", a: "Yes, you can apply makeup after the facial, but it is best to let your skin breathe for a few hours for maximum benefit." },
    { q: "Can men use this facial kit?", a: "Yes, the facial kit is suitable for both men and women." },
    { q: "Will it help with dull and tired skin?", a: "Yes, the facial kit is designed to revive dull skin and restore a healthy glow." },
    { q: "Does Brownsugar Products are Cruelty Free ?", a: "Yes, the Brownsugar products are cruelty-free. It's explicitly listed as one of the material features, meaning no animal testing was involved in the development or manufacturing of this product. This makes it a compassionate choice for those who prefer ethical skincare products alongside effective de-tanning benefits." }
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