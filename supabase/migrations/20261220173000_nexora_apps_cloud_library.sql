-- Nexora Apps cloud library
-- Run this entire script once in Supabase Dashboard -> SQL Editor.
-- This creates cloud storage for user-created Nexora apps. It does not
-- delete or overwrite existing Nexora tables or user data.

create table if not exists public.nexora_apps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  category text not null default 'Custom',
  package_version integer not null default 1,
  app_files jsonb not null default '{}'::jsonb,
  visibility text not null default 'private'
    check (visibility in ('private', 'public')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint nexora_apps_files_object check (jsonb_typeof(app_files) = 'object')
);

create index if not exists nexora_apps_owner_updated_idx
  on public.nexora_apps (owner_id, updated_at desc);

create index if not exists nexora_apps_public_updated_idx
  on public.nexora_apps (updated_at desc)
  where visibility = 'public';

create or replace function public.nexora_apps_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists nexora_apps_updated_at on public.nexora_apps;
create trigger nexora_apps_updated_at
before update on public.nexora_apps
for each row execute function public.nexora_apps_set_updated_at();

alter table public.nexora_apps enable row level security;

drop policy if exists "Users can view their own Nexora apps" on public.nexora_apps;
create policy "Users can view their own Nexora apps"
on public.nexora_apps for select
to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists "Anyone can view published Nexora apps" on public.nexora_apps;
create policy "Anyone can view published Nexora apps"
on public.nexora_apps for select
to anon, authenticated
using (visibility = 'public');

drop policy if exists "Users can create their own Nexora apps" on public.nexora_apps;
create policy "Users can create their own Nexora apps"
on public.nexora_apps for insert
to authenticated
with check (owner_id = (select auth.uid()));

drop policy if exists "Users can update their own Nexora apps" on public.nexora_apps;
create policy "Users can update their own Nexora apps"
on public.nexora_apps for update
to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists "Users can delete their own Nexora apps" on public.nexora_apps;
create policy "Users can delete their own Nexora apps"
on public.nexora_apps for delete
to authenticated
using (owner_id = (select auth.uid()));

grant select, insert, update, delete on public.nexora_apps to authenticated;
grant select on public.nexora_apps to anon;

-- Verify that the table exists:
select
  table_schema,
  table_name
from information_schema.tables
where table_schema = 'public'
  and table_name = 'nexora_apps';
