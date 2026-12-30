import { escapeHtml, sanitizeCustomCss, sanitizeUrl } from '../utils/sanitizer.js';
import { getAllSettings } from '../services/settingsService.js';
import { buildThemeCssVariables, getActiveTheme } from '../services/themeService.js';
import { getPublicMenuByLocation } from '../services/menuService.js';
import { listLanguages, getDefaultLanguageCode } from '../services/i18nService.js';
import { getEnv } from '../config/env.js';
import type { MenuItemNode, SeoMetadata } from '../../shared/types/cms.js';

function renderMenuItems(items: MenuItemNode[], depth = 0): string {
  if (!items.length) return '';
  return `<ul class="cms-nav-list cms-nav-depth-${depth}">
    ${items
      .map((item) => {
        const hasChildren = item.children.length > 0;
        const isMega = Boolean(item.megaMenu?.enabled);
        const target = item.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<li class="cms-nav-item ${hasChildren ? 'has-children' : ''} ${isMega ? 'is-mega' : ''}">
          <a href="${escapeHtml(sanitizeUrl(item.resolvedUrl))}"${target}>${escapeHtml(item.title)}${hasChildren ? ' <span class="cms-caret">▾</span>' : ''}</a>
          ${
            hasChildren
              ? `<div class="cms-dropdown ${isMega ? 'cms-mega-panel' : ''}">
                  ${isMega && item.megaMenu?.description ? `<p class="cms-mega-desc">${escapeHtml(item.megaMenu.description)}</p>` : ''}
                  ${renderMenuItems(item.children, depth + 1)}
                </div>`
              : ''
          }
        </li>`;
      })
      .join('')}
  </ul>`;
}

export interface RenderShellOptions {
  title: string;
  description?: string;
  canonicalPath: string;
  seo?: SeoMetadata;
  lang: string;
  bodyHtml: string;
  showHeader?: boolean;
  showFooter?: boolean;
  showSidebar?: false | 'left' | 'right';
  userRoles?: string[];
  preview?: boolean;
  structuredData?: Record<string, unknown>;
}

export function renderPublicDocument(opts: RenderShellOptions): string {
  const settings = getAllSettings({ publicOnly: true });
  const theme = getActiveTheme();
  const cssVars = buildThemeCssVariables(theme);
  const customCss = sanitizeCustomCss(theme.customCss);
  const env = getEnv();

  const siteName = String(settings['site.name'] || 'CMS Portal');
  const siteTagline = String(settings['site.tagline'] || '');
  const logoUrl = String(settings['site.logo_url'] || '');
  const faviconUrl = String(settings['site.favicon_url'] || '');
  const titleSuffix = String(settings['seo.default_title_suffix'] || ` | ${siteName}`);
  const metaTitle = opts.seo?.metaTitle || `${opts.title}${titleSuffix}`;
  const metaDescription = opts.seo?.metaDescription || opts.description || String(settings['seo.default_description'] || siteTagline);
  const ogTitle = opts.seo?.ogTitle || metaTitle;
  const ogDesc = opts.seo?.ogDescription || metaDescription;
  const ogImage = opts.seo?.ogImage || String(settings['seo.og_default_image'] || logoUrl || '');
  const canonical = opts.seo?.canonicalUrl || `${env.APP_URL.replace(/\/$/, '')}${opts.canonicalPath}`;

  const headerMenu = getPublicMenuByLocation('header', { lang: opts.lang, userRoles: opts.userRoles, preview: opts.preview });
  const footerMenu = getPublicMenuByLocation('footer', { lang: opts.lang, userRoles: opts.userRoles, preview: opts.preview });
  const sidebarMenu = opts.showSidebar
    ? getPublicMenuByLocation('sidebar', { lang: opts.lang, userRoles: opts.userRoles, preview: opts.preview })
    : [];
  const mobileMenu = getPublicMenuByLocation('mobile', { lang: opts.lang, userRoles: opts.userRoles, preview: opts.preview });
  const activeMobileMenu = mobileMenu.length ? mobileMenu : headerMenu;
  const languages = listLanguages(true);
  const defaultLang = getDefaultLanguageCode();
  const activeLangObj = languages.find((l) => l.code === opts.lang) || languages[0];
  const dir = String(activeLangObj?.direction || 'ltr');

  const topbarEnabled = Boolean(settings['header.topbar_enabled']);
  const topbarText = String(settings['header.topbar_text'] || '');
  const stickyHeader = Boolean(settings['header.sticky']);
  const ctaEnabled = Boolean(settings['header.cta_enabled']);
  const ctaLabel = String(settings['header.cta_label'] || '');
  const ctaUrl = sanitizeUrl(String(settings['header.cta_url'] || '/kontak'));

  const companyAddress = String(settings['company.address'] || '');
  const companyPhone = String(settings['company.phone'] || '');
  const companyEmail = String(settings['company.email'] || '');
  const whatsappNum = String(settings['company.whatsapp'] || '').replace(/[^\d]/g, '');
  const whatsappEnabled = Boolean(settings['footer.whatsapp_enabled']) && Boolean(whatsappNum);
  const whatsappMsg = encodeURIComponent(String(settings['footer.whatsapp_message'] || 'Halo'));
  const footerCopyright = String(settings['footer.copyright'] || `© ${new Date().getFullYear()} ${siteName}`);
  const footerAbout = String(settings['footer.about_text'] || siteTagline);
  const footerColumns = (settings['footer.columns'] as { title: string; links: { label: string; url: string }[] }[]) || [];
  const newsletterEnabled = Boolean(settings['footer.newsletter_enabled']);
  const footerMapsEnabled = Boolean(settings['footer.maps_enabled']);
  const footerMapsUrl = sanitizeUrl(String(settings['company.maps_embed_url'] || ''));
  const socialLinks = (settings['social.links'] as Record<string, string>) || {};
  const cookieEnabled = Boolean(settings['cookie.consent_enabled']);
  const cookieMessage = String(settings['cookie.consent_message'] || '');
  const gaId = String(settings['analytics.ga_measurement_id'] || '').trim();

  const jsonLd = opts.structuredData || {
    '@context': 'https://schema.org',
    '@type': opts.seo?.structuredDataType || 'WebPage',
    name: metaTitle,
    description: metaDescription,
    url: canonical,
    publisher: {
      '@type': 'Organization',
      name: String(settings['company.name'] || siteName),
      ...(logoUrl ? { logo: logoUrl } : {}),
    },
  };

  const langSwitcher =
    languages.length > 1
      ? `<div class="cms-lang-switcher" aria-label="Pilih Bahasa">
          ${languages
            .map((l) => {
              const code = String(l.code);
              const href = code === defaultLang ? opts.canonicalPath : `${opts.canonicalPath}${opts.canonicalPath.includes('?') ? '&' : '?'}lang=${encodeURIComponent(code)}`;
              return `<a href="${escapeHtml(href)}" class="${code === opts.lang ? 'is-active' : ''}">${escapeHtml(code.toUpperCase())}</a>`;
            })
            .join('')}
        </div>`
      : '';

  const headerHtml =
    opts.showHeader === false
      ? ''
      : `${
          topbarEnabled && topbarText
            ? `<div class="cms-topbar"><div class="cms-container cms-topbar-inner"><span>${escapeHtml(topbarText)}</span><div class="cms-topbar-right">${companyPhone ? `<span>${escapeHtml(companyPhone)}</span>` : ''}${companyEmail ? `<span>${escapeHtml(companyEmail)}</span>` : ''}${langSwitcher}</div></div></div>`
            : ''
        }
      <header class="cms-header ${stickyHeader ? 'is-sticky' : ''} cms-header-${escapeHtml(theme.tokens.headerLayout)}">
        <div class="cms-container cms-header-inner">
          <a href="/" class="cms-brand">
            ${logoUrl ? `<img src="${escapeHtml(sanitizeUrl(logoUrl))}" alt="${escapeHtml(siteName)}" class="cms-logo"/>` : `<span class="cms-logo-mark">${escapeHtml(siteName.slice(0, 2).toUpperCase())}</span>`}
            <span>
              <strong class="cms-brand-name">${escapeHtml(siteName)}</strong>
              ${siteTagline ? `<small class="cms-brand-tag">${escapeHtml(siteTagline)}</small>` : ''}
            </span>
          </a>
          <nav class="cms-nav" aria-label="Navigasi Utama">
            ${renderMenuItems(headerMenu)}
          </nav>
          <div class="cms-header-actions">
            ${!topbarEnabled ? langSwitcher : ''}
            <button type="button" class="cms-icon-btn" id="cms-search-open" aria-label="Cari di website" title="Pencarian Cepat (Ctrl+K)">🔍</button>
            <div class="cms-font-controls" aria-label="Ukuran teks">
              <button type="button" class="cms-font-btn" id="cms-font-dec" title="Perkecil teks">A-</button>
              <button type="button" class="cms-font-btn" id="cms-font-inc" title="Perbesar teks">A+</button>
            </div>
            ${theme.tokens.enableDarkModeToggle ? `<button type="button" class="cms-icon-btn" id="cms-theme-toggle" aria-label="Ganti mode warna" title="Mode Terang / Gelap">◐</button>` : ''}
            ${ctaEnabled && ctaLabel ? `<a href="${escapeHtml(ctaUrl)}" class="cms-btn cms-btn-primary cms-btn-sm">${escapeHtml(ctaLabel)}</a>` : ''}
            <button type="button" class="cms-mobile-toggle" id="cms-mobile-toggle" aria-label="Buka menu">☰</button>
          </div>
        </div>
        <div class="cms-mobile-drawer" id="cms-mobile-drawer" hidden>
          ${renderMenuItems(activeMobileMenu)}
        </div>
      </header>`;

  const mainContent = opts.showSidebar
    ? `<div class="cms-container cms-with-sidebar cms-sidebar-${opts.showSidebar}">
        <aside class="cms-sidebar" aria-label="Navigasi Sidebar">${renderMenuItems(sidebarMenu)}</aside>
        <div class="cms-main-col">${opts.bodyHtml}</div>
      </div>`
    : opts.bodyHtml;

  const socialHtml = Object.entries(socialLinks)
    .filter(([, url]) => Boolean(url))
    .map(
      ([net, url]) =>
        `<a href="${escapeHtml(sanitizeUrl(url))}" target="_blank" rel="noopener noreferrer" class="cms-social-link">${escapeHtml(net)}</a>`
    )
    .join('');

  const footerHtml =
    opts.showFooter === false
      ? ''
      : `<footer class="cms-footer cms-footer-${escapeHtml(theme.tokens.footerLayout)}">
        <div class="cms-container">
          <div class="cms-footer-grid">
            <div class="cms-footer-brand">
              <strong>${escapeHtml(siteName)}</strong>
              <p>${escapeHtml(footerAbout)}</p>
              ${companyAddress ? `<p class="cms-footer-meta">📍 ${escapeHtml(companyAddress)}</p>` : ''}
              ${companyPhone ? `<p class="cms-footer-meta">☎ ${escapeHtml(companyPhone)}</p>` : ''}
              ${companyEmail ? `<p class="cms-footer-meta">✉ ${escapeHtml(companyEmail)}</p>` : ''}
              ${socialHtml ? `<div class="cms-social-row">${socialHtml}</div>` : ''}
            </div>
            ${footerColumns
              .map(
                (col) => `<div class="cms-footer-col">
                  <h4>${escapeHtml(col.title)}</h4>
                  <ul>${(col.links || []).map((lk) => `<li><a href="${escapeHtml(sanitizeUrl(lk.url))}">${escapeHtml(lk.label)}</a></li>`).join('')}</ul>
                </div>`
              )
              .join('')}
            ${
              footerMenu.length
                ? `<div class="cms-footer-col">
                    <h4>Navigasi</h4>
                    ${renderMenuItems(footerMenu)}
                  </div>`
                : ''
            }
            ${
              newsletterEnabled
                ? `<div class="cms-footer-col">
                    <h4>Buletin & Pembaruan</h4>
                    <p>Dapatkan informasi terbaru langsung ke kotak masuk Anda.</p>
                    <form class="cms-newsletter-form" action="/api/v1/public/newsletter" method="POST">
                      <input type="email" name="email" required placeholder="Email Anda..." class="cms-input"/>
                      <button type="submit" class="cms-btn cms-btn-primary cms-btn-sm">Langganan</button>
                      <div class="cms-form-status" role="status"></div>
                    </form>
                  </div>`
                : ''
            }
          </div>
          ${footerMapsEnabled && footerMapsUrl !== '#' ? `<div class="cms-footer-map"><iframe src="${escapeHtml(footerMapsUrl)}" width="100%" height="220" style="border:0;border-radius:8px" loading="lazy" title="Peta Lokasi"></iframe></div>` : ''}
          <div class="cms-footer-bottom">
            <span>${escapeHtml(footerCopyright)}</span>
            <div style="display:flex;gap:1rem;flex-wrap:wrap">
              <a href="/cari" class="cms-admin-link">Pencarian</a>
              <a href="/peta-situs" class="cms-admin-link">Peta Situs</a>
              <a href="/rss.xml" class="cms-admin-link">RSS Feed</a>
              <a href="/manual" class="cms-admin-link">Buku Panduan</a>
              <a href="/admin" class="cms-admin-link">Admin Panel</a>
            </div>
          </div>
        </div>
      </footer>`;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(opts.lang)}" dir="${escapeHtml(dir)}" data-theme="${escapeHtml(theme.tokens.defaultMode === 'dark' ? 'dark' : 'light')}">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${escapeHtml(metaTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDescription)}"/>
  ${opts.seo?.keywords ? `<meta name="keywords" content="${escapeHtml(opts.seo.keywords)}"/>` : ''}
  ${opts.seo?.noIndex ? `<meta name="robots" content="noindex,nofollow"/>` : ''}
  <link rel="canonical" href="${escapeHtml(canonical)}"/>
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(siteName)} RSS Feed" href="/rss.xml"/>
  <meta property="og:title" content="${escapeHtml(ogTitle)}"/>
  <meta property="og:description" content="${escapeHtml(ogDesc)}"/>
  <meta property="og:type" content="website"/>
  <meta property="og:url" content="${escapeHtml(canonical)}"/>
  ${ogImage ? `<meta property="og:image" content="${escapeHtml(sanitizeUrl(ogImage))}"/>` : ''}
  <meta name="twitter:card" content="summary_large_image"/>
  ${faviconUrl ? `<link rel="icon" href="${escapeHtml(sanitizeUrl(faviconUrl))}"/>` : ''}
  <style id="cms-theme-tokens">${cssVars}</style>
  <link rel="stylesheet" href="/public-static/public.css?v=3"/>
  ${customCss ? `<style id="cms-custom-css">${customCss}</style>` : ''}
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
  ${gaId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${escapeHtml(gaId)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${escapeHtml(gaId)}');</script>` : ''}
