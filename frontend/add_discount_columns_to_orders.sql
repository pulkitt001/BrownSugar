-- Migration: Add dedicated discount & offer tracking columns to public.orders table
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS subtotal NUMERIC(10, 2),
ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(100),
ADD COLUMN IF NOT EXISTS applied_discounts JSONB DEFAULT '[]'::jsonb;

-- Notify PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';
