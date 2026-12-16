begin;
-- Handle the original migration and the equivalent live constraint.
alter table valuzy_core.users
  drop constraint if exists users_role_valid,
  drop constraint if exists users_role_check;
alter table valuzy_core.users
  add constraint users_role_valid
  check (role in ('owner', 'admin', 'developer', 'commercial', 'technician', 'finance'));
commit;
