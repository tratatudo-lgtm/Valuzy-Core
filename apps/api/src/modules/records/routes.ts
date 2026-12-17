import { withTransaction } from '../../db';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth,requireRole } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permissions';
import { AppError } from '../../lib/errors';
import { schemas } from './model';
import { list,save,history } from './repository';

export const recordsRouter=Router();
recordsRouter.use(requireAuth);
recordsRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
const invalid=()=>new AppError(400,'INVALID','Verifique os campos, incluindo os números e a data.');
function safe(e:unknown){
  if(e instanceof AppError)return e;
  if((e as {code?:string})?.code==='23505')return new AppError(409,'DUPLICATE','Número já atribuído.');
  return new AppError(500,'FAILED','Não foi possível concluir a operação.');
}
const filters=z.object({q:z.string().trim().max(160),page:z.number().int().min(1).max(10000)}).strict();
for(const section of ['suppliers','inventory'] as const){
  const guard=(action:'create'|'edit'|'view')=>section==='inventory'?
    requirePermission('inventory',action):requireRole('developer','admin','owner');
  recordsRouter.post('/'+section+'/search',guard('view'),async(req,res,next)=>{
    try{
      const data=filters.safeParse(req.body);
      if(!data.success)throw invalid();
      res.json(await list(req.auth!.userId,section,data.data.q,data.data.page));
    }catch(e){next(safe(e));}
  });
  for(const action of ['create','edit'] as const){
    recordsRouter.post('/'+section+'/'+action,guard(action),async(req,res,next)=>{
      try{
        const data=schemas[section].safeParse(req.body?.fields);
        if(!data.success)throw invalid();
        const edit=z.object({id:z.string().uuid(),version:z.number().int().positive()}).strict().safeParse(req.body?.edit);
        if(action==='edit'&&!edit.success)throw invalid();
        res.json(await save(req.auth!.userId,section,data.data,action==='edit'?edit.data:undefined));
      }catch(e){next(safe(e));}
    });
  }
}
recordsRouter.get('/inventory/:id/history',requirePermission('inventory','view'),async(req,res,next)=>{
  try{
    const id=z.string().uuid().safeParse(req.params.id);
    if(!id.success)throw invalid();
    res.json(await history(req.auth!.userId,id.data));
  }catch(e){next(safe(e));}
});

recordsRouter.get('/inventory/units',requirePermission('inventory','view'),async(req,res,next)=>{
  try{
    const units=await withTransaction(async c=>{
      await c.query("select set_config('valuzy_core.business_actor',$1,true)",[req.auth!.userId]);
      const {rows}=await c.query('select valuzy_core.inventory_units() as units');
      return z.array(z.string().max(20)).max(80).parse(rows[0].units??[]);
    });
    res.json({units});
  }catch(e){next(safe(e));}
});
