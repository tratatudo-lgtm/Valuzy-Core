-- Usado em modo pré-restauro pós-0023 e pós-restauro pós-0024.
-- Valida apenas as garantias de acesso esperadas em cada etapa.
begin;
set local role valuzy_app;
set local valuzy_core.business_actor='10000000-0000-4000-8000-000000000002';
do $$
begin
 if exists(select 1 from valuzy_core.work_order_sales) or exists(select 1 from valuzy_core.quote_versions) then
  raise exception 'Acesso comercial não bloqueado';
 end if;
end $$;
\if :restored
 do $$
 begin
  if exists(select 1 from valuzy_core.work_orders) or not exists(
   select 1 from valuzy_core.technical_work_order_rows('50000000-0000-4000-8000-000000000001',0) t
   where t.lines='[{"label":"Montagem","qty":"1","unit":"un"}]'::jsonb and t.contact='Receção'
  ) or not exists(select 1 from valuzy_core.technical_visit_rows(null,'40000000-0000-4000-8000-000000000001',0)
   where observations='Registo escrito depois da 0023') then
   raise exception 'Projeção técnica ou registo pós-migração incorreto';
  end if;
 end $$;
 set local valuzy_core.business_actor='10000000-0000-4000-8000-000000000001';
 do $$
 begin
  if not exists(select 1 from valuzy_core.work_orders w join valuzy_core.work_order_sales s on s.work_order_id=w.id
   where s.pricing->>'totalCents'='123' and w.snapshot->>'reference'='ORC-FICTICIO') then
   raise exception 'Gestão não vê a ordem aprovada após restauro';
  end if;
 end $$;
\else
 select valuzy_core.save_technical_visit('40000000-0000-4000-8000-000000000001',1,0,
  'Registo escrito depois da 0023','','','',false) as saved \gset
 \if :saved
 \else
  \echo Não foi gravada a ficha depois da 0023.
  select 1/0;
 \endif
\endif
commit;
