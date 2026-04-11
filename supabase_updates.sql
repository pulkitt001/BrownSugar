-- SQL script to run in your Supabase SQL Editor for the BrownSugar Project
-- This adds the necessary columns for the Exchange policy logic

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS exchange_requested_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS exchange_status TEXT DEFAULT 'none';

-- Add a comment for documentation
COMMENT ON COLUMN public.orders.exchange_status IS 'Can be: none, requested, approved, rejected, completed';
