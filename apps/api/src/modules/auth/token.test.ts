import { describe, expect, it } from 'vitest';
import { signSession, verifySession } from './token';

const secret = 'test-secret-with-at-least-32-characters';
const otherSecret = 'another-secret-with-at-least-32-chars';

describe('sessão', () => {
  it('assina e verifica os dados da sessão', () => {
    const token = signSession({ sub: 'user-1', role: 'admin' }, secret, 1);
    const claim = verifySession(token, secret);

    expect(claim).toEqual({ sub: 'user-1', role: 'admin' });
  });

  it('aceita o perfil de programador', () => {
    const token = signSession({ sub: 'user-2', role: 'developer' }, secret, 1);
    expect(verifySession(token, secret)).toEqual({ sub: 'user-2', role: 'developer' });
  });

  it('rejeita token assinado com outro segredo', () => {
    const token = signSession({ sub: 'user-1', role: 'admin' }, secret, 1);
    expect(verifySession(token, otherSecret)).toBeNull();
  });

  it('rejeita token inválido', () => {
    expect(verifySession('not-a-token', secret)).toBeNull();
  });

  it('rejeita papel desconhecido', () => {
    const token = signSession({ sub: 'user-1', role: 'unknown' as never }, secret, 1);
    expect(verifySession(token, secret)).toBeNull();
  });
});
