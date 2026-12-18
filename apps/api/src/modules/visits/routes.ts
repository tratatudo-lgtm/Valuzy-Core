import {Router,type Request,type RequestHandler} from 'express';
import {ZodError} from 'zod';
import {requireAuth} from '../../middleware/auth';
import {requirePermission} from '../../middleware/permissions';
import {AppError} from '../../lib/errors';
import {create,change,id,filters} from './model';
import {list,save,team} from './repository';

const messages:Record<string,string>={
 '23505':'Já existe uma visita ativa para este pedido. Consulte a agenda.',
 V0002:'O pedido mudou ou não está em preparação de visita.',
 V0003:'Escolha um responsável ativo com acesso à agenda e aos pedidos.',
 V0004:'Escolha uma data e hora futuras.',
 V0005:'O responsável já tem uma visita neste horário.',
 V0006:'A visita ainda não começou.'
};
function handle(fn:(actor:string,req:Request)=>Promise<unknown>):RequestHandler{
 return async(req,res,next)=>{
  try{res.json(await fn(req.auth!.userId,req));}
  catch(e){
   if(e instanceof AppError)return next(e);
   if(e instanceof ZodError)return next(new AppError(400,'INVALID','Verifique os dados da visita.'));
   const msg=messages[(e as {code:string}).code];
   next(msg?new AppError(409,'CONFLICT',msg):new AppError(500,'FAILED','Erro ao processar a visita.'));
  }
 };
}
export const visitsRouter=Router();
visitsRouter.use(requireAuth,requirePermission('requests','view'),requirePermission('calendar','view'));
visitsRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
visitsRouter.get('/team',handle(actor=>team(actor)));
visitsRouter.get('/',handle((actor,req)=>{
 const {from,page}=filters.parse(req.query);
 return list(actor,from,page);
}));
visitsRouter.post('/',requirePermission('calendar','create'),handle((actor,req)=>save(actor,create.parse(req.body))));
visitsRouter.put('/:id',requirePermission('calendar','edit'),handle((actor,req)=>save(actor,change.parse(req.body),id.parse(req.params.id))));
