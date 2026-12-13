create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '', phone text not null default '',
  designation text not null default '', business_name text not null default '', avatar_url text not null default ''
);
alter table public.profiles enable row level security;
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
grant select, insert, update on public.profiles to authenticated;

create or replace function public.handle_new_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, full_name, phone, designation, business_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.raw_user_meta_data->>'phone',''),
    coalesce(new.raw_user_meta_data->>'designation',''), coalesce(new.raw_user_meta_data->>'business_name',''))
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_profile on auth.users;
create trigger on_auth_user_profile after insert on auth.users for each row execute function public.handle_new_profile();
insert into public.profiles(id) select id from auth.users on conflict do nothing;

-- Invitations: only owners can add them
create table if not exists public.admin_invites (email text primary key check (email = lower(email)));
alter table public.admin_invites enable row level security;
drop policy if exists "owners invite" on public.admin_invites;
create policy "owners invite" on public.admin_invites for all to authenticated
  using (exists (select 1 from public.admin_users where id = auth.uid() and role = 'owner'))
  with check (exists (select 1 from public.admin_users where id = auth.uid() and role = 'owner'));
grant select, insert, delete on public.admin_invites to authenticated;

-- An invited person becomes staff once their email is confirmed; the invite is used up
create or replace function public.claim_invite() returns void language plpgsql security definer set search_path = public as $$
declare mail text;
begin
  select lower(email) into mail from auth.users where id = auth.uid() and email_confirmed_at is not null;
  delete from admin_invites where email = mail;
  if found then insert into admin_users(id, email, role) values (auth.uid(), mail, 'staff') on conflict (id) do nothing; end if;
end $$;
revoke execute on function public.claim_invite() from public, anon;
grant execute on function public.claim_invite() to authenticated;

insert into storage.buckets(id, name, public) values ('avatars','avatars',true) on conflict do nothing;
drop policy if exists "own avatar upload" on storage.objects;
create policy "own avatar upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and name like auth.uid()::text || '/%');
