import type { AuthContext } from '../modules/auth/types';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export {};
