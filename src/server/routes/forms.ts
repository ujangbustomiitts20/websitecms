import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import * as formService from '../services/formService.js';

export const formsRouter = Router();

formsRouter.use(requireAuth);

formsRouter.get(
  '/',
  requirePermission('forms', 'view'),
  asyncHandler((_req, res) => {
    res.json({ items: formService.listForms() });
  })
);

formsRouter.get(
  '/:id',
  requirePermission('forms', 'view'),
  asyncHandler((req, res) => {
    res.json(formService.getFormById(String(req.params.id)));
  })
);

const fieldSchema = z.object({
  name: z.string().min(1).max(80),
  label: z.string().min(1).max(150),
  fieldType: z.enum(['text', 'textarea', 'email', 'number', 'phone', 'date', 'dropdown', 'radio', 'checkbox', 'file']),
  placeholder: z.string().max(200).optional(),
  helpText: z.string().max(300).optional(),
  defaultValue: z.string().max(300).optional(),
  isRequired: z.boolean().optional(),
  options: z.array(z.string()).optional(),
  validation: z.record(z.unknown()).optional(),
  conditional: z.record(z.unknown()).optional(),
  sortOrder: z.number().int().optional(),
});

const formSchema = z.object({
  name: z.string().min(2).max(150),
  slug: z.string().max(150).optional(),
  description: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
  settings: z.record(z.unknown()).optional(),
  fields: z.array(fieldSchema).optional(),
});

formsRouter.post(
  '/',
  requirePermission('forms', 'create'),
  asyncHandler((req, res) => {
    const body = formSchema.parse(req.body);
    res.status(201).json(formService.createForm(body, req.auth!.user.id));
  })
);

formsRouter.put(
  '/:id',
  requirePermission('forms', 'update'),
  asyncHandler((req, res) => {
    const body = formSchema.partial().parse(req.body);
    res.json(formService.updateForm(String(req.params.id), body, req.auth!.user.id));
  })
);

formsRouter.delete(
  '/:id',
  requirePermission('forms', 'delete'),
  asyncHandler((req, res) => {
    formService.deleteForm(String(req.params.id), req.auth!.user.id);
    res.json({ success: true });
  })
);

// Submissions management
formsRouter.get(
  '/:id/submissions',
  requirePermission('forms', 'view'),
  asyncHandler((req, res) => {
    res.json(formService.listSubmissions(String(req.params.id), req.query as Record<string, string>));
  })
);

formsRouter.put(
  '/:id/submissions/:subId',
  requirePermission('forms', 'update'),
  asyncHandler((req, res) => {
    const { status } = z.object({ status: z.enum(['new', 'read', 'replied', 'spam', 'archived']) }).parse(req.body);
    formService.updateSubmissionStatus(String(req.params.id), String(req.params.subId), status, req.auth!.user.id);
    res.json({ success: true });
  })
);

formsRouter.delete(
  '/:id/submissions/:subId',
  requirePermission('forms', 'delete'),
  asyncHandler((req, res) => {
    formService.deleteSubmission(String(req.params.id), String(req.params.subId), req.auth!.user.id);
    res.json({ success: true });
  })
);

formsRouter.get(
  '/:id/submissions/export',
  requirePermission('forms', 'export'),
  asyncHandler((req, res) => {
    const format = req.query.format === 'xlsx' ? 'xlsx' : 'csv';
    const result = formService.exportSubmissionsBuffer(String(req.params.id), format);
    res.setHeader('Content-Type', result.mime);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.send(result.buffer);
  })
);
