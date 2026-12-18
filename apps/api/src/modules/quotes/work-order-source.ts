import type {PoolClient} from 'pg';
import {z} from 'zod';
import {AppError} from '../../lib/errors';

const cents=z.number().int().min(0).max(999999999999);
const pricingSnapshot=z.object({
 base:cents,tax:cents,total:cents,lines:z.array(z.object({
  item:z.string().nullable(),reference:z.string().optional(),kind:z.string(),qty:z.string(),
  unit:z.string(),label:z.string(),unitPrice:cents,discount:z.string(),vat:z.string(),net:cents,tax:cents,total:cents
 })).min(1).max(60)
}).refine(({base,tax,total,lines})=>base+tax===total&&lines.every(l=>l.net+l.tax===l.total)&&
 lines.reduce((sum,l)=>sum+l.net,0)===base&&lines.reduce((sum,l)=>sum+l.tax,0)===tax);

type SourceRow={
 request_id:string;request_version:number;revision:number;client_id:string;decided_at:Date;
 reference:string|null;site:string;client_name:string|null;contact:string;document:unknown;
};

// Contrato interno. Chamar na transação da ordem, após autorizar a criação
// e definir business_actor. A leitura mantém as políticas de pedidos e orçamentos.
export async function readApprovedWorkOrderSource(c:PoolClient,requestId:string){
 const {rows:[row]}=await c.query<SourceRow>(`select q.request_id,q.request_version,q.revision,r.client_id,q.decided_at,
  q.document->>'reference' as reference,coalesce(q.document->>'site',r.site) as site,
  q.document->>'client' as client_name,r.contact,q.document
  from valuzy_core.quote_versions q
  join valuzy_core.request_versions r on r.id=q.request_id and r.version=q.request_version
  where q.request_id=$1 and q.decision='accepted'`,[requestId]);
 if(!row)return null;
 // Ler os cêntimos guardados, nunca recalcular com preços, taxas ou artigos atuais.
 const snapshot=pricingSnapshot.safeParse(row.document);
 if(!snapshot.success)throw new AppError(409,'QUOTE_SNAPSHOT','A versão aprovada não tem valores comerciais consistentes.');
 const {base,tax,total,lines}=snapshot.data;
 return {
  // O par canónico também deverá ser UNIQUE na futura tabela de ordens de trabalho.
  origin:{requestId:row.request_id,quoteRevision:row.revision},
  requestVersion:row.request_version,clientId:row.client_id,approvedAt:row.decided_at,
  reference:row.reference,site:row.site,clientName:row.client_name,contact:row.contact,
  pricing:{currency:'EUR' as const,baseCents:base,taxCents:tax,totalCents:total},
  lines:lines.map(({unitPrice,net,tax,total,...line})=>({...line,unitPriceCents:unitPrice,netCents:net,taxCents:tax,totalCents:total}))
 };
}
