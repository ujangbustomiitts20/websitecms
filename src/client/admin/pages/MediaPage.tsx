import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

interface MediaItem {
  id: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  url: string;
  webp_url: string | null;
  alt_text: string;
  caption: string;
  usages: { entity_type: string; entity_id: string; field_name: string }[];
}

export function MediaPage({ onNotify }: { onNotify: (msg: string) => void }) {
  const [folders, setFolders] = useState<{ id: string; name: string; fileCount: number }[]>([]);
  const [activeFolder, setActiveFolder] = useState<string>('');
  const [items, setItems] = useState<MediaItem[]>([]);
  const [search, setSearch] = useState('');
  const [folderName, setFolderName] = useState('');
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [uploading, setUploading] = useState(false);

  const loadAll = async () => {
    const qs = new URLSearchParams({ limit: '60' });
    if (activeFolder) qs.set('folderId', activeFolder);
    if (search) qs.set('search', search);
    const [f, m] = await Promise.all([
      apiFetch<{ items: typeof folders }>('/api/v1/media/folders'),
      apiFetch<{ items: MediaItem[] }>(`/api/v1/media?${qs}`),
    ]);
    setFolders(f.items);
    setItems(m.items);
  };

  useEffect(() => {
    loadAll();
  }, [activeFolder, search]);

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(fileList).forEach((f) => fd.append('files', f));
      if (activeFolder && activeFolder !== 'root') fd.append('folderId', activeFolder);
      await apiFetch('/api/v1/media/upload', { method: 'POST', body: fd });
      onNotify(`${fileList.length} file berhasil diunggah & dioptimasi`);
      await loadAll();
    } catch (e: unknown) {
      onNotify(e instanceof Error ? e.message : 'Upload gagal');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    await apiFetch('/api/v1/media/folders', { method: 'POST', body: JSON.stringify({ name: folderName }) });
    setFolderName('');
    await loadAll();
    onNotify('Folder media dibuat');
  };

  const handleUpdateMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    await apiFetch(`/api/v1/media/${selected.id}`, {
      method: 'PUT',
      body: JSON.stringify({ altText: selected.alt_text, caption: selected.caption }),
    });
    await loadAll();
    onNotify('Metadata media diperbarui');
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/v1/media/${id}`, { method: 'DELETE' });
    if (selected?.id === id) setSelected(null);
    await loadAll();
    onNotify('File media dihapus');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Media Library</h1>
          <p className="text-sm text-slate-500">Upload multi-file drag & drop, folder management, kompresi gambar & konversi WebP otomatis.</p>
        </div>
        <label className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg cursor-pointer hover:bg-blue-700">
          {uploading ? 'Mengunggah...' : '+ Unggah File'}
          <input type="file" multiple className="hidden" onChange={(e) => handleUploadFiles(e.target.files)} />
        </label>
      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); handleUploadFiles(e.dataTransfer.files); }}
        className="border-2 border-dashed border-slate-300 bg-white rounded-xl p-6 text-center text-sm text-slate-500 hover:border-blue-500"
      >
        Seret & lepas file gambar/dokumen di sini untuk upload langsung (maks 10MB/file, otomatis kompresi & konversi WebP)
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 bg-white p-4 rounded-xl border space-y-3 h-fit">
          <div className="font-bold text-xs uppercase text-slate-500">Folder</div>
          <button onClick={() => setActiveFolder('')} className={`w-full text-left px-3 py-2 text-sm rounded-lg ${!activeFolder ? 'bg-blue-50 text-blue-800 font-semibold' : 'hover:bg-slate-50'}`}>Semua File</button>
          {folders.map((f) => (
            <button key={f.id} onClick={() => setActiveFolder(f.id)} className={`w-full text-left px-3 py-2 text-sm rounded-lg flex justify-between ${activeFolder === f.id ? 'bg-blue-50 text-blue-800 font-semibold' : 'hover:bg-slate-50'}`}>
              <span>📁 {f.name}</span>
              <span className="text-xs text-slate-400">{f.fileCount}</span>
            </button>
          ))}
          <form onSubmit={handleCreateFolder} className="pt-2 border-t flex gap-1.5">
            <input value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder="Folder baru..." className="flex-1 px-2.5 py-1.5 text-xs border rounded-lg" />
            <button type="submit" className="px-2.5 py-1.5 bg-slate-900 text-white text-xs rounded-lg">+</button>
          </form>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama file, alt text, caption..." className="w-full px-3 py-2 text-sm border rounded-lg bg-white" />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {items.map((m) => (
              <button key={m.id} onClick={() => setSelected(m)} className={`text-left bg-white rounded-xl border overflow-hidden ${selected?.id === m.id ? 'ring-2 ring-blue-500' : 'border-slate-200'}`}>
                {m.mime_type.startsWith('image/') ? (
                  <img src={m.webp_url || m.url} alt={m.alt_text} className="w-full h-28 object-cover bg-slate-100" />
                ) : (
                  <div className="h-28 flex items-center justify-center bg-slate-100 text-xs font-mono text-slate-600">{m.mime_type}</div>
                )}
                <div className="p-2">
                  <div className="text-xs font-semibold truncate">{m.original_name}</div>
                  <div className="text-[11px] text-slate-500 flex justify-between mt-0.5">
                    <span>{(m.size_bytes / 1024).toFixed(1)} KB</span>
                    {m.webp_url && <span className="text-emerald-600 font-bold">WebP</span>}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 bg-white p-4 rounded-xl border h-fit">
          {!selected ? (
            <p className="text-sm text-slate-400">Pilih file untuk melihat metadata, URL, dan informasi penggunaannya.</p>
          ) : (
            <form onSubmit={handleUpdateMeta} className="space-y-3 text-sm">
              <div className="font-bold truncate">{selected.original_name}</div>
              <div className="text-xs text-slate-500 space-y-1">
                <div>MIME: {selected.mime_type}</div>
                {selected.width && <div>Dimensi: {selected.width} × {selected.height}px</div>}
                <div>URL: <code className="break-all bg-slate-100 px-1">{selected.url}</code></div>
                {selected.webp_url && <div>WebP: <code className="break-all bg-emerald-50 px-1">{selected.webp_url}</code></div>}
                <div>Digunakan di: {selected.usages.length} tempat</div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Alt Text</label>
                <input value={selected.alt_text} onChange={(e) => setSelected({ ...selected, alt_text: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Caption</label>
                <textarea rows={2} value={selected.caption} onChange={(e) => setSelected({ ...selected, caption: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border rounded" />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded">Simpan</button>
                <button type="button" onClick={() => handleDelete(selected.id)} className="px-3 py-1.5 bg-red-50 text-red-700 text-xs font-semibold rounded">Hapus</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
