create table public.support_agents(
 id uuid primary key references public.profiles on delete cascade,
 available boolean not null,
 categories text[] not null check(cardinality(categories) between 1 and 5 and categories <@ array['pagamentos','acesso','tecnico','conteudo','outros'])
);
create table public.tickets(
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references public.profiles,
 agent_id uuid references public.profiles,
 subject text not null check(length(subject) between 3 and 140),
 category text not null check(category in ('pagamentos','acesso','tecnico','conteudo','outros')),
 priority text not null check(priority in ('alta','media','baixa')),
 status text not null default 'aberto' check(status in ('aberto','andamento','aguardando','resolvido')),
 opened_at timestamptz not null default now(),
 due_at timestamptz not null,
 resolved_at timestamptz,
 rating integer check(rating between 1 and 5),
 feedback text check(length(feedback)<=1000),
 check((status='resolvido')=(resolved_at is not null)),
 check(rating is null or status='resolvido'),
 check(agent_id is not null or status='aberto')
);
create index tickets_owner on public.tickets(student_id,due_at);
create index tickets_load on public.tickets(agent_id,due_at) where resolved_at is null;
create table public.ticket_events(
 seq bigint generated always as identity primary key,
 ticket_id uuid not null references public.tickets on delete cascade,
 occurred_at timestamptz not null default clock_timestamp(),
 actor uuid not null,
 actor_role public.account_role not null,
 kind text not null check(kind in ('abertura','mensagem','atribuicao','status','resolucao','avaliacao')),
 body text not null check(length(body) between 1 and 4000),
 responsible uuid,
 state text not null
);
create index ticket_history on public.ticket_events(ticket_id,seq);
alter table public.support_agents enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_events enable row level security;
revoke all on public.support_agents,public.tickets,public.ticket_events from public,anon,authenticated;
grant select on public.support_agents,public.tickets,public.ticket_events to authenticated;
create policy support_team on public.support_agents for select to authenticated using ((select private.active_role())='administrador');
create policy support_access on public.tickets for select to authenticated using (
 case (select private.active_role())
 when 'administrador' then true
 when 'atendente' then agent_id=(select auth.uid())
 when 'aluno' then student_id=(select auth.uid())
 else false end
);
create policy support_history on public.ticket_events for select to authenticated using(exists(select from public.tickets t where t.id=ticket_id));

create function private.support_log(t public.tickets,k text,msg text)
returns void language sql security definer set search_path='' as $$
 insert into public.ticket_events(ticket_id,actor,actor_role,kind,body,responsible,state)
 values(t.id,auth.uid(),private.active_role(),k,msg,t.agent_id,t.status)
$$;
revoke all on function private.support_log(public.tickets,text,text) from public,anon,authenticated;

-- Caller holds the routing lock. Recompute the active load after each assignment.
create function private.route_queue()
returns void language plpgsql security definer set search_path='' as $$
declare t public.tickets; chosen uuid; person text;
begin
 for t in select * from public.tickets where agent_id is null order by due_at,id for update loop
  select a.id,p.full_name into chosen,person from public.support_agents a
  join public.profiles p on p.id=a.id
  where a.available and p.active and p.role='atendente' and t.category=any(a.categories)
  order by (select count(*) from public.tickets x where x.agent_id=a.id and x.resolved_at is null),a.id
  limit 1 for share of p;
  if found then
   update public.tickets set agent_id=chosen where id=t.id returning * into t;
   perform private.support_log(t,'atribuicao','Distribuição automática para '||person);
  end if;
 end loop;
end $$;
revoke all on function private.route_queue() from public,anon,authenticated;

create function public.support_configure(agent uuid, enabled boolean, skills text[])
returns void language plpgsql security definer set search_path='' as $$
begin
 if private.active_role() is distinct from 'administrador' then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(270008);
 perform 1 from public.profiles where id=agent and active and role='atendente' for share;
 if not found then raise insufficient_privilege; end if;
 insert into public.support_agents values(agent,enabled,skills)
 on conflict(id) do update set available=excluded.available,categories=excluded.categories;
 if enabled then perform private.route_queue(); end if;
end $$;

create function public.open_ticket(topic text,category_key text,description text)
returns uuid language plpgsql security definer set search_path='' as $$
declare t public.tickets; hours integer;
begin
 if private.active_role() is distinct from 'aluno' then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(270008);
 hours:=case when category_key in ('pagamentos','acesso') then 4 when category_key='outros' then 48 else 24 end;
 insert into public.tickets(student_id,subject,category,priority,due_at)
 values(auth.uid(),btrim(topic,E' \t\n\r'),category_key,case hours when 4 then 'alta' when 24 then 'media' else 'baixa' end,now()+make_interval(hours=>hours))
 returning * into t;
 perform private.support_log(t,'abertura',btrim(description,E' \t\n\r'));
 perform private.route_queue();
 return t.id;
end $$;

create function public.update_ticket(target uuid,operation text, message text default '', destination uuid default null, score integer default null)
returns void language plpgsql security definer set search_path='' as $$
declare t public.tickets; r public.account_role:=private.active_role(); person text; k text; note text:=btrim(message,E' \t\n\r');
begin
 if r is null then raise insufficient_privilege; end if;
 if operation='atribuir' then perform pg_advisory_xact_lock(270008); end if;
 select * into t from public.tickets where id=target for update;
 if not found then raise insufficient_privilege; end if;
 if t.status='resolvido' then
  if r<>'aluno' or auth.uid()<>t.student_id or operation is distinct from 'avaliar' or t.rating is not null or score is null then raise insufficient_privilege; end if;
  update public.tickets set rating=score,feedback=nullif(note,'') where id=target;
  perform private.support_log(t,'avaliacao','Avaliação registrada');
  return;
 elsif r='administrador' and operation='atribuir' and destination is distinct from t.agent_id then
  if destination is not null then
   select p.full_name into person from public.profiles p join public.support_agents a on p.id=a.id
   where p.id=destination and p.active and p.role='atendente' and a.available and t.category=any(a.categories) for share of p;
   if not found then raise insufficient_privilege; end if;
  end if;
  t.agent_id:=destination;
  t.status:='aberto';
  k:='atribuicao';
  note:=coalesce('Atribuído a '||person,'Devolvido à fila');
 elsif r='aluno' and t.student_id=auth.uid() and operation='responder' then
  k:='mensagem';
  if t.status='aguardando' then t.status:='andamento';end if;
 elsif r='atendente' and t.agent_id=auth.uid() then
  if operation='responder' then
   k:='mensagem';
   if t.status='aberto' then t.status:='andamento'; end if;
  elsif operation='andamento' and t.status in ('aberto','aguardando') then
   t.status:='andamento'; k:='status';note:='Atendimento em andamento';
  elsif operation='aguardando' and t.status='andamento' then
   t.status:='aguardando'; k:='status';note:='Aguardando resposta do aluno';
  elsif operation='resolver' and t.status in ('andamento','aguardando') then
   t.status:='resolvido';t.resolved_at:=clock_timestamp();k:='resolucao';
  else raise insufficient_privilege;end if;
 else raise insufficient_privilege;end if;
 update public.tickets set status=t.status,agent_id=t.agent_id,resolved_at=t.resolved_at where id=target;
 perform private.support_log(t,k,note);
end $$;
revoke all on function public.open_ticket(text,text,text), public.support_configure(uuid,boolean,text[]),public.update_ticket(uuid,text,text,uuid,integer) from public,anon;
grant execute on function public.open_ticket(text,text,text), public.support_configure(uuid,boolean,text[]),public.update_ticket(uuid,text,text,uuid,integer) to authenticated;
