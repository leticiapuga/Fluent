-- Local only. Inject adapter failures inside a transaction and roll everything back.
begin;
set local plpgsql.check_asserts=on;
select pg_advisory_xact_lock(270008);
update public.automation_events set due_at=now()+interval '1 day' where state in ('pendente','repetir');
update public.support_agents set available=false;
create function pg_temp.fail_mail() returns trigger language plpgsql as $$
begin
 case current_setting('test.mail',true)
 when 'offline' then raise exception using errcode='08006', message='sensitive detail';
 when 'invalid' then raise exception using errcode='22023';
 else return new;
 end case;
end $$;
create trigger fail_adapter before insert on public.test_mail for each row execute function pg_temp.fail_mail();
do $$
declare buyer uuid:=gen_random_uuid(); admin uuid:=gen_random_uuid(); agent uuid:=gen_random_uuid();
 t uuid; mail uuid; other uuid; n integer; task uuid;
begin
 insert into auth.users(id,raw_user_meta_data) select x,'{"full_name":"Teste Automação"}' from unnest(array[buyer,admin,agent]) x;
 update public.profiles set role='administrador' where id=admin;
 update public.profiles set role='atendente' where id=agent;
 perform set_config('request.jwt.claim.sub',buyer::text,true);
 t:=public.open_ticket('Pagamento teste','pagamentos','Teste');
 assert exists(select from public.automation_events where ticket_id=t and kind='distribuir' and state='aguardando');
 perform private.process_automations();
 assert not exists(select from public.notifications where recipient=admin);
 begin perform public.manage_automations(); raise exception 'student can run'; exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',admin::text,true);
 perform public.support_configure(agent,true,array['pagamentos']);
 assert (select agent_id=agent from public.tickets where id=t);
 update public.tickets set due_at=now()-interval '1 minute' where id=t;
 perform private.process_automations();
 assert (select count(*)=1 from public.notifications n1 join public.automation_events e on e.id=n1.event_id where e.ticket_id=t and e.kind='atraso' and n1.recipient=admin);
 perform set_config('request.jwt.claim.sub',agent::text,true);
 perform public.update_ticket(t,'andamento');
 perform public.update_ticket(t,'resolver','Resolvido');
 perform set_config('test.mail','offline',true);
 perform private.process_automations();
 assert (select count(*)=1 from public.notifications where recipient=buyer);
 select id into strict mail from public.automation_events where recipient=buyer and kind='email';
 select id into strict other from public.automation_events where recipient=admin and ticket_id=t and kind='email';
 perform set_config('test.mail','offline',true);
 perform private.process_automations();
 assert (select state='repetir' and attempts=1 and due_at>=now()+interval '1 min' and error_code='indisponivel' from public.automation_events where id=mail);
 perform private.process_automations();
 assert (select count(*)=1 from public.automation_runs where event_id=mail);
 update public.automation_events set due_at=now() where id=mail;
 perform set_config('test.mail','ok',true);
 perform private.process_automations();
 assert (select state='concluido' and attempts=2 from public.automation_events where id=mail);
 assert (select count(*)=1 from public.test_mail where event_id=mail);
 perform set_config('test.mail','offline',true);
 for n in 2..3 loop
  update public.automation_events set due_at=now() where id=other;
  perform private.process_automations();
 end loop;
 assert (select state='falhou' and attempts=3 from public.automation_events where id=other);
 begin perform public.manage_automations(other); raise exception 'agent can replay'; exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',admin::text,true);
 perform public.manage_automations(other);
 perform set_config('test.mail','invalid',true);
 perform public.manage_automations();
 assert (select state='falhou' and cycle=1 and attempts=1 and error_code='contrato' from public.automation_events where id=other);
 perform public.manage_automations(other);
 perform set_config('test.mail','ok',true);
 perform public.manage_automations();
 assert (select count(*)=7 from public.automation_runs where event_id=other);
 assert (select count(*)=1 from public.test_mail where event_id=other);
 begin perform public.manage_automations(other); raise exception 'replay succeeded event'; exception when insufficient_privilege then null;end;
 assert (select count(*)=1 from public.notifications where recipient=buyer);
 assert not exists(select from public.automation_runs where error_code like '%sensitive%');
 assert exists(select from cron.job where jobname='fluent-automations' and active);
end $$;
rollback;
