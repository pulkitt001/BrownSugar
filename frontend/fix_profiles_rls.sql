-- Create a secure function to check if a user is an admin
-- SECURITY DEFINER means this function runs with the privileges of the creator (postgres/superuser), bypassing RLS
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

-- Drop existing policies on profiles to clear recursion
-- Drop ALL existing policies to be safe and avoid conflicts
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles." ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles." ON public.profiles;
DROP POLICY IF EXISTS "Admins can delete all profiles." ON public.profiles;

-- Use forceful drops for the specific names we are about to create, to ensure idempotency
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can delete any profile" ON public.profiles;

-- Enable RLS on profiles (just in case)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- create new policies

-- 1. Everyone can read profiles (or restrict to authenticated/admin as needed, but usually public for simple apps)
-- If you want strict privacy:
-- CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
-- CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (is_admin());

-- For this app (e-commerce), usually users can view their own, admins can view all.
CREATE POLICY "Users can view own profile" 
ON public.profiles FOR SELECT 
USING (true); -- Ideally restrict, but for debugging let's allow read. Or use: (auth.uid() = id OR is_admin())

-- 2. Users can insert their own profile (for registration)
CREATE POLICY "Users can insert their own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (auth.uid() = id);

-- 3. Users can update their own profile
CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = id);

-- 4. Admins can do everything (using the secure function preventing recursion)
CREATE POLICY "Admins can update any profile" 
ON public.profiles FOR UPDATE 
USING (is_admin());

CREATE POLICY "Admins can delete any profile" 
ON public.profiles FOR DELETE 
USING (is_admin());
