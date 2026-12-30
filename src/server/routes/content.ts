import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import * as contentService from '../services/contentService.js';
import { CONTENT_MODULES } from '../../shared/types/cms.js';

export const contentRouter = Router();

contentRouter.use(requireAuth);

contentRouter.get(
  '/modules',
  requirePermission('content', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: CONTENT_MODULES });
  })
);

// Categories
contentRouter.get(
  '/categories',
  requirePermission('categories', 'view'),
  asyncHandler((req, res) => {
    res.json({ items: contentService.listCategories(req.query.contentType as string | undefined) });
  })
);

contentRouter.post(
  '/categories',
  requirePermission('categories', 'create'),
  asyncHandler((req, res) => {
    const body = z
      .object({
        contentType: z.string().min(1),
        name: z.string().min(1).max(120),
        slug: z.string().max(120).optional(),
        parentId: z.string().nullable().optional(),
        description: z.string().max(500).optional(),
        sortOrder: z.number().int().optional(),
      })
      .parse(req.body);
    res.status(201).json(contentService.createCategory(body, req.auth!.user.id));
  })
);

contentRouter.put(
  '/categories/:id',
  requirePermission('categories', 'update'),
  asyncHandler((req, res) => {
    const body = z
      .object({
        name: z.string().min(1).max(120).optional(),
        slug: z.string().max(120).optional(),
        description: z.string().max(500).optional(),
        sortOrder: z.number().int().optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);
    res.json(contentService.updateCategory(String(req.params.id), body, req.auth!.user.id));
  })
);

contentRouter.delete(
  '/categories/:id',
  requirePermission('categories', 'delete'),
  asyncHandler((req, res) => {
    contentService.deleteCategory(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);

// Tags
contentRouter.get(
  '/tags',
  requirePermission('tags', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: contentService.listTags() });
  })
);

contentRouter.post(
  '/tags',
  requirePermission('tags', 'create'),
  asyncHandler((req, res) => {
    const { name } = z.object({ name: z.string().min(1).max(80) }).parse(req.body);
    res.status(201).json(contentService.createTag(name, req.auth!.user.id));
  })
);

contentRouter.delete(
  '/tags/:id',
  requirePermission('tags', 'delete'),
  asyncHandler((req, res) => {
    contentService.deleteTag(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);

// Unified Content Items
contentRouter.get(
  '/',
  requirePermission('content', 'view'),
  asyncHandler((req, res) => {
    res.json(contentService.listContent(req.query as Record<string, string>));
  })
);

contentRouter.get(
  '/:id',
  requirePermission('content', 'view'),
  asyncHandler((req, res) => {
    res.json(contentService.getContentById(String(req.params.id)));
  })
);

const contentSchema = z.object({
  contentType: z.string().min(1),
  categoryId: z.string().nullable().optional(),
  title: z.string().min(1).max(250),
  slug: z.string().max(250).optional(),
  excerpt: z.string().max(1000).optional(),
  contentHtml: z.string().optional(),
  featuredImageId: z.string().nullable().optional(),
  metadata: z.record(z.unknown()).optional(),
  status: z.enum(['draft', 'review', 'published', 'archived']).optional(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  scheduledAt: z.string().nullable().optional(),
  seo: z.record(z.unknown()).optional(),
  tagIds: z.array(z.string()).optional(),
});

contentRouter.post(
  '/',
  requirePermission('content', 'create'),
  asyncHandler((req, res) => {
    const body = contentSchema.parse(req.body);
    res.status(201).json(contentService.createContent(body, req.auth!.user.id));
  })
);

contentRouter.put(
  '/:id',
  requirePermission('content', 'update'),
  asyncHandler((req, res) => {
    const body = contentSchema.partial().parse(req.body);
    res.json(contentService.updateContent(String(req.params.id), body, req.auth!.user.id));
  })
);

contentRouter.delete(
  '/:id',
  requirePermission('content', 'delete'),
  asyncHandler((req, res) => {
    contentService.deleteContent(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);
