import {withTransaction} from '../../db';
import {AppError} from '../../lib/errors';
import type {PoolClient} from 'pg';
import type {z} from 'zod';
import type {fields} from './model';

function scoped<T>(actor:string,fn:(c:PoolClient)=>Promise<T>){
 return withTransaction(async c=>{
  await c.query("select set_config('valuzy_core.business_actor',$1,true)",[actor]);
  return fn(c);
 });
}
const columns=`r.id,r.version,r.client_id,r.contact,r.site,r.description,r.notes,r.assignee,
 r.stage,r.next_step,r.visit_date::text,r.recorded_at,u.name as responsible,
 a.name as author_name,c.name as client_name`;
const joins=`join valuzy_core.users u on u.id=r.assignee
 join valuzy_core.users a on a.id=r.author left join valuzy_core.clients c on c.id=r.client_id`;
export function search(actor:string,q:string,page:number){
 return scoped(actor,async c=>{
  const {rows}=await c.query(`select ${columns},(select to_char(v.starts_at at time zone 'Europe/Lisbon','YYYY-MM-DD HH24:MI')
    from valuzy_core.visits v where v.request_id=r.id and v.status='scheduled') as booked from
   (select distinct on(id) * from valuzy_core.request_versions order by id,version desc) r
   ${joins} where position(lower($1) in lower(concat_ws(' ',r.id::text,c.name,r.contact,r.site,r.description,u.name)))>0
   order by r.recorded_at desc,r.id limit 21 offset $2`,[q,(page-1)*20]);
  return {rows:rows.slice(0,20),more:rows.length>20};
 });
}
export function history(actor:string,id:string){
 return scoped(actor,async c=>(await c.query(`select ${columns} from valuzy_core.request_versions r
  ${joins} where r.id=$1 order by version desc limit 100`,[id])).rows);
}
export function team(actor:string){
 return scoped(actor,async c=>(await c.query(`select u.id,u.name from valuzy_core.users u
 where u.status='active' and valuzy_core.can_access_requests('view')
 and (u.role in ('developer','owner','admin') or exists(select 1 from valuzy_core.user_permissions p
 where p.user_id=u.id and p.module='requests' and p.can_view)) order by u.name,u.id`)).rows);
}
export function save(actor:string,v:z.infer<typeof fields>,target:{client_id:string}|{id:string;version:number}){
 return scoped(actor,async c=>{
  const editing='id' in target;
  const source=editing?
   'select id,version+1,client_id from valuzy_core.request_versions where id=$10 and version=$11':
   "select gen_random_uuid(),1,id from valuzy_core.clients where id=$10 and status='active'";
  const args=[v.contact,v.site,v.description,v.notes,v.assignee,v.stage,v.next_step,v.visit_date,actor];
  const {rows}=await c.query(`insert into valuzy_core.request_versions
    (id,version,client_id,contact,site,description,notes,assignee,stage,next_step,visit_date,author)
    select src.*,$1,$2,$3,$4,$5,$6,$7,$8,$9 from (${source}) src returning id,version`,
    [...args,...(editing?[target.id,target.version]:[target.client_id])]);
  if(!rows.length)throw new AppError(409,'MISSING','Pedido ou cliente indisponível. Atualize a lista.');
  await c.query(`insert into valuzy_core.audit_log(actor_user_id,action,entity,entity_id)
   values($1,$2,'request',$3)`,[actor,editing?'request_updated':'request_created',rows[0].id]);
  return rows[0];
 });
}
