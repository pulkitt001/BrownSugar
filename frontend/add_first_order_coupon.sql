-- Add first-time / new user eligibility flag to discounts table
ALTER TABLE public.discounts
ADD COLUMN IF NOT EXISTS first_order_only BOOLEAN NOT NULL DEFAULT false;

-- Optional: index to speed up filtering first-order rules
CREATE INDEX IF NOT EXISTS idx_discounts_first_order_only
ON public.discounts(first_order_only)
WHERE first_order_only = true;

