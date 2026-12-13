alter table public.orders add column if not exists tax integer not null default 0,
  add column if not exists request_id uuid;
create unique index if not exists orders_request_id on public.orders(request_id);
