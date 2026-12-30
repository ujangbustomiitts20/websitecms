import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

interface DashboardData {
  stats: Record<string, number>;
  analytics: { totalViews: number; viewsLast7Days: { day: string; count: number }[] };
  latestContent: { id: string; content_type: string; title: string; slug: string; status: string; updated_at: string }[];
  pendingApprovals: { id: string; entity_type: string; title: string; status: string; updated_at: string }[];
  recentSubmissions: { id: string; form_name: string; status: string; created_at: string; data_json: string }[];
  recentActivity: { id: string; action: string; module: string; summary: string; user_name: string; created_at: string }[];
  storage: { mediaBytes: number; dbSizeBytes: number; totalStorageBytes: number };
  systemHealth: { status: string; uptimeSeconds: number; nodeVersion: string; memoryUsageMb: number; cache: { activeKeys: number; hitRate: number } };
}

function fmtBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DashboardPage({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<DashboardData>('/api/v1/dashboard')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>;
  if (!data) return <div className="p-8 text-slate-500">Memuat dashboard...</div>;

  const cards = [
    { label: 'Total Halaman', value: data.stats.pagesCount, sub: `${data.stats.publishedPagesCount} dipublikasi`, tab: 'pages' },
    { label: 'Berita & Artikel', value: data.stats.articlesCount, sub: `${data.stats.postsCount} total konten`, tab: 'content' },
    { label: 'Kunjungan Halaman', value: data.stats.totalViews, sub: 'Analytics internal aktif', tab: 'dashboard' },
    { label: 'Pengguna Aktif', value: data.stats.usersCount, sub: 'RBAC terkelola', tab: 'rbac' },
    { label: 'Pesan Masuk Baru', value: data.stats.newSubmissionsCount, sub: 'Formulir dinamis', tab: 'forms' },
    { label: 'Menunggu Persetujuan', value: data.stats.pendingApprovalsCount, sub: 'Status review', tab: 'pages' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard CMS</h1>
          <p className="text-sm text-slate-500">Ringkasan operasional, statistik konten, pesan masuk, dan kesehatan sistem.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => onNavigate('pages')} className="px-3.5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700">
            + Halaman Baru
          </button>
          <button onClick={() => onNavigate('content')} className="px-3.5 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800">
            + Konten Baru
          </button>
          <button onClick={() => onNavigate('media')} className="px-3.5 py-2 bg-white border border-slate-300 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-50">
            Unggah Media
          </button>
          <a href="/" target="_blank" rel="noreferrer" className="px-3.5 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700">
            Lihat Website Publik ↗
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {cards.map((c) => (
          <button
            key={c.label}
            onClick={() => onNavigate(c.tab)}
            className="text-left bg-white p-4 rounded-xl border border-slate-200 hover:border-blue-400 transition shadow-xs"
          >
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">{c.label}</div>
            <div className="text-3xl font-extrabold text-slate-900 mt-1">{c.value}</div>
            <div className="text-xs text-slate-500 mt-1">{c.sub}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-bold text-slate-900 mb-3">Konten Terbaru</h2>
          <div className="divide-y divide-slate-100">
            {data.latestContent.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium text-sm text-slate-900 truncate">{c.title}</div>
                  <div className="text-xs text-slate-500">{c.content_type} • {new Date(c.updated_at).toLocaleDateString('id-ID')}</div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${c.status === 'published' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-bold text-slate-900 mb-3">Pesan Masuk & Antrian Review</h2>
          {data.pendingApprovals.length > 0 && (
            <div className="mb-4">
              <div className="text-xs font-semibold text-amber-700 uppercase mb-1">Menunggu Persetujuan</div>
              {data.pendingApprovals.map((p) => (
                <div key={p.id} className="text-sm py-1 flex justify-between">
                  <span className="truncate">{p.title}</span>
                  <span className="text-xs text-slate-500">{p.entity_type}</span>
                </div>
              ))}
            </div>
          )}
          <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Kiriman Formulir Terbaru</div>
          {data.recentSubmissions.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada kiriman formulir.</p>
          ) : (
            <div className="space-y-2">
              {data.recentSubmissions.map((s) => (
                <div key={s.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{s.form_name}</span>
                    <span className="text-blue-600">{s.status}</span>
                  </div>
                  <div className="text-xs text-slate-500 truncate mt-0.5">{s.data_json}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-bold text-slate-900">Kesehatan Sistem & Storage</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 bg-emerald-50 rounded-lg">
              <div className="text-xs text-emerald-700">Status Server</div>
              <div className="font-bold text-emerald-900 uppercase">{data.systemHealth.status}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <div className="text-xs text-slate-500">Memori RSS</div>
              <div className="font-bold text-slate-900">{data.systemHealth.memoryUsageMb} MB</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <div className="text-xs text-slate-500">Total Storage</div>
              <div className="font-bold text-slate-900">{fmtBytes(data.storage.totalStorageBytes)}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg">
              <div className="text-xs text-slate-500">Cache Hit Rate</div>
              <div className="font-bold text-slate-900">{data.systemHealth.cache.hitRate}% ({data.systemHealth.cache.activeKeys} keys)</div>
            </div>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Aktivitas Pengguna Terakhir</h3>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {data.recentActivity.map((a) => (
                <div key={a.id} className="text-xs border-l-2 border-blue-500 pl-2 py-0.5">
                  <span className="font-semibold text-slate-800">{a.user_name || 'Sistem'}:</span> {a.summary}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
