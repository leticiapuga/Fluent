-- Execute apenas no editor SQL administrativo. Substitua NULL pelo UUID entre aspas.
do $$
declare first_admin uuid := NULL;
begin
 lock table public.profiles in share row exclusive mode;
 if exists(select from public.profiles where role='administrador') then
   raise exception 'Já existe administrador';
 end if;
 update public.profiles p set role='administrador'
 where p.id=first_admin and p.active and p.role='aluno'
 and exists(select from auth.users u where u.id=p.id and u.email_confirmed_at is not null);
 if not found then raise exception 'Selecione uma conta confirmada e ativa'; end if;
 insert into private.account_events(actor,target,action) values(first_admin,first_admin,'administrador inicial');
end $$;
