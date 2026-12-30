import { getDb, runInTransaction } from '../db/index.js';
import { cache } from '../config/cache.js';
import { newId, nowIso } from '../utils/crypto.js';
import { AppError } from '../middleware/error.js';
import { recordAudit } from './auditService.js';

export interface LanguageRow {
  id: string;
  code: string;
  name: string;
  native_name: string;
  direction: string;
  is_default: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export function listLanguages(activeOnly = false): LanguageRow[] {
  const db = getDb();
  const where = activeOnly ? 'WHERE is_active = 1' : '';
  const rows = db.prepare(`SELECT * FROM languages ${where} ORDER BY is_default DESC, sort_order ASC, code ASC`).all() as Record<
    string,
    unknown
  >[];
  return rows.map((r) => ({
    id: String(r.id),
    code: String(r.code),
    name: String(r.name),
    native_name: String(r.native_name),
    direction: String(r.direction || 'ltr'),
    is_default: Boolean(r.is_default),
    is_active: Boolean(r.is_active),
    sort_order: Number(r.sort_order || 0),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }));
}

export function getDefaultLanguageCode(): string {
  return cache.getOrSet('i18n:default', 300, ['i18n'], () => {
    const db = getDb();
    const row = db.prepare('SELECT code FROM languages WHERE is_default = 1 AND is_active = 1 LIMIT 1').get() as
      | { code: string }
      | undefined;
    return row?.code || 'id';
  });
}

export function createLanguage(
  data: { code: string; name: string; nativeName: string; direction?: 'ltr' | 'rtl'; isDefault?: boolean; isActive?: boolean },
  actorId: string
) {
  const id = newId();
  const now = nowIso();
  const code = data.code.trim().toLowerCase();

  runInTransaction((db) => {
    if (data.isDefault) {
      db.prepare('UPDATE languages SET is_default = 0').run();
    }
    const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM languages').get() as { m: number }).m;
    db.prepare(
      'INSERT INTO languages (id, code, name, native_name, direction, is_default, is_active, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, code, data.name.trim(), data.nativeName.trim(), data.direction || 'ltr', data.isDefault ? 1 : 0, data.isActive === false ? 0 : 1, maxOrder + 1, now, now);
  });

  cache.invalidateTags(['i18n', 'menus', 'pages', 'public']);
  recordAudit({ userId: actorId, action: 'create', module: 'languages', entityId: id, summary: `Menambahkan bahasa baru: ${data.name} (${code})` });
  return listLanguages().find((l) => l.id === id);
}

export function updateLanguage(
  id: string,
  data: { name?: string; nativeName?: string; direction?: 'ltr' | 'rtl'; isDefault?: boolean; isActive?: boolean },
  actorId: string
) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM languages WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) throw new AppError(404, 'Bahasa tidak ditemukan', 'NOT_FOUND');

  runInTransaction((tx) => {
    if (data.isDefault) {
      tx.prepare('UPDATE languages SET is_default = 0').run();
    }
    tx.prepare(
      'UPDATE languages SET name = ?, native_name = ?, direction = ?, is_default = ?, is_active = ?, updated_at = ? WHERE id = ?'
    ).run(
      data.name?.trim() || existing.name,
      data.nativeName?.trim() || existing.native_name,
      data.direction || existing.direction,
      data.isDefault !== undefined ? (data.isDefault ? 1 : 0) : existing.is_default,
      data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.is_active,
      nowIso(),
      id
    );
  });

  cache.invalidateTags(['i18n', 'menus', 'pages', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'languages', entityId: id, summary: `Memperbarui bahasa: ${existing.code}` });
  return listLanguages().find((l) => l.id === id);
}

export function deleteLanguage(id: string, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM languages WHERE id = ?').get(id) as { code: string; is_default: number } | undefined;
  if (!existing) throw new AppError(404, 'Bahasa tidak ditemukan', 'NOT_FOUND');
  if (existing.is_default) throw new AppError(400, 'Bahasa default tidak dapat dihapus', 'DEFAULT_LANG_PROTECTED');
  db.prepare('DELETE FROM languages WHERE id = ?').run(id);
  cache.invalidateTags(['i18n', 'menus', 'pages', 'public']);
  recordAudit({ userId: actorId, action: 'delete', module: 'languages', entityId: id, summary: `Menghapus bahasa: ${existing.code}` });
}

export function listTranslations(query: { languageCode?: string; entityType?: string; entityId?: string }) {
  const db = getDb();
  const where: string[] = [];
  const params: unknown[] = [];

  if (query.languageCode) {
    where.push('language_code = ?');
    params.push(query.languageCode);
  }
  if (query.entityType) {
    where.push('entity_type = ?');
    params.push(query.entityType);
  }
  if (query.entityId) {
    where.push('entity_id = ?');
    params.push(query.entityId);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return db.prepare(`SELECT * FROM translations ${whereSql} ORDER BY entity_type, entity_id, field_name`).all(...params);
}

export function upsertTranslations(
  entries: { languageCode: string; entityType: string; entityId: string; fieldName: string; translatedValue: string }[],
  actorId: string
) {
  const now = nowIso();
  runInTransaction((db) => {
    const stmt = db.prepare(
      `INSERT INTO translations (id, language_code, entity_type, entity_id, field_name, translated_value, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(language_code, entity_type, entity_id, field_name)
       DO UPDATE SET translated_value = excluded.translated_value, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
    );
    for (const e of entries) {
      stmt.run(newId(), e.languageCode.toLowerCase(), e.entityType, e.entityId, e.fieldName, e.translatedValue, actorId, now, now);
    }
  });

  cache.invalidateTags(['i18n', 'menus', 'pages', 'content', 'public']);
  recordAudit({
    userId: actorId,
    action: 'update',
    module: 'languages',
    summary: `Menyimpan ${entries.length} entri terjemahan`,
  });
}
