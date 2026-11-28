import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

export function requestId(_req: Request, res: Response, next: NextFunction): void {
  const id =
    (_req.headers['x-request-id'] as string | undefined) ?? randomUUID();
  _req.headers['x-request-id'] = id;
  res.setHeader('x-request-id', id);
  next();
}
