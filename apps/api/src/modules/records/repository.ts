import { withTransaction } from '../../db';
import { AppError } from '../../lib/errors';
import type { PoolClient } from 'pg';
import type { Section,Input } from './model';

const tables={inventory:'inventory_items',suppliers:'suppliers'};
const scope=(c:PoolClient,id:string)=>c.query("select set_config('valuzy_core.business_actor',$1,true)",[id]);
const balances=`s.as_of::text,s.quantity::text,(s.pcm_total_cents/100.0)::numeric(19,2)::text as pcm,
  (s.pcu_total_cents/100.0)::numeric(19,2)::text as pcu`;

export function list(actor:string,section:Section,q:string,page:number){
  return withTransaction(async c=>{
    await scope(c,actor);
    const stock=section==='inventory';
    const extra=stock?`,${balances}`:'';
    const join=stock?`left join lateral (select * from valuzy_core.inventory_snapshots
      where item_id=r.id order by as_of desc,created_at desc,id desc limit 1) s on true`:'';
    const search=stock?'r.reference,r.product,r.location':'r.supplier_number,r.name,r.nif,r.email,r.phone,r.zone';
    const {rows}=await c.query(`select r.*${extra} from valuzy_core.${tables[section]} r ${join}
      where position(lower($1::text) in lower(concat_ws(' ',${search})))>0
      order by r.updated_at desc,r.id limit 26 offset $2`,[q,(page-1)*25]);
    return {rows:rows.slice(0,25),more:rows.length>25};
  });
}
export function history(actor:string,id:string){
  return withTransaction(async c=>{
    await scope(c,actor);
    return (await c.query(`select ${balances},s.unit,s.location,s.notes,s.created_at
      from valuzy_core.inventory_snapshots s where item_id=$1
      order by as_of desc,created_at desc,id desc limit 100`,[id])).rows;
  });
}
export function save(actor:string,section:Section,input:Input,edit?:{id:string;version:number}){
  return withTransaction(async c=>{
    await scope(c,actor);
    const table=tables[section];
    // Only validated schema keys are used as columns.
    const fields='product' in input?
      {reference:input.reference,product:input.product,location:input.location,unit:input.unit,notes:input.notes}:input;
    const keys=Object.keys(fields);
    const args=Object.values(fields);
    const slots=keys.map((_,i)=>'$'+(i+2));
    const query=edit?
      `update valuzy_core.${table} set ${keys.map((k,i)=>k+'='+slots[i]).join(',')},
       updated_by=$1,updated_at=now(),version=version+1 where id=$${keys.length+2} and version=$${keys.length+3}`:
      `insert into valuzy_core.${table}(created_by,updated_by,${keys.join(',')}) values($1,$1,${slots.join(',')})`;
    const {rows}=await c.query(query+' returning id,version',[actor,...args,...(edit?[edit.id,edit.version]:[])]);
    if(!rows.length)throw new AppError(409,'STALE','Atualize a ficha antes de guardar.');
    const {id,version}=rows[0];
    if('product' in input){
      await c.query(`insert into valuzy_core.inventory_snapshots
        (item_id,as_of,quantity,unit,location,pcm_total_cents,pcu_total_cents,source_document,source_line,notes,created_by,updated_by)
        values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11)`,
        [id,input.as_of,input.quantity,input.unit,input.location,input.pcm,input.pcu,'manual/'+id,version,input.notes,actor]);
    }
    await c.query('insert into valuzy_core.audit_log(actor_user_id,action,entity,entity_id) values($1,$2,$3,$4)',
      [actor,section+(edit?'_updated':'_created'),section,id]);
    return {id,version};
  });
}
