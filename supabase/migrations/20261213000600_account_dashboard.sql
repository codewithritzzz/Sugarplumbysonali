alter table public.profiles add column if not exists birthday date,
  add column if not exists anniversary date,
  add column if not exists marketing_opt_in boolean not null default false;

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label text not null default 'Home' check (label in ('Home','Work','Other')),
  recipient text not null, phone text not null, house text not null, building text not null default '',
  street text not null, landmark text not null default '', city text not null, state text not null,
  pin text not null check (pin ~ '^[0-9]{6}$'), is_default boolean not null default false
);
create unique index if not exists one_default_address on public.addresses(user_id) where is_default;
create table if not exists public.wishlist (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  primary key (user_id, product_id)
);
create table if not exists public.deletion_requests (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  email text not null default (auth.jwt() ->> 'email'), created_at timestamptz not null default now()
);
alter table public.addresses enable row level security;
alter table public.wishlist enable row level security;
alter table public.deletion_requests enable row level security;
drop policy if exists "own addresses" on public.addresses;
create policy "own addresses" on public.addresses for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own wishlist" on public.wishlist;
create policy "own wishlist" on public.wishlist for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "request own deletion" on public.deletion_requests;
create policy "request own deletion" on public.deletion_requests for insert to authenticated
  with check (user_id = auth.uid() and email = auth.jwt() ->> 'email');
drop policy if exists "read deletion requests" on public.deletion_requests;
create policy "read deletion requests" on public.deletion_requests for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
grant select, insert, update, delete on public.addresses, public.wishlist to authenticated;
grant select, insert on public.deletion_requests to authenticated;
