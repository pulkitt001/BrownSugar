-- Create distributor_queries table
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
    status TEXT DEFAULT 'pending'::text -- Can be 'pending', 'reviewed', or 'contacted'
);

-- Note: We allow anonymous users to insert so anyone from the public website can submit the form
ALTER TABLE public.distributor_queries ENABLE ROW LEVEL SECURITY;

-- Drop legacy insecure policies
DROP POLICY IF EXISTS "Allow public inserts" ON public.distributor_queries;
DROP POLICY IF EXISTS "Allow authenticated full access" ON public.distributor_queries;
DROP POLICY IF EXISTS "Allow authenticated updates" ON public.distributor_queries;
DROP POLICY IF EXISTS "Allow authenticated deletes" ON public.distributor_queries;
DROP POLICY IF EXISTS "Allow admins full access to distributor queries" ON public.distributor_queries;

-- 1. Allow public inserts (anyone can submit an inquiry form)
CREATE POLICY "Allow public inserts" ON public.distributor_queries
    FOR INSERT
    TO public
    WITH CHECK (true);

-- 2. Restrict viewing, updating, and deleting STRICTLY to verified Admins
CREATE POLICY "Allow admins full access to distributor queries" ON public.distributor_queries
    FOR ALL
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
      )
    );

-- Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';

