import React from 'react';
import { Beaker, ShieldCheck, HeartHandshake, Leaf, Fingerprint, CheckCircle2 } from 'lucide-react';

export const metadata = {
  title: 'About Us | Brownsugar Skincare',
  description: 'At Brownsugar, skincare isn’t just a product—it’s a commitment to honesty, science, and real results.',
};




export default function AboutUs() {
  return (
    <div className="bg-white min-h-screen text-black font-sans">
      
      {/* 1. CLINICAL MINIMALIST HERO */}
      <section className="pt-40 pb-20 px-6 bg-white border-b border-zinc-100">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-end">
          <div>
            <div className="inline-block px-3 py-1 bg-black text-white text-[10px] font-black uppercase tracking-[0.2em] mb-8">
              Clinical & Transparent
            </div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-black uppercase mb-6 leading-[0.95]">
              Science <br /> Backed <br /> Skincare.
            </h1>
          </div>
          <div className="pb-2">
            <p className="text-xl md:text-2xl text-zinc-800 font-medium leading-relaxed border-l-4 border-black pl-6">
              At Brownsugar, skincare isn’t just a product—it’s a commitment to honesty, science, and real results.
            </p>
          </div>
        </div>
      </section>

      {/* 2. THE INTRODUCTION / BRAND STATEMENT */}
      <section className="py-24 px-6 bg-[#F9F9F7]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-12 md:gap-24">
          <div className="md:w-1/3">
            <h2 className="text-3xl font-bold tracking-tight">The Brownsugar Belief</h2>
          </div>
          <div className="md:w-2/3">
            <p className="text-lg md:text-xl leading-relaxed text-zinc-600 font-medium">
              We started with a simple belief: your skin deserves formulations that are not only effective, but also thoughtfully crafted and genuinely safe. In a world full of overwhelming choices and exaggerated claims, we focus on what truly works—science-backed ingredients, transparent formulations, and consistent results you can see and feel.
            </p>
          </div>
        </div>
      </section>

      {/* 3. ALTERNATING BLOCKS (Classic Premium E-commerce Pattern) */}
      <section className="py-12">
        {/* Block 1: Science (Image Left, Text Right) */}
        <div className="max-w-[1440px] mx-auto grid md:grid-cols-2">
          <div className="h-[500px] md:h-[700px] relative">
            <img 
              src="https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=1200&auto=format&fit=crop" 
              alt="Science backed skincare" 
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center p-12 md:p-24 bg-zinc-50">
            <Beaker className="w-8 h-8 text-black mb-6" strokeWidth={1.5} />
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-6">Rooted in Science, Designed for You</h2>
            <p className="text-zinc-600 leading-relaxed text-lg mb-8">
              Every Brownsugar product is developed with a research-first approach. We carefully select active ingredients that are proven to deliver results—whether it’s hydration, brightening, or skin barrier repair. Our formulations are created with a balance of modern skincare science and skin compatibility, ensuring they work with your skin, not against it.
            </p>
            <ul className="space-y-4">
              <li className="flex items-center gap-3 text-zinc-800 font-medium"><CheckCircle2 className="w-5 h-5 text-black" /> Research-first approach</li>
              <li className="flex items-center gap-3 text-zinc-800 font-medium"><CheckCircle2 className="w-5 h-5 text-black" /> Proven active ingredients</li>
              <li className="flex items-center gap-3 text-zinc-800 font-medium"><CheckCircle2 className="w-5 h-5 text-black" /> High skin compatibility</li>
            </ul>
          </div>
        </div>

        {/* Block 2: Testing (Text Left, Image Right) */}
        <div className="max-w-[1440px] mx-auto grid md:grid-cols-2">
          <div className="flex flex-col justify-center p-12 md:p-24 bg-white order-2 md:order-1">
            <ShieldCheck className="w-8 h-8 text-black mb-6" strokeWidth={1.5} />
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-6">Dermatologically Tested</h2>
            <p className="text-zinc-600 leading-relaxed text-lg">
              Your trust matters to us. That’s why all Brownsugar products are dermatologically tested, ensuring they meet strict safety and efficacy standards. We formulate for a wide range of skin types, including sensitive skin, because everyone deserves to feel confident in the products they apply daily.
            </p>
          </div>
          <div className="h-[500px] md:h-[700px] relative order-1 md:order-2">
            <img 
              src="https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=1200&auto=format&fit=crop" 
              alt="Dermatologically tested" 
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4. VIDEO SECTION - Edge to Edge Immersive */}
      <section className="bg-black text-white py-32 px-6 relative overflow-hidden">
         {/* Background Video */}
         <video
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          >
            <source src="/products/7_Step_Facial_Video.mp4" type="video/mp4" />
          </video>
          {/* Subtle gradient to ensure text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>

          <div className="relative z-10 max-w-4xl mx-auto text-center">
            <h2 className="text-4xl md:text-5xl font-bold mb-8 tracking-tight drop-shadow-md">Clinically Proven & Recommended</h2>
            <p className="text-zinc-200 text-lg md:text-xl leading-relaxed mb-10 drop-shadow-md font-medium">
              Our mission is to improve skin health. Dedicated to this purpose, we make one simple promise—to provide advanced skincare backed by science.
            </p>
            <div className="inline-block border border-white/30 px-8 py-4 text-[11px] font-black uppercase tracking-[0.2em] text-white backdrop-blur-sm bg-black/20">
              Approved by Indian Dermatologists
            </div>
          </div>
      </section>

      {/* 5. OUR PILLARS (Premium Card Grid) */}
      <section className="py-24 px-6 bg-zinc-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">The Brownsugar Standard</h2>
            <p className="text-zinc-500 uppercase tracking-widest text-[11px] font-black">Uncompromising Quality</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* A Step We Don't Skip */}
            <div className="bg-white p-10 flex flex-col items-center text-center shadow-sm border border-zinc-100 hover:shadow-xl transition-shadow duration-500 group">
              <div className="w-20 h-20 mb-8 bg-zinc-50 rounded-full flex items-center justify-center text-black group-hover:scale-110 transition-transform duration-500">
                <Fingerprint className="w-8 h-8" strokeWidth={1} />
              </div>
              <h3 className="text-xl font-bold mb-4 tracking-tight">A Step We Don't Skip</h3>
              <p className="text-zinc-600 text-[15px] leading-relaxed">
                Before any product reaches you, we use it on ourselves. Every formula is personally tested by our team to evaluate texture, performance, and real-life results. If it doesn’t meet our expectations, it doesn’t make it to your shelf.
              </p>
            </div>

            {/* Thoughtful Skincare */}
            <div className="bg-white p-10 flex flex-col items-center text-center shadow-sm border border-zinc-100 hover:shadow-xl transition-shadow duration-500 group">
              <div className="w-20 h-20 mb-8 bg-zinc-50 rounded-full flex items-center justify-center text-black group-hover:scale-110 transition-transform duration-500">
                <Leaf className="w-8 h-8" strokeWidth={1} />
              </div>
              <h3 className="text-xl font-bold mb-4 tracking-tight">Thoughtful Skincare</h3>
              <p className="text-zinc-600 text-[15px] leading-relaxed">
                We don’t believe in shortcuts or quick fixes. Our focus is on creating skincare that supports long-term skin health. Minimal yet effective formulations that deliver visible results without unnecessary complexity.
              </p>
            </div>

            
            {/* Our Promise */}
            <div className="bg-white p-10 flex flex-col items-center text-center shadow-sm border border-zinc-100 hover:shadow-xl transition-shadow duration-500 group">
              <div className="w-20 h-20 mb-8 bg-zinc-50 rounded-full flex items-center justify-center text-black group-hover:scale-110 transition-transform duration-500">
                <HeartHandshake className="w-8 h-8" strokeWidth={1} />
              </div>
              <h3 className="text-xl font-bold mb-4 tracking-tight">Our Promise</h3>
              <p className="text-zinc-600 text-[15px] leading-relaxed">
                With Brownsugar, what you see is what you get—no overpromising, no confusion. Just skincare that’s reliable, effective, and made with care.
              </p>
            </div>
          </div>
        </div>
      </section>
      
    </div>
  );
}
