import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { z } from 'zod';

const seedSchema = z.object({
  DATABASE_URL: z.string().min(1),
  SEED_TENANT_NAME: z.string().trim().min(2),
  SEED_TENANT_SLUG: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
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

    const tenant = await client.query<{ id: string }>(
      `insert into tenants (name, slug)
       values ($1, $2)
       on conflict (slug) do update set name = excluded.name
       returning id`,
      [env.SEED_TENANT_NAME, env.SEED_TENANT_SLUG]
    );

    const tenantId = tenant.rows[0].id;
    const passwordHash = await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12);

    const existing = await client.query<{ id: string }>(
      'select id from users where lower(email) = lower($1)',
      [env.SEED_ADMIN_EMAIL]
    );

    let userId: string;

    if (existing.rows[0]) {
      userId = existing.rows[0].id;
      await client.query(
        `update users
            set name = $2,
                password_hash = $3,
                status = 'active'
          where id = $1`,
        [userId, env.SEED_ADMIN_NAME, passwordHash]
      );
    } else {
      const created = await client.query<{ id: string }>(
        `insert into users (email, name, password_hash)
         values (lower($1), $2, $3)
         returning id`,
        [env.SEED_ADMIN_EMAIL, env.SEED_ADMIN_NAME, passwordHash]
      );
      userId = created.rows[0].id;
    }

    await client.query(
      `insert into memberships (tenant_id, user_id, role)
       values ($1, $2, 'owner')
       on conflict (tenant_id, user_id) do update set role = 'owner'`,
      [tenantId, userId]
    );

    await client.query('commit');
    console.log(`Tenant "${env.SEED_TENANT_SLUG}" pronto. Administrador: ${env.SEED_ADMIN_EMAIL}`);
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
