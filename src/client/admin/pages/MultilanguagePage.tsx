import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

interface LangRow {
  id: string;
  code: string;
  name: string;
  native_name: string;
  is_default: boolean;
  is_active: boolean;
}

export function MultilanguagePage({ onNotify }: { onNotify: (msg: string) => void }) {
  const [languages, setLanguages] = useState<LangRow[]>([]);
  const [newLang, setNewLang] = useState({ code: '', name: '', nativeName: '' });
  const [targetLang, setTargetLang] = useState('en');
  const [entityType, setEntityType] = useState<'page' | 'menu_item' | 'post'>('page');
  const [entities, setEntities] = useState<{ id: string; label: string; slug?: string }[]>([]);
  const [selectedEntityId, setSelectedEntityId] = useState('');
  const [fields, setFields] = useState({ title: '', slug: '', excerpt: '' });

  const loadLangs = async () => {
    const res = await apiFetch<{ items: LangRow[] }>('/api/v1/i18n/languages');
    setLanguages(res.items);
  };

  useEffect(() => {
    loadLangs();
  }, []);

  useEffect(() => {
    (async () => {
      if (entityType === 'page') {
        const res = await apiFetch<{ items: { id: string; title: string; slug: string }[] }>('/api/v1/pages?limit=100');
        setEntities(res.items.map((p) => ({ id: p.id, label: p.title, slug: p.slug })));
      } else if (entityType === 'post') {
        const res = await apiFetch<{ items: { id: string; title: string; slug: string }[] }>('/api/v1/content?limit=100');
        setEntities(res.items.map((p) => ({ id: p.id, label: p.title, slug: p.slug })));
      } else {
        const menus = await apiFetch<{ items: { id: string }[] }>('/api/v1/menus');
        if (menus.items[0]) {
          const m = await apiFetch<{ flatItems: { id: string; title: string }[] }>(`/api/v1/menus/${menus.items[0].id}`);
          setEntities(m.flatItems.map((i) => ({ id: i.id, label: i.title })));
        }
      }
    })();
  }, [entityType]);

  useEffect(() => {
    if (!selectedEntityId) return;
    apiFetch<{ items: { field_name: string; translated_value: string }[] }>(
      `/api/v1/i18n/translations?languageCode=${targetLang}&entityType=${entityType}&entityId=${selectedEntityId}`
    ).then((res) => {
      const map = new Map(res.items.map((r) => [r.field_name, r.translated_value]));
      setFields({
        title: map.get('title') || '',
        slug: map.get('slug') || '',
        excerpt: map.get('excerpt') || '',
      });
    });
  }, [selectedEntityId, targetLang, entityType]);

  const handleAddLang = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/i18n/languages', { method: 'POST', body: JSON.stringify(newLang) });
    setNewLang({ code: '', name: '', nativeName: '' });
    await loadLangs();
    onNotify('Bahasa baru ditambahkan');
  };

  const handleSaveTranslation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntityId) return;
    const entries = Object.entries(fields)
      .filter(([, val]) => val.trim() !== '')
      .map(([fieldName, translatedValue]) => ({
        languageCode: targetLang,
        entityType,
        entityId: selectedEntityId,
        fieldName,
        translatedValue,
      }));
    await apiFetch('/api/v1/i18n/translations', { method: 'PUT', body: JSON.stringify({ entries }) });
    onNotify('Terjemahan tersimpan & cache diperbarui');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Multilanguage Management</h1>
        <p className="text-sm text-slate-500">Kelola bahasa aktif (default Indonesia & Inggris), tambah bahasa baru, serta terjemahan menu, halaman, konten, dan slug.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white p-5 rounded-xl border space-y-4">
          <h2 className="font-bold">Daftar Bahasa</h2>
          <div className="space-y-2">
            {languages.map((l) => (
              <div key={l.id} className="p-3 border rounded-lg flex justify-between items-center text-sm">
                <div>
                  <strong>{l.native_name}</strong> ({l.code.toUpperCase()})
                  {l.is_default && <span className="ml-2 text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">Default / Fallback</span>}
                </div>
                {!l.is_default && (
                  <button
                    onClick={async () => {
                      await apiFetch(`/api/v1/i18n/languages/${l.id}`, { method: 'DELETE' });
                      await loadLangs();
                      onNotify('Bahasa dihapus');
                    }}
                    className="text-xs text-red-600"
                  >Hapus</button>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={handleAddLang} className="pt-3 border-t space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500">Tambah Bahasa Baru</div>
            <div className="grid grid-cols-3 gap-2">
              <input required value={newLang.code} onChange={(e) => setNewLang({ ...newLang, code: e.target.value })} placeholder="Kode (ms/ja)" className="px-2.5 py-1.5 text-sm border rounded" />
              <input required value={newLang.name} onChange={(e) => setNewLang({ ...newLang, name: e.target.value })} placeholder="Nama (Malay)" className="px-2.5 py-1.5 text-sm border rounded" />
              <input required value={newLang.nativeName} onChange={(e) => setNewLang({ ...newLang, nativeName: e.target.value })} placeholder="Native" className="px-2.5 py-1.5 text-sm border rounded" />
            </div>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg">+ Tambah Bahasa</button>
          </form>
        </div>

        <form onSubmit={handleSaveTranslation} className="lg:col-span-7 bg-white p-5 rounded-xl border space-y-4">
          <h2 className="font-bold">Editor Terjemahan Konten, Menu & Slug</h2>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="px-3 py-2 border rounded-lg">
              {languages.map((l) => <option key={l.code} value={l.code}>{l.native_name} ({l.code})</option>)}
            </select>
            <select value={entityType} onChange={(e) => { setEntityType(e.target.value as 'page' | 'menu_item' | 'post'); setSelectedEntityId(''); }} className="px-3 py-2 border rounded-lg">
              <option value="page">Halaman CMS</option>
              <option value="menu_item">Item Menu</option>
              <option value="post">Konten / Artikel</option>
            </select>
            <select value={selectedEntityId} onChange={(e) => setSelectedEntityId(e.target.value)} className="px-3 py-2 border rounded-lg">
              <option value="">-- Pilih Item --</option>
              {entities.map((en) => <option key={en.id} value={en.id}>{en.label}</option>)}
            </select>
          </div>
          {selectedEntityId && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Terjemahan Judul / Label</label>
                <input value={fields.title} onChange={(e) => setFields({ ...fields, title: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
              </div>
              {entityType !== 'menu_item' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Terjemahan Slug URL (opsional)</label>
                    <input value={fields.slug} onChange={(e) => setFields({ ...fields, slug: e.target.value })} placeholder="about-us" className="w-full px-3 py-2 text-sm border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Terjemahan Ringkasan</label>
                    <textarea rows={3} value={fields.excerpt} onChange={(e) => setFields({ ...fields, excerpt: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                  </div>
                </>
              )}
              <button type="submit" className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg">Simpan Terjemahan</button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
