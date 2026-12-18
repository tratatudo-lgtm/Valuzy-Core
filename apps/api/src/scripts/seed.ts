import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { z } from 'zod';

const seedSchema = z.object({
  DATABASE_URL: z.string().min(1),
  SEED_ADMIN_NAME: z.string().trim().min(2),
  SEED_ADMIN_EMAIL: z.string().trim().email(),
  SEED_ADMIN_PASSWORD: z.string().min(12, 'SEED_ADMIN_PASSWORD must have at least 12 characters')
});

const parsed = seedSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
  throw new Error(`Configuração de seed inválida: ${details}`);
}

const env = parsed.data;
const pool = new Pool({ connectionString: env.DATABASE_URL });

async function main(): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('begin');

    const passwordHash = await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12);

    const existing = await client.query<{ id: string }>(
      'select id from valuzy_core.users where lower(email) = lower($1)',
      [env.SEED_ADMIN_EMAIL]
    );

    if (existing.rows[0]) {
      await client.query(
        `update valuzy_core.users
            set name = $2,
                password_hash = $3,
                role = 'owner',
                status = 'active'
          where id = $1`,
        [existing.rows[0].id, env.SEED_ADMIN_NAME, passwordHash]
      );
    } else {
      await client.query(
        `insert into valuzy_core.users (email, name, password_hash, role)
         values (lower($1), $2, $3, 'owner')`,
        [env.SEED_ADMIN_EMAIL, env.SEED_ADMIN_NAME, passwordHash]
      );
    }

    await client.query('commit');
    console.log(`Administrador pronto: ${env.SEED_ADMIN_EMAIL}`);
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error('Falha ao criar dados iniciais', error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
