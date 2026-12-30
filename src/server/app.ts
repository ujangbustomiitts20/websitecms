import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { getEnv } from './config/env.js';
import { attachSession, verifyCsrf } from './middleware/auth.js';
import { errorHandler } from './middleware/error.js';
import { authRouter } from './routes/auth.js';
import { rbacRouter } from './routes/rbac.js';
import { dashboardRouter } from './routes/dashboard.js';
import { settingsRouter } from './routes/settings.js';
import { menusRouter } from './routes/menus.js';
import { pagesRouter } from './routes/pages.js';
import { mediaRouter } from './routes/media.js';
import { contentRouter } from './routes/content.js';
import { themesRouter } from './routes/themes.js';
import { formsRouter } from './routes/forms.js';
import { i18nRouter } from './routes/i18n.js';
import { redirectsRouter } from './routes/redirects.js';
import { publicApiRouter } from './routes/publicApi.js';
import { publicSsrRouter } from './ssr/publicRouter.js';
import { manualRouter } from './ssr/manualRouter.js';
import { getUploadsDir } from './services/mediaService.js';

export function createApp() {
  const app = express();
  const env = getEnv();

  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'http:'],
          frameSrc: ["'self'", 'https://www.youtube.com', 'https://youtube.com', 'https://player.vimeo.com', 'https://www.google.com', 'https://www.openstreetmap.org'],
          connectSrc: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Global rate limiter
  app.use(
    '/api',
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: process.env.NODE_ENV === 'test' ? 10000 : env.RATE_LIMIT_MAX_REQUESTS,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  // Stricter rate limit for login brute-force prevention
  app.use(
    '/api/v1/auth/login',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: process.env.NODE_ENV === 'test' ? 1000 : 25,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Terlalu banyak percobaan login. Silakan coba lagi nanti.', code: 'LOGIN_RATE_LIMITED' },
    })
  );

  // Attach authenticated session context if cookie/bearer present
  app.use(attachSession);

  // Static uploads & public assets
  app.use('/uploads', express.static(getUploadsDir(), { maxAge: '7d' }));
  app.use('/public-static', express.static(path.resolve(process.cwd(), 'src/client/public-static'), { maxAge: '1d' }));
  app.use('/manual-images', express.static(path.resolve(process.cwd(), 'docs/manual-images'), { maxAge: '1d' }));
  const distClientDir = path.resolve(process.cwd(), 'dist/client');
  if (fs.existsSync(distClientDir)) {
    app.use('/assets', express.static(distClientDir, { maxAge: '1d' }));
  }

  // Healthcheck endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Public REST API (no CSRF required for public anonymous submissions)
  app.use('/api/v1/public', publicApiRouter);

  // Auth login/logout/me (verifyCsrf protects authenticated mutating calls)
  app.use('/api/v1/auth', verifyCsrf, authRouter);

  // Protected CMS Admin API with CSRF protection
  const api = express.Router();
  api.use(verifyCsrf);
  api.use('/dashboard', dashboardRouter);
  api.use('/settings', settingsRouter);
  api.use('/menus', menusRouter);
  api.use('/pages', pagesRouter);
  api.use('/media', mediaRouter);
  api.use('/content', contentRouter);
  api.use('/themes', themesRouter);
  api.use('/forms', formsRouter);
  api.use('/i18n', i18nRouter);
  api.use('/redirects', redirectsRouter);
  api.use('/', rbacRouter);
  app.use('/api/v1', api);

  // Admin Panel SPA Entry (/admin and /admin/*)
  app.get(['/admin', '/admin/*adminPath'], (_req, res) => {
    const builtHtml = path.resolve(process.cwd(), 'dist/client/admin.html');
    if (fs.existsSync(builtHtml)) {
      return res.sendFile(builtHtml);
    }
    return res.status(200).send(`<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"/><title>Admin Panel Build Required</title></head>
<body style="font-family:sans-serif;padding:2rem"><h1>Admin Panel</h1><p>Jalankan <code>npm run build:client</code> atau akses dev server Vite di port 5173.</p></body></html>`);
  });

  // Live Interactive User Manual (/manual, /panduan) & DOCX Download
  app.use('/', manualRouter);

  // Public Dynamic SSR Website
  app.use('/', publicSsrRouter);

  // Global Error Handler
  app.use(errorHandler);

  return app;
}
