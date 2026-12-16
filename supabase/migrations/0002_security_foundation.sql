begin;
alter table valuzy_core.users enable row level security;
alter table valuzy_core.audit_log enable row level security;
revoke all on valuzy_core.users, valuzy_core.audit_log from public, anon, authenticated, service_role;
revoke all on sequence valuzy_core.audit_log_id_seq from public, anon, authenticated, service_role;
create table valuzy_core.app_sessions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references valuzy_core.users(id) on delete cascade,
 token_hash text not null unique,
 expires_at timestamptz not null,
 revoked_at timestamptz,
 created_at timestamptz not null default now()
);
create index app_sessions_user_idx on valuzy_core.app_sessions(user_id);
alter table valuzy_core.app_sessions enable row level security;
revoke all on valuzy_core.app_sessions from public, anon, authenticated, service_role;
commit;
