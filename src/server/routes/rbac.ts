import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import * as rbac from '../services/rbacService.js';
import { listAuditLogs } from '../services/auditService.js';

export const rbacRouter = Router();

rbacRouter.use(requireAuth);

// Users
rbacRouter.get(
  '/users',
  requirePermission('users', 'view'),
  asyncHandler((req, res) => {
    res.json(rbac.listUsers(req.query as Record<string, string>));
  })
);

const createUserSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().max(40).optional(),
  status: z.enum(['active', 'inactive', 'suspended']).optional(),
  roleIds: z.array(z.string().min(1)).min(1),
});

rbacRouter.post(
  '/users',
  requirePermission('users', 'create'),
  asyncHandler((req, res) => {
    const body = createUserSchema.parse(req.body);
    res.status(201).json(rbac.createUser(body, req.auth!.user.id));
  })
);

const updateUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  phone: z.string().max(40).optional(),
  status: z.enum(['active', 'inactive', 'suspended']).optional(),
  roleIds: z.array(z.string().min(1)).min(1).optional(),
});

rbacRouter.put(
  '/users/:id',
  requirePermission('users', 'update'),
  asyncHandler((req, res) => {
    const body = updateUserSchema.parse(req.body);
    res.json(rbac.updateUser(String(req.params.id), body, req.auth!.user.id));
  })
);

rbacRouter.delete(
  '/users/:id',
  requirePermission('users', 'delete'),
  asyncHandler((req, res) => {
    rbac.deleteUser(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);

// Roles
rbacRouter.get(
  '/roles',
  requirePermission('roles', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: rbac.listRoles() });
  })
);

const roleSchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().max(80).optional(),
  description: z.string().max(300).optional(),
  permissionIds: z.array(z.string()).default([]),
});

rbacRouter.post(
  '/roles',
  requirePermission('roles', 'create'),
  asyncHandler((req, res) => {
    const body = roleSchema.parse(req.body);
    res.status(201).json(rbac.createRole(body, req.auth!.user.id));
  })
);

rbacRouter.put(
  '/roles/:id',
  requirePermission('roles', 'update'),
  asyncHandler((req, res) => {
    const body = roleSchema.partial().parse(req.body);
    res.json(rbac.updateRole(String(req.params.id), body, req.auth!.user.id));
  })
);

rbacRouter.delete(
  '/roles/:id',
  requirePermission('roles', 'delete'),
  asyncHandler((req, res) => {
    rbac.deleteRole(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);

// Permissions
rbacRouter.get(
  '/permissions',
  requirePermission('roles', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: rbac.listPermissions() });
  })
);

rbacRouter.post(
  '/permissions',
  requirePermission('roles', 'create'),
  asyncHandler((req, res) => {
    const body = z
      .object({
        module: z.string().min(2).max(50),
        action: z.string().min(2).max(50),
        description: z.string().max(200).optional(),
      })
      .parse(req.body);
    res.status(201).json(rbac.createPermission(body, req.auth!.user.id));
  })
);

// Audit Logs
rbacRouter.get(
  '/audit-logs',
  requirePermission('audit_logs', 'view'),
  asyncHandler((req, res) => {
    res.json(listAuditLogs(req.query as Record<string, string>));
  })
);
