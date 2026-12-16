import { createHash } from 'node:crypto';
import { pool, withTransaction } from '../../db';
import type { SessionUser } from './types';

const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export async function registerSession(token: string, userId: string, hours: number, expectedHash: string): Promise<boolean> {
  return withTransaction(async (client) => {
    await client.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[userId]);
    const valid = await client.query('select id from valuzy_core.users where id=$1 and password_hash=$2 and status=\'active\'',[userId,expectedHash]);
    if (!valid.rowCount) return false;
    await client.query("insert into valuzy_core.app_sessions (user_id, token_hash, expires_at) values ($1,$2,now()+$3 * interval '1 hour')", [userId, digest(token), hours]);
    await client.query("insert into valuzy_core.audit_log (actor_user_id,action,entity,entity_id) values ($1::uuid,'login','user',($1::uuid)::text)", [userId]);
    return true;
  });
}

export async function resolveSession(token: string, userId: string): Promise<SessionUser | null> {
  const { rows } = await pool.query<SessionUser>(
    "select u.id,u.name,u.email,u.role,u.must_change_password as \"mustChangePassword\" from valuzy_core.app_sessions s join valuzy_core.users u on u.id=s.user_id where s.token_hash=$1 and u.id=$2 and s.revoked_at is null and s.expires_at>now() and u.status='active'", [digest(token),userId]);
  return rows[0] ?? null;
}

export async function revokeSession(token: string): Promise<void> {
  await withTransaction(async (client) => {
    const {rows} = await client.query<{user_id:string}>("update valuzy_core.app_sessions set revoked_at=now() where token_hash=$1 and revoked_at is null returning user_id",[digest(token)]);
    if(rows[0]) await client.query("insert into valuzy_core.audit_log (actor_user_id,action,entity,entity_id) values ($1::uuid,'logout','user',($1::uuid)::text)",[rows[0].user_id]);
  });
}
