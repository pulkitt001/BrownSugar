-- Run this SQL in your Supabase SQL Editor to add pack-of-4 / pack-of-6 fields

ALTER TABLE IF EXISTS public.products
ADD COLUMN IF NOT EXISTS pack_of_4_enabled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS pack_of_4_image text,
ADD COLUMN IF NOT EXISTS pack_of_4_mrp numeric,
ADD COLUMN IF NOT EXISTS pack_of_4_price numeric,
ADD COLUMN IF NOT EXISTS pack_of_6_enabled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS pack_of_6_image text,
ADD COLUMN IF NOT EXISTS pack_of_6_mrp numeric,
ADD COLUMN IF NOT EXISTS pack_of_6_price numeric;

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
