begin;
-- Apenas unidades para quem pode consultar o inventário.
create function valuzy_core.inventory_units() returns jsonb
language sql stable security definer set search_path = pg_catalog
as $$
 select s.profile->'units' from valuzy_core.company_settings s
 where exists (
  select 1 from valuzy_core.users u
  where u.id::text=current_setting('valuzy_core.business_actor',true)
    and u.status='active' and not u.must_change_password
    and (u.role in ('admin','owner','developer') or exists (
      select 1 from valuzy_core.user_permissions p
      where p.user_id=u.id and p.module='inventory' and p.can_view
    ))
 )
$$;
revoke all on function valuzy_core.inventory_units() from public,anon,authenticated,service_role;
grant execute on function valuzy_core.inventory_units() to valuzy_app;
commit;
