import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import * as themeService from '../services/themeService.js';

export const themesRouter = Router();

themesRouter.use(requireAuth);

themesRouter.get(
  '/',
  requirePermission('themes', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: themeService.listThemes(), active: themeService.getActiveTheme() });
  })
);

const themeSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  tokens: z.record(z.unknown()).optional(),
  customCss: z.string().max(20000).optional(),
  isActive: z.boolean().optional(),
});

themesRouter.post(
  '/',
  requirePermission('themes', 'create'),
  asyncHandler((req, res) => {
    const body = themeSchema.extend({ name: z.string().min(2).max(120) }).parse(req.body);
    const allowCss = req.auth!.user.roles.includes('super_admin');
    res.status(201).json(themeService.createTheme(body, req.auth!.user.id, allowCss));
  })
);

themesRouter.put(
  '/:id',
  requirePermission('themes', 'update'),
  asyncHandler((req, res) => {
    const body = themeSchema.parse(req.body);
    const allowCss = req.auth!.user.roles.includes('super_admin');
    res.json(themeService.updateTheme(String(req.params.id), body, req.auth!.user.id, allowCss));
  })
);

themesRouter.post(
  '/:id/reset',
  requirePermission('themes', 'restore'),
  asyncHandler((req, res) => {
    res.json(themeService.resetThemeToDefault(String(req.params.id), req.auth!.user.id));
  })
);
