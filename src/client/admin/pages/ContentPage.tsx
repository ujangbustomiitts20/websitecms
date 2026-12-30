import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { CONTENT_MODULES } from '@shared/types/cms';

interface ContentRow {
  id: string;
  contentType: string;
  title: string;
  slug: string;
  excerpt: string;
  contentHtml: string;
  categoryId: string | null;
  categoryName: string | null;
  status: 'draft' | 'review' | 'published' | 'archived';
  isFeatured: boolean;
  metadata: Record<string, unknown>;
  updatedAt: string;
}

export function ContentPage({ onNotify }: { onNotify: (msg: string) => void }) {
  const [mode, setMode] = useState<'items' | 'categories' | 'tags'>('items');
  const [contentType, setContentType] = useState<string>('news');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [items, setItems] = useState<ContentRow[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string; content_type: string }[]>([]);
  const [tags, setTags] = useState<{ id: string; name: string; slug: string; usage_count: number }[]>([]);
  const [editing, setEditing] = useState<Partial<ContentRow> | null>(null);
  const [metaJson, setMetaJson] = useState('{}');

  const [newCat, setNewCat] = useState({ name: '', contentType: 'news' });
  const [newTag, setNewTag] = useState('');

  const loadItems = async () => {
    const qs = new URLSearchParams({ contentType, limit: '50' });
    if (search) qs.set('search', search);
    if (statusFilter) qs.set('status', statusFilter);
    const res = await apiFetch<{ items: ContentRow[] }>(`/api/v1/content?${qs}`);
    setItems(res.items);
  };

  const loadTaxonomies = async () => {
    const [c, t] = await Promise.all([
      apiFetch<{ items: typeof categories }>('/api/v1/content/categories'),
      apiFetch<{ items: typeof tags }>('/api/v1/content/tags'),
    ]);
    setCategories(c.items);
    setTags(t.items);
  };

  useEffect(() => {
    loadTaxonomies();
  }, []);

  useEffect(() => {
    if (mode === 'items') loadItems();
  }, [contentType, search, statusFilter, mode]);

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title) return;
    let metadata = {};
    try {
      metadata = JSON.parse(metaJson || '{}');
    } catch {
      onNotify('Format Metadata JSON tidak valid');
      return;
    }
    const payload = {
      contentType,
      title: editing.title,
      slug: editing.slug || undefined,
      categoryId: editing.categoryId || null,
      excerpt: editing.excerpt || '',
      contentHtml: editing.contentHtml || '',
      status: editing.status || 'published',
      isFeatured: Boolean(editing.isFeatured),
      metadata,
    };
    if (editing.id) {
      await apiFetch(`/api/v1/content/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      onNotify('Konten diperbarui');
    } else {
      await apiFetch('/api/v1/content', { method: 'POST', body: JSON.stringify(payload) });
      onNotify('Konten baru dipublikasikan/disimpan');
    }
    setEditing(null);
    await loadItems();
  };

  const handleDeleteItem = async (id: string) => {
    await apiFetch(`/api/v1/content/${id}`, { method: 'DELETE' });
    await loadItems();
    onNotify('Konten dihapus');
  };

  const activeMod = CONTENT_MODULES.find((m) => m.type === contentType)!;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dynamic Content Management (19 Modul)</h1>
          <p className="text-sm text-slate-500">Kelola Berita, Artikel, Pengumuman, Agenda, Produk, Layanan, Portfolio, Galeri, Dokumen, Karier, FAQ, Testimonial, Mitra, Struktur Organisasi, Manajemen, Banner, Kategori, dan Tags.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setMode('items')} className={`px-3.5 py-2 text-sm font-semibold rounded-lg ${mode === 'items' ? 'bg-blue-600 text-white' : 'bg-white border'}`}>Konten (17 Modul)</button>
          <button onClick={() => setMode('categories')} className={`px-3.5 py-2 text-sm font-semibold rounded-lg ${mode === 'categories' ? 'bg-blue-600 text-white' : 'bg-white border'}`}>Kategori ({categories.length})</button>
          <button onClick={() => setMode('tags')} className={`px-3.5 py-2 text-sm font-semibold rounded-lg ${mode === 'tags' ? 'bg-blue-600 text-white' : 'bg-white border'}`}>Tags ({tags.length})</button>
        </div>
      </div>

      {mode === 'items' && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {CONTENT_MODULES.map((m) => (
              <button
                key={m.type}
                onClick={() => { setContentType(m.type); setEditing(null); }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${contentType === m.type ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'}`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Cari ${activeMod.label}...`} className="px-3 py-1.5 text-sm border rounded-lg" />
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 text-sm border rounded-lg">
                  <option value="">Semua Status</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="review">Review</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div className="flex gap-2">
                <a href={`/${activeMod.slugPrefix}`} target="_blank" rel="noreferrer" className="px-3 py-1.5 text-sm border rounded-lg text-slate-700">Preview Publik ↗</a>
                <button
                  onClick={() => { setEditing({ title: '', excerpt: '', contentHtml: '', status: 'published', isFeatured: false }); setMetaJson('{}'); }}
                  className="px-4 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded-lg"
                >
                  + Tambah {activeMod.label}
                </button>
              </div>
            </div>

            {editing && (
              <form onSubmit={handleSaveItem} className="p-4 bg-slate-50 border rounded-xl space-y-3">
                <div className="font-bold text-sm">{editing.id ? `Edit ${activeMod.label}` : `Buat ${activeMod.label} Baru`}</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="Judul" className="px-3 py-2 text-sm border rounded bg-white" />
                  <select value={editing.categoryId || ''} onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })} className="px-3 py-2 text-sm border rounded bg-white">
                    <option value="">-- Tanpa Kategori --</option>
                    {categories.filter((c) => c.content_type === contentType).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <select value={editing.status || 'published'} onChange={(e) => setEditing({ ...editing, status: e.target.value as ContentRow['status'] })} className="px-3 py-2 text-sm border rounded bg-white">
                    <option value="draft">Draft</option>
                    <option value="review">Review</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <textarea rows={2} value={editing.excerpt || ''} onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })} placeholder="Ringkasan singkat..." className="w-full px-3 py-2 text-sm border rounded bg-white" />
                <textarea rows={5} value={editing.contentHtml || ''} onChange={(e) => setEditing({ ...editing, contentHtml: e.target.value })} placeholder="Isi konten (HTML / teks)..." className="w-full px-3 py-2 text-sm font-mono border rounded bg-white" />
                <div>
                  <label className="block text-xs font-semibold mb-1">Metadata Khusus Modul (JSON: mis. price, location, position, fileUrl, videoUrl)</label>
                  <textarea rows={2} value={metaJson} onChange={(e) => setMetaJson(e.target.value)} className="w-full px-3 py-1.5 text-xs font-mono border rounded bg-white" />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg">Simpan</button>
                  <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border text-xs rounded-lg bg-white">Batal</button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                  <tr>
                    <th className="p-3">Judul</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Diperbarui</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((it) => (
                    <tr key={it.id}>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{it.title}</div>
                        <div className="text-xs text-slate-500">/{activeMod.slugPrefix}/{it.slug}</div>
                      </td>
                      <td className="p-3 text-slate-600">{it.categoryName || '-'}</td>
                      <td className="p-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${it.status === 'published' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          {it.status}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-slate-500">{new Date(it.updatedAt).toLocaleDateString('id-ID')}</td>
                      <td className="p-3 text-right space-x-2">
                        <a href={`/${activeMod.slugPrefix}/${it.slug}`} target="_blank" rel="noreferrer" className="text-xs text-emerald-700 font-semibold">Lihat</a>
                        <button onClick={() => { setEditing(it); setMetaJson(JSON.stringify(it.metadata || {}, null, 2)); }} className="text-xs text-blue-600 font-semibold">Edit</button>
                        <button onClick={() => handleDeleteItem(it.id)} className="text-xs text-red-600 font-semibold">Hapus</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {mode === 'categories' && (
        <div className="bg-white p-5 rounded-xl border space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/v1/content/categories', { method: 'POST', body: JSON.stringify(newCat) });
              setNewCat({ ...newCat, name: '' });
              await loadTaxonomies();
              onNotify('Kategori ditambahkan');
            }}
            className="flex flex-wrap gap-2"
          >
            <input required value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} placeholder="Nama kategori baru..." className="px-3 py-2 text-sm border rounded-lg" />
            <select value={newCat.contentType} onChange={(e) => setNewCat({ ...newCat, contentType: e.target.value })} className="px-3 py-2 text-sm border rounded-lg">
              {CONTENT_MODULES.map((m) => <option key={m.type} value={m.type}>{m.label}</option>)}
            </select>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg">+ Tambah Kategori</button>
          </form>
          <div className="divide-y">
            {categories.map((c) => (
              <div key={c.id} className="py-2.5 flex justify-between items-center text-sm">
                <div><strong>{c.name}</strong> <span className="text-xs text-slate-500">({c.content_type} • /{c.slug})</span></div>
                <button
                  onClick={async () => {
                    await apiFetch(`/api/v1/content/categories/${c.id}`, { method: 'DELETE' });
                    await loadTaxonomies();
                    onNotify('Kategori dihapus');
                  }}
                  className="text-xs text-red-600"
                >Hapus</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'tags' && (
        <div className="bg-white p-5 rounded-xl border space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/v1/content/tags', { method: 'POST', body: JSON.stringify({ name: newTag }) });
              setNewTag('');
              await loadTaxonomies();
              onNotify('Tag ditambahkan');
            }}
            className="flex gap-2"
          >
            <input required value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder="Nama tag..." className="px-3 py-2 text-sm border rounded-lg" />
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg">+ Tambah Tag</button>
          </form>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <span key={t.id} className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full text-sm">
                #{t.name} ({t.usage_count})
                <button
                  onClick={async () => {
                    await apiFetch(`/api/v1/content/tags/${t.id}`, { method: 'DELETE' });
                    await loadTaxonomies();
                    onNotify('Tag dihapus');
                  }}
                  className="text-red-600 font-bold"
                >×</button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
