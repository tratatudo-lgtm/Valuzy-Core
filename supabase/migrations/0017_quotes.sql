begin;
create table valuzy_core.quote_versions (
 request_id uuid not null, request_version integer not null,
 foreign key(request_id,request_version) references valuzy_core.request_versions(id,version),
 revision integer not null check(revision>0),
 primary key(request_id,revision),
 document jsonb not null check(jsonb_typeof(document)='object'),
 author uuid not null references valuzy_core.users(id),
 created_at timestamptz not null default now(),
 decision text check(decision in ('accepted','declined')),
 evidence varchar(1000), decided_by uuid references valuzy_core.users(id), decided_at timestamptz,
 check(decision is null or (evidence is not null and length(btrim(evidence))>=5
 and decided_by is not null and decided_at is not null))
);
create unique index quote_one_accepted on valuzy_core.quote_versions(request_id) where decision='accepted';
alter table valuzy_core.quote_versions enable row level security;
revoke all on valuzy_core.quote_versions from public,anon,authenticated,service_role,valuzy_app;
grant select,insert(request_id,request_version,revision,document,author),
 update(decision,evidence,decided_by,decided_at) on valuzy_core.quote_versions to valuzy_app;

create function valuzy_core.quote_access(act text) returns boolean language sql stable
security invoker set search_path=pg_catalog as $$
 select valuzy_core.can_access_requests('view') and exists(
 select 1 from valuzy_core.users u left join valuzy_core.user_permissions p
 on p.user_id=u.id and p.module='quotes'
 where u.id::text=current_setting('valuzy_core.business_actor',true)
 and (u.role in ('admin','owner','developer') or (p.can_view and
 case act when 'view' then true when 'create' then p.can_create when 'edit' then p.can_edit
 when 'approve' then p.can_approve else false end)))
$$;
revoke all on function valuzy_core.quote_access(text) from public,anon,authenticated,service_role;
grant execute on function valuzy_core.quote_access(text) to valuzy_app;
create policy quote_read on valuzy_core.quote_versions for select to valuzy_app using(valuzy_core.quote_access('view'));
create policy quote_add on valuzy_core.quote_versions for insert to valuzy_app with check(
 valuzy_core.quote_access(case when revision=1 then 'create' else 'edit' end)
 and author::text=current_setting('valuzy_core.business_actor',true));
create policy quote_decide on valuzy_core.quote_versions for update to valuzy_app using(
 valuzy_core.quote_access('approve') and decision is null)
 with check(valuzy_core.quote_access('approve') and decision is not null
 and decided_by::text=current_setting('valuzy_core.business_actor',true));

create function valuzy_core.quote_defaults() returns jsonb language sql stable
security definer set search_path=pg_catalog as $$
 select jsonb_build_object('rates',profile->'rates','prefix',profile->>'quote',
 'name',profile->>'name','nif',profile->>'nif','email',profile->>'email','phone',profile->>'phone')
 from valuzy_core.company_settings where valuzy_core.quote_access('view')
$$;
revoke all on function valuzy_core.quote_defaults() from public,anon,authenticated,service_role;
grant execute on function valuzy_core.quote_defaults() to valuzy_app;
commit;
