begin;
create table valuzy_core.user_permissions (
  user_id uuid not null references valuzy_core.users(id) on delete cascade,
  module text not null check(module in ('requests','clients','leads','quotes','work_orders','calendar','inventory','invoices','accounts')),
  can_view boolean not null default false,
  can_create boolean not null default false,
  can_edit boolean not null default false,
  can_approve boolean not null default false,
  primary key(user_id,module),
  check (can_view or not (can_create or can_edit or can_approve))
);
alter table valuzy_core.user_permissions enable row level security;
revoke all on valuzy_core.user_permissions from public, anon, authenticated, service_role;
grant select on valuzy_core.user_permissions to valuzy_app;
grant insert(user_id,module,can_view,can_create,can_edit,can_approve) on valuzy_core.user_permissions to valuzy_app;
grant update(can_view,can_create,can_edit,can_approve) on valuzy_core.user_permissions to valuzy_app;
create policy valuzy_app_permissions_select on valuzy_core.user_permissions for select to valuzy_app
  using(exists(select 1 from valuzy_core.users u where u.id=user_permissions.user_id and u.role in ('commercial','technician','finance')));
create policy valuzy_app_permissions_insert on valuzy_core.user_permissions for insert to valuzy_app
  with check(exists(select 1 from valuzy_core.users u where u.id=user_permissions.user_id and u.role in ('commercial','technician','finance')));
create policy valuzy_app_permissions_update on valuzy_core.user_permissions for update to valuzy_app
  using(exists(select 1 from valuzy_core.users u where u.id=user_permissions.user_id and u.role in ('commercial','technician','finance')))
  with check(exists(select 1 from valuzy_core.users u where u.id=user_permissions.user_id and u.role in ('commercial','technician','finance')));
commit;
