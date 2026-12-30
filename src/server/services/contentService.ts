import { getDb, runInTransaction } from '../db/index.js';
import { cache } from '../config/cache.js';
import { clampPagination, newId, nowIso, safeJsonParse, slugify } from '../utils/crypto.js';
import { sanitizeRichHtml } from '../utils/sanitizer.js';
import { AppError } from '../middleware/error.js';
import { recordAudit } from './auditService.js';
import { CONTENT_MODULES, type SeoMetadata } from '../../shared/types/cms.js';

const VALID_CONTENT_TYPES = new Set<string>(CONTENT_MODULES.map((m) => m.type));

function assertContentType(type: string) {
  if (!VALID_CONTENT_TYPES.has(type)) {
    throw new AppError(400, `Modul konten tidak dikenal: ${type}`, 'INVALID_CONTENT_TYPE');
  }
}

export interface ContentInput {
  contentType: string;
  categoryId?: string | null;
  title: string;
  slug?: string;
  excerpt?: string;
  contentHtml?: string;
  featuredImageId?: string | null;
  metadata?: Record<string, unknown>;
  status?: 'draft' | 'review' | 'published' | 'archived';
  isFeatured?: boolean;
  sortOrder?: number;
  scheduledAt?: string | null;
  seo?: SeoMetadata;
  tagIds?: string[];
}

