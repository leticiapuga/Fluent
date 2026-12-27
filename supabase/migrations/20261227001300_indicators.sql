-- Single aggregate per request. Determine identity in the database, never in a filter.
create index report_paid on public.orders(paid_at,id) include(total_cents) where state='aprovado';
create index report_grants on public.access_grants(expires_at,starts_at);
create index report_access on public.product_access(expires_at,starts_at);
create index report_course_versions on public.course_versions(course_id,version desc) where state='aprovado';
create index report_teachers on public.course_teachers(teacher_id,course_id);
create index report_resolved on public.tickets(resolved_at,agent_id) where resolved_at is not null;
create index report_rated on public.ticket_events(occurred_at,responsible,ticket_id) where kind='avaliacao';
create index report_runs on public.automation_runs(ended_at,event_id,cycle,attempt)
 where provider<>'admin' and result in ('concluido','falhou','fallback');

create or replace function public.indicator_report(section text, first_day date, last_day date, page_no integer default 1)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
 viewer public.account_role:=private.active_role();
 since_at timestamptz;
 until_at timestamptz;
 report_data jsonb;
 skip_rows bigint;
begin
 if viewer is null or section is null or not (
  (viewer='administrador' and section in ('comercial','educacao','atendimento','automacoes'))
  or (viewer='professor' and section='educacao')
  or (viewer='atendente' and section='atendimento')
 ) then raise insufficient_privilege; end if;
 if first_day is null or last_day is null or first_day>last_day or first_day<date '0001-01-01'
 or last_day>date '9999-12-31' or page_no is null or page_no<1 then
  raise exception using errcode='22023';
 end if;
 since_at:=first_day::timestamp at time zone 'America/Sao_Paulo';
 until_at:=(last_day+1)::timestamp at time zone 'America/Sao_Paulo';
 skip_rows:=(page_no::bigint-1)*10;

 if section='comercial' then
  with paid as materialized (
   select id,total_cents from public.orders where state='aprovado' and paid_at>=since_at and paid_at<until_at
  ), sales as (
   select i.product_id,p.title,count(*) as units from paid o
    join public.order_items i on i.order_id=o.id join public.products p on p.id=i.product_id
    group by i.product_id,p.title
  ), ranked as (
   select title,units,row_number() over(order by units desc,title,product_id) as pos from sales
  )
  select jsonb_build_object('section',section,'orders',(select count(*) from paid),
   'cents',(select coalesce(sum(total_cents),0) from paid),'units',coalesce(sum(units),0),
   'total',count(*),'rows',coalesce(jsonb_agg(to_jsonb(r) order by pos)
    filter(where pos>skip_rows and pos<=skip_rows+10),'[]')) into report_data from ranked r;

 elsif section='educacao' then
  -- The latest access interval can replace an expired one. Include historical grants.
  with enrollment as (
   select a.student_id,a.product_id from public.product_access a
    where a.starts_at<until_at and a.expires_at>since_at
   union
   select o.student_id,g.product_id from public.access_grants g join public.orders o on o.id=g.order_id
    where o.state='aprovado' and g.starts_at<until_at and g.expires_at>since_at
  ), editions as (
   select distinct on (v.course_id) v.course_id,v.modules from public.course_versions v
    where v.state='aprovado' and v.reviewed_at<until_at
    and (viewer='administrador' or exists(select from public.course_teachers ct
      where ct.course_id=v.course_id and ct.teacher_id=auth.uid()))
    order by v.course_id,v.version desc
  ), lessons as materialized (
   select v.course_id,(l->>'id')::uuid as lesson_id from editions v
    cross join lateral jsonb_array_elements(v.modules) m
    cross join lateral jsonb_array_elements(m->'lessons') l
  ), sizes as (
   select course_id,count(*) as amount from lessons group by course_id
  ), done as (
   select h.product_id,h.student_id,count(*) as amount from private.lesson_activity h
    join lessons l on l.course_id=h.product_id and l.lesson_id=h.lesson_id
    where h.completed_at<until_at group by h.product_id,h.student_id
  ), progress as (
   select e.product_id,coalesce(d.amount,0)::numeric/s.amount as ratio
    from enrollment e join sizes s on s.course_id=e.product_id
    left join done d using(product_id,student_id)
  ), courses as (
   select p.title,p.id,count(*) as enrolled,count(*) filter(where ratio=1) as finished,sum(ratio) as points
    from progress x join public.products p on p.id=x.product_id where p.kind='curso'
    group by p.id,p.title
  ), ranked as (
   select title,enrolled,finished,points,row_number() over(order by enrolled desc,title,id) as pos from courses
  )
  select jsonb_build_object('section',section,'enrolled',coalesce(sum(enrolled),0),
   'finished',coalesce(sum(finished),0),'points',coalesce(sum(points),0),
   'total',count(*),'rows',coalesce(jsonb_agg(to_jsonb(r) order by pos)
    filter(where pos>skip_rows and pos<=skip_rows+10),'[]')) into report_data from ranked r;

 elsif section='atendimento' then
  with measures as (
   select category,extract(epoch from resolved_at-opened_at) as seconds,null::integer as score
    from public.tickets where resolved_at>=since_at and resolved_at<until_at
     and (viewer='administrador' or agent_id=auth.uid())
   union all
   select t.category,null,t.rating from public.ticket_events e join public.tickets t on t.id=e.ticket_id
    where e.kind='avaliacao' and e.occurred_at>=since_at and e.occurred_at<until_at
     and (viewer='administrador' or e.responsible=auth.uid())
  ), grouped as (
   select category,count(seconds) as resolved,coalesce(sum(seconds),0) as seconds,
    count(score) as ratings,count(*) filter(where score>=4) as positive
    from measures group by category
  )
  select jsonb_build_object('section',section,'resolved',coalesce(sum(resolved),0),
   'seconds',coalesce(sum(seconds),0),'ratings',coalesce(sum(ratings),0),'positive',coalesce(sum(positive),0),
   'rows',coalesce(jsonb_agg(to_jsonb(g) order by category),'[]')) into report_data from grouped g;
 else
  -- A fallback and its native effect share the event, cycle and attempt.
  with terminal as (
   select event_id,cycle,attempt,result from public.automation_runs where provider<>'admin'
    and result in ('concluido','falhou') and ended_at>=since_at and ended_at<until_at
  ), executions as (
   select e.kind,t.result,exists(select from public.automation_runs f
    where f.event_id=t.event_id and f.cycle=t.cycle and f.attempt=t.attempt and f.result='fallback') as fallback
   from terminal t join public.automation_events e on e.id=t.event_id
  ), grouped as (
   select kind,count(*) as runs,count(*) filter(where result='concluido') as success,
    count(*) filter(where kind in ('distribuir','atraso','avaliar')) as eligible,
    count(*) filter(where fallback and kind in ('distribuir','atraso','avaliar')) as fallbacks
   from executions group by kind
  )
  select jsonb_build_object('section',section,'runs',coalesce(sum(runs),0),'success',coalesce(sum(success),0),
   'eligible',coalesce(sum(eligible),0),'fallbacks',coalesce(sum(fallbacks),0),
   'rows',coalesce(jsonb_agg(to_jsonb(g) order by kind),'[]')) into report_data from grouped g;
 end if;
 return report_data;
end $$;
revoke all on function public.indicator_report(text,date,date,integer) from public,anon;
grant execute on function public.indicator_report(text,date,date,integer) to authenticated;
