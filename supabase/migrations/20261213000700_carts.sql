create table if not exists public.carts (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  items jsonb not null default '[]'::jsonb, updated_at timestamptz not null default now()
);
alter table public.carts enable row level security;
drop policy if exists "own cart" on public.carts;
create policy "own cart" on public.carts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.carts to authenticated;
