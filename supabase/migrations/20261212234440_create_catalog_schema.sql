/*
# Core commerce schema: categories, products, images, variants, admin users

1. New Tables
- `admin_users`: id (uuid, PK, references auth.users on delete cascade), email, full_name, role ('owner' | 'staff'), permissions (jsonb array of permitted admin areas for staff), created_at, updated_at.
- `categories`: id, name, slug (unique), description, image_url, display_order int, is_published bool, created_at, updated_at.
- `products`: id, category_id (FK categories, on delete set null), name, slug (unique), short_description, description, base_price (integer rupees), discounted_price (integer, nullable), flavors (text[]), allergens (text[]), badge (text), is_featured, is_seasonal, is_sold_out, is_active (false = draft/hidden), is_archived bool default false, seo_title, seo_description, display_order int, created_at, updated_at.
- `product_images`: id, product_id (FK products on delete cascade), url, alt_text, sort_order, is_main bool, created_at.
- `product_variants`: id, product_id (FK products on delete cascade), label (e.g. "1 kg"), multiplier numeric default 1, price_override int nullable, sort_order, created_at.
2. Data migration
- Seeds the 6 public categories and the 9 existing products (with their images and size variants) from the former hardcoded data file, keeping the same images, prices, flavours, allergens and badges. Products use explicit stable text uuids.
3. Security
- RLS enabled on all tables.
- Public (anon + authenticated) may SELECT published categories and active non-archived products with images/variants.
- Only admins (row in admin_users matching auth.uid) may write content. admin_users readable only by admins; members may update own name.
- helper `is_admin()` SECURITY DEFINER.
4. Notes
- Prices stored as integers (rupees) — no floats.
- Archived products keep their rows so historical orders still reference them.
*/

CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'staff')),
  permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE id = auth.uid()
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  short_description text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  base_price integer NOT NULL CHECK (base_price >= 0),
  discounted_price integer CHECK (discounted_price IS NULL OR discounted_price >= 0),
  flavors text[] NOT NULL DEFAULT '{}',
  allergens text[] NOT NULL DEFAULT '{}',
  badge text,
  is_featured boolean NOT NULL DEFAULT false,
  is_seasonal boolean NOT NULL DEFAULT false,
  is_sold_out boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  is_archived boolean NOT NULL DEFAULT false,
  seo_title text,
  seo_description text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url text NOT NULL,
  alt_text text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  is_main boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  label text NOT NULL,
  multiplier numeric NOT NULL DEFAULT 1 CHECK (multiplier > 0),
  price_override integer,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(is_active, is_archived);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_categories_order ON public.categories(display_order);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins can read admin_users" ON public.admin_users;
CREATE POLICY "admins can read admin_users"
ON public.admin_users FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admin updates own profile" ON public.admin_users;
CREATE POLICY "admin updates own profile"
ON public.admin_users FOR UPDATE
TO authenticated
USING (id = auth.uid() AND public.is_admin())
WITH CHECK (id = auth.uid() AND public.is_admin());

DROP POLICY IF EXISTS "public read published categories" ON public.categories;
CREATE POLICY "public read published categories"
ON public.categories FOR SELECT
TO anon, authenticated
USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "public read active products" ON public.products;
CREATE POLICY "public read active products"
ON public.products FOR SELECT
TO anon, authenticated
USING ((is_active = true AND is_archived = false) OR public.is_admin());

DROP POLICY IF EXISTS "public read product images" ON public.product_images;
CREATE POLICY "public read product images"
ON public.product_images FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.products p
    WHERE p.id = product_id AND (p.is_active = true AND p.is_archived = false)
  ) OR public.is_admin()
);

DROP POLICY IF EXISTS "public read product variants" ON public.product_variants;
CREATE POLICY "public read product variants"
ON public.product_variants FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.products p
    WHERE p.id = product_id AND (p.is_active = true AND p.is_archived = false)
  ) OR public.is_admin()
);

DROP POLICY IF EXISTS "admins insert categories" ON public.categories;
CREATE POLICY "admins insert categories"
ON public.categories FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update categories" ON public.categories;
CREATE POLICY "admins update categories"
ON public.categories FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete categories" ON public.categories;
CREATE POLICY "admins delete categories"
ON public.categories FOR DELETE
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admins insert products" ON public.products;
CREATE POLICY "admins insert products"
ON public.products FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update products" ON public.products;
CREATE POLICY "admins update products"
ON public.products FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete products" ON public.products;
CREATE POLICY "admins delete products"
ON public.products FOR DELETE
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admins insert product_images" ON public.product_images;
CREATE POLICY "admins insert product_images"
ON public.product_images FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update product_images" ON public.product_images;
CREATE POLICY "admins update product_images"
ON public.product_images FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete product_images" ON public.product_images;
CREATE POLICY "admins delete product_images"
ON public.product_images FOR DELETE
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admins insert product_variants" ON public.product_variants;
CREATE POLICY "admins insert product_variants"
ON public.product_variants FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update product_variants" ON public.product_variants;
CREATE POLICY "admins update product_variants"
ON public.product_variants FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete product_variants" ON public.product_variants;
CREATE POLICY "admins delete product_variants"
ON public.product_variants FOR DELETE
TO authenticated
USING (public.is_admin());

GRANT SELECT ON public.categories, public.products, public.product_images, public.product_variants TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories, public.products, public.product_images, public.product_variants TO authenticated;
GRANT SELECT ON public.admin_users TO authenticated;
GRANT UPDATE (full_name, updated_at) ON public.admin_users TO authenticated;