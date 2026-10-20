-- Create discounts table for dynamic discount rules, volume tiers, and product promotions
CREATE TABLE IF NOT EXISTS public.discounts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
    min_purchase_amount NUMERIC(10, 2) DEFAULT 0 CHECK (min_purchase_amount >= 0),
    applies_to TEXT NOT NULL DEFAULT 'all' CHECK (applies_to IN ('all', 'specific')),
    product_ids TEXT[] DEFAULT '{}',
    coupon_code TEXT,
    is_active BOOLEAN DEFAULT true,
    display_type TEXT DEFAULT 'both' CHECK (display_type IN ('percentage', 'rupee', 'both')),
    priority INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for fast lookup
CREATE INDEX IF NOT EXISTS idx_discounts_active ON public.discounts(is_active);
CREATE INDEX IF NOT EXISTS idx_discounts_coupon ON public.discounts(coupon_code);

-- Enable Row Level Security (RLS)
ALTER TABLE public.discounts ENABLE ROW LEVEL SECURITY;

-- 1. Public Read Policy: Allow anyone (guests, customers, admins) to view discounts
DROP POLICY IF EXISTS "Allow public read active discounts" ON public.discounts;
CREATE POLICY "Allow public read active discounts"
ON public.discounts FOR SELECT
TO public
USING (true);

-- 2. Admin Insert Policy
DROP POLICY IF EXISTS "Allow admins to insert discounts" ON public.discounts;
CREATE POLICY "Allow admins to insert discounts"
ON public.discounts FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- 3. Admin Update Policy
DROP POLICY IF EXISTS "Allow admins to update discounts" ON public.discounts;
CREATE POLICY "Allow admins to update discounts"
ON public.discounts FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- 4. Admin Delete Policy
DROP POLICY IF EXISTS "Allow admins to delete discounts" ON public.discounts;
CREATE POLICY "Allow admins to delete discounts"
ON public.discounts FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

-- Deduplicate any existing discounts before enforcing unique constraint
DO $$
BEGIN
  DELETE FROM public.discounts
  WHERE id NOT IN (
    SELECT DISTINCT ON (name) id
    FROM public.discounts
    ORDER BY name, created_at ASC
  );
END $$;

-- Add unique constraint on name if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'discounts_name_key'
  ) THEN
    ALTER TABLE public.discounts ADD CONSTRAINT discounts_name_key UNIQUE (name);
  END IF;
END $$;

-- Seed Initial Dynamic Tier Discounts idempotently
INSERT INTO public.discounts (name, description, discount_type, discount_value, min_purchase_amount, applies_to, product_ids, coupon_code, is_active, display_type, priority)
VALUES
  ('Additional 10% OFF above ₹3,000', 'Unlock extra 10% discount on cart subtotal above ₹3,000', 'percentage', 10, 3000, 'all', '{}', NULL, true, 'both', 1),
  ('Additional 20% OFF above ₹5,000', 'Unlock extra 20% discount on cart subtotal above ₹5,000', 'percentage', 20, 5000, 'all', '{}', NULL, true, 'both', 2),
  ('Additional 30% OFF above ₹10,000', 'Unlock extra 30% discount on cart subtotal above ₹10,000', 'percentage', 30, 10000, 'all', '{}', NULL, true, 'both', 3)
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description,
  discount_type = EXCLUDED.discount_type,
  discount_value = EXCLUDED.discount_value,
  min_purchase_amount = EXCLUDED.min_purchase_amount,
  applies_to = EXCLUDED.applies_to,
  product_ids = EXCLUDED.product_ids,
  coupon_code = EXCLUDED.coupon_code,
  is_active = EXCLUDED.is_active,
  display_type = EXCLUDED.display_type,
  priority = EXCLUDED.priority;

-- Notify PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';
