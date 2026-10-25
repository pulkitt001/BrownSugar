-- Enable RLS on orders table
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- 1. Ensure cancellation tracking columns exist on orders table
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancelled_by TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;

-- 2. Anti-recursion function to check admin status securely (supports both service_role & authenticated admin)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  claim_role text;
BEGIN
  -- Direct PostgreSQL system roles (service_role, postgres, supabase_admin)
  IF current_user IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN TRUE;
  END IF;

  -- PostgREST JWT claim role = 'service_role' (used by Next.js server API)
  BEGIN
    claim_role := current_setting('request.jwt.claim.role', true);
  EXCEPTION WHEN OTHERS THEN
    claim_role := NULL;
  END;

  IF claim_role = 'service_role' OR auth.role() = 'service_role' THEN
    RETURN TRUE;
  END IF;

  -- Authenticated end-user with 'admin' role in public.profiles
  IF auth.uid() IS NOT NULL THEN
    RETURN EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    );
  END IF;

  RETURN FALSE;
END;
$$;

-- 3. Anti-tampering Trigger: Guarantees at database engine level that non-admins cannot
-- modify critical financial and status columns (allows admins & service_role)
CREATE OR REPLACE FUNCTION public.protect_order_integrity()
RETURNS TRIGGER AS $$
BEGIN
  IF (public.is_admin()) THEN
    RETURN NEW;
  END IF;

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

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_order_integrity ON public.orders;
CREATE TRIGGER trg_protect_order_integrity
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.protect_order_integrity();

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow users to read own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow users to insert own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow users to update own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow users to update exchange on own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow admins to read all orders" ON public.orders;
DROP POLICY IF EXISTS "Allow admins to update all orders" ON public.orders;
DROP POLICY IF EXISTS "Allow update orders" ON public.orders;
DROP POLICY IF EXISTS "Allow select orders" ON public.orders;
DROP POLICY IF EXISTS "Allow insert orders" ON public.orders;

-- 1. Allow users to READ their own orders, or Admins to read all
CREATE POLICY "Allow select orders"
ON public.orders FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.is_admin());

-- 2. Allow users to INSERT their own pending orders during checkout, or Admins to insert
CREATE POLICY "Allow insert orders"
ON public.orders FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- 3. Allow users to UPDATE their own orders (trigger blocks status/amount tampering), or Admins to update all
CREATE POLICY "Allow update orders"
ON public.orders FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';
