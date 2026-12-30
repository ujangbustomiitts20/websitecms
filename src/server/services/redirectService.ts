import { getDb } from '../db/index.js';
import { cache } from '../config/cache.js';
import { newId, nowIso } from '../utils/crypto.js';
import { AppError } from '../middleware/error.js';
import { recordAudit } from './auditService.js';

function normalizePath(p: string): string {
  const clean = p.trim();
  if (!clean.startsWith('/') && !/^https?:\/\//i.test(clean)) return `/${clean}`;
  return clean;
}

export function listRedirects() {
  const db = getDb();
  return db.prepare('SELECT * FROM redirects ORDER BY created_at DESC').all();
}

export function findActiveRedirect(sourcePath: string) {
  const db = getDb();
  const row = db
    .prepare('SELECT id, source_path, target_path, status_code FROM redirects WHERE source_path = ? AND is_active = 1 LIMIT 1')
    .get(sourcePath) as { id: string; source_path: string; target_path: string; status_code: number } | undefined;
  if (row) {
    db.prepare('UPDATE redirects SET hit_count = hit_count + 1 WHERE id = ?').run(row.id);
  }
  return row || null;
}

export function createRedirect(
  data: { sourcePath: string; targetPath: string; statusCode?: number; isActive?: boolean },
  actorId: string
) {
  const db = getDb();
  const id = newId();
  const now = nowIso();
  const src = normalizePath(data.sourcePath);
  const dst = normalizePath(data.targetPath);
  db.prepare(
    'INSERT INTO redirects (id, source_path, target_path, status_code, is_active, hit_count, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)'
  ).run(id, src, dst, data.statusCode || 301, data.isActive === false ? 0 : 1, actorId, actorId, now, now);

  cache.invalidateTags(['redirects', 'public']);
  recordAudit({ userId: actorId, action: 'create', module: 'redirects', entityId: id, summary: `Membuat redirect: ${src} -> ${dst}` });
  return db.prepare('SELECT * FROM redirects WHERE id = ?').get(id);
}

export function updateRedirect(
  id: string,
  data: { sourcePath?: string; targetPath?: string; statusCode?: number; isActive?: boolean },
  actorId: string
) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM redirects WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) throw new AppError(404, 'Redirect tidak ditemukan', 'NOT_FOUND');

  db.prepare(
    'UPDATE redirects SET source_path = ?, target_path = ?, status_code = ?, is_active = ?, updated_by = ?, updated_at = ? WHERE id = ?'
  ).run(
    data.sourcePath ? normalizePath(data.sourcePath) : existing.source_path,
    data.targetPath ? normalizePath(data.targetPath) : existing.target_path,
    data.statusCode ?? existing.status_code,
    data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.is_active,
    actorId,
    nowIso(),
    id
  );
  cache.invalidateTags(['redirects', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'redirects', entityId: id, summary: `Memperbarui redirect ${existing.source_path}` });
  return db.prepare('SELECT * FROM redirects WHERE id = ?').get(id);
}

export function deleteRedirect(id: string, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT source_path FROM redirects WHERE id = ?').get(id) as { source_path: string } | undefined;
  if (!existing) throw new AppError(404, 'Redirect tidak ditemukan', 'NOT_FOUND');
  db.prepare('DELETE FROM redirects WHERE id = ?').run(id);
  cache.invalidateTags(['redirects', 'public']);
  recordAudit({ userId: actorId, action: 'delete', module: 'redirects', entityId: id, summary: `Menghapus redirect: ${existing.source_path}` });
}
