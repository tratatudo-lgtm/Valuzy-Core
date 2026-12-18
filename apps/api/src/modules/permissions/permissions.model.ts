import type { Role } from '../auth/types';

export const MODULES = [
  { id: 'requests', label: 'Pedidos', group: 'Comercial' },
  { id: 'clients', label: 'Clientes', group: 'Comercial' },
  { id: 'leads', label: 'Leads', group: 'Comercial' },
  { id: 'quotes', label: 'Orçamentos', group: 'Comercial' },
  { id: 'work_orders', label: 'Ordens de trabalho', group: 'Operação' },
  { id: 'calendar', label: 'Agenda', group: 'Operação' },
  { id: 'inventory', label: 'Inventário', group: 'Operação' },
  { id: 'invoices', label: 'Faturação', group: 'Financeiro' },
  { id: 'accounts', label: 'Contas correntes', group: 'Financeiro' }
] as const;

export type ModuleId = (typeof MODULES)[number]['id'];
export const ACTIONS = ['view','create','edit','approve'] as const;
export type Action = (typeof ACTIONS)[number];
export type ModulePermission = { module: ModuleId } & Record<Action,boolean>;

export const fullAccess = (role: Role) => ['developer','admin','owner'].includes(role);
export function permitsRoleAction(role: Role, module: ModuleId, action: Action) {
  return role !== 'technician' || ((module === 'work_orders' || module === 'calendar') && (action === 'view' || action === 'edit'));
}
export function effectivePermissions(role: Role, stored: ModulePermission[]): ModulePermission[] {
  return MODULES.map(({id}) => {
    if(fullAccess(role)) return {module:id,view:true,create:true,edit:true,approve:true};
    const row=stored.find(p=>p.module===id);
    const view=permitsRoleAction(role,id,'view') && row?.view===true;
    return {module:id,view,create:view && permitsRoleAction(role,id,'create') && row?.create===true,
      edit:view && permitsRoleAction(role,id,'edit') && row?.edit===true,
      approve:view && permitsRoleAction(role,id,'approve') && row?.approve===true};
  });
}
export function allowed(matrix: ModulePermission[], module: ModuleId, action: Action) {
  const row=matrix.find(p=>p.module===module);
  return row?.view===true && row[action]===true;
}
