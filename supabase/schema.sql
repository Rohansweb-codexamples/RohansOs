-- Nexora cloud foundation for RohanOS
-- Safe to run repeatedly in the Supabase SQL editor.

create extension if not exists pgcrypto;

-- User profiles and administrator roles.
create table if not exists public.nexora_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.nexora_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.nexora_profiles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.nexora_create_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.nexora_profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists nexora_auth_user_profile on auth.users;
create trigger nexora_auth_user_profile
after insert on auth.users
for each row execute procedure public.nexora_create_profile();

-- Create profiles for accounts that existed before this schema was installed.
insert into public.nexora_profiles (user_id, display_name)
select id, coalesce(raw_user_meta_data ->> 'display_name', split_part(coalesce(email, phone, 'Nexora user'), '@', 1))
from auth.users
on conflict (user_id) do nothing;

alter table public.nexora_profiles enable row level security;
drop policy if exists "Users can read their own Nexora profile" on public.nexora_profiles;
create policy "Users can read their own Nexora profile"
on public.nexora_profiles for select to authenticated
using (user_id = auth.uid() or public.nexora_is_admin());
drop policy if exists "Users can update their own Nexora profile" on public.nexora_profiles;
create policy "Users can update their own Nexora profile"
on public.nexora_profiles for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid() and role = 'user');
drop policy if exists "Admins can manage Nexora profiles" on public.nexora_profiles;
create policy "Admins can manage Nexora profiles"
on public.nexora_profiles for all to authenticated
using (public.nexora_is_admin())
with check (public.nexora_is_admin());
grant select, update on public.nexora_profiles to authenticated;

-- Per-user backup snapshots for settings, files and app state.
create table if not exists public.nexora_backups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  device_name text not null default 'RohanOS device',
  backup_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists nexora_backups_owner_created
on public.nexora_backups (owner_id, created_at desc);
alter table public.nexora_backups enable row level security;
drop policy if exists "Users manage their own Nexora backups" on public.nexora_backups;
create policy "Users manage their own Nexora backups"
on public.nexora_backups for all to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());
grant select, insert, update, delete on public.nexora_backups to authenticated;

-- Developer Studio projects and published app/site catalogue.
create table if not exists public.rohanos_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null,
  kind text not null check (kind in ('app','site')),
  files jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  storage_path text,
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint rohanos_projects_owner_slug_unique unique (owner_id, slug)
);
alter table public.rohanos_projects add column if not exists storage_path text;
alter table public.rohanos_projects add column if not exists metadata jsonb not null default '{}'::jsonb;

