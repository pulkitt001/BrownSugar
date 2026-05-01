-- Run this in your Supabase SQL Editor
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS shiprocket_order_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS shiprocket_shipment_id VARCHAR(255);
