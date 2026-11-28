import type { Request, Response, NextFunction } from 'express';
import { AppError, ERROR_CODES } from '@sp/shared';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = (_req.headers['x-request-id'] as string | undefined) ?? undefined;

  if (err instanceof AppError) {
    const status = err.expose ? err.status : 500;
    res.status(status).json({
      error: {
        code: err.code,
        message: err.expose ? err.message : 'An unexpected error occurred.',
        details: err.details,
        requestId,
      },
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    error: {
      code: ERROR_CODES.INTERNAL,
      message: 'An unexpected error occurred.',
      requestId,
    },
  });
}

export type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

export function asyncHandler(handler: AsyncHandler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
