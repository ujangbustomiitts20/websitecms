import { getDb, runInTransaction } from '../db/index.js';
import { cache } from '../config/cache.js';
import { clampPagination, newId, nowIso, safeJsonParse, slugify } from '../utils/crypto.js';
import { sanitizeRichHtml } from '../utils/sanitizer.js';
import { AppError } from '../middleware/error.js';
import { recordAudit } from './auditService.js';
import { sectionDataSourceSchema, sectionStyleSchema, sectionVisibilitySchema } from '../../shared/schemas/components.js';
import type { PageSectionDTO, SeoMetadata } from '../../shared/types/cms.js';

export interface PageInput {
  parentId?: string | null;
  templateId?: string | null;
  title: string;
  slug?: string;
  customPermalink?: string | null;
  excerpt?: string;
  contentHtml?: string;
  featuredImageId?: string | null;
  status?: 'draft' | 'review' | 'published' | 'archived';
  isHomepage?: boolean;
  scheduledAt?: string | null;
  seo?: SeoMetadata;
  changeNote?: string;
}

function hydrateSection(row: Record<string, unknown>): PageSectionDTO {
  return {
    id: String(row.id),
    pageId: String(row.page_id),
    componentType: String(row.component_type),
    title: String(row.title || ''),
    config: safeJsonParse(row.config_json as string, {}),
    style: safeJsonParse(row.style_json as string, {}),
    visibility: safeJsonParse(row.visibility_json as string, { desktop: true, tablet: true, mobile: true }),
    dataSource: safeJsonParse(row.data_source_json as string, { mode: 'static' }),
    sortOrder: Number(row.sort_order || 0),
    isActive: Boolean(row.is_active),
  };
}

function hydratePage(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    parentId: (row.parent_id as string) || null,
    templateId: (row.template_id as string) || null,
    templateSlug: (row.template_slug as string) || 'default',
    templateLayout: safeJsonParse(row.template_layout_json as string, { container: 'default', showHeader: true, showFooter: true, showSidebar: false }),
    title: String(row.title),
    slug: String(row.slug),
    customPermalink: (row.custom_permalink as string) || null,
    excerpt: String(row.excerpt || ''),
    contentHtml: String(row.content_html || ''),
    featuredImageId: (row.featured_image_id as string) || null,
    featuredImageUrl: (row.featured_image_url as string) || null,
    status: String(row.status),
    isHomepage: Boolean(row.is_homepage),
    publishedAt: (row.published_at as string) || null,
    scheduledAt: (row.scheduled_at as string) || null,
    seo: safeJsonParse<SeoMetadata>(row.seo_json as string, {}),
    previewToken: (row.preview_token as string) || null,
    createdBy: (row.created_by as string) || null,
    updatedBy: (row.updated_by as string) || null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function createPageRevisionSnapshot(pageId: string, actorId: string | null, changeNote: string) {
  const db = getDb();
  const page = db.prepare('SELECT * FROM pages WHERE id = ?').get(pageId);
  if (!page) return;
  const sections = db.prepare('SELECT * FROM page_sections WHERE page_id = ? ORDER BY sort_order ASC').all(pageId);
  const maxVer = (
    db.prepare('SELECT COALESCE(MAX(version_number), 0) as v FROM page_revisions WHERE page_id = ?').get(pageId) as { v: number }
  ).v;

  db.prepare(
    'INSERT INTO page_revisions (id, page_id, version_number, snapshot_json, change_note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(newId(), pageId, maxVer + 1, JSON.stringify({ page, sections }), changeNote || `Revisi v${maxVer + 1}`, actorId, nowIso());
}

export function listPageTemplates() {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM page_templates WHERE is_active = 1 ORDER BY name ASC').all() as Record<string, unknown>[];
  return rows.map((r) => ({
    ...r,
    layoutConfig: safeJsonParse(r.layout_config_json as string, {}),
  }));
}

export function listComponents() {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM components WHERE is_active = 1 ORDER BY sort_order ASC').all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    name: r.name,
    category: r.category,
    description: r.description,
    icon: r.icon,
    schema: safeJsonParse(r.schema_json as string, {}),
    defaultConfig: safeJsonParse(r.default_config_json as string, {}),
    isActive: Boolean(r.is_active),
    sortOrder: r.sort_order,
  }));
}

