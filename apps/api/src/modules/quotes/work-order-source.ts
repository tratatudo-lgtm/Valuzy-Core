import type {PoolClient} from 'pg';

type SourceRow={
 request_id:string;request_version:number;revision:number;client_id:string;decided_at:Date;
 reference:string;site:string;lines:{item:string|null;kind:string;qty:string;unit:string;label:string;reference?:string}[];
};

// Contrato interno. Chamar na transação da futura ordem, após autorizar a criação
// e definir business_actor. A leitura mantém as políticas de pedidos e orçamentos.
export async function readApprovedWorkOrderSource(c:PoolClient,requestId:string){
 const {rows:[row]}=await c.query<SourceRow>(`select q.request_id,q.request_version,q.revision,r.client_id,q.decided_at,
  q.document->>'reference' as reference,q.document->>'site' as site,q.document->'lines' as lines
  from valuzy_core.quote_versions q
  join valuzy_core.request_versions r on r.id=q.request_id and r.version=q.request_version
  where q.request_id=$1 and q.decision='accepted'`,[requestId]);
 if(!row)return null;
 return {
  // O par canónico também deverá ser UNIQUE na futura tabela de ordens de trabalho.
  origin:{requestId:row.request_id,quoteRevision:row.revision},
  requestVersion:row.request_version,clientId:row.client_id,approvedAt:row.decided_at,
  reference:row.reference,site:row.site,
  lines:row.lines.map(({item,reference,kind,qty,unit,label})=>({item,reference,kind,qty,unit,label}))
 };
}
