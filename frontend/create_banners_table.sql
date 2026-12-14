-- Create banners table for dynamic homepage hero slider management
CREATE TABLE IF NOT EXISTS public.banners (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    image_url TEXT NOT NULL,
    title TEXT DEFAULT '',
    subtitle TEXT DEFAULT '',
    target_url TEXT DEFAULT '',
    show_button BOOLEAN NOT NULL DEFAULT false,
    button_text TEXT NOT NULL DEFAULT 'Shop Now',
    object_fit TEXT NOT NULL DEFAULT 'contain' CHECK (object_fit IN ('cover', 'contain', 'fill')),
    duration_ms INTEGER NOT NULL DEFAULT 5000 CHECK (duration_ms >= 1000),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Fast lookup index for storefront rendering
CREATE INDEX IF NOT EXISTS idx_banners_active_sort
ON public.banners(is_active, sort_order, created_at);

-- Enable Row Level Security (RLS)
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;

-- 1. Public Read Policy: Anyone can read active banners
DROP POLICY IF EXISTS "Allow public read active banners" ON public.banners;
CREATE POLICY "Allow public read active banners"
ON public.banners FOR SELECT
TO public
USING (is_active = true);

-- 2. Admin Read Policy: Admins can read all banners (including inactive)
DROP POLICY IF EXISTS "Allow admins to read all banners" ON public.banners;
CREATE POLICY "Allow admins to read all banners"
ON public.banners FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- 3. Admin Insert Policy
DROP POLICY IF EXISTS "Allow admins to insert banners" ON public.banners;
CREATE POLICY "Allow admins to insert banners"
ON public.banners FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- 4. Admin Update Policy
DROP POLICY IF EXISTS "Allow admins to update banners" ON public.banners;
CREATE POLICY "Allow admins to update banners"
ON public.banners FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- 5. Admin Delete Policy
DROP POLICY IF EXISTS "Allow admins to delete banners" ON public.banners;
CREATE POLICY "Allow admins to delete banners"
ON public.banners FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- Auto-update updated_at timestamp on changes
CREATE OR REPLACE FUNCTION public.update_banners_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_banners_updated_at ON public.banners;
CREATE TRIGGER trigger_banners_updated_at
BEFORE UPDATE ON public.banners
FOR EACH ROW
EXECUTE FUNCTION public.update_banners_updated_at();

-- Enable Supabase Realtime so live users see banner updates instantly
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'banners'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.banners;
  END IF;
END $$;

-- Seed the 6 existing homepage banners idempotently (only if table is empty or image_url not yet present)
INSERT INTO public.banners (image_url, title, subtitle, target_url, show_button, button_text, object_fit, duration_ms, sort_order, is_active)
SELECT v.image_url, v.title, v.subtitle, v.target_url, v.show_button, v.button_text, v.object_fit, v.duration_ms, v.sort_order, v.is_active
FROM (
  VALUES
    ('/BS_assets/discountImage.jpeg', 'Discount on products', 'Discount for Indian users', '', false, 'Shop Now', 'fill', 15000, 0, true),
    ('/BS_assets/HS1.jpg', 'Dermatologist Tested Skincare', 'Formulated for Indian skin', '', false, 'Shop Now', 'contain', 5000, 1, true),
    ('/BS_assets/HS2.jpg', 'Minimal. Effective. Honest.', 'Only what your skin needs', '', false, 'Shop Now', 'contain', 5000, 2, true),
    ('/BS_assets/HS3.jpg', 'Science Backed Formulas', 'No unnecessary additives', '', false, 'Shop Now', 'contain', 5000, 3, true),
    ('/BS_assets/HS4.jpg', 'Science Backed Formulas', 'No unnecessary additives', '', false, 'Shop Now', 'contain', 5000, 4, true),
    ('/BS_assets/HS5.jpg', 'Science Backed Formulas', 'No unnecessary additives', '', false, 'Shop Now', 'contain', 5000, 5, true)
) AS v(image_url, title, subtitle, target_url, show_button, button_text, object_fit, duration_ms, sort_order, is_active)
WHERE NOT EXISTS (
  SELECT 1 FROM public.banners b WHERE b.image_url = v.image_url
);

