import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../../lib/errors';
import { requireAuth } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permissions';
import { clientInput,clientUpdate,clientStatus,clientFilters } from './clients.validation';
import { listClients,createClient,updateClient,setClientStatus } from './clients.repository';

export const clientsRouter=Router();
clientsRouter.use(requireAuth);
clientsRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
const invalid=()=>new AppError(400,'VALIDATION_ERROR','Verifique os dados da ficha, incluindo o NIF e o código de país.');
const safe=(e:unknown)=>e instanceof AppError?e:new AppError(500,'CLIENT_FAILED','Não foi possível concluir a operação.');

clientsRouter.get('/',requirePermission('clients','view'),async(req,res,next)=>{
  try{
    const f=clientFilters.safeParse(req.query);if(!f.success)throw invalid();
    res.json(await listClients(req.auth!.userId,f.data));
  }catch(e){next(safe(e));}
});
clientsRouter.post('/',requirePermission('clients','create'),async(req,res,next)=>{
  try{
    const data=clientInput.safeParse(req.body);if(!data.success)throw invalid();
    res.status(201).json({client:await createClient(req.auth!.userId,data.data)});
  }catch(e){next(safe(e));}
});
clientsRouter.put('/:id',requirePermission('clients','edit'),async(req,res,next)=>{
  try{
    const id=z.string().uuid().safeParse(req.params.id);const data=clientUpdate.safeParse(req.body);
    if(!id.success||!data.success)throw invalid();
    res.json({client:await updateClient(req.auth!.userId,id.data,data.data.data,data.data.version)});
  }catch(e){next(safe(e));}
});
clientsRouter.patch('/:id/status',requirePermission('clients','edit'),async(req,res,next)=>{
  try{
    const id=z.string().uuid().safeParse(req.params.id);const data=clientStatus.safeParse(req.body);
    if(!id.success||!data.success)throw invalid();
    res.json({client:await setClientStatus(req.auth!.userId,id.data,data.data.status,data.data.version)});
  }catch(e){next(safe(e));}
});
