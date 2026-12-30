import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

interface PageRow {
  id: string;
  title: string;
  slug: string;
  customPermalink: string | null;
  excerpt: string;
  contentHtml: string;
  templateId: string | null;
  status: 'draft' | 'review' | 'published' | 'archived';
  isHomepage: boolean;
  scheduledAt: string | null;
  previewToken: string | null;
  seo: Record<string, string>;
  sections?: SectionRow[];
}

interface SectionRow {
  id: string;
  componentType: string;
  title: string;
  config: Record<string, unknown>;
  style: Record<string, unknown>;
  visibility: { desktop: boolean; tablet: boolean; mobile: boolean };
  dataSource: { mode: 'static' | 'dynamic'; contentType?: string; limit?: number };
  sortOrder: number;
  isActive: boolean;
}

interface ComponentDef {
  type: string;
  name: string;
  category: string;
  description: string;
  defaultConfig: Record<string, unknown>;
  schema: { fields?: { key: string; label: string; type: string }[]; supportsDynamicData?: boolean; defaultContentType?: string };
}

export function PagesBuilderPage({ onNotify }: { onNotify: (msg: string) => void }) {
  const [pages, setPages] = useState<PageRow[]>([]);
  const [templates, setTemplates] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [components, setComponents] = useState<ComponentDef[]>([]);
  const [forms, setForms] = useState<{ slug: string; name: string }[]>([]);
  const [activePage, setActivePage] = useState<PageRow | null>(null);
  const [revisions, setRevisions] = useState<{ id: string; version_number: number; change_note: string; author_name: string; created_at: string }[]>([]);
  const [subTab, setSubTab] = useState<'builder' | 'settings' | 'revisions' | 'preview'>('builder');
  const [editingSection, setEditingSection] = useState<SectionRow | null>(null);
  const [sectionConfigText, setSectionConfigText] = useState('{}');
  const [dragSecId, setDragSecId] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');

  const loadList = async () => {
    const res = await apiFetch<{ items: PageRow[] }>('/api/v1/pages?limit=100');
    setPages(res.items);
  };

  const openPage = async (id: string) => {
    const detail = await apiFetch<PageRow>(`/api/v1/pages/${id}`);
    setActivePage(detail);
    setEditingSection(null);
    const rev = await apiFetch<{ items: typeof revisions }>(`/api/v1/pages/${id}/revisions`);
    setRevisions(rev.items);
  };

  useEffect(() => {
    loadList();
    apiFetch<{ items: typeof templates }>('/api/v1/pages/templates').then((r) => setTemplates(r.items));
    apiFetch<{ items: ComponentDef[] }>('/api/v1/pages/components').then((r) => setComponents(r.items));
    apiFetch<{ items: { slug: string; name: string }[] }>('/api/v1/forms').then((r) => setForms(r.items));
  }, []);

  const handleCreatePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = await apiFetch<PageRow>('/api/v1/pages', {
      method: 'POST',
      body: JSON.stringify({ title: newTitle, status: 'draft' }),
    });
    setNewTitle('');
    await loadList();
    await openPage(created.id);
    onNotify('Halaman baru berhasil dibuat');
  };

  const handleUpdatePageMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePage) return;
    await apiFetch(`/api/v1/pages/${activePage.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: activePage.title,
        slug: activePage.slug,
        customPermalink: activePage.customPermalink,
        excerpt: activePage.excerpt,
        contentHtml: activePage.contentHtml,
        templateId: activePage.templateId,
        status: activePage.status,
        isHomepage: activePage.isHomepage,
        scheduledAt: activePage.scheduledAt || null,
        seo: activePage.seo,
      }),
    });
    await loadList();
    await openPage(activePage.id);
    onNotify('Pengaturan halaman & revisi baru tersimpan');
  };

  const handleDuplicate = async (id: string) => {
    const copy = await apiFetch<PageRow>(`/api/v1/pages/${id}/duplicate`, { method: 'POST' });
    await loadList();
    await openPage(copy.id);
    onNotify('Halaman berhasil diduplikasi');
  };

  const handleDeletePage = async (id: string) => {
    await apiFetch(`/api/v1/pages/${id}`, { method: 'DELETE' });
    if (activePage?.id === id) setActivePage(null);
    await loadList();
    onNotify('Halaman dihapus');
  };

  const handleAddComponent = async (comp: ComponentDef) => {
    if (!activePage) return;
    await apiFetch(`/api/v1/pages/${activePage.id}/sections`, {
      method: 'POST',
      body: JSON.stringify({
        componentType: comp.type,
        title: comp.name,
        config: comp.defaultConfig,
        dataSource: comp.schema?.supportsDynamicData
          ? { mode: 'dynamic', contentType: comp.schema.defaultContentType || 'news', limit: 6 }
          : { mode: 'static' },
      }),
    });
    await openPage(activePage.id);
    onNotify(`Komponen "${comp.name}" ditambahkan`);
  };

  const selectSection = (sec: SectionRow) => {
    setEditingSection({ ...sec });
    setSectionConfigText(JSON.stringify(sec.config, null, 2));
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePage || !editingSection) return;
    let parsedConfig = editingSection.config;
    try {
      parsedConfig = JSON.parse(sectionConfigText);
    } catch {
      onNotify('Format JSON konfigurasi komponen tidak valid');
      return;
    }
    await apiFetch(`/api/v1/pages/${activePage.id}/sections/${editingSection.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: editingSection.title,
        config: parsedConfig,
        style: editingSection.style,
        visibility: editingSection.visibility,
        dataSource: editingSection.dataSource,
        isActive: editingSection.isActive,
      }),
    });
    await openPage(activePage.id);
    onNotify('Section diperbarui & dipublikasikan ke database');
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (!activePage) return;
    await apiFetch(`/api/v1/pages/${activePage.id}/sections/${sectionId}`, { method: 'DELETE' });
    await openPage(activePage.id);
    onNotify('Section dihapus');
  };

  const handleReorderSections = async (ids: string[]) => {
    if (!activePage) return;
    await apiFetch(`/api/v1/pages/${activePage.id}/sections/reorder`, {
      method: 'POST',
      body: JSON.stringify({ sectionIds: ids }),
    });
    await openPage(activePage.id);
    onNotify('Urutan section diperbarui');
  };

  const handleDropSection = async (targetId: string) => {
    if (!dragSecId || dragSecId === targetId || !activePage?.sections) return;
    const ids = activePage.sections.map((s) => s.id);
    const from = ids.indexOf(dragSecId);
    const to = ids.indexOf(targetId);
    if (from === -1 || to === -1) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    setDragSecId(null);
    await handleReorderSections(ids);
  };

  const handleRestoreRevision = async (revId: string) => {
    if (!activePage) return;
    await apiFetch(`/api/v1/pages/${activePage.id}/revisions/${revId}/restore`, { method: 'POST' });
    await openPage(activePage.id);
    await loadList();
    onNotify('Versi halaman berhasil di-restore!');
  };

  const previewUrl = activePage
    ? `${activePage.isHomepage ? '/' : activePage.customPermalink || `/${activePage.slug}`}?preview=${activePage.previewToken || ''}`
    : '/';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dynamic Pages & Visual Page Builder</h1>
          <p className="text-sm text-slate-500">Kelola halaman dinamis, 27 komponen drag & drop, revisi, dan publikasi instan.</p>
        </div>
        <form onSubmit={handleCreatePage} className="flex gap-2">
          <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Judul halaman baru..." className="px-3 py-2 text-sm border rounded-lg bg-white" />
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg">+ Buat Halaman</button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 bg-white p-4 rounded-xl border border-slate-200 space-y-2 h-fit">
          <h2 className="font-bold text-xs uppercase text-slate-500 mb-2">Daftar Halaman ({pages.length})</h2>
          {pages.map((p) => (
            <div key={p.id} className={`p-3 rounded-lg border ${activePage?.id === p.id ? 'bg-blue-50 border-blue-500' : 'border-slate-200'}`}>
              <button onClick={() => openPage(p.id)} className="w-full text-left">
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  {p.title} {p.isHomepage && <span className="text-[10px] px-1.5 py-0.5 bg-blue-600 text-white rounded">HOME</span>}
                </div>
                <div className="text-xs text-slate-500">/{p.slug} • <span className="uppercase">{p.status}</span></div>
              </button>
              <div className="flex gap-2 mt-2">
                <button onClick={() => handleDuplicate(p.id)} className="text-xs text-blue-600 hover:underline">Duplikasi</button>
                {!p.isHomepage && <button onClick={() => handleDeletePage(p.id)} className="text-xs text-red-600 hover:underline">Hapus</button>}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-9">
          {!activePage ? (
            <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500">
              Pilih salah satu halaman di kiri atau buat halaman baru untuk membuka Visual Page Builder.
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                <div>
                  <span className="font-bold text-slate-900">{activePage.title}</span>
                  <span className="ml-2 text-xs text-slate-500">({activePage.isHomepage ? '/' : `/${activePage.slug}`})</span>
                </div>
                <div className="flex gap-1.5">
                  {(['builder', 'settings', 'revisions', 'preview'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setSubTab(t)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${subTab === t ? 'bg-blue-600 text-white' : 'bg-white border text-slate-700'}`}
                    >
                      {t === 'builder' ? 'Visual Builder' : t === 'settings' ? 'Pengaturan & SEO' : t === 'revisions' ? `Revisi (${revisions.length})` : 'Live Preview'}
                    </button>
                  ))}
                  <a href={previewUrl} target="_blank" rel="noreferrer" className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg">
                    Buka Tab ↗
                  </a>
                </div>
              </div>

              {subTab === 'builder' && (
                <div className="p-5 grid grid-cols-1 xl:grid-cols-12 gap-5">
                  <div className="xl:col-span-4 space-y-3">
                    <div className="text-xs font-bold uppercase text-slate-500">Component Registry ({components.length} Komponen)</div>
                    <div className="max-h-[480px] overflow-y-auto space-y-1.5 pr-1">
                      {components.map((c) => (
                        <button
                          key={c.type}
                          onClick={() => handleAddComponent(c)}
                          className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50 transition"
                        >
                          <div className="flex justify-between items-center">
                            <span className="font-semibold text-xs text-slate-800">{c.name}</span>
                            <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">{c.category}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{c.description}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="xl:col-span-8 space-y-4">
                    <div className="text-xs font-bold uppercase text-slate-500">Susunan Section (Drag & Drop untuk mengubah urutan)</div>
                    <div className="space-y-2">
                      {(activePage.sections || []).map((sec, idx) => (
                        <div
                          key={sec.id}
                          draggable
                          onDragStart={() => setDragSecId(sec.id)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleDropSection(sec.id)}
                          className={`p-3 rounded-lg border flex items-center justify-between gap-2 cursor-move ${editingSection?.id === sec.id ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white'} ${!sec.isActive ? 'opacity-50' : ''}`}
                        >
                          <div>
                            <div className="font-semibold text-sm flex items-center gap-2">
                              <span className="text-slate-400">⋮⋮</span>
                              <span>#{idx + 1} {sec.title}</span>
                              <span className="text-[11px] px-1.5 py-0.5 bg-slate-100 rounded font-mono">{sec.componentType}</span>
                              <span className="text-[11px] px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded">{sec.dataSource?.mode || 'static'}</span>
                            </div>
                          </div>
                          <div className="flex gap-1.5">
                            <button onClick={() => selectSection(sec)} className="px-2.5 py-1 text-xs bg-blue-600 text-white rounded">Konfigurasi</button>
                            <button onClick={() => handleDeleteSection(sec.id)} className="px-2.5 py-1 text-xs bg-red-50 text-red-700 rounded">Hapus</button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {editingSection && (
                      <form onSubmit={handleSaveSection} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                        <div className="flex justify-between items-center">
                          <h3 className="font-bold text-sm">Edit Section: {editingSection.componentType}</h3>
                          <label className="text-xs flex items-center gap-1.5">
                            <input type="checkbox" checked={editingSection.isActive} onChange={(e) => setEditingSection({ ...editingSection, isActive: e.target.checked })} /> Aktif
                          </label>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input value={editingSection.title} onChange={(e) => setEditingSection({ ...editingSection, title: e.target.value })} placeholder="Nama section" className="px-3 py-1.5 text-sm border rounded bg-white" />
                          <select
                            value={editingSection.dataSource?.mode || 'static'}
                            onChange={(e) => setEditingSection({ ...editingSection, dataSource: { ...editingSection.dataSource, mode: e.target.value as 'static' | 'dynamic' } })}
                            className="px-3 py-1.5 text-sm border rounded bg-white"
                          >
                            <option value="static">Sumber Data: Statis</option>
                            <option value="dynamic">Sumber Data: Dinamis (DB)</option>
                          </select>
                        </div>

                        {editingSection.componentType === 'contact_form' && (
                          <div className="text-xs">
                            <label className="block font-semibold mb-1">Pilih Formulir:</label>
                            <select
                              value={String((JSON.parse(sectionConfigText || '{}') as Record<string, string>).formSlug || '')}
                              onChange={(e) => {
                                const parsed = JSON.parse(sectionConfigText || '{}');
                                parsed.formSlug = e.target.value;
                                setSectionConfigText(JSON.stringify(parsed, null, 2));
                              }}
                              className="w-full px-3 py-1.5 border rounded bg-white"
                            >
                              {forms.map((f) => <option key={f.slug} value={f.slug}>{f.name} ({f.slug})</option>)}
                            </select>
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <input value={String(editingSection.style.backgroundColor || '')} onChange={(e) => setEditingSection({ ...editingSection, style: { ...editingSection.style, backgroundColor: e.target.value } })} placeholder="BG Color (#fff)" className="px-2.5 py-1.5 border rounded bg-white" />
                          <input value={String(editingSection.style.textColor || '')} onChange={(e) => setEditingSection({ ...editingSection, style: { ...editingSection.style, textColor: e.target.value } })} placeholder="Text Color (#111)" className="px-2.5 py-1.5 border rounded bg-white" />
                          <select value={String(editingSection.style.alignment || 'left')} onChange={(e) => setEditingSection({ ...editingSection, style: { ...editingSection.style, alignment: e.target.value } })} className="px-2.5 py-1.5 border rounded bg-white">
                            <option value="left">Align Left</option>
                            <option value="center">Align Center</option>
                            <option value="right">Align Right</option>
                          </select>
                          <input value={String(editingSection.style.paddingTop || '')} onChange={(e) => setEditingSection({ ...editingSection, style: { ...editingSection.style, paddingTop: e.target.value } })} placeholder="Padding Top (3rem)" className="px-2.5 py-1.5 border rounded bg-white" />
                          <input value={String(editingSection.style.borderRadius || '')} onChange={(e) => setEditingSection({ ...editingSection, style: { ...editingSection.style, borderRadius: e.target.value } })} placeholder="Radius (12px)" className="px-2.5 py-1.5 border rounded bg-white" />
                          <select value={String(editingSection.style.animation || 'none')} onChange={(e) => setEditingSection({ ...editingSection, style: { ...editingSection.style, animation: e.target.value } })} className="px-2.5 py-1.5 border rounded bg-white">
                            <option value="none">Tanpa Animasi</option>
                            <option value="fade-in">Fade In</option>
                            <option value="slide-up">Slide Up</option>
                            <option value="zoom-in">Zoom In</option>
                          </select>
                        </div>

                        <div className="flex gap-4 text-xs">
                          <label className="flex items-center gap-1"><input type="checkbox" checked={editingSection.visibility.desktop} onChange={(e) => setEditingSection({ ...editingSection, visibility: { ...editingSection.visibility, desktop: e.target.checked } })} /> Desktop</label>
                          <label className="flex items-center gap-1"><input type="checkbox" checked={editingSection.visibility.tablet} onChange={(e) => setEditingSection({ ...editingSection, visibility: { ...editingSection.visibility, tablet: e.target.checked } })} /> Tablet</label>
                          <label className="flex items-center gap-1"><input type="checkbox" checked={editingSection.visibility.mobile} onChange={(e) => setEditingSection({ ...editingSection, visibility: { ...editingSection.visibility, mobile: e.target.checked } })} /> Mobile</label>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold mb-1">Konfigurasi Konten Komponen (JSON Tervalidasi)</label>
                          <textarea rows={8} value={sectionConfigText} onChange={(e) => setSectionConfigText(e.target.value)} className="w-full font-mono text-xs p-2.5 border rounded bg-white" />
                        </div>
                        <div className="flex gap-2">
                          <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg">Simpan Section</button>
                          <button type="button" onClick={() => setEditingSection(null)} className="px-4 py-2 border text-xs rounded-lg bg-white">Tutup</button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {subTab === 'settings' && (
                <form onSubmit={handleUpdatePageMeta} className="p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Judul Halaman</label>
                      <input value={activePage.title} onChange={(e) => setActivePage({ ...activePage, title: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Slug URL</label>
                      <input value={activePage.slug} onChange={(e) => setActivePage({ ...activePage, slug: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Custom Permalink (opsional, mis. /profil/visi)</label>
                      <input value={activePage.customPermalink || ''} onChange={(e) => setActivePage({ ...activePage, customPermalink: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Template Halaman</label>
                      <select value={activePage.templateId || ''} onChange={(e) => setActivePage({ ...activePage, templateId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg">
                        {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Status Publikasi</label>
                      <select value={activePage.status} onChange={(e) => setActivePage({ ...activePage, status: e.target.value as PageRow['status'] })} className="w-full px-3 py-2 text-sm border rounded-lg">
                        <option value="draft">Draft</option>
                        <option value="review">Review</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Jadwal Publikasi (ISO / kosong = segera)</label>
                      <input type="datetime-local" value={activePage.scheduledAt ? activePage.scheduledAt.slice(0, 16) : ''} onChange={(e) => setActivePage({ ...activePage, scheduledAt: e.target.value ? new Date(e.target.value).toISOString() : null })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" checked={activePage.isHomepage} onChange={(e) => setActivePage({ ...activePage, isHomepage: e.target.checked })} />
                    Jadikan sebagai Halaman Utama (Homepage)
                  </label>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Ringkasan / Excerpt</label>
                    <textarea rows={2} value={activePage.excerpt} onChange={(e) => setActivePage({ ...activePage, excerpt: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Konten Rich Text / HTML</label>
                    <textarea rows={5} value={activePage.contentHtml} onChange={(e) => setActivePage({ ...activePage, contentHtml: e.target.value })} className="w-full px-3 py-2 text-sm font-mono border rounded-lg" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t">
                    <div>
                      <label className="block text-xs font-semibold mb-1">SEO Meta Title</label>
                      <input value={activePage.seo?.metaTitle || ''} onChange={(e) => setActivePage({ ...activePage, seo: { ...activePage.seo, metaTitle: e.target.value } })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">SEO Meta Description</label>
                      <input value={activePage.seo?.metaDescription || ''} onChange={(e) => setActivePage({ ...activePage, seo: { ...activePage.seo, metaDescription: e.target.value } })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                    </div>
                  </div>
                  <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg">Simpan Perubahan Halaman</button>
                </form>
              )}

              {subTab === 'revisions' && (
                <div className="p-5 space-y-3">
                  <h3 className="font-bold text-sm">Riwayat Revisi Halaman</h3>
                  {revisions.map((r) => (
                    <div key={r.id} className="p-3 border rounded-lg flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-sm">Versi v{r.version_number} — {r.change_note}</div>
                        <div className="text-xs text-slate-500">Oleh {r.author_name || 'Sistem'} • {new Date(r.created_at).toLocaleString('id-ID')}</div>
                      </div>
                      <button onClick={() => handleRestoreRevision(r.id)} className="px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-lg">
                        Restore Versi Ini
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {subTab === 'preview' && (
                <div className="p-2 bg-slate-100">
                  <iframe src={previewUrl} title="Live Preview" className="w-full h-[640px] bg-white rounded-lg border" />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
