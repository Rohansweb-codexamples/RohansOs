-- Nexora / RohanOS projects, metadata, private project storage and .rohanos.nex addresses
create extension if not exists pgcrypto;
create table if not exists public.rohanos_projects (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null, slug text not null,
 kind text not null check (kind in ('app','site')),
 files jsonb not null default '{}'::jsonb,
 metadata jsonb not null default '{}'::jsonb,
 storage_path text, published boolean not null default false,
 updated_at timestamptz not null default now(),
 constraint rohanos_projects_owner_slug_unique unique (owner_id, slug)
);
alter table public.rohanos_projects add column if not exists storage_path text;
alter table public.rohanos_projects add column if not exists metadata jsonb not null default '{}'::jsonb;
create table if not exists public.rohanos_domains (
 domain text primary key,
 owner_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid not null references public.rohanos_projects(id) on delete cascade,
 created_at timestamptz not null default now(),
 constraint rohanos_domains_suffix check (domain ~ '^[a-z0-9][a-z0-9-]*\.rohanos\.nex$')
);
alter table public.rohanos_domains drop constraint if exists rohanos_domains_suffix;
alter table public.rohanos_domains add constraint rohanos_domains_suffix check (domain ~ '^[a-z0-9][a-z0-9-]*\\.rohanos\\.nex on public.rohanos_projects (kind, published) where published = true;
create index if not exists rohanos_domains_project_id on public.rohanos_domains (project_id);
alter table public.rohanos_projects enable row level security;
alter table public.rohanos_domains enable row level security;
drop policy if exists "Published RohanOS projects are visible" on public.rohanos_projects;
create policy "Published RohanOS projects are visible" on public.rohanos_projects for select to anon, authenticated using (published = true);
drop policy if exists "Owners can view their RohanOS projects" on public.rohanos_projects;
create policy "Owners can view their RohanOS projects" on public.rohanos_projects for select to authenticated using (auth.uid() = owner_id);
drop policy if exists "Owners can create RohanOS projects" on public.rohanos_projects;
create policy "Owners can create RohanOS projects" on public.rohanos_projects for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Owners can update RohanOS projects" on public.rohanos_projects;
create policy "Owners can update RohanOS projects" on public.rohanos_projects for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Owners can delete RohanOS projects" on public.rohanos_projects;
create policy "Owners can delete RohanOS projects" on public.rohanos_projects for delete to authenticated using (auth.uid() = owner_id);
drop policy if exists "RohanOS domains are publicly resolvable" on public.rohanos_domains;
create policy "RohanOS domains are publicly resolvable" on public.rohanos_domains for select to anon, authenticated using (true);
drop policy if exists "Owners can register RohanOS domains" on public.rohanos_domains;
create policy "Owners can register RohanOS domains" on public.rohanos_domains for insert to authenticated with check (
 auth.uid() = owner_id and exists (select 1 from public.rohanos_projects p where p.id = project_id and p.owner_id = auth.uid() and p.published = true)
);
drop policy if exists "Owners can update RohanOS domains" on public.rohanos_domains;
create policy "Owners can update RohanOS domains" on public.rohanos_domains for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Owners can delete RohanOS domains" on public.rohanos_domains;
create policy "Owners can delete RohanOS domains" on public.rohanos_domains for delete to authenticated using (auth.uid() = owner_id);
grant select on public.rohanos_projects to anon, authenticated;
grant insert, update, delete on public.rohanos_projects to authenticated;
grant select on public.rohanos_domains to anon, authenticated;
grant insert, update, delete on public.rohanos_domains to authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rohanos-projects', 'rohanos-projects', false, 52428800, array['application/json'])
on conflict (id) do update set public = false, file_size_limit = 52428800, allowed_mime_types = array['application/json'];
drop policy if exists "Users can read their RohanOS project files" on storage.objects;
create policy "Users can read their RohanOS project files" on storage.objects for select to authenticated
using (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can upload their RohanOS project files" on storage.objects;
create policy "Users can upload their RohanOS project files" on storage.objects for insert to authenticated
with check (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can update their RohanOS project files" on storage.objects;
create policy "Users can update their RohanOS project files" on storage.objects for update to authenticated
using (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can delete their RohanOS project files" on storage.objects;
create policy "Users can delete their RohanOS project files" on storage.objects for delete to authenticated
using (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
);
create index if not exists rohanos_projects_public_store on public.rohanos_projects (kind, published) where published = true;
create index if not exists rohanos_domains_project_id on public.rohanos_domains (project_id);
alter table public.rohanos_projects enable row level security;
alter table public.rohanos_domains enable row level security;
drop policy if exists "Published RohanOS projects are visible" on public.rohanos_projects;
create policy "Published RohanOS projects are visible" on public.rohanos_projects for select to anon, authenticated using (published = true);
drop policy if exists "Owners can view their RohanOS projects" on public.rohanos_projects;
create policy "Owners can view their RohanOS projects" on public.rohanos_projects for select to authenticated using (auth.uid() = owner_id);
drop policy if exists "Owners can create RohanOS projects" on public.rohanos_projects;
create policy "Owners can create RohanOS projects" on public.rohanos_projects for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Owners can update RohanOS projects" on public.rohanos_projects;
create policy "Owners can update RohanOS projects" on public.rohanos_projects for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Owners can delete RohanOS projects" on public.rohanos_projects;
create policy "Owners can delete RohanOS projects" on public.rohanos_projects for delete to authenticated using (auth.uid() = owner_id);
drop policy if exists "RohanOS domains are publicly resolvable" on public.rohanos_domains;
create policy "RohanOS domains are publicly resolvable" on public.rohanos_domains for select to anon, authenticated using (true);
drop policy if exists "Owners can register RohanOS domains" on public.rohanos_domains;
create policy "Owners can register RohanOS domains" on public.rohanos_domains for insert to authenticated with check (
 auth.uid() = owner_id and exists (select 1 from public.rohanos_projects p where p.id = project_id and p.owner_id = auth.uid() and p.published = true)
);
drop policy if exists "Owners can update RohanOS domains" on public.rohanos_domains;
create policy "Owners can update RohanOS domains" on public.rohanos_domains for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Owners can delete RohanOS domains" on public.rohanos_domains;
create policy "Owners can delete RohanOS domains" on public.rohanos_domains for delete to authenticated using (auth.uid() = owner_id);
grant select on public.rohanos_projects to anon, authenticated;
grant insert, update, delete on public.rohanos_projects to authenticated;
grant select on public.rohanos_domains to anon, authenticated;
grant insert, update, delete on public.rohanos_domains to authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rohanos-projects', 'rohanos-projects', false, 52428800, array['application/json'])
on conflict (id) do update set public = false, file_size_limit = 52428800, allowed_mime_types = array['application/json'];
drop policy if exists "Users can read their RohanOS project files" on storage.objects;
create policy "Users can read their RohanOS project files" on storage.objects for select to authenticated
using (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can upload their RohanOS project files" on storage.objects;
create policy "Users can upload their RohanOS project files" on storage.objects for insert to authenticated
with check (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can update their RohanOS project files" on storage.objects;
create policy "Users can update their RohanOS project files" on storage.objects for update to authenticated
using (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Users can delete their RohanOS project files" on storage.objects;
create policy "Users can delete their RohanOS project files" on storage.objects for delete to authenticated
using (bucket_id = 'rohanos-projects' and (storage.foldername(name))[1] = auth.uid()::text);
