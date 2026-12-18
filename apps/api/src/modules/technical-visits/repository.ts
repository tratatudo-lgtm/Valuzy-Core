import type {PoolClient} from 'pg';
import {withTransaction} from '../../db';
import {AppError} from '../../lib/errors';
import type {Report} from './model';

function scope<T>(actor:string,fn:(c:PoolClient)=>Promise<T>){
 return withTransaction(async c=>{
  await c.query("select set_config('valuzy_core.business_actor',$1,true)",[actor]);
  return fn(c);
 });
}
const notFound=()=>new AppError(404,'NOT_FOUND','Visita não encontrada.');
const projection='select * from valuzy_core.technical_visit_rows($1,$2,$3)';
export function list(actor:string,from:string,page:number){
 return scope(actor,async c=>{
  const {rows}=await c.query(projection,[from,null,(page-1)*20]);
  return {rows:rows.slice(0,20),more:rows.length>20};
 });
}
export function load(actor:string,id:string){
 return scope(actor,async c=>{
  const {rows:[visit]}=await c.query(projection,[null,id,0]);
  if(!visit)throw notFound();
  return visit;
 });
}
export function save(actor:string,id:string,r:Report){
 return scope(actor,async c=>{
  const {rows:[row]}=await c.query('select valuzy_core.save_technical_visit($1,$2,$3,$4,$5,$6,$7,$8) as saved',
   [id,r.version,r.reportVersion,r.observations,r.measurements,r.materials,r.outcome,r.finish]);
  if(!row.saved)throw notFound();
  return {saved:true};
 });
}
