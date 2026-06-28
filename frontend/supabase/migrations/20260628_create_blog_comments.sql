-- Blog comments with moderation.
-- Public visitors can submit comments; only approved comments are shown publicly.
-- Admins (see public.is_admin()) can read all, approve ("keep"), and delete.

CREATE TABLE IF NOT EXISTS public.blog_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  blog_id UUID NOT NULL REFERENCES public.blogs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  comment TEXT NOT NULL,
  is_approved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS blog_comments_blog_id_idx ON public.blog_comments (blog_id);

ALTER TABLE public.blog_comments ENABLE ROW LEVEL SECURITY;

-- Anyone can submit a comment (it starts unapproved).
CREATE POLICY "Public insert comments"
ON public.blog_comments
FOR INSERT
TO public
WITH CHECK (true);

-- Anyone can read approved comments.
CREATE POLICY "Public read approved comments"
ON public.blog_comments
FOR SELECT
TO public
USING (is_approved = true);

-- Admins can read every comment (approved or not).
CREATE POLICY "Admin read all comments"
ON public.blog_comments
FOR SELECT
TO authenticated
USING (is_admin());

-- Admins can approve / edit comments.
CREATE POLICY "Admin update comments"
ON public.blog_comments
FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Admins can delete comments.
CREATE POLICY "Admin delete comments"
ON public.blog_comments
FOR DELETE
TO authenticated
USING (is_admin());
