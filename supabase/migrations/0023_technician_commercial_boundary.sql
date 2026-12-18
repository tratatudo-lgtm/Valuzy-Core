begin;

-- Valores do perfil não podem ser alargados pelas permissões individuais.
create function valuzy_core.actor_is_technician() returns boolean language sql stable
security invoker set search_path=pg_catalog as $$
 select exists(select 1 from valuzy_core.users u
  where u.id::text=current_setting('valuzy_core.business_actor',true) and u.role='technician')
$$;
revoke all on function valuzy_core.actor_is_technician() from public,anon,authenticated,service_role;
grant execute on function valuzy_core.actor_is_technician() to valuzy_app;

create or replace function valuzy_core.can_access_requests(action_name text) returns boolean
language sql stable security invoker set search_path=pg_catalog as $$
 select exists(select 1 from valuzy_core.users u
 left join valuzy_core.user_permissions p on p.user_id=u.id and p.module='requests'
 where u.id::text=current_setting('valuzy_core.business_actor',true)
 and u.status='active' and not u.must_change_password and u.role<>'technician'
 and action_name in ('view','create','edit')
 and (u.role in ('developer','admin','owner') or (p.can_view and
 case action_name when 'view' then true when 'create' then p.can_create else p.can_edit end)))
$$;

create or replace function valuzy_core.quote_access(act text) returns boolean
language sql stable security invoker set search_path=pg_catalog as $$
 select valuzy_core.can_access_requests('view') and exists(
  select 1 from valuzy_core.users u left join valuzy_core.user_permissions p
  on p.user_id=u.id and p.module='quotes'
  where u.id::text=current_setting('valuzy_core.business_actor',true) and u.role<>'technician'
  and (u.role in ('admin','owner','developer') or (p.can_view and
  case act when 'view' then true when 'create' then p.can_create when 'edit' then p.can_edit
  when 'approve' then p.can_approve else false end)))
$$;

create policy clients_technical_limit on valuzy_core.clients as restrictive for all to valuzy_app
 using(not valuzy_core.actor_is_technician()) with check(not valuzy_core.actor_is_technician());
create policy inventory_items_technical_limit on valuzy_core.inventory_items as restrictive for all to valuzy_app
 using(not valuzy_core.actor_is_technician()) with check(not valuzy_core.actor_is_technician());
create policy inventory_snapshots_technical_limit on valuzy_core.inventory_snapshots as restrictive for all to valuzy_app
 using(not valuzy_core.actor_is_technician()) with check(not valuzy_core.actor_is_technician());

create or replace function valuzy_core.inventory_units() returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
 select s.profile->'units' from valuzy_core.company_settings s
 where exists(select 1 from valuzy_core.users u
  where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and u.role<>'technician'
  and (u.role in ('admin','owner','developer') or exists(select 1 from valuzy_core.user_permissions p
   where p.user_id=u.id and p.module='inventory' and p.can_view)))
$$;

-- A projeção guarda apenas os campos operacionais explícitos. Não copia as notas
-- do pedido ou orçamento. A configuração original de venda fica noutra tabela.
create function valuzy_core.work_order_operational_snapshot(s jsonb) returns jsonb
language sql immutable strict security invoker set search_path=pg_catalog as $$
 select jsonb_build_object('reference',s->>'reference','site',s->>'site',
  'clientName',s->>'clientName','contact',s->>'contact','operationalNotes',s->>'operationalNotes',
  'lines',coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
   'label',l->>'label','qty',l->>'qty','unit',l->>'unit','reference',l->>'reference','item',l->>'item'
  )) order by n) from jsonb_array_elements(s->'lines') with ordinality as line(l,n)),'[]'::jsonb))
$$;
revoke all on function valuzy_core.work_order_operational_snapshot(jsonb) from public,anon,authenticated,service_role;
grant execute on function valuzy_core.work_order_operational_snapshot(jsonb) to valuzy_app;

create table valuzy_core.work_order_sales (
 work_order_id uuid primary key references valuzy_core.work_orders(id) on delete restrict,
 pricing jsonb not null check(jsonb_typeof(pricing)='object'),
 lines jsonb not null check(jsonb_typeof(lines)='array')
);
alter table valuzy_core.work_order_sales enable row level security;
revoke all on valuzy_core.work_order_sales from public,anon,authenticated,service_role,valuzy_app;
grant select,insert(work_order_id,pricing,lines) on valuzy_core.work_order_sales to valuzy_app;
create policy work_order_sales_read on valuzy_core.work_order_sales for select to valuzy_app using(
 valuzy_core.work_order_global_scope() and valuzy_core.work_order_access('view'));
create policy work_order_sales_add on valuzy_core.work_order_sales for insert to valuzy_app with check(
 valuzy_core.work_order_global_scope() and valuzy_core.work_order_access('create') and valuzy_core.quote_access('view')
 and exists(select 1 from valuzy_core.work_orders w where w.id=work_order_id
  and w.created_by::text=current_setting('valuzy_core.business_actor',true)));

