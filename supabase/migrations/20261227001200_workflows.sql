-- Modes are opt-in and limited to decision-only support workflows.
create table public.automation_modes(
 kind public.automation_kind primary key check(kind in ('distribuir','atraso','avaliar')),
 mode text not null default 'nativo' check(mode in ('nativo','n8n','automatico'))
);
insert into public.automation_modes(kind) values('distribuir'),('atraso'),('avaliar');
alter table public.automation_modes enable row level security;
revoke all on public.automation_modes from public,anon,authenticated;
grant select on public.automation_modes to authenticated;
create policy admin_modes on public.automation_modes for select to authenticated using ((select private.active_role())='administrador');

alter table public.automation_events
 add column dispatch_mode text,
 add column dispatched_at timestamptz,
 add column decision text;
create table private.workflow_leases(
 event_id uuid primary key references public.automation_events on delete cascade,
 token uuid not null default gen_random_uuid()
);
revoke all on private.workflow_leases from public,anon,authenticated;
create index workflow_pending on public.automation_events(due_at) where state in ('externo','enviado');

-- Rename the original transactional execution path; no business rule is moved out of PostgreSQL.
alter function private.execute_automation(public.automation_events) rename to apply_native;
create function private.execute_automation(e public.automation_events)
returns void language plpgsql security definer set search_path='' as $$
declare selected text;
begin
 select mode into selected from public.automation_modes where kind=e.kind;
 if selected is null or selected='nativo' then
  perform private.apply_native(e);
 else
  update public.automation_events set state='externo',dispatch_mode=selected,dispatched_at=null,
   due_at=now(),decision=null where id=e.id;
 end if;
end $$;
revoke all on function private.execute_automation(public.automation_events) from public,anon,authenticated;

create function private.record_workflow(e public.automation_events,outcome text,err text default null)
returns void language sql security definer set search_path='' as $$
 insert into public.automation_runs(event_id,provider,cycle,attempt,started_at,result,error_code)
 values(e.id,'n8n',e.cycle,e.attempts+1,coalesce(e.dispatched_at,clock_timestamp()),outcome,err)
$$;

create function public.claim_workflow()
returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.automation_events; t public.tickets; lease uuid;
begin
 -- An external call is never made before this claim commits.
 select * into e from public.automation_events where state='externo' and due_at<=now()
 order by due_at,id limit 1 for update skip locked;
 if not found then return null; end if;
 select * into strict t from public.tickets where id=e.ticket_id;
 insert into private.workflow_leases(event_id) values(e.id) returning token into lease;
 update public.automation_events set state='enviado',dispatched_at=clock_timestamp() where id=e.id;
 return jsonb_build_object('lease',lease,'event',jsonb_build_object(
  'id',e.id,'kind',e.kind,'ticket_id',t.id,'order_id',null,'key','fluent:'||e.id,
  'category',t.category,'status',t.status,'overdue',t.due_at<=now(),'rated',t.rating is not null,
  'assigned',t.agent_id is not null,'version',1));
end $$;

