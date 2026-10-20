-- SQL script to run in your Supabase SQL Editor for BrownSugar Categories Management
-- This enables Row Level Security (RLS) on public.categories and configures full admin CRUD permissions

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- 1. Public Read Policy: Allow anyone (guests, customers, and admins) to view categories
DROP POLICY IF EXISTS "Allow public read categories" ON public.categories;
CREATE POLICY "Allow public read categories"
ON public.categories FOR SELECT
TO public
USING (true);

-- 2. Admin Insert Policy: Allow admins to create categories
DROP POLICY IF EXISTS "Allow admins to insert categories" ON public.categories;
CREATE POLICY "Allow admins to insert categories"
ON public.categories FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- 3. Admin Update Policy: Allow admins to update categories
DROP POLICY IF EXISTS "Allow admins to update categories" ON public.categories;
CREATE POLICY "Allow admins to update categories"
ON public.categories FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- 4. Admin Delete Policy: Allow admins to delete categories
DROP POLICY IF EXISTS "Allow admins to delete categories" ON public.categories;
CREATE POLICY "Allow admins to delete categories"
ON public.categories FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- 5. Storage policies for the 'concerns' bucket to allow image uploads and deletes
-- Note: The admin API route (/api/admin/upload) handles image uploads via service role,
-- but adding these policies ensures client uploads also work smoothly:
DROP POLICY IF EXISTS "Allow public read on concerns storage" ON storage.objects;
CREATE POLICY "Allow public read on concerns storage"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'concerns');

DROP POLICY IF EXISTS "Allow admins to upload to concerns storage" ON storage.objects;
CREATE POLICY "Allow admins to upload to concerns storage"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'concerns' AND
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

DROP POLICY IF EXISTS "Allow admins to delete from concerns storage" ON storage.objects;
CREATE POLICY "Allow admins to delete from concerns storage"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'concerns' AND
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- Notify PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';
