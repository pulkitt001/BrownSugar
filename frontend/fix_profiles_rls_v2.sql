-- RLS FIX V2: Secure & Production-Ready Profiles Security
-- Prevents privilege escalation to admin and secures customer PII

DO $$
DECLARE
    pol record;
BEGIN
    -- Loop through all policies on the public.profiles table
    FOR pol IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'profiles'
    LOOP
        -- Execute dynamic SQL to drop each policy found
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
    END LOOP;
END $$;

-- Drop the function if it exists to strictly recreate it
DROP FUNCTION IF EXISTS public.is_admin();

-- Re-create the secure anti-recursion admin check function
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$;

-- Protect the 'role' column: non-admins cannot change their own role to 'admin'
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

-- Ensure RLS is enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 1. VIEW: Users can ONLY view their own profile; Admins can view all profiles
-- Prevents public scraping of all customer emails, phone numbers, and addresses
CREATE POLICY "v2_users_view_own" 
ON public.profiles FOR SELECT 
TO authenticated
USING (auth.uid() = id OR public.is_admin());

-- 2. INSERT: Users can insert their OWN profile during registration
CREATE POLICY "v2_users_insert_own" 
ON public.profiles FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = id);

-- 3. UPDATE: Users can update their OWN profile (name, phone, address)
CREATE POLICY "v2_users_update_own" 
ON public.profiles FOR UPDATE 
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- 4. ADMIN: Admins can do everything
CREATE POLICY "v2_admins_manage_all" 
ON public.profiles FOR ALL 
TO authenticated
USING (public.is_admin());

-- Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';



