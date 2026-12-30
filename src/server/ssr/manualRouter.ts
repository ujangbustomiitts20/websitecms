import path from 'node:path';
import fs from 'node:fs';
import { Router } from 'express';
import { escapeHtml } from '../utils/sanitizer.js';
import { MANUAL_CHAPTERS, MANUAL_META } from '../../shared/manual/manualContent.js';

export const manualRouter = Router();

manualRouter.get('/docs-download/USER-MANUAL-SITUSKAMPUS-CMS.docx', (_req, res) => {
  const docxPath = path.resolve(process.cwd(), 'docs/USER-MANUAL-SITUSKAMPUS-CMS.docx');
  if (!fs.existsSync(docxPath)) {
    return res.status(404).send('Dokumen Word User Manual belum tersedia.');
  }
  return res.download(docxPath, 'USER-MANUAL-SITUSKAMPUS-CMS.docx');
});

manualRouter.get(['/manual', '/panduan'], (_req, res) => {
  const allFigures = MANUAL_CHAPTERS.flatMap((ch) =>
    ch.subsections.filter((s) => s.figure).map((s) => ({ ...s.figure!, subId: s.id }))
  );

  const tocHtml = MANUAL_CHAPTERS.map(
    (ch) => `<div class="m-toc-group">
      <a class="m-toc-ch" href="#${escapeHtml(ch.id)}">Bab ${ch.number}. ${escapeHtml(ch.title)}</a>
      <ul>
        ${ch.subsections
          .map((s) => `<li><a class="m-toc-sub" href="#${escapeHtml(s.id)}">${escapeHtml(s.title)}</a></li>`)
          .join('')}
      </ul>
    </div>`
  ).join('');

  const figuresIndexHtml = `<section id="daftar-gambar" class="m-chapter">
    <div class="m-ch-badge">Indeks Visual</div>
    <h2>Daftar Gambar Live Capture (${allFigures.length} Screenshot)</h2>
    <p class="m-lead">Klik salah satu gambar atau keterangan di bawah untuk langsung menuju pembahasan atau memperbesar tangkapan layar.</p>
    <div class="m-fig-grid">
      ${allFigures
        .map(
          (f) => `<a href="#${escapeHtml(f.subId)}" class="m-fig-card">
            <img src="/manual-images/${escapeHtml(f.file)}" alt="Gambar ${f.number}" loading="lazy"/>
            <div><strong>Gambar ${f.number}</strong><span>${escapeHtml(f.caption)}</span></div>
          </a>`
        )
        .join('')}
    </div>
  </section>`;

  const chaptersHtml = MANUAL_CHAPTERS.map(
    (ch) => `<section id="${escapeHtml(ch.id)}" class="m-chapter" data-searchable>
      <div class="m-ch-header">
        <div>
          <div class="m-ch-badge">Bab ${ch.number}</div>
          <h2>${escapeHtml(ch.title)}</h2>
        </div>
        <div class="m-ch-actions">
          ${ch.publicLink ? `<a href="${escapeHtml(ch.publicLink)}" target="_blank" rel="noreferrer" class="m-pill-btn">Buka Halaman Publik ↗</a>` : ''}
          ${ch.adminTab ? `<a href="/admin" target="_blank" rel="noreferrer" class="m-pill-btn m-pill-primary">Coba di Admin Panel ↗</a>` : ''}
        </div>
      </div>
      <p class="m-lead">${escapeHtml(ch.summary)}</p>
      ${ch.subsections
        .map(
          (sub) => `<article id="${escapeHtml(sub.id)}" class="m-sub" data-searchable>
            <h3>${escapeHtml(sub.title)}</h3>
            ${sub.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
            ${
              sub.whereItAppears
                ? `<div class="m-where-grid">
                    <div class="m-where-card m-where-admin">
                      <div class="m-where-label">⚙️ Diatur di Admin Panel</div>
                      <div>${escapeHtml(sub.whereItAppears.adminLocation)}</div>
                    </div>
                    <div class="m-where-card m-where-public">
                      <div class="m-where-label">🌐 Tampil di Website Publik</div>
                      <div>${escapeHtml(sub.whereItAppears.publicLocation)}</div>
                    </div>
                    <div class="m-where-card m-where-example">
                      <div class="m-where-label">✅ Contoh Hasil Nyata</div>
                      <div>${escapeHtml(sub.whereItAppears.exampleResult)}</div>
                    </div>
                  </div>`
                : ''
            }
            ${
              sub.steps?.length
                ? `<div class="m-box">
                    <div class="m-box-title">Langkah-langkah Operasional</div>
                    <ol>${sub.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}</ol>
                  </div>`
                : ''
            }
            ${sub.bullets?.length ? `<ul class="m-bullets">${sub.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
            ${
              sub.table
                ? `<div class="m-table-wrap">
                    <table class="m-table">
                      <thead><tr>${sub.table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
                      <tbody>
                        ${sub.table.rows
                          .map(
                            (r) =>
                              `<tr>${r.map((cell) => `<td>${escapeHtml(cell).replace(/\n/g, '<br/>')}</td>`).join('')}</tr>`
                          )
                          .join('')}
                      </tbody>
                    </table>
                  </div>`
                : ''
            }
            ${
              sub.tips?.length
                ? sub.tips
                    .map((t) => `<div class="m-tip"><strong>Tips:</strong> ${escapeHtml(t)}</div>`)
                    .join('')
                : ''
            }
            ${
              sub.figure
                ? `<figure class="m-figure">
                    <img src="/manual-images/${escapeHtml(sub.figure.file)}" alt="Gambar ${sub.figure.number}: ${escapeHtml(sub.figure.caption)}" loading="lazy" class="m-zoomable" data-caption="Gambar ${sub.figure.number}: ${escapeHtml(sub.figure.caption)}"/>
                    <figcaption><strong>Gambar ${sub.figure.number}:</strong> ${escapeHtml(sub.figure.caption)} <span class="m-zoom-hint">(Klik gambar untuk perbesar)</span></figcaption>
                  </figure>`
                : ''
            }
          </article>`
        )
        .join('')}
    </section>`
  ).join('');

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${escapeHtml(MANUAL_META.title)} — SitusKampus CMS</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }
    body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; color: #0f172a; background: #f8fafc; line-height: 1.65; }
    .m-topbar { position: sticky; top: 0; z-index: 40; background: #0f172a; color: #fff; padding: 0.75rem 1.25rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; box-shadow: 0 4px 16px rgba(15,23,42,0.18); }
    .m-brand { display: flex; flex-direction: column; }
    .m-brand strong { font-size: 1rem; }
    .m-brand span { font-size: 0.75rem; color: #94a3b8; }
    .m-search { flex: 1; max-width: 380px; }
    .m-search input { width: 100%; padding: 0.5rem 0.9rem; border-radius: 8px; border: 1px solid #334155; background: #1e293b; color: #fff; font-size: 0.875rem; }
    .m-search input::placeholder { color: #94a3b8; }
    .m-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .m-btn { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.45rem 0.85rem; border-radius: 8px; font-size: 0.8rem; font-weight: 600; text-decoration: none; cursor: pointer; border: 1px solid #334155; background: #1e293b; color: #f8fafc; }
    .m-btn:hover { background: #334155; }
    .m-btn-primary { background: #2563eb; border-color: #2563eb; color: #fff; }
    .m-btn-primary:hover { background: #1d4ed8; }
    .m-btn-green { background: #059669; border-color: #059669; color: #fff; }
    .m-btn-green:hover { background: #047857; }

    .m-layout { display: grid; grid-template-columns: 300px 1fr; max-width: 1480px; margin: 0 auto; }
    .m-sidebar { position: sticky; top: 62px; height: calc(100vh - 62px); overflow-y: auto; background: #fff; border-right: 1px solid #e2e8f0; padding: 1.25rem 1rem; }
    .m-sidebar-title { font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; margin: 0 0 0.75rem; }
    .m-toc-group { margin-bottom: 0.9rem; }
    .m-toc-ch { display: block; font-weight: 700; font-size: 0.84rem; color: #0f172a; text-decoration: none; padding: 0.25rem 0.4rem; border-radius: 6px; }
    .m-toc-ch:hover { background: #eff6ff; color: #1d4ed8; }
    .m-toc-group ul { list-style: none; margin: 0.2rem 0 0; padding-left: 0.75rem; border-left: 2px solid #e2e8f0; }
    .m-toc-sub { display: block; font-size: 0.78rem; color: #475569; text-decoration: none; padding: 0.2rem 0.4rem; border-radius: 5px; }
    .m-toc-sub:hover { color: #1d4ed8; background: #f1f5f9; }

    .m-content { padding: 2rem 2.5rem 5rem; max-width: 1040px; }
    .m-hero { background: linear-gradient(135deg, #0f172a, #1d4ed8); color: #fff; border-radius: 16px; padding: 2.25rem; margin-bottom: 2rem; }
    .m-hero h1 { margin: 0.4rem 0 0.5rem; font-size: clamp(1.6rem, 3vw, 2.35rem); }
    .m-hero p { margin: 0; color: #dbeafe; max-width: 720px; }
    .m-meta-chips { display: flex; gap: 0.6rem; flex-wrap: wrap; margin-top: 1.1rem; }
    .m-chip { background: rgba(255,255,255,0.14); padding: 0.25rem 0.7rem; border-radius: 999px; font-size: 0.78rem; font-weight: 600; }

    .m-chapter { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.75rem 2rem; margin-bottom: 1.75rem; scroll-margin-top: 80px; }
    .m-ch-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
    .m-ch-badge { display: inline-block; font-size: 0.72rem; font-weight: 800; text-transform: uppercase; color: #1d4ed8; background: #dbeafe; padding: 0.2rem 0.6rem; border-radius: 999px; margin-bottom: 0.35rem; }
    .m-chapter h2 { margin: 0 0 0.5rem; font-size: 1.5rem; color: #0f172a; }
    .m-lead { color: #475569; margin: 0 0 1.25rem; font-size: 0.96rem; border-left: 3px solid #2563eb; padding-left: 0.85rem; }
    .m-ch-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .m-pill-btn { font-size: 0.76rem; font-weight: 600; padding: 0.35rem 0.75rem; border-radius: 999px; text-decoration: none; border: 1px solid #cbd5e1; color: #334155; background: #fff; }
    .m-pill-primary { background: #eff6ff; border-color: #93c5fd; color: #1d4ed8; }

    .m-sub { padding-top: 1.25rem; margin-top: 1.25rem; border-top: 1px solid #f1f5f9; scroll-margin-top: 80px; }
    .m-sub h3 { margin: 0 0 0.65rem; font-size: 1.12rem; color: #0f172a; }
    .m-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 1rem 1.25rem; margin: 0.85rem 0; }
    .m-box-title { font-size: 0.78rem; font-weight: 700; text-transform: uppercase; color: #1d4ed8; margin-bottom: 0.45rem; }
    .m-box ol, .m-bullets { margin: 0.35rem 0; padding-left: 1.35rem; }
    .m-box li, .m-bullets li { margin-bottom: 0.35rem; font-size: 0.93rem; }
    .m-tip { background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 0.8rem 1rem; font-size: 0.9rem; color: #78350f; margin: 0.85rem 0; }

    .m-where-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; margin: 0.95rem 0 1.1rem; }
    .m-where-card { border-radius: 10px; padding: 0.8rem 0.95rem; font-size: 0.84rem; line-height: 1.5; border: 1px solid #e2e8f0; }
    .m-where-label { font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 0.3rem; }
    .m-where-admin { background: #eff6ff; border-color: #bfdbfe; color: #1e3a8a; }
    .m-where-admin .m-where-label { color: #1d4ed8; }
    .m-where-public { background: #ecfdf5; border-color: #a7f3d0; color: #064e3b; }
    .m-where-public .m-where-label { color: #047857; }
    .m-where-example { background: #f5f3ff; border-color: #ddd6fe; color: #4c1d95; }
    .m-where-example .m-where-label { color: #6d28d9; }
    @media (max-width: 820px) { .m-where-grid { grid-template-columns: 1fr; } }

    .m-table-wrap { overflow-x: auto; margin: 1rem 0; }
    .m-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
    .m-table th { background: #1e293b; color: #fff; text-align: left; padding: 0.6rem 0.75rem; font-weight: 600; }
    .m-table td { padding: 0.55rem 0.75rem; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    .m-table tr:nth-child(even) td { background: #f8fafc; }

    .m-figure { margin: 1.25rem 0 0.5rem; text-align: center; background: #f1f5f9; padding: 0.85rem; border-radius: 12px; border: 1px solid #cbd5e1; }
    .m-figure img { max-width: 100%; max-height: 540px; width: auto; height: auto; border-radius: 8px; box-shadow: 0 8px 24px rgba(15,23,42,0.12); cursor: zoom-in; }
    .m-figure figcaption { margin-top: 0.65rem; font-size: 0.82rem; color: #475569; }
    .m-zoom-hint { color: #2563eb; font-weight: 600; }

    .m-fig-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0.9rem; }
    .m-fig-card { display: flex; flex-direction: column; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; text-decoration: none; color: inherit; background: #fff; transition: transform 0.15s; }
    .m-fig-card:hover { transform: translateY(-2px); border-color: #2563eb; }
    .m-fig-card img { width: 100%; height: 125px; object-fit: cover; background: #f1f5f9; }
    .m-fig-card div { padding: 0.6rem; font-size: 0.76rem; }
    .m-fig-card strong { display: block; color: #1d4ed8; margin-bottom: 0.15rem; }
    .m-fig-card span { color: #475569; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

    .m-lightbox { position: fixed; inset: 0; z-index: 100; background: rgba(15,23,42,0.9); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 1.5rem; }
    .m-lightbox img { max-width: 95vw; max-height: 82vh; border-radius: 10px; box-shadow: 0 20px 60px rgba(0,0,0,0.5); }
    .m-lightbox-cap { color: #e2e8f0; margin-top: 0.85rem; font-size: 0.9rem; text-align: center; max-width: 900px; }
    .m-lightbox-close { position: fixed; top: 1rem; right: 1.25rem; background: #fff; color: #0f172a; border: 0; border-radius: 999px; width: 40px; height: 40px; font-size: 1.35rem; font-weight: 700; cursor: pointer; }

    @media (max-width: 960px) {
      .m-layout { grid-template-columns: 1fr; }
      .m-sidebar { position: static; height: auto; border-right: 0; border-bottom: 1px solid #e2e8f0; }
      .m-content { padding: 1.25rem; }
      .m-chapter { padding: 1.25rem; }
    }
    @media print {
      .m-topbar, .m-sidebar, .m-ch-actions, .m-zoom-hint, .m-lightbox { display: none !important; }
      .m-layout { display: block; }
      .m-content { max-width: none; padding: 0; }
      .m-chapter { border: 0; page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <header class="m-topbar">
    <div class="m-brand">
      <strong>${escapeHtml(MANUAL_META.title)}</strong>
      <span>SitusKampus CMS v${escapeHtml(MANUAL_META.version)} • Live Interactive Documentation</span>
    </div>
    <div class="m-search">
      <input type="search" id="manual-search" placeholder="Cari fitur, bab, komponen, troubleshooting..."/>
    </div>
    <div class="m-actions">
      <a href="${escapeHtml(MANUAL_META.docxDownloadUrl)}" class="m-btn m-btn-green">⬇ Unduh Word (.docx)</a>
      <button type="button" id="manual-print" class="m-btn">🖨 Cetak / PDF</button>
      <a href="/admin" class="m-btn m-btn-primary">Buka Admin Panel</a>
      <a href="/" class="m-btn">Website Publik</a>
    </div>
  </header>

  <div class="m-layout">
    <aside class="m-sidebar" aria-label="Daftar Isi">
      <div class="m-sidebar-title">Daftar Isi (${MANUAL_CHAPTERS.length} Bab)</div>
      <div class="m-toc-group"><a class="m-toc-ch" href="#daftar-gambar">📷 Daftar ${allFigures.length} Gambar Capture</a></div>
      ${tocHtml}
    </aside>

    <main class="m-content">
      <div class="m-hero">
        <div class="m-ch-badge" style="background:rgba(255,255,255,0.2);color:#fff">Panduan Operasional Resmi</div>
        <h1>${escapeHtml(MANUAL_META.title)}</h1>
        <p>${escapeHtml(MANUAL_META.subtitle)}</p>
        <div class="m-meta-chips">
          <span class="m-chip">${MANUAL_CHAPTERS.length} Bab Lengkap</span>
          <span class="m-chip">${allFigures.length} Live Screenshot</span>
          <span class="m-chip">Peta Lokasi Admin → Publik</span>
          <span class="m-chip">4 Contoh Hasil Nyata</span>
          <span class="m-chip">Update: ${escapeHtml(MANUAL_META.updatedAt)}</span>
        </div>
      </div>

      ${chaptersHtml}
      ${figuresIndexHtml}
    </main>
  </div>

  <div class="m-lightbox" id="m-lightbox" hidden>
    <button type="button" class="m-lightbox-close" id="m-lightbox-close" aria-label="Tutup">×</button>
    <img id="m-lightbox-img" src="" alt=""/>
    <div class="m-lightbox-cap" id="m-lightbox-cap"></div>
  </div>

  <script>
    (function () {
      const searchInput = document.getElementById('manual-search');
      const chapters = Array.from(document.querySelectorAll('.m-chapter[data-searchable]'));
      if (searchInput) {
        searchInput.addEventListener('input', () => {
          const q = searchInput.value.trim().toLowerCase();
          chapters.forEach((ch) => {
            if (!q) {
              ch.hidden = false;
              ch.querySelectorAll('.m-sub').forEach((s) => (s.hidden = false));
              return;
            }
            const subs = Array.from(ch.querySelectorAll('.m-sub'));
            let anySubMatch = false;
            subs.forEach((s) => {
              const hit = s.textContent.toLowerCase().includes(q);
              s.hidden = !hit;
              if (hit) anySubMatch = true;
            });
            const chTitleHit = ch.querySelector('h2')?.textContent.toLowerCase().includes(q);
            ch.hidden = !(anySubMatch || chTitleHit);
            if (chTitleHit && !anySubMatch) subs.forEach((s) => (s.hidden = false));
          });
        });
      }

      document.getElementById('manual-print')?.addEventListener('click', () => window.print());

      const lb = document.getElementById('m-lightbox');
      const lbImg = document.getElementById('m-lightbox-img');
      const lbCap = document.getElementById('m-lightbox-cap');
      const closeLb = () => { if (lb) lb.hidden = true; };

      document.querySelectorAll('.m-zoomable').forEach((img) => {
        img.addEventListener('click', () => {
          if (!lb || !lbImg || !lbCap) return;
          lbImg.src = img.getAttribute('src');
          lbCap.textContent = img.getAttribute('data-caption') || img.getAttribute('alt') || '';
          lb.hidden = false;
        });
      });

      document.getElementById('m-lightbox-close')?.addEventListener('click', closeLb);
      lb?.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });
    })();
  </script>
</body>
</html>`;

  res.type('text/html').send(html);
});
