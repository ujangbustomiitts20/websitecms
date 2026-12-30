import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { getDb } from '../db/index.js';
import { getEnv } from '../config/env.js';
import { clampPagination, newId, nowIso, safeJsonParse, slugify } from '../utils/crypto.js';
import { AppError } from '../middleware/error.js';
import { recordAudit } from './auditService.js';

export const ALLOWED_UPLOAD_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
  'video/mp4',
  'video/webm',
]);

const EXT_MAP: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'text/plain': '.txt',
  'text/csv': '.csv',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

export function getUploadsDir(): string {
  const env = getEnv();
  const dir = path.resolve(process.cwd(), env.STORAGE_DIR, 'uploads');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function listMediaFolders() {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM media_folders ORDER BY name ASC').all() as Record<string, unknown>[];
  const countStmt = db.prepare('SELECT COUNT(*) as c FROM media WHERE folder_id = ? AND deleted_at IS NULL');
  return rows.map((r) => ({
    ...r,
    fileCount: (countStmt.get(r.id) as { c: number }).c,
  }));
}

export function createMediaFolder(data: { name: string; parentId?: string | null }, actorId: string) {
  const db = getDb();
  const id = newId();
  const now = nowIso();
  db.prepare(
    'INSERT INTO media_folders (id, parent_id, name, slug, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, data.parentId || null, data.name.trim(), slugify(data.name), actorId, actorId, now, now);
  recordAudit({ userId: actorId, action: 'create', module: 'media', entityId: id, summary: `Membuat folder media: ${data.name}` });
  return db.prepare('SELECT * FROM media_folders WHERE id = ?').get(id);
}

export function deleteMediaFolder(id: string, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT name FROM media_folders WHERE id = ?').get(id) as { name: string } | undefined;
  if (!existing) throw new AppError(404, 'Folder tidak ditemukan', 'NOT_FOUND');
  db.prepare('DELETE FROM media_folders WHERE id = ?').run(id);
  recordAudit({ userId: actorId, action: 'delete', module: 'media', entityId: id, summary: `Menghapus folder media: ${existing.name}` });
}

export function listMedia(query: { page?: unknown; limit?: unknown; search?: string; folderId?: string; mimePrefix?: string }) {
  const db = getDb();
  const { page, limit, offset } = clampPagination(query.page, query.limit, 100);
  const where = ['m.deleted_at IS NULL'];
  const params: unknown[] = [];

  if (query.search) {
    where.push('(m.original_name LIKE ? OR m.alt_text LIKE ? OR m.caption LIKE ?)');
    const q = `%${query.search}%`;
    params.push(q, q, q);
  }
  if (query.folderId) {
    if (query.folderId === 'root') {
      where.push('m.folder_id IS NULL');
    } else {
      where.push('m.folder_id = ?');
      params.push(query.folderId);
    }
  }
  if (query.mimePrefix) {
    where.push('m.mime_type LIKE ?');
    params.push(`${query.mimePrefix}%`);
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const total = (db.prepare(`SELECT COUNT(*) as c FROM media m ${whereSql}`).get(...params) as { c: number }).c;

  const rows = db
    .prepare(
      `SELECT m.*, mf.name as folder_name
       FROM media m
       LEFT JOIN media_folders mf ON mf.id = m.folder_id
       ${whereSql}
       ORDER BY m.created_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Record<string, unknown>[];

  const usageStmt = db.prepare('SELECT entity_type, entity_id, field_name FROM media_usages WHERE media_id = ?');

  return {
    items: rows.map((r) => ({
      ...r,
      metadata: safeJsonParse(r.metadata_json as string, {}),
      usages: usageStmt.all(r.id),
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function processUploadedFile(
  file: Express.Multer.File,
  options: { folderId?: string | null; altText?: string; caption?: string },
  actorId: string
) {
  if (!ALLOWED_UPLOAD_MIMES.has(file.mimetype)) {
    throw new AppError(400, `Tipe file tidak diizinkan: ${file.mimetype}`, 'INVALID_FILE_TYPE');
  }

  const env = getEnv();
  const maxBytes = env.UPLOAD_MAX_SIZE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new AppError(400, `Ukuran file melebihi batas maksimal ${env.UPLOAD_MAX_SIZE_MB} MB`, 'FILE_TOO_LARGE');
  }

  const uploadsDir = getUploadsDir();
  const id = newId();
  const baseSlug = slugify(path.parse(file.originalname).name).slice(0, 40);
  const ext = EXT_MAP[file.mimetype] || '.bin';
  const filename = `${baseSlug}-${id.slice(0, 8)}${ext}`;
  const fullPath = path.join(uploadsDir, filename);

  let width: number | null = null;
  let height: number | null = null;
  let finalSize = file.size;
  let webpUrl: string | null = null;
  const metadata: Record<string, unknown> = { originalSizeBytes: file.size };

  // Image optimization & WebP conversion via Sharp (skip SVG/GIF)
  if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
    try {
      const img = sharp(file.buffer);
      const info = await img.metadata();
      width = info.width || null;
      height = info.height || null;
      metadata.format = info.format;

      // Save compressed original format
      let compressedBuf: Buffer;
      if (file.mimetype === 'image/jpeg') {
        compressedBuf = await sharp(file.buffer).rotate().jpeg({ quality: 82, mozjpeg: true }).toBuffer();
      } else if (file.mimetype === 'image/png') {
        compressedBuf = await sharp(file.buffer).rotate().png({ compressionLevel: 8 }).toBuffer();
      } else {
        compressedBuf = await sharp(file.buffer).rotate().webp({ quality: 82 }).toBuffer();
      }
      fs.writeFileSync(fullPath, compressedBuf);
      finalSize = compressedBuf.length;

      // Generate WebP derivative
      const webpFilename = `${baseSlug}-${id.slice(0, 8)}.webp`;
      const webpFullPath = path.join(uploadsDir, webpFilename);
      const webpBuf = await sharp(file.buffer).rotate().webp({ quality: 80 }).toBuffer();
      fs.writeFileSync(webpFullPath, webpBuf);
      webpUrl = `/uploads/${webpFilename}`;
      metadata.webpSizeBytes = webpBuf.length;
    } catch {
      // Fallback if buffer is synthetic or non-standard image
      fs.writeFileSync(fullPath, file.buffer);
    }
  } else {
    // Prevent SVG XSS by stripping script tags if SVG
    if (file.mimetype === 'image/svg+xml') {
      const svgText = file.buffer
        .toString('utf-8')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/\son\w+\s*=\s*["'][^"']*["']/gi, '');
      fs.writeFileSync(fullPath, svgText, 'utf-8');
      finalSize = Buffer.byteLength(svgText);
    } else {
      fs.writeFileSync(fullPath, file.buffer);
    }
  }

  const db = getDb();
  const now = nowIso();
  const url = `/uploads/${filename}`;
  db.prepare(
    `INSERT INTO media (id, folder_id, filename, original_name, mime_type, size_bytes, width, height, url, webp_url, alt_text, caption, metadata_json, created_by, updated_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    options.folderId || null,
    filename,
    file.originalname,
    file.mimetype,
    finalSize,
    width,
    height,
    url,
    webpUrl,
    options.altText || path.parse(file.originalname).name,
    options.caption || '',
    JSON.stringify(metadata),
    actorId,
    actorId,
    now,
    now
  );

  recordAudit({
    userId: actorId,
    action: 'create',
    module: 'media',
    entityId: id,
    summary: `Mengunggah file media: ${file.originalname} (${file.mimetype})`,
  });

  const saved = db.prepare('SELECT * FROM media WHERE id = ?').get(id) as Record<string, unknown>;
  return { ...saved, url: String(saved.url), webp_url: (saved.webp_url as string | null) ?? null, metadata, usages: [] };
}

export function updateMedia(id: string, data: { altText?: string; caption?: string; folderId?: string | null }, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM media WHERE id = ? AND deleted_at IS NULL').get(id) as Record<string, unknown> | undefined;
  if (!existing) throw new AppError(404, 'File media tidak ditemukan', 'NOT_FOUND');

  db.prepare('UPDATE media SET alt_text = ?, caption = ?, folder_id = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(
    data.altText !== undefined ? data.altText : existing.alt_text,
    data.caption !== undefined ? data.caption : existing.caption,
    data.folderId !== undefined ? data.folderId : existing.folder_id,
    actorId,
    nowIso(),
    id
  );

  recordAudit({ userId: actorId, action: 'update', module: 'media', entityId: id, summary: `Memperbarui metadata media: ${existing.original_name}` });
  const updated = db.prepare('SELECT * FROM media WHERE id = ?').get(id) as Record<string, unknown>;
  const usages = db.prepare('SELECT entity_type, entity_id, field_name FROM media_usages WHERE media_id = ?').all(id);
  return { ...updated, metadata: safeJsonParse(updated.metadata_json as string, {}), usages };
}

export function deleteMedia(id: string, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM media WHERE id = ? AND deleted_at IS NULL').get(id) as Record<string, unknown> | undefined;
  if (!existing) throw new AppError(404, 'File media tidak ditemukan', 'NOT_FOUND');

  db.prepare('UPDATE media SET deleted_at = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(nowIso(), actorId, nowIso(), id);
  recordAudit({ userId: actorId, action: 'delete', module: 'media', entityId: id, summary: `Menghapus file media: ${existing.original_name}` });
}
