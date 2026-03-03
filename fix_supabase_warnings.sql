-- Fix for "Function public.is_admin has a role mutable search_path"
ALTER FUNCTION public.is_admin() SET search_path = '';

-- Fix for "Function public.handle_new_user has a role mutable search_path"
-- The signature of handle_new_user is typically `handle_new_user()` assuming it is a trigger function.
ALTER FUNCTION public.handle_new_user() SET search_path = '';

-- Note: Setting search_path to '' forces the function to explicitly reference schemas (e.g., public.profiles)
-- which is the highest security recommendation by Supabase to prevent search_path injection attacks.
