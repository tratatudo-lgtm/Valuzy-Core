import type { Role } from '../auth/types';

export const AUDIT_ACTIONS = ['login','logout','user_created','user_status_changed','role_changed',
  'password_changed','password_recovery_issued','password_recovered','permissions_changed','client_created','client_updated','client_archived','client_reactivated',
  'suppliers_created','suppliers_updated','inventory_created','inventory_updated','company_updated','request_created','request_updated','visit_created','visit_moved','visit_done','visit_cancelled','visit_technical_saved','quote_created','quote_revised','quote_sent','quote_accepted','quote_declined',
  'work_order_created','work_order_assigned','work_order_status_changed'] as const;
export type AuditAction=(typeof AUDIT_ACTIONS)[number];
export const AUDIT_ROLES: readonly Role[]=['developer','admin'];
export const canReadAudit=(role:Role)=>AUDIT_ROLES.includes(role);
export const PAGE_SIZE=25;

export function pageResult<T extends {id:string}>(rows:T[]) {
  const events=rows.slice(0,PAGE_SIZE);
  return {events,nextCursor:rows.length>PAGE_SIZE?events[events.length-1].id:null};
}
