import {Router,type Request,type RequestHandler} from 'express';
import {ZodError} from 'zod';
import {requireAuth,requireRole} from '../../middleware/auth';
import {requirePermission} from '../../middleware/permissions';
import {AppError,forbidden} from '../../lib/errors';
import {filters,id,report} from './model';
import {list,load,save} from './repository';

function handle(fn:(actor:string,req:Request)=>Promise<unknown>):RequestHandler{
 return async(req,res,next)=>{
  try{res.json(await fn(req.auth!.userId,req));}
  catch(e){
   if(e instanceof AppError)return next(e);
   const code=(e as {code?:string}).code;
   if(code==='42501')return next(forbidden());
   if(e instanceof ZodError||code==='V0024')return next(new AppError(400,'INVALID','Verifique a ficha técnica e indique o resultado para concluir.'));
   if(code==='V0023')return next(new AppError(409,'STALE','A visita mudou. Atualize a ficha antes de voltar a guardar.'));
   if(code==='V0006')return next(new AppError(409,'NOT_STARTED','A visita ainda não começou.'));
   next(e);
  }
 };
}
export const technicalVisitsRouter=Router();
technicalVisitsRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
technicalVisitsRouter.use(requireAuth,requireRole('technician'),requirePermission('calendar','view'));
technicalVisitsRouter.get('/',handle((actor,req)=>{
 const {from,page}=filters.parse(req.query);
 return list(actor,from,page);
}));
technicalVisitsRouter.get('/:id',handle((actor,req)=>load(actor,id.parse(req.params.id))));
technicalVisitsRouter.put('/:id',requirePermission('calendar','edit'),
 handle((actor,req)=>save(actor,id.parse(req.params.id),report.parse(req.body))));
