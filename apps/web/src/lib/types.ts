export type Role = 'owner' | 'admin' | 'developer' | 'commercial' | 'technician' | 'finance';

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
};
