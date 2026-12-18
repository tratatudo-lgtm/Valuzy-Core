import type {PoolClient} from 'pg';
import {withTransaction} from '../../db';

export function withBusinessActor<T>(actor:string,fn:(c:PoolClient)=>Promise<T>){
 return withTransaction(async c=>{
  await c.query("select set_config('valuzy_core.business_actor',$1,true)",[actor]);
  return fn(c);
 });
}
