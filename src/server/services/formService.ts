import * as XLSX from 'xlsx';
import { getDb, runInTransaction } from '../db/index.js';
import { cache } from '../config/cache.js';
import { clampPagination, newId, nowIso, safeJsonParse, slugify } from '../utils/crypto.js';
import { escapeHtml } from '../utils/sanitizer.js';
import { AppError } from '../middleware/error.js';
import { recordAudit } from './auditService.js';
import { sendConfiguredEmail } from './settingsService.js';
import { processUploadedFile } from './mediaService.js';

export interface FormFieldInput {
  id?: string;
  name: string;
  label: string;
  fieldType: 'text' | 'textarea' | 'email' | 'number' | 'phone' | 'date' | 'dropdown' | 'radio' | 'checkbox' | 'file';
  placeholder?: string;
  helpText?: string;
  defaultValue?: string;
  isRequired?: boolean;
  options?: string[];
  validation?: { minLength?: number; maxLength?: number; min?: number; max?: number; pattern?: string };
  conditional?: { field?: string; operator?: 'equals' | 'not_equals' | 'contains'; value?: string };
  sortOrder?: number;
}

export interface FormInput {
  name: string;
  slug?: string;
  description?: string;
  isActive?: boolean;
  settings?: {
    submitLabel?: string;
    successMessage?: string;
    notifyEmail?: string;
    enableAntiSpam?: boolean;
  };
  fields?: FormFieldInput[];
}

function hydrateForm(row: Record<string, unknown>, fields: Record<string, unknown>[]) {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description || ''),
    settings: safeJsonParse<Record<string, unknown>>(row.settings_json as string, {}),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    fields: fields.map((f) => ({
      id: String(f.id),
      formId: String(f.form_id),
      name: String(f.name),
      label: String(f.label),
      fieldType: String(f.field_type),
      placeholder: String(f.placeholder || ''),
      helpText: String(f.help_text || ''),
      defaultValue: String(f.default_value || ''),
      isRequired: Boolean(f.is_required),
      options: safeJsonParse<string[]>(f.options_json as string, []),
      validation: safeJsonParse<Record<string, unknown>>(f.validation_json as string, {}),
      conditional: safeJsonParse<Record<string, unknown>>(f.conditional_json as string, {}),
      sortOrder: Number(f.sort_order || 0),
    })),
  };
}

export function listForms() {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM forms WHERE deleted_at IS NULL ORDER BY updated_at DESC').all() as Record<string, unknown>[];
  const subCount = db.prepare('SELECT COUNT(*) as c FROM form_submissions WHERE form_id = ?');
  const fieldCount = db.prepare('SELECT COUNT(*) as c FROM form_fields WHERE form_id = ?');
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    settings: safeJsonParse(r.settings_json as string, {}),
    isActive: Boolean(r.is_active),
    fieldCount: (fieldCount.get(r.id) as { c: number }).c,
    submissionCount: (subCount.get(r.id) as { c: number }).c,
    updatedAt: r.updated_at,
  }));
}

export function getFormById(id: string) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM forms WHERE id = ? AND deleted_at IS NULL').get(id) as Record<string, unknown> | undefined;
  if (!row) throw new AppError(404, 'Formulir tidak ditemukan', 'NOT_FOUND');
  const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? ORDER BY sort_order ASC').all(id) as Record<string, unknown>[];
  return hydrateForm(row, fields);
}

export function getPublicFormBySlug(slug: string) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM forms WHERE slug = ? AND is_active = 1 AND deleted_at IS NULL').get(slug) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;
  const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? ORDER BY sort_order ASC').all(row.id) as Record<string, unknown>[];
  return hydrateForm(row, fields);
}

