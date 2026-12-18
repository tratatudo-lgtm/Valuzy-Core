begin;
create table valuzy_core.sage_records (
 kind text not null check(kind in ('C','F','I')),
 line_no integer not null check(line_no>0),
 source_page integer not null check(source_page>0),
 code text not null check(length(code)>0),
 fields jsonb not null check(jsonb_typeof(fields)='object' and fields ? 'name'),
 snapshot date not null default date '2026-04-15',
 primary key(snapshot,kind,line_no)
);
create index sage_code on valuzy_core.sage_records(kind,code);
alter table valuzy_core.sage_records enable row level security;
revoke all on valuzy_core.sage_records from public,anon,authenticated,service_role;
grant select on valuzy_core.sage_records to valuzy_app;
create policy sage_read on valuzy_core.sage_records for select to valuzy_app using (
 exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
 and u.role='developer' and u.status='active' and not u.must_change_password));
commit;
