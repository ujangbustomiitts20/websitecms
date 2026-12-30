(function () {
  function safeGetStorage(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeSetStorage(key, value) {
    try { localStorage.setItem(key, value); } catch { /* ignore storage errors in restricted contexts */ }
  }

  // 1. Light / Dark Mode Toggle
  const root = document.documentElement;
  const savedTheme = safeGetStorage('cms_theme_mode');
  if (savedTheme === 'dark' || savedTheme === 'light') {
    root.setAttribute('data-theme', savedTheme);
  }
  const themeBtn = document.getElementById('cms-theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      safeSetStorage('cms_theme_mode', next);
    });
  }

  // 2. Mobile Menu Drawer
  const mobileBtn = document.getElementById('cms-mobile-toggle');
  const mobileDrawer = document.getElementById('cms-mobile-drawer');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      mobileDrawer.hidden = !mobileDrawer.hidden;
    });
  }

  // 3. Cookie Consent Banner
  const cookieBanner = document.getElementById('cms-cookie-banner');
  const cookieAccept = document.getElementById('cms-cookie-accept');
  if (cookieBanner) {
    if (!safeGetStorage('cms_cookie_accepted')) {
      cookieBanner.hidden = false;
    } else {
      cookieBanner.hidden = true;
      cookieBanner.style.display = 'none';
    }
  }
  if (cookieAccept && cookieBanner) {
    cookieAccept.addEventListener('click', () => {
      safeSetStorage('cms_cookie_accepted', '1');
      cookieBanner.hidden = true;
      cookieBanner.style.display = 'none';
    });
  }

  // 4. Tabs Component
  document.querySelectorAll('.cms-tabs').forEach((tabsEl) => {
    const btns = tabsEl.querySelectorAll('.cms-tab-btn');
    const panels = tabsEl.querySelectorAll('.cms-tab-panel');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = btn.getAttribute('data-tab-idx');
        btns.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-tab-idx') === idx));
        panels.forEach((p) => p.classList.toggle('is-active', p.getAttribute('data-tab-panel') === idx));
      });
    });
  });

  // 5. Image Slider
  document.querySelectorAll('.cms-slider').forEach((slider) => {
    const slides = slider.querySelectorAll('.cms-slide');
    if (slides.length <= 1) return;
    let current = 0;
    const show = (idx) => {
      current = (idx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
    };
    slider.querySelector('.cms-slider-prev')?.addEventListener('click', () => show(current - 1));
    slider.querySelector('.cms-slider-next')?.addEventListener('click', () => show(current + 1));
    if (slider.getAttribute('data-autoplay') === 'true') {
      const ms = Number(slider.getAttribute('data-interval') || 5000);
      setInterval(() => show(current + 1), Math.max(2000, ms));
    }
  });

  // 6. Dynamic Form Builder Conditional Fields & AJAX Submit
  document.querySelectorAll('.cms-dynamic-form').forEach((form) => {
    const evaluateConditions = () => {
      const fd = new FormData(form);
      form.querySelectorAll('[data-cond-field]').forEach((group) => {
        const target = group.getAttribute('data-cond-field');
        const op = group.getAttribute('data-cond-op') || 'equals';
        const expected = group.getAttribute('data-cond-val') || '';
        const actual = String(fd.get(target) || '');
        let visible = true;
        if (op === 'equals') visible = actual === expected;
        else if (op === 'not_equals') visible = actual !== expected;
        else if (op === 'contains') visible = actual.toLowerCase().includes(expected.toLowerCase());
        group.style.display = visible ? '' : 'none';
      });
    };
    form.addEventListener('input', evaluateConditions);
    form.addEventListener('change', evaluateConditions);
    evaluateConditions();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const statusEl = form.querySelector('.cms-form-status');
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      if (statusEl) {
        statusEl.textContent = 'Mengirim...';
        statusEl.className = 'cms-form-status';
      }
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal mengirim formulir');
        }
        if (statusEl) {
          statusEl.textContent = data.message || 'Berhasil dikirim!';
          statusEl.className = 'cms-form-status is-success';
        }
        form.reset();
        evaluateConditions();
      } catch (err) {
        if (statusEl) {
          statusEl.textContent = err.message || 'Terjadi kesalahan';
          statusEl.className = 'cms-form-status is-error';
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  });

  // 7. Newsletter Form AJAX Submit
  document.querySelectorAll('.cms-newsletter-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const statusEl = form.querySelector('.cms-form-status');
      const email = form.querySelector('input[name="email"]')?.value || '';
      try {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal berlangganan');
        if (statusEl) {
          statusEl.textContent = data.message || 'Berhasil berlangganan!';
          statusEl.className = 'cms-form-status is-success';
        }
        form.reset();
      } catch (err) {
        if (statusEl) {
          statusEl.textContent = err.message || 'Terjadi kesalahan';
          statusEl.className = 'cms-form-status is-error';
        }
      }
    });
  });

  // 8. Reading Progress Bar & Back-to-Top Button
  const progressBar = document.getElementById('cms-reading-progress');
  const backToTop = document.getElementById('cms-back-to-top');
  const onScroll = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) {
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      progressBar.style.width = `${pct}%`;
    }
    if (backToTop) {
      backToTop.hidden = scrollTop < 280;
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (backToTop) {
    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // 9. Accessibility Font Size Switcher (A- / A+)
  let fontScale = Number(safeGetStorage('cms_font_scale') || 100);
  const applyFontScale = (scale) => {
    fontScale = Math.min(125, Math.max(85, scale));
    root.style.fontSize = `${fontScale}%`;
    safeSetStorage('cms_font_scale', String(fontScale));
  };
  if (fontScale !== 100 && !Number.isNaN(fontScale)) applyFontScale(fontScale);
  document.getElementById('cms-font-dec')?.addEventListener('click', () => applyFontScale(fontScale - 5));
  document.getElementById('cms-font-inc')?.addEventListener('click', () => applyFontScale(fontScale + 5));

  // 10. Quick Global Search Modal (Button + Ctrl+K + Live Preview)
  const searchModal = document.getElementById('cms-search-modal');
  const searchOpen = document.getElementById('cms-search-open');
  const searchClose = document.getElementById('cms-search-close');
  const searchInput = document.getElementById('cms-quick-search-input');
  const searchResults = document.getElementById('cms-quick-search-results');

  const openSearch = () => {
    if (!searchModal) return;
    searchModal.hidden = false;
    setTimeout(() => searchInput?.focus(), 30);
  };
  const closeSearch = () => {
    if (searchModal) searchModal.hidden = true;
  };
  searchOpen?.addEventListener('click', openSearch);
  searchClose?.addEventListener('click', closeSearch);
  searchModal?.addEventListener('click', (e) => {
    if (e.target === searchModal) closeSearch();
  });

  let searchTimer = null;
  searchInput?.addEventListener('input', () => {
    const q = searchInput.value.trim();
    if (searchTimer) clearTimeout(searchTimer);
    if (q.length < 2) {
      if (searchResults) {
        searchResults.innerHTML = '<p class="cms-search-hint">Ketik minimal 2 huruf untuk pratinjau instan, atau tekan Enter untuk melihat semua hasil di <strong>/cari</strong>.</p>';
      }
      return;
    }
    searchTimer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/public/search?q=${encodeURIComponent(q)}&limit=8`);
        const data = await res.json();
        if (!searchResults) return;
        if (!data.items || !data.items.length) {
          searchResults.innerHTML = '<p class="cms-search-hint">Tidak ada hasil yang cocok.</p>';
          return;
        }
        const esc = (s) =>
          String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        searchResults.innerHTML =
          data.items
            .map(
              (it) =>
                `<a class="cms-quick-item" href="${esc(it.url)}"><span class="cms-badge">${esc(it.typeLabel)}</span><strong>${esc(it.title)}</strong><small>${esc(it.excerpt || it.url)}</small></a>`
            )
            .join('') +
          `<div style="margin-top:0.6rem;text-align:right"><a class="cms-link" href="/cari?q=${encodeURIComponent(q)}">Lihat seluruh ${data.total} hasil →</a></div>`;
      } catch {
        // ignore transient search error
      }
    }, 220);
  });

  // 11. Share Copy Link & Print Buttons
  document.querySelectorAll('[data-copy-url]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const url = btn.getAttribute('data-copy-url') || window.location.href;
      const orig = btn.textContent;
      try {
        await navigator.clipboard.writeText(url);
        btn.textContent = '✓ Tautan Tersalin!';
        setTimeout(() => { btn.textContent = orig; }, 2000);
      } catch {
        window.prompt('Salin tautan:', url);
      }
    });
  });
  document.querySelectorAll('[data-print-page]').forEach((btn) => {
    btn.addEventListener('click', () => window.print());
  });

  // 12. Image Lightbox Zoom (Gallery & Content Images)
  const lb = document.getElementById('cms-lightbox');
  const lbImg = document.getElementById('cms-lightbox-img');
  const lbCap = document.getElementById('cms-lightbox-caption');
  const closeLb = () => { if (lb) lb.hidden = true; };
  document.querySelectorAll('.cms-zoomable, .cms-card-img, .cms-prose img').forEach((img) => {
    if (img.closest('a')) return;
    img.classList.add('cms-zoomable');
    img.addEventListener('click', () => {
      if (!lb || !lbImg || !lbCap) return;
      lbImg.src = img.getAttribute('src') || '';
      lbCap.textContent = img.getAttribute('alt') || '';
      lb.hidden = false;
    });
  });
  document.getElementById('cms-lightbox-close')?.addEventListener('click', closeLb);
  lb?.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });

  // Global keyboard shortcuts (Ctrl+K for search, Escape to close modals)
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape') {
      closeSearch();
      closeLb();
    }
  });
})();
