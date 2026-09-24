-- Preserve existing category images and product mappings while replacing the
-- legacy "concerns" data model with categories.
DO $$
BEGIN
  IF to_regclass('public.categories') IS NULL
    AND to_regclass('public.concerns') IS NOT NULL THEN
    ALTER TABLE public.concerns RENAME TO categories;
  END IF;
END $$;

-- Images are optional so categories can be seeded and added before an image
-- is uploaded in admin. Existing rows keep their current image_url values.
ALTER TABLE public.categories
  ALTER COLUMN image_url DROP NOT NULL,
  ALTER COLUMN image_url SET DEFAULT '';

-- Remove leftover Shop-by-Concerns rows so only the new Categories remain.
DELETE FROM public.categories
WHERE lower(name) NOT IN (
  'facial kits',
  'detan treatment',
  'algae masks',
  'melting masks',
  'all products'
);

-- Seed the initial categories without duplicating them if this migration is re-run.
INSERT INTO public.categories (name, image_url, product_ids)
SELECT seed.name, '', ARRAY[]::uuid[]
FROM (
  VALUES
    ('Facial kits'),
    ('Detan treatment'),
    ('Algae Masks'),
    ('Melting Masks'),
    ('All Products')
) AS seed(name)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.categories category
  WHERE lower(category.name) = lower(seed.name)
);

NOTIFY pgrst, 'reload schema';
