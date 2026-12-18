import {withTransaction} from '../../db';
import {AppError} from '../../lib/errors';
import type {PoolClient} from 'pg';
import type {Input} from './model';

function scoped<T>(actor:string,fn:(c:PoolClient)=>Promise<T>){
 return withTransaction(async c=>{
  await c.query("select set_config('valuzy_core.business_actor',$1,true)",[actor]);
  return fn(c);
 });
}
export function team(actor:string){
 return scoped(actor,async c=>(await c.query(`select u.id,u.name,u.role from valuzy_core.users u
 where valuzy_core.visit_assignee(u.id)
 order by (u.role='technician') desc,u.name`)).rows);
}
export function list(actor:string,from:string,page:number){
 return scoped(actor,async c=>{
  const {rows}=await c.query(`select v.id,v.request_id,v.version,v.technician,v.minutes,
   v.status,v.result,u.name as responsible,r.site,r.contact,r.description,b.name as client,
   (select jsonb_build_object('observations',t.observations,'measurements',t.measurements,
     'materials',t.materials,'outcome',t.outcome) from valuzy_core.visit_technical_reports t where t.visit_id=v.id) as technical_report,
   to_char(v.starts_at at time zone 'Europe/Lisbon','YYYY-MM-DD') as date,
   to_char(v.starts_at at time zone 'Europe/Lisbon','HH24:MI') as time,
   v.starts_at<=now() as started
   from valuzy_core.visits v join valuzy_core.users u on u.id=v.technician
   join valuzy_core.request_versions r on r.id=v.request_id and r.version=v.request_version
   left join valuzy_core.clients b on b.id=r.client_id
   where v.starts_at>=($1::date::timestamp at time zone 'Europe/Lisbon')
   order by v.starts_at,v.id limit 21 offset $2`,[from,(page-1)*20]);
  return {rows:rows.slice(0,20),more:rows.length>20};
 });
}
// Recusar horas inexistentes ou repetidas na mudança de hora em Lisboa.
async function instant(c:PoolClient,date:string,time:string){
 const {rows}=await c.query(`select t from generate_series(
  ($1::timestamp at time zone 'Europe/Lisbon') - interval '1 hour',
  ($1::timestamp at time zone 'Europe/Lisbon') + interval '1 hour',interval '1 hour') as slots(t)
  where (t at time zone 'Europe/Lisbon')=$1::timestamp`,[date+' '+time]);
 if(rows.length!==1)throw new AppError(400,'TIME','Escolha uma hora sem ambiguidade na mudança de hora.');
 return rows[0].t;
}
export function save(actor:string,v:Input,id?:string){
 return scoped(actor,async c=>{
  let rows,action;
  if('status' in v){
   action=v.status==='done'?'visit_done':'visit_cancelled';
   ({rows}=await c.query(`update valuzy_core.visits set status=$1,result=$2,updated_by=$3
    where id=$4 and version=$5 and status='scheduled' returning id,version`,
    [v.status,v.result,actor,id,v.version]));
  }else{
   const args=[v.technician,await instant(c,v.date,v.time),v.minutes,actor];
   if('request_id' in v){
    action='visit_created';
    ({rows}=await c.query(`insert into valuzy_core.visits
     (technician,starts_at,minutes,updated_by,request_id,request_version)
     values($1,$2,$3,$4,$5,$6) returning id,version`,[...args,v.request_id,v.request_version]));
   }else{
    action='visit_moved';
    ({rows}=await c.query(`update valuzy_core.visits set technician=$1,starts_at=$2,minutes=$3,updated_by=$4
     where id=$5 and version=$6 and status='scheduled' returning id,version`,[...args,id,v.version]));
   }
  }
  if(!rows.length)throw new AppError(409,'STALE','Atualize a agenda antes de alterar a visita.');
  await c.query(`insert into valuzy_core.audit_log(actor_user_id,action,entity,entity_id)
   values($1,$2,'visit',$3)`,[actor,action,rows[0].id]);
  return rows[0];
 });
}
