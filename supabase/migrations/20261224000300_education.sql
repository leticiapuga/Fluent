-- Objects are uploaded through the server only. The application exposes no Storage grants.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('fluent-files','fluent-files',false,3145728,array['application/pdf','image/webp']);

alter table public.products add column cover_file uuid;
alter table public.products add constraint product_slug_length check(length(slug)<=160);
alter table public.products add constraint product_description_length check(length(description)<=12000);

create table public.course_teachers(
 course_id uuid references public.products(id),
 teacher_id uuid references public.profiles(id) on delete cascade,
 primary key(course_id,teacher_id)
);
create table public.ebook_files(
 product_id uuid primary key references public.products(id),
 file_id uuid not null
);
create table public.course_versions(
 course_id uuid not null references public.products(id),
 version integer not null check(version>0),
 revision uuid not null default gen_random_uuid(),
 state text not null check(state in ('rascunho','aguardando','aprovado','rejeitado')),
 modules jsonb not null,
 author_id uuid not null,
 submitted_at timestamptz,
 reviewed_by uuid,
 reviewed_at timestamptz,
 reason text,
 primary key(course_id,version),
 check((state='rejeitado')=(reason is not null)),
 check((state in ('aprovado','rejeitado'))=(reviewed_by is not null and reviewed_at is not null))
);
create index pending_reviews on public.course_versions(submitted_at) where state='aguardando';
create table private.education_events(
 actor uuid, product_id uuid not null, event text not null, occurred_at timestamptz not null default now()
);
revoke all on private.education_events from public, anon, authenticated;

create function private.can_teach(course uuid) returns boolean language sql stable security definer set search_path='' as $$
 select private.active_role()='professor' and exists(
  select from public.course_teachers where course_id=course and teacher_id=auth.uid())
$$;
revoke all on function private.can_teach(uuid) from public,anon;
grant execute on function private.can_teach(uuid) to authenticated;

alter table public.course_teachers enable row level security;
alter table public.ebook_files enable row level security;
alter table public.course_versions enable row level security;
revoke all on public.course_teachers,public.ebook_files,public.course_versions from public,anon,authenticated;
grant select,insert,delete on public.course_teachers to authenticated;
grant select,insert,update on public.ebook_files to authenticated;
grant select on public.course_versions to authenticated;
create policy manage_teachers on public.course_teachers for all to authenticated
 using (private.active_role()='administrador')
 with check(private.active_role()='administrador' and
   exists(select from public.products where id=course_id and kind='curso') and
   exists(select from public.profiles where id=teacher_id and role='professor' and active));
create policy my_courses on public.course_teachers for select to authenticated using(private.can_teach(course_id));
create policy manage_books on public.ebook_files for all to authenticated
 using(private.active_role()='administrador')
 with check(private.active_role()='administrador' and exists(select from public.products where id=product_id and kind='ebook'));
create policy course_read on public.course_versions for select to authenticated
 using(private.active_role()='administrador' or private.can_teach(course_id));

-- No product deletion permission. Keep the original kind and commercial identity.
grant insert(slug,title,summary,description,kind,language,level,cover,price_cents,access_days),
 update(slug,title,summary,description,language,level,cover,cover_file,price_cents,access_days,published)
 on public.products to authenticated;
create policy staff_products on public.products for select to authenticated
 using(private.active_role()='administrador' or private.can_teach(id));
create policy add_products on public.products for insert to authenticated with check(private.active_role()='administrador');
create policy edit_products on public.products for update to authenticated
 using(private.active_role()='administrador') with check(private.active_role()='administrador');

create function private.has_file(path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from storage.objects where bucket_id='fluent-files' and name=path)
$$;
revoke all on function private.has_file(text) from public,anon,authenticated;
create function private.record_education() returns trigger language plpgsql security definer set search_path='' as $$
declare
 row_data jsonb:=case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
 product uuid:=coalesce(row_data->>'id',row_data->>'course_id',row_data->>'product_id')::uuid;
begin
 if tg_table_name='products' and row_data->>'cover_file' is not null and
   not private.has_file(product||'/cover/'||(row_data->>'cover_file')||'.webp') then raise invalid_parameter_value; end if;
 if tg_table_name='ebook_files' and not private.has_file(product||'/book/'||(row_data->>'file_id')||'.pdf') then raise invalid_parameter_value; end if;
 insert into private.education_events(actor,product_id,event) values(auth.uid(),product,tg_table_name||':'||tg_op||':'||coalesce(row_data->>'teacher_id',row_data->>'state',row_data->>'published',''));
 return null;
end $$;
revoke all on function private.record_education() from public,anon,authenticated;
create trigger audit_product after insert or update on public.products for each row execute function private.record_education();
create trigger audit_teacher after insert or delete on public.course_teachers for each row execute function private.record_education();
create trigger audit_book after insert or update on public.ebook_files for each row execute function private.record_education();
create trigger audit_version after insert or update on public.course_versions for each row execute function private.record_education();

