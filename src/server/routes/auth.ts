import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, SESSION_COOKIE_NAME } from '../middleware/auth.js';
import { changePassword, loginWithPassword, logoutSession } from '../services/authService.js';
import { getEnv } from '../config/env.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.post(
  '/login',
  asyncHandler((req, res) => {
    const body = loginSchema.parse(req.body);
    const result = loginWithPassword(body.email, body.password, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    const env = getEnv();
    res.cookie(SESSION_COOKIE_NAME, result.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      expires: new Date(result.expiresAt),
      path: '/',
    });

    res.json({
      user: result.user,
      csrfToken: result.csrfToken,
      expiresAt: result.expiresAt,
    });
  })
);

authRouter.post(
  '/logout',
  asyncHandler((req, res) => {
    const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    logoutSession(token || '', req.auth?.user.id);
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.json({ success: true });
  })
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler((req, res) => {
    res.json({
      user: req.auth!.user,
      csrfToken: req.auth!.csrfToken,
    });
  })
);

const changePassSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

authRouter.post(
  '/change-password',
  requireAuth,
  asyncHandler((req, res) => {
    const body = changePassSchema.parse(req.body);
    changePassword(req.auth!.user.id, body.currentPassword, body.newPassword);
    res.json({ success: true });
  })
);
