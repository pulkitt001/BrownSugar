-- Enable RLS on the reviews table
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow public to read approved reviews" ON reviews;
DROP POLICY IF EXISTS "Allow anyone to insert a review" ON reviews;

-- 1. Allow anyone (including anonymous visitors) to read approved reviews
CREATE POLICY "Allow public to read approved reviews" 
ON reviews FOR SELECT 
USING (status = 'approved');

-- 2. Allow anyone to submit a new review, but STRICTLY with 'pending' status
-- Prevents bots or users from directly injecting pre-approved reviews without admin review
CREATE POLICY "Allow anyone to insert a review" 
ON reviews FOR INSERT 
TO public
WITH CHECK (status = 'pending' OR status IS NULL);

-- Notify PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';

