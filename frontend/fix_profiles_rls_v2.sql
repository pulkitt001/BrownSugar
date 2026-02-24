-- RLS FIX V2: "Scorched Earth" Approach
-- This script will dynamically find and DROP ALL policies on the "profiles" table
-- regardless of their names, to ensure no hidden recursion policies remain.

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

-- Re-create the secure function
-- SECURITY DEFINER is crucial here. It runs as the database owner, NOT the user.
-- This bypasses RLS on the 'profiles' table when checking admin status.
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

-- Ensure RLS is enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Re-create SAFE policies

-- 1. VIEW: Allow everyone to view profiles (needed for public pages/reviews etc)
-- Conflicting policies usually happen here. We just say "true" to allow reading.
CREATE POLICY "v2_public_view_profiles" 
ON public.profiles FOR SELECT 
USING (true); 

-- 2. INSERT: Users can insert their OWN profile
CREATE POLICY "v2_users_insert_own" 
ON public.profiles FOR INSERT 
WITH CHECK (auth.uid() = id);

-- 3. UPDATE: Users can update their OWN profile
CREATE POLICY "v2_users_update_own" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = id);

-- 4. ADMIN: Admins can do everything (using the secure anti-recursion function)
CREATE POLICY "v2_admins_manage_all" 
ON public.profiles FOR ALL 
USING (is_admin());

-- 5. STORAGE / AVATARS (If you have a separate table for that, it's fine. 
-- If you are using 'storage.objects', that is separate. This is just for 'public.profiles')


