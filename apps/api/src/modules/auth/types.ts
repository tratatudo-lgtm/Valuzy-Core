export const ROLES = ['owner', 'admin', 'commercial', 'technician', 'finance'] as const;

export type Role = (typeof ROLES)[number];

export type AuthContext = {
  userId: string;
  tenantId: string;
  role: Role;
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  tenant: {
    id: string;
    name: string;
    slug: string;
  };
};
