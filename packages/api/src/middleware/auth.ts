import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../lib/jwt.js';
import { AppError } from '@sp/shared';

declare module 'express' {
  interface Request {
    context?: {
      userId: string;
      tenantId: string;
      role: string;
      sessionId: string;
    };
  }
}

export interface AuthContext {
  userId: string;
  tenantId: string;
  role: string;
  sessionId: string;
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    throw AppError.unauthenticated('Please sign in to continue.');
  }
  const token = auth.slice(7);
  const payload = verifyAccessToken(token);
  req.context = {
    userId: payload.userId,
    tenantId: payload.tenantId,
    role: payload.role,
    sessionId: payload.sessionId,
  };
  next();
}

export function authorize(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.context) throw AppError.unauthenticated('Please sign in to continue.');
    if (!allowedRoles.includes(req.context.role)) {
      throw AppError.forbidden('You do not have permission to do that.');
    }
    next();
  };
}

export function requireTenant(req: Request, _res: Response, next: NextFunction): void {
  if (!req.context?.tenantId) {
    throw AppError.unauthenticated('No tenant context.');
  }
  next();
}
