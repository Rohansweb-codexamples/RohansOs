-- Nexora account PIN: server-side bcrypt verifier and failed-attempt throttling.
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.nexora_account_pins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pin_hash text not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.nexora_account_pins enable row level security;
revoke all on public.nexora_account_pins from anon, authenticated;
drop policy if exists "No direct access to account PIN verifiers" on public.nexora_account_pins;
create policy "No direct access to account PIN verifiers" on public.nexora_account_pins for all using (false) with check (false);

create or replace function public.nexora_set_account_pin(p_pin text)
returns boolean language plpgsql security definer set search_path=public,auth,extensions as $$
begin
  if auth.uid() is null then raise exception 'Sign in to Nexora first'; end if;
  if p_pin !~ '^[0-9]{4,8}$' then raise exception 'PIN must contain 4 to 8 digits'; end if;
  insert into public.nexora_account_pins(user_id,pin_hash,failed_attempts,locked_until,updated_at)
  values(auth.uid(), extensions.crypt(p_pin, extensions.gen_salt('bf',12)),0,null,now())
  on conflict(user_id) do update set pin_hash=excluded.pin_hash,failed_attempts=0,locked_until=null,updated_at=now();
  return true;
end; $$;

create or replace function public.nexora_verify_account_pin(p_pin text)
returns boolean language plpgsql security definer set search_path=public,auth,extensions as $$
declare v public.nexora_account_pins;
begin
  if auth.uid() is null then raise exception 'Sign in to Nexora first'; end if;
  select * into v from public.nexora_account_pins where user_id=auth.uid() for update;
  if not found then return false; end if;
  if v.locked_until is not null and v.locked_until > now() then return false; end if;
  if p_pin ~ '^[0-9]{4,8}$' and extensions.crypt(p_pin,v.pin_hash)=v.pin_hash then
    update public.nexora_account_pins set failed_attempts=0,locked_until=null where user_id=auth.uid();
    return true;
  end if;
  update public.nexora_account_pins
  set failed_attempts=failed_attempts+1,
      locked_until=case when failed_attempts+1 >= 5 then now()+interval '5 minutes' else null end
  where user_id=auth.uid();
  return false;
end; $$;

create or replace function public.nexora_remove_account_pin()
returns boolean language plpgsql security definer set search_path=public,auth as $$
begin
  if auth.uid() is null then raise exception 'Sign in to Nexora first'; end if;
  delete from public.nexora_account_pins where user_id=auth.uid();
  return true;
end; $$;
revoke all on function public.nexora_set_account_pin(text) from public,anon;
revoke all on function public.nexora_verify_account_pin(text) from public,anon;
revoke all on function public.nexora_remove_account_pin() from public,anon;
grant execute on function public.nexora_set_account_pin(text) to authenticated;
grant execute on function public.nexora_verify_account_pin(text) to authenticated;
grant execute on function public.nexora_remove_account_pin() to authenticated;

create or replace function public.nexora_has_account_pin()
returns boolean language sql security definer set search_path=public,auth as $$
  select exists(select 1 from public.nexora_account_pins where user_id=auth.uid());
$$;
revoke all on function public.nexora_has_account_pin() from public,anon;
grant execute on function public.nexora_has_account_pin() to authenticated;
