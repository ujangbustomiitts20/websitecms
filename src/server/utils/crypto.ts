import crypto from 'node:crypto';

export function newId(): string {
  return crypto.randomUUID();
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s_-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function clampPagination(page?: unknown, limit?: unknown, maxLimit = 100) {
  const p = Math.max(1, Number.parseInt(String(page ?? '1'), 10) || 1);
  const l = Math.min(maxLimit, Math.max(1, Number.parseInt(String(limit ?? '20'), 10) || 20));
  return { page: p, limit: l, offset: (p - 1) * l };
}
