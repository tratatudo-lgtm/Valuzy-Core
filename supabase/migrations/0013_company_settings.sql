begin;
create table valuzy_core.company_settings (
 id uuid primary key default gen_random_uuid(),
 singleton boolean not null default true unique check(singleton),
 profile jsonb not null check(jsonb_typeof(profile)='object'),
 version integer not null default 1 check(version>0),
 updated_by uuid not null references valuzy_core.users(id),
 updated_at timestamptz not null default now()
);
alter table valuzy_core.company_settings enable row level security;
revoke all on valuzy_core.company_settings from public,anon,authenticated,valuzy_app;
grant select,insert(profile,updated_by),update(profile,updated_by,updated_at,version)
 on valuzy_core.company_settings to valuzy_app;
create policy company_select on valuzy_core.company_settings for select to valuzy_app
using (exists(select 1 from valuzy_core.users u
 where u.id::text=current_setting('valuzy_core.business_actor',true)
 and u.status='active' and not u.must_change_password
 and u.role in ('owner','admin','developer')))
;
create policy company_insert on valuzy_core.company_settings for insert to valuzy_app

with check (updated_by::text=current_setting('valuzy_core.business_actor',true) and exists(select 1 from valuzy_core.users u
 where u.id::text=current_setting('valuzy_core.business_actor',true)
 and u.status='active' and not u.must_change_password
 and u.role in ('owner','admin')));
create policy company_update on valuzy_core.company_settings for update to valuzy_app
using (exists(select 1 from valuzy_core.users u
 where u.id::text=current_setting('valuzy_core.business_actor',true)
 and u.status='active' and not u.must_change_password
 and u.role in ('owner','admin')))
with check (updated_by::text=current_setting('valuzy_core.business_actor',true) and exists(select 1 from valuzy_core.users u
 where u.id::text=current_setting('valuzy_core.business_actor',true)
 and u.status='active' and not u.must_change_password
 and u.role in ('owner','admin')));
commit;