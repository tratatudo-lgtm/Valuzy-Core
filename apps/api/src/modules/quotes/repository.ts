import {withTransaction} from '../../db';
import {AppError} from '../../lib/errors';
import type {PoolClient} from 'pg';
import type {Save,Decision,Send} from './model';
import {price} from './price';
import {quoteStatus} from './lifecycle';

const conflict=()=>new AppError(409,'STALE','O pedido ou o orçamento mudou. Atualize antes de continuar.');
function scope<T>(actor:string,fn:(c:PoolClient)=>Promise<T>){
 return withTransaction(async c=>{
  await c.query("select set_config('valuzy_core.business_actor',$1,true)",[actor]);
  return fn(c);
 });
}
async function context(c:PoolClient,id:string){
 const {rows}=await c.query(`select to_char(statement_timestamp() at time zone 'Europe/Lisbon','YYYY-MM-DD') as today,
  r.version,r.stage,r.site,c.name as client,c.discount_pct,
  company.profile as company,valuzy_core.quote_company_ready(company.profile) as company_ready from valuzy_core.request_versions r
  cross join lateral (select valuzy_core.quote_defaults() as profile) company
  left join valuzy_core.clients c on c.id=r.client_id
  where r.id=$1 order by r.version desc limit 1`,[id]);
 if(!rows.length)throw conflict();
 return rows[0];
}
export function load(actor:string,id:string){
 return scope(actor,async c=>{
  const request=await context(c,id);
  const {rows}=await c.query(`select q.revision,q.document,q.created_at,q.decision,q.evidence,q.decided_at,q.request_version,
   q.sent_at,to_char(q.sent_date,'YYYY-MM-DD') as sent_date,
   to_char(coalesce(q.sent_date,(q.sent_at at time zone 'Europe/Lisbon')::date),'YYYY-MM-DD') as response_earliest,
   to_char(q.response_date,'YYYY-MM-DD') as response_date,q.response_channel,u.name as decided_by_name,
   to_char(q.created_at at time zone 'Europe/Lisbon','YYYY-MM-DD') as created_date,
   valuzy_core.quote_company_ready(q.document->'company') as company_ready
   from valuzy_core.quote_versions q left join valuzy_core.users u on u.id=q.decided_by
   where q.request_id=$1 order by q.revision desc`,[id]);
  const visits=await c.query(`select v.result,v.starts_at,
   (select jsonb_build_object('observations',t.observations,'measurements',t.measurements,
    'materials',t.materials,'outcome',t.outcome) from valuzy_core.visit_technical_reports t where t.visit_id=v.id) as technical_report
   from valuzy_core.visits v where v.request_id=$1 and v.status='done' order by v.starts_at desc limit 10`,[id]);
  return {request,versions:rows.map((v,i)=>({...v,status:quoteStatus(v,v.document.validUntil,request.today,i>0)})),visits:visits.rows};
 });
}
export function list(actor:string,page:number){
 return scope(actor,async c=>{
  const {rows}=await c.query(`select q.request_id,q.revision,q.decision,q.document->>'reference' as reference,
   q.document->'total' as total,q.document->>'client' as client,
   q.document->>'validUntil' as validity,q.sent_at,
   to_char(statement_timestamp() at time zone 'Europe/Lisbon','YYYY-MM-DD') as today from
   (select distinct on(request_id) * from valuzy_core.quote_versions order by request_id,revision desc) q
   order by q.created_at desc,q.request_id limit 21 offset $1`,[(page-1)*20]);
  return {rows:rows.slice(0,20).map(({validity,today,...v})=>({...v,status:quoteStatus({decision:v.decision,sent_at:v.sent_at},validity,today,false)})),more:rows.length>20};
 });
}
export function write(actor:string,id:string,v:Save|Decision|Send){
 return scope(actor,async c=>{
  await c.query('select pg_advisory_xact_lock(hashtextextended($1,10))',[id]);
  const r=await context(c,id);
  const {rows:[prev]}=await c.query(`select revision,decision,request_version,document->>'reference' as reference
   from valuzy_core.quote_versions where request_id=$1 order by revision desc limit 1`,[id]);
  if(r.stage!=='quote'||(prev?.revision??0)!==v.revision||prev?.decision==='accepted')throw conflict();
  let action;
  if('decision' in v){
   if(!prev||prev.decision||prev.request_version!==r.version)throw conflict();
   const result=await c.query(`update valuzy_core.quote_versions set decision=$3,evidence=$4,
    decided_by=$5,response_date=$6,response_channel=$7 where request_id=$1 and revision=$2 and decision is null`,
    [id,v.revision,v.decision,v.evidence,actor,v.responseDate,v.channel]);
   if(!result.rowCount)throw conflict();
   action='quote_'+v.decision;
  }else if(!('lines' in v)){
   if(!prev||prev.decision||prev.request_version!==r.version)throw conflict();
   const result=await c.query(`update valuzy_core.quote_versions set sent_at=statement_timestamp(),sent_by=$3,sent_date=$4
    where request_id=$1 and revision=$2 and sent_at is null and decision is null`,[id,v.revision,actor,v.sentDate]);
   if(!result.rowCount)throw conflict();
   action='quote_sent';
  }else{
   if(r.version!==v.request_version||!r.client)throw conflict();
   const doc=price(v);
   const ids=[...new Set(v.lines.map(l=>l.item).filter(Boolean))];
   const items=ids.length?(await c.query(`select id,reference,unit from valuzy_core.inventory_items
    where id=any($1::uuid[]) and status='active'`,[ids])).rows:[];
   const inventory=new Map(items.map(i=>[i.id,i]));
   const lines=doc.lines.map(l=>{
    if(!l.item)return l;
    const item=inventory.get(l.item);
    if(!item||item.unit!==l.unit)throw new AppError(400,'ITEM','Verifique o artigo e a unidade no inventário.');
    return {...l,reference:item.reference};
   });
   const reference=prev?.reference||((r.company?.prefix||'ORC')+'-'+id.slice(0,8).toUpperCase());
   const document={...doc,lines,reference,company:r.company,client:r.client,site:r.site};
   await c.query(`insert into valuzy_core.quote_versions(request_id,request_version,revision,document,author)
    values($1,$2,$3,$4,$5)`,[id,r.version,v.revision+1,document,actor]);
   action=prev?'quote_revised':'quote_created';
  }
  const revision='lines' in v?v.revision+1:v.revision;
  await c.query(`insert into valuzy_core.audit_log(actor_user_id,action,entity,entity_id,metadata)
   values($1,$2,'quote',$3,jsonb_build_object('revision',$4::int))`,[actor,action,id,revision]);
  return {ok:true};
 });
}
