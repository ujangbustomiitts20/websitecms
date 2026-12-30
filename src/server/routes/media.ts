import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import * as mediaService from '../services/mediaService.js';
import { getEnv } from '../config/env.js';

export const mediaRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: getEnv().UPLOAD_MAX_SIZE_MB * 1024 * 1024,
    files: 10,
  },
});

mediaRouter.use(requireAuth);

mediaRouter.get(
  '/folders',
  requirePermission('media', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: mediaService.listMediaFolders() });
  })
);

mediaRouter.post(
  '/folders',
  requirePermission('media', 'create'),
  asyncHandler((req, res) => {
    const body = z.object({ name: z.string().min(1).max(100), parentId: z.string().nullable().optional() }).parse(req.body);
    res.status(201).json(mediaService.createMediaFolder(body, req.auth!.user.id));
  })
);

mediaRouter.delete(
  '/folders/:id',
  requirePermission('media', 'delete'),
  asyncHandler((req, res) => {
    mediaService.deleteMediaFolder(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);

mediaRouter.get(
  '/',
  requirePermission('media', 'view'),
  asyncHandler((req, res) => {
    res.json(mediaService.listMedia(req.query as Record<string, string>));
  })
);

mediaRouter.post(
  '/upload',
  requirePermission('media', 'create'),
  upload.array('files', 10),
  asyncHandler(async (req, res) => {
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      throw new AppError(400, 'Tidak ada file yang diunggah', 'NO_FILES');
    }
    const folderId = typeof req.body?.folderId === 'string' && req.body.folderId ? req.body.folderId : null;
    const altText = typeof req.body?.altText === 'string' ? req.body.altText : undefined;
    const caption = typeof req.body?.caption === 'string' ? req.body.caption : undefined;

    const uploaded = [];
    for (const f of files) {
      uploaded.push(await mediaService.processUploadedFile(f, { folderId, altText, caption }, req.auth!.user.id));
    }
    res.status(201).json({ items: uploaded });
  })
);

mediaRouter.put(
  '/:id',
  requirePermission('media', 'update'),
  asyncHandler((req, res) => {
    const body = z
      .object({
        altText: z.string().max(300).optional(),
        caption: z.string().max(500).optional(),
        folderId: z.string().nullable().optional(),
      })
      .parse(req.body);
    res.json(mediaService.updateMedia(String(req.params.id), body, req.auth!.user.id));
  })
);

mediaRouter.delete(
  '/:id',
  requirePermission('media', 'delete'),
  asyncHandler((req, res) => {
    mediaService.deleteMedia(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);
