import { Router } from 'express';
import { asyncHandler } from '../middleware/error.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { getDashboardOverview } from '../services/dashboardService.js';

export const dashboardRouter = Router();

dashboardRouter.get(
  '/',
  requireAuth,
  requirePermission('dashboard', 'view'),
  asyncHandler((_req, res) => {
    res.json(getDashboardOverview());
  })
);
