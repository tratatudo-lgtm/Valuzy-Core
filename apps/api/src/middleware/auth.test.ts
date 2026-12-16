import { describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { requireRole } from './auth';
import type { Role } from '../modules/auth/types';

vi.mock('../config', () => ({ config: {} }));
vi.mock('../modules/auth/session.repository', () => ({ resolveSession: vi.fn() }));

describe('acesso ao painel do programador', () => {
  for (const role of ['owner', 'admin', 'commercial', 'technician', 'finance'] as Role[]) {
    it('nega acesso ao perfil ' + role, () => {
      const next = vi.fn();
      requireRole('developer')({ auth: { userId: 'test', role } } as Request, {} as Response, next);
      expect(next.mock.calls[0][0]).toMatchObject({ status: 403 });
    });
  }
  it('nega acesso sem sessão', () => {
    const next = vi.fn();
    requireRole('developer')({} as Request, {} as Response, next);
    expect(next.mock.calls[0][0]).toMatchObject({ status: 401 });
  });
  it('autoriza o programador', () => {
    const next = vi.fn();
    requireRole('developer')({ auth: { userId: 'test', role: 'developer' } } as Request, {} as Response, next);
    expect(next).toHaveBeenCalledWith();
  });
});