create function private.workflow_result(e public.automation_events,result text,answer text)
returns void language plpgsql security definer set search_path='' as $$
declare t public.tickets; expected text; next_state public.automation_state; err text;
begin
 if e.kind='distribuir' then perform pg_advisory_xact_lock(270008);end if;
 select * into strict t from public.tickets where id=e.ticket_id;
 expected:=case e.kind
  when 'distribuir' then case when t.agent_id is not null or t.status<>'aberto' then 'ignorar' else 'distribuir:'||t.priority end
  when 'atraso' then case when t.resolved_at is null and t.due_at<=now() then 'alertar' else 'ignorar' end
  when 'avaliar' then case when t.resolved_at is not null and t.rating is null then 'solicitar' else 'ignorar' end end;
 if expected is null then raise insufficient_privilege; end if;
 if result='ok' and (answer=expected or expected='ignorar') then
  perform private.record_workflow(e,'confirmado');
  update public.automation_events set decision=expected where id=e.id;
  if expected='ignorar' then
   update public.automation_events set state='ignorado',attempts=e.attempts+1,error_code=null where id=e.id;
  else
   perform private.apply_native(e);
  end if;
 elsif result='offline' and e.dispatch_mode='automatico' then
  perform private.record_workflow(e,'fallback','indisponivel');
  perform private.apply_native(e);
 else
  err:=case result when 'offline' then 'indisponivel' when 'timeout' then 'timeout' when 'auth' then 'autenticacao' else 'resposta' end;
  next_state:=case when result='offline' and e.attempts<2 then 'repetir'::public.automation_state
   when result in ('offline','auth') then 'falhou'::public.automation_state else 'indeterminado'::public.automation_state end;
  perform private.record_workflow(e,next_state::text,err);
  update public.automation_events set state=next_state,error_code=err,attempts=e.attempts+1,
   due_at=case when next_state='repetir' then now()+case e.attempts when 0 then interval '1 minute' else interval '5 minutes' end else due_at end where id=e.id;
 end if;
 delete from private.workflow_leases where event_id=e.id;
end $$;

create function public.finish_workflow(target uuid,lease uuid,result text,answer text)
returns boolean language plpgsql security definer set search_path='' as $$
declare e public.automation_events;
begin
 perform pg_advisory_xact_lock(270008);
 select * into e from public.automation_events where id=target and state='enviado' for update;
 if not found or not exists(select from private.workflow_leases where event_id=target and token=lease) then return false;end if;
 perform private.workflow_result(e,result,answer);
 return true;
end $$;

-- Only an operator who has checked execution history may release an ambiguous call.
create function public.reconcile_workflow(target uuid, verified text)
returns void language plpgsql security definer set search_path='' as $$
declare e public.automation_events;
begin
 if private.active_role() is distinct from 'administrador' then raise insufficient_privilege;end if;
 perform pg_advisory_xact_lock(270008);
 select * into e from public.automation_events where id=target and state='indeterminado' for update;
 if not found or verified is null or verified not in ('ausente','ignorar','distribuir:alta','distribuir:media','distribuir:baixa','alertar','solicitar') then raise insufficient_privilege;end if;
 insert into public.automation_runs(event_id,provider,cycle,attempt,started_at,result,requested_by)
 values(e.id,'admin',e.cycle,e.attempts,now(),case when verified='ausente' then 'reprocessado' else 'conciliado' end,auth.uid());
 if verified='ausente' then
  update public.automation_events set state='pendente',cycle=cycle+1,attempts=0,due_at=now(),error_code=null where id=e.id;
 else
  perform private.workflow_result(e,'ok',verified);
  if exists(select from public.automation_events where id=target and state='indeterminado') then raise insufficient_privilege;end if;
 end if;
end $$;

create function private.workflow_watchdog()
returns void language plpgsql security definer set search_path='' as $$
declare e public.automation_events;
begin
 if not pg_try_advisory_xact_lock(270008) then return;end if;
 for e in select * from public.automation_events where
  (state='enviado' and dispatched_at<now()-interval '1 minute') or
  (state='externo' and due_at<now()-interval '2 minutes')
  order by due_at limit 50 for update skip locked loop
  perform private.workflow_result(e,case when e.state='enviado' then 'timeout' else 'offline' end,null);
 end loop;
end $$;
revoke all on function private.record_workflow(public.automation_events,text,text),private.workflow_result(public.automation_events,text,text),
 private.workflow_watchdog(),public.claim_workflow(),public.finish_workflow(uuid,uuid,text,text),public.reconcile_workflow(uuid,text)
 from public,anon,authenticated;
grant execute on function public.reconcile_workflow(uuid,text) to authenticated;
grant execute on function public.claim_workflow(),public.finish_workflow(uuid,uuid,text,text) to service_role;
grant select,update(mode) on public.automation_modes to service_role;
select cron.schedule('fluent-workflow-watchdog','* * * * *','select private.workflow_watchdog()');
