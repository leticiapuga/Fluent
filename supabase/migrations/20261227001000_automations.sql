-- Transactional outbox. Source references are the payload, never credentials or card data.
create type public.automation_kind as enum ('compra','distribuir','atribuido','atraso','avaliar','email');
create type public.automation_state as enum ('pendente','aguardando','repetir','concluido','ignorado','falhou');
create table public.automation_events(
 id uuid primary key default gen_random_uuid(),
 kind public.automation_kind not null,
 dedup text unique not null,
 order_id uuid references public.orders on delete cascade,
 ticket_id uuid references public.tickets on delete cascade,
 recipient uuid,
 state public.automation_state not null default 'pendente',
 created_at timestamptz not null default clock_timestamp(),
 due_at timestamptz not null default now(),
 attempts integer not null default 0,
 cycle integer not null default 0,
 error_code text,
 check(num_nonnulls(order_id,ticket_id)=1),
 check((kind='compra' and order_id is not null) or (kind='email') or (kind not in ('compra','email') and ticket_id is not null))
);
create index automation_due on public.automation_events(due_at,id) where state in ('pendente','repetir');
create index automation_orders on public.automation_events(order_id);
create index automation_tickets on public.automation_events(ticket_id);
create table public.automation_runs(
 id bigint generated always as identity primary key,
 event_id uuid not null references public.automation_events on delete cascade,
 provider text not null,
 cycle integer not null,
 attempt integer not null,
 started_at timestamptz not null,
 ended_at timestamptz not null default clock_timestamp(),
 result text not null,
 error_code text,
 requested_by uuid
);
create index automation_history on public.automation_runs(event_id,id);
create table public.notifications(
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references public.automation_events on delete cascade,
 recipient uuid not null references public.profiles on delete cascade,
 message text not null,
 path text not null,
 created_at timestamptz not null default clock_timestamp(),
 read_at timestamptz,
 unique(event_id,recipient)
);
create index inbox on public.notifications(recipient,created_at desc);
create table public.test_mail(
 event_id uuid primary key references public.automation_events on delete cascade,
 recipient uuid not null references public.profiles on delete cascade,
 subject text not null, body text not null,
 created_at timestamptz not null default clock_timestamp()
);
alter table public.automation_events enable row level security;
alter table public.automation_runs enable row level security;
alter table public.notifications enable row level security;
alter table public.test_mail enable row level security;
revoke all on public.automation_events,public.automation_runs,public.notifications,public.test_mail from public,anon,authenticated;
grant select on public.automation_events,public.automation_runs,public.notifications,public.test_mail to authenticated;
create policy admin_outbox on public.automation_events for select to authenticated using((select private.active_role())='administrador');
create policy admin_runs on public.automation_runs for select to authenticated using((select private.active_role())='administrador');
create policy admin_test_mail on public.test_mail for select to authenticated using((select private.active_role())='administrador');
create policy own_notifications on public.notifications for select to authenticated using(recipient=(select auth.uid()) and (select private.active_role()) is not null);

create function public.read_notification(target uuid) returns void language sql security definer set search_path='' as $$
 update public.notifications set read_at=now() where id=target and recipient=auth.uid() and private.active_role() is not null and read_at is null
$$;
revoke all on function public.read_notification(uuid) from public,anon;
grant execute on function public.read_notification(uuid) to authenticated;

create function private.capture_automation() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='orders' then
  insert into public.automation_events(kind,dedup,order_id) values('compra','compra:'||new.id,new.id) on conflict(dedup) do nothing;
 elsif tg_table_name='ticket_events' then
  if new.responsible is not null then
   update public.automation_events set state='ignorado' where ticket_id=new.ticket_id and kind='distribuir' and state in ('aguardando','repetir','pendente');
   insert into public.automation_events(kind,dedup,ticket_id,recipient)
    values('atribuido','atribuido:'||new.seq,new.ticket_id,new.responsible) on conflict(dedup) do nothing;
  end if;
 elsif tg_op='INSERT' then
  insert into public.automation_events(kind,dedup,ticket_id,due_at) values('atraso','atraso:'||new.id,new.id,new.due_at) on conflict(dedup) do nothing;
 elsif new.status='resolvido' then
  update public.automation_events set state='ignorado' where ticket_id=new.id and kind='atraso' and state='pendente' and due_at>=new.resolved_at;
  insert into public.automation_events(kind,dedup,ticket_id) values('avaliar','avaliar:'||new.id,new.id) on conflict(dedup) do nothing;
 else
  update public.automation_events set due_at=new.due_at where ticket_id=new.id and kind='atraso' and state='pendente';
 end if;
 return new;
