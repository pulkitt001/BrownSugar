-- Create a secure helper to check admin status via the profiles table.
-- SECURITY DEFINER is required so this function can query public.profiles even if profiles has RLS policies.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
END;
$$;

-- Create blogs table and enable row level security
CREATE TABLE IF NOT EXISTS public.blogs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  highlight_text TEXT,
  image_url TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT false,
  visible_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  visible_till TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Optional metadata columns used by the blog UI (category badge, author byline, tags).
-- Idempotent so this file can be re-run safely.
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS author TEXT;
ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin select blogs"
ON public.blogs
FOR SELECT
TO authenticated
USING (is_admin());

CREATE POLICY "Admin insert blogs"
ON public.blogs
FOR INSERT
TO authenticated
WITH CHECK (is_admin());

CREATE POLICY "Admin update blogs"
ON public.blogs
FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

CREATE POLICY "Admin delete blogs"
ON public.blogs
FOR DELETE
TO authenticated
USING (is_admin());

CREATE POLICY "Public can view published blogs"
ON public.blogs
FOR SELECT
TO public
USING (
  is_published
  AND (visible_from IS NULL OR visible_from <= NOW())
  AND (visible_till IS NULL OR visible_till >= NOW())
);

-- ---------------------------------------------------------------------------
-- Storage policies for the "blog_images" bucket.
--
-- These are OPTIONAL with the current setup: blog image uploads now go through
-- the server route /api/admin/upload using the service role key, which bypasses
-- storage RLS. Keep these policies if you ever want to allow direct browser
-- uploads by admins, or as defense-in-depth.
--
-- Run this once in the Supabase SQL editor. The bucket "blog_images" must
-- already exist (create it under Storage). Mark it Public if you want the
-- generated public URLs to be readable without auth.
-- ---------------------------------------------------------------------------

-- Allow anyone to read objects in the blog_images bucket (public blog images).
CREATE POLICY "Public read blog images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'blog_images');

-- Allow admins to upload to the blog_images bucket.
CREATE POLICY "Admin upload blog images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'blog_images' AND is_admin());

-- Allow admins to update objects in the blog_images bucket.
CREATE POLICY "Admin update blog images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'blog_images' AND is_admin())
WITH CHECK (bucket_id = 'blog_images' AND is_admin());

-- Allow admins to delete objects in the blog_images bucket.
CREATE POLICY "Admin delete blog images"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'blog_images' AND is_admin());
