import type { Request } from 'express';

export type AccountRole = 'CLIENT' | 'PROVIDER';

export interface AuthenticatedUser {
  id: number;
  email: string;
  role: AccountRole;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}
