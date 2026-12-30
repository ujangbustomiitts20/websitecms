import { escapeHtml, sanitizeRichHtml, sanitizeUrl } from '../utils/sanitizer.js';
import { listContent } from '../services/contentService.js';
import { getPublicFormBySlug } from '../services/formService.js';
import type { PageSectionDTO } from '../../shared/types/cms.js';

function buildStyleAttr(section: PageSectionDTO): string {
  const s = section.style || {};
  const rules: string[] = [];
  if (s.backgroundColor) rules.push(`background-color:${escapeHtml(s.backgroundColor)}`);
  if (s.backgroundImage) rules.push(`background-image:url('${escapeHtml(sanitizeUrl(s.backgroundImage))}');background-size:cover;background-position:center`);
  if (s.textColor) rules.push(`color:${escapeHtml(s.textColor)}`);
  if (s.fontFamily) rules.push(`font-family:${escapeHtml(s.fontFamily)}`);
  if (s.fontSize) rules.push(`font-size:${escapeHtml(s.fontSize)}`);
  if (s.marginTop) rules.push(`margin-top:${escapeHtml(s.marginTop)}`);
  if (s.marginBottom) rules.push(`margin-bottom:${escapeHtml(s.marginBottom)}`);
  if (s.paddingTop) rules.push(`padding-top:${escapeHtml(s.paddingTop)}`);
  if (s.paddingBottom) rules.push(`padding-bottom:${escapeHtml(s.paddingBottom)}`);
  if (s.paddingX) rules.push(`padding-left:${escapeHtml(s.paddingX)};padding-right:${escapeHtml(s.paddingX)}`);
  if (s.alignment) rules.push(`text-align:${escapeHtml(s.alignment)}`);
  if (s.borderWidth) rules.push(`border-width:${escapeHtml(s.borderWidth)};border-style:solid`);
  if (s.borderColor) rules.push(`border-color:${escapeHtml(s.borderColor)}`);
  if (s.borderRadius) rules.push(`border-radius:${escapeHtml(s.borderRadius)}`);
  return rules.length ? ` style="${rules.join(';')}"` : '';
}

function buildVisibilityClasses(section: PageSectionDTO): string {
  const v = section.visibility || { desktop: true, tablet: true, mobile: true };
  const cls = ['cms-section'];
  if (v.desktop === false) cls.push('cms-hide-desktop');
  if (v.tablet === false) cls.push('cms-hide-tablet');
  if (v.mobile === false) cls.push('cms-hide-mobile');
  if (section.style?.animation && section.style.animation !== 'none') {
    cls.push(`cms-anim-${section.style.animation}`);
  }
  return cls.join(' ');
}

function containerClass(section: PageSectionDTO): string {
  const sz = section.style?.size;
  if (sz === 'full') return 'cms-container-full';
  if (sz === 'sm') return 'cms-container cms-container-sm';
  if (sz === 'lg') return 'cms-container cms-container-lg';
  return 'cms-container';
}

function sectionHeader(cfg: Record<string, unknown>): string {
  const heading = String(cfg.heading || '').trim();
  const desc = String(cfg.description || '').trim();
  if (!heading && !desc) return '';
  return `<div class="cms-section-header">
    ${heading ? `<h2 class="cms-section-title">${escapeHtml(heading)}</h2>` : ''}
    ${desc ? `<p class="cms-section-desc">${escapeHtml(desc)}</p>` : ''}
  </div>`;
}

function fetchDynamicItems(section: PageSectionDTO, fallbackType: string, lang: string) {
  if (section.dataSource?.mode !== 'dynamic') return null;
  const contentType = section.dataSource.contentType || fallbackType;
  const res = listContent({
    contentType,
    categorySlug: section.dataSource.categorySlug,
    featuredOnly: section.dataSource.featuredOnly,
    sortBy: section.dataSource.sortBy || 'published_at',
    limit: section.dataSource.limit || 6,
    publicOnly: true,
    lang,
  });
  return res.items;
}

