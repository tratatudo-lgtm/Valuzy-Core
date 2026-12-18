begin;
alter table valuzy_core.quote_versions add column sent_date date;
grant update(sent_date) on valuzy_core.quote_versions to valuzy_app;

-- Só dados comerciais destinados a constar no documento, sem expor a ficha completa.
create or replace function valuzy_core.quote_defaults() returns jsonb language sql stable
security definer set search_path=pg_catalog as $$
 select jsonb_build_object('rates',profile->'rates','prefix',profile->>'quote',
 'name',profile->>'name','nif',profile->>'nif','country',profile->>'country',
 'email',profile->>'email','phone',profile->>'phone')
 from valuzy_core.company_settings where valuzy_core.quote_access('view')
$$;

create function valuzy_core.quote_company_ready(company jsonb) returns boolean
language sql immutable security invoker set search_path=pg_catalog as $$
 select name<>'' and case when country='PT' then nif ~ '^[0-9]{9}$'
                         else nif ~ '^[[:alnum:]][[:alnum:]. /-]{1,31}$' end
 and (email<>'' or phone<>'')
 and (email='' or email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')
 and (phone='' or (phone ~ '^\+?[0-9(][0-9(). -]+$'
    and length(regexp_replace(phone,'[^0-9]','','g')) between 6 and 15))
 from (select coalesce(btrim(company->>'name'),'') as name,coalesce(btrim(company->>'nif'),'') as nif,
  coalesce(company->>'country','PT') as country,coalesce(btrim(company->>'email'),'') as email,
  coalesce(btrim(company->>'phone'),'') as phone) fields
$$;
revoke all on function valuzy_core.quote_company_ready(jsonb) from public,anon,authenticated,service_role;
grant execute on function valuzy_core.quote_company_ready(jsonb) to valuzy_app;

-- Corre depois de check_quote_lifecycle, que valida a revisão, permissões e validade.
create function valuzy_core.guard_quote_delivery() returns trigger language plpgsql
security invoker set search_path=pg_catalog as $$
declare
 today date:=(statement_timestamp() at time zone 'Europe/Lisbon')::date;
 created_date date:=(old.created_at at time zone 'Europe/Lisbon')::date;
 validity date:=(old.document->>'validUntil')::date;
begin
 if new.decision is null then
  if new.sent_date is null or new.sent_date<created_date or new.sent_date>today or new.sent_date>validity then
   raise exception 'quote_send_date' using errcode='V0014';
  end if;
  if not valuzy_core.quote_company_ready(old.document->'company') then
   raise exception 'quote_company_required' using errcode='V0013';
  end if;
 else
  if new.sent_date is distinct from old.sent_date then
   raise exception 'quote_stale' using errcode='V0010';
  end if;
  if new.response_date<coalesce(old.sent_date,(old.sent_at at time zone 'Europe/Lisbon')::date)
     or new.response_date>validity then
   raise exception 'quote_response_order' using errcode='V0015';
  end if;
 end if;
 return new;
end $$;
create trigger quote_delivery_details before update on valuzy_core.quote_versions
 for each row execute function valuzy_core.guard_quote_delivery();
revoke all on function valuzy_core.guard_quote_delivery() from public,anon,authenticated,service_role,valuzy_app;
commit;
