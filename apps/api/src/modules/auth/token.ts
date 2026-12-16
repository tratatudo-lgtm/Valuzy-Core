import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { ROLES, type Role } from './types';

const ISSUER = 'valuzy-core';
const AUDIENCE = 'valuzy-web';

export type SessionClaim = {
  sub: string;
  role: Role;
};

const isRole = (value: unknown): value is Role => ROLES.includes(value as Role);

export function signSession(claim: SessionClaim, secret: string, expiresInHours: number): string {
  return jwt.sign(claim, secret, {
    algorithm: 'HS256',
    jwtid: randomUUID(),
    issuer: ISSUER,
    audience: AUDIENCE,
    expiresIn: `${expiresInHours}h`
  });
}

export function verifySession(token: string, secret: string): SessionClaim | null {
  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: AUDIENCE
    });

    if (typeof decoded === 'string' || !decoded.sub || typeof decoded.sub !== 'string') {
      return null;
    }

    const role = decoded.role;

    if (!isRole(role)) {
      return null;
    }

    return { sub: decoded.sub, role };
  } catch {
    return null;
  }
}
