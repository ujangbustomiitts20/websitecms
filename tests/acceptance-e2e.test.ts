import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/server/app.js';
import { closeDb } from '../src/server/db/index.js';
import { seedDatabase } from '../src/server/db/seed.js';
import { cache } from '../src/server/config/cache.js';

const TEST_DB = './storage/database/test-acceptance-e2e.sqlite';

describe('M16 — End-to-End Acceptance Test (14 Skenario Wajib)', () => {
  let app: ReturnType<typeof createApp>;
  let agent: ReturnType<typeof request.agent>;
  let csrfToken = '';

  let createdPageId = '';
  let createdPageSlug = 'kampus-masa-depan';
  let headerMenuId = '';
  let createdMenuItemId = '';
  let bannerSectionId = '';
  let ctaSectionId = '';
  let createdFormId = '';
  let createdFormSlug = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_PATH = TEST_DB;
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
    cache.clear();
    seedDatabase(TEST_DB);
    app = createApp();
    agent = request.agent(app);

    // Login as Super Administrator
    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'superadmin@situskampus.ac.id',
      password: 'SuperAdmin123!',
    });
    expect(loginRes.status).toBe(200);
    csrfToken = loginRes.body.csrfToken;
    expect(csrfToken).toBeTruthy();
  });

  afterAll(() => {
    closeDb();
    for (const suffix of ['', '-wal', '-shm']) {
      if (fs.existsSync(TEST_DB + suffix)) fs.unlinkSync(TEST_DB + suffix);
    }
  });

  it('1. Admin membuat halaman baru & langsung tampil di website publik tanpa ubah source code', async () => {
    const createRes = await agent
      .post('/api/v1/pages')
      .set('x-csrf-token', csrfToken)
      .send({
        title: 'Kampus Masa Depan',
        slug: createdPageSlug,
        excerpt: 'Halaman dinamis yang dibuat langsung dari Admin Panel',
        contentHtml: '<p>Konten Awal Versi Pertama Halaman Dinamis</p>',
        status: 'published',
        seo: { metaTitle: 'Kampus Masa Depan | Portal Resmi', metaDescription: 'Deskripsi SEO dinamis' },
      });

    expect(createRes.status).toBe(201);
    createdPageId = createRes.body.id;

    // Verify immediately visible on public website SSR
    const pubRes = await request(app).get(`/${createdPageSlug}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.text).toContain('Kampus Masa Depan');
    expect(pubRes.text).toContain('Konten Awal Versi Pertama Halaman Dinamis');
    expect(pubRes.text).toContain('<title>Kampus Masa Depan | Portal Resmi</title>');
  });

  it('2 & 3. Admin membuat menu baru dan menghubungkannya dengan halaman CMS', async () => {
    const menusRes = await agent.get('/api/v1/menus');
    expect(menusRes.status).toBe(200);
    const headerMenu = menusRes.body.items.find((m: { location: string }) => m.location === 'header');
    expect(headerMenu).toBeTruthy();
    headerMenuId = headerMenu.id;

    const addItemRes = await agent
      .post(`/api/v1/menus/${headerMenuId}/items`)
      .set('x-csrf-token', csrfToken)
      .send({
        title: 'Program Masa Depan',
        linkType: 'page',
        pageId: createdPageId,
        isActive: true,
      });
    expect(addItemRes.status).toBe(201);
    const addedItem = addItemRes.body.flatItems.find((i: { title: string }) => i.title === 'Program Masa Depan');
    expect(addedItem).toBeTruthy();
    expect(addedItem.resolvedUrl).toBe(`/${createdPageSlug}`);
    createdMenuItemId = addedItem.id;

    // Verify new menu item & resolved link appear in public navigation
    const pubHome = await request(app).get('/');
    expect(pubHome.status).toBe(200);
    expect(pubHome.text).toContain('Program Masa Depan');
    expect(pubHome.text).toContain(`href="/${createdPageSlug}"`);
  });

  it('4. Admin menambahkan banner & section CTA ke halaman melalui Page Builder', async () => {
    const addBanner = await agent
      .post(`/api/v1/pages/${createdPageId}/sections`)
      .set('x-csrf-token', csrfToken)
      .send({
        componentType: 'hero_banner',
        title: 'Banner Kampus Masa Depan',
        config: {
          badge: 'Edisi Khusus',
          heading: 'BANNER_URUTAN_PERTAMA',
          description: 'Banner ditambahkan secara dinamis melalui Page Builder',
          primaryButtonLabel: 'Daftar Sekarang',
          primaryButtonUrl: '/kontak',
        },
        style: { backgroundColor: '#eff6ff', paddingTop: '3rem', paddingBottom: '3rem' },
      });
    expect(addBanner.status).toBe(201);
    bannerSectionId = addBanner.body.id;

    const addCta = await agent
      .post(`/api/v1/pages/${createdPageId}/sections`)
      .set('x-csrf-token', csrfToken)
      .send({
        componentType: 'call_to_action',
        title: 'CTA Kampus',
        config: {
          heading: 'CTA_URUTAN_KEDUA',
          description: 'Kolaborasi bersama kami',
          buttonLabel: 'Mulai',
          buttonUrl: '/kontak',
        },
      });
    expect(addCta.status).toBe(201);
    ctaSectionId = addCta.body.id;

    const pubPage = await request(app).get(`/${createdPageSlug}`);
    expect(pubPage.status).toBe(200);
    const idxBanner = pubPage.text.indexOf('BANNER_URUTAN_PERTAMA');
    const idxCta = pubPage.text.indexOf('CTA_URUTAN_KEDUA');
    expect(idxBanner).toBeGreaterThan(-1);
    expect(idxCta).toBeGreaterThan(idxBanner);
  });

  it('5. Admin mengubah urutan section & urutan DOM publik langsung berubah', async () => {
    const reorderRes = await agent
      .post(`/api/v1/pages/${createdPageId}/sections/reorder`)
      .set('x-csrf-token', csrfToken)
      .send({ sectionIds: [ctaSectionId, bannerSectionId] });
    expect(reorderRes.status).toBe(200);

    const pubPage = await request(app).get(`/${createdPageSlug}`);
    expect(pubPage.status).toBe(200);
    const idxCta = pubPage.text.indexOf('CTA_URUTAN_KEDUA');
    const idxBanner = pubPage.text.indexOf('BANNER_URUTAN_PERTAMA');
    expect(idxCta).toBeGreaterThan(-1);
    expect(idxBanner).toBeGreaterThan(idxCta);
  });

  it('6. Admin mengganti warna website (Theme CSS Variables) & langsung berubah di publik', async () => {
    const themesRes = await agent.get('/api/v1/themes');
    const activeTheme = themesRes.body.active;

    const updRes = await agent
      .put(`/api/v1/themes/${activeTheme.id}`)
      .set('x-csrf-token', csrfToken)
      .send({
        tokens: { primaryColor: '#059669', accentColor: '#e11d48' },
      });
    expect(updRes.status).toBe(200);

    const pubHome = await request(app).get('/');
    expect(pubHome.status).toBe(200);
    expect(pubHome.text).toContain('--cms-primary: #059669;');
    expect(pubHome.text).toContain('--cms-accent: #e11d48;');
  });

  it('7. Admin mengunggah & mengganti logo website (termasuk konversi WebP) & tampil di header publik', async () => {
    const pngBuffer = await sharp({
      create: { width: 120, height: 40, channels: 4, background: { r: 29, g: 78, b: 216, alpha: 1 } },
    })
      .png()
      .toBuffer();

    const uploadRes = await agent
      .post('/api/v1/media/upload')
      .set('x-csrf-token', csrfToken)
      .attach('files', pngBuffer, { filename: 'logo-baru-kampus.png', contentType: 'image/png' });

    expect(uploadRes.status).toBe(201);
    const mediaItem = uploadRes.body.items[0];
    expect(mediaItem.url).toMatch(/^\/uploads\/logo-baru-kampus-/);
    expect(mediaItem.webp_url).toMatch(/\.webp$/);

    const setLogoRes = await agent
      .put('/api/v1/settings')
      .set('x-csrf-token', csrfToken)
      .send({ 'site.logo_url': mediaItem.webp_url });
    expect(setLogoRes.status).toBe(200);

    const pubHome = await request(app).get('/');
    expect(pubHome.status).toBe(200);
    expect(pubHome.text).toContain(`src="${mediaItem.webp_url}"`);
  });

  it('8, 9 & 10. Admin membuat formulir, pengunjung mengirim formulir, admin menerima data & export CSV/Excel', async () => {
    // 8. Admin creates dynamic form
    const formRes = await agent
      .post('/api/v1/forms')
      .set('x-csrf-token', csrfToken)
      .send({
        name: 'Formulir Pendaftaran Beasiswa',
        slug: 'pendaftaran-beasiswa',
        fields: [
          { name: 'nama_peserta', label: 'Nama Peserta', fieldType: 'text', isRequired: true },
          { name: 'email_peserta', label: 'Email Peserta', fieldType: 'email', isRequired: true },
          { name: 'program', label: 'Program Studi', fieldType: 'dropdown', isRequired: true, options: ['Informatika', 'Sistem Informasi'] },
        ],
      });
    expect(formRes.status).toBe(201);
    createdFormId = formRes.body.id;
    createdFormSlug = formRes.body.slug;

    // Attach form to page via Page Builder
    const secRes = await agent
      .post(`/api/v1/pages/${createdPageId}/sections`)
      .set('x-csrf-token', csrfToken)
      .send({
        componentType: 'contact_form',
        title: 'Form Beasiswa',
        config: { heading: 'Daftar Beasiswa Sekarang', formSlug: createdFormSlug },
      });
    expect(secRes.status).toBe(201);

    // Verify form renders on public page
    const pubPage = await request(app).get(`/${createdPageSlug}`);
    expect(pubPage.text).toContain(`data-form-slug="${createdFormSlug}"`);
    expect(pubPage.text).toContain('Nama Peserta');

    // 9. Public visitor submits form
    const submitRes = await request(app)
      .post(`/api/v1/public/forms/${createdFormSlug}/submit`)
      .send({
        nama_peserta: 'Andi Pratama',
        email_peserta: 'andi@example.com',
        program: 'Informatika',
      });
    expect(submitRes.status).toBe(201);

    // Anti-spam honeypot rejects bot submission
    const spamRes = await request(app)
      .post(`/api/v1/public/forms/${createdFormSlug}/submit`)
      .send({
        nama_peserta: 'Bot',
        email_peserta: 'bot@spam.test',
        program: 'Informatika',
        _hp_website: 'http://spam.example',
      });
    expect(spamRes.status).toBe(400);

    // 10. Admin receives submission & exports CSV + XLSX
    const subsRes = await agent.get(`/api/v1/forms/${createdFormId}/submissions`);
    expect(subsRes.status).toBe(200);
    expect(subsRes.body.items.length).toBe(1);
    expect(subsRes.body.items[0].data.nama_peserta).toBe('Andi Pratama');

    const csvRes = await agent.get(`/api/v1/forms/${createdFormId}/submissions/export?format=csv`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('Andi Pratama');

    const xlsxRes = await agent.get(`/api/v1/forms/${createdFormId}/submissions/export?format=xlsx`);
    expect(xlsxRes.status).toBe(200);
    expect(xlsxRes.headers['content-type']).toContain('spreadsheetml');
  });

  it('11. Admin mempublikasikan artikel & langsung tampil di halaman publik dan XML Sitemap', async () => {
    const artRes = await agent
      .post('/api/v1/content')
      .set('x-csrf-token', csrfToken)
      .send({
        contentType: 'article',
        title: 'Panduan Arsitektur CMS Dinamis 2026',
        excerpt: 'Ringkasan panduan arsitektur modern tanpa hardcode.',
        contentHtml: '<p>Isi artikel lengkap terpublikasi dari Admin Panel.</p>',
        status: 'published',
      });
    expect(artRes.status).toBe(201);
    const slug = artRes.body.slug;

    const pubDetail = await request(app).get(`/artikel/${slug}`);
    expect(pubDetail.status).toBe(200);
    expect(pubDetail.text).toContain('Panduan Arsitektur CMS Dinamis 2026');
    expect(pubDetail.text).toContain('Isi artikel lengkap terpublikasi dari Admin Panel.');

    const sitemap = await request(app).get('/sitemap.xml');
    expect(sitemap.status).toBe(200);
    expect(sitemap.text).toContain(`/artikel/${slug}`);
  });

  it('12. Admin menonaktifkan menu & langsung hilang dari website publik', async () => {
    const disableRes = await agent
      .put(`/api/v1/menus/${headerMenuId}/items/${createdMenuItemId}`)
      .set('x-csrf-token', csrfToken)
      .send({ isActive: false });
    expect(disableRes.status).toBe(200);

    const pubHome = await request(app).get('/');
    expect(pubHome.status).toBe(200);
    expect(pubHome.text).not.toContain('Program Masa Depan');
  });

  it('13. Admin mengubah footer & perubahan langsung tampil di website publik', async () => {
    const footerRes = await agent
      .put('/api/v1/settings')
      .set('x-csrf-token', csrfToken)
      .send({
        'footer.copyright': '© 2026 Universitas Nusantara Baru — Updated Dinamis',
        'footer.about_text': 'Footer diperbarui secara real-time melalui CMS.',
      });
    expect(footerRes.status).toBe(200);

    const pubHome = await request(app).get('/');
    expect(pubHome.status).toBe(200);
    expect(pubHome.text).toContain('© 2026 Universitas Nusantara Baru — Updated Dinamis');
    expect(pubHome.text).toContain('Footer diperbarui secara real-time melalui CMS.');
  });

  it('14. Admin melakukan restore revisi halaman & konten publik kembali ke versi sebelumnya', async () => {
    // Update page to version 2 with new text
    await agent
      .put(`/api/v1/pages/${createdPageId}`)
      .set('x-csrf-token', csrfToken)
      .send({
        title: 'Kampus Masa Depan (Revisi Baru)',
        contentHtml: '<p>Teks Versi Terbaru Yang Akan Di-Rollback</p>',
      });

    const pubBefore = await request(app).get(`/${createdPageSlug}`);
    expect(pubBefore.text).toContain('Teks Versi Terbaru Yang Akan Di-Rollback');

    // Fetch revision v1 and restore it
    const revRes = await agent.get(`/api/v1/pages/${createdPageId}/revisions`);
    expect(revRes.status).toBe(200);
    const v1 = revRes.body.items.find((r: { version_number: number }) => r.version_number === 1);
    expect(v1).toBeTruthy();

    const restoreRes = await agent
      .post(`/api/v1/pages/${createdPageId}/revisions/${v1.id}/restore`)
      .set('x-csrf-token', csrfToken);
    expect(restoreRes.status).toBe(200);

    const pubAfter = await request(app).get(`/${createdPageSlug}`);
    expect(pubAfter.status).toBe(200);
    expect(pubAfter.text).toContain('Konten Awal Versi Pertama Halaman Dinamis');
    expect(pubAfter.text).not.toContain('Teks Versi Terbaru Yang Akan Di-Rollback');
  });
});
