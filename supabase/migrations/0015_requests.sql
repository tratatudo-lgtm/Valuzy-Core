begin;
create table valuzy_core.request_versions (
 id uuid not null default gen_random_uuid(),
 version integer not null default 1 check(version>0),
 previous integer generated always as (nullif(version-1,0)) stored,
 client_id uuid not null references valuzy_core.clients(id),
 contact varchar(160) not null check(btrim(contact)<>''),
 site varchar(300) not null check(btrim(site)<>''),
 description varchar(3000) not null check(btrim(description)<>''),
 notes varchar(4000) not null default '',
 assignee uuid not null references valuzy_core.users(id),
 stage text not null check(stage in ('new','visit','quote','cancelled')),
 next_step varchar(300) not null check(btrim(next_step)<>''),
 visit_date date,
 author uuid not null references valuzy_core.users(id),
 recorded_at timestamptz not null default now(),
 primary key(id,version),
 unique(id,version,client_id),
 foreign key(id,previous,client_id) references valuzy_core.request_versions(id,version,client_id),
 check(stage='visit' or visit_date is null)
);
alter table valuzy_core.request_versions enable row level security;
revoke all on valuzy_core.request_versions from public,anon,authenticated,service_role,valuzy_app;
grant select,insert(id,version,client_id,contact,site,description,notes,assignee,stage,next_step,visit_date,author)
 on valuzy_core.request_versions to valuzy_app;

create function valuzy_core.can_access_requests(action_name text) returns boolean
language sql stable security invoker set search_path=pg_catalog as $$
 select exists(select 1 from valuzy_core.users u
 left join valuzy_core.user_permissions p on p.user_id=u.id and p.module='requests'
 where u.id::text=current_setting('valuzy_core.business_actor',true)
 and u.status='active' and not u.must_change_password
 and action_name in ('view','create','edit')
 and (u.role in ('developer','admin','owner') or (p.can_view and
 case action_name when 'view' then true when 'create' then p.can_create else p.can_edit end)))
$$;
revoke all on function valuzy_core.can_access_requests(text) from public,anon,authenticated,service_role;
grant execute on function valuzy_core.can_access_requests(text) to valuzy_app;
create policy requests_read on valuzy_core.request_versions for select to valuzy_app
 using (valuzy_core.can_access_requests('view'));
create policy requests_write on valuzy_core.request_versions for insert to valuzy_app
 with check(author::text=current_setting('valuzy_core.business_actor',true)
 and exists(select 1 from valuzy_core.users u where u.id=assignee and u.status='active'
 and (u.role in ('developer','admin','owner') or exists(select 1 from valuzy_core.user_permissions p
 where p.user_id=u.id and p.module='requests' and p.can_view)))
 and case when version=1 then valuzy_core.can_access_requests('create')
 and exists(select 1 from valuzy_core.clients c where c.id=client_id and c.status='active')
 else valuzy_core.can_access_requests('edit') end);
commit;
