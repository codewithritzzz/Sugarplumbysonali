-- Signed-in customers can read orders placed with their own email (keep "Confirm email" on)
drop policy if exists "customers read own orders" on public.orders;
create policy "customers read own orders" on public.orders for select to authenticated
  using (lower(customer_email) = lower(auth.jwt() ->> 'email'));
drop policy if exists "customers read own order items" on public.order_items;
create policy "customers read own order items" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id
    and lower(o.customer_email) = lower(auth.jwt() ->> 'email')));
