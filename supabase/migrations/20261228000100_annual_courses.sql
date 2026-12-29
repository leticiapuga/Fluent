-- Only new quotes change. Orders and grants retain the purchased terms.
update public.products set access_days = 365 where kind = 'curso' and access_days <> 365;
alter table public.products add constraint annual_course_access
  check (kind <> 'curso' or access_days = 365);
