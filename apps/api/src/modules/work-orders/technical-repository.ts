import {AppError} from '../../lib/errors';
import type {Progress} from './model';
import {withBusinessActor} from './scope';

const source='valuzy_core.technical_work_order_rows($1,$2)';
const summary='id,status,version,technician_name,site,client_name';
const detail=`${summary},contact,operational_notes,lines,stock`;
const notFound=()=>new AppError(404,'NOT_FOUND','Ordem de trabalho não encontrada.');

export function listTechnical(actor:string,page:number){
 return withBusinessActor(actor,async c=>{
  const {rows}=await c.query(`select ${summary} from ${source}`,[null,(page-1)*20]);
  return {rows:rows.slice(0,20),more:rows.length>20};
 });
}

export function loadTechnical(actor:string,id:string){
 return withBusinessActor(actor,async c=>{
  const {rows:[row]}=await c.query(`select ${detail} from ${source}`,[id,0]);
  if(!row)throw notFound();
  return row;
 });
}

export function advanceTechnical(actor:string,id:string,input:Progress){
 return withBusinessActor(actor,async c=>{
  const {rows:[row]}=await c.query('select id,version from valuzy_core.advance_technical_work_order($1,$2,$3)',
   [id,input.version,input.status]);
  if(row)return row;
  const visible=await c.query(`select 1 from ${source}`,[id,0]);
  if(!visible.rowCount)throw notFound();
  throw new AppError(409,'STALE','A ordem foi alterada. Atualize a página.');
 });
}