end $$;
revoke all on function private.capture_automation() from public,anon,authenticated;
create trigger order_confirmed after update of state on public.orders for each row
 when (new.state='aprovado' and old.state is distinct from new.state) execute function private.capture_automation();
create trigger deadline_created after insert on public.tickets for each row execute function private.capture_automation();
create trigger deadline_changed after update of due_at on public.tickets for each row when (new.due_at<>old.due_at) execute function private.capture_automation();
create trigger ticket_closed after update of status on public.tickets for each row when (new.status='resolvido' and old.status<>'resolvido') execute function private.capture_automation();
create trigger ticket_assigned after insert on public.ticket_events for each row when (new.kind='atribuicao') execute function private.capture_automation();

-- Mail is a separate job. A failing adapter cannot roll back an inbox delivery.
create function private.notify_user(e public.automation_events, who uuid, msg text)
returns void language plpgsql security definer set search_path='' as $$
declare nid uuid;
begin
 insert into public.notifications(event_id,recipient,message,path)
 select e.id,who,msg,case when e.order_id is not null then '/area/pedidos/'||e.order_id else '/area/atendimento/'||e.ticket_id end
 from public.profiles where id=who and active
 on conflict(event_id,recipient) do nothing returning id into nid;
 if nid is not null then
  insert into public.automation_events(kind,dedup,order_id,ticket_id,recipient)
   values('email','email:'||nid,e.order_id,e.ticket_id,who) on conflict(dedup) do nothing;
 end if;
end $$;

-- The test adapter only captures previews, with no delivery to actual addresses.
create function private.test_email(e public.automation_events)
returns public.automation_state language plpgsql security definer set search_path='' as $$
begin
 insert into public.test_mail(event_id,recipient,subject,body)
 select e.id,n.recipient,'Fluent · '||n.message,n.message||chr(10)||n.path
 from public.notifications n join public.profiles p on p.id=n.recipient
 where n.id=split_part(e.dedup,':',2)::uuid and n.recipient=e.recipient and p.active
 on conflict(event_id) do nothing;
 if not found then return 'ignorado';end if;
 return 'concluido';
end $$;

-- System assignments have no human actor. Keep past human attribution intact.
alter table public.ticket_events alter column actor drop not null, alter column actor_role drop not null;
alter table public.ticket_events add constraint system_event check(kind='atribuicao' or (actor is not null and actor_role is not null));

create function private.native_automation(e public.automation_events)
returns public.automation_state language plpgsql security definer set search_path='' as $$
declare t public.tickets; who uuid; person text;
begin
 if e.kind='email' then return private.test_email(e); end if;
 if e.kind='compra' then
  select student_id into who from public.orders where id=e.order_id and state='aprovado';
  if not found then return 'ignorado'; end if;
  perform private.notify_user(e,who,'Pagamento confirmado. Seus produtos estão disponíveis na biblioteca.');
  return 'concluido';
 end if;
 if e.kind='distribuir' then
  perform pg_advisory_xact_lock(270008);
  select * into t from public.tickets where id=e.ticket_id for update;
  if not found or t.agent_id is not null or t.status<>'aberto' then return 'ignorado'; end if;
  select a.id,p.full_name into who,person from public.support_agents a join public.profiles p on p.id=a.id
   where a.available and p.active and p.role='atendente' and t.category=any(a.categories)
   order by (select count(*) from public.tickets x where x.agent_id=a.id and x.resolved_at is null),a.id
   limit 1 for share of p;
  if not found then return 'aguardando';end if;
  update public.tickets set agent_id=who where id=t.id returning * into t;
  perform private.support_log(t,'atribuicao','Distribuição automática para '||person);
  return 'concluido';
 end if;
 select * into t from public.tickets where id=e.ticket_id;
 if not found then return 'ignorado';end if;
 case e.kind
 when 'atribuido' then
  if t.agent_id is distinct from e.recipient or t.resolved_at is not null then return 'ignorado';end if;
  perform private.notify_user(e,e.recipient,'Você recebeu um chamado.');
 when 'atraso' then
  if t.resolved_at is not null or t.due_at>now() then return 'ignorado';end if;
  for who in select id from public.profiles where active and (role='administrador' or id=t.agent_id) loop
   perform private.notify_user(e,who,'Um chamado passou do prazo de resolução.');
  end loop;
 when 'avaliar' then
  if t.resolved_at is null or t.rating is not null then return 'ignorado';end if;
  perform private.notify_user(e,t.student_id,'Chamado resolvido. Como foi o atendimento?');
 else raise exception using errcode='22023';
 end case;
 return 'concluido';
