import type {PoolClient} from 'pg';
import {withTransaction} from '../../db';
import {AppError} from '../../lib/errors';
import {readApprovedWorkOrderSource} from '../quotes/work-order-source';
import type {Assignment,CreateOrder,Origin,Progress} from './model';
import {detail,joinSales,summary} from './projection';

function scope<T>(actor:string,fn:(c:PoolClient)=>Promise<T>){
 return withTransaction(async c=>{
  await c.query("select set_config('valuzy_core.business_actor',$1,true)",[actor]);
  return fn(c);
 });
}

export function list(actor:string,page:number){
 return scope(actor,async c=>{
  const {rows}=await c.query(`select ${summary} from valuzy_core.work_orders w
   left join valuzy_core.users u on u.id=w.technician_id ${joinSales}
   order by w.created_at desc,w.id desc limit 21 offset $1`,[(page-1)*20]);
  return {rows:rows.slice(0,20),more:rows.length>20};
 });
}

export function load(actor:string,id:string){
 return scope(actor,async c=>{
  const {rows:[row]}=await c.query(`select ${detail} from valuzy_core.work_orders w
   left join valuzy_core.users u on u.id=w.technician_id ${joinSales} where w.id=$1`,[id]);
  if(!row)throw new AppError(404,'NOT_FOUND','Ordem de trabalho não encontrada.');
  return row;
 });
}

export function team(actor:string){
 return scope(actor,async c=>(await c.query(`select u.id,u.name from valuzy_core.users u
  where valuzy_core.work_order_global_scope() and valuzy_core.work_order_access('edit')
   and valuzy_core.work_order_assignee(u.id)
  order by (u.role='technician') desc,u.name,u.id`)).rows);
}

async function findOrigin(c:PoolClient,{requestId,quoteRevision}:Origin){
 const {rows:[row]}=await c.query<{id:string}>(`select id from valuzy_core.work_orders
  where request_id=$1 and quote_revision=$2`,[requestId,quoteRevision]);
 return row??null;
}
export function byOrigin(actor:string,source:Origin){
 return scope(actor,c=>findOrigin(c,source));
}

export function create(actor:string,source:CreateOrder){
 return scope(actor,async c=>{
  const approval=await readApprovedWorkOrderSource(c,source.requestId);
  if(!approval||approval.origin.quoteRevision!==source.quoteRevision)
   throw new AppError(409,'QUOTE_APPROVAL','A ordem só pode ser criada a partir da versão aprovada.');
  const {reference,site,clientName,contact,pricing,lines}=approval;
  const {rows:[row]}=await c.query<{id:string}>(`insert into valuzy_core.work_orders
   (request_id,request_version,quote_revision,client_id,approved_at,snapshot,created_by,updated_by)
   select q.request_id,q.request_version,q.revision,$3,q.decided_at,valuzy_core.work_order_operational_snapshot($4),$5,$5 from valuzy_core.quote_versions q
   where q.request_id=$1 and q.revision=$2 and q.decision='accepted'
   on conflict(request_id,quote_revision) do nothing returning id`,
   [source.requestId,source.quoteRevision,approval.clientId,
    {reference,site,clientName,contact,lines,operationalNotes:source.operationalNotes||null},actor]);
  if(row)await c.query('insert into valuzy_core.work_order_sales(work_order_id,pricing,lines) values($1,$2,$3)',
   [row.id,pricing,JSON.stringify(lines)]);
  // Uma segunda instrução em READ COMMITTED vê a transação concorrente que ganhou o INSERT.
  const order=row??await findOrigin(c,source);
  if(!order)throw new AppError(409,'QUOTE_APPROVAL','Não foi possível abrir a ordem para esta versão.');
  return {id:order.id,created:!!row};
 });
}

export function change(actor:string,id:string,input:Assignment|Progress){
 return scope(actor,async c=>{
  const assigning='technicianId' in input;
  const {rows:[row]}=await c.query(`update valuzy_core.work_orders set updated_by=$1,
   ${assigning?"technician_id=$4,status=case when status='pending' then 'assigned' else status end":"status=$4"}
   where id=$2 and version=$3 returning id,version`,
   [actor,id,input.version,assigning?input.technicianId:input.status]);
  if(!row){
   const visible=await c.query('select 1 from valuzy_core.work_orders where id=$1',[id]);
   if(!visible.rowCount)throw new AppError(404,'NOT_FOUND','Ordem de trabalho não encontrada.');
   throw new AppError(409,'STALE','A ordem foi alterada. Atualize a página.');
  }
  return row;
 });
}
