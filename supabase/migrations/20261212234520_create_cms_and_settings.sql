/*
# CMS, gallery, testimonials, coupons, settings, messages, delivery slots

1. New Tables
- `website_content`: id, section text, page text, content jsonb (structured, non-executable), is_published bool, display_order int, created_at, updated_at. Unique (page, section).
- `site_settings`: singleton key/value: key text PK, value jsonb, updated_at.
- `gallery`: id, src url, alt_text, caption, category text, display_order, is_published, created_at.
- `gallery_categories`: id, name, slug unique, display_order.
- `testimonials`: id, name, role, text, rating int 1-5, image_url, is_published, display_order, created_at.
- `coupons`: id, code unique, discount_type ('percent'|'fixed'), discount_value int, min_order int, starts_at, expires_at, usage_limit int, used_count int, product_id fk null, category_id fk null, is_active.
- `contact_messages`: id, name, email, phone, subject, message, status ('new'|'read'|'responded'|'archived'), created_at.
- `delivery_slots`: id, label text, sort_order, is_active.
- `closed_dates`: id, date date unique, reason text.
2. Security
- RLS on all.
- Public reads published website_content, gallery, gallery_categories, testimonials, active coupons list (code validated server-side; coupon rows readable only to admins), site_settings (public config), delivery_slots, closed_dates.
- Admins write everything; contact_messages: public insert only, admin read/update/delete.
3. Grants mirror policy roles.
*/

CREATE TABLE IF NOT EXISTS public.website_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page text NOT NULL,
  section text NOT NULL,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_published boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (page, section)
);

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gallery_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  src text NOT NULL,
  alt_text text NOT NULL DEFAULT '',
  caption text NOT NULL DEFAULT '',
  category_slug text NOT NULL DEFAULT 'cakes',
  display_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL DEFAULT '',
  text text NOT NULL,
  rating integer NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  image_url text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type text NOT NULL CHECK (discount_type IN ('percent','fixed')),
  discount_value integer NOT NULL CHECK (discount_value > 0),
  min_order integer NOT NULL DEFAULT 0,
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit integer,
  used_count integer NOT NULL DEFAULT 0,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','responded','archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.delivery_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.closed_dates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL UNIQUE,
  reason text NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_website_content_page ON public.website_content(page);
CREATE INDEX IF NOT EXISTS idx_gallery_published ON public.gallery(is_published, display_order);
CREATE INDEX IF NOT EXISTS idx_testimonials_published ON public.testimonials(is_published, display_order);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON public.contact_messages(status);

ALTER TABLE public.website_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.closed_dates ENABLE ROW LEVEL SECURITY;

-- website_content
DROP POLICY IF EXISTS "public read published content" ON public.website_content;
CREATE POLICY "public read published content"
ON public.website_content FOR SELECT
TO anon, authenticated
USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "admins write content" ON public.website_content;
CREATE POLICY "admins write content"
ON public.website_content FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update content" ON public.website_content;
CREATE POLICY "admins update content"
ON public.website_content FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete content" ON public.website_content;
CREATE POLICY "admins delete content"
ON public.website_content FOR DELETE
TO authenticated
USING (public.is_admin());

-- site_settings (public config is fine to expose; no secrets stored here)
DROP POLICY IF EXISTS "public read settings" ON public.site_settings;
CREATE POLICY "public read settings"
ON public.site_settings FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "admins write settings" ON public.site_settings;
CREATE POLICY "admins write settings"
ON public.site_settings FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update settings" ON public.site_settings;
CREATE POLICY "admins update settings"
ON public.site_settings FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete settings" ON public.site_settings;
CREATE POLICY "admins delete settings"
ON public.site_settings FOR DELETE
TO authenticated
USING (public.is_admin());

-- gallery_categories
DROP POLICY IF EXISTS "public read gallery_categories" ON public.gallery_categories;
CREATE POLICY "public read gallery_categories"
ON public.gallery_categories FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "admins write gallery_categories" ON public.gallery_categories;
CREATE POLICY "admins write gallery_categories"
ON public.gallery_categories FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update gallery_categories" ON public.gallery_categories;
CREATE POLICY "admins update gallery_categories"
ON public.gallery_categories FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete gallery_categories" ON public.gallery_categories;
CREATE POLICY "admins delete gallery_categories"
ON public.gallery_categories FOR DELETE
TO authenticated
USING (public.is_admin());

