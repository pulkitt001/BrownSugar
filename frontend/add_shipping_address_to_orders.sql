-- Add the shipping_address column to the orders table
-- This allows storing the captured snapshot of the delivery address at the time of purchase
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS shipping_address JSONB;

-- Note: We use JSONB so that we can smartly store the fully assembled address (name, phone, area, city, pincode) cleanly in a single column without needing 5 different columns.
