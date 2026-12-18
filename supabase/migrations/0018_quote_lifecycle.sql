begin;
alter table valuzy_core.quote_versions
 add column sent_at timestamptz,
 add column sent_by uuid references valuzy_core.users(id),
 add column response_date date,
 add column response_channel text check(response_channel in ('email','phone','whatsapp','in_person','other')),
 add constraint quote_send_pair check((sent_at is null)=(sent_by is null)),
 add constraint quote_response_pair check((response_date is null)=(response_channel is null));
grant update(sent_at,sent_by,response_date,response_channel) on valuzy_core.quote_versions to valuzy_app;

drop policy quote_decide on valuzy_core.quote_versions;
create policy quote_transition on valuzy_core.quote_versions for update to valuzy_app
 using(decision is null and (valuzy_core.quote_access('edit') or valuzy_core.quote_access('approve')))
 with check(case when decision is null then valuzy_core.quote_access('edit')
  and sent_by::text=current_setting('valuzy_core.business_actor',true)
 else valuzy_core.quote_access('approve') and decided_by::text=current_setting('valuzy_core.business_actor',true) end);

-- O pedido, a visita e o orçamento partilham o mesmo bloqueio por pedido.
create function valuzy_core.guard_quote_lifecycle() returns trigger language plpgsql
security invoker set search_path=pg_catalog as $$
declare
 latest_revision integer;
 today date:=(statement_timestamp() at time zone 'Europe/Lisbon')::date;
 validity date:=(new.document->>'validUntil')::date;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.request_id::text,10));
 select max(revision) into latest_revision from valuzy_core.quote_versions where request_id=new.request_id;
 if not exists(select 1 from valuzy_core.request_versions r where r.id=new.request_id
   and r.version=new.request_version and r.stage='quote' and not exists(
    select 1 from valuzy_core.request_versions n where n.id=r.id and n.version>r.version)) then
  raise exception 'quote_stale' using errcode='V0010';
 end if;
 if tg_op='INSERT' then
  if new.revision<>coalesce(latest_revision,0)+1 or exists(select 1 from valuzy_core.quote_versions
    where request_id=new.request_id and decision='accepted') then
   raise exception 'quote_stale' using errcode='V0010';
  end if;
  return new;
 end if;
 if new.revision is distinct from latest_revision or old.decision is not null then
  raise exception 'quote_stale' using errcode='V0010';
 end if;
 if validity is null or validity<today then
  raise exception 'quote_validity_required' using errcode='V0011';
 end if;
 if new.decision is null then
  if coalesce(btrim(new.document#>>'{company,name}'),'')='' then
   raise exception 'quote_company_required' using errcode='V0013';
  end if;
  if old.sent_at is not null or new.sent_at is null or new.sent_by is null or
    new.response_channel is not null or new.response_date is not null or new.evidence is not null or
    new.decided_by is not null or new.decided_at is not null then
   raise exception 'quote_stale' using errcode='V0010';
  end if;
  new.sent_at:=statement_timestamp();
 else
  if old.sent_at is null or new.sent_at is distinct from old.sent_at or new.sent_by is distinct from old.sent_by then
   raise exception 'quote_stale' using errcode='V0010';
  end if;
  if new.response_channel is null or new.response_date is null or new.response_date>today or
    new.response_date<(old.created_at at time zone 'Europe/Lisbon')::date then
   raise exception 'quote_response_date' using errcode='V0012';
  end if;
  new.decided_at:=statement_timestamp();
 end if;
 return new;
end $$;
create trigger check_quote_lifecycle before insert or update on valuzy_core.quote_versions
 for each row execute function valuzy_core.guard_quote_lifecycle();
revoke all on function valuzy_core.guard_quote_lifecycle() from public,anon,authenticated,service_role,valuzy_app;
commit;
