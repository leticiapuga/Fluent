-- Apply the same publication rule when an admin uses the Data API directly.
create function private.require_book_file() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from public.ebook_files where product_id=new.id) then
   raise check_violation;
 end if;
 return new;
end $$;
revoke all on function private.require_book_file() from public,anon,authenticated;
create trigger require_book_file before update of published on public.products
 for each row when(new.kind='ebook' and new.published and not old.published)
 execute function private.require_book_file();

alter table public.products add constraint product_required_text check (
 title ~ '[^[:space:]]' and summary ~ '[^[:space:]]' and description ~ '[^[:space:]]'
);
-- Prevent edits that cannot be parsed by the editor, even through direct RPC calls.
create function private.check_outline_fields() returns trigger language plpgsql set search_path='' as $$
declare
 m jsonb; l jsonb;
 canonical constant text:='^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$';
begin
 for m in select jsonb_array_elements(new.modules) loop
   if m->>'id' !~ canonical or m->>'title' !~ '[^[:space:]]' then raise check_violation; end if;
   for l in select jsonb_array_elements(m->'lessons') loop
     if l->>'id' !~ canonical or l->>'title' !~ '[^[:space:]]'
       or (new.state='aguardando' and l->>'text' !~ '[^[:space:]]' and l->>'video'='' and jsonb_array_length(l->'files')=0)
       or exists(select from jsonb_array_elements_text(l->'files') as f(val) where val !~ canonical)
       or jsonb_array_length(l->'files')<>(select count(distinct val) from jsonb_array_elements_text(l->'files') as f(val))
     then raise check_violation; end if;
   end loop;
 end loop;
 return new;
end $$;
revoke all on function private.check_outline_fields() from public,anon,authenticated;
create trigger course_fields before insert or update of modules on public.course_versions
 for each row execute function private.check_outline_fields();
