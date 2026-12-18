import 'dotenv/config';
import { z } from 'zod';

const booleanFromEnv = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must have at least 32 characters'),
  WEB_ORIGIN: z.string().url().default('http://localhost:5173'),
  COOKIE_SECURE: booleanFromEnv,
  TRUST_PROXY: booleanFromEnv,
  SESSION_HOURS: z.coerce.number().int().positive().max(168).default(12)
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
  throw new Error(`Invalid environment configuration: ${details}`);
}

export const config = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  databaseUrl: parsed.data.DATABASE_URL,
  jwtSecret: parsed.data.JWT_SECRET,
  webOrigin: parsed.data.WEB_ORIGIN,
  cookieSecure: parsed.data.NODE_ENV === 'production' || parsed.data.COOKIE_SECURE,
  trustProxy: parsed.data.TRUST_PROXY,
  sessionHours: parsed.data.SESSION_HOURS,
  isProduction: parsed.data.NODE_ENV === 'production'
};
