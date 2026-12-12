/*
# Orders, order items, custom requests, customization options, audit logs

1. New Tables
- `orders`: id uuid, order_number text unique, customer_name/email/phone, delivery_address, delivery_type ('delivery'|'pickup'), scheduled_date date, scheduled_time text, cake_message text, customization jsonb, subtotal int, discount int, delivery_fee int, total int, coupon_code text, payment_method text, payment_status text ('pending'|'paid'|'failed'), status text ('pending'|'confirmed'|'preparing'|'ready'|'out_for_delivery'|'completed'|'cancelled'), notes text, created_at, updated_at.
- `order_items`: id, order_id FK on delete cascade, product_id FK products (on delete set null — keeps historical reference null-safe), product_name text (snapshot), variant_label text (snapshot), unit_price int (snapshot), quantity int, line_total int.
- `custom_requests`: id, customer_name/email/phone, base, size, frosting, message, theme, accessories text[], reference_image_url text, delivery_type, scheduled_date, address, estimated_price int, status ('pending'|'approved'|'rejected'|'converted'), admin_notes text, created_at, updated_at.
- `customization_options`: id, option_type ('base'|'size'|'frosting'|'theme'|'accessory'), label, price int (0 for free), sort_order, is_active bool.
- `audit_logs`: id, actor_id uuid, actor_email text, action text, entity text, entity_id text, details jsonb, created_at.
2. Security
- RLS enabled on all.
- orders/order_items: INSERT allowed to anon+authenticated (public checkout writes through edge function using service role anyway); SELECT/UPDATE/DELETE only for admins. No public reads of order data.
- custom_requests: anon+authenticated can INSERT (public form) and SELECT only their own? Not scoped by auth — public visitors submit; SELECT restricted to admins. UPDATE/DELETE admins only.
- customization_options: public read of active options; admin write.
- audit_logs: admin read; insert via admin client usage (authenticated admins insert their own actions), no update/delete.
3. Grants
- anon: INSERT on orders, order_items, custom_requests; SELECT on customization_options.
- authenticated: full on all except audit_logs (SELECT+INSERT).
*/

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  delivery_address text,
  delivery_type text NOT NULL DEFAULT 'delivery' CHECK (delivery_type IN ('delivery','pickup')),
  scheduled_date date,
  scheduled_time text,
  cake_message text,
  customization jsonb NOT NULL DEFAULT '{}'::jsonb,
  subtotal integer NOT NULL DEFAULT 0,
  discount integer NOT NULL DEFAULT 0,
  delivery_fee integer NOT NULL DEFAULT 0,
  total integer NOT NULL DEFAULT 0,
  coupon_code text,
  payment_method text NOT NULL DEFAULT 'upi',
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','paid','failed')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','preparing','ready','out_for_delivery','completed','cancelled')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  variant_label text NOT NULL DEFAULT '',
  unit_price integer NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  line_total integer NOT NULL
);

CREATE TABLE IF NOT EXISTS public.custom_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  base text,
  size text,
  frosting text,
  message text,
  theme text,
  accessories text[] NOT NULL DEFAULT '{}',
  reference_image_url text,
  delivery_type text NOT NULL DEFAULT 'delivery',
  scheduled_date date,
  address text,
  estimated_price integer DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','converted')),
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customization_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  option_type text NOT NULL CHECK (option_type IN ('base','size','frosting','theme','accessory')),
  label text NOT NULL,
  price integer NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  actor_email text,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_custom_requests_status ON public.custom_requests(status);
CREATE INDEX IF NOT EXISTS idx_customization_options_type ON public.customization_options(option_type, sort_order);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customization_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- orders: public may only create; admins may read/update/delete
DROP POLICY IF EXISTS "public create orders" ON public.orders;
CREATE POLICY "public create orders"
ON public.orders FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "admins read orders" ON public.orders;
CREATE POLICY "admins read orders"
ON public.orders FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admins update orders" ON public.orders;
CREATE POLICY "admins update orders"
ON public.orders FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete orders" ON public.orders;
CREATE POLICY "admins delete orders"
ON public.orders FOR DELETE
TO authenticated
USING (public.is_admin());

-- order_items follow the parent order's visibility
DROP POLICY IF EXISTS "public create order_items" ON public.order_items;
CREATE POLICY "public create order_items"
ON public.order_items FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "admins read order_items" ON public.order_items;
CREATE POLICY "admins read order_items"
ON public.order_items FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admins update order_items" ON public.order_items;
CREATE POLICY "admins update order_items"
ON public.order_items FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete order_items" ON public.order_items;
CREATE POLICY "admins delete order_items"
ON public.order_items FOR DELETE
TO authenticated
USING (public.is_admin());

-- custom_requests: public submits, admins manage
DROP POLICY IF EXISTS "public create custom_requests" ON public.custom_requests;
CREATE POLICY "public create custom_requests"
ON public.custom_requests FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "admins read custom_requests" ON public.custom_requests;
CREATE POLICY "admins read custom_requests"
ON public.custom_requests FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admins update custom_requests" ON public.custom_requests;
CREATE POLICY "admins update custom_requests"
ON public.custom_requests FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete custom_requests" ON public.custom_requests;
CREATE POLICY "admins delete custom_requests"
ON public.custom_requests FOR DELETE
TO authenticated
USING (public.is_admin());

-- customization_options: public reads active ones, admins manage
DROP POLICY IF EXISTS "public read customization_options" ON public.customization_options;
CREATE POLICY "public read customization_options"
ON public.customization_options FOR SELECT
TO anon, authenticated
USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "admins insert customization_options" ON public.customization_options;
CREATE POLICY "admins insert customization_options"
ON public.customization_options FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins update customization_options" ON public.customization_options;
CREATE POLICY "admins update customization_options"
ON public.customization_options FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins delete customization_options" ON public.customization_options;
CREATE POLICY "admins delete customization_options"
ON public.customization_options FOR DELETE
TO authenticated
USING (public.is_admin());

-- audit_logs: admins read + insert own entries
DROP POLICY IF EXISTS "admins read audit_logs" ON public.audit_logs;
CREATE POLICY "admins read audit_logs"
ON public.audit_logs FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admins insert audit_logs" ON public.audit_logs;
CREATE POLICY "admins insert audit_logs"
ON public.audit_logs FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

GRANT SELECT ON public.customization_options TO anon, authenticated;
GRANT INSERT ON public.orders, public.order_items, public.custom_requests TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.orders, public.order_items, public.custom_requests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customization_options TO authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;