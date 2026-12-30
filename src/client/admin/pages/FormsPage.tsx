import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

interface FormSummary {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  fieldCount: number;
  submissionCount: number;
}

interface FormField {
  name: string;
  label: string;
  fieldType: 'text' | 'textarea' | 'email' | 'number' | 'phone' | 'date' | 'dropdown' | 'radio' | 'checkbox' | 'file';
  placeholder: string;
  isRequired: boolean;
  options: string[];
  conditional?: { field?: string; operator?: string; value?: string };
}

interface FormDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  settings: { submitLabel?: string; successMessage?: string; notifyEmail?: string; enableAntiSpam?: boolean };
  fields: FormField[];
}

interface SubmissionRow {
  id: string;
  data: Record<string, unknown>;
  status: string;
  createdAt: string;
}

export function FormsPage({ onNotify }: { onNotify: (msg: string) => void }) {
  const [forms, setForms] = useState<FormSummary[]>([]);
  const [activeForm, setActiveForm] = useState<FormDetail | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [tab, setTab] = useState<'builder' | 'submissions'>('builder');
  const [newName, setNewName] = useState('');

  const loadForms = async () => {
    const res = await apiFetch<{ items: FormSummary[] }>('/api/v1/forms');
    setForms(res.items);
  };

  const openForm = async (id: string) => {
    const [detail, subs] = await Promise.all([
      apiFetch<FormDetail>(`/api/v1/forms/${id}`),
      apiFetch<{ items: SubmissionRow[] }>(`/api/v1/forms/${id}/submissions?limit=50`),
    ]);
    setActiveForm(detail);
    setSubmissions(subs.items);
  };

  useEffect(() => {
    loadForms();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = await apiFetch<FormDetail>('/api/v1/forms', {
      method: 'POST',
      body: JSON.stringify({
        name: newName,
        fields: [
          { name: 'nama', label: 'Nama Lengkap', fieldType: 'text', isRequired: true },
          { name: 'email', label: 'Email', fieldType: 'email', isRequired: true },
        ],
      }),
    });
    setNewName('');
    await loadForms();
    await openForm(created.id);
    onNotify('Formulir baru dibuat');
  };

  const handleAddField = () => {
    if (!activeForm) return;
    setActiveForm({
      ...activeForm,
      fields: [
        ...activeForm.fields,
        {
          name: `field_${activeForm.fields.length + 1}`,
          label: `Pertanyaan ${activeForm.fields.length + 1}`,
          fieldType: 'text',
          placeholder: '',
          isRequired: false,
          options: [],
        },
      ],
    });
  };

  const handleSaveForm = async () => {
    if (!activeForm) return;
    await apiFetch(`/api/v1/forms/${activeForm.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: activeForm.name,
        slug: activeForm.slug,
        description: activeForm.description,
        isActive: activeForm.isActive,
        settings: activeForm.settings,
        fields: activeForm.fields,
      }),
    });
    await loadForms();
    await openForm(activeForm.id);
    onNotify('Formulir berhasil disimpan');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dynamic Form Builder</h1>
          <p className="text-sm text-slate-500">Buat formulir dinamis (10 tipe field, validasi, conditional logic, anti-spam) & kelola kiriman (export CSV/Excel).</p>
        </div>
        <form onSubmit={handleCreate} className="flex gap-2">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nama formulir baru..." className="px-3 py-2 text-sm border rounded-lg bg-white" />
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg">+ Buat Formulir</button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 bg-white p-4 rounded-xl border space-y-2 h-fit">
          {forms.map((f) => (
            <button
              key={f.id}
              onClick={() => openForm(f.id)}
              className={`w-full text-left p-3 rounded-lg border ${activeForm?.id === f.id ? 'bg-blue-50 border-blue-500' : 'border-slate-200'}`}
            >
              <div className="font-semibold text-sm">{f.name}</div>
              <div className="text-xs text-slate-500">slug: {f.slug} • {f.fieldCount} field • {f.submissionCount} kiriman</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-9">
          {!activeForm ? (
            <div className="bg-white p-12 rounded-xl border text-center text-slate-400">Pilih formulir di sebelah kiri untuk menyunting atau melihat kiriman.</div>
          ) : (
            <div className="bg-white rounded-xl border overflow-hidden">
              <div className="px-5 py-3 border-b bg-slate-50 flex flex-wrap justify-between items-center gap-2">
                <div className="font-bold">{activeForm.name} <span className="text-xs font-mono text-slate-500">({activeForm.slug})</span></div>
                <div className="flex gap-2">
                  <button onClick={() => setTab('builder')} className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${tab === 'builder' ? 'bg-blue-600 text-white' : 'bg-white border'}`}>Form Builder</button>
                  <button onClick={() => setTab('submissions')} className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${tab === 'submissions' ? 'bg-blue-600 text-white' : 'bg-white border'}`}>Kiriman ({submissions.length})</button>
                  <a href={`/api/v1/forms/${activeForm.id}/submissions/export?format=csv`} className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg">Export CSV</a>
                  <a href={`/api/v1/forms/${activeForm.id}/submissions/export?format=xlsx`} className="px-3 py-1.5 text-xs font-semibold bg-teal-700 text-white rounded-lg">Export Excel</a>
                </div>
              </div>

              {tab === 'builder' && (
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                    <input value={activeForm.name} onChange={(e) => setActiveForm({ ...activeForm, name: e.target.value })} placeholder="Nama Formulir" className="px-3 py-2 border rounded-lg" />
                    <input value={activeForm.settings.notifyEmail || ''} onChange={(e) => setActiveForm({ ...activeForm, settings: { ...activeForm.settings, notifyEmail: e.target.value } })} placeholder="Email Notifikasi" className="px-3 py-2 border rounded-lg" />
                    <input value={activeForm.settings.submitLabel || 'Kirim'} onChange={(e) => setActiveForm({ ...activeForm, settings: { ...activeForm.settings, submitLabel: e.target.value } })} placeholder="Label Tombol Kirim" className="px-3 py-2 border rounded-lg" />
                  </div>

                  <div className="space-y-3">
                    {activeForm.fields.map((f, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border rounded-lg grid grid-cols-1 md:grid-cols-12 gap-2 items-center text-xs">
                        <input
                          value={f.label}
                          onChange={(e) => {
                            const next = [...activeForm.fields];
                            next[idx] = { ...f, label: e.target.value };
                            setActiveForm({ ...activeForm, fields: next });
                          }}
                          placeholder="Label"
                          className="md:col-span-3 px-2.5 py-1.5 border rounded bg-white"
                        />
                        <input
                          value={f.name}
                          onChange={(e) => {
                            const next = [...activeForm.fields];
                            next[idx] = { ...f, name: e.target.value };
                            setActiveForm({ ...activeForm, fields: next });
                          }}
                          placeholder="field_name"
                          className="md:col-span-2 px-2.5 py-1.5 border rounded bg-white font-mono"
                        />
                        <select
                          value={f.fieldType}
                          onChange={(e) => {
                            const next = [...activeForm.fields];
                            next[idx] = { ...f, fieldType: e.target.value as FormField['fieldType'] };
                            setActiveForm({ ...activeForm, fields: next });
                          }}
                          className="md:col-span-2 px-2 py-1.5 border rounded bg-white"
                        >
                          {['text', 'textarea', 'email', 'number', 'phone', 'date', 'dropdown', 'radio', 'checkbox', 'file'].map((ft) => (
                            <option key={ft} value={ft}>{ft}</option>
                          ))}
                        </select>
                        <input
                          value={(f.options || []).join(', ')}
                          onChange={(e) => {
                            const next = [...activeForm.fields];
                            next[idx] = { ...f, options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) };
                            setActiveForm({ ...activeForm, fields: next });
                          }}
                          placeholder="Opsi (pisah koma)"
                          className="md:col-span-3 px-2.5 py-1.5 border rounded bg-white"
                        />
                        <label className="md:col-span-1 flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={f.isRequired}
                            onChange={(e) => {
                              const next = [...activeForm.fields];
                              next[idx] = { ...f, isRequired: e.target.checked };
                              setActiveForm({ ...activeForm, fields: next });
                            }}
                          /> Wajib
                        </label>
                        <button
                          type="button"
                          onClick={() => setActiveForm({ ...activeForm, fields: activeForm.fields.filter((_, i) => i !== idx) })}
                          className="md:col-span-1 text-red-600 font-semibold"
                        >Hapus</button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <button type="button" onClick={handleAddField} className="px-3.5 py-2 border rounded-lg text-xs font-semibold">+ Tambah Field</button>
                    <button type="button" onClick={handleSaveForm} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold">Simpan Formulir</button>
                  </div>
                </div>
              )}

              {tab === 'submissions' && (
                <div className="p-5 space-y-3">
                  {submissions.length === 0 ? (
                    <p className="text-sm text-slate-400">Belum ada data kiriman untuk formulir ini.</p>
                  ) : (
                    submissions.map((s) => (
                      <div key={s.id} className="p-3.5 border rounded-lg space-y-2 text-sm">
                        <div className="flex justify-between items-center text-xs text-slate-500">
                          <span>{new Date(s.createdAt).toLocaleString('id-ID')}</span>
                          <div className="flex items-center gap-2">
                            <select
                              value={s.status}
                              onChange={async (e) => {
                                await apiFetch(`/api/v1/forms/${activeForm.id}/submissions/${s.id}`, {
                                  method: 'PUT',
                                  body: JSON.stringify({ status: e.target.value }),
                                });
                                await openForm(activeForm.id);
                                onNotify('Status kiriman diperbarui');
                              }}
                              className="border rounded px-2 py-0.5 text-xs"
                            >
                              <option value="new">New</option>
                              <option value="read">Read</option>
                              <option value="replied">Replied</option>
                              <option value="spam">Spam</option>
                              <option value="archived">Archived</option>
                            </select>
                            <button
                              onClick={async () => {
                                await apiFetch(`/api/v1/forms/${activeForm.id}/submissions/${s.id}`, { method: 'DELETE' });
                                await openForm(activeForm.id);
                                onNotify('Kiriman dihapus');
                              }}
                              className="text-red-600 font-semibold"
                            >Hapus</button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 bg-slate-50 p-2.5 rounded">
                          {Object.entries(s.data).map(([k, v]) => (
                            <div key={k} className="text-xs"><strong className="text-slate-700">{k}:</strong> {String(v)}</div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