-- Transferência sem recalcular preços, mudar versões ou criar eventos artificiais.
insert into valuzy_core.work_order_sales(work_order_id,pricing,lines)
 select id,snapshot->'pricing',snapshot->'lines' from valuzy_core.work_orders;
alter table valuzy_core.work_orders add constraint work_orders_require_sales
 foreign key(id) references valuzy_core.work_order_sales(work_order_id) deferrable initially deferred;
alter table valuzy_core.work_orders disable trigger work_order_update;
alter table valuzy_core.work_orders disable trigger work_order_audit;
update valuzy_core.work_orders w
 set snapshot=valuzy_core.work_order_operational_snapshot(w.snapshot||jsonb_build_object('contact',r.contact))
 from valuzy_core.request_versions r where r.id=w.request_id and r.version=w.request_version;
alter table valuzy_core.work_orders enable trigger work_order_audit;
alter table valuzy_core.work_orders enable trigger work_order_update;
alter table valuzy_core.work_orders add constraint work_orders_operational_snapshot
 check(snapshot=valuzy_core.work_order_operational_snapshot(snapshot));

-- Só a última contagem dos artigos que já constam na ordem do técnico. A
-- função não devolve valorização, nem aceita IDs de artigos vindos do cliente.
create function valuzy_core.work_order_stock(order_id uuid) returns jsonb
language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(jsonb_agg(jsonb_build_object('reference',items.reference,'qty',s.quantity::text,
  'unit',s.unit,'asOf',s.as_of::text) order by items.reference,items.item),'[]'::jsonb)
 from valuzy_core.work_orders w
 cross join lateral (select distinct l->>'item' as item,l->>'reference' as reference
  from jsonb_array_elements(w.snapshot->'lines') l
  where l->>'item' is not null and l->>'reference' is not null) items
 join lateral (select rec.quantity,rec.unit,rec.as_of from valuzy_core.inventory_snapshots rec
  where rec.item_id=items.item::uuid order by rec.as_of desc,rec.created_at desc,rec.id desc limit 1) s on true
 where w.id=order_id and w.status in ('assigned','in_progress')
 and w.technician_id::text=current_setting('valuzy_core.business_actor',true)
 and valuzy_core.actor_is_technician() and valuzy_core.work_order_access('view')
$$;
revoke all on function valuzy_core.work_order_stock(uuid) from public,anon,authenticated,service_role;
grant execute on function valuzy_core.work_order_stock(uuid) to valuzy_app;

-- A Agenda geral continua separada. A visita técnica tem registo próprio e
-- nunca copia o resultado anterior nem a descrição/notas livres do pedido.
create table valuzy_core.visit_technical_reports (
 visit_id uuid primary key references valuzy_core.visits(id) on delete restrict,
 observations varchar(2000) not null, measurements varchar(2000) not null,
 materials varchar(2000) not null, outcome varchar(2000) not null,
 version integer not null check(version>0),
 updated_by uuid not null references valuzy_core.users(id), updated_at timestamptz not null default now()
);
alter table valuzy_core.visit_technical_reports enable row level security;
revoke all on valuzy_core.visit_technical_reports from public,anon,authenticated,service_role,valuzy_app;
grant select on valuzy_core.visit_technical_reports to valuzy_app;
create policy visit_technical_reports_management on valuzy_core.visit_technical_reports for select to valuzy_app
 using(valuzy_core.calendar_access('view'));

create function valuzy_core.visit_assignee(candidate uuid) returns boolean language sql stable
security invoker set search_path=pg_catalog as $$
 select exists(select 1 from valuzy_core.users u where u.id=candidate and u.status='active'
  and (u.role in ('owner','admin','developer') or (u.role='technician' and exists(
   select 1 from valuzy_core.user_permissions p where p.user_id=u.id and p.module='calendar' and p.can_view))))
$$;
revoke all on function valuzy_core.visit_assignee(uuid) from public,anon,authenticated,service_role;
grant execute on function valuzy_core.visit_assignee(uuid) to valuzy_app;

create or replace function valuzy_core.check_visit() returns trigger language plpgsql
security invoker set search_path=pg_catalog as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.request_id::text,10));
 if tg_op='UPDATE' then new.version:=old.version+1; new.updated_at:=now(); end if;
 if new.status='scheduled' then
  if not exists(select 1 from valuzy_core.request_versions r where r.id=new.request_id
    and r.version=new.request_version and r.stage='visit' and not exists(
      select 1 from valuzy_core.request_versions n where n.id=r.id and n.version>r.version)) then
   raise exception 'request_changed' using errcode='V0002';
  end if;
  if not valuzy_core.visit_assignee(new.technician) then raise exception 'technician_invalid' using errcode='V0003'; end if;
  if new.starts_at<=now() then raise exception 'past' using errcode='V0004'; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.technician::text,11));
  if exists(select 1 from valuzy_core.visits v where v.technician=new.technician
    and v.status='scheduled' and v.id<>new.id
    and v.starts_at<new.starts_at+new.minutes*interval '1 minute'
    and new.starts_at<v.starts_at+v.minutes*interval '1 minute') then
   raise exception 'overlap' using errcode='V0005';
  end if;
 elsif new.status='done' and new.starts_at>now() then raise exception 'future' using errcode='V0006';
 end if;
 return new;
