import { pool, withTransaction } from '../../db';
import { AppError, notFound } from '../../lib/errors';
import type { ManagedRole } from './users.policy';

type UserRow = {
  id: string; name: string; email: string; role: ManagedRole; status: 'active' | 'disabled';
};

const fields = 'id, name, email, role, status';

export async function listUsers(roles: readonly ManagedRole[]) {
  const { rows } = await pool.query<UserRow>(
    `select ${fields} from valuzy_core.users where role = any($1::text[]) order by name, id`, [roles]
  );
  return rows;
}

export async function createUser(actorId: string, input: { name: string; email: string; role: ManagedRole; hash: string }) {
  try {
    return await withTransaction(async client => {
      const { rows } = await client.query<UserRow>(
        `insert into valuzy_core.users (name,email,role,password_hash) values ($1,$2,$3,$4) returning ${fields}`,
        [input.name, input.email, input.role, input.hash]
      );
      const user = rows[0];
      await client.query("insert into valuzy_core.audit_log (actor_user_id,action,entity,entity_id,metadata) values ($1,'user_created','user',$2,jsonb_build_object('role',$3::text))", [actorId,user.id,user.role]);
      return user;
    });
  } catch (error) {
    if ((error as { code?: string }).code === '23505') throw new AppError(409,'EMAIL_EXISTS','Já existe uma conta com este email.');
    throw error;
  }
}

export async function changeStatus(actorId: string, targetId: string, roles: readonly ManagedRole[], status: UserRow['status']) {
  return withTransaction(async client => {
    await client.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[targetId]);
    const { rows } = await client.query<UserRow>(
      `update valuzy_core.users set status=$1, reset_digest=null, reset_expires_at=null where id=$2 and id<>$3 and role=any($4::text[]) returning ${fields}`, [status,targetId,actorId,roles]
    );
    const user = rows[0];
    if (!user) throw notFound('Conta não encontrada ou não gerível.');
    // Revoke on either transition; a suspended session cannot become valid again.
    await client.query('update valuzy_core.app_sessions set revoked_at=now() where user_id=$1 and revoked_at is null',[targetId]);
    await client.query("insert into valuzy_core.audit_log (actor_user_id,action,entity,entity_id,metadata) values ($1,'user_status_changed','user',$2,jsonb_build_object('status',$3::text))",[actorId,targetId,status]);
    return user;
  });
}
