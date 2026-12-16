export type ManagedRole = 'admin' | 'commercial' | 'technician' | 'finance';
export const roleNames: Record<ManagedRole, string> = {
  admin: 'Administrador', commercial: 'Comercial', technician: 'Técnico', finance: 'Financeiro'
};
