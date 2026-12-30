import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import type { ThemeTokens } from '@shared/types/cms';

interface ThemeRow {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  tokens: ThemeTokens;
  customCss: string;
}

export function ThemePage({ isSuperAdmin, onNotify }: { isSuperAdmin: boolean; onNotify: (msg: string) => void }) {
  const [theme, setTheme] = useState<ThemeRow | null>(null);
  const [previewKey, setPreviewKey] = useState(0);

  const loadTheme = async () => {
    const res = await apiFetch<{ active: ThemeRow }>('/api/v1/themes');
    setTheme(res.active);
  };

  useEffect(() => {
    loadTheme();
  }, []);

  if (!theme) return <div className="p-6 text-slate-500">Memuat tema...</div>;

  const setToken = <K extends keyof ThemeTokens>(key: K, value: ThemeTokens[K]) => {
    setTheme({ ...theme, tokens: { ...theme.tokens, [key]: value } });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, unknown> = { name: theme.name, tokens: theme.tokens, isActive: true };
    if (isSuperAdmin) payload.customCss = theme.customCss;
    await apiFetch(`/api/v1/themes/${theme.id}`, { method: 'PUT', body: JSON.stringify(payload) });
    setPreviewKey((k) => k + 1);
    onNotify('Tema global berhasil disimpan & diterapkan ke website publik');
  };

  const handleReset = async () => {
    const reset = await apiFetch<ThemeRow>(`/api/v1/themes/${theme.id}/reset`, { method: 'POST' });
    setTheme(reset);
    setPreviewKey((k) => k + 1);
    onNotify('Tema dikembalikan ke pengaturan default');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Theme Customization & Design Tokens</h1>
          <p className="text-sm text-slate-500">Atur palet warna CSS Variables, tipografi, gaya tombol, layout header/footer, light/dark mode, dan live preview.</p>
        </div>
        <button onClick={handleReset} className="px-3.5 py-2 bg-amber-600 text-white text-sm font-semibold rounded-lg">Reset Default Theme</button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form onSubmit={handleSave} className="xl:col-span-5 bg-white p-5 rounded-xl border space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ['primaryColor', 'Primary Color'],
                ['secondaryColor', 'Secondary Color'],
                ['accentColor', 'Accent Color'],
                ['backgroundColor', 'Background Color'],
                ['surfaceColor', 'Surface Color'],
                ['textColor', 'Text Color'],
                ['darkBackgroundColor', 'Dark BG'],
                ['darkTextColor', 'Dark Text'],
              ] as const
            ).map(([k, label]) => (
              <div key={k}>
                <label className="block text-xs font-semibold mb-1">{label}</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={theme.tokens[k]} onChange={(e) => setToken(k, e.target.value)} className="w-9 h-9 rounded cursor-pointer border" />
                  <input value={theme.tokens[k]} onChange={(e) => setToken(k, e.target.value)} className="flex-1 px-2 py-1.5 text-xs border rounded font-mono" />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">Font Family</label>
              <input value={theme.tokens.fontFamily} onChange={(e) => setToken('fontFamily', e.target.value)} className="w-full px-2.5 py-1.5 text-xs border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Base Font Size</label>
              <input value={theme.tokens.baseFontSize} onChange={(e) => setToken('baseFontSize', e.target.value)} className="w-full px-2.5 py-1.5 text-xs border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Container Width</label>
              <input value={theme.tokens.containerWidth} onChange={(e) => setToken('containerWidth', e.target.value)} className="w-full px-2.5 py-1.5 text-xs border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Border Radius</label>
              <input value={theme.tokens.borderRadius} onChange={(e) => setToken('borderRadius', e.target.value)} className="w-full px-2.5 py-1.5 text-xs border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Heading Style</label>
              <select value={theme.tokens.headingStyle} onChange={(e) => setToken('headingStyle', e.target.value as ThemeTokens['headingStyle'])} className="w-full px-2.5 py-1.5 text-xs border rounded">
                <option value="bold">Bold</option>
                <option value="editorial">Editorial</option>
                <option value="minimal">Minimal</option>
                <option value="uppercase">Uppercase</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Button Style</label>
              <select value={theme.tokens.buttonStyle} onChange={(e) => setToken('buttonStyle', e.target.value as ThemeTokens['buttonStyle'])} className="w-full px-2.5 py-1.5 text-xs border rounded">
                <option value="solid">Solid</option>
                <option value="pill">Pill</option>
                <option value="outline">Outline</option>
                <option value="soft">Soft</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Header Layout</label>
              <select value={theme.tokens.headerLayout} onChange={(e) => setToken('headerLayout', e.target.value as ThemeTokens['headerLayout'])} className="w-full px-2.5 py-1.5 text-xs border rounded">
                <option value="classic">Classic</option>
                <option value="centered">Centered</option>
                <option value="split">Split</option>
                <option value="minimal">Minimal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mode Default</label>
              <select value={theme.tokens.defaultMode} onChange={(e) => setToken('defaultMode', e.target.value as ThemeTokens['defaultMode'])} className="w-full px-2.5 py-1.5 text-xs border rounded">
                <option value="light">Light Mode</option>
                <option value="dark">Dark Mode</option>
              </select>
            </div>
          </div>

          {isSuperAdmin && (
            <div>
              <label className="block text-xs font-semibold mb-1">Custom CSS Terbatas (Super Admin, tersanitasi)</label>
              <textarea rows={4} value={theme.customCss} onChange={(e) => setTheme({ ...theme, customCss: e.target.value })} placeholder=".cms-hero-title { letter-spacing: -0.03em; }" className="w-full p-2.5 text-xs font-mono border rounded" />
            </div>
          )}

          <button type="submit" className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700">
            Simpan & Terapkan Tema
          </button>
        </form>

        <div className="xl:col-span-7 bg-white rounded-xl border overflow-hidden">
          <div className="px-4 py-2.5 border-b bg-slate-50 text-xs font-semibold text-slate-600 flex justify-between">
            <span>Live Preview Website Publik</span>
            <button onClick={() => setPreviewKey((k) => k + 1)} className="text-blue-600">Muat Ulang Preview</button>
          </div>
          <iframe key={previewKey} src="/" title="Theme Live Preview" className="w-full h-[640px]" />
        </div>
      </div>
    </div>
  );
}