create table if not exists public.rohanos_domains (
  domain text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.rohanos_projects(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.rohanos_domains drop constraint if exists rohanos_domains_suffix;
alter table public.rohanos_domains add constraint rohanos_domains_suffix
check (domain ~ '^[a-z0-9][a-z0-9-]*\.rohanos\.nex$');

create index if not exists rohanos_domains_project_id on public.rohanos_domains (project_id);
create index if not exists rohanos_projects_public_store on public.rohanos_projects (kind, published) where published = true;
alter table public.rohanos_projects enable row level security;
alter table public.rohanos_domains enable row level security;

drop policy if exists "Published RohanOS projects are visible" on public.rohanos_projects;
create policy "Published RohanOS projects are visible"
on public.rohanos_projects for select to anon, authenticated using (published = true);
drop policy if exists "Owners can view their RohanOS projects" on public.rohanos_projects;
create policy "Owners can view their RohanOS projects"
on public.rohanos_projects for select to authenticated using (auth.uid() = owner_id or public.nexora_is_admin());
drop policy if exists "Owners can create RohanOS projects" on public.rohanos_projects;
create policy "Owners can create RohanOS projects"
on public.rohanos_projects for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Owners can update RohanOS projects" on public.rohanos_projects;
create policy "Owners can update RohanOS projects"
on public.rohanos_projects for update to authenticated using (auth.uid() = owner_id or public.nexora_is_admin())
with check (auth.uid() = owner_id or public.nexora_is_admin());
drop policy if exists "Owners can delete RohanOS projects" on public.rohanos_projects;
create policy "Owners can delete RohanOS projects"
on public.rohanos_projects for delete to authenticated using (auth.uid() = owner_id or public.nexora_is_admin());
grant select on public.rohanos_projects to anon, authenticated;
grant insert, update, delete on public.rohanos_projects to authenticated;

drop policy if exists "RohanOS domains are publicly resolvable" on public.rohanos_domains;
create policy "RohanOS domains are publicly resolvable"
on public.rohanos_domains for select to anon, authenticated using (true);
drop policy if exists "Owners can register RohanOS domains" on public.rohanos_domains;
create policy "Owners can register RohanOS domains"
on public.rohanos_domains for insert to authenticated
with check (auth.uid() = owner_id and exists (
  select 1 from public.rohanos_projects p
  where p.id = project_id and p.owner_id = auth.uid() and p.published = true
));
drop policy if exists "Owners can update RohanOS domains" on public.rohanos_domains;
create policy "Owners can update RohanOS domains"
on public.rohanos_domains for update to authenticated
using (owner_id = auth.uid() or public.nexora_is_admin())
with check (owner_id = auth.uid() or public.nexora_is_admin());
drop policy if exists "Owners can delete RohanOS domains" on public.rohanos_domains;
create policy "Owners can delete RohanOS domains"
on public.rohanos_domains for delete to authenticated
using (owner_id = auth.uid() or public.nexora_is_admin());
grant select on public.rohanos_domains to anon, authenticated;
grant insert, update, delete on public.rohanos_domains to authenticated;

-- Admin-managed default apps and page customisations.
create table if not exists public.nexora_system_apps (
  id text primary key,
  name text not null,
  description text not null default '',
  icon_url text,
  package jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.nexora_system_apps enable row level security;
drop policy if exists "System apps are visible to signed-in users" on public.nexora_system_apps;
create policy "System apps are visible to signed-in users"
on public.nexora_system_apps for select to authenticated using (enabled or public.nexora_is_admin());
drop policy if exists "Admins manage system apps" on public.nexora_system_apps;
create policy "Admins manage system apps"
on public.nexora_system_apps for all to authenticated
using (public.nexora_is_admin()) with check (public.nexora_is_admin());
grant select on public.nexora_system_apps to authenticated;
grant insert, update, delete on public.nexora_system_apps to authenticated;

create table if not exists public.nexora_pages (
  page_key text primary key,
  title text not null,
  content jsonb not null default '{}'::jsonb,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.nexora_pages enable row level security;
drop policy if exists "Published Nexora pages are visible" on public.nexora_pages;
create policy "Published Nexora pages are visible"
on public.nexora_pages for select to anon, authenticated using (published = true or public.nexora_is_admin());
drop policy if exists "Admins manage Nexora pages" on public.nexora_pages;
create policy "Admins manage Nexora pages"
on public.nexora_pages for all to authenticated
using (public.nexora_is_admin()) with check (public.nexora_is_admin());
grant select on public.nexora_pages to anon, authenticated;
grant insert, update, delete on public.nexora_pages to authenticated;

-- Private project file storage, scoped to the signed-in user's folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rohanos-projects', 'rohanos-projects', false, 52428800, array['application/json'])
on conflict (id) do update
set public = false, file_size_limit = 52428800, allowed_mime_types = array['application/json'];

drop policy if exists "Users can read their RohanOS project files" on storage.objects;
create policy "Users can read their RohanOS project files"
on storage.objects for select to authenticated
using (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can upload their RohanOS project files" on storage.objects;
create policy "Users can upload their RohanOS project files"
on storage.objects for insert to authenticated
with check (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can update their RohanOS project files" on storage.objects;
create policy "Users can update their RohanOS project files"
on storage.objects for update to authenticated
using (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can delete their RohanOS project files" on storage.objects;
create policy "Users can delete their RohanOS project files"
on storage.objects for delete to authenticated
using (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
