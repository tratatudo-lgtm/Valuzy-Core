export const ROLES = ['owner', 'admin', 'developer', 'commercial', 'technician', 'finance'] as const;

export type Role = (typeof ROLES)[number];

export type AuthContext = {
  userId: string;
  role: Role;
  mustChangePassword?: boolean;
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
};
