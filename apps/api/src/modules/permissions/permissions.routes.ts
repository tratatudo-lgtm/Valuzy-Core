import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth';
import { AppError } from '../../lib/errors';
import { MODULES, type ModuleId } from './permissions.model';
import { readPermissions, staffPermissions, savePermissions } from './permissions.repository';

export const permissionsRouter=Router();
permissionsRouter.use(requireAuth);
permissionsRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});

const ids=MODULES.map(m=>m.id) as [ModuleId,...ModuleId[]];
const entry=z.object({module:z.enum(ids),view:z.boolean(),create:z.boolean(),edit:z.boolean(),approve:z.boolean()}).strict()
  .refine(p=>p.view || !(p.create || p.edit || p.approve));
const matrix=z.object({permissions:z.array(entry).length(MODULES.length)}).strict()
  .refine(v=>new Set(v.permissions.map(p=>p.module)).size===MODULES.length);
const invalid=()=>new AppError(400,'VALIDATION_ERROR','Permissões inválidas.');
const safe=(e:unknown)=>e instanceof AppError?e:new AppError(500,'PERMISSIONS_FAILED','Não foi possível consultar ou guardar as permissões.');

permissionsRouter.get('/me',async(req,res,next)=>{
  try {res.json({catalog:MODULES,permissions:await readPermissions(req.auth!.userId,req.auth!.role)});}
  catch(e){next(safe(e));}
});

permissionsRouter.get('/:id',requireRole('developer','admin'),async(req,res,next)=>{
  try {
    const id=z.string().uuid().safeParse(req.params.id);if(!id.success)throw invalid();
    res.json({catalog:MODULES,...await staffPermissions(id.data)});
  }catch(e){next(safe(e));}
});

permissionsRouter.put('/:id',requireRole('developer','admin'),async(req,res,next)=>{
  try {
    const id=z.string().uuid().safeParse(req.params.id);const data=matrix.safeParse(req.body);
    if(!id.success || !data.success)throw invalid();
    res.json({permissions:await savePermissions(req.auth!.userId,id.data,data.data.permissions)});
  }catch(e){next(safe(e));}
});
