import type { NextFunction, Request, Response } from 'express';
import { validateSessionToken, type SessionContext } from '../services/authService.js';
import { AppError } from './error.js';

export const SESSION_COOKIE_NAME = 'cms_session';
export const CSRF_HEADER_NAME = 'x-csrf-token';

declare global {
  namespace Express {
    interface Request {
      auth?: SessionContext;
    }
  }
}

export function attachSession(req: Request, _res: Response, next: NextFunction) {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const token = cookieToken || bearerToken;

  if (token) {
    const ctx = validateSessionToken(token);
    if (ctx) {
      req.auth = ctx;
    }
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) {
    return next(new AppError(401, 'Autentikasi diperlukan untuk mengakses sumber daya ini', 'UNAUTHORIZED'));
  }
  return next();
}

export function verifyCsrf(req: Request, _res: Response, next: NextFunction) {
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  if (safeMethods.has(req.method)) return next();

  // Bearer token API clients don't rely on ambient cookies
  if (req.headers.authorization?.startsWith('Bearer ')) return next();

  // If authenticated via cookie session, require matching CSRF token header
  if (req.auth && req.cookies?.[SESSION_COOKIE_NAME]) {
    const headerToken = req.headers[CSRF_HEADER_NAME] as string | undefined;
    if (!headerToken || headerToken !== req.auth.csrfToken) {
      return next(new AppError(403, 'CSRF token tidak valid atau tidak ditemukan', 'INVALID_CSRF_TOKEN'));
    }
  }
  return next();
}

export function requirePermission(module: string, action: string) {
  const code = `${module}.${action}`;
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new AppError(401, 'Autentikasi diperlukan', 'UNAUTHORIZED'));
    }
    const { roles, permissions } = req.auth.user;
    if (roles.includes('super_admin') || permissions.includes(code)) {
      return next();
    }
    return next(
      new AppError(403, `Akses ditolak: izin '${code}' diperlukan`, 'FORBIDDEN')
    );
  };
}

export function requireRole(roleSlug: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new AppError(401, 'Autentikasi diperlukan', 'UNAUTHORIZED'));
    }
    if (!req.auth.user.roles.includes(roleSlug)) {
      return next(new AppError(403, `Akses ditolak: role '${roleSlug}' diperlukan`, 'FORBIDDEN'));
    }
    return next();
  };
}
