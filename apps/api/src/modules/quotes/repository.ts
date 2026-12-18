import {withTransaction} from '../../db';
import {AppError} from '../../lib/errors';
import type {PoolClient} from 'pg';
import type {Save,Decision} from './model';
import {price} from './price';

const conflict=()=>new AppError(409,'STALE','O pedido ou o orçamento mudou. Atualize antes de continuar.');
function scope<T>(actor:string,fn:(c:PoolClient)=>Promise<T>){
 return withTransaction(async c=>{
  await c.query("select set_config('valuzy_core.business_actor',$1,true)",[actor]);
  return fn(c);
 });
}
async function context(c:PoolClient,id:string){
 const {rows}=await c.query(`select r.version,r.stage,r.site,c.name as client,c.discount_pct,
  valuzy_core.quote_defaults() as company from valuzy_core.request_versions r
  left join valuzy_core.clients c on c.id=r.client_id
  where r.id=$1 order by r.version desc limit 1`,[id]);
 if(!rows.length)throw conflict();
 return rows[0];
}
export function load(actor:string,id:string){
 return scope(actor,async c=>{
  const request=await context(c,id);
  const {rows}=await c.query(`select revision,document,created_at,decision,evidence,decided_at,request_version
   from valuzy_core.quote_versions where request_id=$1 order by revision desc`,[id]);
  const visits=await c.query(`select result,starts_at from valuzy_core.visits
    where request_id=$1 and status='done' order by starts_at desc limit 10`,[id]);
  return {request,versions:rows,visits:visits.rows};
 });
}
export function list(actor:string,page:number){
 return scope(actor,async c=>{
  const {rows}=await c.query(`select q.request_id,q.revision,q.decision,q.document->>'reference' as reference,
   q.document->'total' as total,q.document->>'client' as client from
   (select distinct on(request_id) * from valuzy_core.quote_versions order by request_id,revision desc) q
   order by q.created_at desc,q.request_id limit 21 offset $1`,[(page-1)*20]);
  return {rows:rows.slice(0,20),more:rows.length>20};
 });
}
export function write(actor:string,id:string,v:Save|Decision){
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
    decided_at=now(),decided_by=$5 where request_id=$1 and revision=$2 and decision is null`,
    [id,v.revision,v.decision,v.evidence,actor]);
   if(!result.rowCount)throw conflict();
   action='quote_'+v.decision;
  }else{
   if(r.version!==v.request_version||!r.client)throw conflict();
   const doc=price(v);
   const ids=[...new Set(v.lines.map(l=>l.item).filter(Boolean))];
   const items=ids.length?(await c.query(`select id,reference,unit from valuzy_core.inventory_items
    where id=any($1::uuid[]) and status='active'`,[ids])).rows:[];
   const lines=doc.lines.map(l=>{
    if(!l.item)return l;
    const item=items.find(i=>i.id===l.item);
    if(!item||item.unit!==l.unit)throw new AppError(400,'ITEM','Verifique o artigo e a unidade no inventário.');
    return {...l,reference:item.reference};
   });
   const reference=prev?.reference||((r.company?.prefix||'ORC')+'-'+id.slice(0,8).toUpperCase());
   const document={...doc,lines,reference,company:r.company,client:r.client,site:r.site};
   await c.query(`insert into valuzy_core.quote_versions(request_id,request_version,revision,document,author)
    values($1,$2,$3,$4,$5)`,[id,r.version,v.revision+1,document,actor]);
   action='quote_created';
  }
  await c.query(`insert into valuzy_core.audit_log(actor_user_id,action,entity,entity_id)
   values($1,$2,'quote',$3)`,[actor,action,id]);
  return {ok:true};
 });
}
