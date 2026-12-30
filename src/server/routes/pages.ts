import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import * as pageService from '../services/pageService.js';

export const pagesRouter = Router();

pagesRouter.use(requireAuth);

pagesRouter.get(
  '/templates',
  requirePermission('pages', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: pageService.listPageTemplates() });
  })
);

pagesRouter.get(
  '/components',
  requirePermission('sections', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: pageService.listComponents() });
  })
);

pagesRouter.post(
  '/components',
  requirePermission('sections', 'create'),
  asyncHandler((req, res) => {
    const body = z
      .object({
        type: z.string().min(2).max(64),
        name: z.string().min(2).max(100),
        category: z.string().min(2).max(50),
        description: z.string().max(300).optional(),
        icon: z.string().max(64).optional(),
        schema: z.record(z.unknown()).optional(),
        defaultConfig: z.record(z.unknown()).optional(),
      })
      .parse(req.body);
    res.status(201).json(pageService.registerComponent(body, req.auth!.user.id));
  })
);

pagesRouter.get(
  '/',
  requirePermission('pages', 'view'),
  asyncHandler((req, res) => {
    res.json(pageService.listPages(req.query as Record<string, string>));
  })
);

pagesRouter.get(
  '/:id',
  requirePermission('pages', 'view'),
  asyncHandler((req, res) => {
    res.json(pageService.getPageById(String(req.params.id)));
  })
);

const pageSchema = z.object({
  parentId: z.string().nullable().optional(),
  templateId: z.string().nullable().optional(),
  title: z.string().min(1).max(200),
  slug: z.string().max(200).optional(),
  customPermalink: z.string().max(300).nullable().optional(),
  excerpt: z.string().max(1000).optional(),
  contentHtml: z.string().optional(),
  featuredImageId: z.string().nullable().optional(),
  status: z.enum(['draft', 'review', 'published', 'archived']).optional(),
  isHomepage: z.boolean().optional(),
  scheduledAt: z.string().nullable().optional(),
  seo: z.record(z.unknown()).optional(),
  changeNote: z.string().max(300).optional(),
});

pagesRouter.post(
  '/',
  requirePermission('pages', 'create'),
  asyncHandler((req, res) => {
    const body = pageSchema.parse(req.body);
    res.status(201).json(pageService.createPage(body, req.auth!.user.id));
  })
);

pagesRouter.put(
  '/:id',
  requirePermission('pages', 'update'),
  asyncHandler((req, res) => {
    const body = pageSchema.partial().parse(req.body);
    res.json(pageService.updatePage(String(req.params.id), body, req.auth!.user.id));
  })
);

pagesRouter.delete(
  '/:id',
  requirePermission('pages', 'delete'),
  asyncHandler((req, res) => {
    pageService.deletePage(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);

pagesRouter.post(
  '/:id/duplicate',
  requirePermission('pages', 'create'),
  asyncHandler((req, res) => {
    res.status(201).json(pageService.duplicatePage(String(req.params.id), req.auth!.user.id));
  })
);

// Revisions
pagesRouter.get(
  '/:id/revisions',
  requirePermission('pages', 'view'),
  asyncHandler((req, res) => {
    res.json({ items: pageService.listPageRevisions(String(req.params.id)) });
  })
);

pagesRouter.post(
  '/:id/revisions/:revisionId/restore',
  requirePermission('pages', 'restore'),
  asyncHandler((req, res) => {
    res.json(pageService.restorePageRevision(String(req.params.id), String(req.params.revisionId), req.auth!.user.id));
  })
);

// Page Builder Sections
const sectionSchema = z.object({
  componentType: z.string().min(1),
  title: z.string().max(200).optional(),
  config: z.record(z.unknown()).optional(),
  style: z.record(z.unknown()).optional(),
  visibility: z.record(z.unknown()).optional(),
  dataSource: z.record(z.unknown()).optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

pagesRouter.post(
  '/:id/sections',
  requirePermission('sections', 'create'),
  asyncHandler((req, res) => {
    const body = sectionSchema.parse(req.body);
    res.status(201).json(pageService.addPageSection(String(req.params.id), body, req.auth!.user.id));
  })
);

pagesRouter.put(
  '/:id/sections/:sectionId',
  requirePermission('sections', 'update'),
  asyncHandler((req, res) => {
    const body = sectionSchema.partial().parse(req.body);
    res.json(pageService.updatePageSection(String(req.params.id), String(req.params.sectionId), body, req.auth!.user.id));
  })
);

pagesRouter.delete(
  '/:id/sections/:sectionId',
  requirePermission('sections', 'delete'),
  asyncHandler((req, res) => {
    pageService.deletePageSection(String(req.params.id), String(req.params.sectionId), req.auth!.user.id);
    res.json({ success: true });
  })
);

pagesRouter.post(
  '/:id/sections/reorder',
  requirePermission('sections', 'update'),
  asyncHandler((req, res) => {
    const { sectionIds } = z.object({ sectionIds: z.array(z.string().min(1)) }).parse(req.body);
    res.json({ sections: pageService.reorderPageSections(String(req.params.id), sectionIds, req.auth!.user.id) });
  })
);