</head>
<body class="cms-btn-style-${escapeHtml(theme.tokens.buttonStyle)} cms-heading-${escapeHtml(theme.tokens.headingStyle)}">
  <div class="cms-reading-progress" id="cms-reading-progress" aria-hidden="true"></div>
  <a href="#main-content" class="cms-skip-link">Lewati ke konten utama</a>
  ${opts.preview ? `<div class="cms-preview-banner">MODE PREVIEW — Perubahan belum dipublikasikan ke publik.</div>` : ''}
  ${headerHtml}
  <main id="main-content">${mainContent}</main>
  ${footerHtml}
  <button type="button" class="cms-back-to-top" id="cms-back-to-top" hidden aria-label="Kembali ke atas" title="Kembali ke atas">↑</button>
  ${whatsappEnabled ? `<a class="cms-whatsapp-float" href="https://wa.me/${escapeHtml(whatsappNum)}?text=${whatsappMsg}" target="_blank" rel="noopener noreferrer" aria-label="Chat via WhatsApp">WhatsApp</a>` : ''}
  ${cookieEnabled && cookieMessage ? `<div class="cms-cookie-banner" id="cms-cookie-banner" hidden><p>${escapeHtml(cookieMessage)}</p><button type="button" class="cms-btn cms-btn-primary cms-btn-sm" id="cms-cookie-accept">Setuju</button></div>` : ''}
  <div class="cms-modal-backdrop" id="cms-search-modal" hidden role="dialog" aria-modal="true" aria-label="Pencarian Cepat">
    <div class="cms-search-dialog">
      <div class="cms-search-dialog-head">
        <form action="/cari" method="GET" class="cms-search-dialog-form">
          <input type="search" name="q" id="cms-quick-search-input" placeholder="Cari halaman, berita, layanan, dokumen... (Tekan Enter)" autocomplete="off"/>
          <button type="submit" class="cms-btn cms-btn-primary cms-btn-sm">Cari</button>
        </form>
        <button type="button" class="cms-icon-btn" id="cms-search-close" aria-label="Tutup pencarian">×</button>
      </div>
      <div class="cms-search-dialog-results" id="cms-quick-search-results">
        <p class="cms-search-hint">Ketik minimal 2 huruf untuk pratinjau instan, atau tekan Enter untuk melihat semua hasil di <strong>/cari</strong>.</p>
      </div>
    </div>
  </div>
  <div class="cms-lightbox" id="cms-lightbox" hidden role="dialog" aria-modal="true" aria-label="Pratinjau Gambar">
    <button type="button" class="cms-lightbox-close" id="cms-lightbox-close" aria-label="Tutup">×</button>
    <img id="cms-lightbox-img" src="" alt=""/>
    <div class="cms-lightbox-caption" id="cms-lightbox-caption"></div>
  </div>
  <script src="/public-static/public.js?v=3" defer></script>
</body>
</html>`;
}
