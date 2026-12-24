create table public.products (
 id uuid primary key default gen_random_uuid(),
 slug text unique not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 title text not null check(char_length(trim(title)) between 1 and 150),
 summary text not null check(char_length(trim(summary)) between 1 and 250),
 description text not null check(trim(description)<>''),
 cover smallint not null check(cover between 0 and 11),
 kind text not null check(kind in ('curso','ebook')),
 language text not null check(language in ('ingles','espanhol')),
 level text not null check(level in ('A1','A2','B1','B2','C1','C2')),
 price_cents integer not null check(price_cents>0),
 access_days integer not null check(access_days>0),
 published boolean not null default false,
 featured_rank integer check(featured_rank>0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create function private.touch_product() returns trigger language plpgsql set search_path='' as $$
begin
 new.updated_at=now();
 return new;
end $$;
create trigger product_updated before update on public.products for each row execute function private.touch_product();
alter table public.products enable row level security;
revoke all on public.products from public,anon,authenticated;
grant select on public.products to anon,authenticated;
create policy published_products on public.products for select to anon,authenticated using(published);

create extension if not exists unaccent with schema extensions;
create function public.search_products(term text, languages text[], kinds text[], levels text[], sorting text)
returns setof public.products language sql stable security invoker set search_path='' as $$
 with query as (select extensions.unaccent(lower(left(trim(term),100))) as q)
 select p.* from public.products p cross join query
 cross join lateral (select extensions.unaccent(lower(p.title)) as title_key) t
 where p.published
 and (cardinality(languages)=0 or p.language=any(languages))
 and (cardinality(kinds)=0 or p.kind=any(kinds))
 and (cardinality(levels)=0 or p.level=any(levels))
 and (q='' or strpos(title_key,q)>0 or strpos(extensions.unaccent(lower(p.summary||' '||p.description)),q)>0)
 order by
 case when sorting='menor' then p.price_cents end asc,
 case when sorting='maior' then p.price_cents end desc,
 case when sorting='relevancia' and q<>'' then
  case when title_key=q then 0 when strpos(title_key,q)=1 then 1 when strpos(title_key,q)>1 then 2 else 3 end end,
 case when sorting='relevancia' and q='' then p.featured_rank end nulls last,
 p.created_at desc,p.slug;
$$;
revoke all on function public.search_products(text,text[],text[],text[],text) from public;
grant execute on function public.search_products(text,text[],text[],text[],text) to anon,authenticated;
