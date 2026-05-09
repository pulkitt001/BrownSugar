-- Enable RLS on orders table
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Allow users to read own orders" ON orders;
DROP POLICY IF EXISTS "Allow users to insert own orders" ON orders;
DROP POLICY IF EXISTS "Allow users to update own orders" ON orders;
DROP POLICY IF EXISTS "Allow admins to read all orders" ON orders;
DROP POLICY IF EXISTS "Allow admins to update all orders" ON orders;

-- 1. Allow users to READ their own orders
CREATE POLICY "Allow users to read own orders"
ON orders FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. Allow users to INSERT their own orders
CREATE POLICY "Allow users to insert own orders"
ON orders FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 3. Allow users to UPDATE their own orders (CRITICAL FOR PAYMENT VERIFICATION)
CREATE POLICY "Allow users to update own orders"
ON orders FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- 4. Allow Admins to SELECT all orders
CREATE POLICY "Allow admins to read all orders"
ON orders FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
);

-- 5. Allow Admins to UPDATE all orders
CREATE POLICY "Allow admins to update all orders"
ON orders FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
);
