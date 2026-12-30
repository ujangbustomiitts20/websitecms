import { getDb, runInTransaction } from '../db/index.js';
import { cache } from '../config/cache.js';
import { newId, nowIso, safeJsonParse, slugify } from '../utils/crypto.js';
import { sanitizeUrl } from '../utils/sanitizer.js';
import { AppError } from '../middleware/error.js';
import { recordAudit } from './auditService.js';
import type { MenuItemNode } from '../../shared/types/cms.js';

interface RawMenuItem {
  id: string;
  menu_id: string;
  parent_id: string | null;
  title: string;
  link_type: 'internal' | 'external' | 'page' | 'category' | 'custom';
  url: string;
  page_id: string | null;
  category_id: string | null;
  icon: string;
  mega_menu_json: string;
  open_in_new_tab: number;
  sort_order: number;
  is_active: number;
  role_visibility_json: string;
  publish_at: string | null;
  unpublish_at: string | null;
  page_slug?: string | null;
  page_permalink?: string | null;
  page_is_homepage?: number | null;
  category_slug?: string | null;
  category_type?: string | null;
}

function resolveMenuUrl(row: RawMenuItem): string {
  if (row.link_type === 'page' && row.page_id) {
    if (row.page_is_homepage) return '/';
    if (row.page_permalink) return row.page_permalink.startsWith('/') ? row.page_permalink : `/${row.page_permalink}`;
    if (row.page_slug) return `/${row.page_slug}`;
  }
  if (row.link_type === 'category' && row.category_id && row.category_slug) {
    const prefix = row.category_type === 'article' ? 'artikel' : row.category_type === 'news' ? 'berita' : row.category_type || 'berita';
    return `/${prefix}?category=${encodeURIComponent(row.category_slug)}`;
  }
  return sanitizeUrl(row.url || '/');
}

function buildTree(
  rows: RawMenuItem[],
  options?: { publicFilter?: boolean; userRoles?: string[]; translations?: Map<string, string>; preview?: boolean }
): MenuItemNode[] {
  const now = Date.now();
  const map = new Map<string, MenuItemNode>();
  const roots: MenuItemNode[] = [];

  const filtered = rows.filter((row) => {
    if (!options?.publicFilter || options.preview) return true;
    if (!row.is_active) return false;
    if (row.publish_at && new Date(row.publish_at).getTime() > now) return false;
    if (row.unpublish_at && new Date(row.unpublish_at).getTime() <= now) return false;

    const roles = safeJsonParse<string[]>(row.role_visibility_json, []);
    if (roles.length > 0) {
      const userRoles = options.userRoles || [];
      const allowed = roles.some((r) => userRoles.includes(r));
      if (!allowed) return false;
    }
    return true;
  });

  for (const row of filtered) {
    const translatedTitle = options?.translations?.get(row.id) || row.title;
    map.set(row.id, {
      id: row.id,
      menuId: row.menu_id,
      parentId: row.parent_id,
      title: translatedTitle,
      linkType: row.link_type,
      url: row.url,
      resolvedUrl: resolveMenuUrl(row),
      pageId: row.page_id,
      categoryId: row.category_id,
      icon: row.icon || '',
      megaMenu: safeJsonParse(row.mega_menu_json, {}),
      openInNewTab: Boolean(row.open_in_new_tab),
      sortOrder: row.sort_order,
      isActive: Boolean(row.is_active),
      roleVisibility: safeJsonParse<string[]>(row.role_visibility_json, []),
      publishAt: row.publish_at,
      unpublishAt: row.unpublish_at,
      children: [],
    });
  }

  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortRecursive = (nodes: MenuItemNode[]) => {
    nodes.sort((a, b) => a.sortOrder - b.sortOrder);
    for (const n of nodes) sortRecursive(n.children);
  };
  sortRecursive(roots);

  return roots;
}

export function listMenus() {
  const db = getDb();
  const menus = db.prepare('SELECT * FROM menus ORDER BY location ASC, name ASC').all() as Record<string, unknown>[];
  const countStmt = db.prepare('SELECT COUNT(*) as c FROM menu_items WHERE menu_id = ?');
  return menus.map((m) => ({
    ...m,
    is_active: Boolean(m.is_active),
    itemCount: (countStmt.get(m.id) as { c: number }).c,
  }));
}

export function getMenuWithItems(menuId: string, preview = false) {
  const db = getDb();
  const menu = db.prepare('SELECT * FROM menus WHERE id = ?').get(menuId) as Record<string, unknown> | undefined;
  if (!menu) throw new AppError(404, 'Menu tidak ditemukan', 'NOT_FOUND');

  const rows = db
    .prepare(
      `SELECT mi.*, p.slug as page_slug, p.custom_permalink as page_permalink, p.is_homepage as page_is_homepage,
              c.slug as category_slug, c.content_type as category_type
       FROM menu_items mi
       LEFT JOIN pages p ON p.id = mi.page_id AND p.deleted_at IS NULL
       LEFT JOIN categories c ON c.id = mi.category_id
       WHERE mi.menu_id = ?
       ORDER BY mi.sort_order ASC, mi.created_at ASC`
    )
    .all(menuId) as RawMenuItem[];

  return {
    ...menu,
    is_active: Boolean(menu.is_active),
    items: buildTree(rows, { publicFilter: preview, preview }),
    flatItems: rows.map((r) => ({
      ...r,
      open_in_new_tab: Boolean(r.open_in_new_tab),
      is_active: Boolean(r.is_active),
      mega_menu: safeJsonParse(r.mega_menu_json, {}),
      role_visibility: safeJsonParse(r.role_visibility_json, []),
      resolvedUrl: resolveMenuUrl(r),
    })),
  };
}

