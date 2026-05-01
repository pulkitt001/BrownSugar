-- 1. Allow admins to read ALL reviews (pending, approved, rejected)
CREATE POLICY "Allow admins to read all reviews"
ON reviews FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
);

-- 2. Allow admins to update reviews (approve / reject)
CREATE POLICY "Allow admins to update all reviews"
ON reviews FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
);

-- 3. Allow admins to delete reviews
CREATE POLICY "Allow admins to delete all reviews"
ON reviews FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
);
