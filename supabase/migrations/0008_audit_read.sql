begin;
grant select on valuzy_core.audit_log to valuzy_app;
create policy valuzy_app_audit_select on valuzy_core.audit_log for select to valuzy_app
  using(exists(
    select 1 from valuzy_core.users viewer
    where viewer.id::text = current_setting('valuzy_core.audit_actor',true)
      and viewer.status='active' and not viewer.must_change_password
      and (
        viewer.role='developer'
        or (viewer.role='admin' and audit_log.entity='user' and exists(
          select 1 from valuzy_core.users target
          where target.id::text=audit_log.entity_id
            and (target.id=viewer.id or target.role in ('commercial','technician','finance'))
        ))
      )
  ));
create index if not exists audit_log_action_id_idx on valuzy_core.audit_log(action,id desc);
commit;