export function getPublicMenuByLocation(
  location: string,
  options?: { lang?: string; userRoles?: string[]; preview?: boolean }
): MenuItemNode[] {
  const roleKey = (options?.userRoles || []).sort().join(',') || 'guest';
  const cacheKey = `menu:${location}:${options?.lang || 'id'}:${roleKey}:${options?.preview ? 'preview' : 'live'}`;
  return cache.getOrSet(cacheKey, 180, ['menus', `menu:${location}`], () => {
    const db = getDb();
    const menu = db
      .prepare('SELECT id FROM menus WHERE location = ? AND is_active = 1 ORDER BY created_at ASC LIMIT 1')
      .get(location) as { id: string } | undefined;
    if (!menu) return [];

    const rows = db
      .prepare(
        `SELECT mi.*, p.slug as page_slug, p.custom_permalink as page_permalink, p.is_homepage as page_is_homepage,
                c.slug as category_slug, c.content_type as category_type
         FROM menu_items mi
         LEFT JOIN pages p ON p.id = mi.page_id AND p.deleted_at IS NULL
         LEFT JOIN categories c ON c.id = mi.category_id
         WHERE mi.menu_id = ?
         ORDER BY mi.sort_order ASC`
      )
      .all(menu.id) as RawMenuItem[];

    const trMap = new Map<string, string>();
    if (options?.lang) {
      const trRows = db
        .prepare(
          `SELECT entity_id, translated_value FROM translations
           WHERE language_code = ? AND entity_type = 'menu_item' AND field_name = 'title'`
        )
        .all(options.lang) as { entity_id: string; translated_value: string }[];
      for (const r of trRows) trMap.set(r.entity_id, r.translated_value);
    }

    return buildTree(rows, {
      publicFilter: true,
      userRoles: options?.userRoles,
      translations: trMap,
      preview: options?.preview,
    });
  });
}

export function createMenu(data: { name: string; slug?: string; location: string; description?: string; isActive?: boolean }, actorId: string) {
  const db = getDb();
  const id = newId();
  const now = nowIso();
  const slug = slugify(data.slug || data.name);
  db.prepare(
    'INSERT INTO menus (id, name, slug, location, description, is_active, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, data.name.trim(), slug, data.location, data.description || '', data.isActive === false ? 0 : 1, actorId, actorId, now, now);

  cache.invalidateTags(['menus', 'public']);
  recordAudit({ userId: actorId, action: 'create', module: 'menus', entityId: id, summary: `Membuat menu: ${data.name}` });
  return getMenuWithItems(id);
}

export function updateMenu(id: string, data: { name?: string; location?: string; description?: string; isActive?: boolean }, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM menus WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) throw new AppError(404, 'Menu tidak ditemukan', 'NOT_FOUND');

  const now = nowIso();
  db.prepare('UPDATE menus SET name = ?, location = ?, description = ?, is_active = ?, updated_by = ?, updated_at = ? WHERE id = ?').run(
    data.name?.trim() || existing.name,
    data.location || existing.location,
    data.description ?? existing.description,
    data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.is_active,
    actorId,
    now,
    id
  );

  cache.invalidateTags(['menus', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'menus', entityId: id, summary: `Memperbarui menu: ${data.name || existing.name}` });
  return getMenuWithItems(id);
}

export function deleteMenu(id: string, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT name FROM menus WHERE id = ?').get(id) as { name: string } | undefined;
  if (!existing) throw new AppError(404, 'Menu tidak ditemukan', 'NOT_FOUND');
  db.prepare('DELETE FROM menus WHERE id = ?').run(id);
  cache.invalidateTags(['menus', 'public']);
  recordAudit({ userId: actorId, action: 'delete', module: 'menus', entityId: id, summary: `Menghapus menu: ${existing.name}` });
}

export interface MenuItemInput {
  parentId?: string | null;
  title: string;
  linkType: 'internal' | 'external' | 'page' | 'category' | 'custom';
  url?: string;
  pageId?: string | null;
  categoryId?: string | null;
  icon?: string;
  megaMenu?: Record<string, unknown>;
  openInNewTab?: boolean;
  sortOrder?: number;
  isActive?: boolean;
  roleVisibility?: string[];
  publishAt?: string | null;
  unpublishAt?: string | null;
}

