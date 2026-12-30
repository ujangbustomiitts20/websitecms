import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../config/logger.js';

export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(statusCode: number, message: string, code = 'APP_ERROR', details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validasi data gagal',
      code: 'VALIDATION_ERROR',
      details: err.flatten().fieldErrors,
    });
  }

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(err.message, { code: err.code, path: req.path, method: req.method });
    }
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  const anyErr = err as { code?: string; message?: string; status?: number };
  if (anyErr?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({
      error: 'Data duplikat: nilai unik sudah digunakan',
      code: 'DUPLICATE_ENTRY',
    });
  }
  if (anyErr?.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(400).json({
      error: 'Referensi relasi data tidak valid',
      code: 'FOREIGN_KEY_ERROR',
    });
  }

  logger.error('Unhandled server error', {
    message: anyErr?.message || String(err),
    path: req.path,
    method: req.method,
  });

  return res.status(anyErr?.status || 500).json({
    error: 'Terjadi kesalahan internal pada server',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