end $$;

-- A row lock lasts through effects and history. A crash rolls back all three.
create function private.execute_automation(e public.automation_events)
returns void language plpgsql security definer set search_path='' as $$
declare started timestamptz:=clock_timestamp(); failure text; outcome public.automation_state; n integer:=e.attempts+1;
begin
 begin
  outcome:=private.native_automation(e);
 exception when others then
  failure:=case when left(sqlstate,2) in ('22','23','42') then 'contrato'
    when left(sqlstate,2) in ('08','53','57') then 'indisponivel' else 'temporario' end;
  if failure='contrato' or n>=3 then outcome:='falhou';else outcome:='repetir';end if;
 end;
 update public.automation_events set state=outcome,error_code=failure,attempts=n,
 due_at=case when outcome='repetir' then clock_timestamp()+case n when 1 then interval '1 minute' else interval '5 minutes' end else due_at end
 where id=e.id;
 insert into public.automation_runs(event_id,provider,cycle,attempt,started_at,result,error_code)
 values(e.id,case when e.kind='email' then 'email_teste' else 'nativo' end,e.cycle,n,started,outcome,failure);
end $$;

-- Existing opening/configuration functions invoke this under the support lock.
-- Keep immediate assignment and wake waiting jobs when eligibility changes.
create or replace function private.route_queue()
returns void language plpgsql security definer set search_path='' as $$
declare t record; e public.automation_events;
begin
 for t in select id,coalesce((select max(seq) from public.ticket_events where ticket_id=tickets.id and kind='atribuicao'),0) as revision
  from public.tickets where agent_id is null order by due_at,id loop
  insert into public.automation_events(kind,dedup,ticket_id)
  values('distribuir','distribuir:'||t.id||':'||t.revision,t.id)
  on conflict(dedup) do nothing;
  select * into e from public.automation_events where dedup='distribuir:'||t.id||':'||t.revision
   and (state='pendente' or (state='aguardando' and exists(
    select from public.support_agents a join public.profiles p on p.id=a.id join public.tickets x on x.id=t.id
    where p.active and p.role='atendente' and a.available and x.category=any(a.categories)
   ))) for update skip locked;
  if found then perform private.execute_automation(e);end if;
 end loop;
end $$;

create function private.process_automations(batch_size integer default 50)
returns integer language plpgsql security definer set search_path='' as $$
declare e public.automation_events; processed integer:=0; can_route boolean:=pg_try_advisory_xact_lock(270008);
begin
 for e in select * from public.automation_events where state in ('pendente','repetir') and due_at<=now()
  and (can_route or kind<>'distribuir')
  order by due_at,id limit greatest(1,least(batch_size,100)) for update skip locked
 loop
  perform private.execute_automation(e);
  processed:=processed+1;
 end loop;
 return processed;
end $$;

create function public.manage_automations(replay uuid default null)
returns integer language plpgsql security definer set search_path='' as $$
declare e public.automation_events;
begin
 if private.active_role() is distinct from 'administrador' then raise insufficient_privilege;end if;
 if replay is not null then
  select * into e from public.automation_events where id=replay and state='falhou' for update;
  if not found then raise insufficient_privilege;end if;
  update public.automation_events set cycle=cycle+1,attempts=0,state='pendente',due_at=now(),error_code=null where id=replay;
  insert into public.automation_runs(event_id,provider,cycle,attempt,started_at,result,requested_by)
   values(replay,'admin',e.cycle+1,0,clock_timestamp(),'reprocessado',auth.uid());
  return 1;
 end if;
 return private.process_automations();
end $$;

revoke all on function private.execute_automation(public.automation_events),private.native_automation(public.automation_events),
 private.test_email(public.automation_events),private.notify_user(public.automation_events,uuid,text),
 private.process_automations(integer),public.manage_automations(uuid) from public,anon,authenticated;
grant execute on function public.manage_automations(uuid) to authenticated;

-- Carry over unresolved deadlines without replaying historic purchases.
insert into public.automation_events(kind,dedup,ticket_id,due_at)
 select 'atraso','atraso:'||id,id,due_at from public.tickets where resolved_at is null on conflict(dedup) do nothing;
select private.route_queue();
create extension if not exists pg_cron;
select cron.schedule('fluent-automations','* * * * *','select private.process_automations(50)');
