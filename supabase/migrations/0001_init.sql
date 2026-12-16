-- Fase 0: identidade, perfis e auditoria (single-tenant).
-- Aplicar com: psql "$DATABASE_URL" -f supabase/migrations/0001_init.sql

create table if not exists users (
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

create unique index if not exists users_email_lower_key on users (lower(email));

create table if not exists audit_log (
  id bigserial primary key,
  actor_user_id uuid references users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_created_idx on audit_log (created_at desc);

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_set_updated_at on users;
create trigger users_set_updated_at
before update on users
for each row execute function set_updated_at();
