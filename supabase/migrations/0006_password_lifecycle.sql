begin;
alter table valuzy_core.users add column must_change_password boolean not null default false,
  add column reset_digest text, add column reset_expires_at timestamptz;
alter table valuzy_core.users alter column must_change_password set default true;
create unique index users_reset_digest_key on valuzy_core.users(reset_digest) where reset_digest is not null;
grant update(password_hash,must_change_password,reset_digest,reset_expires_at) on valuzy_core.users to valuzy_app;
create policy valuzy_app_users_own_password on valuzy_core.users for update to valuzy_app
  using (id::text = current_setting('valuzy_core.password_user', true))
  with check (id::text = current_setting('valuzy_core.password_user', true));
commit;
