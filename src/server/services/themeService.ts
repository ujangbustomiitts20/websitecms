import { getDb, runInTransaction } from '../db/index.js';
import { cache } from '../config/cache.js';
import { DEFAULT_THEME_TOKENS } from '../db/seed.js';
import { newId, nowIso, safeJsonParse, slugify } from '../utils/crypto.js';
import { sanitizeCustomCss } from '../utils/sanitizer.js';
import { AppError } from '../middleware/error.js';
import { recordAudit } from './auditService.js';
import type { ThemeTokens } from '../../shared/types/cms.js';

export interface ThemeDTO {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  isDefault: boolean;
  tokens: ThemeTokens;
  customCss: string;
  updatedAt: string;
}

function hydrateTheme(row: Record<string, unknown>): ThemeDTO {
  const parsed = safeJsonParse<Partial<ThemeTokens>>(row.tokens_json as string, {});
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    isActive: Boolean(row.is_active),
    isDefault: Boolean(row.is_default),
    tokens: { ...DEFAULT_THEME_TOKENS, ...parsed },
    customCss: String(row.custom_css || ''),
    updatedAt: String(row.updated_at),
  };
}

export function getActiveTheme(): ThemeDTO {
  return cache.getOrSet('theme:active', 300, ['theme'], () => {
    const db = getDb();
    const row = (db.prepare('SELECT * FROM themes WHERE is_active = 1 LIMIT 1').get() ||
      db.prepare('SELECT * FROM themes LIMIT 1').get()) as Record<string, unknown> | undefined;
    if (!row) {
      return {
        id: 'fallback',
        name: 'Default',
        slug: 'default',
        isActive: true,
        isDefault: true,
        tokens: { ...DEFAULT_THEME_TOKENS },
        customCss: '',
        updatedAt: nowIso(),
      };
    }
    return hydrateTheme(row);
  });
}

export function listThemes(): ThemeDTO[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM themes ORDER BY is_active DESC, name ASC').all() as Record<string, unknown>[];
  return rows.map(hydrateTheme);
}

export function updateTheme(
  id: string,
  data: { name?: string; tokens?: Partial<ThemeTokens>; customCss?: string; isActive?: boolean },
  actorId: string,
  allowCustomCss: boolean
): ThemeDTO {
  const db = getDb();
  const row = db.prepare('SELECT * FROM themes WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) throw new AppError(404, 'Tema tidak ditemukan', 'NOT_FOUND');

  const existing = hydrateTheme(row);
  const mergedTokens: ThemeTokens = { ...existing.tokens, ...(data.tokens || {}) };

  let nextCss = existing.customCss;
  if (data.customCss !== undefined) {
    if (!allowCustomCss) {
      throw new AppError(403, 'Hanya Super Administrator yang diizinkan mengubah Custom CSS', 'CUSTOM_CSS_FORBIDDEN');
    }
    nextCss = sanitizeCustomCss(data.customCss);
  }

  const now = nowIso();
  runInTransaction((tx) => {
    if (data.isActive) {
      tx.prepare('UPDATE themes SET is_active = 0').run();
    }
    tx.prepare(
      'UPDATE themes SET name = ?, tokens_json = ?, custom_css = ?, is_active = ?, updated_by = ?, updated_at = ? WHERE id = ?'
    ).run(
      data.name?.trim() || existing.name,
      JSON.stringify(mergedTokens),
      nextCss,
      data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.isActive ? 1 : 0,
      actorId,
      now,
      id
    );
  });

  cache.invalidateTags(['theme', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'themes', entityId: id, summary: `Memperbarui tema: ${data.name || existing.name}` });
  return hydrateTheme(db.prepare('SELECT * FROM themes WHERE id = ?').get(id) as Record<string, unknown>);
}

export function createTheme(data: { name: string; tokens?: Partial<ThemeTokens>; customCss?: string; isActive?: boolean }, actorId: string, allowCustomCss: boolean) {
  const id = newId();
  const now = nowIso();
  const tokens: ThemeTokens = { ...DEFAULT_THEME_TOKENS, ...(data.tokens || {}) };
  const css = allowCustomCss ? sanitizeCustomCss(data.customCss || '') : '';

  runInTransaction((tx) => {
    if (data.isActive) {
      tx.prepare('UPDATE themes SET is_active = 0').run();
    }
    tx.prepare(
      'INSERT INTO themes (id, name, slug, is_active, is_default, tokens_json, custom_css, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)'
    ).run(id, data.name.trim(), slugify(data.name), data.isActive ? 1 : 0, JSON.stringify(tokens), css, actorId, actorId, now, now);
  });

  cache.invalidateTags(['theme', 'public']);
  recordAudit({ userId: actorId, action: 'create', module: 'themes', entityId: id, summary: `Membuat preset tema: ${data.name}` });
  return hydrateTheme(getDb().prepare('SELECT * FROM themes WHERE id = ?').get(id) as Record<string, unknown>);
}

export function resetThemeToDefault(id: string, actorId: string): ThemeDTO {
  const db = getDb();
  const row = db.prepare('SELECT * FROM themes WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) throw new AppError(404, 'Tema tidak ditemukan', 'NOT_FOUND');

  db.prepare('UPDATE themes SET tokens_json = ?, custom_css = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(DEFAULT_THEME_TOKENS),
    '',
    actorId,
    nowIso(),
    id
  );
  cache.invalidateTags(['theme', 'public']);
  recordAudit({ userId: actorId, action: 'restore', module: 'themes', entityId: id, summary: 'Reset tema ke konfigurasi default' });
  return hydrateTheme(db.prepare('SELECT * FROM themes WHERE id = ?').get(id) as Record<string, unknown>);
}

export function buildThemeCssVariables(theme: ThemeDTO): string {
  const t = theme.tokens;
  return `:root {
  --cms-primary: ${t.primaryColor};
  --cms-secondary: ${t.secondaryColor};
  --cms-accent: ${t.accentColor};
  --cms-bg: ${t.backgroundColor};
  --cms-surface: ${t.surfaceColor};
  --cms-text: ${t.textColor};
  --cms-muted: ${t.mutedTextColor};
  --cms-font-body: ${t.fontFamily};
  --cms-font-heading: ${t.headingFontFamily};
  --cms-font-size: ${t.baseFontSize};
  --cms-container-width: ${t.containerWidth};
  --cms-radius: ${t.borderRadius};
}
[data-theme="dark"] {
  --cms-bg: ${t.darkBackgroundColor};
  --cms-surface: ${t.darkSurfaceColor};
  --cms-text: ${t.darkTextColor};
  --cms-muted: #94a3b8;
}`;
}