export function createForm(data: FormInput, actorId: string | null) {
  const id = newId();
  const now = nowIso();
  const slug = slugify(data.slug || data.name);
  const safeActor = actorId && actorId !== 'system' ? actorId : null;

  runInTransaction((db) => {
    db.prepare(
      'INSERT INTO forms (id, name, slug, description, settings_json, is_active, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      id,
      data.name.trim(),
      slug,
      data.description || '',
      JSON.stringify({
        submitLabel: 'Kirim',
        successMessage: 'Terima kasih, data Anda telah berhasil dikirim.',
        enableAntiSpam: true,
        ...(data.settings || {}),
      }),
      data.isActive === false ? 0 : 1,
      safeActor,
      safeActor,
      now,
      now
    );

    if (data.fields?.length) {
      const ins = db.prepare(
        `INSERT INTO form_fields (id, form_id, name, label, field_type, placeholder, help_text, default_value, is_required, options_json, validation_json, conditional_json, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      data.fields.forEach((f, idx) => {
        ins.run(
          newId(),
          id,
          slugify(f.name || f.label).replace(/-/g, '_'),
          f.label.trim(),
          f.fieldType,
          f.placeholder || '',
          f.helpText || '',
          f.defaultValue || '',
          f.isRequired ? 1 : 0,
          JSON.stringify(f.options || []),
          JSON.stringify(f.validation || {}),
          JSON.stringify(f.conditional || {}),
          f.sortOrder ?? idx + 1,
          now,
          now
        );
      });
    }
  });

  cache.invalidateTags(['forms', 'public']);
  recordAudit({ userId: safeActor, action: 'create', module: 'forms', entityId: id, summary: `Membuat formulir dinamis: ${data.name}` });
  return getFormById(id);
}

export function updateForm(id: string, data: Partial<FormInput>, actorId: string) {
  const existing = getFormById(id);
  const now = nowIso();

  runInTransaction((db) => {
    db.prepare(
      'UPDATE forms SET name = ?, slug = ?, description = ?, settings_json = ?, is_active = ?, updated_by = ?, updated_at = ? WHERE id = ?'
    ).run(
      data.name?.trim() || existing.name,
      data.slug ? slugify(data.slug) : existing.slug,
      data.description !== undefined ? data.description : existing.description,
      data.settings !== undefined ? JSON.stringify({ ...existing.settings, ...data.settings }) : JSON.stringify(existing.settings),
      data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.isActive ? 1 : 0,
      actorId,
      now,
      id
    );

    if (data.fields) {
      db.prepare('DELETE FROM form_fields WHERE form_id = ?').run(id);
      const ins = db.prepare(
        `INSERT INTO form_fields (id, form_id, name, label, field_type, placeholder, help_text, default_value, is_required, options_json, validation_json, conditional_json, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      data.fields.forEach((f, idx) => {
        ins.run(
          newId(),
          id,
          slugify(f.name || f.label).replace(/-/g, '_'),
          f.label.trim(),
          f.fieldType,
          f.placeholder || '',
          f.helpText || '',
          f.defaultValue || '',
          f.isRequired ? 1 : 0,
          JSON.stringify(f.options || []),
          JSON.stringify(f.validation || {}),
          JSON.stringify(f.conditional || {}),
          f.sortOrder ?? idx + 1,
          now,
          now
        );
      });
    }
  });

  cache.invalidateTags(['forms', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'forms', entityId: id, summary: `Memperbarui formulir: ${data.name || existing.name}` });
  return getFormById(id);
}

export function deleteForm(id: string, actorId: string) {
  const existing = getFormById(id);
  const db = getDb();
  const now = nowIso();
  db.prepare('UPDATE forms SET deleted_at = ?, is_active = 0, updated_by = ?, updated_at = ? WHERE id = ?').run(now, actorId, now, id);
  cache.invalidateTags(['forms', 'public']);
  recordAudit({ userId: actorId, action: 'delete', module: 'forms', entityId: id, summary: `Menghapus formulir: ${existing.name}` });
}

function isFieldConditionMet(conditional: Record<string, unknown>, payload: Record<string, unknown>): boolean {
  const targetField = conditional?.field as string | undefined;
  if (!targetField) return true;
  const val = String(payload[targetField] ?? '');
  const expected = String(conditional.value ?? '');
  const op = String(conditional.operator || 'equals');
  if (op === 'equals') return val === expected;
  if (op === 'not_equals') return val !== expected;
  if (op === 'contains') return val.toLowerCase().includes(expected.toLowerCase());
  return true;
}

export async function submitPublicForm(
  slug: string,
  rawPayload: Record<string, unknown>,
  files: Express.Multer.File[],
  meta: { ipAddress?: string; userAgent?: string }
) {
  const form = getPublicFormBySlug(slug);
  if (!form) throw new AppError(404, 'Formulir tidak ditemukan atau tidak aktif', 'FORM_NOT_FOUND');

  // Anti-spam honeypot check
  if (form.settings.enableAntiSpam !== false) {
    if (rawPayload._hp_website && String(rawPayload._hp_website).trim() !== '') {
      throw new AppError(400, 'Pengiriman ditolak oleh proteksi anti-spam', 'SPAM_DETECTED');
    }
  }

  const errors: Record<string, string> = {};
  const cleanedData: Record<string, unknown> = {};
  const uploadedFiles: { fieldName: string; originalName: string; url: string }[] = [];

  // Process uploaded files mapped by fieldname
  const filesByField = new Map<string, Express.Multer.File>();
  for (const f of files) {
    filesByField.set(f.fieldname, f);
  }

  for (const field of form.fields) {
    if (!isFieldConditionMet(field.conditional, rawPayload)) {
      continue;
    }

    if (field.fieldType === 'file') {
      const f = filesByField.get(field.name);
      if (field.isRequired && !f) {
        errors[field.name] = `${field.label} wajib diunggah`;
        continue;
      }
      if (f) {
        const saved = await processUploadedFile(f, { altText: f.originalname }, 'public-form');
        uploadedFiles.push({ fieldName: field.name, originalName: f.originalname, url: String(saved.url) });
        cleanedData[field.name] = String(saved.url);
      }
      continue;
    }

    const rawVal = rawPayload[field.name];
    const strVal = Array.isArray(rawVal) ? rawVal.join(', ') : String(rawVal ?? '').trim();

    if (field.isRequired && !strVal) {
      errors[field.name] = `${field.label} wajib diisi`;
      continue;
    }

    if (strVal) {
      if (field.fieldType === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) {
        errors[field.name] = `${field.label} harus berupa alamat email yang valid`;
      }
      if (field.fieldType === 'number' && Number.isNaN(Number(strVal))) {
        errors[field.name] = `${field.label} harus berupa angka`;
      }
      const rules = field.validation as { minLength?: number; maxLength?: number; min?: number; max?: number };
      if (rules.minLength && strVal.length < rules.minLength) {
        errors[field.name] = `${field.label} minimal ${rules.minLength} karakter`;
      }
      if (rules.maxLength && strVal.length > rules.maxLength) {
        errors[field.name] = `${field.label} maksimal ${rules.maxLength} karakter`;
      }
      if (field.fieldType === 'number') {
        const num = Number(strVal);
        if (rules.min !== undefined && num < rules.min) errors[field.name] = `${field.label} minimal ${rules.min}`;
        if (rules.max !== undefined && num > rules.max) errors[field.name] = `${field.label} maksimal ${rules.max}`;
      }
    }

    cleanedData[field.name] = field.fieldType === 'checkbox' && Array.isArray(rawVal) ? rawVal : strVal;
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Mohon periksa kembali isian formulir Anda', 'FORM_VALIDATION_ERROR', errors);
  }

  const db = getDb();
  const id = newId();
  const now = nowIso();
  db.prepare(
    `INSERT INTO form_submissions (id, form_id, data_json, files_json, status, ip_address, user_agent, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'new', ?, ?, ?, ?)`
  ).run(id, form.id, JSON.stringify(cleanedData), JSON.stringify(uploadedFiles), meta.ipAddress || null, meta.userAgent || null, now, now);

  // Best-effort email notification if configured
  const notifyEmail = String(form.settings.notifyEmail || '').trim();
  if (notifyEmail) {
    const rowsHtml = Object.entries(cleanedData)
      .map(([k, v]) => `<tr><td><strong>${escapeHtml(k)}</strong></td><td>${escapeHtml(String(v))}</td></tr>`)
      .join('');
    sendConfiguredEmail(
      notifyEmail,
      `[Formulir ${form.name}] Kiriman Baru`,
      `<h3>Kiriman Baru pada ${escapeHtml(form.name)}</h3><table border="1" cellpadding="6">${rowsHtml}</table>`
    ).catch(() => {});
  }

  return {
    id,
    formId: form.id,
    message: String(form.settings.successMessage || 'Terima kasih, pesan Anda telah diterima.'),
    createdAt: now,
  };
}

export function listSubmissions(formId: string, query: { page?: unknown; limit?: unknown; status?: string }) {
  getFormById(formId);
  const db = getDb();
  const { page, limit, offset } = clampPagination(query.page, query.limit, 100);
  const where = ['form_id = ?'];
  const params: unknown[] = [formId];

  if (query.status) {
    where.push('status = ?');
    params.push(query.status);
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const total = (db.prepare(`SELECT COUNT(*) as c FROM form_submissions ${whereSql}`).get(...params) as { c: number }).c;
  const rows = db
    .prepare(`SELECT * FROM form_submissions ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as Record<string, unknown>[];

  return {
    items: rows.map((r) => ({
      id: r.id,
      formId: r.form_id,
      data: safeJsonParse<Record<string, unknown>>(r.data_json as string, {}),
      files: safeJsonParse<unknown[]>(r.files_json as string, []),
      status: r.status,
      ipAddress: r.ip_address,
      createdAt: r.created_at,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export function updateSubmissionStatus(formId: string, submissionId: string, status: string, actorId: string) {
  const db = getDb();
  const res = db
    .prepare('UPDATE form_submissions SET status = ?, updated_at = ? WHERE id = ? AND form_id = ?')
    .run(status, nowIso(), submissionId, formId);
  if (res.changes === 0) throw new AppError(404, 'Submission tidak ditemukan', 'NOT_FOUND');
  recordAudit({ userId: actorId, action: 'update', module: 'forms', entityId: submissionId, summary: `Mengubah status submission menjadi ${status}` });
}

export function deleteSubmission(formId: string, submissionId: string, actorId: string) {
  const db = getDb();
  const res = db.prepare('DELETE FROM form_submissions WHERE id = ? AND form_id = ?').run(submissionId, formId);
  if (res.changes === 0) throw new AppError(404, 'Submission tidak ditemukan', 'NOT_FOUND');
  recordAudit({ userId: actorId, action: 'delete', module: 'forms', entityId: submissionId, summary: 'Menghapus submission formulir' });
}

export function exportSubmissionsBuffer(formId: string, format: 'csv' | 'xlsx'): { buffer: Buffer; mime: string; filename: string } {
  const form = getFormById(formId);
  const db = getDb();
  const rows = db.prepare('SELECT * FROM form_submissions WHERE form_id = ? ORDER BY created_at DESC').all(formId) as Record<string, unknown>[];

  const records = rows.map((r) => {
    const data = safeJsonParse<Record<string, unknown>>(r.data_json as string, {});
    return {
      ID: String(r.id),
      Status: String(r.status),
      Tanggal: String(r.created_at),
      ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Array.isArray(v) ? v.join('; ') : String(v ?? '')])),
    };
  });

  const sheet = XLSX.utils.json_to_sheet(records.length ? records : [{ Info: 'Belum ada kiriman' }]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Submissions');

  if (format === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(sheet);
    return {
      buffer: Buffer.from(csv, 'utf-8'),
      mime: 'text/csv; charset=utf-8',
      filename: `${form.slug}-submissions.csv`,
    };
  }
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  return {
    buffer: buf,
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename: `${form.slug}-submissions.xlsx`,
  };
}
