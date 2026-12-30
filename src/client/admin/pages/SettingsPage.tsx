import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

export function SettingsPage({ onNotify }: { onNotify: (msg: string) => void }) {
  const [flat, setFlat] = useState<Record<string, unknown>>({});
  const [backups, setBackups] = useState<{ filename: string; sizeBytes: number; createdAt: string }[]>([]);
  const [footerColsJson, setFooterColsJson] = useState('[]');
  const [socialJson, setSocialJson] = useState('{}');
  const [testEmail, setTestEmail] = useState('');

  const load = async () => {
    const [s, b] = await Promise.all([
      apiFetch<{ flat: Record<string, unknown> }>('/api/v1/settings'),
      apiFetch<{ items: typeof backups }>('/api/v1/settings/backups'),
    ]);
    setFlat(s.flat);
    setFooterColsJson(JSON.stringify(s.flat['footer.columns'] || [], null, 2));
    setSocialJson(JSON.stringify(s.flat['social.links'] || {}, null, 2));
    setBackups(b.items);
  };

  useEffect(() => {
    load();
  }, []);

  const setVal = (key: string, val: unknown) => setFlat((prev) => ({ ...prev, [key]: val }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...flat,
        'footer.columns': JSON.parse(footerColsJson),
        'social.links': JSON.parse(socialJson),
      };
      await apiFetch('/api/v1/settings', { method: 'PUT', body: JSON.stringify(payload) });
      onNotify('Seluruh pengaturan website, header, footer, SEO, dan SMTP berhasil disimpan!');
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">General Settings, Header & Footer</h1>
          <p className="text-sm text-slate-500">Konfigurasi identitas website, logo, header, footer, perusahaan, SMTP, SEO, maintenance, cache, dan backup.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={async () => {
              await apiFetch('/api/v1/settings/cache/clear', { method: 'POST' });
              onNotify('Seluruh cache aplikasi berhasil dibersihkan');
            }}
            className="px-3.5 py-2 bg-amber-600 text-white text-sm font-semibold rounded-lg"
          >
            Bersihkan Cache
          </button>
          <button
            onClick={async () => {
              await apiFetch('/api/v1/settings/backups', { method: 'POST' });
              await load();
              onNotify('Backup database berhasil dibuat');
            }}
            className="px-3.5 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg"
          >
            + Buat Backup DB
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-xl border space-y-3">
            <h2 className="font-bold text-slate-900">Identitas Website & Perusahaan</h2>
            {(
              [
                ['site.name', 'Nama Website'],
                ['site.tagline', 'Tagline'],
                ['site.logo_url', 'URL Logo (dari Media Library)'],
                ['site.favicon_url', 'URL Favicon'],
                ['site.timezone', 'Timezone (Asia/Jakarta)'],
                ['site.date_format', 'Format Tanggal'],
                ['company.name', 'Nama Perusahaan / Institusi'],
                ['company.address', 'Alamat'],
                ['company.phone', 'Nomor Telepon'],
                ['company.email', 'Email Resmi'],
                ['company.whatsapp', 'Nomor WhatsApp (628...)'],
                ['company.maps_embed_url', 'Google Maps / OSM Embed URL'],
              ] as const
            ).map(([k, label]) => (
              <div key={k}>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
                <input value={String(flat[k] ?? '')} onChange={(e) => setVal(k, e.target.value)} className="w-full px-3 py-1.5 text-sm border rounded-lg" />
              </div>
            ))}
          </div>

          <div className="bg-white p-5 rounded-xl border space-y-3">
            <h2 className="font-bold text-slate-900">Konfigurasi Header & Footer Dinamis</h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(flat['header.topbar_enabled'])} onChange={(e) => setVal('header.topbar_enabled', e.target.checked)} /> Top Bar Aktif</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(flat['header.sticky'])} onChange={(e) => setVal('header.sticky', e.target.checked)} /> Sticky Header</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(flat['header.cta_enabled'])} onChange={(e) => setVal('header.cta_enabled', e.target.checked)} /> Tombol CTA Header</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(flat['footer.newsletter_enabled'])} onChange={(e) => setVal('footer.newsletter_enabled', e.target.checked)} /> Newsletter Footer</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(flat['footer.maps_enabled'])} onChange={(e) => setVal('footer.maps_enabled', e.target.checked)} /> Peta di Footer</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(flat['footer.whatsapp_enabled'])} onChange={(e) => setVal('footer.whatsapp_enabled', e.target.checked)} /> Tombol WhatsApp Mengambang</label>
            </div>
            <input value={String(flat['header.topbar_text'] ?? '')} onChange={(e) => setVal('header.topbar_text', e.target.value)} placeholder="Teks Top Bar" className="w-full px-3 py-1.5 text-sm border rounded-lg" />
            <div className="grid grid-cols-2 gap-2">
              <input value={String(flat['header.cta_label'] ?? '')} onChange={(e) => setVal('header.cta_label', e.target.value)} placeholder="Label Tombol CTA" className="px-3 py-1.5 text-sm border rounded-lg" />
              <input value={String(flat['header.cta_url'] ?? '')} onChange={(e) => setVal('header.cta_url', e.target.value)} placeholder="URL CTA (/kontak)" className="px-3 py-1.5 text-sm border rounded-lg" />
            </div>
            <input value={String(flat['footer.copyright'] ?? '')} onChange={(e) => setVal('footer.copyright', e.target.value)} placeholder="Teks Copyright Footer" className="w-full px-3 py-1.5 text-sm border rounded-lg" />
            <textarea rows={2} value={String(flat['footer.about_text'] ?? '')} onChange={(e) => setVal('footer.about_text', e.target.value)} placeholder="Deskripsi singkat di footer" className="w-full px-3 py-1.5 text-sm border rounded-lg" />
            <div>
              <label className="block text-xs font-semibold mb-1">Footer Columns & Quick Links (JSON)</label>
              <textarea rows={4} value={footerColsJson} onChange={(e) => setFooterColsJson(e.target.value)} className="w-full p-2 text-xs font-mono border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Social Media Links (JSON)</label>
              <textarea rows={3} value={socialJson} onChange={(e) => setSocialJson(e.target.value)} className="w-full p-2 text-xs font-mono border rounded-lg" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border space-y-3">
            <h2 className="font-bold text-slate-900">SEO, Analytics, Maintenance & Cookie Consent</h2>
            <input value={String(flat['seo.default_title_suffix'] ?? '')} onChange={(e) => setVal('seo.default_title_suffix', e.target.value)} placeholder="Title Suffix SEO" className="w-full px-3 py-1.5 text-sm border rounded-lg" />
            <input value={String(flat['seo.default_description'] ?? '')} onChange={(e) => setVal('seo.default_description', e.target.value)} placeholder="Default Meta Description" className="w-full px-3 py-1.5 text-sm border rounded-lg" />
            <input value={String(flat['analytics.ga_measurement_id'] ?? '')} onChange={(e) => setVal('analytics.ga_measurement_id', e.target.value)} placeholder="Google Analytics Measurement ID (G-XXXX)" className="w-full px-3 py-1.5 text-sm border rounded-lg" />
            <div>
              <label className="block text-xs font-semibold mb-1">Robots.txt</label>
              <textarea rows={4} value={String(flat['seo.robots_txt'] ?? '')} onChange={(e) => setVal('seo.robots_txt', e.target.value)} className="w-full p-2 text-xs font-mono border rounded-lg" />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-red-700">
              <input type="checkbox" checked={Boolean(flat['system.maintenance_mode'])} onChange={(e) => setVal('system.maintenance_mode', e.target.checked)} /> Aktifkan Mode Maintenance
            </label>
            <input value={String(flat['system.maintenance_message'] ?? '')} onChange={(e) => setVal('system.maintenance_message', e.target.value)} placeholder="Pesan Maintenance" className="w-full px-3 py-1.5 text-sm border rounded-lg" />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={Boolean(flat['cookie.consent_enabled'])} onChange={(e) => setVal('cookie.consent_enabled', e.target.checked)} /> Tampilkan Banner Cookie Consent
            </label>
          </div>

          <div className="bg-white p-5 rounded-xl border space-y-3">
            <h2 className="font-bold text-slate-900">Konfigurasi SMTP & Backup Database</h2>
            <div className="grid grid-cols-2 gap-2">
              <input value={String(flat['smtp.host'] ?? '')} onChange={(e) => setVal('smtp.host', e.target.value)} placeholder="SMTP Host" className="px-3 py-1.5 text-sm border rounded-lg" />
              <input type="number" value={Number(flat['smtp.port'] ?? 587)} onChange={(e) => setVal('smtp.port', Number(e.target.value))} placeholder="Port" className="px-3 py-1.5 text-sm border rounded-lg" />
              <input value={String(flat['smtp.user'] ?? '')} onChange={(e) => setVal('smtp.user', e.target.value)} placeholder="SMTP User" className="px-3 py-1.5 text-sm border rounded-lg" />
              <input type="password" value={String(flat['smtp.pass'] ?? '')} onChange={(e) => setVal('smtp.pass', e.target.value)} placeholder="SMTP Password" className="px-3 py-1.5 text-sm border rounded-lg" />
              <input value={String(flat['smtp.from_email'] ?? '')} onChange={(e) => setVal('smtp.from_email', e.target.value)} placeholder="From Email" className="px-3 py-1.5 text-sm border rounded-lg" />
              <input value={String(flat['smtp.from_name'] ?? '')} onChange={(e) => setVal('smtp.from_name', e.target.value)} placeholder="From Name" className="px-3 py-1.5 text-sm border rounded-lg" />
            </div>
            <div className="flex gap-2">
              <input value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="Email tujuan uji SMTP..." className="flex-1 px-3 py-1.5 text-sm border rounded-lg" />
              <button
                type="button"
                onClick={async () => {
                  try {
                    const r = await apiFetch<{ sent: boolean; reason?: string }>('/api/v1/settings/smtp/test', {
                      method: 'POST',
                      body: JSON.stringify({ to: testEmail }),
                    });
                    onNotify(r.sent ? 'Email uji terkirim!' : r.reason || 'SMTP belum aktif');
                  } catch (err: unknown) {
                    onNotify(err instanceof Error ? err.message : 'Gagal mengirim email uji');
                  }
                }}
                className="px-3 py-1.5 border rounded-lg text-xs font-semibold"
              >Uji SMTP</button>
            </div>
            <div className="pt-3 border-t">
              <div className="text-xs font-bold uppercase text-slate-500 mb-2">Riwayat Backup ({backups.length})</div>
              <div className="space-y-1 max-h-32 overflow-y-auto text-xs">
                {backups.map((b) => (
                  <div key={b.filename} className="flex justify-between bg-slate-50 px-2.5 py-1.5 rounded">
                    <span className="font-mono">{b.filename}</span>
                    <span>{(b.sizeBytes / 1024).toFixed(1)} KB</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <button type="submit" className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700">
          Simpan Seluruh Pengaturan
        </button>
      </form>
    </div>
  );
}