function renderDynamicFormHtml(formSlug: string): string {
  const form = getPublicFormBySlug(formSlug);
  if (!form) {
    return `<div class="cms-alert">Formulir <code>${escapeHtml(formSlug)}</code> tidak ditemukan atau tidak aktif.</div>`;
  }

  const fieldsHtml = form.fields
    .map((f) => {
      const reqAttr = f.isRequired ? ' required' : '';
      const cond = f.conditional as { field?: string; operator?: string; value?: string };
      const condAttrs = cond?.field
        ? ` data-cond-field="${escapeHtml(cond.field)}" data-cond-op="${escapeHtml(cond.operator || 'equals')}" data-cond-val="${escapeHtml(cond.value || '')}"`
        : '';
      const idAttr = `field-${escapeHtml(form.slug)}-${escapeHtml(f.name)}`;
      let control = '';

      switch (f.fieldType) {
        case 'textarea':
          control = `<textarea id="${idAttr}" name="${escapeHtml(f.name)}" rows="4" placeholder="${escapeHtml(f.placeholder)}" class="cms-input"${reqAttr}>${escapeHtml(f.defaultValue)}</textarea>`;
          break;
        case 'dropdown':
          control = `<select id="${idAttr}" name="${escapeHtml(f.name)}" class="cms-input"${reqAttr}>
            <option value="">${escapeHtml(f.placeholder || '-- Pilih --')}</option>
            ${f.options.map((opt) => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('')}
          </select>`;
          break;
        case 'radio':
          control = `<div class="cms-choice-group">${f.options
            .map(
              (opt) =>
                `<label class="cms-choice"><input type="radio" name="${escapeHtml(f.name)}" value="${escapeHtml(opt)}"${reqAttr}/> <span>${escapeHtml(opt)}</span></label>`
            )
            .join('')}</div>`;
          break;
        case 'checkbox':
          control = `<div class="cms-choice-group">${
            f.options.length
              ? f.options
                  .map(
                    (opt) =>
                      `<label class="cms-choice"><input type="checkbox" name="${escapeHtml(f.name)}" value="${escapeHtml(opt)}"/> <span>${escapeHtml(opt)}</span></label>`
                  )
                  .join('')
              : `<label class="cms-choice"><input type="checkbox" name="${escapeHtml(f.name)}" value="Ya"${reqAttr}/> <span>${escapeHtml(f.label)}</span></label>`
          }</div>`;
          break;
        case 'file':
          control = `<input id="${idAttr}" type="file" name="${escapeHtml(f.name)}" class="cms-input"${reqAttr}/>`;
          break;
        default: {
          const inputType = f.fieldType === 'phone' ? 'tel' : f.fieldType;
          control = `<input id="${idAttr}" type="${escapeHtml(inputType)}" name="${escapeHtml(f.name)}" value="${escapeHtml(f.defaultValue)}" placeholder="${escapeHtml(f.placeholder)}" class="cms-input"${reqAttr}/>`;
        }
      }

      return `<div class="cms-form-group"${condAttrs}>
        <label for="${idAttr}" class="cms-label">${escapeHtml(f.label)}${f.isRequired ? ' <span class="cms-req">*</span>' : ''}</label>
        ${control}
        ${f.helpText ? `<small class="cms-help">${escapeHtml(f.helpText)}</small>` : ''}
      </div>`;
    })
    .join('');

  return `<form class="cms-dynamic-form" data-form-slug="${escapeHtml(form.slug)}" action="/api/v1/public/forms/${escapeHtml(form.slug)}/submit" method="POST" enctype="multipart/form-data">
    <div style="position:absolute;left:-9999px" aria-hidden="true">
      <input type="text" name="_hp_website" tabindex="-1" autocomplete="off" />
    </div>
    ${fieldsHtml}
    <div class="cms-form-status" role="status" aria-live="polite"></div>
    <button type="submit" class="cms-btn cms-btn-primary">${escapeHtml(String(form.settings.submitLabel || 'Kirim'))}</button>
  </form>`;
}

