create table if not exists public.content_drafts (section text primary key, content jsonb not null default '{}'::jsonb);
alter table public.content_drafts enable row level security;
create policy "admins manage drafts" on public.content_drafts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.content_drafts to authenticated;
