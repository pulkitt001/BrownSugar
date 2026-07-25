"use client";

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

async function getAccessToken() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? '';
}

export default function EditBlogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
    image_url: '',
    image_alt: '',
    visible_from: '',
    visible_till: '',
    is_published: true,
  });

  useEffect(() => {
    const fetchBlog = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('blogs')
        .select('*')
        .eq('id', id)
        .single();

      if (!error && data) {
        setForm({
          title: data.title || '',
          slug: data.slug || '',
          category: data.category || '',
          author: data.author || '',
          tags: Array.isArray(data.tags) ? data.tags.join(', ') : '',
          excerpt: data.excerpt || '',
          content: data.content || '',
          highlight_text: data.highlight_text || '',
          image_url: data.image_url || '',
          image_alt: data.image_alt || '',
          visible_from: data.visible_from ? new Date(data.visible_from).toISOString().slice(0, 16) : '',
          visible_till: data.visible_till ? new Date(data.visible_till).toISOString().slice(0, 16) : '',
          is_published: data.is_published ?? true,
        });
        setImagePreview(data.image_url || '');
      } else {
        console.error('Error fetching blog:', error?.message);
      }
      setLoading(false);
    };

    fetchBlog();
  }, [id]);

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
    setSaving(true);

    try {
      const imageUrl = imageFile ? await uploadImage(imageFile) : form.image_url;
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
        updated_at: new Date().toISOString(),
      };

      const token = await getAccessToken();
      const response = await fetch(`/api/admin/blogs/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to update blog.');
      }

      alert('Blog updated successfully.');
      router.push('/admin/blogs');
    } catch (err: any) {
      console.error('Error updating blog:', err.message);
      alert('Failed to update blog. ' + (err?.message || ''));
    } finally {
      setSaving(false);
    }
  };

  const deleteBlog = async () => {
    if (!confirm('Delete this blog permanently?')) return;

    const token = await getAccessToken();
    const response = await fetch(`/api/admin/blogs/${id}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('Error deleting blog:', data?.error || 'Unknown error');
      alert('Failed to delete blog.');
      return;
    }

    router.push('/admin/blogs');
  };

  if (loading) {
    return <div className="p-8 text-gray-500">Loading blog...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <Link href="/admin/blogs" className="text-amber-900 font-semibold hover:text-amber-700">
            ← Back to blogs
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Edit Blog</h1>
        </div>
        <button
          type="button"
          onClick={deleteBlog}
          className="rounded-full border border-red-200 px-4 py-2 text-red-600 hover:bg-red-50 transition"
        >
          Delete Blog
        </button>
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
                <div className="mx-auto h-64 w-full overflow-hidden rounded-3xl bg-white">
                  <img
                    src={imagePreview}
                    alt={form.image_alt || 'Blog preview'}
                    className="h-full w-full object-cover"
                  />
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
          <p className="text-xs text-gray-500 mt-2">This text will render with a highlight style in the published blog.</p>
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
            <label htmlFor="is_published" className="text-sm font-medium text-gray-700">Publish</label>
          </div>
        </div>

        <div className="flex justify-end gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => router.push('/admin/blogs')}
            className="inline-flex items-center justify-center rounded-full border border-gray-200 px-8 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`inline-flex items-center justify-center rounded-full bg-amber-900 px-8 py-3 text-sm font-semibold text-white transition hover:bg-amber-800 ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
