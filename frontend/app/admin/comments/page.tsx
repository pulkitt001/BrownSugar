"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Trash2, Check, RotateCcw } from 'lucide-react';

interface CommentRow {
  id: string;
  name: string;
  email: string | null;
  comment: string;
  is_approved: boolean;
  created_at: string;
  blog: { title: string; slug: string } | null;
}

type Filter = 'all' | 'pending' | 'approved';

export default function AdminCommentsPage() {
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');

  const fetchComments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('blog_comments')
      .select('id, name, email, comment, is_approved, created_at, blog:blogs(title, slug)')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setComments(data as unknown as CommentRow[]);
    } else if (error) {
      console.error('Error loading comments:', error.message);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchComments();
  }, []);

  const setApproval = async (row: CommentRow, approved: boolean) => {
    const { error } = await supabase
      .from('blog_comments')
      .update({ is_approved: approved })
      .eq('id', row.id);
    if (error) {
      alert('Failed to update comment.');
      return;
    }
    setComments((prev) => prev.map((c) => (c.id === row.id ? { ...c, is_approved: approved } : c)));
  };

  const deleteComment = async (id: string) => {
    if (!confirm('Delete this comment permanently?')) return;
    const { error } = await supabase.from('blog_comments').delete().eq('id', id);
    if (error) {
      alert('Failed to delete comment.');
      return;
    }
    setComments((prev) => prev.filter((c) => c.id !== id));
  };

  const filtered = comments.filter((c) =>
    filter === 'all' ? true : filter === 'pending' ? !c.is_approved : c.is_approved
  );

  const pendingCount = comments.filter((c) => !c.is_approved).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Comments</h1>
          <p className="text-sm text-gray-500 mt-1">
            Moderate blog comments. {pendingCount > 0 ? `${pendingCount} awaiting approval.` : 'All caught up.'}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-gray-100 rounded-full p-1">
          {(['all', 'pending', 'approved'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition ${
                filter === f ? 'bg-amber-900 text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-gray-500">Loading comments...</div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center text-gray-500">No comments found.</div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-gray-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-4">Blog</th>
                <th className="px-6 py-4">Author</th>
                <th className="px-6 py-4">Comment</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors align-top">
                  <td className="px-6 py-4 max-w-[200px]">
                    {c.blog ? (
                      <Link href={`/blogs/${c.blog.slug}`} target="_blank" className="font-semibold text-blue-600 hover:text-blue-800 line-clamp-2">
                        {c.blog.title}
                      </Link>
                    ) : (
                      <span className="text-gray-400">Deleted blog</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900">{c.name}</div>
                    {c.email && <div className="text-xs text-gray-500">{c.email}</div>}
                  </td>
                  <td className="px-6 py-4 max-w-[320px]">
                    <p className="text-gray-700 whitespace-pre-line">{c.comment}</p>
                  </td>
                  <td className="px-6 py-4 text-gray-600 whitespace-nowrap">
                    {new Date(c.created_at).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-[11px] font-semibold ${c.is_approved ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {c.is_approved ? 'Approved' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-3 whitespace-nowrap">
                    {c.is_approved ? (
                      <button
                        onClick={() => setApproval(c, false)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-600 hover:text-gray-900"
                      >
                        <RotateCcw className="w-4 h-4" /> Unapprove
                      </button>
                    ) : (
                      <button
                        onClick={() => setApproval(c, true)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-green-700 hover:text-green-900"
                      >
                        <Check className="w-4 h-4" /> Keep
                      </button>
                    )}
                    <button
                      onClick={() => deleteComment(c.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="w-4 h-4" /> Delete
                    </button>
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
