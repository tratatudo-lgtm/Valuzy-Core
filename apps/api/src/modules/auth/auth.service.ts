import { registerSession } from './session.repository';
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
    { sub: record.id, role: record.role },
    config.jwtSecret,
    config.sessionHours
  );

  if (!await registerSession(token, record.id, config.sessionHours, record.password_hash)) return null;
  return {
    token,
    user: {
      id: record.id,
      name: record.name,
      email: record.email,
      role: record.role,
      mustChangePassword: record.mustChangePassword
    }
  };
}

export async function getSessionUser(userId: string): Promise<SessionUser | null> {
  return findSessionUser(userId);
}