export function renderSection(section: PageSectionDTO, lang: string): string {
  const cfg = section.config || {};
  const styleAttr = buildStyleAttr(section);
  const cls = buildVisibilityClasses(section);
  const cont = containerClass(section);
  let inner = '';

  switch (section.componentType) {
    case 'hero_banner': {
      const dyn = fetchDynamicItems(section, 'banner', lang);
      const first = dyn?.[0];
      const badge = String(cfg.badge || '');
      const heading = first ? first.title : String(cfg.heading || section.title);
      const desc = first ? first.excerpt : String(cfg.description || '');
      const primaryLabel = String((first?.metadata?.ctaLabel as string) || cfg.primaryButtonLabel || '');
      const primaryUrl = sanitizeUrl(String((first?.metadata?.ctaUrl as string) || cfg.primaryButtonUrl || ''));
      const secondaryLabel = String(cfg.secondaryButtonLabel || '');
      const secondaryUrl = sanitizeUrl(String(cfg.secondaryButtonUrl || ''));
      const imageUrl = String((first?.featuredImageWebpUrl || first?.featuredImageUrl || first?.metadata?.imageUrl || cfg.imageUrl) || '');

      inner = `<div class="cms-hero ${imageUrl ? 'cms-hero-has-img' : ''}">
        <div class="${cont}">
          <div class="cms-hero-inner">
            ${badge ? `<span class="cms-badge">${escapeHtml(badge)}</span>` : ''}
            <h1 class="cms-hero-title">${escapeHtml(heading)}</h1>
            ${desc ? `<p class="cms-hero-desc">${escapeHtml(desc)}</p>` : ''}
            <div class="cms-hero-actions">
              ${primaryLabel ? `<a href="${escapeHtml(primaryUrl)}" class="cms-btn cms-btn-primary">${escapeHtml(primaryLabel)}</a>` : ''}
              ${secondaryLabel ? `<a href="${escapeHtml(secondaryUrl)}" class="cms-btn cms-btn-outline">${escapeHtml(secondaryLabel)}</a>` : ''}
            </div>
            ${imageUrl ? `<div class="cms-hero-media"><img src="${escapeHtml(sanitizeUrl(imageUrl))}" alt="${escapeHtml(heading)}" loading="lazy"/></div>` : ''}
          </div>
        </div>
      </div>`;
      break;
    }

    case 'image_slider': {
      const dyn = fetchDynamicItems(section, 'banner', lang);
      const slides = dyn?.length
        ? dyn.map((d) => ({
            title: d.title,
            subtitle: d.excerpt,
            imageUrl: d.featuredImageWebpUrl || d.featuredImageUrl || (d.metadata.imageUrl as string) || '',
            ctaLabel: (d.metadata.ctaLabel as string) || '',
            ctaUrl: (d.metadata.ctaUrl as string) || '',
          }))
        : ((cfg.slides as Record<string, string>[]) || []);

      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-slider" data-autoplay="${cfg.autoplay !== false}" data-interval="${Number(cfg.intervalMs || 5000)}">
          <div class="cms-slider-track">
            ${slides
              .map(
                (sl, idx) => `<div class="cms-slide ${idx === 0 ? 'is-active' : ''}">
                  ${sl.imageUrl ? `<img src="${escapeHtml(sanitizeUrl(sl.imageUrl))}" alt="${escapeHtml(sl.title || '')}" loading="lazy"/>` : ''}
                  <div class="cms-slide-caption">
                    ${sl.title ? `<h3>${escapeHtml(sl.title)}</h3>` : ''}
                    ${sl.subtitle ? `<p>${escapeHtml(sl.subtitle)}</p>` : ''}
                    ${sl.ctaLabel ? `<a class="cms-btn cms-btn-primary" href="${escapeHtml(sanitizeUrl(sl.ctaUrl))}">${escapeHtml(sl.ctaLabel)}</a>` : ''}
                  </div>
                </div>`
              )
              .join('')}
          </div>
          ${slides.length > 1 ? `<button type="button" class="cms-slider-prev" aria-label="Slide sebelumnya">‹</button><button type="button" class="cms-slider-next" aria-label="Slide berikutnya">›</button>` : ''}
        </div>
      </div>`;
      break;
    }

    case 'text_editor': {
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-prose">${sanitizeRichHtml(String(cfg.html || ''))}</div>
      </div>`;
      break;
    }

    case 'image': {
      const url = sanitizeUrl(String(cfg.imageUrl || ''));
      const alt = String(cfg.altText || cfg.heading || 'Gambar');
      const caption = String(cfg.caption || '');
      const linkUrl = String(cfg.linkUrl || '');
      const imgTag = url !== '#' ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" loading="lazy" class="cms-img-responsive"/>` : '<div class="cms-placeholder-img">Gambar belum dipilih</div>';
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <figure class="cms-figure">
          ${linkUrl ? `<a href="${escapeHtml(sanitizeUrl(linkUrl))}">${imgTag}</a>` : imgTag}
          ${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}
        </figure>
      </div>`;
      break;
    }

    case 'video': {
      const dyn = fetchDynamicItems(section, 'video_gallery', lang);
      const videoUrl = String(dyn?.[0]?.metadata?.videoUrl || cfg.videoUrl || '');
      const isEmbed = /youtube\.com|youtu\.be|vimeo\.com/i.test(videoUrl);
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-video-wrap">
          ${
            videoUrl
              ? isEmbed
                ? `<iframe src="${escapeHtml(sanitizeUrl(videoUrl))}" title="${escapeHtml(String(cfg.heading || 'Video'))}" loading="lazy" allowfullscreen></iframe>`
                : `<video controls poster="${escapeHtml(sanitizeUrl(String(cfg.posterUrl || '')))}"><source src="${escapeHtml(sanitizeUrl(videoUrl))}"/></video>`
              : '<div class="cms-placeholder-img">URL Video belum dikonfigurasi</div>'
          }
        </div>
      </div>`;
      break;
    }

    case 'button': {
      const variant = String(cfg.variant || 'primary');
      const target = cfg.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <a href="${escapeHtml(sanitizeUrl(String(cfg.url || '/')))}" class="cms-btn cms-btn-${escapeHtml(variant)}"${target}>${escapeHtml(String(cfg.label || 'Tombol'))}</a>
      </div>`;
      break;
    }

    case 'card': {
      const items = (cfg.items as Record<string, string>[]) || [];
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-grid cms-grid-3">
          ${items
            .map(
              (item) => `<article class="cms-card">
                ${item.imageUrl ? `<img src="${escapeHtml(sanitizeUrl(item.imageUrl))}" alt="${escapeHtml(item.title || '')}" loading="lazy" class="cms-card-img"/>` : ''}
                <div class="cms-card-body">
                  <h3>${escapeHtml(item.title || '')}</h3>
                  <p>${escapeHtml(item.description || '')}</p>
                  ${item.linkUrl ? `<a class="cms-link" href="${escapeHtml(sanitizeUrl(item.linkUrl))}">${escapeHtml(item.linkLabel || 'Selengkapnya')} →</a>` : ''}
                </div>
              </article>`
            )
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'grid_layout': {
      const cols = Math.min(4, Math.max(2, Number(cfg.columns || 3)));
      const items = (cfg.items as Record<string, string>[]) || [];
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-grid cms-grid-${cols}">
          ${items
            .map(
              (it) => `<div class="cms-card"><div class="cms-card-body"><h3>${escapeHtml(it.title || '')}</h3><p>${escapeHtml(it.content || it.description || '')}</p></div></div>`
            )
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'two_column_layout': {
      const rightImg = String(cfg.rightImageUrl || '');
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-grid cms-grid-2">
          <div class="cms-col-box">
            ${cfg.leftTitle ? `<h3>${escapeHtml(String(cfg.leftTitle))}</h3>` : ''}
            <div class="cms-prose">${sanitizeRichHtml(String(cfg.leftHtml || ''))}</div>
          </div>
          <div class="cms-col-box">
            ${rightImg ? `<img src="${escapeHtml(sanitizeUrl(rightImg))}" alt="${escapeHtml(String(cfg.rightTitle || ''))}" loading="lazy" class="cms-img-responsive"/>` : ''}
            ${cfg.rightTitle ? `<h3>${escapeHtml(String(cfg.rightTitle))}</h3>` : ''}
            <div class="cms-prose">${sanitizeRichHtml(String(cfg.rightHtml || ''))}</div>
          </div>
        </div>
      </div>`;
      break;
    }

    case 'three_column_layout': {
      const cols = (cfg.columns as { title?: string; html?: string }[]) || [];
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-grid cms-grid-3">
          ${cols
            .map(
              (c) => `<div class="cms-card"><div class="cms-card-body"><h3>${escapeHtml(c.title || '')}</h3><div class="cms-prose">${sanitizeRichHtml(c.html || '')}</div></div></div>`
            )
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'product_list':
    case 'service_list':
    case 'news_list': {
      const typeMap: Record<string, { type: string; prefix: string }> = {
        product_list: { type: 'product', prefix: 'produk' },
        service_list: { type: 'service', prefix: 'layanan-item' },
        news_list: { type: 'news', prefix: 'berita' },
      };
      const meta = typeMap[section.componentType];
      const dyn = fetchDynamicItems(section, meta.type, lang);
      const items: Record<string, unknown>[] = (dyn as Record<string, unknown>[] | null) || ((cfg.items as Record<string, unknown>[]) || []);
      const cols = Math.min(4, Math.max(2, Number(cfg.columns || 3)));

      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-grid cms-grid-${cols}">
          ${items
            .map((it) => {
              const title = String(it.title || '');
              const excerpt = String(it.excerpt || it.description || '');
              const slug = String(it.slug || '');
              const img = String(it.featuredImageWebpUrl || it.featuredImageUrl || it.imageUrl || '');
              const dateStr = it.publishedAt ? new Date(String(it.publishedAt)).toLocaleDateString('id-ID') : '';
              const detailUrl = slug ? `/${meta.prefix}/${slug}` : '#';
              return `<article class="cms-card">
                ${img ? `<img src="${escapeHtml(sanitizeUrl(img))}" alt="${escapeHtml(title)}" loading="lazy" class="cms-card-img"/>` : ''}
                <div class="cms-card-body">
                  ${dateStr ? `<time class="cms-meta-date">${escapeHtml(dateStr)}</time>` : ''}
                  <h3><a href="${escapeHtml(detailUrl)}">${escapeHtml(title)}</a></h3>
                  <p>${escapeHtml(excerpt)}</p>
                  <a class="cms-link" href="${escapeHtml(detailUrl)}">Selengkapnya →</a>
                </div>
              </article>`;
            })
            .join('')}
        </div>
        ${cfg.viewAllUrl ? `<div class="cms-section-footer"><a class="cms-btn cms-btn-outline" href="${escapeHtml(sanitizeUrl(String(cfg.viewAllUrl)))}">Lihat Semua</a></div>` : ''}
      </div>`;
      break;
    }

    case 'gallery': {
      const dyn = fetchDynamicItems(section, 'photo_gallery', lang);
      const items: Record<string, unknown>[] = (dyn as Record<string, unknown>[] | null) || ((cfg.items as Record<string, unknown>[]) || []);
      const cols = Math.min(4, Math.max(2, Number(cfg.columns || 3)));
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-grid cms-grid-${cols}">
          ${items
            .map((it) => {
              const img = String(it.featuredImageWebpUrl || it.featuredImageUrl || (it.metadata as Record<string, string>)?.imageUrl || it.imageUrl || '');
              return `<figure class="cms-gallery-item cms-card">
                ${img ? `<img src="${escapeHtml(sanitizeUrl(img))}" alt="${escapeHtml(String(it.title || ''))}" loading="lazy" class="cms-card-img"/>` : `<div class="cms-placeholder-img">${escapeHtml(String(it.title || 'Galeri'))}</div>`}
                <figcaption class="cms-card-body"><strong>${escapeHtml(String(it.title || ''))}</strong><p>${escapeHtml(String(it.excerpt || ''))}</p></figcaption>
              </figure>`;
            })
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'testimonial': {
      const dyn = fetchDynamicItems(section, 'testimonial', lang);
      const items: Record<string, unknown>[] = (dyn as Record<string, unknown>[] | null) || ((cfg.items as Record<string, unknown>[]) || []);
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-grid cms-grid-3">
          ${items
            .map((it) => {
              const meta = (it.metadata as Record<string, string>) || {};
              return `<blockquote class="cms-card cms-testimonial">
                <p class="cms-quote">“${escapeHtml(String(it.excerpt || it.quote || ''))}”</p>
                <footer>
                  <strong>${escapeHtml(String(it.title || it.author || ''))}</strong>
                  ${meta.role || meta.organization ? `<span>${escapeHtml([meta.role, meta.organization].filter(Boolean).join(' — '))}</span>` : ''}
                </footer>
              </blockquote>`;
            })
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'faq_accordion': {
      const dyn = fetchDynamicItems(section, 'faq', lang);
      const items = dyn?.length
        ? dyn.map((d) => ({ question: d.title, answerHtml: d.contentHtml || `<p>${escapeHtml(d.excerpt)}</p>` }))
        : ((cfg.items as { question: string; answer: string }[]) || []).map((x) => ({
            question: x.question,
            answerHtml: `<p>${escapeHtml(x.answer)}</p>`,
          }));
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-accordion">
          ${items
            .map(
              (f) => `<details class="cms-accordion-item">
                <summary>${escapeHtml(f.question)}</summary>
                <div class="cms-accordion-body cms-prose">${sanitizeRichHtml(f.answerHtml)}</div>
              </details>`
            )
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'counter_stats': {
      const stats = (cfg.stats as { value: string; suffix?: string; label: string }[]) || [];
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-grid cms-grid-4">
          ${stats
            .map(
              (st) => `<div class="cms-stat-card">
                <div class="cms-stat-value">${escapeHtml(String(st.value || '0'))}${escapeHtml(String(st.suffix || ''))}</div>
                <div class="cms-stat-label">${escapeHtml(String(st.label || ''))}</div>
              </div>`
            )
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'timeline': {
      const items = (cfg.items as { year: string; title: string; description: string }[]) || [];
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <ol class="cms-timeline">
          ${items
            .map(
              (it) => `<li class="cms-timeline-item">
                <span class="cms-timeline-year">${escapeHtml(it.year || '')}</span>
                <div class="cms-timeline-content"><h3>${escapeHtml(it.title || '')}</h3><p>${escapeHtml(it.description || '')}</p></div>
              </li>`
            )
            .join('')}
        </ol>
      </div>`;
      break;
    }

    case 'organization_structure': {
      const dyn = fetchDynamicItems(section, 'org_structure', lang);
      const nodes = dyn || ((cfg.nodes as Record<string, unknown>[]) || []);
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-org-grid">
          ${nodes
            .map((n) => {
              const meta = (n.metadata as Record<string, unknown>) || {};
              return `<div class="cms-org-node cms-org-level-${Number(meta.level || 1)}">
                <span class="cms-badge">${escapeHtml(String(meta.position || 'Unit'))}</span>
                <h3>${escapeHtml(String(n.title || ''))}</h3>
                <p>${escapeHtml(String(n.excerpt || ''))}</p>
              </div>`;
            })
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'team_member': {
      const dyn = fetchDynamicItems(section, 'management_profile', lang);
      const members: Record<string, unknown>[] = (dyn as Record<string, unknown>[] | null) || ((cfg.members as Record<string, unknown>[]) || []);
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-grid cms-grid-3">
          ${members
            .map((m) => {
              const meta = (m.metadata as Record<string, string>) || {};
              const img = String(m.featuredImageWebpUrl || m.featuredImageUrl || meta.photoUrl || '');
              return `<article class="cms-card cms-team-card">
                ${img ? `<img src="${escapeHtml(sanitizeUrl(img))}" alt="${escapeHtml(String(m.title || ''))}" loading="lazy" class="cms-team-avatar"/>` : `<div class="cms-team-initials">${escapeHtml(String(m.title || 'T').slice(0, 2).toUpperCase())}</div>`}
                <div class="cms-card-body">
                  <h3>${escapeHtml(String(m.title || m.name || ''))}</h3>
                  ${meta.position ? `<p class="cms-team-role">${escapeHtml(meta.position)}</p>` : ''}
                  <p>${escapeHtml(String(m.excerpt || ''))}</p>
                </div>
              </article>`;
            })
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'client_partner_logo': {
      const dyn = fetchDynamicItems(section, 'partner', lang);
      const logos = dyn || ((cfg.logos as Record<string, unknown>[]) || []);
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-partner-strip">
          ${logos
            .map((l) => {
              const meta = (l.metadata as Record<string, string>) || {};
              const img = String(l.featuredImageWebpUrl || l.featuredImageUrl || meta.logoUrl || '');
              return `<div class="cms-partner-item">
                ${img ? `<img src="${escapeHtml(sanitizeUrl(img))}" alt="${escapeHtml(String(l.title || ''))}" loading="lazy"/>` : `<span>${escapeHtml(String(l.title || ''))}</span>`}
              </div>`;
            })
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'call_to_action': {
      inner = `<div class="${cont}">
        <div class="cms-cta-box">
          <h2>${escapeHtml(String(cfg.heading || ''))}</h2>
          ${cfg.description ? `<p>${escapeHtml(String(cfg.description))}</p>` : ''}
          ${cfg.buttonLabel ? `<a href="${escapeHtml(sanitizeUrl(String(cfg.buttonUrl || '/kontak')))}" class="cms-btn cms-btn-accent">${escapeHtml(String(cfg.buttonLabel))}</a>` : ''}
        </div>
      </div>`;
      break;
    }

    case 'contact_form': {
      const formSlug = String(cfg.formSlug || 'kontak-kami');
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-form-card">
          ${renderDynamicFormHtml(formSlug)}
        </div>
      </div>`;
      break;
    }

    case 'maps': {
      const embedUrl = sanitizeUrl(String(cfg.embedUrl || ''));
      const height = Math.min(800, Math.max(200, Number(cfg.height || 380)));
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-map-wrap">
          ${embedUrl !== '#' ? `<iframe src="${escapeHtml(embedUrl)}" width="100%" height="${height}" style="border:0;border-radius:var(--cms-radius)" loading="lazy" title="${escapeHtml(String(cfg.heading || 'Peta'))}"></iframe>` : ''}
        </div>
      </div>`;
      break;
    }

    case 'document_download': {
      const dyn = fetchDynamicItems(section, 'document', lang);
      const docs: Record<string, unknown>[] = (dyn as Record<string, unknown>[] | null) || ((cfg.documents as Record<string, unknown>[]) || []);
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-doc-list">
          ${docs
            .map((d) => {
              const meta = (d.metadata as Record<string, string>) || {};
              const url = sanitizeUrl(String(meta.fileUrl || d.fileUrl || '#'));
              return `<div class="cms-doc-item">
                <div>
                  <h3>${escapeHtml(String(d.title || ''))}</h3>
                  <p>${escapeHtml(String(d.excerpt || ''))}</p>
                  ${meta.documentNumber || meta.fileSize ? `<small>${escapeHtml([meta.documentNumber, meta.fileType, meta.fileSize].filter(Boolean).join(' • '))}</small>` : ''}
                </div>
                <a class="cms-btn cms-btn-outline" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Unduh</a>
              </div>`;
            })
            .join('')}
        </div>
      </div>`;
      break;
    }

    case 'tabs': {
      const tabs = (cfg.tabs as { label: string; contentHtml: string }[]) || [];
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-tabs">
          <div class="cms-tab-list" role="tablist">
            ${tabs.map((t, i) => `<button type="button" role="tab" class="cms-tab-btn ${i === 0 ? 'is-active' : ''}" data-tab-idx="${i}">${escapeHtml(t.label)}</button>`).join('')}
          </div>
          ${tabs.map((t, i) => `<div role="tabpanel" class="cms-tab-panel ${i === 0 ? 'is-active' : ''}" data-tab-panel="${i}"><div class="cms-prose">${sanitizeRichHtml(t.contentHtml || '')}</div></div>`).join('')}
        </div>
      </div>`;
      break;
    }

    case 'divider_spacer': {
      const h = Math.min(200, Math.max(8, Number(cfg.heightPx || 32)));
      const lineStyle = String(cfg.lineStyle || 'solid');
      inner = `<div class="${cont}" style="padding:${Math.floor(h / 2)}px 0">
        ${cfg.showLine !== false ? `<hr style="border:0;border-top:1px ${escapeHtml(lineStyle)} rgba(148,163,184,0.4)"/>` : ''}
      </div>`;
      break;
    }

    default: {
      // Extensible fallback for developer-registered custom components
      inner = `<div class="${cont}">
        ${sectionHeader(cfg)}
        <div class="cms-card"><div class="cms-card-body"><h3>${escapeHtml(section.title || section.componentType)}</h3>${cfg.html ? sanitizeRichHtml(String(cfg.html)) : ''}</div></div>
      </div>`;
    }
  }

  return `<section class="${cls}" data-section-id="${escapeHtml(section.id)}" data-component="${escapeHtml(section.componentType)}"${styleAttr}>${inner}</section>`;
}
