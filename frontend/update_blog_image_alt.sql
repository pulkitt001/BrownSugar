-- Optional: run in Supabase SQL Editor for blog featured image SEO alt text
ALTER TABLE IF EXISTS public.blogs
ADD COLUMN IF NOT EXISTS image_alt text;

NOTIFY pgrst, 'reload schema';
