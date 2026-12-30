import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { asyncHandler, AppError } from '../middleware/error.js';
import { getAllSettings } from '../services/settingsService.js';
import { getActiveTheme } from '../services/themeService.js';
import { getPublicMenuByLocation } from '../services/menuService.js';
import { listLanguages, getDefaultLanguageCode } from '../services/i18nService.js';
import { listContent, getPublicContentBySlug, listCategories } from '../services/contentService.js';
import { getPublicFormBySlug, submitPublicForm, createForm } from '../services/formService.js';
import { resolvePublicPage } from '../services/pageService.js';
import { globalSiteSearch } from '../services/searchService.js';
import { getEnv } from '../config/env.js';

export const publicApiRouter = Router();

const formUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: getEnv().UPLOAD_MAX_SIZE_MB * 1024 * 1024, files: 5 },
});

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Terlalu banyak pengiriman formulir, silakan coba lagi nanti.', code: 'RATE_LIMITED' },
});

publicApiRouter.get(
  '/bootstrap',
  asyncHandler((req, res) => {
    const lang = (req.query.lang as string) || getDefaultLanguageCode();
    const userRoles = req.auth?.user.roles || [];
    res.json({
      lang,
      defaultLang: getDefaultLanguageCode(),
      languages: listLanguages(true),
      settings: getAllSettings({ publicOnly: true }),
      theme: getActiveTheme(),
      menus: {
        header: getPublicMenuByLocation('header', { lang, userRoles }),
        footer: getPublicMenuByLocation('footer', { lang, userRoles }),
        sidebar: getPublicMenuByLocation('sidebar', { lang, userRoles }),
        mobile: getPublicMenuByLocation('mobile', { lang, userRoles }),
      },
    });
  })
);

publicApiRouter.get(
  '/pages',
  asyncHandler((req, res) => {
    const slug = String(req.query.slug || '');
    const lang = (req.query.lang as string) || getDefaultLanguageCode();
    const previewToken = req.query.preview as string | undefined;
    const page = resolvePublicPage(slug, { lang, previewToken });
    if (!page) throw new AppError(404, 'Halaman tidak ditemukan', 'PAGE_NOT_FOUND');
    res.json(page);
  })
);

publicApiRouter.get(
  '/content/:type',
  asyncHandler((req, res) => {
    const lang = (req.query.lang as string) || getDefaultLanguageCode();
    res.json(
      listContent({
        contentType: String(req.params.type),
        categorySlug: req.query.category as string | undefined,
        tagSlug: req.query.tag as string | undefined,
        search: req.query.search as string | undefined,
        sortBy: (req.query.sortBy as string) || 'published_at',
        page: req.query.page,
        limit: req.query.limit,
        publicOnly: true,
        lang,
      })
    );
  })
);

publicApiRouter.get(
  '/content/:type/categories',
  asyncHandler((req, res) => {
    res.json({ items: listCategories(String(req.params.type)) });
  })
);

publicApiRouter.get(
  '/content/:type/:slug',
  asyncHandler((req, res) => {
    const lang = (req.query.lang as string) || getDefaultLanguageCode();
    const item = getPublicContentBySlug(String(req.params.type), String(req.params.slug), lang);
    if (!item) throw new AppError(404, 'Konten tidak ditemukan', 'NOT_FOUND');
    res.json(item);
  })
);

publicApiRouter.get(
  '/search',
  asyncHandler((req, res) => {
    const q = String(req.query.q || '');
    const type = String(req.query.type || 'all');
    const limit = Number(req.query.limit || 20);
    res.json(globalSiteSearch(q, { type, limit }));
  })
);

publicApiRouter.get(
  '/forms/:slug',
  asyncHandler((req, res) => {
    const form = getPublicFormBySlug(String(req.params.slug));
    if (!form) throw new AppError(404, 'Formulir tidak ditemukan', 'FORM_NOT_FOUND');
    res.json(form);
  })
);

publicApiRouter.post(
  '/forms/:slug/submit',
  submitLimiter,
  formUpload.any(),
  asyncHandler(async (req, res) => {
    const files = (req.files as Express.Multer.File[]) || [];
    const result = await submitPublicForm(String(req.params.slug), req.body || {}, files, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    res.status(201).json(result);
  })
);

publicApiRouter.post(
  '/newsletter',
  submitLimiter,
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AppError(400, 'Alamat email tidak valid', 'INVALID_EMAIL');
    }
    let newsletterForm = getPublicFormBySlug('newsletter');
    if (!newsletterForm) {
      newsletterForm = createForm(
        {
          name: 'Newsletter Subscribers',
          slug: 'newsletter',
          description: 'Daftar pelanggan buletin website.',
          fields: [{ name: 'email', label: 'Email', fieldType: 'email', isRequired: true }],
        },
        'system'
      );
    }
    const result = await submitPublicForm('newsletter', { email }, [], {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    res.status(201).json({ ...result, message: 'Terima kasih telah berlangganan buletin kami!' });
  })
);
