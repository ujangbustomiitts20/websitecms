import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import * as redirectService from '../services/redirectService.js';

export const redirectsRouter = Router();

redirectsRouter.use(requireAuth);

redirectsRouter.get(
  '/',
  requirePermission('redirects', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: redirectService.listRedirects() });
  })
);

const redirectSchema = z.object({
  sourcePath: z.string().min(1).max(300),
  targetPath: z.string().min(1).max(500),
  statusCode: z.union([z.literal(301), z.literal(302), z.literal(307), z.literal(308)]).optional(),
  isActive: z.boolean().optional(),
});

redirectsRouter.post(
  '/',
  requirePermission('redirects', 'create'),
  asyncHandler((req, res) => {
    const body = redirectSchema.parse(req.body);
    res.status(201).json(redirectService.createRedirect(body, req.auth!.user.id));
  })
);

redirectsRouter.put(
  '/:id',
  requirePermission('redirects', 'update'),
  asyncHandler((req, res) => {
    const body = redirectSchema.partial().parse(req.body);
    res.json(redirectService.updateRedirect(String(req.params.id), body, req.auth!.user.id));
  })
);

redirectsRouter.delete(
  '/:id',
  requirePermission('redirects', 'delete'),
  asyncHandler((req, res) => {
    redirectService.deleteRedirect(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);
