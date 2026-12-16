begin;
create table valuzy_core.clients (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(name) between 2 and 160),
 kind text not null check(kind in ('person','company')),
 nif text, email text, phone text, address text, postal_code text, city text,
 country text not null default 'PT' check(country ~ '^[A-Z]{2}$'),
 origin text not null check(origin in ('phone','email','whatsapp','public','referral','other')),
 status text not null default 'active' check(status in ('active','archived')),
 version integer not null default 1 check(version>0),
 created_by uuid not null references valuzy_core.users(id),
 updated_by uuid not null references valuzy_core.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(nif is null or (length(nif) between 1 and 32 and nif ~ '^[A-Z0-9-]+$')),
 check(country<>'PT' or nif is null or nif ~ '^[0-9]{9}$')
);
create unique index clients_nif_key on valuzy_core.clients(country,nif) where nif is not null;
create index clients_name_idx on valuzy_core.clients(lower(name),id);
alter table valuzy_core.clients enable row level security;
revoke all on valuzy_core.clients from public,anon,authenticated,service_role;
grant select on valuzy_core.clients to valuzy_app;
grant insert(name,kind,nif,email,phone,address,postal_code,city,country,origin,created_by,updated_by) on valuzy_core.clients to valuzy_app;
grant update(name,kind,nif,email,phone,address,postal_code,city,country,origin,status,version,updated_by,updated_at) on valuzy_core.clients to valuzy_app;
create function valuzy_core.can_access_clients(requested text) returns boolean language sql stable security invoker set search_path=pg_catalog as $$
 select exists(select 1 from valuzy_core.users u left join valuzy_core.user_permissions p on p.user_id=u.id and p.module='clients'
 where u.id::text=current_setting('valuzy_core.business_actor',true) and u.status='active' and not u.must_change_password
 and requested in ('view','create','edit')
 and (u.role in ('developer','admin','owner') or (p.can_view and case requested when 'view' then true when 'create' then p.can_create when 'edit' then p.can_edit else false end)));
$$;
revoke all on function valuzy_core.can_access_clients(text) from public,anon,authenticated,service_role;
grant execute on function valuzy_core.can_access_clients(text) to valuzy_app;
create policy clients_select on valuzy_core.clients for select to valuzy_app using(valuzy_core.can_access_clients('view'));
create policy clients_insert on valuzy_core.clients for insert to valuzy_app with check(
 valuzy_core.can_access_clients('create') and created_by::text=current_setting('valuzy_core.business_actor',true)
 and updated_by=created_by and status='active' and version=1);
create policy clients_update on valuzy_core.clients for update to valuzy_app using(valuzy_core.can_access_clients('edit'))
 with check(valuzy_core.can_access_clients('edit') and updated_by::text=current_setting('valuzy_core.business_actor',true));
alter policy valuzy_app_audit_select on valuzy_core.audit_log using(exists(
 select 1 from valuzy_core.users viewer where viewer.id::text=current_setting('valuzy_core.audit_actor',true)
 and viewer.status='active' and not viewer.must_change_password and (
 viewer.role='developer' or (viewer.role='admin' and (audit_log.entity='client' or
 (audit_log.entity='user' and exists(select 1 from valuzy_core.users target where target.id::text=audit_log.entity_id
 and (target.id=viewer.id or target.role in ('commercial','technician','finance')))))))));
commit;
