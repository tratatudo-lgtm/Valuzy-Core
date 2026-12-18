import {Router,type Request,type RequestHandler} from 'express';
import {z} from 'zod';
import {requireAuth} from '../../middleware/auth';
import {requirePermission} from '../../middleware/permissions';
import {AppError} from '../../lib/errors';
import {uuid,saveInput,decision,proposal,send} from './model';
import {price} from './price';
import {list,load,write} from './repository';

function handle(fn:(actor:string,req:Request)=>Promise<unknown>):RequestHandler{
 return async(req,res,next)=>{
  try{res.json(await fn(req.auth!.userId,req));}
  catch(e){
   if(e instanceof AppError)return next(e);
   if(e instanceof z.ZodError)return next(new AppError(400,'INVALID','Verifique quantidades, custos, percentagens e campos obrigatórios.'));
   if((e as {code?:string}).code==='V0010')return next(new AppError(409,'STALE','O pedido ou o orçamento mudou. Atualize antes de continuar.'));
   if((e as {code?:string}).code==='V0011')return next(new AppError(409,'VALIDITY','Para registar o envio, a validade tem de estar em vigor. Para registar a resposta, a versão tem de ter data de validade.'));
   if((e as {code?:string}).code==='V0012')return next(new AppError(400,'RESPONSE_DATE','A resposta deve ter uma data entre a criação do orçamento e hoje.'));
   if((e as {code?:string}).code==='V0013')return next(new AppError(409,'COMPANY','Preencha nome, NIF e pelo menos um contacto válido na ficha da empresa e crie uma nova versão.'));
   if((e as {code?:string}).code==='V0014')return next(new AppError(400,'SEND_DATE','A data de envio tem de estar entre a criação da versão e hoje, dentro da validade.'));
   if((e as {code?:string}).code==='V0015')return next(new AppError(400,'RESPONSE_ORDER','A resposta não pode ser anterior ao envio nem posterior à validade.'));
   if((e as {code?:string}).code==='42501')return next(new AppError(403,'DENIED','Sem autorização para esta alteração.'));
   next(new AppError(500,'FAILED','Não foi possível processar o orçamento.'));
  }
 };
}
export const quotesRouter=Router();
quotesRouter.use(requireAuth,requirePermission('requests','view'),requirePermission('quotes','view'));
quotesRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
quotesRouter.get('/',handle((actor,req)=>list(actor,z.coerce.number().int().positive().max(10000).parse(req.query.page))));
quotesRouter.get('/:id',handle((actor,req)=>load(actor,uuid.parse(req.params.id))));
quotesRouter.post('/preview',handle(async(_,req)=>price(proposal.parse(req.body))));
quotesRouter.post('/:id/send',requirePermission('quotes','edit'),
 handle((actor,req)=>write(actor,uuid.parse(req.params.id),send.parse(req.body))));
quotesRouter.post('/:id/decision',requirePermission('quotes','approve'),
 handle((actor,req)=>write(actor,uuid.parse(req.params.id),decision.parse(req.body))));
quotesRouter.post('/:id',requirePermission('clients','view'),(req,res,next)=>
 requirePermission('quotes',req.body?.revision===0?'create':'edit')(req,res,next),
 handle((actor,req)=>write(actor,uuid.parse(req.params.id),saveInput.parse(req.body))));
