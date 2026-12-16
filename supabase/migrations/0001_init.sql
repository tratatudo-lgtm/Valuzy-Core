create schema if not exists valuzy_core;
revoke all on schema valuzy_core from public, anon, authenticated, service_role;
-- Fase 0: identidade, perfis e auditoria (single-tenant).
-- Aplicar com: psql "$DATABASE_URL" -f supabase/migrations/0001_init.sql

create table if not exists valuzy_core.users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  password_hash text not null,
  role text not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_role_valid check (role in ('owner', 'admin', 'commercial', 'technician', 'finance')),
  constraint users_status_valid check (status in ('active', 'disabled'))
);

create unique index if not exists users_email_lower_key on valuzy_core.users (lower(email));

create table if not exists valuzy_core.audit_log (
  id bigserial primary key,
  actor_user_id uuid references valuzy_core.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_created_idx on valuzy_core.audit_log (created_at desc);

create or replace function valuzy_core.set_updated_at()
returns trigger
language plpgsql set search_path = pg_catalog
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_set_updated_at on valuzy_core.users;
create trigger users_set_updated_at
before update on valuzy_core.users
for each row execute function valuzy_core.set_updated_at();
