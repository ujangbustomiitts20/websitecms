import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

interface RoleRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  is_system: boolean;
  userCount: number;
  permissions: { id: string; code: string }[];
}

interface PermRow {
  id: string;
  module: string;
  action: string;
  code: string;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  status: string;
  roles: { id: string; name: string; slug: string }[];
}

export function RbacPage({ onNotify }: { onNotify: (msg: string) => void }) {
  const [tab, setTab] = useState<'users' | 'roles' | 'audit'>('users');
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [perms, setPerms] = useState<PermRow[]>([]);
  const [audits, setAudits] = useState<{ id: string; action: string; module: string; summary: string; user_name: string; created_at: string }[]>([]);

  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', roleId: '' });
  const [newRole, setNewRole] = useState({ name: '', description: '' });
  const [editingRole, setEditingRole] = useState<{ id: string; name: string; selectedPermIds: Set<string> } | null>(null);

  const loadAll = async () => {
    const [u, r, p, a] = await Promise.all([
      apiFetch<{ items: UserRow[] }>('/api/v1/users?limit=50'),
      apiFetch<{ items: RoleRow[] }>('/api/v1/roles'),
      apiFetch<{ items: PermRow[] }>('/api/v1/permissions'),
      apiFetch<{ items: typeof audits }>('/api/v1/audit-logs?limit=50'),
    ]);
    setUsers(u.items);
    setRoles(r.items);
    setPerms(p.items);
    setAudits(a.items);
    if (!newUser.roleId && r.items[0]) setNewUser((prev) => ({ ...prev, roleId: r.items[0].id }));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/users', {
      method: 'POST',
      body: JSON.stringify({ name: newUser.name, email: newUser.email, password: newUser.password, roleIds: [newUser.roleId] }),
    });
    setNewUser({ name: '', email: '', password: '', roleId: roles[0]?.id || '' });
    await loadAll();
    onNotify('Pengguna baru dibuat');
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/roles', { method: 'POST', body: JSON.stringify({ ...newRole, permissionIds: [] }) });
    setNewRole({ name: '', description: '' });
    await loadAll();
    onNotify('Role dinamis baru dibuat');
  };

  const handleSaveRolePerms = async () => {
    if (!editingRole) return;
    await apiFetch(`/api/v1/roles/${editingRole.id}`, {
      method: 'PUT',
      body: JSON.stringify({ permissionIds: Array.from(editingRole.selectedPermIds) }),
    });
    setEditingRole(null);
    await loadAll();
    onNotify('Permission matrix role diperbarui');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Users, Roles (RBAC) & Audit Trail</h1>
          <p className="text-sm text-slate-500">Kelola pengguna, role dinamis, permission matrix granular per modul, dan log aktivitas.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTab('users')} className={`px-3.5 py-2 text-sm font-semibold rounded-lg ${tab === 'users' ? 'bg-blue-600 text-white' : 'bg-white border'}`}>Pengguna ({users.length})</button>
          <button onClick={() => setTab('roles')} className={`px-3.5 py-2 text-sm font-semibold rounded-lg ${tab === 'roles' ? 'bg-blue-600 text-white' : 'bg-white border'}`}>Role & Permission ({roles.length})</button>
          <button onClick={() => setTab('audit')} className={`px-3.5 py-2 text-sm font-semibold rounded-lg ${tab === 'audit' ? 'bg-blue-600 text-white' : 'bg-white border'}`}>Audit Log</button>
        </div>
      </div>

      {tab === 'users' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateUser} className="bg-white p-4 rounded-xl border grid grid-cols-1 md:grid-cols-5 gap-2">
            <input required value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} placeholder="Nama lengkap" className="px-3 py-2 text-sm border rounded-lg" />
            <input required type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} placeholder="Email" className="px-3 py-2 text-sm border rounded-lg" />
            <input required type="password" minLength={8} value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} placeholder="Kata sandi (min 8)" className="px-3 py-2 text-sm border rounded-lg" />
            <select value={newUser.roleId} onChange={(e) => setNewUser({ ...newUser, roleId: e.target.value })} className="px-3 py-2 text-sm border rounded-lg">
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg">+ Tambah User</button>
          </form>

          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr><th className="p-3">Nama</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3 text-right">Aksi</th></tr>
              </thead>
              <tbody className="divide-y">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3 font-semibold">{u.name}</td>
                    <td className="p-3 text-slate-600">{u.email}</td>
                    <td className="p-3">{u.roles.map((r) => <span key={r.id} className="text-xs px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full mr-1">{r.name}</span>)}</td>
                    <td className="p-3"><span className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full">{u.status}</span></td>
                    <td className="p-3 text-right">
                      <button
                        onClick={async () => {
                          await apiFetch(`/api/v1/users/${u.id}`, { method: 'DELETE' });
                          await loadAll();
                          onNotify('Pengguna dihapus');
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
      )}

      {tab === 'roles' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateRole} className="bg-white p-4 rounded-xl border flex flex-wrap gap-2">
            <input required value={newRole.name} onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} placeholder="Nama role baru (mis. Content Approver)" className="px-3 py-2 text-sm border rounded-lg flex-1" />
            <input value={newRole.description} onChange={(e) => setNewRole({ ...newRole, description: e.target.value })} placeholder="Deskripsi" className="px-3 py-2 text-sm border rounded-lg flex-1" />
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg">+ Buat Role</button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {roles.map((r) => (
              <div key={r.id} className="bg-white p-4 rounded-xl border flex justify-between items-start">
                <div>
                  <div className="font-bold">{r.name} <span className="text-xs font-mono text-slate-500">({r.slug})</span></div>
                  <div className="text-xs text-slate-500 mt-0.5">{r.description}</div>
                  <div className="text-xs text-blue-700 mt-1">{r.permissions.length} permissions • {r.userCount} pengguna</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingRole({ id: r.id, name: r.name, selectedPermIds: new Set(r.permissions.map((p) => p.id)) })}
                    className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded"
                  >Atur Izin</button>
                  {!r.is_system && (
                    <button
                      onClick={async () => {
                        await apiFetch(`/api/v1/roles/${r.id}`, { method: 'DELETE' });
                        await loadAll();
                        onNotify('Role dihapus');
                      }}
                      className="px-2.5 py-1 bg-red-50 text-red-700 text-xs font-semibold rounded"
                    >Hapus</button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {editingRole && (
            <div className="bg-white p-5 rounded-xl border space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold">Permission Matrix — {editingRole.name}</h3>
                <div className="flex gap-2">
                  <button onClick={handleSaveRolePerms} className="px-4 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg">Simpan Izin</button>
                  <button onClick={() => setEditingRole(null)} className="px-3 py-1.5 border text-xs rounded-lg">Tutup</button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-80 overflow-y-auto text-xs">
                {perms.map((p) => (
                  <label key={p.id} className="flex items-center gap-1.5 p-2 bg-slate-50 rounded border">
                    <input
                      type="checkbox"
                      checked={editingRole.selectedPermIds.has(p.id)}
                      onChange={(e) => {
                        const next = new Set(editingRole.selectedPermIds);
                        if (e.target.checked) next.add(p.id);
                        else next.delete(p.id);
                        setEditingRole({ ...editingRole, selectedPermIds: next });
                      }}
                    />
                    <span className="font-mono">{p.code}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="p-3">Waktu</th><th className="p-3">Pengguna</th><th className="p-3">Modul / Aksi</th><th className="p-3">Ringkasan</th></tr>
            </thead>
            <tbody className="divide-y">
              {audits.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 text-xs text-slate-500">{new Date(a.created_at).toLocaleString('id-ID')}</td>
                  <td className="p-3 font-medium">{a.user_name || 'Sistem'}</td>
                  <td className="p-3"><span className="text-xs font-mono px-2 py-0.5 bg-slate-100 rounded">{a.module}.{a.action}</span></td>
                  <td className="p-3 text-slate-700">{a.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
