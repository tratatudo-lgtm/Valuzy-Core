import { describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { requireAuth, requireSession } from './auth';
import { resolveSession } from '../modules/auth/session.repository';

vi.mock('../config', () => ({ config: { jwtSecret: 'test-secret' } }));
vi.mock('../modules/auth/token', () => ({ verifySession: () => ({ sub: 'user-id', role: 'commercial' }) }));
vi.mock('../modules/auth/session.repository', () => ({ resolveSession: vi.fn() }));

const request = () => ({ headers: { authorization: 'Bearer test' } } as Request);
const user = { id:'user-id',name:'Test',email:'test@example.invalid',role:'commercial' as const };

describe('alteração da palavra-passe inicial',()=>{
  it('bloqueia acesso operacional até alterar',async()=>{
    vi.mocked(resolveSession).mockResolvedValue({...user,mustChangePassword:true});
    const next=vi.fn();
    await requireAuth(request(),{} as Response,next);
    expect(next.mock.calls[0][0]).toMatchObject({status:403});
  });
  it('permite acesso à própria sessão para alteração',async()=>{
    vi.mocked(resolveSession).mockResolvedValue({...user,mustChangePassword:true});
    const next=vi.fn();
    await requireSession(request(),{} as Response,next);
    expect(next).toHaveBeenCalledWith();
  });
  it('permite acesso após alteração',async()=>{
    vi.mocked(resolveSession).mockResolvedValue({...user,mustChangePassword:false});
    const next=vi.fn();
    await requireAuth(request(),{} as Response,next);
    expect(next).toHaveBeenCalledWith();
  });
});
