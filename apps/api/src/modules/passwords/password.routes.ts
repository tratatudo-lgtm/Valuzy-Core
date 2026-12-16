import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { AppError } from '../../lib/errors';
import { requireAuth, requireRole, requireSession } from '../../middleware/auth';
import { manageableRoles } from '../users/users.policy';
import { changePassword, issueRecovery, recoverPassword } from './password.repository';

export const passwordRouter = Router();
passwordRouter.use((_req,res,next) => { res.set('Cache-Control','no-store'); next(); });
const limit = rateLimit({ windowMs: 15*60*1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false });
const fresh = z.string().min(12).max(72).refine(v => Buffer.byteLength(v,'utf8') <= 72);
const change = z.object({ oldPassword: z.string().min(1).max(200), newPassword: fresh }).strict();
const reset = z.object({ code: z.string().regex(/^[a-f0-9]{64}$/), newPassword: fresh }).strict();
const bad = () => new AppError(400,'VALIDATION_ERROR','Verifique os dados. A nova palavra-passe deve ter pelo menos 12 caracteres.');
const safe = (e: unknown) => e instanceof AppError ? e : new AppError(500,'PASSWORD_OPERATION_FAILED','Não foi possível concluir a operação.');

passwordRouter.post('/change',requireSession,limit,async(req,res,next)=>{
  try {
    const data=change.safeParse(req.body);
    if(!data.success) throw bad();
    await changePassword(req.auth!.userId,data.data.oldPassword,data.data.newPassword);
    res.status(204).end();
  } catch(e){next(safe(e));}
});

passwordRouter.post('/issue/:id',requireAuth,requireRole('developer','admin'),limit,async(req,res,next)=>{
  try {
    const id=z.string().uuid().safeParse(req.params.id);
    if(!id.success) throw bad();
    const code=await issueRecovery(req.auth!.userId,id.data,manageableRoles(req.auth!.role));
    res.json({code,expiresMinutes:30});
  } catch(e){next(safe(e));}
});

passwordRouter.post('/recover',limit,async(req,res,next)=>{
  try {
    const data=reset.safeParse(req.body);
    if(!data.success) throw bad();
    await recoverPassword(data.data.code,data.data.newPassword);
    res.status(204).end();
  } catch(e){next(safe(e));}
});
