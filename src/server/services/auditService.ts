import { getDb } from '../db/index.js';
import { clampPagination, newId, nowIso, safeJsonParse } from '../utils/crypto.js';

export interface AuditInput {
  userId?: string | null;
  action: string;
  module: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export function recordAudit(input: AuditInput): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (id, user_id, action, module, entity_id, summary, metadata_json, ip_address, user_agent, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    newId(),
    input.userId || null,
    input.action,
    input.module,
    input.entityId || null,
    input.summary,
    JSON.stringify(input.metadata || {}),
    input.ipAddress || null,
    input.userAgent || null,
    nowIso()
  );
}

export function listAuditLogs(query: { page?: unknown; limit?: unknown; module?: string; search?: string }) {
  const db = getDb();
  const { page, limit, offset } = clampPagination(query.page, query.limit, 100);
  const where: string[] = [];
  const params: unknown[] = [];

  if (query.module) {
    where.push('a.module = ?');
    params.push(query.module);
  }
  if (query.search) {
    where.push('(a.summary LIKE ? OR a.action LIKE ? OR u.name LIKE ?)');
    const q = `%${query.search}%`;
    params.push(q, q, q);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = (
    db
      .prepare(`SELECT COUNT(*) as c FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id ${whereSql}`)
      .get(...params) as { c: number }
  ).c;

  const rows = db
    .prepare(
      `SELECT a.*, u.name as user_name, u.email as user_email
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ${whereSql}
       ORDER BY a.created_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Record<string, unknown>[];

  return {
    items: rows.map((r) => ({
      ...r,
      metadata: safeJsonParse(r.metadata_json as string, {}),
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
