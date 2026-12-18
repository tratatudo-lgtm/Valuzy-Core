import { pool, withTransaction } from '../../db';
import { AppError, notFound } from '../../lib/errors';
import type { Role } from '../auth/types';
import { ACTIONS, MODULES, effectivePermissions, fullAccess, permitsRoleAction, type ModulePermission } from './permissions.model';
import { STAFF_ROLES } from '../users/users.policy';

const columns='module, can_view as "view", can_create as "create", can_edit as "edit", can_approve as "approve"';

export async function readPermissions(id: string, role: Role) {
  if(fullAccess(role)) return effectivePermissions(role,[]);
  const {rows}=await pool.query<ModulePermission>(`select ${columns} from valuzy_core.user_permissions where user_id=$1`,[id]);
  return effectivePermissions(role,rows);
}

export async function staffPermissions(id: string) {
  const {rows}=await pool.query<{name:string;role:Role}>('select name,role from valuzy_core.users where id=$1 and role=any($2::text[])',[id,STAFF_ROLES]);
  if(!rows[0])throw notFound('Funcionário não encontrado ou não gerível.');
  const {name,role}=rows[0];
  const grantable=Object.fromEntries(MODULES.map(({id:module})=>[module,ACTIONS.filter(action=>permitsRoleAction(role,module,action))]));
  return {name,grantable,permissions:await readPermissions(id,role)};
}

export async function savePermissions(actor: string, id: string, permissions: ModulePermission[]) {
  return withTransaction(async c=>{
    await c.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[id]);
    const {rows}=await c.query<{role:Role}>('select role from valuzy_core.users where id=$1 and id<>$2 and role=any($3::text[])',[id,actor,STAFF_ROLES]);
    if(!rows[0])throw notFound('Funcionário não encontrado ou não gerível.');
    const {role}=rows[0];
    if(permissions.some(p=>ACTIONS.some(action=>p[action]&&!permitsRoleAction(role,p.module,action))))
      throw new AppError(400,'ROLE_LIMIT','Estas permissões não podem ser atribuídas a este perfil.');
    const previous=(await c.query<ModulePermission>(`select ${columns} from valuzy_core.user_permissions where user_id=$1 order by module`,[id])).rows;
    for(const p of permissions) {
      if(!permitsRoleAction(role,p.module,'view'))continue;
      await c.query(`insert into valuzy_core.user_permissions(user_id,module,can_view,can_create,can_edit,can_approve)
      values($1,$2,$3,$4,$5,$6) on conflict(user_id,module) do update set
      can_view=excluded.can_view,can_create=excluded.can_create,can_edit=excluded.can_edit,can_approve=excluded.can_approve`,
      [id,p.module,p.view,p.create,p.edit,p.approve]);
    }
    await c.query("insert into valuzy_core.audit_log(actor_user_id,action,entity,entity_id,metadata) values($1,'permissions_changed','user',$2,jsonb_build_object('previous',$3::jsonb,'current',$4::jsonb))",
      [actor,id,JSON.stringify(previous),JSON.stringify(permissions)]);
    return permissions;
  });
}
