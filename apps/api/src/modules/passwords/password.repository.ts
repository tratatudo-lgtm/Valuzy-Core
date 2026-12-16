import { createHash, randomBytes } from 'node:crypto';
import type { PoolClient } from 'pg';
import { withTransaction } from '../../db';
import { AppError, notFound, unauthorized } from '../../lib/errors';
import { hashPassword, verifyPassword } from '../auth/password';
import type { ManagedRole } from '../users/users.policy';

const digest = (code: string) => createHash('sha256').update(code).digest('hex');
const lock = (c: PoolClient, id: string) => c.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[id]);
const scope = (c: PoolClient, id: string) => c.query("select set_config('valuzy_core.password_user',$1,true)",[id]);
const invalidCode = () => new AppError(400,'INVALID_CODE','Código inválido ou expirado.');

async function revokeAndAudit(c: PoolClient, id: string, action: string) {
  await c.query('update valuzy_core.app_sessions set revoked_at=now() where user_id=$1 and revoked_at is null',[id]);
  await c.query("insert into valuzy_core.audit_log (actor_user_id,action,entity,entity_id) values ($1::uuid,$2,'user',$1::uuid::text)",[id,action]);
}

export async function changePassword(id: string, oldPassword: string, newPassword: string) {
  await withTransaction(async c => {
    await lock(c,id);
    const { rows } = await c.query<{password_hash: string}>("select password_hash from valuzy_core.users where id=$1 and status='active'",[id]);
    if (!rows[0] || !await verifyPassword(oldPassword,rows[0].password_hash)) throw unauthorized('Palavra-passe atual incorreta.');
    if (await verifyPassword(newPassword,rows[0].password_hash)) throw new AppError(400,'SAME_PASSWORD','Escolha uma palavra-passe diferente.');
    await scope(c,id);
    await c.query('update valuzy_core.users set password_hash=$1,must_change_password=false,reset_digest=null,reset_expires_at=null where id=$2',[await hashPassword(newPassword),id]);
    await revokeAndAudit(c,id,'password_changed');
  });
}

export async function issueRecovery(actorId: string, id: string, roles: readonly ManagedRole[]) {
  const code = randomBytes(32).toString('hex');
  await withTransaction(async c => {
    await lock(c,id);
    const result = await c.query("update valuzy_core.users set reset_digest=$1,reset_expires_at=now()+interval '30 minutes' where id=$2 and id<>$3 and role=any($4::text[]) and status='active'",[digest(code),id,actorId,roles]);
    if (!result.rowCount) throw notFound('Conta não encontrada ou não gerível.');
    await c.query("insert into valuzy_core.audit_log (actor_user_id,action,entity,entity_id) values ($1,'password_recovery_issued','user',$2)",[actorId,id]);
  });
  return code;
}

export async function recoverPassword(code: string, newPassword: string) {
  await withTransaction(async c => {
    const hashedCode = digest(code);
    const {rows} = await c.query<{id:string}>("select id from valuzy_core.users where reset_digest=$1 and reset_expires_at>now() and status='active' and role in ('admin','commercial','technician','finance')",[hashedCode]);
    const id = rows[0]?.id;
    if (!id) throw invalidCode();
    await lock(c,id);
    const result = await c.query("update valuzy_core.users set password_hash=$1,must_change_password=false,reset_digest=null,reset_expires_at=null where id=$2 and reset_digest=$3 and reset_expires_at>now() and status='active' and role in ('admin','commercial','technician','finance')",[await hashPassword(newPassword),id,hashedCode]);
    if (!result.rowCount) throw invalidCode();
    await revokeAndAudit(c,id,'password_recovered');
  });
}
