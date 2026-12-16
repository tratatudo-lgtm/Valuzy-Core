import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password';

describe('password', () => {
  it('gera hash diferente do texto original e valida corretamente', async () => {
    const hash = await hashPassword('uma-password-forte-123');

    expect(hash).not.toBe('uma-password-forte-123');
    await expect(verifyPassword('uma-password-forte-123', hash)).resolves.toBe(true);
    await expect(verifyPassword('outra-password', hash)).resolves.toBe(false);
  });
});
