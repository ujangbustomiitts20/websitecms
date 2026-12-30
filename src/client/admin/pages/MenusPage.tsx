import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

interface MenuSummary {
  id: string;
  name: string;
  slug: string;
  location: string;
  is_active: boolean;
  itemCount: number;
}

interface FlatMenuItem {
  id: string;
  parent_id: string | null;
  title: string;
  link_type: 'internal' | 'external' | 'page' | 'category' | 'custom';
  url: string;
  resolvedUrl: string;
  page_id: string | null;
  category_id: string | null;
  icon: string;
  mega_menu: { enabled?: boolean; columns?: number; description?: string };
  open_in_new_tab: boolean;
  sort_order: number;
  is_active: boolean;
  role_visibility: string[];
  publish_at: string | null;
  unpublish_at: string | null;
}

export function MenusPage({ onNotify }: { onNotify: (msg: string) => void }) {
  const [menus, setMenus] = useState<MenuSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [menuDetail, setMenuDetail] = useState<{ id: string; name: string; location: string; flatItems: FlatMenuItem[]; items: unknown[] } | null>(null);
  const [pages, setPages] = useState<{ id: string; title: string; slug: string }[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; content_type: string }[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const [newMenu, setNewMenu] = useState({ name: '', location: 'header' });
  const [itemForm, setItemForm] = useState({
    id: '',
    title: '',
    parentId: '',
    linkType: 'page' as FlatMenuItem['link_type'],
    url: '',
    pageId: '',
    categoryId: '',
    icon: '',
    openInNewTab: false,
    isActive: true,
    megaEnabled: false,
    megaDesc: '',
    roleVisibility: '',
    publishAt: '',
    unpublishAt: '',
  });

  const loadMenus = async () => {
    const res = await apiFetch<{ items: MenuSummary[] }>('/api/v1/menus');
    setMenus(res.items);
    if (!selectedId && res.items[0]) setSelectedId(res.items[0].id);
  };

  const loadSelected = async (id: string) => {
    if (!id) return;
    const res = await apiFetch<{ id: string; name: string; location: string; flatItems: FlatMenuItem[]; items: unknown[] }>(`/api/v1/menus/${id}`);
    setMenuDetail(res);
  };

  useEffect(() => {
    loadMenus();
    apiFetch<{ items: { id: string; title: string; slug: string }[] }>('/api/v1/pages?limit=100').then((r) => setPages(r.items));
    apiFetch<{ items: { id: string; name: string; content_type: string }[] }>('/api/v1/content/categories').then((r) => setCategories(r.items));
  }, []);

  useEffect(() => {
    if (selectedId) loadSelected(selectedId);
  }, [selectedId]);

  const handleCreateMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMenu.name.trim()) return;
    const created = await apiFetch<{ id: string }>('/api/v1/menus', { method: 'POST', body: JSON.stringify(newMenu) });
    setNewMenu({ name: '', location: 'header' });
    await loadMenus();
    setSelectedId(created.id);
    onNotify('Menu baru berhasil dibuat');
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !itemForm.title.trim()) return;
    const payload = {
      title: itemForm.title,
      parentId: itemForm.parentId || null,
      linkType: itemForm.linkType,
      url: itemForm.url,
      pageId: itemForm.linkType === 'page' ? itemForm.pageId || null : null,
      categoryId: itemForm.linkType === 'category' ? itemForm.categoryId || null : null,
      icon: itemForm.icon,
      openInNewTab: itemForm.openInNewTab,
      isActive: itemForm.isActive,
      megaMenu: itemForm.megaEnabled ? { enabled: true, columns: 2, description: itemForm.megaDesc } : {},
      roleVisibility: itemForm.roleVisibility
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      publishAt: itemForm.publishAt || null,
      unpublishAt: itemForm.unpublishAt || null,
    };

    if (itemForm.id) {
      await apiFetch(`/api/v1/menus/${selectedId}/items/${itemForm.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      onNotify('Item menu diperbarui');
    } else {
      await apiFetch(`/api/v1/menus/${selectedId}/items`, { method: 'POST', body: JSON.stringify(payload) });
      onNotify('Item menu ditambahkan');
    }
    setItemForm({
      id: '', title: '', parentId: '', linkType: 'page', url: '', pageId: '', categoryId: '', icon: '',
      openInNewTab: false, isActive: true, megaEnabled: false, megaDesc: '', roleVisibility: '', publishAt: '', unpublishAt: '',
    });
    await loadSelected(selectedId);
    await loadMenus();
  };

  const handleEditItem = (it: FlatMenuItem) => {
    setItemForm({
      id: it.id,
      title: it.title,
      parentId: it.parent_id || '',
      linkType: it.link_type,
      url: it.url || '',
      pageId: it.page_id || '',
      categoryId: it.category_id || '',
      icon: it.icon || '',
      openInNewTab: it.open_in_new_tab,
      isActive: it.is_active,
      megaEnabled: Boolean(it.mega_menu?.enabled),
      megaDesc: it.mega_menu?.description || '',
      roleVisibility: (it.role_visibility || []).join(', '),
      publishAt: it.publish_at || '',
      unpublishAt: it.unpublish_at || '',
    });
  };

  const handleToggleActive = async (it: FlatMenuItem) => {
    await apiFetch(`/api/v1/menus/${selectedId}/items/${it.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: !it.is_active }),
    });
    await loadSelected(selectedId);
    onNotify(`Menu "${it.title}" ${!it.is_active ? 'diaktifkan' : 'dinonaktifkan'}`);
  };

  const handleDeleteItem = async (id: string) => {
    await apiFetch(`/api/v1/menus/${selectedId}/items/${id}`, { method: 'DELETE' });
    await loadSelected(selectedId);
    await loadMenus();
    onNotify('Item menu dihapus');
  };

  const handleDropReorder = async (targetId: string) => {
    if (!dragId || dragId === targetId || !menuDetail) return;
    const list = [...menuDetail.flatItems];
    const fromIdx = list.findIndex((x) => x.id === dragId);
    const toIdx = list.findIndex((x) => x.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    const reordered = list.map((it, i) => ({ id: it.id, parentId: it.parent_id, sortOrder: i + 1 }));
    await apiFetch(`/api/v1/menus/${selectedId}/reorder`, { method: 'POST', body: JSON.stringify({ items: reordered }) });
    setDragId(null);
    await loadSelected(selectedId);
    onNotify('Urutan menu disimpan');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dynamic Menu Management</h1>
          <p className="text-sm text-slate-500">Kelola menu header, footer, sidebar, mobile, multi-level submenu, mega menu, dan drag & drop urutan.</p>
        </div>
        <button onClick={() => setShowPreview(!showPreview)} className="px-3.5 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg">
          {showPreview ? 'Tutup Preview' : 'Preview Struktur Menu'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
            <h2 className="font-bold text-sm text-slate-700 uppercase">Daftar Menu</h2>
            <div className="space-y-1.5">
              {menus.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border text-sm flex justify-between items-center ${selectedId === m.id ? 'bg-blue-50 border-blue-500 font-semibold text-blue-900' : 'border-slate-200 hover:bg-slate-50'}`}
                >
                  <div>
                    <div>{m.name}</div>
                    <div className="text-xs text-slate-500">Lokasi: {m.location}</div>
                  </div>
                  <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{m.itemCount}</span>
                </button>
              ))}
            </div>
            <form onSubmit={handleCreateMenu} className="pt-3 border-t border-slate-100 space-y-2">
              <div className="text-xs font-semibold text-slate-600">Buat Menu Baru</div>
              <input
                value={newMenu.name}
                onChange={(e) => setNewMenu({ ...newMenu, name: e.target.value })}
                placeholder="Nama menu..."
                className="w-full px-3 py-1.5 text-sm border rounded-lg"
              />
              <div className="flex gap-2">
                <select
                  value={newMenu.location}
                  onChange={(e) => setNewMenu({ ...newMenu, location: e.target.value })}
                  className="flex-1 px-2 py-1.5 text-sm border rounded-lg"
                >
                  <option value="header">Header</option>
                  <option value="footer">Footer</option>
                  <option value="sidebar">Sidebar</option>
                  <option value="mobile">Mobile</option>
                  <option value="custom">Custom</option>
                </select>
                <button type="submit" className="px-3 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded-lg">Tambah</button>
              </div>
            </form>
          </div>

          <form onSubmit={handleSaveItem} className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
            <h2 className="font-bold text-sm text-slate-800">{itemForm.id ? 'Edit Item Menu' : 'Tambah Item Menu'}</h2>
            <input required value={itemForm.title} onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })} placeholder="Label menu" className="w-full px-3 py-2 text-sm border rounded-lg" />
            <div className="grid grid-cols-2 gap-2">
              <select value={itemForm.linkType} onChange={(e) => setItemForm({ ...itemForm, linkType: e.target.value as FlatMenuItem['link_type'] })} className="px-2.5 py-2 text-sm border rounded-lg">
                <option value="page">Halaman CMS</option>
                <option value="category">Kategori Artikel</option>
                <option value="internal">Internal Link</option>
                <option value="external">External Link</option>
                <option value="custom">Custom URL</option>
              </select>
              <select value={itemForm.parentId} onChange={(e) => setItemForm({ ...itemForm, parentId: e.target.value })} className="px-2.5 py-2 text-sm border rounded-lg">
                <option value="">-- Root (Level 1) --</option>
                {menuDetail?.flatItems.filter((x) => x.id !== itemForm.id).map((x) => (
                  <option key={x.id} value={x.id}>Submenu dari: {x.title}</option>
                ))}
              </select>
            </div>
            {itemForm.linkType === 'page' && (
              <select value={itemForm.pageId} onChange={(e) => setItemForm({ ...itemForm, pageId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg">
                <option value="">-- Pilih Halaman CMS --</option>
                {pages.map((p) => <option key={p.id} value={p.id}>{p.title} (/{p.slug})</option>)}
              </select>
            )}
            {itemForm.linkType === 'category' && (
              <select value={itemForm.categoryId} onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg">
                <option value="">-- Pilih Kategori --</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.content_type})</option>)}
              </select>
            )}
            {['internal', 'external', 'custom'].includes(itemForm.linkType) && (
              <input value={itemForm.url} onChange={(e) => setItemForm({ ...itemForm, url: e.target.value })} placeholder="URL (/berita atau https://...)" className="w-full px-3 py-2 text-sm border rounded-lg" />
            )}
            <div className="grid grid-cols-2 gap-2">
              <input value={itemForm.icon} onChange={(e) => setItemForm({ ...itemForm, icon: e.target.value })} placeholder="Icon (mis. home)" className="px-3 py-2 text-sm border rounded-lg" />
              <input value={itemForm.roleVisibility} onChange={(e) => setItemForm({ ...itemForm, roleVisibility: e.target.value })} placeholder="Role (kosong=semua)" className="px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={itemForm.openInNewTab} onChange={(e) => setItemForm({ ...itemForm, openInNewTab: e.target.checked })} /> Buka di tab baru</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={itemForm.isActive} onChange={(e) => setItemForm({ ...itemForm, isActive: e.target.checked })} /> Aktif</label>
              <label className="flex items-center gap-1.5 col-span-2"><input type="checkbox" checked={itemForm.megaEnabled} onChange={(e) => setItemForm({ ...itemForm, megaEnabled: e.target.checked })} /> Aktifkan Mega Menu</label>
            </div>
            {itemForm.megaEnabled && (
              <input value={itemForm.megaDesc} onChange={(e) => setItemForm({ ...itemForm, megaDesc: e.target.value })} placeholder="Deskripsi Mega Menu..." className="w-full px-3 py-2 text-sm border rounded-lg" />
            )}
            <div className="flex gap-2">
              <button type="submit" className="flex-1 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700">
                {itemForm.id ? 'Simpan Perubahan' : '+ Tambah ke Menu'}
              </button>
              {itemForm.id && (
                <button type="button" onClick={() => setItemForm({ ...itemForm, id: '', title: '' })} className="px-3 py-2 border rounded-lg text-sm">Batal</button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-4">
          {showPreview && menuDetail && (
            <div className="bg-slate-900 text-white p-4 rounded-xl">
              <div className="text-xs uppercase text-slate-400 mb-2">Preview Navigasi ({menuDetail.location})</div>
              <div className="flex flex-wrap gap-4">
                {menuDetail.flatItems.filter((i) => i.is_active && !i.parent_id).map((root) => (
                  <div key={root.id} className="bg-slate-800 px-3 py-2 rounded-lg">
                    <div className="font-semibold text-sm">{root.title} <span className="text-xs text-slate-400">({root.resolvedUrl})</span></div>
                    {menuDetail.flatItems.filter((c) => c.parent_id === root.id && c.is_active).map((ch) => (
                      <div key={ch.id} className="text-xs text-blue-300 pl-3 mt-1">↳ {ch.title} ({ch.resolvedUrl})</div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-bold text-slate-900">{menuDetail?.name || 'Pilih Menu'}</h2>
              <span className="text-xs text-slate-500">Seret & lepas baris untuk mengubah urutan</span>
            </div>
            <div className="space-y-2">
              {menuDetail?.flatItems.map((it) => (
                <div
                  key={it.id}
                  draggable
                  onDragStart={() => setDragId(it.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropReorder(it.id)}
                  className={`flex items-center justify-between gap-3 p-3 rounded-lg border cursor-move ${it.parent_id ? 'ml-8 bg-slate-50 border-slate-200' : 'bg-white border-slate-200'} ${!it.is_active ? 'opacity-55' : ''}`}
                >
                  <div>
                    <div className="font-semibold text-sm flex items-center gap-2">
                      <span className="text-slate-400">⋮⋮</span>
                      {it.title}
                      <span className="text-xs font-normal px-2 py-0.5 bg-slate-100 rounded">{it.link_type}</span>
                      {it.mega_menu?.enabled && <span className="text-xs px-2 py-0.5 bg-purple-100 text-purple-700 rounded">Mega Menu</span>}
                    </div>
                    <div className="text-xs text-slate-500 pl-5">{it.resolvedUrl}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => handleToggleActive(it)} className={`px-2.5 py-1 text-xs rounded font-semibold ${it.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                      {it.is_active ? 'Aktif' : 'Nonaktif'}
                    </button>
                    <button onClick={() => handleEditItem(it)} className="px-2.5 py-1 text-xs bg-blue-50 text-blue-700 rounded font-semibold">Edit</button>
                    <button onClick={() => handleDeleteItem(it.id)} className="px-2.5 py-1 text-xs bg-red-50 text-red-700 rounded font-semibold">Hapus</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