-- Array positions define order. Stable IDs survive moves and future progress tracking.
create function private.validate_course(course uuid, content jsonb, submitting boolean)
returns void language plpgsql set search_path='' as $$
declare
 m jsonb; l jsonb; f jsonb; seen uuid[]:='{}'; identifier uuid;
begin
 if jsonb_typeof(content) is distinct from 'array' or jsonb_array_length(content) not between 1 and 50
    or octet_length(content::text)>800000 then raise invalid_parameter_value; end if;
 for m in select jsonb_array_elements(content) loop
   identifier:=(m->>'id')::uuid;
   if identifier is null or identifier=any(seen) or jsonb_typeof(m->'title') is distinct from 'string'
    or length(btrim(m->>'title')) not between 1 and 120 or jsonb_typeof(m->'lessons') is distinct from 'array'
    or jsonb_array_length(m->'lessons')>100 or (submitting and jsonb_array_length(m->'lessons')=0)
    or m - array['id','title','lessons'] <> '{}'::jsonb then raise invalid_parameter_value; end if;
   seen:=array_append(seen,identifier);
   for l in select jsonb_array_elements(m->'lessons') loop
    identifier:=(l->>'id')::uuid;
    if identifier is null or identifier=any(seen) or jsonb_typeof(l->'title') is distinct from 'string'
      or length(btrim(l->>'title')) not between 1 and 120
      or jsonb_typeof(l->'description') is distinct from 'string' or length(l->>'description')>500
      or jsonb_typeof(l->'text') is distinct from 'string' or length(l->>'text')>20000
      or jsonb_typeof(l->'required') is distinct from 'boolean'
      or jsonb_typeof(l->'video') is distinct from 'string'
      or (l->>'video'<>'' and l->>'video' !~ '^https://(www[.]youtube-nocookie[.]com/embed/[A-Za-z0-9_-]{11}|player[.]vimeo[.]com/video/[0-9]{1,12})$')
      or jsonb_typeof(l->'files') is distinct from 'array' or jsonb_array_length(l->'files')>10
      or (submitting and btrim(l->>'text')='' and l->>'video'='' and jsonb_array_length(l->'files')=0)
      or l - array['id','title','description','required','text','video','files'] <> '{}'::jsonb then raise invalid_parameter_value; end if;
    seen:=array_append(seen,identifier);
    for f in select jsonb_array_elements(l->'files') loop
      if jsonb_typeof(f) is distinct from 'string' or not private.has_file(course||'/lesson/'||(f#>>'{}')::uuid||'.pdf') then raise invalid_parameter_value; end if;
    end loop;
   end loop;
 end loop;
end $$;
revoke all on function private.validate_course(uuid,jsonb,boolean) from public,anon,authenticated;

-- Lock the product first so two editors cannot create concurrent heads.
create function public.edit_course(target uuid, expected uuid, content jsonb, submit_review boolean)
returns void language plpgsql security definer set search_path='' as $$
declare
 current_version public.course_versions;
 next_state text:=case when submit_review then 'aguardando' else 'rascunho' end;
 submitted timestamptz:=case when submit_review then now() end;
begin
 if private.can_teach(target) is not true then raise insufficient_privilege; end if;
 perform from public.products where id=target and kind='curso' for update;
 if not found or private.can_teach(target) is not true then raise insufficient_privilege; end if;
 select * into current_version from public.course_versions where course_id=target order by version desc limit 1;
 if expected is distinct from current_version.revision or current_version.state='aguardando' then raise serialization_failure; end if;
 perform private.validate_course(target,content,submit_review);
 if current_version.state='rascunho' then
  update public.course_versions set modules=content,revision=gen_random_uuid(),state=next_state,
   author_id=auth.uid(),submitted_at=submitted where course_id=target and version=current_version.version;
 else
  insert into public.course_versions(course_id,version,modules,state,author_id,submitted_at)
   values(target,coalesce(current_version.version,0)+1,content,next_state,auth.uid(),submitted);
 end if;
end $$;

create function public.review_course(target uuid, expected uuid, approve boolean, justification text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if private.active_role() is distinct from 'administrador' then raise insufficient_privilege; end if;
 if approve is null or (not approve and (justification is null or justification !~ '[^[:space:]]' or length(justification)>1000)) then raise invalid_parameter_value; end if;
 perform from public.products where id=target for update;
 update public.course_versions set state=case when approve then 'aprovado' else 'rejeitado' end,
  reviewed_at=now(),reviewed_by=auth.uid(),revision=gen_random_uuid(),reason=case when not approve then btrim(justification) end
  where course_id=target and state='aguardando' and revision=expected;
 if not found then raise serialization_failure; end if;
end $$;
revoke all on function public.edit_course(uuid,uuid,jsonb,boolean), public.review_course(uuid,uuid,boolean,text) from public,anon;
grant execute on function public.edit_course(uuid,uuid,jsonb,boolean), public.review_course(uuid,uuid,boolean,text) to authenticated;
