-- Local fixtures only. All changes are rolled back, including triggered jobs.
begin;
set local plpgsql.check_asserts=on;
create temporary table actors as select gen_random_uuid() id,name from unnest(array['admin','student','teacher','agent','other','disabled']) name;
grant select on actors to authenticated;
insert into auth.users(id,raw_user_meta_data) select id,jsonb_build_object('full_name','Teste '||name) from actors;
update public.profiles p set role=(case a.name when 'student' then 'aluno' when 'teacher' then 'professor' when 'agent' then 'atendente' when 'other' then 'atendente' else 'administrador' end)::public.account_role,active=a.name<>'disabled' from actors a where a.id=p.id;
do $$
declare
 s uuid:=(select id from actors where name='student');
 teacher uuid:=(select id from actors where name='teacher');
 agent uuid:=(select id from actors where name='agent');
 other_agent uuid:=(select id from actors where name='other');
 d timestamptz:='2005-06-01 03:00+00';
 o uuid:=gen_random_uuid(); renewal uuid:=gen_random_uuid();
 p uuid; t uuid; a uuid; job uuid; l uuid; l2 uuid;
begin
 insert into public.orders(id,student_id,request_id,student_name,email,total_cents,state,paid_at) values
 (o,s,gen_random_uuid(),'Teste Local','local@example.com',12000,'aprovado',d),
 (renewal,s,gen_random_uuid(),'Teste Local','local@example.com',1000,'aprovado',d+interval '24 hours'-interval '1 microsecond'),
 (gen_random_uuid(),s,gen_random_uuid(),'Teste Local','local@example.com',8000,'aprovado',d+interval '24 hours'),
 (gen_random_uuid(),s,gen_random_uuid(),'Teste Local','local@example.com',8000,'pendente',null);
 for i in 1..12 loop
  p:=gen_random_uuid();
  insert into public.products(id,slug,title,summary,description,cover,kind,language,level,price_cents,access_days)
   values(p,p::text,'Produto '||i,'Resumo','Descrição',0,'curso','ingles','A1',3333,365);
  insert into public.order_items values(o,p,'Produto '||i,'curso',1000,30);
  if i=1 then
   insert into public.order_items values(renewal,p,'Produto 1','curso',1000,30);
   insert into public.course_teachers values(p,teacher);
   insert into public.access_grants values(o,p,d,d+interval '30 days');
  end if;
  insert into public.product_access values(s,p,d,d+interval '60 days');
  if i<=2 then
   l:=gen_random_uuid(); l2:=gen_random_uuid();
   insert into public.course_versions(course_id,version,state,modules,author_id,reviewed_by,reviewed_at)
    values(p,1,'aprovado',jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'title','Teste','lessons',
    jsonb_build_array(jsonb_build_object('id',l,'title','Primeira','files','[]'::jsonb),jsonb_build_object('id',l2,'title','Segunda','files','[]'::jsonb)))),teacher,agent,d);
   insert into private.lesson_activity values(s,p,l,d,d),(s,p,l2,d,case when i=1 then d+interval '1 day' else d end);
  end if;
 end loop;
 for i in 1..2 loop
  t:=gen_random_uuid(); a:=case when i=1 then agent else other_agent end;
  insert into public.tickets(id,student_id,agent_id,subject,category,priority,status,opened_at,due_at,resolved_at,rating)
    values(t,s,a,'Teste','acesso','alta','resolvido',d,d+interval '4 hours',d+i*interval '1 hour',case when i=1 then 4 else 3 end);
  insert into public.ticket_events(ticket_id,occurred_at,actor,actor_role,kind,body,responsible,state)
    values(t,d+interval '3 hours',s,'aluno','avaliacao','Teste',a,'resolvido');
 end loop;
 select id into strict job from public.automation_events where ticket_id=t and kind='atraso';
 insert into public.automation_runs(event_id,provider,cycle,attempt,started_at,ended_at,result) values
  (job,'n8n',0,1,d,d,'fallback'),(job,'nativo',0,1,d,d,'concluido'),
  (job,'n8n',1,1,d,d,'repetir'),(job,'n8n',1,2,d,d,'falhou'),
  (job,'n8n',2,1,d,d,'indeterminado');
 insert into public.automation_events(kind,order_id,dedup) values('compra',o,o::text) returning id into job;
 insert into public.automation_runs(event_id,provider,cycle,attempt,started_at,ended_at,result) values(job,'nativo',0,1,d,d,'concluido');
end $$;
set local role authenticated;
do $$
declare d date:='2005-06-01'; r jsonb; who text; area text;
begin
 perform set_config('request.jwt.claim.sub',(select id::text from actors where name='admin'),true);
 r:=public.indicator_report('comercial',d,d);
 assert r @> '{"cents":13000,"orders":2,"units":13,"total":12}' and r#>>'{rows,0,title}'='Produto 1';
 assert jsonb_array_length(public.indicator_report('comercial',d,d,2)->'rows')=2;
 assert public.indicator_report('educacao',d,d) @> '{"enrolled":2,"finished":1,"points":1.5}';
 assert public.indicator_report('atendimento',d,d) @> '{"resolved":2,"seconds":10800,"ratings":2,"positive":1}';
 assert public.indicator_report('automacoes',d,d) @> '{"runs":3,"success":2,"eligible":2,"fallbacks":1}';
 foreach area in array array['comercial','educacao','atendimento','automacoes'] loop
  assert public.indicator_report(area,d-1,d-1)->'rows'='[]'::jsonb;
 end loop;
 begin perform public.indicator_report('comercial',d,d-1);raise exception 'invalid range';exception when invalid_parameter_value then null;end;
 foreach who in array array['teacher','agent','student','disabled'] loop
  perform set_config('request.jwt.claim.sub',(select id::text from actors where name=who),true);
  foreach area in array array['comercial','educacao','atendimento','automacoes'] loop
   if who='teacher' and area='educacao' then
    r:=public.indicator_report(area,d,d);
    assert r @> '{"enrolled":1,"finished":0,"points":0.5}' and r#>>'{rows,0,title}'='Produto 1';
   elsif who='agent' and area='atendimento' then
    assert public.indicator_report(area,d,d) @> '{"resolved":1,"seconds":3600,"ratings":1,"positive":1}';
   else
    begin perform public.indicator_report(area,d,d); raise exception 'unauthorized dashboard'; exception when insufficient_privilege then null;end;
   end if;
  end loop;
 end loop;
 assert not has_function_privilege('anon','public.indicator_report(text,date,date,integer)','execute');
end $$;
rollback;
