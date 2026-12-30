import bcrypt from 'bcryptjs';
import { getDb, runInTransaction } from '../db/index.js';
import { clampPagination, newId, nowIso, slugify } from '../utils/crypto.js';
import { AppError } from '../middleware/error.js';
import { recordAudit } from './auditService.js';

export function listUsers(query: { page?: unknown; limit?: unknown; search?: string; status?: string }) {
  const db = getDb();
  const { page, limit, offset } = clampPagination(query.page, query.limit);
  const where = ['u.deleted_at IS NULL'];
  const params: unknown[] = [];

  if (query.search) {
    where.push('(u.name LIKE ? OR u.email LIKE ?)');
    params.push(`%${query.search}%`, `%${query.search}%`);
  }
  if (query.status) {
    where.push('u.status = ?');
    params.push(query.status);
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const total = (db.prepare(`SELECT COUNT(*) as c FROM users u ${whereSql}`).get(...params) as { c: number }).c;

  const users = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.avatar_url, u.phone, u.status, u.last_login_at, u.created_at, u.updated_at
       FROM users u ${whereSql} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Record<string, unknown>[];

  const getRolesStmt = db.prepare(
    'SELECT r.id, r.name, r.slug FROM roles r INNER JOIN user_roles ur ON ur.role_id = r.id WHERE ur.user_id = ?'
  );

  return {
    items: users.map((u) => ({
      ...u,
      roles: getRolesStmt.all(u.id),
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export function createUser(
  data: { name: string; email: string; password: string; phone?: string; status?: string; roleIds: string[] },
  actorId: string
) {
  const now = nowIso();
  const id = newId();
  const hash = bcrypt.hashSync(data.password, 10);

  runInTransaction((db) => {
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, phone, status, created_by, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, data.name.trim(), data.email.trim().toLowerCase(), hash, data.phone || null, data.status || 'active', actorId, actorId, now, now);

    const insRole = db.prepare('INSERT OR IGNORE INTO user_roles (user_id, role_id, created_at) VALUES (?, ?, ?)');
    for (const rid of data.roleIds) {
      insRole.run(id, rid, now);
    }
  });

  recordAudit({ userId: actorId, action: 'create', module: 'users', entityId: id, summary: `Membuat pengguna baru: ${data.email}` });
  return getUserById(id);
}

export function getUserById(id: string) {
  const db = getDb();
  const user = db
    .prepare('SELECT id, name, email, avatar_url, phone, status, last_login_at, created_at, updated_at FROM users WHERE id = ? AND deleted_at IS NULL')
    .get(id) as
    | { id: string; name: string; email: string; avatar_url: string | null; phone: string | null; status: string; last_login_at: string | null; created_at: string; updated_at: string }
    | undefined;
  if (!user) throw new AppError(404, 'Pengguna tidak ditemukan', 'NOT_FOUND');
  const roles = db
    .prepare('SELECT r.id, r.name, r.slug FROM roles r INNER JOIN user_roles ur ON ur.role_id = r.id WHERE ur.user_id = ?')
    .all(id);
  return { ...user, roles };
}

export function updateUser(
  id: string,
  data: { name?: string; email?: string; password?: string; phone?: string; status?: string; roleIds?: string[] },
  actorId: string
) {
  const existing = getUserById(id);
  const now = nowIso();

  runInTransaction((db) => {
    const updates: string[] = ['updated_by = ?', 'updated_at = ?'];
    const params: unknown[] = [actorId, now];

    if (data.name !== undefined) {
      updates.push('name = ?');
      params.push(data.name.trim());
    }
    if (data.email !== undefined) {
      updates.push('email = ?');
      params.push(data.email.trim().toLowerCase());
    }
    if (data.phone !== undefined) {
      updates.push('phone = ?');
      params.push(data.phone);
    }
    if (data.status !== undefined) {
      updates.push('status = ?');
      params.push(data.status);
    }
    if (data.password) {
      updates.push('password_hash = ?');
      params.push(bcrypt.hashSync(data.password, 10));
    }

    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params, id);

    if (data.roleIds) {
      db.prepare('DELETE FROM user_roles WHERE user_id = ?').run(id);
      const insRole = db.prepare('INSERT OR IGNORE INTO user_roles (user_id, role_id, created_at) VALUES (?, ?, ?)');
      for (const rid of data.roleIds) {
        insRole.run(id, rid, now);
      }
    }
  });

  recordAudit({ userId: actorId, action: 'update', module: 'users', entityId: id, summary: `Memperbarui pengguna: ${existing.email}` });
  return getUserById(id);
}

export function deleteUser(id: string, actorId: string) {
  if (id === actorId) {
    throw new AppError(400, 'Tidak dapat menghapus akun sendiri', 'SELF_DELETE_FORBIDDEN');
  }
  const existing = getUserById(id);
  const db = getDb();
  const now = nowIso();
  db.prepare('UPDATE users SET deleted_at = ?, status = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(now, 'inactive', actorId, now, id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
  recordAudit({ userId: actorId, action: 'delete', module: 'users', entityId: id, summary: `Menghapus pengguna: ${existing.email}` });
}

export function listRoles() {
  const db = getDb();
  const roles = db.prepare('SELECT * FROM roles ORDER BY is_system DESC, name ASC').all() as Record<string, unknown>[];
  const permStmt = db.prepare(
    `SELECT p.id, p.module, p.action, p.code FROM permissions p
     INNER JOIN role_permissions rp ON rp.permission_id = p.id
     WHERE rp.role_id = ? ORDER BY p.module, p.action`
  );
  const userCountStmt = db.prepare('SELECT COUNT(*) as c FROM user_roles WHERE role_id = ?');
  return roles.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    description: String(r.description || ''),
    is_system: Boolean(r.is_system),
    permissions: permStmt.all(r.id),
    userCount: (userCountStmt.get(r.id) as { c: number }).c,
  }));
}

export function createRole(
  data: { name: string; slug?: string; description?: string; permissionIds: string[] },
  actorId: string
) {
  const id = newId();
  const now = nowIso();
  const slug = slugify(data.slug || data.name).replace(/-/g, '_');

  runInTransaction((db) => {
    db.prepare(
      'INSERT INTO roles (id, name, slug, description, is_system, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)'
    ).run(id, data.name.trim(), slug, data.description || '', actorId, actorId, now, now);

    const ins = db.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id, created_at) VALUES (?, ?, ?)');
    for (const pid of data.permissionIds) {
      ins.run(id, pid, now);
    }
  });

  recordAudit({ userId: actorId, action: 'create', module: 'roles', entityId: id, summary: `Membuat role baru: ${data.name}` });
  return listRoles().find((r) => r.id === id);
}

export function updateRole(
  id: string,
  data: { name?: string; description?: string; permissionIds?: string[] },
  actorId: string
) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM roles WHERE id = ?').get(id) as { id: string; name: string; slug: string; is_system: number } | undefined;
  if (!existing) throw new AppError(404, 'Role tidak ditemukan', 'NOT_FOUND');

  const now = nowIso();
  runInTransaction((tx) => {
    if (data.name !== undefined || data.description !== undefined) {
      tx.prepare('UPDATE roles SET name = ?, description = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(
        data.name?.trim() || existing.name,
        data.description ?? '',
        actorId,
        now,
        id
      );
    }
    if (data.permissionIds && existing.slug !== 'super_admin') {
      tx.prepare('DELETE FROM role_permissions WHERE role_id = ?').run(id);
      const ins = tx.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id, created_at) VALUES (?, ?, ?)');
      for (const pid of data.permissionIds) {
        ins.run(id, pid, now);
      }
    }
  });

  recordAudit({ userId: actorId, action: 'update', module: 'roles', entityId: id, summary: `Memperbarui role: ${existing.name}` });
  return listRoles().find((r) => r.id === id);
}

