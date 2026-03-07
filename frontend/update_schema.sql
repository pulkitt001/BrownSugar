-- Run this SQL in your Supabase SQL Editor to add the missing columns to the 'products' table

ALTER TABLE IF EXISTS public.products
ADD COLUMN IF NOT EXISTS mrp numeric,
ADD COLUMN IF NOT EXISTS shipping_info text,
ADD COLUMN IF NOT EXISTS potency text[];

-- Optional: Run this to clear the schema cache if the error persists
NOTIFY pgrst, 'reload schema';