-- gallery
DROP POLICY IF EXISTS "public read gallery" ON public.gallery;
CREATE POLICY "public read gallery"
ON public.gallery FOR SELECT
TO anon, authenticated
USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "admins insert gallery" ON public.gallery;
CREATE POLICY "admins insert gallery"
ON public.gallery FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update gallery" ON public.gallery;
CREATE POLICY "admins update gallery"
ON public.gallery FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete gallery" ON public.gallery;
CREATE POLICY "admins delete gallery"
ON public.gallery FOR DELETE
TO authenticated
USING (public.is_admin());

-- testimonials
DROP POLICY IF EXISTS "public read testimonials" ON public.testimonials;
CREATE POLICY "public read testimonials"
ON public.testimonials FOR SELECT
TO anon, authenticated
USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "admins insert testimonials" ON public.testimonials;
CREATE POLICY "admins insert testimonials"
ON public.testimonials FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update testimonials" ON public.testimonials;
CREATE POLICY "admins update testimonials"
ON public.testimonials FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete testimonials" ON public.testimonials;
CREATE POLICY "admins delete testimonials"
ON public.testimonials FOR DELETE
TO authenticated
USING (public.is_admin());

-- coupons: admin only (validated server-side on order creation)
DROP POLICY IF EXISTS "admins read coupons" ON public.coupons;
CREATE POLICY "admins read coupons"
ON public.coupons FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admins insert coupons" ON public.coupons;
CREATE POLICY "admins insert coupons"
ON public.coupons FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update coupons" ON public.coupons;
CREATE POLICY "admins update coupons"
ON public.coupons FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete coupons" ON public.coupons;
CREATE POLICY "admins delete coupons"
ON public.coupons FOR DELETE
TO authenticated
USING (public.is_admin());

-- contact_messages: public submits, admins manage
DROP POLICY IF EXISTS "public create contact_messages" ON public.contact_messages;
CREATE POLICY "public create contact_messages"
ON public.contact_messages FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "admins read contact_messages" ON public.contact_messages;
CREATE POLICY "admins read contact_messages"
ON public.contact_messages FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admins update contact_messages" ON public.contact_messages;
CREATE POLICY "admins update contact_messages"
ON public.contact_messages FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete contact_messages" ON public.contact_messages;
CREATE POLICY "admins delete contact_messages"
ON public.contact_messages FOR DELETE
TO authenticated
USING (public.is_admin());

-- delivery_slots + closed_dates: public reads, admins write
DROP POLICY IF EXISTS "public read delivery_slots" ON public.delivery_slots;
CREATE POLICY "public read delivery_slots"
ON public.delivery_slots FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "admins write delivery_slots" ON public.delivery_slots;
CREATE POLICY "admins write delivery_slots"
ON public.delivery_slots FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update delivery_slots" ON public.delivery_slots;
CREATE POLICY "admins update delivery_slots"
ON public.delivery_slots FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete delivery_slots" ON public.delivery_slots;
CREATE POLICY "admins delete delivery_slots"
ON public.delivery_slots FOR DELETE
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "public read closed_dates" ON public.closed_dates;
CREATE POLICY "public read closed_dates"
ON public.closed_dates FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "admins write closed_dates" ON public.closed_dates;
CREATE POLICY "admins write closed_dates"
ON public.closed_dates FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update closed_dates" ON public.closed_dates;
CREATE POLICY "admins update closed_dates"
ON public.closed_dates FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete closed_dates" ON public.closed_dates;
CREATE POLICY "admins delete closed_dates"
ON public.closed_dates FOR DELETE
TO authenticated
USING (public.is_admin());

GRANT SELECT ON public.website_content, public.site_settings, public.gallery_categories, public.gallery, public.testimonials, public.delivery_slots, public.closed_dates TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.website_content, public.site_settings, public.gallery_categories, public.gallery, public.testimonials, public.delivery_slots, public.closed_dates TO authenticated;
GRANT SELECT ON public.coupons TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.coupons TO authenticated;
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;