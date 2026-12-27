-- Stable lesson IDs retain progress across renewals and editorial revisions.
create table private.lesson_activity (
 student_id uuid not null,
 product_id uuid not null,
 lesson_id uuid not null,
 visited_at timestamptz not null,
 completed_at timestamptz,
 primary key(student_id,product_id,lesson_id),
 foreign key(student_id,product_id) references public.product_access on delete cascade
);
revoke all on private.lesson_activity from public,anon,authenticated;

create function public.record_lesson(target uuid, lesson uuid, finish boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare buyer uuid:=auth.uid();
begin
 perform 1 from public.product_access a
 where a.product_id=target and a.student_id=buyer and private.active_role()='aluno'
 and a.starts_at<=now() and a.expires_at>now() for update;
 if not found then raise insufficient_privilege; end if;
 if not exists(
   select 1 from jsonb_array_elements(public.purchased_content(target)->'modules') m
   cross join lateral jsonb_array_elements(m->'lessons') l where l->>'id'=lesson::text
 ) then raise insufficient_privilege; end if;
 insert into private.lesson_activity as previous values
 (buyer,target,lesson,clock_timestamp(),case when finish then now() end)
 on conflict(student_id,product_id,lesson_id) do update set
 visited_at=excluded.visited_at, completed_at=coalesce(previous.completed_at,excluded.completed_at);
end $$;

-- Only library metadata survives expiry. Count only lessons in the current edition.
create function public.student_library() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
 'id',p.id,'title',p.title,'kind',p.kind,'published',p.published,
 'expires_at',a.expires_at,'active',a.expires_at>now(),
 'total',stats.total,'done',stats.done,
 'completed',case when a.expires_at>now() then coalesce(stats.completed,'[]'::jsonb) else '[]'::jsonb end,
 'last',case when a.expires_at>now() then stats.last_id end
 ) order by stats.latest desc nulls last,a.expires_at,p.id),'[]'::jsonb)
 from public.product_access a join public.products p on p.id=a.product_id
 left join lateral (
   select count(*) as total,count(h.completed_at) as done,
   jsonb_agg(h.lesson_id) filter(where h.completed_at is not null) as completed,
   (array_agg(h.lesson_id order by h.visited_at desc nulls last))[1] as last_id,
   max(h.visited_at) as latest
   from jsonb_array_elements((select modules from public.course_versions
     where course_id=p.id and state='aprovado' order by version desc limit 1)) m
   cross join lateral jsonb_array_elements(m->'lessons') l
   left join private.lesson_activity h on h.student_id=a.student_id and h.product_id=p.id
    and h.lesson_id=(l->>'id')::uuid
 ) stats on true
 where a.student_id=auth.uid() and private.active_role()='aluno' and a.starts_at<=now()
$$;
revoke all on function public.record_lesson(uuid,uuid,boolean),public.student_library() from public,anon;
grant execute on function public.record_lesson(uuid,uuid,boolean),public.student_library() to authenticated;
