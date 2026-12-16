import { pool } from '../../db';
import type { Role, SessionUser } from './types';

type LoginRecord = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  mustChangePassword: boolean;
};

export async function findLoginRecord(email: string): Promise<LoginRecord | null> {
  const { rows } = await pool.query<LoginRecord>(
    `select id,
            name,
            email,
            password_hash,
            role, must_change_password as "mustChangePassword"
       from valuzy_core.users
      where lower(email) = lower($1)
        and status = 'active'
      limit 1`,
    [email]
  );

  return rows[0] ?? null;
}

export async function findSessionUser(userId: string): Promise<SessionUser | null> {
  const { rows } = await pool.query<SessionUser>(
    `select id,
            name,
            email,
            role, must_change_password as "mustChangePassword"
       from valuzy_core.users
      where id = $1
        and status = 'active'
      limit 1`,
    [userId]
  );

  return rows[0] ?? null;
}
