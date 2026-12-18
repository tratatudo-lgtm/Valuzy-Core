import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth';
import { AppError, forbidden } from '../../lib/errors';
import { hashPassword } from '../auth/password';
import { MANAGED_ROLES, manageableRoles } from './users.policy';
import { createUser, changeStatus, listUsers } from './users.repository';

export const usersRouter = Router();
usersRouter.use(requireAuth, requireRole('developer','admin'));
usersRouter.use((_req,res,next) => { res.set('Cache-Control','no-store'); next(); });

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254).transform(v => v.toLowerCase()),
  role: z.enum(MANAGED_ROLES),
  password: z.string().min(12).max(72).refine(v => Buffer.byteLength(v,'utf8') <= 72)
}).strict();

const statusSchema = z.object({ status: z.enum(['active','disabled']) }).strict();
const invalid = () => new AppError(400,'VALIDATION_ERROR','Verifique os dados. A palavra-passe deve ter pelo menos 12 caracteres e no máximo 72 bytes.');
const safeError = (error: unknown) => error instanceof AppError ? error : new AppError(500,'USER_OPERATION_FAILED','Não foi possível concluir a operação.');

usersRouter.get('/', async (req,res,next) => {
  try {
    const roles = manageableRoles(req.auth!.role);
    res.json({ users: await listUsers(roles), roles });
  } catch (error) { next(safeError(error)); }
});

usersRouter.post('/', async (req,res,next) => {
  try {
    const input = createSchema.safeParse(req.body);
    if (!input.success) throw invalid();
    if (!manageableRoles(req.auth!.role).includes(input.data.role)) throw forbidden();
    const { password, ...user } = input.data;
    const created = await createUser(req.auth!.userId, { ...user, hash: await hashPassword(password) });
    res.status(201).json({ user: created });
  } catch (error) { next(safeError(error)); }
});

usersRouter.patch('/:id/status', async (req,res,next) => {
  try {
    const id = z.string().uuid().safeParse(req.params.id);
    const input = statusSchema.safeParse(req.body);
    if (!id.success || !input.success) throw new AppError(400,'VALIDATION_ERROR','Dados inválidos.');
    res.json({ user: await changeStatus(req.auth!.userId,id.data,manageableRoles(req.auth!.role),input.data.status) });
  } catch (error) { next(safeError(error)); }
});
