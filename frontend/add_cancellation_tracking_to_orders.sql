-- Migration: Add cancellation tracking columns to orders table
-- Run this in your Supabase SQL Editor if you wish to store cancellation metadata directly in columns
-- Note: The application also safely stores cancellation metadata inside shipping_address JSONB as a zero-dependency fallback.

ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_by TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;

-- Add helpful comment
COMMENT ON COLUMN orders.cancelled_by IS 'Who cancelled the order: customer or admin';
COMMENT ON COLUMN orders.cancellation_reason IS 'Reason provided for cancellation';
COMMENT ON COLUMN orders.cancelled_at IS 'Timestamp when the order was marked cancelled';
