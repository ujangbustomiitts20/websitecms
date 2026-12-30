import React, { useEffect, useState } from 'react';
import { apiFetch, setCsrfToken } from './lib/api';
import { DashboardPage } from './pages/DashboardPage';
import { MenusPage } from './pages/MenusPage';
import { PagesBuilderPage } from './pages/PagesBuilderPage';
import { ContentPage } from './pages/ContentPage';
import { MediaPage } from './pages/MediaPage';
import { ThemePage } from './pages/ThemePage';
import { FormsPage } from './pages/FormsPage';
import { SettingsPage } from './pages/SettingsPage';
import { MultilanguagePage } from './pages/MultilanguagePage';
import { RbacPage } from './pages/RbacPage';
import { RedirectsPage } from './pages/RedirectsPage';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
}

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', perm: 'dashboard.view' },
  { key: 'pages', label: 'Halaman & Page Builder', perm: 'pages.view' },
  { key: 'menus', label: 'Dynamic Menu', perm: 'menus.view' },
  { key: 'content', label: 'Konten (19 Modul)', perm: 'content.view' },
  { key: 'media', label: 'Media Library', perm: 'media.view' },
  { key: 'forms', label: 'Form Builder', perm: 'forms.view' },
  { key: 'themes', label: 'Theme & Design', perm: 'themes.view' },
  { key: 'settings', label: 'Header, Footer & Settings', perm: 'settings.view' },
  { key: 'i18n', label: 'Multilanguage', perm: 'languages.view' },
  { key: 'redirects', label: 'SEO & Redirects', perm: 'redirects.view' },
  { key: 'rbac', label: 'Users, RBAC & Audit', perm: 'users.view' },
];

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toast, setToast] = useState('');
  const [loginForm, setLoginForm] = useState({ email: 'superadmin@situskampus.ac.id', password: '' });
  const [loginError, setLoginError] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    apiFetch<{ user: AuthUser; csrfToken: string }>('/api/v1/auth/me')
      .then((res) => {
        setUser(res.user);
        setCsrfToken(res.csrfToken);
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await apiFetch<{ user: AuthUser; csrfToken: string }>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
      });
      setCsrfToken(res.csrfToken);
      setUser(res.user);
      setActiveTab('dashboard');
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : 'Login gagal');
    }
  };

  const handleLogout = async () => {
    await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    setCsrfToken('');
    setUser(null);
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Memuat Admin Panel...</div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <form onSubmit={handleLogin} className="w-full max-w-md bg-white p-8 rounded-2xl shadow-lg border border-slate-200 space-y-5">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">Database-Driven CMS</div>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-1">Masuk Admin Panel</h1>
            <p className="text-sm text-slate-500 mt-1">Kelola seluruh halaman, navigasi, tema, konten, formulir, dan bahasa secara dinamis.</p>
          </div>
          {loginError && <div className="p-3 text-sm bg-red-50 text-red-700 rounded-lg border border-red-200">{loginError}</div>}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                className="w-full px-3.5 py-2.5 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi</label>
              <input
                type="password"
                required
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                placeholder="Masukkan kata sandi..."
                className="w-full px-3.5 py-2.5 border rounded-lg text-sm"
              />
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">
            Masuk ke Dashboard
          </button>
          <div className="text-center">
            <a href="/" className="text-xs text-slate-500 hover:text-blue-600">← Kembali ke Website Publik</a>
          </div>
        </form>
      </div>
    );
  }

  const can = (perm: string) => user.roles.includes('super_admin') || user.permissions.includes(perm);
  const visibleNav = NAV_ITEMS.filter((n) => can(n.perm));

  return (
    <div className="min-h-screen flex bg-slate-100">
      <aside className="w-64 bg-slate-900 text-slate-200 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800">
          <div className="font-extrabold text-white text-lg">SitusKampus CMS</div>
          <div className="text-xs text-slate-400 mt-0.5">Enterprise Dynamic Portal</div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${activeTab === item.key ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-800 text-xs space-y-2">
          <div className="font-semibold text-white truncate">{user.name}</div>
          <div className="text-slate-400 truncate">{user.roles.join(', ')}</div>
          <div className="flex gap-2 pt-1">
            <a href="/" target="_blank" rel="noreferrer" className="flex-1 text-center py-1.5 bg-slate-800 rounded hover:bg-slate-700 text-white">Website ↗</a>
            <a href="/manual" target="_blank" rel="noreferrer" className="flex-1 text-center py-1.5 bg-emerald-700 rounded hover:bg-emerald-600 text-white">Panduan ↗</a>
            <button onClick={handleLogout} className="flex-1 py-1.5 bg-red-600/80 rounded hover:bg-red-600 text-white">Keluar</button>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
        {toast && (
          <div className="fixed right-6 top-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-sm font-medium">
            {toast}
          </div>
        )}
        {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
        {activeTab === 'pages' && <PagesBuilderPage onNotify={notify} />}
        {activeTab === 'menus' && <MenusPage onNotify={notify} />}
        {activeTab === 'content' && <ContentPage onNotify={notify} />}
        {activeTab === 'media' && <MediaPage onNotify={notify} />}
        {activeTab === 'forms' && <FormsPage onNotify={notify} />}
        {activeTab === 'themes' && <ThemePage isSuperAdmin={user.roles.includes('super_admin')} onNotify={notify} />}
        {activeTab === 'settings' && <SettingsPage onNotify={notify} />}
        {activeTab === 'i18n' && <MultilanguagePage onNotify={notify} />}
        {activeTab === 'redirects' && <RedirectsPage onNotify={notify} />}
        {activeTab === 'rbac' && <RbacPage onNotify={notify} />}
      </main>
    </div>
  );
}
