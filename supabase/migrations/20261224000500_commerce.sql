create type public.purchase_state as enum ('pendente','recusado','cancelado','aprovado');

create table public.cart_items (
 student_id uuid not null references public.profiles on delete cascade,
 product_id uuid not null references public.products,
 primary key(student_id,product_id)
);
create table public.orders (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references public.profiles,
 request_id uuid not null,
 student_name text not null,
 email text not null,
 total_cents integer not null check(total_cents between 1 and 99999999),
 currency text not null default 'brl' check(currency='brl'),
 state public.purchase_state not null default 'pendente',
 created_at timestamptz not null default now(),
 paid_at timestamptz,
 unique(student_id,request_id),
 check((state='aprovado')=(paid_at is not null))
);
create index student_orders on public.orders(student_id,created_at desc);
create table public.order_items (
 order_id uuid not null references public.orders on delete cascade,
 product_id uuid not null references public.products,
 title text not null,
 kind text not null,
 price_cents integer not null check(price_cents>0),
 access_days integer not null check(access_days>0),
 primary key(order_id,product_id)
);
-- One hosted session per order. A declined card may be retried in that same session.
create table public.payment_attempts (
 id uuid primary key default gen_random_uuid(),
 order_id uuid unique not null references public.orders on delete cascade,
 session_id text unique,
 intent_id text unique,
 state public.purchase_state not null default 'pendente',
 created_at timestamptz not null default now(),
 last_event_at timestamptz,
 closed boolean not null default false
);
create table private.stripe_events (
 event_id text primary key,
 attempt_id uuid not null references public.payment_attempts on delete cascade,
 event_type text not null,
 occurred_at timestamptz not null,
 received_at timestamptz not null default now()
);
create table public.product_access (
 student_id uuid not null references public.profiles,
 product_id uuid not null references public.products,
 starts_at timestamptz not null,
 expires_at timestamptz not null check(expires_at>starts_at),
 primary key(student_id,product_id)
);
create table public.access_grants (
 order_id uuid not null,
 product_id uuid not null,
 starts_at timestamptz not null,
 expires_at timestamptz not null,
 primary key(order_id,product_id),
 foreign key(order_id,product_id) references public.order_items on delete cascade
);

alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_attempts enable row level security;
alter table public.product_access enable row level security;
alter table public.access_grants enable row level security;
revoke all on public.cart_items,public.orders,public.order_items,public.payment_attempts,public.product_access,public.access_grants,private.stripe_events from public, anon, authenticated;
grant select on public.cart_items,public.orders,public.order_items,public.payment_attempts,public.product_access,public.access_grants to authenticated;
create policy my_cart on public.cart_items for select to authenticated using(student_id=(select auth.uid()) and (select private.active_role())='aluno');
create policy my_orders on public.orders for select to authenticated using(student_id=(select auth.uid()) and (select private.active_role())='aluno');
create policy my_items on public.order_items for select to authenticated using(exists(select from public.orders o where o.id=order_id));
create policy my_attempts on public.payment_attempts for select to authenticated using(exists(select from public.orders o where o.id=order_id));
create policy my_grants on public.access_grants for select to authenticated using(exists(select from public.orders o where o.id=order_id));
create policy my_access on public.product_access for select to authenticated using(student_id=(select auth.uid()) and (select private.active_role())='aluno');

create function public.change_cart(add_ids uuid[], remove_id uuid default null)
returns void language plpgsql security definer set search_path='' as $$
declare buyer uuid:=auth.uid();
begin
 perform from public.profiles where id=buyer and role='aluno' and active for update;
 if not found then raise insufficient_privilege; end if;
 if cardinality(add_ids)>40 then raise invalid_parameter_value; end if;
 delete from public.cart_items where student_id=buyer and product_id=remove_id;
 insert into public.cart_items(student_id,product_id)
 select buyer,id from public.products where id=any(add_ids) and published on conflict do nothing;
 if (select count(*) from public.cart_items where student_id=buyer)>40 then raise check_violation; end if;
end $$;

