-- Nexora Business Hub, browser workspace and private user storage.
-- Run once in Supabase SQL Editor for project bcrmovglhiliskpxhdmc.

create table if not exists public.nexora_work_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid references public.nexora_businesses(id) on delete cascade,
  kind text not null check (kind in ('document','presentation','app')),
  title text not null default 'Untitled',
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists nexora_work_items_owner_updated on public.nexora_work_items(owner_id, updated_at desc);
create index if not exists nexora_work_items_business_updated on public.nexora_work_items(business_id, updated_at desc);
alter table public.nexora_work_items enable row level security;
grant select, insert, update, delete on public.nexora_work_items to authenticated;

drop policy if exists "Nexora work items read own or business" on public.nexora_work_items;
create policy "Nexora work items read own or business" on public.nexora_work_items
for select to authenticated using (
  owner_id = auth.uid() or exists (
    select 1 from public.nexora_business_members m
    where m.business_id = nexora_work_items.business_id and m.user_id = auth.uid()
  )
);
drop policy if exists "Nexora work items create own or business" on public.nexora_work_items;
create policy "Nexora work items create own or business" on public.nexora_work_items
for insert to authenticated with check (
  owner_id = auth.uid() and (
    business_id is null or exists (
      select 1 from public.nexora_business_members m
      where m.business_id = nexora_work_items.business_id and m.user_id = auth.uid()
    )
  )
);
drop policy if exists "Nexora work items update own or business" on public.nexora_work_items;
create policy "Nexora work items update own or business" on public.nexora_work_items
for update to authenticated using (
  owner_id = auth.uid() or exists (
    select 1 from public.nexora_business_members m
    where m.business_id = nexora_work_items.business_id and m.user_id = auth.uid()
  )
) with check (
  owner_id = auth.uid() or exists (
    select 1 from public.nexora_business_members m
    where m.business_id = nexora_work_items.business_id and m.user_id = auth.uid()
  )
);
drop policy if exists "Nexora work items delete own or business" on public.nexora_work_items;
create policy "Nexora work items delete own or business" on public.nexora_work_items
for delete to authenticated using (
  owner_id = auth.uid() or exists (
    select 1 from public.nexora_business_members m
    where m.business_id = nexora_work_items.business_id and m.user_id = auth.uid()
  )
);

