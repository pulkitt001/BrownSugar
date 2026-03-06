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

-- Enable Row Level Security
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert (since it's a public contact form)
CREATE POLICY "Allow public insert to contact_messages"
ON public.contact_messages
FOR INSERT
WITH CHECK (true);

-- Allow admins viewing access
CREATE POLICY "Allow admins select contact_messages"
ON public.contact_messages
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow admins update contact_messages"
ON public.contact_messages
FOR UPDATE
TO authenticated
USING (true);