export function registerComponent(
  data: { type: string; name: string; category: string; description?: string; icon?: string; schema?: Record<string, unknown>; defaultConfig?: Record<string, unknown> },
  actorId: string
) {
  const db = getDb();
  const id = newId();
  const now = nowIso();
  const type = slugify(data.type).replace(/-/g, '_');
  const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM components').get() as { m: number }).m;
  db.prepare(
    'INSERT INTO components (id, type, name, category, description, icon, schema_json, default_config_json, is_active, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)'
  ).run(
    id,
    type,
    data.name,
    data.category,
    data.description || '',
    data.icon || 'box',
    JSON.stringify(data.schema || {}),
    JSON.stringify(data.defaultConfig || {}),
    maxOrder + 1,
    now,
    now
  );
  recordAudit({ userId: actorId, action: 'create', module: 'sections', entityId: id, summary: `Mendaftarkan komponen Page Builder baru: ${type}` });
  return listComponents().find((c) => c.id === id);
}

export function listPages(query: { page?: unknown; limit?: unknown; search?: string; status?: string }) {
  const db = getDb();
  const { page, limit, offset } = clampPagination(query.page, query.limit);
  const where = ['p.deleted_at IS NULL'];
  const params: unknown[] = [];

  if (query.search) {
    where.push('(p.title LIKE ? OR p.slug LIKE ? OR p.custom_permalink LIKE ?)');
    const q = `%${query.search}%`;
    params.push(q, q, q);
  }
  if (query.status) {
    where.push('p.status = ?');
    params.push(query.status);
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const total = (db.prepare(`SELECT COUNT(*) as c FROM pages p ${whereSql}`).get(...params) as { c: number }).c;

  const rows = db
    .prepare(
      `SELECT p.*, pt.slug as template_slug, pt.layout_config_json as template_layout_json,
              m.url as featured_image_url,
              (SELECT COUNT(*) FROM page_sections ps WHERE ps.page_id = p.id) as section_count
       FROM pages p
       LEFT JOIN page_templates pt ON pt.id = p.template_id
       LEFT JOIN media m ON m.id = p.featured_image_id
       ${whereSql}
       ORDER BY p.is_homepage DESC, p.updated_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Record<string, unknown>[];

  return {
    items: rows.map((r) => ({ ...hydratePage(r), sectionCount: Number(r.section_count || 0) })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export function getPageById(id: string) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, pt.slug as template_slug, pt.layout_config_json as template_layout_json, m.url as featured_image_url
       FROM pages p
       LEFT JOIN page_templates pt ON pt.id = p.template_id
       LEFT JOIN media m ON m.id = p.featured_image_id
       WHERE p.id = ? AND p.deleted_at IS NULL`
    )
    .get(id) as Record<string, unknown> | undefined;

  if (!row) throw new AppError(404, 'Halaman tidak ditemukan', 'NOT_FOUND');

  const sections = (
    db.prepare('SELECT * FROM page_sections WHERE page_id = ? ORDER BY sort_order ASC, created_at ASC').all(id) as Record<string, unknown>[]
  ).map(hydrateSection);

  return { ...hydratePage(row), sections };
}

function normalizePermalink(val?: string | null): string | null {
  if (!val || !val.trim()) return null;
  const cleaned = val.trim().replace(/^\/+|\/+$/g, '');
  return cleaned ? `/${cleaned}` : null;
}

export function createPage(data: PageInput, actorId: string) {
  const db = getDb();
  const id = newId();
  const now = nowIso();
  const slug = slugify(data.slug || data.title);
  const permalink = normalizePermalink(data.customPermalink);
  const status = data.status || 'draft';
  const publishedAt = status === 'published' ? now : null;
  const cleanHtml = sanitizeRichHtml(data.contentHtml || '');

  const defaultTpl = db.prepare("SELECT id FROM page_templates WHERE slug = 'default'").get() as { id: string } | undefined;

  runInTransaction((tx) => {
    if (data.isHomepage) {
      tx.prepare('UPDATE pages SET is_homepage = 0').run();
    }
    tx.prepare(
      `INSERT INTO pages (id, parent_id, template_id, title, slug, custom_permalink, excerpt, content_html, featured_image_id, status, is_homepage, published_at, scheduled_at, seo_json, preview_token, created_by, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      data.parentId || null,
      data.templateId || defaultTpl?.id || null,
      data.title.trim(),
      slug,
      permalink,
      data.excerpt || '',
      cleanHtml,
      data.featuredImageId || null,
      status,
      data.isHomepage ? 1 : 0,
      publishedAt,
      data.scheduledAt || null,
      JSON.stringify(data.seo || {}),
      newId(),
      actorId,
      actorId,
      now,
      now
    );

    if (data.featuredImageId) {
      tx.prepare(
        'INSERT OR IGNORE INTO media_usages (id, media_id, entity_type, entity_id, field_name, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(newId(), data.featuredImageId, 'page', id, 'featured_image', now);
    }
  });

  createPageRevisionSnapshot(id, actorId, data.changeNote || 'Halaman dibuat');
  cache.invalidateTags(['pages', 'menus', 'sitemap', 'public']);
  recordAudit({ userId: actorId, action: 'create', module: 'pages', entityId: id, summary: `Membuat halaman: ${data.title} (/${slug})` });
  return getPageById(id);
}

export function updatePage(id: string, data: Partial<PageInput>, actorId: string) {
  const existing = getPageById(id);
  const now = nowIso();

  const nextStatus = data.status ?? (existing.status as PageInput['status']);
  const nextSlug = data.slug !== undefined ? slugify(data.slug) : existing.slug;
  const nextPermalink = data.customPermalink !== undefined ? normalizePermalink(data.customPermalink) : existing.customPermalink;
  const nextHtml = data.contentHtml !== undefined ? sanitizeRichHtml(data.contentHtml) : existing.contentHtml;
  const nextPublishedAt =
    nextStatus === 'published' && !existing.publishedAt ? now : existing.publishedAt;

  runInTransaction((tx) => {
    if (data.isHomepage) {
      tx.prepare('UPDATE pages SET is_homepage = 0 WHERE id != ?').run(id);
    }
    tx.prepare(
      `UPDATE pages SET
        parent_id = ?, template_id = ?, title = ?, slug = ?, custom_permalink = ?,
        excerpt = ?, content_html = ?, featured_image_id = ?, status = ?, is_homepage = ?,
        published_at = ?, scheduled_at = ?, seo_json = ?, updated_by = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      data.parentId !== undefined ? data.parentId : existing.parentId,
      data.templateId !== undefined ? data.templateId : existing.templateId,
      data.title !== undefined ? data.title.trim() : existing.title,
      nextSlug,
      nextPermalink,
      data.excerpt !== undefined ? data.excerpt : existing.excerpt,
      nextHtml,
      data.featuredImageId !== undefined ? data.featuredImageId : existing.featuredImageId,
      nextStatus,
      data.isHomepage !== undefined ? (data.isHomepage ? 1 : 0) : existing.isHomepage ? 1 : 0,
      nextPublishedAt,
      data.scheduledAt !== undefined ? data.scheduledAt : existing.scheduledAt,
      data.seo !== undefined ? JSON.stringify(data.seo) : JSON.stringify(existing.seo),
      actorId,
      now,
      id
    );

    if (data.featuredImageId !== undefined) {
      tx.prepare("DELETE FROM media_usages WHERE entity_type = 'page' AND entity_id = ? AND field_name = 'featured_image'").run(id);
      if (data.featuredImageId) {
        tx.prepare(
          'INSERT OR IGNORE INTO media_usages (id, media_id, entity_type, entity_id, field_name, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(newId(), data.featuredImageId, 'page', id, 'featured_image', now);
      }
    }
  });

  createPageRevisionSnapshot(id, actorId, data.changeNote || 'Halaman diperbarui');
  cache.invalidateTags(['pages', 'menus', 'sitemap', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'pages', entityId: id, summary: `Memperbarui halaman: ${data.title || existing.title}` });
  return getPageById(id);
}

export function deletePage(id: string, actorId: string) {
  const existing = getPageById(id);
  if (existing.isHomepage) {
    throw new AppError(400, 'Halaman utama (homepage) tidak dapat dihapus sebelum menetapkan homepage lain', 'HOMEPAGE_DELETE_FORBIDDEN');
  }
  const db = getDb();
  const now = nowIso();
  db.prepare('UPDATE pages SET deleted_at = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(now, actorId, now, id);
  cache.invalidateTags(['pages', 'menus', 'sitemap', 'public']);
  recordAudit({ userId: actorId, action: 'delete', module: 'pages', entityId: id, summary: `Menghapus halaman: ${existing.title}` });
}

export function duplicatePage(id: string, actorId: string) {
  const orig = getPageById(id);
  const newSlug = `${orig.slug}-copy-${Date.now().toString().slice(-4)}`;
  const copy = createPage(
    {
      parentId: orig.parentId,
      templateId: orig.templateId,
      title: `${orig.title} (Salinan)`,
      slug: newSlug,
      excerpt: orig.excerpt,
      contentHtml: orig.contentHtml,
      featuredImageId: orig.featuredImageId,
      status: 'draft',
      isHomepage: false,
      seo: orig.seo,
      changeNote: `Duplikasi dari halaman ${orig.slug}`,
    },
    actorId
  );

  const db = getDb();
  const now = nowIso();
  const ins = db.prepare(
    `INSERT INTO page_sections (id, page_id, component_type, title, config_json, style_json, visibility_json, data_source_json, sort_order, is_active, created_by, updated_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const s of orig.sections) {
    ins.run(
      newId(),
      copy.id,
      s.componentType,
      s.title,
      JSON.stringify(s.config),
      JSON.stringify(s.style),
      JSON.stringify(s.visibility),
      JSON.stringify(s.dataSource),
      s.sortOrder,
      s.isActive ? 1 : 0,
      actorId,
      actorId,
      now,
      now
    );
  }
  createPageRevisionSnapshot(copy.id, actorId, 'Sections disalin dari halaman asli');
  return getPageById(copy.id);
}

// Page Revisions
export function listPageRevisions(pageId: string) {
  getPageById(pageId);
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.id, r.page_id, r.version_number, r.change_note, r.created_by, r.created_at, u.name as author_name
       FROM page_revisions r
       LEFT JOIN users u ON u.id = r.created_by
       WHERE r.page_id = ?
       ORDER BY r.version_number DESC`
    )
    .all(pageId);
  return rows;
}

export function restorePageRevision(pageId: string, revisionId: string, actorId: string) {
  const db = getDb();
  const rev = db.prepare('SELECT * FROM page_revisions WHERE id = ? AND page_id = ?').get(revisionId, pageId) as
    | { id: string; version_number: number; snapshot_json: string }
    | undefined;
  if (!rev) throw new AppError(404, 'Revisi halaman tidak ditemukan', 'NOT_FOUND');

  const snapshot = safeJsonParse<{ page: Record<string, unknown>; sections: Record<string, unknown>[] }>(rev.snapshot_json, {
    page: {},
    sections: [],
  });
  if (!snapshot.page || !snapshot.page.title) {
    throw new AppError(400, 'Data snapshot revisi rusak', 'INVALID_REVISION');
  }

  const now = nowIso();
  runInTransaction((tx) => {
    const p = snapshot.page;
    tx.prepare(
      `UPDATE pages SET
        title = ?, excerpt = ?, content_html = ?, template_id = ?, featured_image_id = ?,
        seo_json = ?, updated_by = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      p.title,
      p.excerpt || '',
      p.content_html || '',
      p.template_id || null,
      p.featured_image_id || null,
      p.seo_json || '{}',
      actorId,
      now,
      pageId
    );

    tx.prepare('DELETE FROM page_sections WHERE page_id = ?').run(pageId);
    const ins = tx.prepare(
      `INSERT INTO page_sections (id, page_id, component_type, title, config_json, style_json, visibility_json, data_source_json, sort_order, is_active, created_by, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const s of snapshot.sections || []) {
      ins.run(
        newId(),
        pageId,
        s.component_type,
        s.title || '',
        s.config_json || '{}',
        s.style_json || '{}',
        s.visibility_json || '{"desktop":true,"tablet":true,"mobile":true}',
        s.data_source_json || '{"mode":"static"}',
        Number(s.sort_order || 0),
        s.is_active === 0 ? 0 : 1,
        actorId,
        actorId,
        now,
        now
      );
    }
  });

  createPageRevisionSnapshot(pageId, actorId, `Restore dari revisi v${rev.version_number}`);
  cache.invalidateTags(['pages', 'public']);
  recordAudit({
    userId: actorId,
    action: 'restore',
    module: 'pages',
    entityId: pageId,
    summary: `Mengembalikan halaman ke revisi v${rev.version_number}`,
  });

  return getPageById(pageId);
}

// Page Builder Sections
export interface SectionInput {
  componentType: string;
  title?: string;
  config?: Record<string, unknown>;
  style?: Record<string, unknown>;
  visibility?: Record<string, unknown>;
  dataSource?: Record<string, unknown>;
  sortOrder?: number;
  isActive?: boolean;
}

function sanitizeSectionConfig(config: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...config };
  for (const key of ['html', 'leftHtml', 'rightHtml']) {
    if (typeof out[key] === 'string') {
      out[key] = sanitizeRichHtml(out[key] as string);
    }
  }
  if (Array.isArray(out.columns)) {
    out.columns = out.columns.map((c: unknown) => {
      if (c && typeof c === 'object' && 'html' in c) {
        const col = c as Record<string, unknown>;
        return { ...col, html: typeof col.html === 'string' ? sanitizeRichHtml(col.html) : col.html };
      }
      return c;
    });
  }
  if (Array.isArray(out.tabs)) {
    out.tabs = out.tabs.map((t: unknown) => {
      if (t && typeof t === 'object' && 'contentHtml' in t) {
        const tab = t as Record<string, unknown>;
        return { ...tab, contentHtml: typeof tab.contentHtml === 'string' ? sanitizeRichHtml(tab.contentHtml) : tab.contentHtml };
      }
      return t;
    });
  }
  return out;
}

export function addPageSection(pageId: string, data: SectionInput, actorId: string) {
  getPageById(pageId);
  const db = getDb();
  const comp = db.prepare('SELECT type, name, default_config_json FROM components WHERE type = ? AND is_active = 1').get(data.componentType) as
    | { type: string; name: string; default_config_json: string }
    | undefined;
  if (!comp) throw new AppError(400, `Komponen '${data.componentType}' tidak terdaftar di Component Registry`, 'UNKNOWN_COMPONENT');

  const style = sectionStyleSchema.parse(data.style || {});
  const visibility = sectionVisibilitySchema.parse(data.visibility || {});
  const dataSource = sectionDataSourceSchema.parse(data.dataSource || {});
  const mergedConfig = sanitizeSectionConfig({
    ...safeJsonParse(comp.default_config_json, {}),
    ...(data.config || {}),
  });

  const maxOrder = (
    db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM page_sections WHERE page_id = ?').get(pageId) as { m: number }
  ).m;

  const id = newId();
  const now = nowIso();
  db.prepare(
    `INSERT INTO page_sections (id, page_id, component_type, title, config_json, style_json, visibility_json, data_source_json, sort_order, is_active, created_by, updated_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    pageId,
    comp.type,
    data.title || comp.name,
    JSON.stringify(mergedConfig),
    JSON.stringify(style),
    JSON.stringify(visibility),
    JSON.stringify(dataSource),
    data.sortOrder ?? maxOrder + 1,
    data.isActive === false ? 0 : 1,
    actorId,
    actorId,
    now,
    now
  );

  createPageRevisionSnapshot(pageId, actorId, `Menambah section ${comp.name}`);
  cache.invalidateTags(['pages', 'public']);
  recordAudit({ userId: actorId, action: 'create', module: 'sections', entityId: id, summary: `Menambah section '${comp.type}' ke halaman` });
  return hydrateSection(db.prepare('SELECT * FROM page_sections WHERE id = ?').get(id) as Record<string, unknown>);
}

export function updatePageSection(pageId: string, sectionId: string, data: Partial<SectionInput>, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM page_sections WHERE id = ? AND page_id = ?').get(sectionId, pageId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) throw new AppError(404, 'Section tidak ditemukan', 'NOT_FOUND');

  const nextConfig =
    data.config !== undefined
      ? sanitizeSectionConfig(data.config)
      : safeJsonParse<Record<string, unknown>>(existing.config_json as string, {});
  const nextStyle =
    data.style !== undefined
      ? sectionStyleSchema.parse(data.style)
      : safeJsonParse(existing.style_json as string, {});
  const nextVisibility =
    data.visibility !== undefined
      ? sectionVisibilitySchema.parse(data.visibility)
      : safeJsonParse(existing.visibility_json as string, { desktop: true, tablet: true, mobile: true });
  const nextDataSource =
    data.dataSource !== undefined
      ? sectionDataSourceSchema.parse(data.dataSource)
      : safeJsonParse(existing.data_source_json as string, { mode: 'static' });

  const now = nowIso();
  db.prepare(
    `UPDATE page_sections SET
      title = ?, config_json = ?, style_json = ?, visibility_json = ?, data_source_json = ?,
      sort_order = ?, is_active = ?, updated_by = ?, updated_at = ?
     WHERE id = ? AND page_id = ?`
  ).run(
    data.title !== undefined ? data.title : existing.title,
    JSON.stringify(nextConfig),
    JSON.stringify(nextStyle),
    JSON.stringify(nextVisibility),
    JSON.stringify(nextDataSource),
    data.sortOrder !== undefined ? data.sortOrder : existing.sort_order,
    data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.is_active,
    actorId,
    now,
    sectionId,
    pageId
  );

  createPageRevisionSnapshot(pageId, actorId, `Memperbarui section ${data.title || existing.title}`);
  cache.invalidateTags(['pages', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'sections', entityId: sectionId, summary: `Memperbarui section '${existing.component_type}'` });
  return hydrateSection(db.prepare('SELECT * FROM page_sections WHERE id = ?').get(sectionId) as Record<string, unknown>);
}

export function deletePageSection(pageId: string, sectionId: string, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT title, component_type FROM page_sections WHERE id = ? AND page_id = ?').get(sectionId, pageId) as
    | { title: string; component_type: string }
    | undefined;
  if (!existing) throw new AppError(404, 'Section tidak ditemukan', 'NOT_FOUND');

  db.prepare('DELETE FROM page_sections WHERE id = ? AND page_id = ?').run(sectionId, pageId);
  createPageRevisionSnapshot(pageId, actorId, `Menghapus section ${existing.title}`);
  cache.invalidateTags(['pages', 'public']);
  recordAudit({ userId: actorId, action: 'delete', module: 'sections', entityId: sectionId, summary: `Menghapus section '${existing.component_type}'` });
}

export function reorderPageSections(pageId: string, sectionIds: string[], actorId: string) {
  getPageById(pageId);
  const now = nowIso();
  runInTransaction((db) => {
    const stmt = db.prepare('UPDATE page_sections SET sort_order = ?, updated_by = ?, updated_at = ? WHERE id = ? AND page_id = ?');
    sectionIds.forEach((sid, idx) => {
      stmt.run(idx + 1, actorId, now, sid, pageId);
    });
  });

  createPageRevisionSnapshot(pageId, actorId, 'Mengubah urutan section');
  cache.invalidateTags(['pages', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'sections', entityId: pageId, summary: 'Mengubah urutan section halaman' });
  return getPageById(pageId).sections;
}

// Public lookup (supports homepage, slug, custom permalink, localized slug, scheduled publish, preview token)
export function resolvePublicPage(pathOrSlug: string, options?: { lang?: string; previewToken?: string }) {
  const db = getDb();
  const now = nowIso();
  const clean = pathOrSlug.replace(/^\/+|\/+$/g, '');

  let row: Record<string, unknown> | undefined;

  if (!clean) {
    row = db
      .prepare(
        `SELECT p.*, pt.slug as template_slug, pt.layout_config_json as template_layout_json, m.url as featured_image_url
         FROM pages p
         LEFT JOIN page_templates pt ON pt.id = p.template_id
         LEFT JOIN media m ON m.id = p.featured_image_id
         WHERE p.is_homepage = 1 AND p.deleted_at IS NULL LIMIT 1`
      )
      .get() as Record<string, unknown> | undefined;
  } else {
    const asPermalink = `/${clean}`;
    row = db
      .prepare(
        `SELECT p.*, pt.slug as template_slug, pt.layout_config_json as template_layout_json, m.url as featured_image_url
         FROM pages p
         LEFT JOIN page_templates pt ON pt.id = p.template_id
         LEFT JOIN media m ON m.id = p.featured_image_id
         WHERE (p.slug = ? OR p.custom_permalink = ?) AND p.deleted_at IS NULL LIMIT 1`
      )
      .get(clean, asPermalink) as Record<string, unknown> | undefined;

    // Fallback: localized slug in translations table
    if (!row && options?.lang) {
      const tr = db
        .prepare(
          `SELECT entity_id FROM translations
           WHERE language_code = ? AND entity_type = 'page' AND field_name = 'slug' AND translated_value = ? LIMIT 1`
        )
        .get(options.lang, clean) as { entity_id: string } | undefined;
      if (tr) {
        row = db
          .prepare(
            `SELECT p.*, pt.slug as template_slug, pt.layout_config_json as template_layout_json, m.url as featured_image_url
             FROM pages p
             LEFT JOIN page_templates pt ON pt.id = p.template_id
             LEFT JOIN media m ON m.id = p.featured_image_id
             WHERE p.id = ? AND p.deleted_at IS NULL LIMIT 1`
          )
          .get(tr.entity_id) as Record<string, unknown> | undefined;
      }
    }
  }

  if (!row) return null;

  const isPreview = Boolean(options?.previewToken && row.preview_token === options.previewToken);
  if (!isPreview) {
    const isScheduledReady = row.scheduled_at && String(row.scheduled_at) <= now && row.status === 'review';
    if (row.status !== 'published' && !isScheduledReady) return null;
    if (row.scheduled_at && String(row.scheduled_at) > now) return null;
  }

  const page = hydratePage(row);

  // Apply language translations if requested
  if (options?.lang) {
    const trRows = db
      .prepare(
        `SELECT field_name, translated_value FROM translations
         WHERE language_code = ? AND entity_type = 'page' AND entity_id = ?`
      )
      .all(options.lang, page.id) as { field_name: string; translated_value: string }[];
    for (const t of trRows) {
      if (t.field_name === 'title') page.title = t.translated_value;
      if (t.field_name === 'excerpt') page.excerpt = t.translated_value;
      if (t.field_name === 'content_html') page.contentHtml = sanitizeRichHtml(t.translated_value);
    }
  }

  const sections = (
    db
      .prepare('SELECT * FROM page_sections WHERE page_id = ? AND is_active = 1 ORDER BY sort_order ASC, created_at ASC')
      .all(page.id) as Record<string, unknown>[]
  ).map(hydrateSection);

  return { ...page, sections, isPreview };
}
