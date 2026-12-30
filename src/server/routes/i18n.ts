import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import * as i18nService from '../services/i18nService.js';

export const i18nRouter = Router();

i18nRouter.use(requireAuth);

i18nRouter.get(
  '/languages',
  requirePermission('languages', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: i18nService.listLanguages() });
  })
);

const langSchema = z.object({
  code: z.string().min(2).max(10),
  name: z.string().min(2).max(60),
  nativeName: z.string().min(2).max(60),
  direction: z.enum(['ltr', 'rtl']).optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

i18nRouter.post(
  '/languages',
  requirePermission('languages', 'create'),
  asyncHandler((req, res) => {
    const body = langSchema.parse(req.body);
    res.status(201).json(i18nService.createLanguage(body, req.auth!.user.id));
  })
);

i18nRouter.put(
  '/languages/:id',
  requirePermission('languages', 'update'),
  asyncHandler((req, res) => {
    const body = langSchema.omit({ code: true }).partial().parse(req.body);
    res.json(i18nService.updateLanguage(String(req.params.id), body, req.auth!.user.id));
  })
);

i18nRouter.delete(
  '/languages/:id',
  requirePermission('languages', 'delete'),
  asyncHandler((req, res) => {
    i18nService.deleteLanguage(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);

i18nRouter.get(
  '/translations',
  requirePermission('languages', 'view'),
  asyncHandler((req, res) => {
    res.json({ items: i18nService.listTranslations(req.query as Record<string, string>) });
  })
);

i18nRouter.put(
  '/translations',
  requirePermission('languages', 'update'),
  asyncHandler((req, res) => {
    const body = z
      .object({
        entries: z.array(
          z.object({
            languageCode: z.string().min(2).max(10),
            entityType: z.string().min(1).max(40),
            entityId: z.string().min(1).max(100),
            fieldName: z.string().min(1).max(60),
            translatedValue: z.string(),
          })
        ),
      })
      .parse(req.body);
    i18nService.upsertTranslations(body.entries, req.auth!.user.id);
    res.json({ success: true });
  })
);
