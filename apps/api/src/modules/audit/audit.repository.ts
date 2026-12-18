import { withTransaction } from '../../db';
import { AUDIT_ACTIONS,PAGE_SIZE,pageResult,type AuditAction } from './audit.model';

type EventRow={id:string;action:AuditAction;entity:string;createdAt:string;actor:string;target:string|null;detail:string|null};
type Filters={action?:AuditAction;before?:string;name?:string};

export async function listAudit(actorId:string,filters:Filters) {
  return withTransaction(async c=>{
    // Transaction-local identity; the database independently limits visible rows.
    await c.query("select set_config('valuzy_core.audit_actor',$1,true)",[actorId]);
    await c.query("select set_config('valuzy_core.business_actor',$1,true)",[actorId]);
    const {rows}=await c.query<EventRow>(`
      select a.id::text, a.action,a.entity, a.created_at as "createdAt",
        case when a.actor_user_id is null then 'Sistema / manutenção'
          when viewer.role='developer' or actor.id=viewer.id or actor.role in ('commercial','technician','finance')
          then coalesce(actor.name,'Conta indisponível')
          else 'Responsável autorizado' end as actor,
        coalesce(target.name,client.name,sup.name,item.product,case when a.entity='work_order' then 'OT-'||upper(left(a.entity_id,8))
          when a.entity in ('request','visit','quote') then upper(left(a.entity_id,8)) end) as target,
        case
          when a.action='user_status_changed' and a.metadata->>'status' in ('active','disabled')
            then a.metadata->>'status'
          when a.action='user_created' and a.metadata->>'role' in ('admin','commercial','technician','finance')
            then a.metadata->>'role'
          when a.action='role_changed' and a.metadata->>'new_role' in ('owner','developer','admin','commercial','technician','finance')
            then a.metadata->>'new_role'
          when a.entity='quote' and a.metadata->>'revision' ~ '^[1-9][0-9]{0,9}$'
            then 'V'||(a.metadata->>'revision')
          else null end as detail
      from valuzy_core.audit_log a
      join valuzy_core.users viewer on viewer.id=$1
      left join valuzy_core.users actor on actor.id=a.actor_user_id
      left join valuzy_core.users target on a.entity='user' and target.id::text=a.entity_id
      left join valuzy_core.clients client on a.entity='client' and client.id::text=a.entity_id
      left join valuzy_core.suppliers sup on a.entity='suppliers' and sup.id::text=a.entity_id
      left join valuzy_core.inventory_items item on a.entity='inventory' and item.id::text=a.entity_id
      where a.entity in ('user','client','suppliers','inventory','company','request','visit','quote','work_order') and a.action=any($2::text[])
        and ($3::text is null or a.action=$3)
        and ($4::bigint is null or a.id<$4)
        and ($5::text is null or position(lower($5) in lower(coalesce(target.name,client.name,sup.name,item.product,'')))>0)
      order by a.id desc limit $6`,
      [actorId,AUDIT_ACTIONS,filters.action??null,filters.before??null,filters.name??null,PAGE_SIZE+1]);
    return pageResult(rows);
  });
}
