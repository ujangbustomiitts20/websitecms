import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import {
  createDatabaseBackup,
  getSettingsDetailed,
  listBackups,
  sendConfiguredEmail,
  updateSettings,
} from '../services/settingsService.js';
import { cache } from '../config/cache.js';
import { recordAudit } from '../services/auditService.js';

export const settingsRouter = Router();

settingsRouter.use(requireAuth);

settingsRouter.get(
  '/',
  requirePermission('settings', 'view'),
  asyncHandler((_req, res) => {
    res.json(getSettingsDetailed());
  })
);

settingsRouter.put(
  '/',
  requirePermission('settings', 'update'),
  asyncHandler((req, res) => {
    const body = z.record(z.unknown()).parse(req.body);
    res.json(updateSettings(body, req.auth!.user.id));
  })
);

settingsRouter.post(
  '/cache/clear',
  requirePermission('settings', 'update'),
  asyncHandler((req, res) => {
    cache.clear();
    recordAudit({
      userId: req.auth!.user.id,
      action: 'update',
      module: 'settings',
      summary: 'Membersihkan seluruh cache aplikasi',
    });
    res.json({ success: true, cache: cache.stats() });
  })
);

settingsRouter.post(
  '/smtp/test',
  requirePermission('settings', 'update'),
  asyncHandler(async (req, res) => {
    const { to } = z.object({ to: z.string().email() }).parse(req.body);
    const result = await sendConfiguredEmail(
      to,
      'Pengujian SMTP - SitusKampus CMS',
      '<p>Konfigurasi SMTP berhasil diuji dari Admin Panel.</p>'
    );
    res.json(result);
  })
);

settingsRouter.get(
  '/backups',
  requirePermission('settings', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: listBackups() });
  })
);

settingsRouter.post(
  '/backups',
  requirePermission('settings', 'export'),
  asyncHandler((req, res) => {
    res.status(201).json(createDatabaseBackup(req.auth!.user.id));
  })
);
