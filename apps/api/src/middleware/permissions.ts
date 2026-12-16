import type { Request, Response, NextFunction } from 'express';
import { forbidden, unauthorized } from '../lib/errors';
import { allowed, type Action, type ModuleId } from '../modules/permissions/permissions.model';
import { readPermissions } from '../modules/permissions/permissions.repository';

// Use after requireAuth on every business route, including direct API calls.
export function requirePermission(module: ModuleId, action: Action) {
  return async (req:Request,_res:Response,next:NextFunction)=>{
    if(!req.auth)return next(unauthorized());
    if(req.auth.mustChangePassword)return next(forbidden());
    try {
      const matrix=await readPermissions(req.auth.userId,req.auth.role);
      if(!allowed(matrix,module,action))return next(forbidden());
      next();
    }catch(error){next(error);}
  };
}
