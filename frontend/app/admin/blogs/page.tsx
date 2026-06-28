"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Pencil, Trash2, Plus, Eye, EyeOff } from 'lucide-react';

interface BlogItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  image_url: string;
  is_published: boolean;
  visible_from: string | null;
  visible_till: string | null;
  created_at: string;
}

export default function AdminBlogsPage() {
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBlogs = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('blogs')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setBlogs(data as BlogItem[]);
    } else if (error) {
      console.error('Error loading blogs:', error.message);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBlogs();
  }, []);

  const deleteBlog = async (id: string) => {
    if (!confirm('Delete this blog permanently?')) return;
    const { error } = await supabase.from('blogs').delete().eq('id', id);
    if (error) {
      console.error('Error deleting blog:', error.message);
      alert('Failed to delete blog.');
      return;
    }
    setBlogs((prev) => prev.filter((blog) => blog.id !== id));
  };

  const togglePublish = async (blog: BlogItem) => {
    const { error } = await supabase
      .from('blogs')
      .update({ is_published: !blog.is_published, updated_at: new Date().toISOString() })
      .eq('id', blog.id);

    if (error) {
      console.error('Error updating publish status:', error.message);
      alert('Failed to update publish status.');
      return;
    }

    setBlogs((prev) => prev.map((item) => item.id === blog.id ? { ...item, is_published: !item.is_published } : item));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Blogs</h1>
          <p className="text-sm text-gray-500 mt-1">Manage blog posts, visibility, and highlight text from the admin panel.</p>
        </div>
        <Link
          href="/admin/blogs/add"
          className="inline-flex items-center gap-2 px-5 py-3 bg-amber-900 text-white rounded-full shadow-sm hover:bg-amber-800 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add New Blog
        </Link>
      </div>

      {loading ? (
        <div className="py-20 text-center text-gray-500">Loading blogs...</div>
      ) : blogs.length === 0 ? (
        <div className="py-20 text-center text-gray-500">No blogs created yet.</div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-gray-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-4">Title</th>
                <th className="px-6 py-4">Visibility</th>
                <th className="px-6 py-4">From</th>
                <th className="px-6 py-4">Till</th>
                <th className="px-6 py-4">Published</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {blogs.map((blog) => (
                <tr key={blog.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 max-w-[280px]">
                    <div className="font-semibold text-gray-900 truncate">{blog.title}</div>
                    <div className="text-xs text-gray-500 truncate">/{blog.slug}</div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{blog.excerpt.slice(0, 60)}{blog.excerpt.length > 60 ? '...' : ''}</td>
                  <td className="px-6 py-4 text-gray-600">{blog.visible_from ? new Date(blog.visible_from).toLocaleDateString('en-IN') : '-'}</td>
                  <td className="px-6 py-4 text-gray-600">{blog.visible_till ? new Date(blog.visible_till).toLocaleDateString('en-IN') : 'No limit'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-[11px] font-semibold ${blog.is_published ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'}`}>
                      {blog.is_published ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => togglePublish(blog)}
                      className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-900 hover:text-amber-700"
                    >
                      {blog.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      {blog.is_published ? 'Hide' : 'Publish'}
                    </button>
                    <Link href={`/admin/blogs/${blog.id}`} className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 hover:text-blue-800">
                      <Pencil className="w-4 h-4" /> Edit
                    </Link>
                    <button
                      onClick={() => deleteBlog(blog.id)}
                      className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-600 hover:text-red-800"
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
