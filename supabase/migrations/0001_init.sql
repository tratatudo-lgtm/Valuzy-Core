-- Fase 0: identidade, tenancy e auditoria.
-- Aplicar com: psql "$DATABASE_URL" -f supabase/migrations/0001_init.sql

create extension if not exists pgcrypto;

create table if not exists tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tenants_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  password_hash text not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_status_valid check (status in ('active', 'disabled'))
);

create unique index if not exists users_email_lower_key on users (lower(email));

create table if not exists memberships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  user_id uuid not null references users (id) on delete cascade,
  role text not null,
  created_at timestamptz not null default now(),
  constraint memberships_role_valid check (role in ('owner', 'admin', 'commercial', 'technician', 'finance')),
  constraint memberships_tenant_user_key unique (tenant_id, user_id)
);

create index if not exists memberships_user_idx on memberships (user_id);

create table if not exists audit_log (
  id bigserial primary key,
  tenant_id uuid not null references tenants (id) on delete cascade,
  actor_user_id uuid references users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_tenant_created_idx on audit_log (tenant_id, created_at desc);

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tenants_set_updated_at on tenants;
create trigger tenants_set_updated_at
before update on tenants
for each row execute function set_updated_at();

drop trigger if exists users_set_updated_at on users;
create trigger users_set_updated_at
before update on users
for each row execute function set_updated_at();

-- Isolamento por tenant.
-- A API liga-se hoje com o papel dono do schema, que ignora RLS; estas politicas
-- ficam prontas para quando a API passar a usar um papel restrito.
create or replace function current_tenant_id()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('app.tenant_id', true), '')::uuid
$$;

alter table memberships enable row level security;
alter table audit_log enable row level security;

drop policy if exists memberships_tenant_isolation on memberships;
create policy memberships_tenant_isolation on memberships
  using (tenant_id = current_tenant_id())
  with check (tenant_id = current_tenant_id());

drop policy if exists audit_log_tenant_isolation on audit_log;
create policy audit_log_tenant_isolation on audit_log
  using (tenant_id = current_tenant_id())
  with check (tenant_id = current_tenant_id());
