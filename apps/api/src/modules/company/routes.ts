import { Router } from 'express';
import { requireAuth,requireRole } from '../../middleware/auth';
import { withTransaction } from '../../db';
import { AppError } from '../../lib/errors';
import { input } from './model';
import type { PoolClient } from 'pg';

export const companyRouter=Router();
companyRouter.use(requireAuth,requireRole('developer','owner','admin'));
companyRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
const scope=(c:PoolClient,id:string)=>c.query("select set_config('valuzy_core.business_actor',$1,true)",[id]);
const failure=()=>new AppError(500,'SETTINGS','Não foi possível aceder à ficha da empresa.');
companyRouter.get('/',async(req,res,next)=>{
  try{
    res.json(await withTransaction(async c=>{
      await scope(c,req.auth!.userId);
      const {rows}=await c.query('select profile,version from valuzy_core.company_settings');
      return rows[0]??{version:0,profile:null};
    }));
  }catch{next(failure());}
});
companyRouter.post('/',requireRole('owner','admin'),async(req,res,next)=>{
  const result=input.safeParse(req.body);
  if(!result.success)return next(new AppError(400,'INVALID','Verifique os dados fiscais, taxas, unidades e séries.'));
  const {profile,version}=result.data;
  const actor=req.auth!.userId;
  try{
    res.json(await withTransaction(async c=>{
      await scope(c,actor);
      const {rows}=version===0?
        await c.query(`insert into valuzy_core.company_settings(profile,updated_by)
          values($1,$2) on conflict(singleton) do nothing returning id,version,profile`,[profile,actor]):
        await c.query(`update valuzy_core.company_settings set profile=$1,updated_by=$2,
          updated_at=now(),version=version+1 where version=$3 returning id,version,profile`,[profile,actor,version]);
      if(!rows.length)throw new AppError(409,'STALE','A ficha mudou. Recarregue antes de editar.');
      await c.query(`insert into valuzy_core.audit_log(actor_user_id,action,entity,entity_id)
        values($1,'company_updated','company',$2)`,[actor,rows[0].id]);
      return rows[0];
    }));
  }catch(e){next(e instanceof AppError?e:failure());}
});
