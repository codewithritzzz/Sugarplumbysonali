alter table public.profiles add column if not exists address text not null default '';

-- Customers may cancel their own order only before preparation starts
create or replace function public.cancel_my_order(order_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update orders set status = 'cancelled'
  where id = order_id and status in ('pending','confirmed')
    and lower(customer_email) = lower(auth.jwt() ->> 'email');
  return found;
end $$;
revoke execute on function public.cancel_my_order(uuid) from public, anon;
grant execute on function public.cancel_my_order(uuid) to authenticated;
