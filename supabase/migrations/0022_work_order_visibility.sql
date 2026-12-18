begin;

-- A permissão de módulo continua obrigatória; o perfil delimita o seu alcance.
create function valuzy_core.work_order_global_scope() returns boolean language sql stable
security invoker set search_path=pg_catalog as $$
 select exists(select 1 from valuzy_core.users u
  where u.id=nullif(current_setting('valuzy_core.business_actor',true),'')::uuid
  and u.status='active' and not u.must_change_password and u.role<>'technician')
$$;
revoke all on function valuzy_core.work_order_global_scope() from public,anon,authenticated,service_role;
grant execute on function valuzy_core.work_order_global_scope() to valuzy_app;

create index work_orders_technician_created on valuzy_core.work_orders(technician_id,created_at desc,id desc)
 where technician_id is not null;

alter policy work_order_read on valuzy_core.work_orders using(
 valuzy_core.work_order_access('view') and (valuzy_core.work_order_global_scope()
  or technician_id=nullif(current_setting('valuzy_core.business_actor',true),'')::uuid));
alter policy work_order_add on valuzy_core.work_orders with check(
 valuzy_core.work_order_global_scope() and valuzy_core.work_order_access('create') and valuzy_core.quote_access('view')
 and created_by::text=current_setting('valuzy_core.business_actor',true) and updated_by=created_by
 and exists(select 1 from valuzy_core.quote_versions q where q.request_id=work_orders.request_id
  and q.revision=work_orders.quote_revision and q.request_version=work_orders.request_version
  and q.decision='accepted' and q.decided_at=work_orders.approved_at));
alter policy work_order_edit on valuzy_core.work_orders using(
 valuzy_core.work_order_access('edit') and (valuzy_core.work_order_global_scope()
  or technician_id=nullif(current_setting('valuzy_core.business_actor',true),'')::uuid)) with check(
 valuzy_core.work_order_access('edit') and updated_by::text=current_setting('valuzy_core.business_actor',true)
 and (valuzy_core.work_order_global_scope() or technician_id=nullif(current_setting('valuzy_core.business_actor',true),'')::uuid));

-- Mantém o mesmo predicado também para alterações feitas diretamente pela role da API.
create function valuzy_core.guard_work_order_assignment_scope() returns trigger language plpgsql
security invoker set search_path=pg_catalog as $$
begin
 if current_user='valuzy_app' and new.technician_id is distinct from old.technician_id and not valuzy_core.work_order_global_scope() then
  raise exception 'work_order_assignment_denied' using errcode='42501';
 end if;
 return new;
end $$;
revoke all on function valuzy_core.guard_work_order_assignment_scope() from public,anon,authenticated,service_role;
create trigger work_order_assignment_scope before update of technician_id on valuzy_core.work_orders
 for each row execute function valuzy_core.guard_work_order_assignment_scope();

commit;
