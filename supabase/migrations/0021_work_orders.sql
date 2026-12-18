begin;
create table valuzy_core.work_orders (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null,
 request_version integer not null,
 quote_revision integer not null,
 client_id uuid not null,
 approved_at timestamptz not null,
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object'),
 technician_id uuid references valuzy_core.users(id),
 status text not null default 'pending' check(status in ('pending','assigned','in_progress','completed')),
 version integer not null default 1,
 created_by uuid not null references valuzy_core.users(id),
 updated_by uuid not null references valuzy_core.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(request_id,quote_revision),
 foreign key(request_id,quote_revision) references valuzy_core.quote_versions(request_id,revision),
 foreign key(request_id,request_version,client_id) references valuzy_core.request_versions(id,version,client_id),
 check((status='pending') = (technician_id is null))
);
create index work_orders_created on valuzy_core.work_orders(created_at desc,id desc);
alter table valuzy_core.work_orders enable row level security;
revoke all on valuzy_core.work_orders from public,anon,authenticated,service_role,valuzy_app;
grant select,insert(request_id,request_version,quote_revision,client_id,approved_at,snapshot,created_by,updated_by),
 update(technician_id,status,updated_by) on valuzy_core.work_orders to valuzy_app;

create function valuzy_core.work_order_access(act text) returns boolean language sql stable
security invoker set search_path=pg_catalog as $$
 select exists(select 1 from valuzy_core.users u left join valuzy_core.user_permissions p
  on p.user_id=u.id and p.module='work_orders'
  where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and act in ('view','create','edit')
  and (u.role in ('owner','admin','developer') or (p.can_view and
   case act when 'view' then true when 'create' then p.can_create when 'edit' then p.can_edit end)))
$$;
create function valuzy_core.work_order_assignee(candidate uuid) returns boolean language sql stable
security invoker set search_path=pg_catalog as $$
 select exists(select 1 from valuzy_core.users u where u.id=candidate and u.status='active'
  and (u.role in ('owner','admin','developer') or (u.role='technician' and exists(
   select 1 from valuzy_core.user_permissions p where p.user_id=u.id and p.module='work_orders' and p.can_view))))
$$;
revoke all on function valuzy_core.work_order_access(text),valuzy_core.work_order_assignee(uuid)
 from public,anon,authenticated,service_role;
grant execute on function valuzy_core.work_order_access(text),valuzy_core.work_order_assignee(uuid) to valuzy_app;
create policy work_order_read on valuzy_core.work_orders for select to valuzy_app
 using(valuzy_core.work_order_access('view'));
create policy work_order_add on valuzy_core.work_orders for insert to valuzy_app with check(
 valuzy_core.work_order_access('create') and valuzy_core.quote_access('view')
 and created_by::text=current_setting('valuzy_core.business_actor',true) and updated_by=created_by
 and exists(select 1 from valuzy_core.quote_versions q where q.request_id=work_orders.request_id
  and q.revision=work_orders.quote_revision and q.request_version=work_orders.request_version
  and q.decision='accepted' and q.decided_at=work_orders.approved_at));
create policy work_order_edit on valuzy_core.work_orders for update to valuzy_app
 using(valuzy_core.work_order_access('edit')) with check(
 valuzy_core.work_order_access('edit') and updated_by::text=current_setting('valuzy_core.business_actor',true));

create function valuzy_core.guard_work_order_update() returns trigger language plpgsql
security invoker set search_path=pg_catalog as $$
begin
 if new.technician_id is distinct from old.technician_id then
  if old.status not in ('pending','assigned','in_progress') or
   (old.status='pending' and new.status<>'assigned') or (old.status<>'pending' and new.status<>old.status) then
   raise exception 'work_order_transition' using errcode='V0021';
  end if;
  if not valuzy_core.work_order_assignee(new.technician_id) then
   raise exception 'work_order_assignee' using errcode='V0022';
  end if;
 elsif not ((old.status='assigned' and new.status='in_progress') or
            (old.status='in_progress' and new.status='completed')) then
  raise exception 'work_order_transition' using errcode='V0021';
 end if;
 if new.status='in_progress' and not valuzy_core.work_order_assignee(new.technician_id) then
  raise exception 'work_order_assignee' using errcode='V0022';
 end if;
 new.version:=old.version+1;
 new.updated_at:=statement_timestamp();
 return new;
end $$;
create trigger work_order_update before update on valuzy_core.work_orders
 for each row execute function valuzy_core.guard_work_order_update();

create function valuzy_core.audit_work_order() returns trigger language plpgsql
security invoker set search_path=pg_catalog as $$
declare event_action text;
begin
 if tg_op='INSERT' then event_action:='work_order_created';
 elsif new.technician_id is distinct from old.technician_id then event_action:='work_order_assigned';
 else event_action:='work_order_status_changed'; end if;
 insert into valuzy_core.audit_log(actor_user_id,action,entity,entity_id,metadata)
 values(new.updated_by,event_action,'work_order',new.id,jsonb_build_object(
  'request_id',new.request_id,'quote_revision',new.quote_revision,'version',new.version,
  'previous_status',case when tg_op='UPDATE' then old.status end,'status',new.status,
  'previous_technician_id',case when tg_op='UPDATE' then old.technician_id end,
  'technician_id',new.technician_id));
 return null;
end $$;
create trigger work_order_audit after insert or update on valuzy_core.work_orders
 for each row execute function valuzy_core.audit_work_order();
revoke all on function valuzy_core.guard_work_order_update(),valuzy_core.audit_work_order()
 from public,anon,authenticated,service_role,valuzy_app;
commit;