insert into storage.buckets (id, name, public, file_size_limit)
values ('nexora-workspace-files', 'nexora-workspace-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "Nexora workspace files read" on storage.objects;
create policy "Nexora workspace files read" on storage.objects
for select to authenticated using (
  bucket_id = 'nexora-workspace-files' and (
    split_part(name, '/', 1) = auth.uid()::text or exists (
      select 1 from public.nexora_business_members m
      where m.business_id::text = split_part(name, '/', 1) and m.user_id = auth.uid()
    )
  )
);
drop policy if exists "Nexora workspace files upload" on storage.objects;
create policy "Nexora workspace files upload" on storage.objects
for insert to authenticated with check (
  bucket_id = 'nexora-workspace-files' and (
    split_part(name, '/', 1) = auth.uid()::text or exists (
      select 1 from public.nexora_business_members m
      where m.business_id::text = split_part(name, '/', 1) and m.user_id = auth.uid()
    )
  )
);
drop policy if exists "Nexora workspace files update" on storage.objects;
create policy "Nexora workspace files update" on storage.objects
for update to authenticated using (
  bucket_id = 'nexora-workspace-files' and (
    split_part(name, '/', 1) = auth.uid()::text or exists (
      select 1 from public.nexora_business_members m
      where m.business_id::text = split_part(name, '/', 1) and m.user_id = auth.uid()
    )
  )
) with check (
  bucket_id = 'nexora-workspace-files' and (
    split_part(name, '/', 1) = auth.uid()::text or exists (
      select 1 from public.nexora_business_members m
      where m.business_id::text = split_part(name, '/', 1) and m.user_id = auth.uid()
    )
  )
);
drop policy if exists "Nexora workspace files delete" on storage.objects;
create policy "Nexora workspace files delete" on storage.objects
for delete to authenticated using (
  bucket_id = 'nexora-workspace-files' and (
    split_part(name, '/', 1) = auth.uid()::text or exists (
      select 1 from public.nexora_business_members m
      where m.business_id::text = split_part(name, '/', 1) and m.user_id = auth.uid()
    )
  )
);

create or replace function public.nexora_admin_create_business(
  p_name text, p_slug text, p_manager_user_id uuid
) returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare v_business public.nexora_businesses;
begin
  if not exists (select 1 from public.nexora_profiles p where p.user_id = auth.uid() and p.role = 'admin') then
    raise exception 'Nexora administrator access required';
  end if;
  insert into public.nexora_businesses(name, slug, created_by)
  values (left(trim(p_name),100), lower(regexp_replace(trim(p_slug),'[^a-z0-9-]','','g')), auth.uid())
  returning * into v_business;
  if p_manager_user_id is not null then
    insert into public.nexora_business_members(business_id,user_id,role,added_by)
    values (v_business.id,p_manager_user_id,'manager',auth.uid())
    on conflict (business_id,user_id) do update set role='manager', added_by=auth.uid();
  end if;
  return to_jsonb(v_business);
end; $$;

create or replace function public.nexora_admin_add_business_member(
  p_business_id uuid, p_user_id uuid, p_role text default 'member'
) returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare v_member public.nexora_business_members;
begin
  if not exists (select 1 from public.nexora_profiles p where p.user_id = auth.uid() and p.role = 'admin') then
    raise exception 'Nexora administrator access required';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'Nexora account not found';
  end if;
  insert into public.nexora_business_members(business_id,user_id,role,added_by)
  values (p_business_id,p_user_id,case when p_role='manager' then 'manager' else 'member' end,auth.uid())
  on conflict (business_id,user_id) do update set role=excluded.role, added_by=auth.uid()
  returning * into v_member;
  return to_jsonb(v_member);
end; $$;

revoke all on function public.nexora_admin_create_business(text,text,uuid) from public, anon;
revoke all on function public.nexora_admin_add_business_member(uuid,uuid,text) from public, anon;
grant execute on function public.nexora_admin_create_business(text,text,uuid) to authenticated;
grant execute on function public.nexora_admin_add_business_member(uuid,uuid,text) to authenticated;


-- Business managers can only read and update devices attached to their own businesses.
alter table public.nexora_devices enable row level security;
drop policy if exists "Nexora devices self admin or business manager read" on public.nexora_devices;
create policy "Nexora devices self admin or business manager read" on public.nexora_devices
for select to authenticated using (
  user_id = auth.uid()
  or exists (select 1 from public.nexora_profiles p where p.user_id=auth.uid() and p.role='admin')
  or exists (select 1 from public.nexora_business_members m where m.business_id=nexora_devices.business_id and m.user_id=auth.uid() and m.role='manager')
);
drop policy if exists "Nexora devices admin or business manager update" on public.nexora_devices;
create policy "Nexora devices admin or business manager update" on public.nexora_devices
for update to authenticated using (
  exists (select 1 from public.nexora_profiles p where p.user_id=auth.uid() and p.role='admin')
  or exists (select 1 from public.nexora_business_members m where m.business_id=nexora_devices.business_id and m.user_id=auth.uid() and m.role='manager')
) with check (
  exists (select 1 from public.nexora_profiles p where p.user_id=auth.uid() and p.role='admin')
  or exists (select 1 from public.nexora_business_members m where m.business_id=nexora_devices.business_id and m.user_id=auth.uid() and m.role='manager')
);

create or replace function public.nexora_manager_update_device(
  p_device_id uuid, p_device_name text, p_status text
) returns void language plpgsql security definer set search_path=public,auth as $$
begin
  if not exists (
    select 1 from public.nexora_devices d
    where d.id=p_device_id and (
      exists(select 1 from public.nexora_profiles p where p.user_id=auth.uid() and p.role='admin')
      or exists(select 1 from public.nexora_business_members m where m.business_id=d.business_id and m.user_id=auth.uid() and m.role='manager')
    )
  ) then raise exception 'You do not manage this device'; end if;
  update public.nexora_devices
  set device_name=left(coalesce(nullif(trim(p_device_name),''),device_name),100),
      status=case when p_status in ('active','retired') then p_status else status end
  where id=p_device_id;
end; $$;

create or replace function public.nexora_manager_enroll_device(
  p_device_id uuid, p_enrolled boolean
) returns void language plpgsql security definer set search_path=public,auth as $$
begin
  if not exists (
    select 1 from public.nexora_devices d
    where d.id=p_device_id and (
      exists(select 1 from public.nexora_profiles p where p.user_id=auth.uid() and p.role='admin')
      or exists(select 1 from public.nexora_business_members m where m.business_id=d.business_id and m.user_id=auth.uid() and m.role='manager')
    )
  ) then raise exception 'You do not manage this device'; end if;
  update public.nexora_devices set enrolled=coalesce(p_enrolled,false) where id=p_device_id;
end; $$;
revoke all on function public.nexora_manager_update_device(uuid,text,text) from public,anon;
revoke all on function public.nexora_manager_enroll_device(uuid,boolean) from public,anon;
grant execute on function public.nexora_manager_update_device(uuid,text,text) to authenticated;
grant execute on function public.nexora_manager_enroll_device(uuid,boolean) to authenticated;


-- Consistent visibility for company, membership and organisation settings records.
alter table public.nexora_businesses enable row level security;
alter table public.nexora_business_members enable row level security;
alter table public.nexora_business_settings enable row level security;

drop policy if exists "Nexora business members self or admin read" on public.nexora_business_members;
create policy "Nexora business members self or admin read" on public.nexora_business_members
for select to authenticated using (
  user_id=auth.uid()
  or exists(select 1 from public.nexora_profiles p where p.user_id=auth.uid() and p.role='admin')
);
drop policy if exists "Nexora businesses member or admin read" on public.nexora_businesses;
create policy "Nexora businesses member or admin read" on public.nexora_businesses
for select to authenticated using (
  exists(select 1 from public.nexora_business_members m where m.business_id=nexora_businesses.id and m.user_id=auth.uid())
  or exists(select 1 from public.nexora_profiles p where p.user_id=auth.uid() and p.role='admin')
);
drop policy if exists "Nexora business settings member read" on public.nexora_business_settings;
create policy "Nexora business settings member read" on public.nexora_business_settings
for select to authenticated using (
  exists(select 1 from public.nexora_business_members m where m.business_id=nexora_business_settings.business_id and m.user_id=auth.uid())
  or exists(select 1 from public.nexora_profiles p where p.user_id=auth.uid() and p.role='admin')
);
drop policy if exists "Nexora business settings manager update" on public.nexora_business_settings;
create policy "Nexora business settings manager update" on public.nexora_business_settings
for all to authenticated using (
  exists(select 1 from public.nexora_business_members m where m.business_id=nexora_business_settings.business_id and m.user_id=auth.uid() and m.role='manager')
  or exists(select 1 from public.nexora_profiles p where p.user_id=auth.uid() and p.role='admin')
) with check (
  exists(select 1 from public.nexora_business_members m where m.business_id=nexora_business_settings.business_id and m.user_id=auth.uid() and m.role='manager')
  or exists(select 1 from public.nexora_profiles p where p.user_id=auth.uid() and p.role='admin')
);
