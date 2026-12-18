begin;
-- Para decisões internas, a validade limita a data da resposta, não a do registo.
-- A ordem envio/resposta/validade é verificada por quote_delivery_details (0019).
create or replace function valuzy_core.guard_quote_lifecycle() returns trigger language plpgsql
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
 if validity is null or (new.decision is null and validity<today) then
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
commit;
