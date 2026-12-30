import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import * as menuService from '../services/menuService.js';

export const menusRouter = Router();

menusRouter.use(requireAuth);

menusRouter.get(
  '/',
  requirePermission('menus', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: menuService.listMenus() });
  })
);

menusRouter.get(
  '/:id',
  requirePermission('menus', 'view'),
  asyncHandler((req, res) => {
    res.json(menuService.getMenuWithItems(String(req.params.id), req.query.preview === 'true'));
  })
);

const menuSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().max(120).optional(),
  location: z.enum(['header', 'footer', 'sidebar', 'mobile', 'custom']),
  description: z.string().max(300).optional(),
  isActive: z.boolean().optional(),
});

menusRouter.post(
  '/',
  requirePermission('menus', 'create'),
  asyncHandler((req, res) => {
    const body = menuSchema.parse(req.body);
    res.status(201).json(menuService.createMenu(body, req.auth!.user.id));
  })
);

menusRouter.put(
  '/:id',
  requirePermission('menus', 'update'),
  asyncHandler((req, res) => {
    const body = menuSchema.partial().parse(req.body);
    res.json(menuService.updateMenu(String(req.params.id), body, req.auth!.user.id));
  })
);

menusRouter.delete(
  '/:id',
  requirePermission('menus', 'delete'),
  asyncHandler((req, res) => {
    menuService.deleteMenu(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);

const menuItemSchema = z.object({
  parentId: z.string().nullable().optional(),
  title: z.string().min(1).max(120),
  linkType: z.enum(['internal', 'external', 'page', 'category', 'custom']),
  url: z.string().max(1000).optional(),
  pageId: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  icon: z.string().max(64).optional(),
  megaMenu: z.record(z.unknown()).optional(),
  openInNewTab: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  roleVisibility: z.array(z.string()).optional(),
  publishAt: z.string().nullable().optional(),
  unpublishAt: z.string().nullable().optional(),
});

menusRouter.post(
  '/:id/items',
  requirePermission('menus', 'create'),
  asyncHandler((req, res) => {
    const body = menuItemSchema.parse(req.body);
    res.status(201).json(menuService.createMenuItem(String(req.params.id), body, req.auth!.user.id));
  })
);

menusRouter.put(
  '/:id/items/:itemId',
  requirePermission('menus', 'update'),
  asyncHandler((req, res) => {
    const body = menuItemSchema.partial().parse(req.body);
    res.json(menuService.updateMenuItem(String(req.params.id), String(req.params.itemId), body, req.auth!.user.id));
  })
);

menusRouter.delete(
  '/:id/items/:itemId',
  requirePermission('menus', 'delete'),
  asyncHandler((req, res) => {
    res.json(menuService.deleteMenuItem(String(req.params.id), String(req.params.itemId), req.auth!.user.id));
  })
);

menusRouter.post(
  '/:id/reorder',
  requirePermission('menus', 'update'),
  asyncHandler((req, res) => {
    const body = z
      .object({
        items: z.array(
          z.object({
            id: z.string().min(1),
            parentId: z.string().nullable(),
            sortOrder: z.number().int(),
          })
        ),
      })
      .parse(req.body);
    res.json(menuService.reorderMenuItems(String(req.params.id), body.items, req.auth!.user.id));
  })
);
