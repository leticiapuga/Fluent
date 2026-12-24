-- One authorized read for the order link and for each protected download.
-- A commercial delisting must not revoke the buyer's contract.
create function public.purchased_content(target uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'title',p.title, 'kind',p.kind, 'expires_at',a.expires_at,
  'file',case when p.kind='ebook' then (select file_id from public.ebook_files where product_id=p.id) end,
  'modules',case when p.kind='curso' then (
   select modules from public.course_versions where course_id=p.id and state='aprovado'
   order by version desc limit 1
  ) end
 )
 from public.product_access a join public.products p on p.id=a.product_id
 where a.student_id=auth.uid() and private.active_role()='aluno'
 and a.product_id=target and a.starts_at<=now() and a.expires_at>now()
$$;
revoke all on function public.purchased_content(uuid) from public,anon;
grant execute on function public.purchased_content(uuid) to authenticated;
