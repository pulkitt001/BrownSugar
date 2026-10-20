"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import StarRating from "@/components/StarRating";

export default function ProductReviews({ productId }: { productId: string }) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(5);
  
  // Form states
  const [showForm, setShowForm] = useState(false);
  const [userName, setUserName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitStatus, setSubmitStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");

  useEffect(() => {
    const fetchReviews = async () => {
      const { data } = await supabase
        .from("reviews")
        .select("*")
        .eq("product_id", productId)
        .eq("status", "approved")
        .order("created_at", { ascending: false });
      
      if (data) setReviews(data);
      setLoading(false);
    };
    if (productId) fetchReviews();
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim() || !comment.trim() || !productId) return;
    setSubmitStatus("submitting");

    const { error } = await supabase.from("reviews").insert([
      { 
        product_id: productId, 
        user_name: userName.trim(), 
        rating: Math.max(1, Math.min(5, Number(rating))), 
        comment: comment.trim(),
        status: 'pending' // Enforce pending status so all reviews require moderation
      }
    ]);

    if (!error) {
      setSubmitStatus("success");
      setUserName("");
      setComment("");
      setRating(5);
      setTimeout(() => setShowForm(false), 3500);
    } else {
      setSubmitStatus("error");
    }
  };


  // Calculations
  const totalReviews = reviews.length;
  const averageRating = totalReviews > 0 ? (reviews.reduce((acc, rev) => acc + rev.rating, 0) / totalReviews).toFixed(1) : "5.0";
  
  const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach(r => {
    if (ratingCounts[r.rating as keyof typeof ratingCounts] !== undefined) {
      ratingCounts[r.rating as keyof typeof ratingCounts]++;
    }
  });

  const visibleReviews = reviews.slice(0, visibleCount);

  return (
    <section className="py-16 md:py-24 border-t border-gray-200 text-black max-w-[1440px] mx-auto px-4 md:px-10">
      
      {/* 🔹 CENTERED AGGREGATE STATS & FORM */}
      <div className="flex flex-col items-center max-w-2xl mx-auto mb-16 text-center">
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-8">Customer Reviews</h2>
        
        <div className="flex items-center justify-center gap-6 mb-8">
          <span className="text-6xl md:text-8xl font-medium tracking-tighter leading-none">{averageRating}</span>
          <div className="flex flex-col gap-1 items-start">
            <StarRating rating={Number(averageRating)} size={24} />
            <span className="text-xs text-gray-500 font-medium tracking-wide mt-1">Based on {totalReviews} reviews</span>
          </div>
        </div>

        {/* Progress Bars */}
        <div className="w-full max-w-[320px] flex flex-col gap-3 mb-10">
          {[5, 4, 3, 2, 1].map(stars => (
            <div key={stars} className="flex items-center gap-3">
              <div className="flex items-center gap-1 w-8 shrink-0 justify-end">
                <span className="text-xs font-semibold">{stars}</span>
                <span className="text-[10px] text-black">★</span>
              </div>
              <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-black rounded-full" 
                  style={{ width: `${totalReviews > 0 ? (ratingCounts[stars as keyof typeof ratingCounts] / totalReviews) * 100 : 0}%` }}
                ></div>
              </div>
              <span className="text-xs text-gray-400 w-6 text-left shrink-0">{ratingCounts[stars as keyof typeof ratingCounts]}</span>
            </div>
          ))}
        </div>

        <button 
          onClick={() => setShowForm(!showForm)}
          className="w-full max-w-[320px] bg-black text-white py-4 text-[11px] font-black uppercase tracking-[0.2em] hover:bg-gray-800 transition shadow-[0_4px_0_0_rgba(0,0,0,1)] hover:shadow-none hover:translate-y-[2px]"
        >
          {showForm ? "Cancel Review" : "Write a Review"}
        </button>

        {/* WRITE REVIEW FORM */}
        {showForm && (
           <div className="w-full max-w-[500px] bg-[#fafafa] p-6 md:p-8 border border-gray-100 mt-8 text-left animate-in fade-in slide-in-from-top-4 duration-500 rounded-sm">
             <h3 className="text-lg font-bold mb-6 tracking-tight text-center">Write your review</h3>
             {submitStatus === "success" ? (
                <div className="p-6 border border-green-200 bg-green-50 text-green-800 rounded-sm text-center">
                  <p className="font-semibold text-sm">Thank you for your feedback!</p>
                  <p className="text-xs mt-2 opacity-80">Your review will be visible once approved by our moderation team.</p>
                </div>
             ) : (
               <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                 <div className="flex flex-col items-center">
                   <label className="block text-[10px] font-black uppercase tracking-widest text-gray-500 mb-3">Overall Rating</label>
                   <div className="flex gap-2">
                     {[1, 2, 3, 4, 5].map((num) => (
                       <button
                         key={num}
                         type="button"
                         onClick={() => setRating(num)}
                         className={`text-3xl transition-transform hover:scale-110 ${num <= rating ? 'text-black' : 'text-gray-200'}`}
                       >
                         ★
                       </button>
                     ))}
                   </div>
                 </div>

                 <div>
                   <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Name</label>
                   <input
                     required
                     type="text"
                     value={userName}
                     onChange={(e) => setUserName(e.target.value)}
                     className="w-full border-b border-gray-300 py-3 text-sm focus:border-black outline-none transition bg-transparent placeholder-gray-300"
                     placeholder="Enter your name"
                   />
                 </div>

                 <div>
                   <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Your Review</label>
                   <textarea
                     required
                     value={comment}
                     onChange={(e) => setComment(e.target.value)}
                     className="w-full border-b border-gray-300 py-3 text-sm focus:border-black outline-none transition resize-none min-h-[100px] bg-transparent placeholder-gray-300"
                     placeholder="Tell us what you loved (or didn't)..."
                   />
                 </div>

                 <button
                   type="submit"
                   disabled={submitStatus === "submitting"}
                   className="w-full bg-black text-white font-black uppercase tracking-widest text-[11px] py-4 mt-2 hover:bg-gray-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
                 >
                   {submitStatus === "submitting" ? "Submitting..." : "Submit Review"}
                 </button>
                 
                 {submitStatus === "error" && (
                   <p className="text-red-500 text-xs font-semibold text-center mt-2">Connection error. Please try again.</p>
                 )}
               </form>
             )}
           </div>
        )}
      </div>

      {/* 🔹 CENTERED REVIEWS LIST WITH PAGINATION */}
      <div className="w-full max-w-[800px] mx-auto border-t border-gray-100 pt-8">
        <div>
          {loading ? (
            <div className="flex items-center justify-center py-20 text-[10px] font-black uppercase tracking-widest text-gray-300">Loading reviews...</div>
          ) : reviews.length === 0 ? (
            <div className="py-20 text-center">
              <p className="text-[13px] font-medium text-gray-500">There are no reviews for this product yet.</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {visibleReviews.map((rev) => (
                <div key={rev.id} className="py-8 border-b border-gray-100 last:border-0 hover:bg-[#fafafa] transition-colors -mx-4 px-4 rounded-sm">
                  <div className="flex items-center gap-4 mb-3">
                    <StarRating rating={rev.rating} size={16} />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                      {new Date(rev.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-sm font-bold tracking-tight text-black">{rev.user_name}</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                    <span className="text-[9px] font-black text-black uppercase tracking-[0.2em]">Verified Buyer</span>
                  </div>

                  <p className="text-sm md:text-base leading-relaxed text-gray-600 font-medium">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 🔹 SHOW MORE BUTTON */}
        {visibleCount < totalReviews && (
          <div className="flex justify-center mt-10">
            <button 
              onClick={() => setVisibleCount(prev => prev + 5)}
              className="border border-black text-black px-8 py-3 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-black hover:text-white transition-colors"
            >
              Show More Reviews
            </button>
          </div>
        )}
      </div>

    </section>
  );
}
