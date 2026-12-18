begin;
create table valuzy_core.visits (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null,
 request_version integer not null,
 foreign key(request_id,request_version) references valuzy_core.request_versions(id,version),
 technician uuid not null references valuzy_core.users(id),
 starts_at timestamptz not null,
 minutes integer not null check(minutes between 15 and 480 and minutes%15=0),
 status text not null default 'scheduled' check(status in ('scheduled','cancelled','done')),
 result varchar(2000) not null default '',
 version integer not null default 1,
 updated_by uuid not null references valuzy_core.users(id),
 updated_at timestamptz not null default now(),
 check(status='scheduled' or btrim(result)<>'')
);
create unique index visits_pending on valuzy_core.visits(request_id) where status='scheduled';
create index visits_time on valuzy_core.visits(starts_at);
create index visits_tech on valuzy_core.visits(technician,starts_at) where status='scheduled';
alter table valuzy_core.visits enable row level security;
revoke all on valuzy_core.visits from public,anon,authenticated,service_role,valuzy_app;
grant select,insert(request_id,request_version,technician,starts_at,minutes,updated_by),
 update(technician,starts_at,minutes,status,result,updated_by) on valuzy_core.visits to valuzy_app;

create function valuzy_core.calendar_access(act text) returns boolean language sql stable
security invoker set search_path=pg_catalog as $$
 select valuzy_core.can_access_requests('view') and exists(
 select 1 from valuzy_core.users u left join valuzy_core.user_permissions p
 on p.user_id=u.id and p.module='calendar'
 where u.id::text=current_setting('valuzy_core.business_actor',true)
 and (u.role in ('admin','owner','developer') or (p.can_view and
 case act when 'view' then true when 'create' then p.can_create when 'edit' then p.can_edit else false end)))
$$;
revoke all on function valuzy_core.calendar_access(text) from public,anon,authenticated,service_role;
grant execute on function valuzy_core.calendar_access(text) to valuzy_app;
create policy visits_view on valuzy_core.visits for select to valuzy_app using(valuzy_core.calendar_access('view'));
create policy visits_add on valuzy_core.visits for insert to valuzy_app with check(
 valuzy_core.calendar_access('create') and updated_by::text=current_setting('valuzy_core.business_actor',true));
create policy visits_edit on valuzy_core.visits for update to valuzy_app using(
 valuzy_core.calendar_access('edit') and status='scheduled')
 with check(valuzy_core.calendar_access('edit') and updated_by::text=current_setting('valuzy_core.business_actor',true));

-- As duas operações usam o mesmo bloqueio por pedido.
create function valuzy_core.guard_request_visit() returns trigger language plpgsql
security definer set search_path=pg_catalog as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.id::text,10));
 if exists(select 1 from valuzy_core.visits where request_id=new.id and status='scheduled') then
  raise exception 'visit_active' using errcode='V0001';
 end if;
 return new;
end $$;
create trigger check_request_visit before insert on valuzy_core.request_versions
 for each row execute function valuzy_core.guard_request_visit();

create function valuzy_core.check_visit() returns trigger language plpgsql
security invoker set search_path=pg_catalog as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.request_id::text,10));
 if tg_op='UPDATE' then
  new.version:=old.version+1;
  new.updated_at:=now();
 end if;
 if new.status='scheduled' then
  if not exists(select 1 from valuzy_core.request_versions r where r.id=new.request_id
    and r.version=new.request_version and r.stage='visit' and not exists(
      select 1 from valuzy_core.request_versions n where n.id=r.id and n.version>r.version)) then
   raise exception 'request_changed' using errcode='V0002';
  end if;
  if not exists(select 1 from valuzy_core.users u where u.id=new.technician and u.status='active'
   and (u.role in ('owner','admin','developer') or (u.role='technician' and
   (select count(*) from valuzy_core.user_permissions p where p.user_id=u.id
    and p.module in ('calendar','requests') and p.can_view)=2))) then
   raise exception 'technician_invalid' using errcode='V0003';
  end if;
  if new.starts_at<=now() then raise exception 'past' using errcode='V0004'; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.technician::text,11));
  if exists(select 1 from valuzy_core.visits v where v.technician=new.technician
    and v.status='scheduled' and v.id<>new.id
    and v.starts_at<new.starts_at+new.minutes*interval '1 minute'
    and new.starts_at<v.starts_at+v.minutes*interval '1 minute') then
   raise exception 'overlap' using errcode='V0005';
  end if;
 elsif new.status='done' and new.starts_at>now() then
  raise exception 'future' using errcode='V0006';
 end if;
 return new;
end $$;
create trigger check_visit before insert or update on valuzy_core.visits
 for each row execute function valuzy_core.check_visit();
revoke all on function valuzy_core.guard_request_visit(),valuzy_core.check_visit()
 from public,anon,authenticated,service_role,valuzy_app;
commit;
