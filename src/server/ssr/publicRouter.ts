import { Router } from 'express';
import { getDb } from '../db/index.js';
import { cache } from '../config/cache.js';
import { getEnv } from '../config/env.js';
import { newId, nowIso, sha256 } from '../utils/crypto.js';
import { escapeHtml, sanitizeRichHtml, sanitizeUrl } from '../utils/sanitizer.js';
import { getAllSettings } from '../services/settingsService.js';
import { getDefaultLanguageCode } from '../services/i18nService.js';
import { resolvePublicPage } from '../services/pageService.js';
import { getPublicContentBySlug, listCategories, listContent } from '../services/contentService.js';
import { findActiveRedirect } from '../services/redirectService.js';
import {
  estimateReadingMinutes,
  getHtmlSitemapData,
  getRelatedContent,
  globalSiteSearch,
} from '../services/searchService.js';
import { renderSection } from './componentRenderer.js';
import { renderPublicDocument } from './publicRenderer.js';
import { CONTENT_MODULES } from '../../shared/types/cms.js';

export const publicSsrRouter = Router();

const SLUG_PREFIX_TO_MODULE = new Map<string, (typeof CONTENT_MODULES)[number]>(
  CONTENT_MODULES.map((m) => [m.slugPrefix, m])
);
// Also map /layanan-item/:slug to service detail to avoid colliding with /layanan CMS page
SLUG_PREFIX_TO_MODULE.set('layanan-item', CONTENT_MODULES.find((m) => m.type === 'service')!);

function trackPageView(pathStr: string, entityType: string, entityId: string | null, req: { headers: Record<string, unknown> }) {
  try {
    const db = getDb();
    db.prepare(
      'INSERT INTO page_views (id, path, entity_type, entity_id, referrer, user_agent_hash, viewed_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      newId(),
      pathStr,
      entityType,
      entityId,
      String(req.headers.referer || '').slice(0, 300),
      sha256(String(req.headers['user-agent'] || '')).slice(0, 16),
      nowIso()
    );
    if (entityType !== 'page' && entityId) {
      db.prepare('UPDATE posts SET views_count = COALESCE(views_count, 0) + 1 WHERE id = ?').run(entityId);
    }
  } catch {
    // Non-blocking analytics
  }
}

function renderBreadcrumb(items: { label: string; href?: string }[]): string {
  return `<nav class="cms-breadcrumb" aria-label="Breadcrumb">
    <ol>
      ${items
        .map((it, idx) => {
          const isLast = idx === items.length - 1;
          return `<li>${
            !isLast && it.href
              ? `<a href="${escapeHtml(it.href)}">${escapeHtml(it.label)}</a>`
              : `<span aria-current="page">${escapeHtml(it.label)}</span>`
          }</li>`;
        })
        .join('')}
    </ol>
  </nav>`;
}

// Dynamic robots.txt
publicSsrRouter.get('/robots.txt', (_req, res) => {
  const settings = getAllSettings({ publicOnly: true });
  const env = getEnv();
  const base = env.APP_URL.replace(/\/$/, '');
  const raw = String(settings['seo.robots_txt'] || `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml`);
  res.type('text/plain').send(raw.replace('Sitemap: /sitemap.xml', `Sitemap: ${base}/sitemap.xml`));
});

// Dynamic XML Sitemap
publicSsrRouter.get('/sitemap.xml', (_req, res) => {
  const xml = cache.getOrSet('seo:sitemap', 300, ['sitemap', 'pages', 'content'], () => {
    const db = getDb();
    const base = getEnv().APP_URL.replace(/\/$/, '');
    const pages = db
      .prepare("SELECT slug, custom_permalink, is_homepage, updated_at FROM pages WHERE status = 'published' AND deleted_at IS NULL")
      .all() as { slug: string; custom_permalink: string | null; is_homepage: number; updated_at: string }[];

    const posts = db
      .prepare("SELECT content_type, slug, updated_at FROM posts WHERE status = 'published' AND deleted_at IS NULL")
      .all() as { content_type: string; slug: string; updated_at: string }[];

    const typeToPrefix = new Map<string, string>(CONTENT_MODULES.map((m) => [m.type, m.slugPrefix]));
    const urls: string[] = [];

    for (const p of pages) {
      const loc = p.is_homepage ? `${base}/` : `${base}${p.custom_permalink || `/${p.slug}`}`;
      urls.push(`<url><loc>${escapeHtml(loc)}</loc><lastmod>${escapeHtml(p.updated_at)}</lastmod><changefreq>weekly</changefreq></url>`);
    }
    for (const post of posts) {
      const prefix = post.content_type === 'service' ? 'layanan-item' : typeToPrefix.get(post.content_type) || post.content_type;
      urls.push(
        `<url><loc>${escapeHtml(`${base}/${prefix}/${post.slug}`)}</loc><lastmod>${escapeHtml(post.updated_at)}</lastmod><changefreq>daily</changefreq></url>`
      );
    }
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
  });
  res.type('application/xml').send(xml);
});

