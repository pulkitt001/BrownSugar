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

-- Allow public inserts
CREATE POLICY "Allow public inserts" ON public.distributor_queries
    FOR INSERT
    TO public
    WITH CHECK (true);

-- Allow authenticated users to view all
CREATE POLICY "Allow authenticated full access" ON public.distributor_queries
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow authenticated users to update
CREATE POLICY "Allow authenticated updates" ON public.distributor_queries
    FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Allow authenticated users to delete
CREATE POLICY "Allow authenticated deletes" ON public.distributor_queries
    FOR DELETE
    TO authenticated
    USING (true);
