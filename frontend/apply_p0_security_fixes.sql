-- ==============================================================================
-- BROWNSUGAR PRODUCTION SECURITY & INTEGRITY FIXES (P0 AUDIT RESOLUTION)
-- Run this complete script in your Supabase SQL Editor to secure your database.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. SECURE PROFILES: Prevent Privilege Escalation to Admin & Protect Customer PII
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Dynamic drop of legacy policies on profiles to prevent recursion conflicts
DO $$
DECLARE
    pol record;
BEGIN
    FOR pol IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'profiles'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
    END LOOP;
END $$;

-- Anti-recursion function to check admin status securely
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

-- Protect the 'role' column: Disallows non-admins from changing their role to 'admin'
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER AS $$
BEGIN
  IF (OLD.role IS DISTINCT FROM NEW.role) THEN
    IF NOT (public.is_admin()) THEN
      NEW.role := OLD.role; -- Silently preserve original role
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();

-- Only allow authenticated users to view their OWN profile, or admins to view all
CREATE POLICY "v2_users_view_own" 
ON public.profiles FOR SELECT 
TO authenticated
USING (auth.uid() = id OR public.is_admin());

-- Allow users to insert their own profile during registration
CREATE POLICY "v2_users_insert_own" 
ON public.profiles FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = id);

-- Allow users to update their own profile details
CREATE POLICY "v2_users_update_own" 
ON public.profiles FOR UPDATE 
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Full access for admins
CREATE POLICY "v2_admins_manage_all" 
ON public.profiles FOR ALL 
TO authenticated
USING (public.is_admin());


-- ------------------------------------------------------------------------------
-- 2. SECURE ORDERS: Prevent Fake Payment Marking & Status Tampering
-- ------------------------------------------------------------------------------
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Ensure cancellation tracking columns exist
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancelled_by TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;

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

DROP TRIGGER IF EXISTS trg_protect_order_integrity ON public.orders;
CREATE TRIGGER trg_protect_order_integrity
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.protect_order_integrity();

-- Drop all old policies
DROP POLICY IF EXISTS "Allow users to read own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow users to insert own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow users to update own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow users to update exchange on own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow admins to read all orders" ON public.orders;
DROP POLICY IF EXISTS "Allow admins to update all orders" ON public.orders;
DROP POLICY IF EXISTS "Allow update orders" ON public.orders;
DROP POLICY IF EXISTS "Allow select orders" ON public.orders;
DROP POLICY IF EXISTS "Allow insert orders" ON public.orders;

-- 1. SELECT: Users can read their own orders; Admins can read all orders
CREATE POLICY "Allow select orders"
ON public.orders FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.is_admin());

-- 2. INSERT: Users can insert their own orders; Admins can insert
CREATE POLICY "Allow insert orders"
ON public.orders FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- 3. UPDATE: Users can update their own orders (e.g. for exchange request, protected by trigger); Admins can update all orders
CREATE POLICY "Allow update orders"
ON public.orders FOR UPDATE
TO authenticated
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());


-- ------------------------------------------------------------------------------
-- 3. SECURE DISTRIBUTOR QUERIES: Prevent Public Data Harvesting of B2B Leads
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.distributor_queries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    company_name TEXT,
    country TEXT NOT NULL,
    state TEXT,
    city TEXT,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'pending'::text
);

ALTER TABLE public.distributor_queries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public inserts" ON public.distributor_queries;
DROP POLICY IF EXISTS "Allow authenticated full access" ON public.distributor_queries;
DROP POLICY IF EXISTS "Allow authenticated updates" ON public.distributor_queries;
DROP POLICY IF EXISTS "Allow authenticated deletes" ON public.distributor_queries;
DROP POLICY IF EXISTS "Allow admins full access to distributor queries" ON public.distributor_queries;

-- Allow public to submit application forms
CREATE POLICY "Allow public inserts" ON public.distributor_queries
    FOR INSERT
    TO public
    WITH CHECK (true);

-- Restrict viewing, updating, and deleting strictly to verified Admins
CREATE POLICY "Allow admins full access to distributor queries" ON public.distributor_queries
    FOR ALL
    TO authenticated
    USING (public.is_admin());


-- ------------------------------------------------------------------------------
-- 4. SECURE CONTACT MESSAGES: Prevent Customer Support Data Harvesting
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  order_id TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'read', 'resolved')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert to contact_messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Allow admins select contact_messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Allow admins update contact_messages" ON public.contact_messages;

-- Allow public to submit contact support messages
CREATE POLICY "Allow public insert to contact_messages"
ON public.contact_messages
FOR INSERT
TO public
WITH CHECK (true);

-- Restrict viewing and updating strictly to verified Admins
CREATE POLICY "Allow admins select contact_messages"
ON public.contact_messages
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY "Allow admins update contact_messages"
ON public.contact_messages
FOR UPDATE
TO authenticated
USING (public.is_admin());


-- ------------------------------------------------------------------------------
-- 5. RELOAD POSTGREST SCHEMA CACHE
-- ------------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
