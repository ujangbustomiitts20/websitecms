import bcrypt from 'bcryptjs';
import { getDb } from '../db/index.js';
import { getEnv } from '../config/env.js';
import { newId, nowIso, randomToken, sha256 } from '../utils/crypto.js';
import { AppError } from '../middleware/error.js';
import { recordAudit } from './auditService.js';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  status: string;
  roles: string[];
  permissions: string[];
}

export interface SessionContext {
  sessionId: string;
  csrfToken: string;
  user: AuthUser;
}

export function getUserWithRbac(userId: string): AuthUser | null {
  const db = getDb();
  const user = db
    .prepare('SELECT id, name, email, avatar_url, status FROM users WHERE id = ? AND deleted_at IS NULL')
    .get(userId) as { id: string; name: string; email: string; avatar_url: string | null; status: string } | undefined;

  if (!user) return null;

  const roles = (
    db
      .prepare(
        `SELECT r.slug FROM roles r
         INNER JOIN user_roles ur ON ur.role_id = r.id
         WHERE ur.user_id = ?`
      )
      .all(userId) as { slug: string }[]
  ).map((r) => r.slug);

  const permissions = (
    db
      .prepare(
        `SELECT DISTINCT p.code FROM permissions p
         INNER JOIN role_permissions rp ON rp.permission_id = p.id
         INNER JOIN user_roles ur ON ur.role_id = rp.role_id
         WHERE ur.user_id = ?`
      )
      .all(userId) as { code: string }[]
  ).map((p) => p.code);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatar_url,
    status: user.status,
    roles,
    permissions,
  };
}

export function loginWithPassword(
  email: string,
  password: string,
  meta: { ipAddress?: string; userAgent?: string }
): { token: string; csrfToken: string; user: AuthUser; expiresAt: string } {
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const userRow = db
    .prepare('SELECT id, name, email, password_hash, status FROM users WHERE LOWER(email) = ? AND deleted_at IS NULL')
    .get(normalizedEmail) as
    | { id: string; name: string; email: string; password_hash: string; status: string }
    | undefined;

  if (!userRow || !bcrypt.compareSync(password, userRow.password_hash)) {
    throw new AppError(401, 'Email atau kata sandi salah', 'INVALID_CREDENTIALS');
  }
  if (userRow.status !== 'active') {
    throw new AppError(403, 'Akun tidak aktif atau ditangguhkan', 'ACCOUNT_INACTIVE');
  }

  const rawToken = randomToken(32);
  const tokenHash = sha256(rawToken);
  const csrfToken = randomToken(24);
  const env = getEnv();
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 3600 * 1000).toISOString();
  const now = nowIso();

  db.prepare(
    'INSERT INTO sessions (id, user_id, token_hash, csrf_token, ip_address, user_agent, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(newId(), userRow.id, tokenHash, csrfToken, meta.ipAddress || null, meta.userAgent || null, expiresAt, now);

  db.prepare('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?').run(now, now, userRow.id);

  recordAudit({
    userId: userRow.id,
    action: 'login',
    module: 'auth',
    entityId: userRow.id,
    summary: `Login berhasil: ${userRow.email}`,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  const user = getUserWithRbac(userRow.id)!;
  return { token: rawToken, csrfToken, user, expiresAt };
}

export function validateSessionToken(rawToken: string): SessionContext | null {
  if (!rawToken) return null;
  const db = getDb();
  const tokenHash = sha256(rawToken);
  const session = db
    .prepare('SELECT id, user_id, csrf_token, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as { id: string; user_id: string; csrf_token: string; expires_at: string } | undefined;

  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(session.id);
    return null;
  }

  const user = getUserWithRbac(session.user_id);
  if (!user || user.status !== 'active') return null;

  return {
    sessionId: session.id,
    csrfToken: session.csrf_token,
    user,
  };
}

export function logoutSession(rawToken: string, userId?: string): void {
  const db = getDb();
  if (rawToken) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(rawToken));
  }
  if (userId) {
    recordAudit({
      userId,
      action: 'logout',
      module: 'auth',
      entityId: userId,
      summary: 'Logout dari Admin Panel',
    });
  }
}

export function changePassword(userId: string, currentPassword: string, newPassword: string): void {
  const db = getDb();
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as { password_hash: string } | undefined;
  if (!row || !bcrypt.compareSync(currentPassword, row.password_hash)) {
    throw new AppError(400, 'Kata sandi saat ini tidak sesuai', 'INVALID_PASSWORD');
  }
  const newHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(newHash, userId, nowIso(), userId);
  recordAudit({
    userId,
    action: 'update',
    module: 'auth',
    entityId: userId,
    summary: 'Mengubah kata sandi akun sendiri',
  });
}
