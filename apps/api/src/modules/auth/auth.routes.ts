import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../../config';
import { AppError, unauthorized } from '../../lib/errors';
import { requireSession, readToken, SESSION_COOKIE } from '../../middleware/auth';
import { revokeSession } from './session.repository';
import { getSessionUser, login } from './auth.service';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(1).max(200)
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'TOO_MANY_ATTEMPTS', message: 'Demasiadas tentativas. Tente novamente mais tarde.' } }
});

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: config.cookieSecure,
  path: '/',
  maxAge: config.sessionHours * 60 * 60 * 1000
};

authRouter.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Dados de acesso inválidos');
    }

    const result = await login(parsed.data.email, parsed.data.password);

    if (!result) {
      throw unauthorized('Credenciais inválidas');
    }

    res.cookie(SESSION_COOKIE, result.token, cookieOptions);
    res.json({ user: result.user });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireSession, async (req, res, next) => {
  try {
    const auth = req.auth;
    if (!auth) {
      throw unauthorized();
    }

    const user = await getSessionUser(auth.userId);

    if (!user) {
      res.clearCookie(SESSION_COOKIE, { path: '/' });
      throw unauthorized();
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const token = readToken(req);
    if (token) await revokeSession(token);
    res.clearCookie(SESSION_COOKIE, { path: '/', httpOnly: true, sameSite: 'lax', secure: config.cookieSecure });
    res.status(204).end();
  } catch (error) { next(error); }
});
