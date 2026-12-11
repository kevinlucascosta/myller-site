import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';

type HttpError = Error & {
  statusCode?: number;
  code?: string;
  details?: unknown;
};

export function errorHandler(
  err: HttpError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const statusCode = typeof err.statusCode === 'number' ? err.statusCode : 500;
  const code = typeof err.code === 'string' ? err.code : 'INTERNAL_ERROR';
  const message = statusCode >= 500 && env.isProduction
    ? 'Internal server error.'
    : err.message || 'Internal server error.';

  if (!env.isTest && statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(err.details !== undefined && !env.isProduction ? { details: err.details } : {}),
    },
  });
}
