import { config } from '../../config';
import { findLoginRecord, findSessionUser } from './auth.repository';
import { verifyPassword } from './password';
import { signSession } from './token';
import type { SessionUser } from './types';

export async function login(email: string, password: string): Promise<{ token: string; user: SessionUser } | null> {
  const record = await findLoginRecord(email);

  if (!record) {
    return null;
  }

  const passwordMatches = await verifyPassword(password, record.password_hash);
  if (!passwordMatches) {
    return null;
  }

  const token = signSession(
    { sub: record.id, tid: record.tenant_id, role: record.role },
    config.jwtSecret,
    config.sessionHours
  );

  return {
    token,
    user: {
      id: record.id,
      name: record.name,
      email: record.email,
      role: record.role,
      tenant: { id: record.tenant_id, name: record.tenant_name, slug: record.tenant_slug }
    }
  };
}

export async function getSessionUser(userId: string, tenantId: string): Promise<SessionUser | null> {
  return findSessionUser(userId, tenantId);
}
