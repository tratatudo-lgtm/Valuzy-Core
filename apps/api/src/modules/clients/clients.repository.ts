import { withTransaction } from '../../db';
import type { PoolClient } from 'pg';
import { AppError } from '../../lib/errors';
import type { ClientInput } from './clients.validation';

export type ClientRow=ClientInput & {id:string;status:'active'|'archived';version:number;createdAt:string};
const fields='id,client_number as "clientNumber",postal_city as "postalCity",zone,payment_terms as "paymentTerms",discount_pct as discount,notes,name,kind,nif,email,phone,address,postal_code as "postalCode",city,country,origin,status,version,created_at as "createdAt"';
const values=(v:ClientInput)=>[v.name,v.kind,v.nif,v.email,v.phone,v.address,v.postalCode,v.city,v.country,v.origin,
  v.clientNumber,v.postalCity,v.zone,v.paymentTerms,v.discount,v.notes];
const scope=(c:PoolClient,actor:string)=>c.query("select set_config('valuzy_core.business_actor',$1,true)",[actor]);
const conflict=()=>new AppError(409,'CLIENT_CONFLICT','A ficha foi alterada ou não está disponível. Atualize e tente novamente.');
function checkError(e:unknown):never {
  if((e as {constraint?:string}).constraint==='clients_number_unique')
    throw new AppError(409,'NUMBER_EXISTS','Este número de cliente já está atribuído.');
  if((e as {code?:string}).code==='23505')throw new AppError(409,'NIF_EXISTS','Já existe um cliente com essa identificação fiscal no país indicado.');
  if((e as {code?:string}).code==='42501')throw new AppError(403,'FORBIDDEN','Sem autorização para esta operação.');
  throw e;
}
async function audit(c:PoolClient,actor:string,id:string,action:string){
  await c.query("insert into valuzy_core.audit_log(actor_user_id,action,entity,entity_id) values($1,$2,'client',$3)",[actor,action,id]);
}
export async function listClients(actor:string,f:{q?:string;status:string;page:number}){
  return withTransaction(async c=>{
    await scope(c,actor);
    const {rows}=await c.query<ClientRow>(`select ${fields} from valuzy_core.clients
      where ($1='all' or status=$1) and ($2::text is null or position(lower($2) in lower(concat_ws(' ',client_number,name,nif,email,phone,city,postal_city,zone)))>0)
      order by lower(name),id limit 31 offset $3`,[f.status,f.q||null,(f.page-1)*30]);
    return {clients:rows.slice(0,30),hasMore:rows.length>30};
  });
}
export async function createClient(actor:string,data:ClientInput){
  try{return await withTransaction(async c=>{
    await scope(c,actor);
    const {rows}=await c.query<ClientRow>(`insert into valuzy_core.clients(name,kind,nif,email,phone,address,postal_code,city,country,origin,client_number,postal_city,zone,payment_terms,discount_pct,notes,created_by,updated_by)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$17) returning ${fields}`,[...values(data),actor]);
    await audit(c,actor,rows[0].id,'client_created');
    return rows[0];
  });}catch(e){checkError(e);}
}
export async function updateClient(actor:string,id:string,data:ClientInput,version:number){
  try{return await withTransaction(async c=>{
    await scope(c,actor);
    const {rows}=await c.query<ClientRow>(`update valuzy_core.clients set
      name=$1,kind=$2,nif=$3,email=$4,phone=$5,address=$6,postal_code=$7,city=$8,country=$9,origin=$10,
      client_number=$11,postal_city=$12,zone=$13,payment_terms=$14,discount_pct=$15,notes=$16,
      updated_by=$17,updated_at=now(),version=version+1 where id=$18 and version=$19 and status='active' returning ${fields}`,
      [...values(data),actor,id,version]);
    if(!rows[0])throw conflict();
    await audit(c,actor,id,'client_updated');return rows[0];
  });}catch(e){checkError(e);}
}
export async function setClientStatus(actor:string,id:string,status:'active'|'archived',version:number){
  try{return await withTransaction(async c=>{
    await scope(c,actor);
    const {rows}=await c.query<ClientRow>(`update valuzy_core.clients set status=$1,updated_by=$2,updated_at=now(),version=version+1
      where id=$3 and version=$4 and status<>$1 returning ${fields}`,[status,actor,id,version]);
    if(!rows[0])throw conflict();
    await audit(c,actor,id,status==='archived'?'client_archived':'client_reactivated');return rows[0];
  });}catch(e){checkError(e);}
}
