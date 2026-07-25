"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';

async function getAccessToken() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? '';
}

export default function AddBlogPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [form, setForm] = useState({
    title: '',
    slug: '',
    category: '',
    author: '',
    tags: '',
    excerpt: '',
    content: '',
    highlight_text: '',
    image_alt: '',
    visible_from: new Date().toISOString().slice(0, 16),
    visible_till: '',
    is_published: true,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'title' ? { slug: value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') } : {}),
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setImagePreview('');
    }
  };

  const uploadImage = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    const token = await getAccessToken();
    const response = await fetch('/api/admin/upload', {
      method: 'POST',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });

    const data = await response.json();
    if (!response.ok || !data?.url) {
      throw new Error(data?.error || 'Unable to upload image.');
    }
    return data.url as string;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile) {
      alert('Please upload a blog image.');
      return;
    }
    setLoading(true);

    try {
      const imageUrl = await uploadImage(imageFile);
      const payload = {
        title: form.title,
        slug: form.slug,
        category: form.category || null,
        author: form.author || null,
        tags: form.tags
          ? form.tags.split(',').map((t) => t.trim()).filter(Boolean)
          : [],
        excerpt: form.excerpt,
        content: form.content,
        highlight_text: form.highlight_text || null,
        image_url: imageUrl,
        image_alt: form.image_alt.trim() || null,
        visible_from: form.visible_from ? new Date(form.visible_from).toISOString() : new Date().toISOString(),
        visible_till: form.visible_till ? new Date(form.visible_till).toISOString() : null,
        is_published: form.is_published,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const token = await getAccessToken();
      const response = await fetch('/api/admin/blogs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log('Admin blog create response', response.status, data);
      if (!response.ok) {
        throw new Error(data?.error || `${data?.message || 'Failed to create blog.'}`);
      }

      router.push('/admin/blogs');
    } catch (err: any) {
      console.error('Error creating blog:', err.message);
      alert('Failed to create blog. ' + (err?.message || ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <Link href="/admin/blogs" className="text-amber-900 font-semibold hover:text-amber-700">
            ← Back to blogs
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">Add New Blog</h1>
        </div>
        <p className="text-sm text-gray-500 max-w-xl">Upload a featured image and write the blog content. The image is uploaded directly from your device and stored securely in Supabase.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 bg-white border border-gray-200 rounded-[32px] p-8 shadow-sm">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              className="w-full rounded-3xl border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Slug</label>
            <input
              name="slug"
              value={form.slug}
              onChange={handleChange}
              required
              className="w-full rounded-3xl border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Category</label>
            <input
              name="category"
              value={form.category}
              onChange={handleChange}
              placeholder="e.g. Skin Care"
              className="w-full rounded-3xl border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Author</label>
            <input
              name="author"
              value={form.author}
              onChange={handleChange}
              placeholder="e.g. Diya Saraf"
              className="w-full rounded-3xl border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tags</label>
            <input
              name="tags"
              value={form.tags}
              onChange={handleChange}
              placeholder="Comma separated, e.g. bodycare, flaky fingers"
              className="w-full rounded-3xl border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Featured Image</label>
            <label htmlFor="blog-image-upload" className="cursor-pointer rounded-3xl border border-gray-200 bg-gray-50 p-4 text-center block">
              {imagePreview ? (
                <div className="relative mx-auto h-64 w-full overflow-hidden rounded-3xl bg-white">
                  <Image src={imagePreview} alt={form.image_alt || 'Blog preview'} fill className="object-cover" />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 py-12 text-gray-500">
                  <span className="text-3xl">📷</span>
                  <span className="text-sm font-semibold">Upload blog image</span>
                  <span className="text-xs text-gray-400">PNG, JPG — max 5MB</span>
                </div>
              )}
            </label>
            <input
              id="blog-image-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageChange}
            />
            <div className="mt-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Image Alt Text <span className="font-normal text-gray-400">(SEO)</span>
              </label>
              <input
                name="image_alt"
                value={form.image_alt}
                onChange={handleChange}
                placeholder="Describe the image for SEO and accessibility"
                className="w-full rounded-3xl border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-gray-400">
                Used as the image alt attribute on the blog page. Falls back to the title if empty.
              </p>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Excerpt</label>
            <textarea
              name="excerpt"
              value={form.excerpt}
              onChange={handleChange}
              required
              rows={4}
              className="w-full rounded-3xl border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none resize-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Highlight text</label>
          <input
            name="highlight_text"
            value={form.highlight_text}
            onChange={handleChange}
            placeholder="Text to highlight in the blog content"
            className="w-full rounded-3xl border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
          />
          <p className="text-xs text-gray-500 mt-2">This text will render with a highlight style when the blog is displayed.</p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Content</label>
          <textarea
            name="content"
            value={form.content}
            onChange={handleChange}
            rows={14}
            required
            placeholder={"Write your blog here.\n\n## A heading\nA normal paragraph.\n\n- A dot point\n- Another dot point\n\n1. A numbered step\n2. Another step\n\n**bold text**, *italic*, and [a link](https://example.com)"}
            className="w-full rounded-3xl border border-gray-200 px-5 py-4 text-sm text-gray-900 focus:border-amber-500 focus:outline-none resize-y font-mono"
          />
          <div className="text-xs text-gray-500 mt-2 space-y-1">
            <p className="font-semibold text-gray-600">Formatting tips:</p>
            <p>Start a line with <code className="bg-gray-100 px-1 rounded">- </code> for dot-wise (bullet) points, or <code className="bg-gray-100 px-1 rounded">1. </code> for numbered points.</p>
            <p>Use <code className="bg-gray-100 px-1 rounded">## Heading</code> for headings, <code className="bg-gray-100 px-1 rounded">**bold**</code> for bold, and <code className="bg-gray-100 px-1 rounded">[text](url)</code> for links. Leave a blank line between paragraphs.</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Visible From</label>
            <input
              name="visible_from"
              type="datetime-local"
              value={form.visible_from}
              onChange={handleChange}
              className="w-full rounded-3xl border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Visible Till</label>
            <input
              name="visible_till"
              type="datetime-local"
              value={form.visible_till}
              onChange={handleChange}
              className="w-full rounded-3xl border border-gray-200 px-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-3 pt-6">
            <input
              id="is_published"
              name="is_published"
              type="checkbox"
              checked={form.is_published}
              onChange={handleChange}
              className="h-4 w-4 rounded border-gray-300 text-amber-900 focus:ring-amber-500"
            />
            <label htmlFor="is_published" className="text-sm font-medium text-gray-700">Publish now</label>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className={`inline-flex items-center justify-center rounded-full bg-amber-900 px-8 py-3 text-sm font-semibold text-white transition hover:bg-amber-800 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {loading ? 'Saving...' : 'Create Blog'}
          </button>
        </div>
      </form>
    </div>
  );
}