end $$;

create function valuzy_core.technical_visit_access(act text) returns boolean language sql stable
security invoker set search_path=pg_catalog as $$
 select exists(select 1 from valuzy_core.users u join valuzy_core.user_permissions p on p.user_id=u.id
  where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.role='technician' and u.status='active' and not u.must_change_password
  and p.module='calendar' and p.can_view and (act='view' or (act='edit' and p.can_edit)))
$$;
revoke all on function valuzy_core.technical_visit_access(text) from public,anon,authenticated,service_role,valuzy_app;

-- Devolve uma projeção determinada pelo servidor. Não há acesso direto às
-- tabelas de pedidos, visitas ou clientes para esta identidade operacional.
create function valuzy_core.technical_visit_rows(start_day date, visit_filter uuid, skip integer)
returns table(id uuid, "date" text, "time" text, minutes integer, status text, started boolean,
 version integer, site text, contact text, client text, observations text, measurements text,
 materials text, outcome text, report_version integer)
language sql stable security definer set search_path=pg_catalog as $$
 select v.id,to_char(v.starts_at at time zone 'Europe/Lisbon','YYYY-MM-DD'),
  to_char(v.starts_at at time zone 'Europe/Lisbon','HH24:MI'),v.minutes,v.status,v.starts_at<=now(),
  v.version,r.site,r.contact,c.name,
  case when visit_filter is not null then t.observations end,case when visit_filter is not null then t.measurements end,
  case when visit_filter is not null then t.materials end,case when visit_filter is not null then t.outcome end,coalesce(t.version,0)
 from valuzy_core.visits v join valuzy_core.request_versions r on r.id=v.request_id and r.version=v.request_version
 join valuzy_core.clients c on c.id=r.client_id
 left join valuzy_core.visit_technical_reports t on t.visit_id=v.id
 where valuzy_core.technical_visit_access('view')
  and v.technician::text=current_setting('valuzy_core.business_actor',true)
  and ((visit_filter is null and v.starts_at>=(start_day::timestamp at time zone 'Europe/Lisbon')) or v.id=visit_filter)
 order by v.starts_at,v.id limit 21 offset greatest(0,least(skip,199980))
$$;
revoke all on function valuzy_core.technical_visit_rows(date,uuid,integer) from public,anon,authenticated,service_role;
grant execute on function valuzy_core.technical_visit_rows(date,uuid,integer) to valuzy_app;

-- Registo e conclusão são atómicos. Locks e versões cobrem reatribuição,
-- remarcação e gravações concorrentes sem dar escrita na tabela geral.
create function valuzy_core.save_technical_visit(visit_key uuid, visit_version integer, report_version integer,
 notes text, measurements text, materials text, outcome text, finish boolean) returns boolean
language plpgsql security definer set search_path=pg_catalog as $$
declare
 actor uuid:=nullif(current_setting('valuzy_core.business_actor',true),'')::uuid;
 target valuzy_core.visits%rowtype;
 version_seen integer;
begin
 if not valuzy_core.technical_visit_access('edit') then raise exception 'visit_denied' using errcode='42501'; end if;
 select v.* into target from valuzy_core.visits v where v.id=visit_key and v.technician=actor for update;
 if not found then return false; end if;
 select t.version into version_seen from valuzy_core.visit_technical_reports t where t.visit_id=visit_key;
 if target.status<>'scheduled' or target.version is distinct from visit_version
  or coalesce(version_seen,0) is distinct from report_version then
  raise exception 'visit_stale' using errcode='V0023';
 end if;
 if finish and target.starts_at>now() then raise exception 'future' using errcode='V0006'; end if;
 if finish and (outcome is null or btrim(outcome)='') then raise exception 'visit_outcome' using errcode='V0024'; end if;
 insert into valuzy_core.visit_technical_reports as t(visit_id,observations,measurements,materials,outcome,version,updated_by)
  values(visit_key,btrim(notes),btrim(measurements),btrim(materials),btrim(outcome),1,actor)
  on conflict(visit_id) do update set observations=excluded.observations,measurements=excluded.measurements,
   materials=excluded.materials,outcome=excluded.outcome,version=t.version+1,updated_by=actor,updated_at=now();
 if finish then
  update valuzy_core.visits set status='done',result='Consultar a ficha técnica da visita.',updated_by=actor where id=visit_key;
 end if;
 insert into valuzy_core.audit_log(actor_user_id,action,entity,entity_id)
  values(actor,case when finish then 'visit_done' else 'visit_technical_saved' end,'visit',visit_key);
 return true;
end $$;
revoke all on function valuzy_core.save_technical_visit(uuid,integer,integer,text,text,text,text,boolean)
 from public,anon,authenticated,service_role;
grant execute on function valuzy_core.save_technical_visit(uuid,integer,integer,text,text,text,text,boolean) to valuzy_app;

commit;
