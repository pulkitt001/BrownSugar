"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Facebook, Linkedin, Twitter, Link2, MessageSquare, ArrowLeft, Check } from 'lucide-react';
import BlogContent from '@/components/BlogContent';
import BlogComments from '@/components/BlogComments';

interface BlogDetail {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  highlight_text: string | null;
  image_url: string;
  image_alt?: string | null;
  visible_from: string | null;
  visible_till: string | null;
  is_published: boolean;
  category?: string | null;
  author?: string | null;
  tags?: string[] | null;
}

interface Blog {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  image_url: string;
  image_alt?: string | null;
  visible_from: string | null;
  visible_till: string | null;
}

function getSnippet(content: string | null, excerpt: string | null) {
  const source = (content && content.trim()) || (excerpt && excerpt.trim()) || '';
  if (!source) return '';
  const plain = source
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_`~-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const firstSentence = plain.split(/(?<=[.!?])\s+/)[0] || plain;
  return firstSentence.length > 120 ? `${firstSentence.slice(0, 117).trimEnd()}…` : firstSentence;
}

const FALLBACK_IMG = '/BS_assets/BS_LOGO.PNG';

function relativeTime(value: string | null) {
  if (!value) return 'Recently';
  const diff = Date.now() - new Date(value).getTime();
  const day = 1000 * 60 * 60 * 24;
  if (diff < day) return 'Today';
  const days = Math.floor(diff / day);
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months > 1 ? 's' : ''} ago`;
  const years = Math.floor(days / 365);
  return `${years} year${years > 1 ? 's' : ''} ago`;
}

