-- Enable RLS on orders table
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Anti-tampering Trigger: Guarantees at database engine level that non-admins cannot
-- modify critical financial and status columns (eliminates RLS infinite recursion)
CREATE OR REPLACE FUNCTION public.protect_order_integrity()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT (public.is_admin()) THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Non-admins cannot modify order status';
    END IF;
    IF NEW.amount IS DISTINCT FROM OLD.amount THEN
      RAISE EXCEPTION 'Non-admins cannot modify order amount';
    END IF;
    IF NEW.razorpay_payment_id IS DISTINCT FROM OLD.razorpay_payment_id THEN
      RAISE EXCEPTION 'Non-admins cannot modify razorpay_payment_id';
    END IF;
    IF NEW.razorpay_order_id IS DISTINCT FROM OLD.razorpay_order_id THEN
      RAISE EXCEPTION 'Non-admins cannot modify razorpay_order_id';
    END IF;
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Non-admins cannot transfer order ownership';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_order_integrity ON orders;
CREATE TRIGGER trg_protect_order_integrity
BEFORE UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION public.protect_order_integrity();

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow users to read own orders" ON orders;
DROP POLICY IF EXISTS "Allow users to insert own orders" ON orders;
DROP POLICY IF EXISTS "Allow users to update own orders" ON orders;
DROP POLICY IF EXISTS "Allow users to update exchange on own orders" ON orders;
DROP POLICY IF EXISTS "Allow admins to read all orders" ON orders;
DROP POLICY IF EXISTS "Allow admins to update all orders" ON orders;
DROP POLICY IF EXISTS "Allow update orders" ON orders;
DROP POLICY IF EXISTS "Allow select orders" ON orders;
DROP POLICY IF EXISTS "Allow insert orders" ON orders;

-- 1. Allow users to READ their own orders, or Admins to read all
CREATE POLICY "Allow select orders"
ON orders FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.is_admin());

-- 2. Allow users to INSERT their own pending orders during checkout, or Admins to insert
CREATE POLICY "Allow insert orders"
ON orders FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- 3. Allow users to UPDATE their own orders (trigger blocks status/amount tampering), or Admins to update all
CREATE POLICY "Allow update orders"
ON orders FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';