// Dynamic RSS 2.0 Feed (News, Articles, Announcements & Events)
publicSsrRouter.get('/rss.xml', (_req, res) => {
  const xml = cache.getOrSet('seo:rss', 300, ['content', 'settings'], () => {
    const db = getDb();
    const settings = getAllSettings({ publicOnly: true });
    const base = getEnv().APP_URL.replace(/\/$/, '');
    const siteName = String(settings['site.name'] || 'SitusKampus');
    const siteDesc = String(settings['site.tagline'] || 'Portal Informasi & Publikasi Resmi');
    const typeToPrefix = new Map<string, string>(CONTENT_MODULES.map((m) => [m.type, m.slugPrefix]));

    const posts = db
      .prepare(
        `SELECT content_type, title, slug, excerpt, published_at, updated_at
         FROM posts
         WHERE status = 'published' AND deleted_at IS NULL
           AND content_type IN ('news', 'article', 'announcement', 'event')
           AND (scheduled_at IS NULL OR scheduled_at <= ?)
         ORDER BY COALESCE(published_at, updated_at) DESC
         LIMIT 30`
      )
      .all(nowIso()) as {
      content_type: string;
      title: string;
      slug: string;
      excerpt: string | null;
      published_at: string | null;
      updated_at: string;
    }[];

    const itemsXml = posts
      .map((p) => {
        const prefix = typeToPrefix.get(p.content_type) || p.content_type;
        const link = `${base}/${prefix}/${p.slug}`;
        const pubDate = new Date(p.published_at || p.updated_at).toUTCString();
        return `  <item>
    <title>${escapeHtml(p.title)}</title>
    <link>${escapeHtml(link)}</link>
    <guid>${escapeHtml(link)}</guid>
    <pubDate>${escapeHtml(pubDate)}</pubDate>
    <description>${escapeHtml(p.excerpt || p.title)}</description>
  </item>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>${escapeHtml(siteName)}</title>
  <link>${escapeHtml(base)}</link>
  <description>${escapeHtml(siteDesc)}</description>
  <language>id</language>
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
</channel>
</rss>`;
  });
  res.type('application/rss+xml').send(xml);
});

// Global Site Search Page (/cari & /search)
publicSsrRouter.get(['/cari', '/search'], (req, res) => {
  const lang = (req.query.lang as string) || getDefaultLanguageCode();
  const q = String(req.query.q || '').trim();
  const activeType = String(req.query.type || 'all').trim();
  const userRoles = req.auth?.user.roles || [];

  const searchRes = globalSiteSearch(q, { type: activeType, limit: 40 });
  const filterEntries: { key: string; label: string; count: number }[] = [
    { key: 'all', label: 'Semua', count: searchRes.counts.all || 0 },
  ];
  if (searchRes.counts.page) {
    filterEntries.push({ key: 'page', label: 'Halaman', count: searchRes.counts.page });
  }
  for (const mod of CONTENT_MODULES) {
    if (searchRes.counts[mod.type]) {
      filterEntries.push({ key: mod.type, label: mod.label, count: searchRes.counts[mod.type] });
    }
  }

  const bodyHtml = `<section class="cms-page-banner">
    <div class="cms-container">
      ${renderBreadcrumb([{ label: 'Beranda', href: '/' }, { label: 'Pencarian Global' }])}
      <h1>Pencarian Global</h1>
      <p>Cari halaman, berita, artikel, layanan, dokumen, agenda, FAQ, dan seluruh publikasi website dalam satu tempat.</p>
    </div>
  </section>
  <section class="cms-section">
    <div class="cms-container">
      <form method="GET" action="/cari" class="cms-search-bar cms-search-bar-lg">
        <input type="search" name="q" value="${escapeHtml(q)}" placeholder="Ketik kata kunci (mis. digital, layanan, berita, beasiswa)..." autofocus/>
        <button type="submit" class="cms-btn cms-btn-primary">Cari Sekarang</button>
      </form>
      ${
        q
          ? `<div class="cms-filter-pills">
              ${filterEntries
                .map(
                  (f) =>
                    `<a href="/cari?q=${encodeURIComponent(q)}&type=${encodeURIComponent(f.key)}" class="cms-filter-pill ${activeType === f.key ? 'is-active' : ''}">${escapeHtml(f.label)} <span>${f.count}</span></a>`
                )
                .join('')}
            </div>
            <p class="cms-search-summary">Menampilkan <strong>${searchRes.total}</strong> hasil untuk kata kunci "<strong>${escapeHtml(q)}</strong>".</p>
            ${
              searchRes.items.length
                ? `<div class="cms-search-results">
                    ${searchRes.items
                      .map(
                        (item) => `<article class="cms-card cms-search-result-card">
                          <div class="cms-card-body">
                            <div class="cms-search-meta">
                              <span class="cms-badge">${escapeHtml(item.typeLabel)}</span>
                              ${item.categoryName ? `<span class="cms-tag">${escapeHtml(item.categoryName)}</span>` : ''}
                              ${item.publishedAt ? `<time class="cms-meta-date">${escapeHtml(new Date(item.publishedAt).toLocaleDateString('id-ID'))}</time>` : ''}
                            </div>
                            <h3><a href="${escapeHtml(item.url)}">${escapeHtml(item.title)}</a></h3>
                            ${item.excerpt ? `<p>${escapeHtml(item.excerpt)}</p>` : ''}
                            <a class="cms-link" href="${escapeHtml(item.url)}">${escapeHtml(item.url)} →</a>
                          </div>
                        </article>`
                      )
                      .join('')}
                  </div>`
                : `<div class="cms-empty-box">Tidak ditemukan konten yang cocok dengan "<strong>${escapeHtml(q)}</strong>". Coba gunakan kata kunci lain yang lebih umum.</div>`
            }`
          : `<div class="cms-empty-box">Masukkan kata kunci pada kotak pencarian di atas, atau tekan <strong>Ctrl + K</strong> kapan saja dari halaman mana pun untuk membuka Pencarian Cepat.</div>`
      }
    </div>
  </section>`;

  const html = renderPublicDocument({
    title: q ? `Hasil Pencarian: ${q}` : 'Pencarian Global',
    canonicalPath: '/cari',
    seo: { noIndex: true },
    lang,
    bodyHtml,
    userRoles,
  });
  res.send(html);
});

// Human-Friendly HTML Sitemap Page (/peta-situs & /sitemap)
publicSsrRouter.get(['/peta-situs', '/sitemap'], (req, res) => {
  const lang = (req.query.lang as string) || getDefaultLanguageCode();
  const userRoles = req.auth?.user.roles || [];
  const data = getHtmlSitemapData();

  const bodyHtml = `<section class="cms-page-banner">
    <div class="cms-container">
      ${renderBreadcrumb([{ label: 'Beranda', href: '/' }, { label: 'Peta Situs' }])}
      <h1>Peta Situs (HTML Sitemap)</h1>
      <p>Indeks lengkap seluruh halaman dinamis, 17 modul konten publikasi, umpan RSS, dan dokumentasi resmi website.</p>
    </div>
  </section>
  <section class="cms-section">
    <div class="cms-container">
      <div class="cms-sitemap-top-grid">
        <div class="cms-card">
          <div class="cms-card-body">
            <h2>Halaman Utama & CMS (${data.pages.length})</h2>
            <ul class="cms-sitemap-list">
              ${data.pages
                .map((p) => {
                  const url = p.is_homepage ? '/' : p.custom_permalink || `/${p.slug}`;
                  return `<li><a href="${escapeHtml(url)}">${escapeHtml(p.title)}</a><span>${escapeHtml(url)}</span></li>`;
                })
                .join('')}
            </ul>
          </div>
        </div>
        <div class="cms-card">
          <div class="cms-card-body">
            <h2>Utilitas, Feed & Dokumentasi</h2>
            <ul class="cms-sitemap-list">
              <li><a href="/cari">Pencarian Global Website</a><span>/cari</span></li>
              <li><a href="/rss.xml">RSS Feed Publikasi (XML)</a><span>/rss.xml</span></li>
              <li><a href="/sitemap.xml">XML Sitemap Mesin Pencari</a><span>/sitemap.xml</span></li>
              <li><a href="/robots.txt">Robots.txt Crawler Rules</a><span>/robots.txt</span></li>
              <li><a href="/manual">Buku Panduan Pengguna Live</a><span>/manual</span></li>
              <li><a href="/admin">Admin Panel CMS</a><span>/admin</span></li>
            </ul>
          </div>
        </div>
      </div>

      <h2 style="margin:2.5rem 0 1.25rem">17 Modul Konten Publikasi</h2>
      <div class="cms-grid cms-grid-3">
        ${data.modules
          .map(
            (m) => `<div class="cms-card">
              <div class="cms-card-body">
                <div class="cms-sitemap-mod-head">
                  <h3><a href="${escapeHtml(m.archiveUrl)}">${escapeHtml(m.label)}</a></h3>
                  <span class="cms-badge">${m.count} item</span>
                </div>
                ${
                  m.latest.length
                    ? `<ul class="cms-sitemap-sublist">
                        ${m.latest.map((it) => `<li><a href="${escapeHtml(it.url)}">${escapeHtml(it.title)}</a></li>`).join('')}
                      </ul>`
                    : `<p style="font-size:0.85rem;margin-bottom:0.5rem">Belum ada item dipublikasikan.</p>`
                }
                <a class="cms-link" href="${escapeHtml(m.archiveUrl)}">Buka Arsip ${escapeHtml(m.label)} →</a>
              </div>
            </div>`
          )
          .join('')}
      </div>
    </div>
  </section>`;

  const html = renderPublicDocument({
    title: 'Peta Situs',
    description: 'Indeks lengkap seluruh halaman dan modul konten website.',
    canonicalPath: '/peta-situs',
    lang,
    bodyHtml,
    userRoles,
  });
  res.send(html);
});

// Main Dynamic Public Catch-All Route
publicSsrRouter.get(['/', '/*path'], (req, res, next) => {
  // Skip API, admin, uploads, assets
  if (
    req.path.startsWith('/api/') ||
    req.path.startsWith('/admin') ||
    req.path.startsWith('/uploads/') ||
    req.path.startsWith('/assets/') ||
    req.path.startsWith('/public-static/')
  ) {
    return next();
  }

  // 1. Check Maintenance Mode (bypass if authenticated admin/editor)
  const settings = getAllSettings({ publicOnly: true });
  if (Boolean(settings['system.maintenance_mode']) && !req.auth) {
    const html = renderPublicDocument({
      title: 'Pemeliharaan Sistem',
      canonicalPath: req.path,
      lang: getDefaultLanguageCode(),
      showHeader: false,
      showFooter: false,
      bodyHtml: `<section class="cms-section"><div class="cms-container" style="text-align:center;padding:6rem 1rem"><h1>Sedang Dalam Pemeliharaan</h1><p>${escapeHtml(String(settings['system.maintenance_message'] || 'Kami akan segera kembali.'))}</p></div></section>`,
    });
    return res.status(503).send(html);
  }

  // 2. Check Active Redirects
  const redirect = findActiveRedirect(req.path);
  if (redirect) {
    return res.redirect(redirect.status_code, redirect.target_path);
  }

  const lang = (req.query.lang as string) || getDefaultLanguageCode();
  const previewToken = req.query.preview as string | undefined;
  const userRoles = req.auth?.user.roles || [];

  // 3. Try resolving Dynamic CMS Page first (homepage, slug, custom permalink, localized slug)
  const page = resolvePublicPage(req.path, { lang, previewToken });
  if (page) {
    trackPageView(req.path, 'page', page.id, req);
    const sectionsHtml = page.sections.map((sec) => renderSection(sec, lang)).join('');
    const contentBlock = page.contentHtml
      ? `<section class="cms-section"><div class="cms-container"><div class="cms-prose">${sanitizeRichHtml(page.contentHtml)}</div></div></section>`
      : '';
    const pageTitleBanner =
      !page.isHomepage && page.templateSlug !== 'landing' && page.templateSlug !== 'blank'
        ? `<section class="cms-page-banner"><div class="cms-container">${renderBreadcrumb([{ label: 'Beranda', href: '/' }, { label: page.title }])}<h1>${escapeHtml(page.title)}</h1>${page.excerpt ? `<p>${escapeHtml(page.excerpt)}</p>` : ''}</div></section>`
        : '';

    const tpl = page.templateLayout as { showHeader?: boolean; showFooter?: boolean; showSidebar?: false | 'left' | 'right' };
    const html = renderPublicDocument({
      title: page.title,
      description: page.excerpt,
      canonicalPath: page.isHomepage ? '/' : page.customPermalink || `/${page.slug}`,
      seo: page.seo,
      lang,
      bodyHtml: `${pageTitleBanner}${contentBlock}${sectionsHtml}`,
      showHeader: tpl?.showHeader !== false,
      showFooter: tpl?.showFooter !== false,
      showSidebar: tpl?.showSidebar || false,
      userRoles,
      preview: page.isPreview,
    });
    return res.send(html);
  }

  // 4. Try resolving Dynamic Content Module Archive (/berita, /artikel, ...) or Detail (/berita/:slug)
  const segments = req.path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (segments.length >= 1 && SLUG_PREFIX_TO_MODULE.has(segments[0])) {
    const mod = SLUG_PREFIX_TO_MODULE.get(segments[0])!;
    const detailPrefix = mod.type === 'service' ? 'layanan-item' : mod.slugPrefix;

    // Detail view: /:prefix/:slug
    if (segments.length === 2) {
      const post = getPublicContentBySlug(mod.type, segments[1], lang);
      if (post) {
        trackPageView(req.path, mod.type, post.id, req);
        const img = post.featuredImageWebpUrl || post.featuredImageUrl;
        const readMins = estimateReadingMinutes(post.contentHtml || post.excerpt || '');
        const fullUrl = `${getEnv().APP_URL.replace(/\/$/, '')}/${detailPrefix}/${post.slug}`;
        const shareText = encodeURIComponent(post.title);
        const shareUrl = encodeURIComponent(fullUrl);
        const related = getRelatedContent(mod.type, post.id, post.categoryId, 3);

        const bodyHtml = `<article class="cms-section">
          <div class="cms-container cms-container-sm">
            ${renderBreadcrumb([
              { label: 'Beranda', href: '/' },
              { label: mod.pluralLabel, href: `/${mod.slugPrefix}` },
              { label: post.title },
            ])}
            <header class="cms-article-header">
              ${post.categoryName ? `<a href="/${escapeHtml(mod.slugPrefix)}?category=${escapeHtml(post.categorySlug || '')}" class="cms-badge">${escapeHtml(post.categoryName)}</a>` : ''}
              <h1>${escapeHtml(post.title)}</h1>
              <div class="cms-meta-row">
                ${post.authorName ? `<span>Oleh <strong>${escapeHtml(post.authorName)}</strong></span>` : ''}
                ${post.publishedAt ? `<time>${escapeHtml(new Date(post.publishedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }))}</time>` : ''}
                <span>⏱ ${readMins} menit baca</span>
                <span>👁 ${post.viewsCount + 1} kali dibaca</span>
              </div>
            </header>
            ${img ? `<img src="${escapeHtml(sanitizeUrl(img))}" alt="${escapeHtml(post.title)}" class="cms-img-responsive cms-zoomable" loading="lazy"/>` : ''}
            ${post.excerpt ? `<p class="cms-lead">${escapeHtml(post.excerpt)}</p>` : ''}
            <div class="cms-prose">${sanitizeRichHtml(post.contentHtml)}</div>
            ${
              post.tags.length
                ? `<div class="cms-tags">${(post.tags as { name: string; slug: string }[]).map((t) => `<a class="cms-tag" href="/${escapeHtml(mod.slugPrefix)}?tag=${escapeHtml(t.slug)}">#${escapeHtml(t.name)}</a>`).join('')}</div>`
                : ''
            }
            <div class="cms-share-bar">
              <span class="cms-share-label">Bagikan:</span>
              <button type="button" class="cms-share-btn" data-copy-url="${escapeHtml(fullUrl)}">🔗 Salin Tautan</button>
              <a class="cms-share-btn" href="https://wa.me/?text=${shareText}%20${shareUrl}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
              <a class="cms-share-btn" href="https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}" target="_blank" rel="noopener noreferrer">X / Twitter</a>
              <a class="cms-share-btn" href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
              <button type="button" class="cms-share-btn" data-print-page>🖨 Cetak</button>
            </div>
            <div style="margin-top:1.25rem">
              <a href="/${escapeHtml(mod.slugPrefix)}" class="cms-link">← Kembali ke ${escapeHtml(mod.pluralLabel)}</a>
            </div>
          </div>
          ${
            related.length
              ? `<div class="cms-container" style="margin-top:3rem">
                  <h2 class="cms-related-heading">${escapeHtml(mod.pluralLabel)} Terkait</h2>
                  <div class="cms-grid cms-grid-3">
                    ${related
                      .map((rel) => {
                        const rImg = rel.featured_image_webp_url || rel.featured_image_url;
                        return `<article class="cms-card">
                          ${rImg ? `<img src="${escapeHtml(sanitizeUrl(rImg))}" alt="${escapeHtml(rel.title)}" class="cms-card-img" loading="lazy"/>` : ''}
                          <div class="cms-card-body">
                            ${rel.category_name ? `<span class="cms-badge">${escapeHtml(rel.category_name)}</span>` : ''}
                            <h3><a href="/${escapeHtml(detailPrefix)}/${escapeHtml(rel.slug)}">${escapeHtml(rel.title)}</a></h3>
                            ${rel.excerpt ? `<p>${escapeHtml(rel.excerpt)}</p>` : ''}
                            <a class="cms-link" href="/${escapeHtml(detailPrefix)}/${escapeHtml(rel.slug)}">Baca Selengkapnya →</a>
                          </div>
                        </article>`;
                      })
                      .join('')}
                  </div>
                </div>`
              : ''
          }
        </article>`;

        const html = renderPublicDocument({
          title: post.title,
          description: post.excerpt,
          canonicalPath: `/${detailPrefix}/${post.slug}`,
          seo: { ...post.seo, structuredDataType: mod.type === 'news' ? 'NewsArticle' : 'Article' },
          lang,
          bodyHtml,
          userRoles,
        });
        return res.send(html);
      }
    }

    // Archive view: /:prefix
    if (segments.length === 1) {
      const categorySlug = (req.query.category as string | undefined) || undefined;
      const tagSlug = (req.query.tag as string | undefined) || undefined;
      const q = (req.query.q as string | undefined) || undefined;
      const result = listContent({
        contentType: mod.type,
        categorySlug,
        tagSlug,
        search: q,
        page: req.query.page,
        limit: 12,
        publicOnly: true,
        lang,
      });
      const categories = listCategories(mod.type) as { id: string; name: string; slug: string }[];

      const buildArchiveUrl = (overrides: { page?: number; category?: string | null; tag?: string | null; q?: string | null }) => {
        const params = new URLSearchParams();
        const nextQ = overrides.q === undefined ? q : overrides.q;
        const nextCat = overrides.category === undefined ? categorySlug : overrides.category;
        const nextTag = overrides.tag === undefined ? tagSlug : overrides.tag;
        const nextPage = overrides.page;
        if (nextQ) params.set('q', nextQ);
        if (nextCat) params.set('category', nextCat);
        if (nextTag) params.set('tag', nextTag);
        if (nextPage && nextPage > 1) params.set('page', String(nextPage));
        const qs = params.toString();
        return `/${mod.slugPrefix}${qs ? `?${qs}` : ''}`;
      };

      const { page: curPage, totalPages } = result.pagination;
      const paginationHtml =
        totalPages > 1
          ? `<nav class="cms-pagination" aria-label="Navigasi Halaman">
              ${curPage > 1 ? `<a class="cms-page-btn" href="${escapeHtml(buildArchiveUrl({ page: curPage - 1 }))}">← Sebelumnya</a>` : `<span class="cms-page-btn is-disabled">← Sebelumnya</span>`}
              ${Array.from({ length: totalPages }, (_, i) => i + 1)
                .map(
                  (num) =>
                    `<a class="cms-page-btn ${num === curPage ? 'is-active' : ''}" href="${escapeHtml(buildArchiveUrl({ page: num }))}">${num}</a>`
                )
                .join('')}
              ${curPage < totalPages ? `<a class="cms-page-btn" href="${escapeHtml(buildArchiveUrl({ page: curPage + 1 }))}">Berikutnya →</a>` : `<span class="cms-page-btn is-disabled">Berikutnya →</span>`}
            </nav>`
          : '';

      const bodyHtml = `<section class="cms-page-banner">
        <div class="cms-container">
          ${renderBreadcrumb([{ label: 'Beranda', href: '/' }, { label: mod.pluralLabel }])}
          <h1>${escapeHtml(mod.pluralLabel)}</h1>
        </div>
      </section>
      <section class="cms-section">
        <div class="cms-container">
          <div class="cms-archive-toolbar">
            <form method="GET" class="cms-search-bar" style="margin-bottom:0">
              ${categorySlug ? `<input type="hidden" name="category" value="${escapeHtml(categorySlug)}"/>` : ''}
              <input type="search" name="q" value="${escapeHtml(String(q || ''))}" placeholder="Cari ${escapeHtml(mod.pluralLabel.toLowerCase())}..."/>
              <button type="submit" class="cms-btn cms-btn-primary cms-btn-sm">Cari</button>
            </form>
            ${
              categories.length
                ? `<div class="cms-filter-pills" style="margin:0">
                    <a href="${escapeHtml(buildArchiveUrl({ category: null, page: 1 }))}" class="cms-filter-pill ${!categorySlug ? 'is-active' : ''}">Semua</a>
                    ${categories
                      .map(
                        (cat) =>
                          `<a href="${escapeHtml(buildArchiveUrl({ category: cat.slug, page: 1 }))}" class="cms-filter-pill ${categorySlug === cat.slug ? 'is-active' : ''}">${escapeHtml(cat.name)}</a>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </div>
          ${
            tagSlug
              ? `<div style="margin-bottom:1.25rem">Filter Tag: <span class="cms-badge">#${escapeHtml(tagSlug)}</span> <a href="${escapeHtml(buildArchiveUrl({ tag: null, page: 1 }))}" class="cms-link" style="margin-left:0.5rem">Hapus Filter ×</a></div>`
              : ''
          }
          ${
            result.items.length
              ? `<div class="cms-grid cms-grid-3">
                  ${result.items
                    .map((it) => {
                      const img = it.featuredImageWebpUrl || it.featuredImageUrl;
                      return `<article class="cms-card">
                        ${img ? `<img src="${escapeHtml(sanitizeUrl(img))}" alt="${escapeHtml(it.title)}" class="cms-card-img" loading="lazy"/>` : ''}
                        <div class="cms-card-body">
                          ${it.categoryName ? `<span class="cms-badge">${escapeHtml(it.categoryName)}</span>` : ''}
                          <h3><a href="/${escapeHtml(detailPrefix)}/${escapeHtml(it.slug)}">${escapeHtml(it.title)}</a></h3>
                          <p>${escapeHtml(it.excerpt)}</p>
                          <a class="cms-link" href="/${escapeHtml(detailPrefix)}/${escapeHtml(it.slug)}">Selengkapnya →</a>
                        </div>
                      </article>`;
                    })
                    .join('')}
                </div>
                ${paginationHtml}`
              : `<p class="cms-empty">Belum ada data pada modul ${escapeHtml(mod.pluralLabel)}.</p>`
          }
        </div>
      </section>`;

      const html = renderPublicDocument({
        title: mod.pluralLabel,
        canonicalPath: `/${mod.slugPrefix}`,
        lang,
        bodyHtml,
        userRoles,
      });
      return res.send(html);
    }
  }

  // 5. Custom 404 Page (Theme & Navigation driven by DB)
  const html404 = renderPublicDocument({
    title: '404 — Halaman Tidak Ditemukan',
    canonicalPath: req.path,
    seo: { noIndex: true },
    lang,
    userRoles,
    bodyHtml: `<section class="cms-section"><div class="cms-container" style="text-align:center;padding:6rem 1rem">
      <div style="font-size:4.5rem;font-weight:800;color:var(--cms-primary)">404</div>
      <h1>Halaman Tidak Ditemukan</h1>
      <p style="color:var(--cms-muted);max-width:520px;margin:1rem auto 2rem">Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan. Anda dapat kembali ke Beranda atau mencari konten melalui Pencarian Global.</p>
      <div style="display:flex;gap:0.75rem;justify-content:center;flex-wrap:wrap">
        <a href="/" class="cms-btn cms-btn-primary">Kembali ke Beranda</a>
        <a href="/cari" class="cms-btn cms-btn-outline">Cari di Website</a>
        <a href="/peta-situs" class="cms-btn cms-btn-outline">Buka Peta Situs</a>
      </div>
    </div></section>`,
  });
  return res.status(404).send(html404);
});