export default function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = React.use(params);
  const [blog, setBlog] = useState<BlogDetail | null>(null);
  const [allBlogs, setAllBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(window.location.href);
    }
  }, [slug]);

  useEffect(() => {
    const fetchBlog = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('blogs')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();

      if (!error && data) {
        setBlog(data as BlogDetail);
      } else if (error) {
        console.error('Error loading blog:', error.message);
      }
      setLoading(false);
    };

    const fetchAllBlogs = async () => {
      const now = new Date();
      const { data } = await supabase
        .from('blogs')
        .select('id, title, slug, excerpt, content, image_url, image_alt, visible_from, visible_till')
        .eq('is_published', true)
        .order('visible_from', { ascending: false })
        .limit(12);
      if (data) {
        const visible = (data as Blog[]).filter((b) => {
          const from = b.visible_from ? new Date(b.visible_from) : null;
          const till = b.visible_till ? new Date(b.visible_till) : null;
          return (!from || from <= now) && (!till || till >= now);
        });
        setAllBlogs(visible);
      }
    };

    fetchBlog();
    fetchAllBlogs();
  }, [slug]);

  const copyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard?.writeText(shareUrl);
    } catch {
      /* ignore */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const fbShare = shareUrl ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}` : '#';
  const twShare = shareUrl && blog ? `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(blog.title)}` : '#';
  const liShare = shareUrl ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}` : '#';

  if (loading) {
    return <div className="py-24 text-center text-gray-500">Loading blog...</div>;
  }

  if (!blog) {
    return (
      <div className="py-24 text-center">
        <p className="text-gray-500 mb-4">Blog not found.</p>
        <Link href="/blogs" className="text-amber-900 font-semibold hover:text-amber-700">← Back to all blogs</Link>
      </div>
    );
  }

  const related = allBlogs.filter((b) => b.slug !== blog.slug).slice(0, 5);
  const tags = (blog.tags || []).filter(Boolean);
  const hasSidebar = related.length > 0;

  return (
    <div className="bg-white">
      {/* Copied toast */}
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] transition-all duration-300 ${
          copied ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2 bg-gray-900 text-white text-sm font-medium px-4 py-2.5 rounded-full shadow-lg">
          <Check size={16} className="text-green-400" />
          Link copied
        </div>
      </div>

      <div className={`mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 ${hasSidebar ? 'max-w-6xl' : 'max-w-3xl'}`}>
        <div className={hasSidebar ? 'grid gap-10 lg:gap-14 lg:grid-cols-[minmax(0,1fr)_380px] items-start' : ''}>
          {/* Main article (left) */}
          <div className="min-w-0">
            {/* Back link */}
            <Link href="/blogs" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 font-medium transition mb-6">
              <ArrowLeft size={16} /> Back to Blog
            </Link>

            {/* Category */}
            <p className="text-xs uppercase tracking-[0.25em] font-semibold text-amber-900 mb-3">
              {blog.category || 'Skin Care'}
            </p>

            {/* Title */}
            <h1 className="text-3xl md:text-5xl font-black text-gray-900 leading-tight mb-6">
              {blog.title}
            </h1>

            {/* Meta row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-y border-gray-200 py-4 mb-8">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500">
                {blog.author && <span className="font-semibold text-gray-700">{blog.author}</span>}
                {blog.author && <span className="text-gray-300">|</span>}
                <span>{relativeTime(blog.visible_from)}</span>
                <span className="text-gray-300">|</span>
                <a href="#leave-comment" className="inline-flex items-center gap-1.5 hover:text-gray-900 transition">
                  <MessageSquare size={15} /> Add Comment
                </a>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-widest text-gray-700">Share</span>
                <a href={fbShare} target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook" className="w-8 h-8 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:opacity-90 transition">
                  <Facebook size={16} />
                </a>
                <a href={twShare} target="_blank" rel="noopener noreferrer" aria-label="Share on Twitter" className="w-8 h-8 rounded-full bg-[#1DA1F2] text-white flex items-center justify-center hover:opacity-90 transition">
                  <Twitter size={16} />
                </a>
                <a href={liShare} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn" className="w-8 h-8 rounded-full bg-[#0A66C2] text-white flex items-center justify-center hover:opacity-90 transition">
                  <Linkedin size={16} />
                </a>
                <button onClick={copyLink} aria-label="Copy link" className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center hover:bg-gray-200 transition">
                  <Link2 size={16} />
                </button>
              </div>
            </div>

            {/* Featured image */}
            <div className="relative w-full aspect-[16/9] bg-gray-100 rounded-2xl overflow-hidden mb-8">
              <img
                src={blog.image_url}
                alt={blog.image_alt || blog.title}
                className="w-full h-full object-cover"
                onError={(e) => ((e.target as HTMLImageElement).src = FALLBACK_IMG)}
              />
            </div>

            {/* Content */}
            <article className="prose prose-slate max-w-none">
              <BlogContent content={blog.content} highlight={blog.highlight_text} />
            </article>

            {/* Tags */}
            {tags.length > 0 && (
              <div className="mt-12 flex flex-wrap items-center gap-3">
                <span className="bg-gray-900 text-white text-[11px] font-bold uppercase tracking-widest px-3 py-1.5 rounded">
                  Tags
                </span>
                {tags.map((tag, idx) => (
                  <span key={idx} className="text-amber-900 text-xs font-bold uppercase tracking-widest">
                    {tag}
                    {idx < tags.length - 1 && <span className="text-gray-300 ml-3">·</span>}
                  </span>
                ))}
              </div>
            )}

            {/* Comments */}
            <BlogComments blogId={blog.id} />
          </div>

          {/* You Might Also Like (right sidebar) */}
          {hasSidebar && (
            <aside className="lg:sticky lg:top-24">
              <div className="rounded-2xl border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <span className="inline-block w-1.5 h-5 bg-amber-900 rounded-full" />
                  You Might Also Like
                </h2>
                <div className="space-y-5">
                  {related.map((r) => (
                    <Link key={r.id} href={`/blogs/${r.slug}`} className="flex gap-4 group border border-gray-200 rounded-xl p-3 hover:border-gray-300 transition">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-50 shrink-0 flex items-center justify-center">
                        <img
                          src={r.image_url}
                          alt={r.image_alt || r.title}
                          className="w-full h-full object-contain"
                          onError={(e) => ((e.target as HTMLImageElement).src = FALLBACK_IMG)}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-900 line-clamp-2 group-hover:text-amber-900 transition">
                          {r.title}
                        </p>
                        {getSnippet(r.content, r.excerpt) && (
                          <p className="text-xs text-gray-500 line-clamp-2 mt-1">{getSnippet(r.content, r.excerpt)}</p>
                        )}
                        <p className="text-[11px] text-gray-400 mt-1">{relativeTime(r.visible_from)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
