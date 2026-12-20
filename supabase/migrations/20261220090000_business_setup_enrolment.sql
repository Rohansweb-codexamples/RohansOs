-- Nexora Business: secure first-run device enrolment.
-- Run this migration in the Supabase SQL Editor for project bcrmovglhiliskpxhdmc.

create or replace function public.nexora_manager_enrol_setup_device(
  p_business_id uuid,
  p_employee_user_id uuid,
  p_device_key text,
  p_device_name text,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $nexora$
declare
  v_device_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in as the company administrator';
  end if;

  if not exists (
    select 1
    from public.nexora_business_members
    where business_id = p_business_id
      and user_id = auth.uid()
      and role = 'manager'
  ) then
    raise exception 'This Nexora account is not a manager of that company';
  end if;

  if p_employee_user_id is null or not exists (
    select 1 from auth.users where id = p_employee_user_id
  ) then
    raise exception 'The employee Nexora account could not be verified';
  end if;

  if coalesce(length(trim(p_device_key)), 0) < 20 then
    raise exception 'Invalid device identifier';
  end if;

  insert into public.nexora_devices (
    user_id, business_id, device_key, device_name, last_seen,
    status, metadata, enrolled
  )
  values (
    p_employee_user_id, p_business_id, p_device_key,
    left(coalesce(nullif(trim(p_device_name), ''), 'RohanOS device'), 100),
    now(), 'active', coalesce(p_metadata, '{}'::jsonb), true
  )
  on conflict (user_id, device_key) do update set
    business_id = excluded.business_id,
    device_name = excluded.device_name,
    last_seen = now(),
    status = 'active',
    metadata = excluded.metadata,
    enrolled = true
  returning id into v_device_id;

  return v_device_id;
end;
$nexora$;

revoke all on function public.nexora_manager_enrol_setup_device(uuid,uuid,text,text,jsonb) from public, anon;
grant execute on function public.nexora_manager_enrol_setup_device(uuid,uuid,text,text,jsonb) to authenticated;