-- The submitted quote is only a precondition. All persisted amounts come from locked rows.
create function public.place_order(request_key uuid, quote jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 buyer uuid:=auth.uid(); result uuid; actual jsonb; amount bigint; buyer_name text;
begin
 select full_name into buyer_name from public.profiles where id=buyer and active and role='aluno' for update;
 if not found then raise insufficient_privilege; end if;
 select id into result from public.orders where student_id=buyer and request_id=request_key;
 if found then return result; end if;
 perform p.id from public.products p join public.cart_items c on c.product_id=p.id
 where c.student_id=buyer order by p.id for share of p;
 select jsonb_object_agg(p.id,jsonb_build_array(p.price_cents,p.access_days)),sum(p.price_cents)
 into actual,amount from public.products p join public.cart_items c on c.product_id=p.id
 where c.student_id=buyer and p.published;
 if actual is null or actual is distinct from quote or amount>99999999 or exists(
 select from public.cart_items c join public.products p on p.id=c.product_id where c.student_id=buyer and not p.published
 ) then raise check_violation; end if;
 if exists (
   select from public.orders o join public.order_items i on i.order_id=o.id
   join public.cart_items c on c.product_id=i.product_id and c.student_id=buyer
   left join public.payment_attempts a on a.order_id=o.id
   where o.student_id=buyer and o.state in ('pendente','recusado') and not coalesce(a.closed,false)
 ) then raise unique_violation; end if;
 insert into public.orders(student_id,student_name,email,total_cents,request_id)
 select buyer,buyer_name,email,amount,request_key from auth.users where id=buyer returning id into result;
 insert into public.order_items(order_id,product_id,title,kind,price_cents,access_days)
 select result,p.id,p.title,p.kind,p.price_cents,p.access_days
 from public.cart_items c join public.products p on p.id=c.product_id where c.student_id=buyer;
 delete from public.cart_items where student_id=buyer;
 return result;
end $$;
revoke all on function public.change_cart(uuid[],uuid),public.place_order(uuid,jsonb) from public,anon;
grant execute on function public.change_cart(uuid[],uuid),public.place_order(uuid,jsonb) to authenticated;

-- Serialize checkout initialization and local cancellation with webhook processing.
create function public.prepare_checkout(target uuid, buyer uuid, cancel_order boolean)
returns public.payment_attempts language plpgsql security definer set search_path='' as $$
declare o public.orders; a public.payment_attempts;
begin
 select * into o from public.orders where id=target and student_id=buyer for update;
 if not found or not exists(select from public.profiles where id=buyer and active and role='aluno') then raise insufficient_privilege; end if;
 select * into a from public.payment_attempts where order_id=target;
 if o.state in ('cancelado','aprovado') or a.closed then raise check_violation; end if;
 if cancel_order then
   if a.id is null then update public.orders set state='cancelado' where id=target; end if;
 elsif a.id is null then
   if exists(select from public.order_items i join public.products p on p.id=i.product_id where i.order_id=target and not p.published) then raise check_violation; end if;
   insert into public.payment_attempts(order_id) values(target) returning * into a;
 end if;
 return a;
end $$;

create function public.apply_stripe_event(
 event_key text, event_kind text, event_time timestamptz, target uuid, attempt uuid,
 stripe_session text, intent text, cents integer, currency_code text, outcome public.purchase_state)
returns text language plpgsql security definer set search_path='' as $$
declare o public.orders; a public.payment_attempts; item public.order_items; start_period timestamptz; end_period timestamptz;
begin
 select * into strict o from public.orders where id=target for update;
 select * into strict a from public.payment_attempts where id=attempt and order_id=target for update;
 if cents is distinct from o.total_cents or currency_code is distinct from o.currency
    or (event_kind<>'payment_intent.payment_failed' and (stripe_session is null or (a.session_id is not null and a.session_id<>stripe_session)))
    or (intent is not null and a.intent_id is not null and a.intent_id<>intent)
    or (outcome='aprovado' and (intent is null or event_kind not in ('checkout.session.completed','checkout.session.async_payment_succeeded')))
    then raise check_violation; end if;
 insert into private.stripe_events(event_id,attempt_id,event_type,occurred_at)
 values(event_key,a.id,event_kind,event_time) on conflict do nothing;
 if not found then return 'duplicado'; end if;
 if o.state='aprovado' or (outcome<>'aprovado' and
   (a.closed or (a.last_event_at>event_time and outcome<>'cancelado'))) then return 'ignorado'; end if;
 update public.payment_attempts set session_id=coalesce(session_id,stripe_session),
   intent_id=case when event_kind='payment_intent.payment_failed' then intent_id else coalesce(intent_id,intent) end,
   last_event_at=event_time,state=outcome,
   closed=outcome in ('aprovado','cancelado') or event_kind='checkout.session.async_payment_failed'
   where id=a.id;
 update public.orders set state=outcome,paid_at=case when outcome='aprovado' then event_time end where id=target;
 if outcome='aprovado' then
   for item in select * from public.order_items where order_id=target order by product_id loop
     insert into public.product_access as access(student_id,product_id,starts_at,expires_at)
     values(o.student_id,item.product_id,event_time,event_time+make_interval(days=>item.access_days))
     on conflict(student_id,product_id) do update set
       starts_at=case when access.expires_at>event_time then access.starts_at else event_time end,
       expires_at=greatest(access.expires_at,event_time)+make_interval(days=>item.access_days)
     returning expires_at into end_period;
     start_period:=end_period-make_interval(days=>item.access_days);
     insert into public.access_grants values(target,item.product_id,start_period,end_period);
   end loop;
 end if;
 return 'processado';
end $$;
revoke all on function public.prepare_checkout(uuid,uuid,boolean),public.apply_stripe_event(text,text,timestamptz,uuid,uuid,text,text,integer,text,public.purchase_state) from public,anon,authenticated;
grant execute on function public.prepare_checkout(uuid,uuid,boolean),public.apply_stripe_event(text,text,timestamptz,uuid,uuid,text,text,integer,text,public.purchase_state) to service_role;
