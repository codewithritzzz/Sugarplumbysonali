-- Orders are created only by the create-order function (service role)
drop policy if exists "public create orders" on public.orders;
revoke insert on public.orders, public.order_items from anon, authenticated;
