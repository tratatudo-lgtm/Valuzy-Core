import {Router,type Request} from 'express';
import {requireAuth} from '../../middleware/auth';
import {requirePermission} from '../../middleware/permissions';
import {AppError} from '../../lib/errors';
import {ZodError} from 'zod';
import {create,edit,uuid,filters} from './model';
import {search,team,history,save} from './repository';

export const requestsRouter=Router();
requestsRouter.use(requireAuth,requirePermission('requests','view'));
requestsRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
function handle(fn:(actor:string,req:Request)=>Promise<unknown>){
 return (async(req,res,next)=>{
  try{res.json(await fn(req.auth!.userId,req));}
  catch(e){
   if(e instanceof AppError)return next(e);
   if(e instanceof ZodError)return next(new AppError(400,'INVALID','Verifique os campos do pedido.'));
   const code=(e as {code?:string}).code;
   if(code==='V0001')return next(new AppError(409,'VISIT','Existe uma visita marcada. Conclua ou cancele a visita antes de alterar o pedido.'));
   if(code==='23505')return next(new AppError(409,'STALE','Outra pessoa alterou este pedido. Atualize a lista.'));
   if(code==='42501'||code==='23503')return next(new AppError(403,'DENIED','Verifique as permissões e o responsável.'));
   next(new AppError(500,'FAILED','Não foi possível concluir a operação.'));
  }
 }) as import('express').RequestHandler;
}
requestsRouter.post('/search',handle((actor,req)=>{
 const {q,page}=filters.parse(req.body);
 return search(actor,q,page);
}));
requestsRouter.get('/team',handle(actor=>team(actor)));
requestsRouter.get('/:id/history',handle((actor,req)=>history(actor,uuid.parse(req.params.id))));
requestsRouter.post('/',requirePermission('requests','create'),requirePermission('clients','view'),
 handle((actor,req)=>{
  const {client_id,fields}=create.parse(req.body);
  return save(actor,fields,{client_id});
 }));
requestsRouter.put('/:id',requirePermission('requests','edit'),handle((actor,req)=>{
 const {version,fields}=edit.parse(req.body);
 return save(actor,fields,{id:uuid.parse(req.params.id),version});
}));
