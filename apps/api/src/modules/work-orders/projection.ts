// O snapshot da ordem só contém campos operacionais; a RLS controla a tabela de vendas.
export const joinSales='left join valuzy_core.work_order_sales sale on sale.work_order_id=w.id';
export const summary=`w.id,w.request_id,w.request_version,w.quote_revision,w.client_id,w.approved_at,
 w.status,w.version,w.technician_id,u.name as technician_name,w.created_at,w.updated_at,
 case when sale.work_order_id is not null then w.snapshot->>'reference' end as reference,
 w.snapshot->>'site' as site,w.snapshot->>'clientName' as client_name,sale.pricing`;

export const detail=`${summary},w.snapshot->>'contact' as contact,
 w.snapshot->>'operationalNotes' as operational_notes,valuzy_core.work_order_stock(w.id) as stock,
 coalesce(sale.lines,coalesce((select jsonb_agg(l-'item' order by n)
 from jsonb_array_elements(w.snapshot->'lines') with ordinality as entries(l,n)),'[]'::jsonb)) as lines`;
