-- Keep internal actor identifiers out of participant-facing history.
revoke select on public.ticket_events from authenticated;
grant select(seq,ticket_id,occurred_at,actor_role,kind,body,state) on public.ticket_events to authenticated;
alter table public.tickets add constraint meaningful_subject check(subject ~ '[^[:space:]]');
alter table public.ticket_events add constraint meaningful_body check(body ~ '[^[:space:]]');
