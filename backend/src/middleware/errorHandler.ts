import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors.js';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  const status = err instanceof AppError ? err.statusCode : 500;
  const payload = {
    message: err.message || 'Internal server error',
    ...(err instanceof AppError && err.details ? { details: err.details } : {})
  };
  if (status === 500) {
    console.error(err);
  }
  return res.status(status).json(payload);
}
