-- Add SEO image alt text for blog featured images
ALTER TABLE IF EXISTS public.blogs
ADD COLUMN IF NOT EXISTS image_alt text;

NOTIFY pgrst, 'reload schema';
