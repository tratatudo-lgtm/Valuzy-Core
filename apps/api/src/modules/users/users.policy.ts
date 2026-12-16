import type { Role } from '../auth/types';

export const STAFF_ROLES = ['commercial', 'technician', 'finance'] as const;
export const MANAGED_ROLES = ['admin', ...STAFF_ROLES] as const;
export type ManagedRole = (typeof MANAGED_ROLES)[number];

export function manageableRoles(actor: Role): readonly ManagedRole[] {
  if (actor === 'developer') return MANAGED_ROLES;
  if (actor === 'admin') return STAFF_ROLES;
  return [];
}
