// Selecionar no SQL apenas o que pode sair no JSON para o utilizador autenticado.
// A lista explícita de campos operacionais não herda novos campos da versão aprovada.
const global='valuzy_core.work_order_global_scope()';
export const summary=`w.id,w.request_id,w.request_version,w.quote_revision,w.client_id,w.approved_at,
 w.status,w.version,w.technician_id,u.name as technician_name,w.created_at,w.updated_at,
 w.snapshot->>'reference' as reference,w.snapshot->>'site' as site,w.snapshot->>'clientName' as client_name,
 case when ${global} then w.snapshot->'pricing' end as pricing`;

export const detail=`${summary},case when ${global} then w.snapshot->'lines' else coalesce((
 select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('label',line->'label','qty',line->'qty',
  'unit',line->'unit','reference',line->'reference')) order by n)
 from jsonb_array_elements(w.snapshot->'lines') with ordinality as entries(line,n)
 ),'[]'::jsonb) end as lines`;
