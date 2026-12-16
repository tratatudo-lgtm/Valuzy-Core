import { pool } from '../../db';
import type { Role, SessionUser } from './types';

type LoginRecord = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  tenant_id: string;
  role: Role;
  tenant_name: string;
  tenant_slug: string;
};

export async function findLoginRecord(email: string): Promise<LoginRecord | null> {
  const { rows } = await pool.query<LoginRecord>(
    `select u.id,
            u.name,
            u.email,
            u.password_hash,
            m.tenant_id,
            m.role,
            t.name as tenant_name,
            t.slug as tenant_slug
       from users u
       join memberships m on m.user_id = u.id
       join tenants t on t.id = m.tenant_id
      where lower(u.email) = lower($1)
        and u.status = 'active'
      order by m.created_at asc
      limit 1`,
    [email]
  );

  return rows[0] ?? null;
}

export async function findSessionUser(userId: string, tenantId: string): Promise<SessionUser | null> {
  const { rows } = await pool.query<{
    id: string;
    name: string;
    email: string;
    role: Role;
    tenant_id: string;
    tenant_name: string;
    tenant_slug: string;
  }>(
    `select u.id,
            u.name,
            u.email,
            m.role,
            t.id as tenant_id,
            t.name as tenant_name,
            t.slug as tenant_slug
       from users u
       join memberships m on m.user_id = u.id
       join tenants t on t.id = m.tenant_id
      where u.id = $1
        and m.tenant_id = $2
        and u.status = 'active'
      limit 1`,
    [userId, tenantId]
  );

  const row = rows[0];
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    tenant: { id: row.tenant_id, name: row.tenant_name, slug: row.tenant_slug }
  };
}
