import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { getDb } from '../db/index.js';
import { cache } from '../config/cache.js';
import { getEnv } from '../config/env.js';

function getDirSize(dirPath: string): number {
  if (!fs.existsSync(dirPath)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) total += getDirSize(full);
    else total += fs.statSync(full).size;
  }
  return total;
}

export function getDashboardOverview() {
  const db = getDb();
  const env = getEnv();

  const pagesCount = (db.prepare('SELECT COUNT(*) as c FROM pages WHERE deleted_at IS NULL').get() as { c: number }).c;
  const publishedPagesCount = (
    db.prepare("SELECT COUNT(*) as c FROM pages WHERE deleted_at IS NULL AND status = 'published'").get() as { c: number }
  ).c;
  const postsCount = (db.prepare('SELECT COUNT(*) as c FROM posts WHERE deleted_at IS NULL').get() as { c: number }).c;
  const articlesCount = (
    db.prepare("SELECT COUNT(*) as c FROM posts WHERE deleted_at IS NULL AND content_type IN ('news', 'article')").get() as { c: number }
  ).c;
  const usersCount = (db.prepare('SELECT COUNT(*) as c FROM users WHERE deleted_at IS NULL').get() as { c: number }).c;
  const mediaCount = (db.prepare('SELECT COUNT(*) as c FROM media WHERE deleted_at IS NULL').get() as { c: number }).c;
  const mediaBytes = (
    db.prepare('SELECT COALESCE(SUM(size_bytes), 0) as total FROM media WHERE deleted_at IS NULL').get() as { total: number }
  ).total;

  const totalViews = (db.prepare('SELECT COUNT(*) as c FROM page_views').get() as { c: number }).c;
  const viewsLast7Days = db
    .prepare(
      `SELECT substr(viewed_at, 1, 10) as day, COUNT(*) as count
       FROM page_views
       WHERE viewed_at >= datetime('now', '-7 days')
       GROUP BY substr(viewed_at, 1, 10)
       ORDER BY day ASC`
    )
    .all();

  const latestContent = db
    .prepare(
      `SELECT id, content_type, title, slug, status, updated_at
       FROM posts WHERE deleted_at IS NULL
       ORDER BY updated_at DESC LIMIT 8`
    )
    .all();

  const pendingPages = db
    .prepare(
      `SELECT id, 'page' as entity_type, title, slug, status, updated_at
       FROM pages WHERE deleted_at IS NULL AND status = 'review'
       ORDER BY updated_at DESC LIMIT 5`
    )
    .all();

  const pendingPosts = db
    .prepare(
      `SELECT id, content_type as entity_type, title, slug, status, updated_at
       FROM posts WHERE deleted_at IS NULL AND status = 'review'
       ORDER BY updated_at DESC LIMIT 5`
    )
    .all();

  const recentSubmissions = db
    .prepare(
      `SELECT fs.id, fs.form_id, f.name as form_name, fs.status, fs.created_at, fs.data_json
       FROM form_submissions fs
       INNER JOIN forms f ON f.id = fs.form_id
       ORDER BY fs.created_at DESC LIMIT 6`
    )
    .all();

  const newSubmissionsCount = (
    db.prepare("SELECT COUNT(*) as c FROM form_submissions WHERE status = 'new'").get() as { c: number }
  ).c;

  const recentActivity = db
    .prepare(
      `SELECT a.id, a.action, a.module, a.summary, a.created_at, u.name as user_name
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.created_at DESC LIMIT 10`
    )
    .all();

  const storageDir = path.resolve(process.cwd(), env.STORAGE_DIR);
  const storageUsedBytes = getDirSize(storageDir);
  const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || env.DATABASE_PATH);
  const dbSizeBytes = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;

  return {
    stats: {
      pagesCount,
      publishedPagesCount,
      postsCount,
      articlesCount,
      usersCount,
      mediaCount,
      totalViews,
      newSubmissionsCount,
      pendingApprovalsCount: pendingPages.length + pendingPosts.length,
    },
    analytics: {
      totalViews,
      viewsLast7Days,
    },
    latestContent,
    pendingApprovals: [...pendingPages, ...pendingPosts],
    recentSubmissions,
    recentActivity,
    storage: {
      mediaBytes,
      dbSizeBytes,
      totalStorageBytes: storageUsedBytes,
    },
    systemHealth: {
      status: 'healthy',
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
      memoryUsageMb: Number((process.memoryUsage().rss / 1024 / 1024).toFixed(1)),
      osFreeMemMb: Number((os.freemem() / 1024 / 1024).toFixed(1)),
      cache: cache.stats(),
    },
  };
}
