-- Enable RLS on the reviews table if it's not already enabled
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Allow anyone (including anonymous users) to read approved reviews
CREATE POLICY "Allow public to read approved reviews" 
ON reviews FOR SELECT 
USING (status = 'approved');

-- Allow anyone to insert a new review
CREATE POLICY "Allow anyone to insert a review" 
ON reviews FOR INSERT 
WITH CHECK (true);

-- (Optional) If you want users to be able to read their own pending reviews, you might need another policy,
-- but for the current frontend, the above two policies should resolve the 403 Forbidden error.
