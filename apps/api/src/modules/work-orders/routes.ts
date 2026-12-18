import {Router,type Request,type RequestHandler} from 'express';
import {ZodError} from 'zod';
import {requireAuth} from '../../middleware/auth';
import {requirePermission} from '../../middleware/permissions';
import {AppError,forbidden} from '../../lib/errors';
import {assignment,createOrderInput,id,origin,page,progress} from './model';
import {byOrigin,change,create,list,load,team} from './repository';
import {advanceTechnical,listTechnical,loadTechnical} from './technical-repository';

function handle(fn:(actor:string,req:Request)=>Promise<unknown>):RequestHandler{
 return async(req,res,next)=>{
  try{res.json(await fn(req.auth!.userId,req));}
  catch(e){
   if(e instanceof AppError)return next(e);
   if(e instanceof ZodError)return next(new AppError(400,'INVALID','Verifique os dados da ordem de trabalho.'));
   const code=(e as {code?:string}).code;
   if(code==='42501')return next(new AppError(403,'DENIED','Sem autorização para esta operação.'));
   if(code==='V0021')return next(new AppError(409,'TRANSITION','Esta alteração não é possível no estado atual da ordem.'));
   if(code==='V0022')return next(new AppError(409,'TECHNICIAN','Escolha um responsável ativo com acesso a Ordens de trabalho.'));
   next(e);
  }
 };
}

const quoteAccess=[requirePermission('requests','view'),requirePermission('quotes','view')];
const requireGlobalScope:RequestHandler=(req,_res,next)=>{
 if(req.auth!.role==='technician')return next(forbidden());
 next();
};
const technician=(req:Request)=>req.auth!.role==='technician';
const canEdit=requirePermission('work_orders','edit');
export const workOrdersRouter=Router();
workOrdersRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
workOrdersRouter.use(requireAuth,requirePermission('work_orders','view'));
workOrdersRouter.get('/',handle((actor,req)=>(technician(req)?listTechnical:list)(actor,page.parse(req.query.page))));
workOrdersRouter.get('/team',requireGlobalScope,canEdit,handle(team));
workOrdersRouter.get('/source/:requestId/:quoteRevision',...quoteAccess,handle((actor,req)=>byOrigin(actor,
 origin.parse({requestId:req.params.requestId,quoteRevision:Number(req.params.quoteRevision)}))));
workOrdersRouter.get('/:id',handle((actor,req)=>(technician(req)?loadTechnical:load)(actor,id.parse(req.params.id))));
workOrdersRouter.post('/',requireGlobalScope,requirePermission('work_orders','create'),...quoteAccess,
 handle((actor,req)=>create(actor,createOrderInput.parse(req.body))));
workOrdersRouter.patch('/:id/assignment',requireGlobalScope,canEdit,handle((actor,req)=>change(actor,id.parse(req.params.id),assignment.parse(req.body))));
workOrdersRouter.patch('/:id/status',canEdit,handle((actor,req)=>(technician(req)?advanceTechnical:change)(actor,id.parse(req.params.id),progress.parse(req.body))));
