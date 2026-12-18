import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { config } from './config';
import { AppError } from './lib/errors';
import { authRouter } from './modules/auth/auth.routes';
import { healthRouter } from './modules/health/health.routes';

import { developerRouter } from './modules/developer/developer.routes';

import { usersRouter } from './modules/users/users.routes';

import { passwordRouter } from './modules/passwords/password.routes';

import { permissionsRouter } from './modules/permissions/permissions.routes';

import { auditRouter } from './modules/audit/audit.routes';

import { clientsRouter } from './modules/clients/clients.routes';

import { sageRouter } from './modules/sage/sage.routes';

import { recordsRouter } from './modules/records/routes';

import { workOrdersRouter } from './modules/work-orders/routes';
import { quotesRouter } from './modules/quotes/routes';
import { visitsRouter } from './modules/visits/routes';
import { technicalVisitsRouter } from './modules/technical-visits/routes';
import { requestsRouter } from './modules/requests/routes';
import { companyRouter } from './modules/company/routes';
export const app = express();

if (config.trustProxy) {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin: config.webOrigin,
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
// Browser mutations must originate from the configured web application.
app.use((req, _res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.get('origin');
    if ((origin && origin !== config.webOrigin) || req.get('sec-fetch-site') === 'cross-site' || (req.cookies?.valuzy_session && !origin)) {
      next(new AppError(403, 'INVALID_ORIGIN', 'Origem não autorizada'));
      return;
    }
  }
  next();
});

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/passwords', passwordRouter);
app.use('/api/developer', developerRouter);
app.use('/api/users', usersRouter);
app.use('/api/permissions', permissionsRouter);
app.use('/api/audit', auditRouter);
app.use('/api/clients', clientsRouter);
app.use('/api/sage', sageRouter);
app.use('/api/quotes',quotesRouter);
app.use('/api/work-orders',workOrdersRouter);
app.use('/api/visits',visitsRouter);
app.use('/api/technical-visits',technicalVisitsRouter);
app.use('/api/requests',requestsRouter);
app.use('/api/company',companyRouter);
app.use('/api/records', recordsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Rota não encontrada' } });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof AppError) {
    res.status(error.status).json({
      error: { code: error.code, message: error.message, details: error.details }
    });
    return;
  }

  console.error('Unhandled request error', error);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Erro interno' } });
});
