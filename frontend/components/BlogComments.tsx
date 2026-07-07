"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface CommentRow {
  id: string;
  name: string;
  comment: string;
  created_at: string;
}

const STORAGE_KEY = 'bs_comment_author';

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function BlogComments({ blogId }: { blogId: string }) {
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [comment, setComment] = useState('');
  const [remember, setRemember] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const fetchComments = async () => {
    const { data } = await supabase
      .from('blog_comments')
      .select('id, name, comment, created_at')
      .eq('blog_id', blogId)
      .eq('is_approved', true)
      .order('created_at', { ascending: false });
    if (data) setComments(data as CommentRow[]);
  };

  useEffect(() => {
    fetchComments();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved) {
        setName(saved.name || '');
        setEmail(saved.email || '');
        setRemember(true);
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blogId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !comment.trim()) {
      setError('Please enter your name and a comment.');
      return;
    }
    setSubmitting(true);
    setError('');

    const { error: insertError } = await supabase.from('blog_comments').insert([
      {
        blog_id: blogId,
        name: name.trim(),
        email: email.trim() || null,
        comment: comment.trim(),
      },
    ]);

    setSubmitting(false);

    if (insertError) {
      setError(insertError.message || 'Could not submit your comment. Please try again.');
      return;
    }

    if (remember) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ name: name.trim(), email: email.trim() }));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }

    setComment('');
    setSubmitted(true);
  };

  return (
    <section id="leave-comment" className="mt-14 pt-10 border-t border-gray-200 scroll-mt-24">
      {/* Existing approved responses */}
      {comments.length > 0 && (
        <div className="mb-12">
          <h2 className="text-lg font-bold uppercase tracking-wider text-gray-900 mb-6">
            {comments.length} {comments.length === 1 ? 'Response' : 'Responses'}
          </h2>
          <ul className="space-y-6">
            {comments.map((c) => (
              <li key={c.id} className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-amber-900 text-white flex items-center justify-center font-semibold uppercase shrink-0">
                  {c.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <p className="font-semibold text-gray-900">{c.name}</p>
                    <span className="text-xs text-gray-400">{formatDate(c.created_at)}</span>
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed mt-1 whitespace-pre-line">{c.comment}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Leave a response form */}
      <h2 className="text-lg font-bold uppercase tracking-wider text-gray-900 mb-6">Leave a Response</h2>

      {submitted ? (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-green-800">
          <p className="font-semibold">Thanks for your comment!</p>
          <p className="text-sm mt-1">Your response has been submitted and will appear once it&apos;s approved.</p>
          <button
            onClick={() => setSubmitted(false)}
            className="mt-4 text-sm font-semibold text-green-900 underline underline-offset-4"
          >
            Write another comment
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Write your comment here..."
            rows={6}
            required
            className="w-full rounded-lg border border-gray-200 px-5 py-4 text-sm text-gray-900 focus:border-amber-500 focus:outline-none resize-y"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name..."
              required
              className="w-full rounded-lg border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email..."
              className="w-full rounded-lg border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-3 text-sm text-gray-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-amber-900 focus:ring-amber-500"
            />
            Save my name and email in this browser for the next time I comment.
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className={`inline-flex items-center justify-center bg-black text-white px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] hover:bg-gray-800 transition ${submitting ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {submitting ? 'Submitting...' : 'Leave a Comment'}
          </button>
        </form>
      )}
    </section>
  );
}
