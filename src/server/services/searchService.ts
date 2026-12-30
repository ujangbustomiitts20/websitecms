import { getDb } from '../db/index.js';
import { nowIso } from '../utils/crypto.js';
import { CONTENT_MODULES } from '../../shared/types/cms.js';

const MODULE_BY_TYPE = new Map<string, (typeof CONTENT_MODULES)[number]>(
  CONTENT_MODULES.map((m) => [m.type, m])
);

export interface GlobalSearchResultItem {
  id: string;
  kind: 'page' | 'post';
  type: string;
  typeLabel: string;
  title: string;
  excerpt: string;
  url: string;
  categoryName?: string | null;
  publishedAt?: string | null;
}

export function globalSiteSearch(
  rawQuery: string,
  opts?: { type?: string; limit?: number }
) {
  const q = rawQuery.trim();
  const limit = Math.min(Math.max(Number(opts?.limit || 30), 1), 60);
  const typeFilter = (opts?.type || 'all').trim();

  if (!q) {
    return {
      query: '',
      type: typeFilter,
      total: 0,
      counts: { all: 0, page: 0 } as Record<string, number>,
      items: [] as GlobalSearchResultItem[],
    };
  }

  const db = getDb();
  const like = `%${q}%`;
  const now = nowIso();
  const results: GlobalSearchResultItem[] = [];
  const counts: Record<string, number> = { all: 0, page: 0 };

  // 1. Search published Pages
  const pageRows = db
    .prepare(
      `SELECT id, title, slug, custom_permalink, is_homepage, excerpt, updated_at
       FROM pages
       WHERE status = 'published'
         AND deleted_at IS NULL
         AND (scheduled_at IS NULL OR scheduled_at <= ?)
         AND (title LIKE ? OR excerpt LIKE ? OR slug LIKE ? OR content_html LIKE ?)
       ORDER BY is_homepage DESC, updated_at DESC
       LIMIT 30`
    )
    .all(now, like, like, like, like) as {
    id: string;
    title: string;
    slug: string;
    custom_permalink: string | null;
    is_homepage: number;
    excerpt: string | null;
    updated_at: string;
  }[];

  counts.page = pageRows.length;
  counts.all += pageRows.length;

  if (typeFilter === 'all' || typeFilter === 'page') {
    for (const p of pageRows) {
      results.push({
        id: p.id,
        kind: 'page',
        type: 'page',
        typeLabel: 'Halaman',
        title: p.title,
        excerpt: p.excerpt || '',
        url: p.is_homepage ? '/' : p.custom_permalink || `/${p.slug}`,
        publishedAt: p.updated_at,
      });
    }
  }

  // 2. Search published Posts across all 17 content modules
  const postRows = db
    .prepare(
      `SELECT p.id, p.content_type, p.title, p.slug, p.excerpt, p.published_at, p.updated_at,
              c.name as category_name
       FROM posts p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.status = 'published'
         AND p.deleted_at IS NULL
         AND (p.scheduled_at IS NULL OR p.scheduled_at <= ?)
         AND (p.title LIKE ? OR p.excerpt LIKE ? OR p.slug LIKE ? OR p.content_html LIKE ?)
       ORDER BY COALESCE(p.published_at, p.updated_at) DESC
       LIMIT 60`
    )
    .all(now, like, like, like, like) as {
    id: string;
    content_type: string;
    title: string;
    slug: string;
    excerpt: string | null;
    published_at: string | null;
    updated_at: string;
    category_name: string | null;
  }[];

  for (const row of postRows) {
    counts[row.content_type] = (counts[row.content_type] || 0) + 1;
    counts.all += 1;

    if (typeFilter === 'all' || typeFilter === row.content_type) {
      const mod = MODULE_BY_TYPE.get(row.content_type);
      const prefix = row.content_type === 'service' ? 'layanan-item' : mod?.slugPrefix || row.content_type;
      results.push({
        id: row.id,
        kind: 'post',
        type: row.content_type,
        typeLabel: mod?.label || row.content_type,
        title: row.title,
        excerpt: row.excerpt || '',
        url: `/${prefix}/${row.slug}`,
        categoryName: row.category_name,
        publishedAt: row.published_at || row.updated_at,
      });
    }
  }

  return {
    query: q,
    type: typeFilter,
    total: results.length,
    counts,
    items: results.slice(0, limit),
  };
}

export function getRelatedContent(
  contentType: string,
  excludeId: string,
  categoryId: string | null,
  limit = 3
) {
  const db = getDb();
  const now = nowIso();
  const rows = db
    .prepare(
      `SELECT p.id, p.content_type, p.title, p.slug, p.excerpt, p.published_at,
              c.name as category_name,
              m.url as featured_image_url, m.webp_url as featured_image_webp_url
       FROM posts p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN media m ON m.id = p.featured_image_id
       WHERE p.content_type = ?
         AND p.id != ?
         AND p.status = 'published'
         AND p.deleted_at IS NULL
         AND (p.scheduled_at IS NULL OR p.scheduled_at <= ?)
       ORDER BY CASE WHEN p.category_id = ? THEN 0 ELSE 1 END, COALESCE(p.published_at, p.created_at) DESC
       LIMIT ?`
    )
    .all(contentType, excludeId, now, categoryId || '', limit) as {
    id: string;
    content_type: string;
    title: string;
    slug: string;
    excerpt: string | null;
    published_at: string | null;
    category_name: string | null;
    featured_image_url: string | null;
    featured_image_webp_url: string | null;
  }[];

  return rows;
}

export function getHtmlSitemapData() {
  const db = getDb();
  const now = nowIso();

  const pages = db
    .prepare(
      `SELECT title, slug, custom_permalink, is_homepage, excerpt
       FROM pages
       WHERE status = 'published' AND deleted_at IS NULL AND (scheduled_at IS NULL OR scheduled_at <= ?)
       ORDER BY is_homepage DESC, title ASC`
    )
    .all(now) as {
    title: string;
    slug: string;
    custom_permalink: string | null;
    is_homepage: number;
    excerpt: string | null;
  }[];

  const postCounts = new Map<string, number>();
  const countRows = db
    .prepare(
      `SELECT content_type, COUNT(*) as c
       FROM posts
       WHERE status = 'published' AND deleted_at IS NULL AND (scheduled_at IS NULL OR scheduled_at <= ?)
       GROUP BY content_type`
    )
    .all(now) as { content_type: string; c: number }[];
  for (const r of countRows) postCounts.set(r.content_type, r.c);

  const latestStmt = db.prepare(
    `SELECT title, slug
     FROM posts
     WHERE content_type = ? AND status = 'published' AND deleted_at IS NULL AND (scheduled_at IS NULL OR scheduled_at <= ?)
     ORDER BY COALESCE(published_at, created_at) DESC
     LIMIT 5`
  );

  const modules = CONTENT_MODULES.map((m) => {
    const detailPrefix = m.type === 'service' ? 'layanan-item' : m.slugPrefix;
    const latest = latestStmt.all(m.type, now) as { title: string; slug: string }[];
    return {
      type: m.type,
      label: m.pluralLabel,
      archiveUrl: `/${m.slugPrefix}`,
      count: postCounts.get(m.type) || 0,
      latest: latest.map((it) => ({ title: it.title, url: `/${detailPrefix}/${it.slug}` })),
    };
  });

  return { pages, modules };
}

export function estimateReadingMinutes(html: string): number {
  const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain) return 1;
  const words = plain.split(' ').length;
  return Math.max(1, Math.ceil(words / 200));
}
