/*
# Storage buckets and upload policies

1. What it does
- Creates public buckets: product-images, gallery, banners, branding (public website media, readable by anyone with the URL).
- Creates private bucket: customer-references (custom cake reference images, accessed via signed URLs by admins).
2. Security
- Public buckets: public can read objects; only authenticated admins (is_admin()) may insert/update/delete.
- customer-references: public may INSERT into their own upload path; only admins may read. Public read denied.
*/

INSERT INTO storage.buckets (id, name, public) VALUES
  ('product-images', 'product-images', true),
  ('gallery', 'gallery', true),
  ('banners', 'banners', true),
  ('branding', 'branding', true),
  ('customer-references', 'customer-references', false)
ON CONFLICT (id) DO NOTHING;

-- Public read for public buckets
DROP POLICY IF EXISTS "public read product-images" ON storage.objects;
CREATE POLICY "public read product-images"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id IN ('product-images','gallery','banners','branding'));

-- Admin write for public buckets
DROP POLICY IF EXISTS "admins write public media" ON storage.objects;
CREATE POLICY "admins write public media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id IN ('product-images','gallery','banners','branding') AND public.is_admin());

DROP POLICY IF EXISTS "admins update public media" ON storage.objects;
CREATE POLICY "admins update public media"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id IN ('product-images','gallery','banners','branding') AND public.is_admin());

DROP POLICY IF EXISTS "admins delete public media" ON storage.objects;
CREATE POLICY "admins delete public media"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id IN ('product-images','gallery','banners','branding') AND public.is_admin());

-- customer-references: anyone can upload (public form), only admins can read
DROP POLICY IF EXISTS "public upload customer references" ON storage.objects;
CREATE POLICY "public upload customer references"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'customer-references');

DROP POLICY IF EXISTS "admins read customer references" ON storage.objects;
CREATE POLICY "admins read customer references"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'customer-references' AND public.is_admin());