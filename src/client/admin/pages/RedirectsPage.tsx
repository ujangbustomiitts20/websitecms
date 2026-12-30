import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

interface RedirectRow {
  id: string;
  source_path: string;
  target_path: string;
  status_code: number;
  is_active: number;
  hit_count: number;
}

export function RedirectsPage({ onNotify }: { onNotify: (msg: string) => void }) {
  const [items, setItems] = useState<RedirectRow[]>([]);
  const [form, setForm] = useState({ sourcePath: '', targetPath: '', statusCode: 301 });

  const load = async () => {
    const res = await apiFetch<{ items: RedirectRow[] }>('/api/v1/redirects');
    setItems(res.items);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/redirects', { method: 'POST', body: JSON.stringify(form) });
    setForm({ sourcePath: '', targetPath: '', statusCode: 301 });
    await load();
    onNotify('Aturan redirect ditambahkan');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">SEO & Redirect Management</h1>
          <p className="text-sm text-slate-500">Kelola pengalihan URL 301/302 serta verifikasi XML Sitemap dan Robots.txt dinamis.</p>
        </div>
        <div className="flex gap-2">
          <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="px-3.5 py-2 bg-white border rounded-lg text-sm font-semibold">Buka /sitemap.xml ↗</a>
          <a href="/robots.txt" target="_blank" rel="noreferrer" className="px-3.5 py-2 bg-white border rounded-lg text-sm font-semibold">Buka /robots.txt ↗</a>
        </div>
      </div>

      <form onSubmit={handleCreate} className="bg-white p-4 rounded-xl border grid grid-cols-1 md:grid-cols-4 gap-2">
        <input required value={form.sourcePath} onChange={(e) => setForm({ ...form, sourcePath: e.target.value })} placeholder="Path lama (mis. /lama)" className="px-3 py-2 text-sm border rounded-lg" />
        <input required value={form.targetPath} onChange={(e) => setForm({ ...form, targetPath: e.target.value })} placeholder="Target baru (mis. /baru)" className="px-3 py-2 text-sm border rounded-lg" />
        <select value={form.statusCode} onChange={(e) => setForm({ ...form, statusCode: Number(e.target.value) })} className="px-3 py-2 text-sm border rounded-lg">
          <option value={301}>301 Permanent</option>
          <option value={302}>302 Temporary</option>
        </select>
        <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg">+ Tambah Redirect</button>
      </form>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr><th className="p-3">Source Path</th><th className="p-3">Target</th><th className="p-3">Kode</th><th className="p-3">Hits</th><th className="p-3 text-right">Aksi</th></tr>
          </thead>
          <tbody className="divide-y">
            {items.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-mono">{r.source_path}</td>
                <td className="p-3 font-mono text-blue-700">{r.target_path}</td>
                <td className="p-3">{r.status_code}</td>
                <td className="p-3">{r.hit_count}</td>
                <td className="p-3 text-right">
                  <button
                    onClick={async () => {
                      await apiFetch(`/api/v1/redirects/${r.id}`, { method: 'DELETE' });
                      await load();
                      onNotify('Redirect dihapus');
                    }}
                    className="text-xs text-red-600 font-semibold"
                  >Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