function hydratePost(row: Record<string, unknown>, tags: unknown[] = []) {
  return {
    id: String(row.id),
    contentType: String(row.content_type),
    categoryId: (row.category_id as string) || null,
    categoryName: (row.category_name as string) || null,
    categorySlug: (row.category_slug as string) || null,
    title: String(row.title),
    slug: String(row.slug),
    excerpt: String(row.excerpt || ''),
    contentHtml: String(row.content_html || ''),
    featuredImageId: (row.featured_image_id as string) || null,
    featuredImageUrl: (row.featured_image_url as string) || null,
    featuredImageWebpUrl: (row.featured_image_webp_url as string) || null,
    metadata: safeJsonParse<Record<string, unknown>>(row.metadata_json as string, {}),
    status: String(row.status),
    isFeatured: Boolean(row.is_featured),
    sortOrder: Number(row.sort_order || 0),
    viewsCount: Number(row.views_count || 0),
    publishedAt: (row.published_at as string) || null,
    scheduledAt: (row.scheduled_at as string) || null,
    seo: safeJsonParse<SeoMetadata>(row.seo_json as string, {}),
    tags,
    authorName: (row.author_name as string) || null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listContent(query: {
  contentType?: string;
  status?: string;
  categoryId?: string;
  categorySlug?: string;
  tagSlug?: string;
  search?: string;
  featuredOnly?: boolean;
  sortBy?: string;
  sortDir?: string;
  page?: unknown;
  limit?: unknown;
  publicOnly?: boolean;
  lang?: string;
}) {
  const db = getDb();
  const { page, limit, offset } = clampPagination(query.page, query.limit, 100);
  const where = ['p.deleted_at IS NULL'];
  const params: unknown[] = [];

  if (query.contentType) {
    assertContentType(query.contentType);
    where.push('p.content_type = ?');
    params.push(query.contentType);
  }
  if (query.publicOnly) {
    where.push("p.status = 'published'");
    where.push('(p.scheduled_at IS NULL OR p.scheduled_at <= ?)');
    params.push(nowIso());
  } else if (query.status) {
    where.push('p.status = ?');
    params.push(query.status);
  }
  if (query.categoryId) {
    where.push('p.category_id = ?');
    params.push(query.categoryId);
  }
  if (query.categorySlug) {
    where.push('c.slug = ?');
    params.push(query.categorySlug);
  }
  if (query.tagSlug) {
    where.push('EXISTS (SELECT 1 FROM post_tags pt INNER JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = p.id AND t.slug = ?)');
    params.push(query.tagSlug);
  }
  if (query.featuredOnly) {
    where.push('p.is_featured = 1');
  }
  if (query.search) {
    where.push('(p.title LIKE ? OR p.excerpt LIKE ? OR p.slug LIKE ?)');
    const q = `%${query.search}%`;
    params.push(q, q, q);
  }

  const allowedSorts: Record<string, string> = {
    published_at: 'COALESCE(p.published_at, p.created_at)',
    created_at: 'p.created_at',
    updated_at: 'p.updated_at',
    sort_order: 'p.sort_order',
    title: 'p.title',
    views_count: 'p.views_count',
  };
  const sortCol = allowedSorts[query.sortBy || ''] || 'p.updated_at';
  const sortDir = query.sortDir?.toUpperCase() === 'ASC' ? 'ASC' : query.sortBy === 'sort_order' || query.sortBy === 'title' ? 'ASC' : 'DESC';

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const total = (
    db
      .prepare(`SELECT COUNT(*) as c FROM posts p LEFT JOIN categories c ON c.id = p.category_id ${whereSql}`)
      .get(...params) as { c: number }
  ).c;

  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug,
              m.url as featured_image_url, m.webp_url as featured_image_webp_url,
              u.name as author_name
       FROM posts p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN media m ON m.id = p.featured_image_id
       LEFT JOIN users u ON u.id = p.created_by
       ${whereSql}
       ORDER BY ${sortCol} ${sortDir}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Record<string, unknown>[];

  const tagsStmt = db.prepare(
    'SELECT t.id, t.name, t.slug FROM tags t INNER JOIN post_tags pt ON pt.tag_id = t.id WHERE pt.post_id = ?'
  );

  const items = rows.map((r) => {
    const item = hydratePost(r, tagsStmt.all(r.id));
    if (query.lang) {
      const trs = db
        .prepare("SELECT field_name, translated_value FROM translations WHERE language_code = ? AND entity_type = 'post' AND entity_id = ?")
        .all(query.lang, item.id) as { field_name: string; translated_value: string }[];
      for (const t of trs) {
        if (t.field_name === 'title') item.title = t.translated_value;
        if (t.field_name === 'excerpt') item.excerpt = t.translated_value;
        if (t.field_name === 'content_html') item.contentHtml = sanitizeRichHtml(t.translated_value);
      }
    }
    return item;
  });

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export function getContentById(id: string) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug,
              m.url as featured_image_url, m.webp_url as featured_image_webp_url,
              u.name as author_name
       FROM posts p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN media m ON m.id = p.featured_image_id
       LEFT JOIN users u ON u.id = p.created_by
       WHERE p.id = ? AND p.deleted_at IS NULL`
    )
    .get(id) as Record<string, unknown> | undefined;
  if (!row) throw new AppError(404, 'Konten tidak ditemukan', 'NOT_FOUND');

  const tags = db
    .prepare('SELECT t.id, t.name, t.slug FROM tags t INNER JOIN post_tags pt ON pt.tag_id = t.id WHERE pt.post_id = ?')
    .all(id);
  return hydratePost(row, tags);
}

export function getPublicContentBySlug(contentType: string, slug: string, lang?: string) {
  assertContentType(contentType);
  const db = getDb();
  let row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug,
              m.url as featured_image_url, m.webp_url as featured_image_webp_url,
              u.name as author_name
       FROM posts p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN media m ON m.id = p.featured_image_id
       LEFT JOIN users u ON u.id = p.created_by
       WHERE p.content_type = ? AND p.slug = ? AND p.status = 'published' AND p.deleted_at IS NULL`
    )
    .get(contentType, slug) as Record<string, unknown> | undefined;

  if (!row && lang) {
    const tr = db
      .prepare("SELECT entity_id FROM translations WHERE language_code = ? AND entity_type = 'post' AND field_name = 'slug' AND translated_value = ? LIMIT 1")
      .get(lang, slug) as { entity_id: string } | undefined;
    if (tr) {
      row = db
        .prepare(
          `SELECT p.*, c.name as category_name, c.slug as category_slug,
                  m.url as featured_image_url, m.webp_url as featured_image_webp_url,
                  u.name as author_name
           FROM posts p
           LEFT JOIN categories c ON c.id = p.category_id
           LEFT JOIN media m ON m.id = p.featured_image_id
           LEFT JOIN users u ON u.id = p.created_by
           WHERE p.id = ? AND p.content_type = ? AND p.status = 'published' AND p.deleted_at IS NULL`
        )
        .get(tr.entity_id, contentType) as Record<string, unknown> | undefined;
    }
  }

  if (!row) return null;

  db.prepare('UPDATE posts SET views_count = views_count + 1 WHERE id = ?').run(row.id);
  const tags = db
    .prepare('SELECT t.id, t.name, t.slug FROM tags t INNER JOIN post_tags pt ON pt.tag_id = t.id WHERE pt.post_id = ?')
    .all(row.id);
  const item = hydratePost(row, tags);

  if (lang) {
    const trs = db
      .prepare("SELECT field_name, translated_value FROM translations WHERE language_code = ? AND entity_type = 'post' AND entity_id = ?")
      .all(lang, item.id) as { field_name: string; translated_value: string }[];
    for (const t of trs) {
      if (t.field_name === 'title') item.title = t.translated_value;
      if (t.field_name === 'excerpt') item.excerpt = t.translated_value;
      if (t.field_name === 'content_html') item.contentHtml = sanitizeRichHtml(t.translated_value);
    }
  }

  return item;
}

export function createContent(data: ContentInput, actorId: string) {
  assertContentType(data.contentType);
  const id = newId();
  const now = nowIso();
  const slug = slugify(data.slug || data.title);
  const status = data.status || 'draft';
  const publishedAt = status === 'published' ? now : null;
  const cleanHtml = sanitizeRichHtml(data.contentHtml || '');

  runInTransaction((db) => {
    db.prepare(
      `INSERT INTO posts (id, content_type, category_id, title, slug, excerpt, content_html, featured_image_id, metadata_json, status, is_featured, sort_order, published_at, scheduled_at, seo_json, created_by, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      data.contentType,
      data.categoryId || null,
      data.title.trim(),
      slug,
      data.excerpt || '',
      cleanHtml,
      data.featuredImageId || null,
      JSON.stringify(data.metadata || {}),
      status,
      data.isFeatured ? 1 : 0,
      data.sortOrder ?? 0,
      publishedAt,
      data.scheduledAt || null,
      JSON.stringify(data.seo || {}),
      actorId,
      actorId,
      now,
      now
    );

    if (data.tagIds?.length) {
      const ins = db.prepare('INSERT OR IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)');
      for (const tid of data.tagIds) ins.run(id, tid);
    }
    if (data.featuredImageId) {
      db.prepare('INSERT OR IGNORE INTO media_usages (id, media_id, entity_type, entity_id, field_name, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
        newId(), data.featuredImageId, 'post', id, 'featured_image', now
      );
    }
  });

  cache.invalidateTags(['content', 'pages', 'sitemap', 'public']);
  recordAudit({ userId: actorId, action: 'create', module: 'content', entityId: id, summary: `Membuat konten (${data.contentType}): ${data.title}` });
  return getContentById(id);
}

export function updateContent(id: string, data: Partial<ContentInput>, actorId: string) {
  const existing = getContentById(id);
  const now = nowIso();
  const nextStatus = data.status ?? (existing.status as ContentInput['status']);
  const nextPublishedAt = nextStatus === 'published' && !existing.publishedAt ? now : existing.publishedAt;
  const nextHtml = data.contentHtml !== undefined ? sanitizeRichHtml(data.contentHtml) : existing.contentHtml;
  const nextSlug = data.slug !== undefined ? slugify(data.slug) : existing.slug;

  runInTransaction((db) => {
    db.prepare(
      `UPDATE posts SET
        category_id = ?, title = ?, slug = ?, excerpt = ?, content_html = ?,
        featured_image_id = ?, metadata_json = ?, status = ?, is_featured = ?,
        sort_order = ?, published_at = ?, scheduled_at = ?, seo_json = ?,
        updated_by = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      data.categoryId !== undefined ? data.categoryId : existing.categoryId,
      data.title !== undefined ? data.title.trim() : existing.title,
      nextSlug,
      data.excerpt !== undefined ? data.excerpt : existing.excerpt,
      nextHtml,
      data.featuredImageId !== undefined ? data.featuredImageId : existing.featuredImageId,
      data.metadata !== undefined ? JSON.stringify(data.metadata) : JSON.stringify(existing.metadata),
      nextStatus,
      data.isFeatured !== undefined ? (data.isFeatured ? 1 : 0) : existing.isFeatured ? 1 : 0,
      data.sortOrder !== undefined ? data.sortOrder : existing.sortOrder,
      nextPublishedAt,
      data.scheduledAt !== undefined ? data.scheduledAt : existing.scheduledAt,
      data.seo !== undefined ? JSON.stringify(data.seo) : JSON.stringify(existing.seo),
      actorId,
      now,
      id
    );

    if (data.tagIds) {
      db.prepare('DELETE FROM post_tags WHERE post_id = ?').run(id);
      const ins = db.prepare('INSERT OR IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)');
      for (const tid of data.tagIds) ins.run(id, tid);
    }
    if (data.featuredImageId !== undefined) {
      db.prepare("DELETE FROM media_usages WHERE entity_type = 'post' AND entity_id = ? AND field_name = 'featured_image'").run(id);
      if (data.featuredImageId) {
        db.prepare('INSERT OR IGNORE INTO media_usages (id, media_id, entity_type, entity_id, field_name, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
          newId(), data.featuredImageId, 'post', id, 'featured_image', now
        );
      }
    }
  });

  cache.invalidateTags(['content', 'pages', 'sitemap', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'content', entityId: id, summary: `Memperbarui konten (${existing.contentType}): ${data.title || existing.title}` });
  return getContentById(id);
}

export function deleteContent(id: string, actorId: string) {
  const existing = getContentById(id);
  const db = getDb();
  const now = nowIso();
  db.prepare('UPDATE posts SET deleted_at = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(now, actorId, now, id);
  cache.invalidateTags(['content', 'pages', 'sitemap', 'public']);
  recordAudit({ userId: actorId, action: 'delete', module: 'content', entityId: id, summary: `Menghapus konten (${existing.contentType}): ${existing.title}` });
}

// Categories CRUD
export function listCategories(contentType?: string) {
  const db = getDb();
  if (contentType) {
    return db.prepare('SELECT * FROM categories WHERE content_type = ? ORDER BY sort_order ASC, name ASC').all(contentType);
  }
  return db.prepare('SELECT * FROM categories ORDER BY content_type ASC, sort_order ASC, name ASC').all();
}

export function createCategory(
  data: { contentType: string; name: string; slug?: string; parentId?: string | null; description?: string; sortOrder?: number },
  actorId: string
) {
  const db = getDb();
  const id = newId();
  const now = nowIso();
  db.prepare(
    'INSERT INTO categories (id, parent_id, content_type, name, slug, description, sort_order, is_active, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)'
  ).run(id, data.parentId || null, data.contentType, data.name.trim(), slugify(data.slug || data.name), data.description || '', data.sortOrder ?? 0, actorId, actorId, now, now);
  cache.invalidateTags(['content', 'menus', 'public']);
  recordAudit({ userId: actorId, action: 'create', module: 'categories', entityId: id, summary: `Membuat kategori: ${data.name}` });
  return db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
}

export function updateCategory(id: string, data: { name?: string; slug?: string; description?: string; sortOrder?: number; isActive?: boolean }, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) throw new AppError(404, 'Kategori tidak ditemukan', 'NOT_FOUND');
  db.prepare('UPDATE categories SET name = ?, slug = ?, description = ?, sort_order = ?, is_active = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(
    data.name?.trim() || existing.name,
    data.slug ? slugify(data.slug) : existing.slug,
    data.description ?? existing.description,
    data.sortOrder ?? existing.sort_order,
    data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.is_active,
    actorId,
    nowIso(),
    id
  );
  cache.invalidateTags(['content', 'menus', 'public']);
  return db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
}

export function deleteCategory(id: string, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT name FROM categories WHERE id = ?').get(id) as { name: string } | undefined;
  if (!existing) throw new AppError(404, 'Kategori tidak ditemukan', 'NOT_FOUND');
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  cache.invalidateTags(['content', 'menus', 'public']);
  recordAudit({ userId: actorId, action: 'delete', module: 'categories', entityId: id, summary: `Menghapus kategori: ${existing.name}` });
}

// Tags CRUD
export function listTags() {
  const db = getDb();
  return db.prepare('SELECT t.*, (SELECT COUNT(*) FROM post_tags pt WHERE pt.tag_id = t.id) as usage_count FROM tags t ORDER BY t.name ASC').all();
}

export function createTag(name: string, actorId: string) {
  const db = getDb();
  const id = newId();
  const now = nowIso();
  db.prepare('INSERT INTO tags (id, name, slug, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').run(
    id, name.trim(), slugify(name), actorId, now, now
  );
  recordAudit({ userId: actorId, action: 'create', module: 'tags', entityId: id, summary: `Membuat tag: ${name}` });
  return db.prepare('SELECT * FROM tags WHERE id = ?').get(id);
}

export function deleteTag(id: string, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT name FROM tags WHERE id = ?').get(id) as { name: string } | undefined;
  if (!existing) throw new AppError(404, 'Tag tidak ditemukan', 'NOT_FOUND');
  db.prepare('DELETE FROM tags WHERE id = ?').run(id);
  recordAudit({ userId: actorId, action: 'delete', module: 'tags', entityId: id, summary: `Menghapus tag: ${existing.name}` });
}
