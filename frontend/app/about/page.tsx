import React from 'react';

export default function AboutUs() {
  return (
    <div className="bg-white min-h-screen text-black">
      {/* SECTION 1: HERO - OUR ASPIRATION */}
      <section className="pt-24 pb-16 px-6 text-center border-b border-gray-100">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-8">Our Aspiration</h1>
          <p className="text-lg md:text-xl leading-relaxed text-gray-800">
            At Brownsugar Skincare, we aim to make skincare simple, honest, and backed by science. 
            We aim to eliminate the guesswork from skincare, empowering individuals with 
            trustworthy products and knowledge to make informed choices.
          </p>
        </div>
      </section>

      {/* SECTION 2: CLINICAL TRUST (BLACK SECTION) */}
      <section className="bg-black text-white py-20 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-12">
          <div className="md:w-1/2">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Clinically Proven & Recommended by Dermatologists</h2>
            <p className="text-gray-400 text-lg leading-relaxed mb-8">
              Our mission is to improve skin health. Dedicated to this purpose, we make one simple promise—to provide advanced skincare backed by science.
            </p>
            <div className="inline-block border border-gray-700 px-6 py-3 rounded-sm uppercase tracking-widest text-sm">
              Approved by Indian Dermatologists
            </div>
          </div>
          {/* <div className="md:w-1/2 w-full aspect-video bg-gray-900 flex items-center justify-center relative overflow-hidden group"> */}
            {/* Replace with your video/image asset: 7_Step_Facial_Video */}
            {/* <div className="absolute inset-0 bg-opacity-20 bg-black group-hover:bg-opacity-10 transition-all cursor-pointer flex items-center justify-center">
               <div className="w-16 h-16 border-2 border-white rounded-full flex items-center justify-center">
                  <div className="w-0 h-0 border-t-[10px] border-t-transparent border-l-[15px] border-l-white border-b-[10px] border-b-transparent ml-1"></div>
               </div>
            </div>
            <p className="text-gray-500 text-xs">Clinical Testing Lab Footage</p>
          </div> */}
          <div className="md:w-1/2 w-full aspect-video bg-gray-100 relative overflow-hidden group">
  {/* 🔹 ACTUAL VIDEO TAG */}
  <video
    autoPlay
    muted
    loop
    playsInline
    className="w-full h-full object-cover"
  >
    {/* Ensure the filename matches exactly what is in your public/products folder */}
    <source src="/products/7_Step_Facial_Video.mp4" type="video/mp4" />
    Your browser does not support the video tag.
  </video>

  {/* 🔹 MINIMALIST OVERLAY */}
  <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-all duration-500 flex flex-col items-center justify-center">
    {/* Play Icon - purely aesthetic for the minimalist look since video is autoplay */}
    <div className="w-14 h-14 border border-white/50 rounded-full flex items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
      <div className="w-0 h-0 border-t-[8px] border-t-transparent border-l-[12px] border-l-white border-b-[8px] border-b-transparent ml-1"></div>
    </div>
    
    {/* Sourced claim from Catalogue Page 2 */}
    <div className="absolute bottom-4 left-4">
       <p className="text-white text-[10px] uppercase font-bold tracking-[0.2em] drop-shadow-md">
         Clinical Testing Lab Footage
       </p>
    </div>
  </div>
</div>
        </div>
      </section>

      {/* SECTION 3: CORE VALUES */}
      <section className="py-24 px-6 bg-[#F9F9F7]">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-16">Our Values</h2>
          <div className="grid md:grid-cols-2 gap-px bg-gray-200">
            {/* High Performance */}
            <div className="bg-[#F9F9F7] p-12 flex flex-col items-center text-center">
              <div className="w-12 h-12 mb-8 border border-black flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <h3 className="text-2xl font-bold mb-4">High-Performance</h3>
              <p className="text-gray-600 leading-relaxed max-w-sm">
                We deliver exceptional results through dedication, expertise, and a focus on quality. 
                Formulated using high-performance ingredients in the right concentrations.
              </p>
            </div>

            {/* Transparency */}
            <div className="bg-[#F9F9F7] p-12 flex flex-col items-center text-center">
              <div className="w-12 h-12 mb-8 border border-black flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <h3 className="text-2xl font-bold mb-4">Transparency</h3>
              <p className="text-gray-600 leading-relaxed max-w-sm">
                We believe in being honest and clear, whether it's about our ingredients or how we communicate 
                our clinical results.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: GLOBAL EXPANSION MAP */}
      <section className="py-24 px-6 text-center border-t border-gray-100">
        <h2 className="text-3xl font-bold mb-4">First Time In India</h2>
        <p className="text-gray-500 mb-12">Bringing advanced Nanofibre Techno to the Indian beauty landscape.</p>
        <div className="max-w-5xl mx-auto opacity-40 grayscale">
           {/* You can use a Dot-map SVG here to show expansion */}
           <img src="https://upload.wikimedia.org/wikipedia/commons/b/bc/World_map_dots.svg" alt="Map" className="w-full" />
        </div>
      </section>
    </div>
  );
}