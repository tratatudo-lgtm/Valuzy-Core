import { describe, expect, it } from 'vitest';
import { manageableRoles } from './users.policy';

describe('gestão de utilizadores', () => {
  it('programador gere administradores e funcionários, nunca proprietário ou programador', () => {
    expect(manageableRoles('developer')).toEqual(['admin', 'commercial', 'technician', 'finance']);
  });
  it('administrador gere apenas funcionários', () => {
    expect(manageableRoles('admin')).toEqual(['commercial', 'technician', 'finance']);
  });
  it('outros perfis não podem gerir contas', () => {
    for (const role of ['owner', 'commercial', 'technician', 'finance'] as const) {
      expect(manageableRoles(role)).toEqual([]);
    }
  });
});
