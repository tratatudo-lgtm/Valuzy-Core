import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth';
import { AppError } from '../../lib/errors';
import { AUDIT_ACTIONS, AUDIT_ROLES } from './audit.model';
import { listAudit } from './audit.repository';

export const auditRouter=Router();
auditRouter.use(requireAuth,requireRole(...AUDIT_ROLES));
auditRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});

const query=z.object({
  action:z.enum(AUDIT_ACTIONS).optional(),
  before:z.string().regex(/^[1-9][0-9]{0,18}$/).refine(v=>v.length<19 || v<='9223372036854775807').optional(),
  name:z.string().trim().min(1).max(120).optional()
}).strict();

auditRouter.get('/',async(req,res,next)=>{
  try {
    const filters=query.safeParse(req.query);
    if(!filters.success)throw new AppError(400,'VALIDATION_ERROR','Filtros inválidos.');
    res.json(await listAudit(req.auth!.userId,filters.data));
  }catch(e){next(e instanceof AppError?e:new AppError(500,'AUDIT_FAILED','Não foi possível consultar a auditoria.'));}
});
