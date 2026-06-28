"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Share2, Facebook, Twitter, Instagram, Linkedin, Link2 } from 'lucide-react';

interface Blog {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  image_url: string;
  visible_from: string | null;
  visible_till: string | null;
  is_published: boolean;
  category?: string | null;
  author?: string | null;
}

function formatDate(value: string | null) {
  if (!value) return 'Recently';
  return new Date(value).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
}

function getPreview(text: string, maxSentences = 3) {
  const plain = (text || '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_`~-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return '';
  const sentences = plain.split(/(?<=[.!?])\s+/).slice(0, maxSentences).join(' ');
  return sentences;
}

const FALLBACK_IMG = '/BS_assets/BS_LOGO.PNG';

export default function BlogsPage() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    const fetchBlogs = async () => {
      setLoading(true);
      const now = new Date();
      const { data, error } = await supabase
        .from('blogs')
        .select('*')
        .eq('is_published', true)
        .order('visible_from', { ascending: false });

      if (!error && data) {
        const filtered = (data as Blog[]).filter((blog) => {
          const from = blog.visible_from ? new Date(blog.visible_from) : null;
          const till = blog.visible_till ? new Date(blog.visible_till) : null;
          const visibleFrom = !from || from <= now;
          const visibleTill = !till || till >= now;
          return visibleFrom && visibleTill;
        });
        setBlogs(filtered);
      } else if (error) {
        console.error('Error loading blogs:', error.message);
      }
      setLoading(false);
    };

    fetchBlogs();
  }, []);

  const share = (blog: Blog) => {
    const url = `${window.location.origin}/blogs/${blog.slug}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title: blog.title, text: blog.excerpt, url });
    } else {
      navigator.clipboard?.writeText(url);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Page intro */}
      <div className="border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-900 mb-2">Blog &amp; Resources</p>
          <h1 className="text-3xl md:text-4xl font-black text-gray-900">Beauty Insights &amp; Tips</h1>
        </div>
      </div>

      {loading ? (
        <div className="py-24 text-center text-gray-500">Loading blogs...</div>
      ) : blogs.length === 0 ? (
        <div className="py-24 text-center text-gray-500">No blogs found yet.</div>
      ) : (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
          <div className="space-y-5">
            {blogs.map((blog) => {
              const preview = getPreview(blog.content, 2) || blog.excerpt;
              const blogUrl = `${origin}/blogs/${blog.slug}`;
              const fbShare = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(blogUrl)}`;
              const twShare = `https://twitter.com/intent/tweet?url=${encodeURIComponent(blogUrl)}&text=${encodeURIComponent(blog.title)}`;
              const liShare = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(blogUrl)}`;
              return (
                <article
                  key={blog.id}
                  className="border border-gray-200 rounded-2xl p-4 md:p-5 hover:border-gray-300 hover:shadow-sm transition"
                >
                  <div className="flex flex-col sm:flex-row gap-4 md:gap-6">
                    {/* Image — full image shown, wide, not zoomed */}
                    <Link
                      href={`/blogs/${blog.slug}`}
                      className="block shrink-0 w-full sm:w-56 md:w-60"
                    >
                      <div className="w-full aspect-[3/2] rounded-xl overflow-hidden bg-gray-50 flex items-center justify-center">
                        <img
                          src={blog.image_url}
                          alt={blog.title}
                          className="w-full h-full object-contain"
                          onError={(e) => ((e.target as HTMLImageElement).src = FALLBACK_IMG)}
                        />
                      </div>
                    </Link>

                    {/* Text */}
                    <div className="min-w-0 flex-1 flex flex-col">
                      <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-amber-900 mb-1.5">
                        {blog.category || 'Skin Care'}
                      </p>

                      <Link href={`/blogs/${blog.slug}`}>
                        <h2 className="text-lg md:text-xl font-bold text-gray-900 leading-snug hover:text-amber-900 hover:underline underline-offset-4 decoration-2 transition mb-2">
                          {blog.title}
                        </h2>
                      </Link>

                      <p className="text-sm text-gray-600 leading-relaxed mb-3 line-clamp-2">
                        {preview}{' '}
                        <Link
                          href={`/blogs/${blog.slug}`}
                          className="text-amber-900 font-semibold hover:text-amber-700 whitespace-nowrap"
                        >
                          …Read more
                        </Link>
                      </p>

                      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500">
                        {/* Share with slide-out social icons on hover */}
                        <div className="relative flex items-center group/share">
                          <button
                            onClick={() => share(blog)}
                            className="flex items-center gap-2 font-medium hover:text-gray-900 transition"
                          >
                            <Share2 size={15} />
                            Share
                          </button>
                          <div className="flex items-center gap-2 ml-0 max-w-0 overflow-hidden opacity-0 group-hover/share:ml-3 group-hover/share:max-w-[220px] group-hover/share:opacity-100 transition-all duration-300 ease-out">
                            <a href={fbShare} target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook" className="w-7 h-7 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:opacity-90 transition shrink-0">
                              <Facebook size={14} />
                            </a>
                            <a href={twShare} target="_blank" rel="noopener noreferrer" aria-label="Share on Twitter" className="w-7 h-7 rounded-full bg-[#1DA1F2] text-white flex items-center justify-center hover:opacity-90 transition shrink-0">
                              <Twitter size={14} />
                            </a>
                            <a href={liShare} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn" className="w-7 h-7 rounded-full bg-[#0A66C2] text-white flex items-center justify-center hover:opacity-90 transition shrink-0">
                              <Linkedin size={14} />
                            </a>
                            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white flex items-center justify-center hover:opacity-90 transition shrink-0">
                              <Instagram size={14} />
                            </a>
                            <button onClick={() => share(blog)} aria-label="Copy link" className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-gray-200 transition shrink-0">
                              <Link2 size={14} />
                            </button>
                          </div>
                        </div>
                        {blog.author && <span className="text-gray-700 font-medium">{blog.author}</span>}
                        <span>{formatDate(blog.visible_from)}</span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
