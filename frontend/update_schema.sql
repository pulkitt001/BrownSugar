-- Run this SQL in your Supabase SQL Editor to add the missing columns to the 'products' table

ALTER TABLE IF EXISTS public.products
ADD COLUMN IF NOT EXISTS mrp numeric,
ADD COLUMN IF NOT EXISTS shipping_info text,
ADD COLUMN IF NOT EXISTS potency text[],
ADD COLUMN IF NOT EXISTS pack_of_4_enabled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS pack_of_4_image text,
ADD COLUMN IF NOT EXISTS pack_of_4_mrp numeric,
ADD COLUMN IF NOT EXISTS pack_of_4_price numeric,
ADD COLUMN IF NOT EXISTS pack_of_6_enabled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS pack_of_6_image text,
ADD COLUMN IF NOT EXISTS pack_of_6_mrp numeric,
ADD COLUMN IF NOT EXISTS pack_of_6_price numeric;

-- Optional: Run this to clear the schema cache if the error persists
NOTIFY pgrst, 'reload schema';
