export type Role = 'owner' | 'admin' | 'commercial' | 'technician' | 'finance';

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};