export function createMenuItem(menuId: string, data: MenuItemInput, actorId: string) {
  const db = getDb();
  const menu = db.prepare('SELECT id FROM menus WHERE id = ?').get(menuId);
  if (!menu) throw new AppError(404, 'Menu tidak ditemukan', 'NOT_FOUND');

  const id = newId();
  const now = nowIso();
  const maxOrder = (
    db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM menu_items WHERE menu_id = ?').get(menuId) as { m: number }
  ).m;

  db.prepare(
    `INSERT INTO menu_items (id, menu_id, parent_id, title, link_type, url, page_id, category_id, icon, mega_menu_json, open_in_new_tab, sort_order, is_active, role_visibility_json, publish_at, unpublish_at, created_by, updated_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    menuId,
    data.parentId || null,
    data.title.trim(),
    data.linkType,
    data.url || '',
    data.pageId || null,
    data.categoryId || null,
    data.icon || '',
    JSON.stringify(data.megaMenu || {}),
    data.openInNewTab ? 1 : 0,
    data.sortOrder ?? maxOrder + 1,
    data.isActive === false ? 0 : 1,
    JSON.stringify(data.roleVisibility || []),
    data.publishAt || null,
    data.unpublishAt || null,
    actorId,
    actorId,
    now,
    now
  );

  cache.invalidateTags(['menus', 'public']);
  recordAudit({ userId: actorId, action: 'create', module: 'menus', entityId: id, summary: `Menambah item menu: ${data.title}` });
  return getMenuWithItems(menuId);
}

export function updateMenuItem(menuId: string, itemId: string, data: Partial<MenuItemInput>, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ? AND menu_id = ?').get(itemId, menuId) as RawMenuItem | undefined;
  if (!existing) throw new AppError(404, 'Item menu tidak ditemukan', 'NOT_FOUND');

  if (data.parentId === itemId) {
    throw new AppError(400, 'Item menu tidak boleh menjadi parent dari dirinya sendiri', 'INVALID_PARENT');
  }

  const now = nowIso();
  db.prepare(
    `UPDATE menu_items SET
      parent_id = ?, title = ?, link_type = ?, url = ?, page_id = ?, category_id = ?, icon = ?,
      mega_menu_json = ?, open_in_new_tab = ?, sort_order = ?, is_active = ?,
      role_visibility_json = ?, publish_at = ?, unpublish_at = ?, updated_by = ?, updated_at = ?
     WHERE id = ? AND menu_id = ?`
  ).run(
    data.parentId !== undefined ? data.parentId : existing.parent_id,
    data.title !== undefined ? data.title.trim() : existing.title,
    data.linkType ?? existing.link_type,
    data.url !== undefined ? data.url : existing.url,
    data.pageId !== undefined ? data.pageId : existing.page_id,
    data.categoryId !== undefined ? data.categoryId : existing.category_id,
    data.icon !== undefined ? data.icon : existing.icon,
    data.megaMenu !== undefined ? JSON.stringify(data.megaMenu) : existing.mega_menu_json,
    data.openInNewTab !== undefined ? (data.openInNewTab ? 1 : 0) : existing.open_in_new_tab,
    data.sortOrder !== undefined ? data.sortOrder : existing.sort_order,
    data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.is_active,
    data.roleVisibility !== undefined ? JSON.stringify(data.roleVisibility) : existing.role_visibility_json,
    data.publishAt !== undefined ? data.publishAt : existing.publish_at,
    data.unpublishAt !== undefined ? data.unpublishAt : existing.unpublish_at,
    actorId,
    now,
    itemId,
    menuId
  );

  cache.invalidateTags(['menus', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'menus', entityId: itemId, summary: `Memperbarui item menu: ${data.title || existing.title}` });
  return getMenuWithItems(menuId);
}

export function deleteMenuItem(menuId: string, itemId: string, actorId: string) {
  const db = getDb();
  const existing = db.prepare('SELECT title FROM menu_items WHERE id = ? AND menu_id = ?').get(itemId, menuId) as { title: string } | undefined;
  if (!existing) throw new AppError(404, 'Item menu tidak ditemukan', 'NOT_FOUND');
  db.prepare('DELETE FROM menu_items WHERE id = ? AND menu_id = ?').run(itemId, menuId);
  cache.invalidateTags(['menus', 'public']);
  recordAudit({ userId: actorId, action: 'delete', module: 'menus', entityId: itemId, summary: `Menghapus item menu: ${existing.title}` });
  return getMenuWithItems(menuId);
}

export function reorderMenuItems(
  menuId: string,
  items: { id: string; parentId: string | null; sortOrder: number }[],
  actorId: string
) {
  const now = nowIso();
  runInTransaction((db) => {
    const stmt = db.prepare('UPDATE menu_items SET parent_id = ?, sort_order = ?, updated_by = ?, updated_at = ? WHERE id = ? AND menu_id = ?');
    for (const item of items) {
      if (item.parentId === item.id) continue;
      stmt.run(item.parentId, item.sortOrder, actorId, now, item.id, menuId);
    }
  });
  cache.invalidateTags(['menus', 'public']);
  recordAudit({ userId: actorId, action: 'update', module: 'menus', entityId: menuId, summary: 'Mengatur ulang urutan & hierarki menu' });
  return getMenuWithItems(menuId);
}
