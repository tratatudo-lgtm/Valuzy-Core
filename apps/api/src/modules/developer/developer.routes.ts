import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { pool } from '../../db';

export const developerRouter = Router();

developerRouter.get('/status', requireAuth, requireRole('developer'), async (_req, res) => {
  let database = 'down';
  try {
    await pool.query('select 1');
    database = 'up';
  } catch {
    // Do not expose connection details or errors to the browser.
  }
  res.set('Cache-Control', 'no-store');
  res.json({
    api: 'up',
    database,
    uptimeSeconds: Math.floor(process.uptime())
  });
});
