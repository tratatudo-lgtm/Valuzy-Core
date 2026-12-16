import type { NextFunction, Request, Response } from 'express';
import { config } from '../config';
import { forbidden, unauthorized } from '../lib/errors';
import { verifySession } from '../modules/auth/token';
import type { Role } from '../modules/auth/types';

export const SESSION_COOKIE = 'valuzy_session';

function readToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }

  const cookie = req.cookies?.[SESSION_COOKIE];
  return typeof cookie === 'string' && cookie.length > 0 ? cookie : null;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = readToken(req);

  if (!token) {
    next(unauthorized());
    return;
  }

  const claim = verifySession(token, config.jwtSecret);

  if (!claim) {
    next(unauthorized());
    return;
  }

  req.auth = { userId: claim.sub, tenantId: claim.tid, role: claim.role };
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(unauthorized());
      return;
    }

    if (!roles.includes(req.auth.role)) {
      next(forbidden());
      return;
    }

    next();
  };
}