export function deleteRole(id: string, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM roles WHERE id = ?').get(id) as { id: string; name: string; is_system: number } | undefined;
  if (!existing) throw new AppError(404, 'Role tidak ditemukan', 'NOT_FOUND');
  if (existing.is_system) throw new AppError(400, 'Role bawaan sistem tidak dapat dihapus', 'SYSTEM_ROLE_PROTECTED');
  db.prepare('DELETE FROM roles WHERE id = ?').run(id);
  recordAudit({ userId: actorId, action: 'delete', module: 'roles', entityId: id, summary: `Menghapus role: ${existing.name}` });
}

export function listPermissions() {
  const db = getDb();
  return db.prepare('SELECT * FROM permissions ORDER BY module ASC, action ASC').all();
}

export function createPermission(data: { module: string; action: string; description?: string }, actorId: string) {
  const db = getDb();
  const mod = slugify(data.module).replace(/-/g, '_');
  const act = slugify(data.action).replace(/-/g, '_');
  const code = `${mod}.${act}`;
  const id = newId();
  const now = nowIso();
  db.prepare('INSERT INTO permissions (id, module, action, code, description, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
    id, mod, act, code, data.description || `${act} on ${mod}`, now
  );
  // Auto grant to super_admin
  const sa = db.prepare("SELECT id FROM roles WHERE slug = 'super_admin'").get() as { id: string } | undefined;
  if (sa) {
    db.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id, created_at) VALUES (?, ?, ?)').run(sa.id, id, now);
  }
  recordAudit({ userId: actorId, action: 'create', module: 'roles', entityId: id, summary: `Menambah permission dinamis: ${code}` });
  return db.prepare('SELECT * FROM permissions WHERE id = ?').get(id);
}
