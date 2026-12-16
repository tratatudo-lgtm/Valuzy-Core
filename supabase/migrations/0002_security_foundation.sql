begin;
alter table public.users enable row level security;
alter table public.audit_log enable row level security;
revoke all on public.users, public.audit_log from public, anon, authenticated;
revoke all on sequence public.audit_log_id_seq from public, anon, authenticated;
create table public.app_sessions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.users(id) on delete cascade,
 token_hash text not null unique,
 expires_at timestamptz not null,
 revoked_at timestamptz,
 created_at timestamptz not null default now()
);
create index app_sessions_user_idx on public.app_sessions(user_id);
alter table public.app_sessions enable row level security;
revoke all on public.app_sessions from public, anon, authenticated;
commit;
