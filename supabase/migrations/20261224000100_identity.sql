create schema if not exists private;
revoke create on schema private from public;
create type public.account_role as enum ('aluno','professor','atendente','administrador');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null check (char_length(full_name) between 3 and 120 and full_name ~ '[^[:space:]]+[[:space:]]+[^[:space:]]+'),
 role public.account_role not null default 'aluno',
 active boolean not null default true
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select, update(full_name) on public.profiles to authenticated;

create function private.new_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,full_name) values(new.id,btrim(new.raw_user_meta_data->>'full_name'));
 return new;
end $$;
revoke all on function private.new_profile() from public,anon,authenticated;
create trigger create_profile after insert on auth.users for each row execute function private.new_profile();

create function private.active_role() returns public.account_role language sql stable security definer set search_path='' as $$
 select role from public.profiles where id=auth.uid() and active
$$;
grant usage on schema private to authenticated;
revoke all on function private.active_role() from public,anon;
grant execute on function private.active_role() to authenticated;

create policy read_profiles on public.profiles for select to authenticated using (
 (id=(select auth.uid()) and active) or (select private.active_role())='administrador'
);
create policy edit_self on public.profiles for update to authenticated
 using(id=(select auth.uid()) and active) with check(id=(select auth.uid()) and active);

create table private.account_events (
 actor uuid not null, target uuid not null, action text not null, occurred_at timestamptz not null default now()
);
revoke all on private.account_events from public, anon, authenticated;

create function public.manage_account(target uuid, enabled boolean default null, invitation_role public.account_role default null)
returns void language plpgsql security definer set search_path='' as $$
begin
 if private.active_role() is distinct from 'administrador' or target=auth.uid() then
   raise insufficient_privilege;
 end if;
 if enabled is not null and invitation_role is null then
   update public.profiles set active=enabled where id=target;
 elsif enabled is null and invitation_role in ('professor','atendente','administrador') then
   update public.profiles p set role=invitation_role
    where p.id=target and p.role='aluno' and p.active
      and exists(select from auth.users u where u.id=p.id and u.invited_at is not null and u.email_confirmed_at is null);
 else
   raise invalid_parameter_value;
 end if;
 if not found then raise no_data_found; end if;
 insert into private.account_events(actor,target,action) values(auth.uid(),target,
   case when enabled then 'ativar' when not enabled then 'desativar' else 'convite:'||invitation_role::text end);
end $$;
revoke all on function public.manage_account(uuid,boolean,public.account_role) from public,anon;
grant execute on function public.manage_account(uuid,boolean,public.account_role) to authenticated;
