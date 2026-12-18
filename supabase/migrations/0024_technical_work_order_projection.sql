begin;

-- A tabela conserva o histórico da aprovação, mas o Técnico não a lê nem
-- escreve diretamente, mesmo quando é o responsável pela ordem.
create policy work_order_technical_boundary on valuzy_core.work_orders as restrictive for all to valuzy_app
 using(valuzy_core.work_order_global_scope()) with check(valuzy_core.work_order_global_scope());

create function valuzy_core.technical_work_order_rows(order_key uuid, skip integer)
returns table(id uuid,status text,version integer,technician_name text,site text,client_name text,
 contact text,operational_notes text,lines jsonb,stock jsonb)
language sql stable security definer set search_path=pg_catalog as $$
 select w.id,w.status,w.version,u.name,w.snapshot->>'site',w.snapshot->>'clientName',
  case when order_key is not null then w.snapshot->>'contact' end,
  case when order_key is not null then w.snapshot->>'operationalNotes' end,
  case when order_key is not null then coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
   'label',l->>'label','qty',l->>'qty','unit',l->>'unit','reference',l->>'reference'
  )) order by n) from jsonb_array_elements(w.snapshot->'lines') with ordinality as entry(l,n)),'[]'::jsonb) end,
  case when order_key is not null then valuzy_core.work_order_stock(w.id) end
 from valuzy_core.work_orders w join valuzy_core.users u on u.id=w.technician_id
 where valuzy_core.actor_is_technician() and valuzy_core.work_order_access('view')
  and w.technician_id=nullif(current_setting('valuzy_core.business_actor',true),'')::uuid
  and (order_key is null or w.id=order_key)
 order by w.created_at desc,w.id desc limit 21 offset greatest(0,least(skip,199980))
$$;

-- A atribuição e a versão são verificadas na própria instrução de escrita.
-- Os triggers existentes continuam a validar transições, versões e auditoria.
create function valuzy_core.advance_technical_work_order(order_key uuid, order_version integer, next_status text)
returns table(id uuid,version integer)
language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=nullif(current_setting('valuzy_core.business_actor',true),'')::uuid;
begin
 if not valuzy_core.actor_is_technician() or not valuzy_core.work_order_access('edit') then
  raise exception 'work_order_denied' using errcode='42501';
 end if;
 if next_status is null or next_status not in ('in_progress','completed') then
  raise exception 'work_order_transition' using errcode='V0021';
 end if;
 return query update valuzy_core.work_orders w set status=next_status,updated_by=actor
  where w.id=order_key and w.technician_id=actor and w.version=order_version returning w.id,w.version;
end $$;

revoke all on function valuzy_core.technical_work_order_rows(uuid,integer),
 valuzy_core.advance_technical_work_order(uuid,integer,text) from public,anon,authenticated,service_role;
grant execute on function valuzy_core.technical_work_order_rows(uuid,integer),
 valuzy_core.advance_technical_work_order(uuid,integer,text) to valuzy_app;

commit;
