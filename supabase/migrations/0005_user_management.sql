begin;
grant insert (name,email,role,password_hash) on valuzy_core.users to valuzy_app;
grant update (status) on valuzy_core.users to valuzy_app;
create policy valuzy_app_users_insert on valuzy_core.users for insert to valuzy_app
  with check (role in ('admin','commercial','technician','finance') and status='active');
create policy valuzy_app_users_status on valuzy_core.users for update to valuzy_app
  using (role in ('admin','commercial','technician','finance'))
  with check (role in ('admin','commercial','technician','finance'));
commit;
