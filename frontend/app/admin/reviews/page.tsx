"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const getAuthHeaders = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return {
      'Content-Type': 'application/json',
      ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
    };
  };

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/admin/reviews', { headers, cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setReviews(json.reviews || []);
      } else {
        const { data, error } = await supabase
          .from("reviews")
          .select("*, products(name)")
          .order("created_at", { ascending: false });
        if (!error && data) setReviews(data);
      }
    } catch (err) {
      console.error('Error loading reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/admin/reviews', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      } else {
        const errJson = await res.json().catch(() => ({}));
        alert(`Error updating review: ${errJson.error || 'Server error'}`);
      }
    } catch (err: any) {
      alert(`Error updating review: ${err.message || 'Network error'}`);
    }
  };

  const deleteReview = async (id: string) => {
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/admin/reviews?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
      } else {
        const errJson = await res.json().catch(() => ({}));
        alert(`Error deleting review: ${errJson.error || 'Server error'}`);
      }
    } catch (err: any) {
      alert(`Error deleting review: ${err.message || 'Network error'}`);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto font-sans text-black bg-white min-h-screen">
      <div className="flex justify-between items-end mb-8 border-b pb-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">Manage Reviews</h1>
          <p className="text-sm text-gray-500 font-bold uppercase tracking-widest mt-1">
            Approve or reject customer feedback
          </p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm font-bold text-gray-500">No reviews found.</p>
      ) : (
        <div className="bg-white border border-gray-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 uppercase tracking-widest text-[10px] text-gray-500 font-black">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Comment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((review) => (
                <tr key={review.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition">
                  <td className="px-4 py-3 font-semibold text-[13px]">{review.products?.name || "Unknown Product"}</td>
                  <td className="px-4 py-3 text-[13px]">{review.user_name}</td>
                  <td className="px-4 py-3 text-[13px] font-bold text-yellow-500">
                    <span className="text-black text-lg">{"★".repeat(review.rating)}</span>
                    <span className="text-gray-200 text-lg">{"★".repeat(5 - review.rating)}</span>
                  </td>
                  <td className="px-4 py-3 text-[12px] text-gray-600 max-w-[200px] truncate" title={review.comment}>{review.comment}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-[9px] font-black uppercase tracking-widest text-white rounded-sm ${
                      review.status === 'approved' ? 'bg-black' : review.status === 'rejected' ? 'bg-red-500' : 'bg-gray-400'
                    }`}>
                      {review.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    {review.status !== 'approved' && (
                      <button onClick={() => updateStatus(review.id, 'approved')} className="text-[10px] font-bold uppercase border border-black px-2 py-1 hover:bg-black hover:text-white transition">Approve</button>
                    )}
                    {review.status !== 'rejected' && (
                      <button onClick={() => updateStatus(review.id, 'rejected')} className="text-[10px] font-bold uppercase border border-red-500 text-red-500 px-2 py-1 hover:bg-red-500 hover:text-white transition">Reject</button>
                    )}
                    <button onClick={() => deleteReview(review.id)} className="text-[10px] font-bold uppercase text-gray-400 hover:text-red-500 underline ml-2">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
