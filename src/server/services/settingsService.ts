import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { getDb, runInTransaction } from '../db/index.js';
import { cache } from '../config/cache.js';
import { getEnv } from '../config/env.js';
import { newId, nowIso, safeJsonParse } from '../utils/crypto.js';
import { recordAudit } from './auditService.js';

export function getAllSettings(options?: { publicOnly?: boolean; group?: string }): Record<string, unknown> {
  const cacheKey = `settings:${options?.publicOnly ? 'public' : 'all'}:${options?.group || 'all'}`;
  return cache.getOrSet(cacheKey, 300, ['settings'], () => {
    const db = getDb();
    const where: string[] = [];
    const params: unknown[] = [];
    if (options?.publicOnly) {
      where.push('is_public = 1');
    }
    if (options?.group) {
      where.push('group_name = ?');
      params.push(options.group);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = db.prepare(`SELECT key, value_json, group_name, is_public FROM settings ${whereSql}`).all(...params) as {
      key: string;
      value_json: string;
      group_name: string;
      is_public: number;
    }[];

    const out: Record<string, unknown> = {};
    for (const r of rows) {
      out[r.key] = safeJsonParse(r.value_json, r.value_json);
    }
    return out;
  });
}

export function getSettingsDetailed() {
  const db = getDb();
  const rows = db.prepare('SELECT id, group_name, key, value_json, is_public, updated_at FROM settings ORDER BY group_name, key').all() as {
    id: string;
    group_name: string;
    key: string;
    value_json: string;
    is_public: number;
    updated_at: string;
  }[];

  const grouped: Record<string, Record<string, unknown>> = {};
  for (const r of rows) {
    if (!grouped[r.group_name]) grouped[r.group_name] = {};
    grouped[r.group_name][r.key] = safeJsonParse(r.value_json, r.value_json);
  }
  return { grouped, flat: getAllSettings({ publicOnly: false }) };
}

export function updateSettings(
  updates: Record<string, unknown>,
  actorId: string,
  meta?: { groupMap?: Record<string, string>; publicKeys?: Set<string> }
) {
  const now = nowIso();
  runInTransaction((db) => {
    for (const [key, value] of Object.entries(updates)) {
      const existing = db.prepare('SELECT id, group_name, is_public FROM settings WHERE key = ?').get(key) as
        | { id: string; group_name: string; is_public: number }
        | undefined;
      if (existing) {
        db.prepare('UPDATE settings SET value_json = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(
          JSON.stringify(value),
          actorId,
          now,
          existing.id
        );
      } else {
        const groupName = meta?.groupMap?.[key] || key.split('.')[0] || 'general';
        const isPublic = meta?.publicKeys?.has(key) || !['smtp', 'backup'].includes(groupName) ? 1 : 0;
        db.prepare(
          'INSERT INTO settings (id, group_name, key, value_json, is_public, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(newId(), groupName, key, JSON.stringify(value), isPublic, actorId, now, now);
      }
    }
  });

  cache.invalidateTags(['settings', 'pages', 'public']);
  recordAudit({
    userId: actorId,
    action: 'update',
    module: 'settings',
    summary: `Memperbarui pengaturan (${Object.keys(updates).join(', ')})`,
    metadata: { keys: Object.keys(updates) },
  });

  return getSettingsDetailed();
}

export async function sendConfiguredEmail(to: string, subject: string, html: string): Promise<{ sent: boolean; reason?: string }> {
  const settings = getAllSettings({ publicOnly: false });
  const host = String(settings['smtp.host'] || '').trim();
  if (!host) {
    return { sent: false, reason: 'SMTP host belum dikonfigurasi' };
  }
  const transporter = nodemailer.createTransport({
    host,
    port: Number(settings['smtp.port'] || 587),
    secure: Boolean(settings['smtp.secure']),
    auth: settings['smtp.user']
      ? { user: String(settings['smtp.user']), pass: String(settings['smtp.pass'] || '') }
      : undefined,
  });

  await transporter.sendMail({
    from: `"${String(settings['smtp.from_name'] || 'CMS')}" <${String(settings['smtp.from_email'] || 'noreply@localhost')}>`,
    to,
    subject,
    html,
  });

  return { sent: true };
}

export function createDatabaseBackup(actorId: string) {
  const env = getEnv();
  const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || env.DATABASE_PATH);
  const backupDir = path.resolve(process.cwd(), env.STORAGE_DIR, 'backups');
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `cms-backup-${stamp}.sqlite`;
  const dest = path.join(backupDir, filename);
  fs.copyFileSync(dbPath, dest);
  const stat = fs.statSync(dest);

  recordAudit({
    userId: actorId,
    action: 'export',
    module: 'settings',
    summary: `Membuat backup database: ${filename}`,
    metadata: { filename, sizeBytes: stat.size },
  });

  return { filename, sizeBytes: stat.size, createdAt: nowIso() };
}

export function listBackups() {
  const env = getEnv();
  const backupDir = path.resolve(process.cwd(), env.STORAGE_DIR, 'backups');
  if (!fs.existsSync(backupDir)) return [];
  return fs
    .readdirSync(backupDir)
    .filter((f) => f.endsWith('.sqlite') || f.endsWith('.json'))
    .map((f) => {
      const stat = fs.statSync(path.join(backupDir, f));
      return { filename: f, sizeBytes: stat.size, createdAt: stat.mtime.toISOString() };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
