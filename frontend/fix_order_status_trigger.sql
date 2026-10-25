-- ==============================================================================
-- BROWNSUGAR FIX: Order Status Modification & Cancellation Tracking
-- Run this in your Supabase SQL Editor (Dashboard -> SQL Editor -> New Query -> Run)
-- ==============================================================================

-- 1. Ensure cancellation tracking columns exist on orders table
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancelled_by TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;

-- 2. Update is_admin() to recognize both authenticated admin users AND service_role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  claim_role text;
BEGIN
  -- Check 1: Direct PostgreSQL system roles (service_role, postgres, supabase_admin)
  IF current_user IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN TRUE;
  END IF;

  -- Check 2: PostgREST JWT claim role = 'service_role' (used by Next.js server API)
  BEGIN
    claim_role := current_setting('request.jwt.claim.role', true);
  EXCEPTION WHEN OTHERS THEN
    claim_role := NULL;
  END;

  IF claim_role = 'service_role' OR auth.role() = 'service_role' THEN
    RETURN TRUE;
  END IF;

  -- Check 3: Authenticated end-user with 'admin' role in public.profiles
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

-- 3. Update protect_order_integrity() trigger to allow admin & service_role updates
CREATE OR REPLACE FUNCTION public.protect_order_integrity()
RETURNS TRIGGER AS $$
BEGIN
  -- Allow service_role and verified admins to update any column
  IF (public.is_admin()) THEN
    RETURN NEW;
  END IF;

  -- Protect against tampering by non-admin users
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

-- 4. Re-bind trigger to orders table
DROP TRIGGER IF EXISTS trg_protect_order_integrity ON public.orders;
CREATE TRIGGER trg_protect_order_integrity
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.protect_order_integrity();

-- 5. Notify PostgREST to reload schema cache immediately
NOTIFY pgrst, 'reload schema';
