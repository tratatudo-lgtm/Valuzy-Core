import type { NextFunction, Request, Response } from 'express';
import { config } from '../config';
import { forbidden, unauthorized } from '../lib/errors';
import { verifySession } from '../modules/auth/token';
import { resolveSession } from '../modules/auth/session.repository';
import type { Role } from '../modules/auth/types';

export const SESSION_COOKIE = 'valuzy_session';

export function readToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }

  const cookie = req.cookies?.[SESSION_COOKIE];
  return typeof cookie === 'string' && cookie.length > 0 ? cookie : null;
}

export async function requireSession(req: Request, _res: Response, next: NextFunction): Promise<void> {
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

  try {
    const user = await resolveSession(token, claim.sub);
    if (!user) { next(unauthorized()); return; }
    req.auth = { userId: user.id, role: user.role, mustChangePassword: user.mustChangePassword };
    next();
  } catch (error) { next(error); }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  await requireSession(req, res, (error?: unknown) => {
    if (error) return next(error);
    if (req.auth?.mustChangePassword) return next(forbidden('Altere a palavra-passe inicial antes de continuar.'));
    next();
  });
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
