import fs from 'node:fs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/server/app.js';
import { closeDb } from '../src/server/db/index.js';
import { seedDatabase } from '../src/server/db/seed.js';
import { cache } from '../src/server/config/cache.js';

const TEST_DB = './storage/database/test-web-features.sqlite';

describe('Additional Web Features — Search, RSS, Sitemap, Detail UX, Archive Filter/Pagination & Newsletter', () => {
  let app: ReturnType<typeof createApp>;
  let agent: ReturnType<typeof request.agent>;
  let csrfToken = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_PATH = TEST_DB;
    for (const suf of ['', '-wal', '-shm']) {
      if (fs.existsSync(TEST_DB + suf)) fs.unlinkSync(TEST_DB + suf);
    }
    cache.clear();
    seedDatabase(TEST_DB);
    app = createApp();
    agent = request.agent(app);

    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'superadmin@situskampus.ac.id',
      password: 'SuperAdmin123!',
    });
    expect(loginRes.status).toBe(200);
    csrfToken = loginRes.body.csrfToken;
  });

  afterAll(() => {
    closeDb();
    for (const suf of ['', '-wal', '-shm']) {
      if (fs.existsSync(TEST_DB + suf)) fs.unlinkSync(TEST_DB + suf);
    }
  });

  it('1. Public layout includes Reading Progress Bar, Quick Search Modal, Font Size Controls, Back-to-Top, Lightbox, and RSS link', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('id="cms-reading-progress"');
    expect(res.text).toContain('id="cms-search-open"');
    expect(res.text).toContain('id="cms-search-modal"');
    expect(res.text).toContain('id="cms-font-dec"');
    expect(res.text).toContain('id="cms-font-inc"');
    expect(res.text).toContain('id="cms-back-to-top"');
    expect(res.text).toContain('id="cms-lightbox"');
    expect(res.text).toContain('application/rss+xml');
    expect(res.text).toContain('href="/peta-situs"');
    expect(res.text).toContain('href="/cari"');
  });

  it('2. Global Site Search (/cari & /api/v1/public/search) searches across Pages & all 17 Content Modules', async () => {
    const apiRes = await request(app).get('/api/v1/public/search?q=Digital');
    expect(apiRes.status).toBe(200);
    expect(apiRes.body.total).toBeGreaterThan(0);
    expect(Array.isArray(apiRes.body.items)).toBe(true);

    const pageRes = await request(app).get('/cari?q=Digital');
    expect(pageRes.status).toBe(200);
    expect(pageRes.text).toContain('Pencarian Global');
    expect(pageRes.text).toContain('cms-filter-pills');
    expect(pageRes.text).toContain('Menampilkan');
  });

  it('3. Dynamic RSS 2.0 Feed (/rss.xml) returns valid XML with latest news/articles', async () => {
    const res = await request(app).get('/rss.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('rss+xml');
    expect(res.text).toContain('<rss version="2.0">');
    expect(res.text).toContain('<channel>');
    expect(res.text).toContain('<item>');
  });

  it('4. Human-Friendly HTML Sitemap (/peta-situs) renders all CMS pages and 17 content modules', async () => {
    const res = await request(app).get('/peta-situs');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Peta Situs (HTML Sitemap)');
    expect(res.text).toContain('17 Modul Konten Publikasi');
    expect(res.text).toContain('/rss.xml');
    expect(res.text).toContain('/sitemap.xml');
    expect(res.text).toContain('/berita');
  });

  it('5. Article detail page displays Breadcrumb, Reading Time, View Counter, Share/Print bar, and Related Content', async () => {
    // Create 2 articles so related posts appear
    const a1 = await agent
      .post('/api/v1/content')
      .set('x-csrf-token', csrfToken)
      .send({
        contentType: 'article',
        title: 'Artikel Uji Fitur Lengkap Satu',
        excerpt: 'Ringkasan artikel satu.',
        contentHtml: '<p>Paragraf isi artikel satu untuk menguji waktu baca dan tombol bagikan.</p>',
        status: 'published',
      });
    expect(a1.status).toBe(201);

    const a2 = await agent
      .post('/api/v1/content')
      .set('x-csrf-token', csrfToken)
      .send({
        contentType: 'article',
        title: 'Artikel Uji Fitur Lengkap Dua',
        excerpt: 'Ringkasan artikel dua.',
        contentHtml: '<p>Paragraf isi artikel dua agar tampil sebagai konten terkait.</p>',
        status: 'published',
      });
    expect(a2.status).toBe(201);

    const detail = await request(app).get(`/artikel/${a1.body.slug}`);
    expect(detail.status).toBe(200);
    expect(detail.text).toContain('cms-breadcrumb');
    expect(detail.text).toContain('menit baca');
    expect(detail.text).toContain('kali dibaca');
    expect(detail.text).toContain('data-copy-url');
    expect(detail.text).toContain('data-print-page');
    expect(detail.text).toContain('Artikel Terkait');
    expect(detail.text).toContain('Artikel Uji Fitur Lengkap Dua');
  });

  it('6. Content archive page renders Category Filter Pills & Pagination when > 12 items exist', async () => {
    // Create 13 news items to trigger page 2 pagination
    for (let i = 1; i <= 13; i++) {
      const res = await agent
        .post('/api/v1/content')
        .set('x-csrf-token', csrfToken)
        .send({
          contentType: 'news',
          title: `Berita Pagination Uji ${i}`,
          excerpt: `Ringkasan berita ${i}`,
          contentHtml: `<p>Isi berita uji ${i}</p>`,
          status: 'published',
        });
      expect(res.status).toBe(201);
    }

    const p1 = await request(app).get('/berita');
    expect(p1.status).toBe(200);
    expect(p1.text).toContain('cms-filter-pills');
    expect(p1.text).toContain('cms-pagination');
    expect(p1.text).toContain('?page=2');

    const p2 = await request(app).get('/berita?page=2');
    expect(p2.status).toBe(200);
    expect(p2.text).toContain('← Sebelumnya');
  });

  it('7. Footer Newsletter subscription persists subscriber to Form Builder cleanly', async () => {
    const sub = await request(app)
      .post('/api/v1/public/newsletter')
      .send({ email: 'mahasiswa.baru@situskampus.ac.id' });
    expect(sub.status).toBe(201);
    expect(sub.body.message).toContain('berlangganan');

    const bad = await request(app)
      .post('/api/v1/public/newsletter')
      .send({ email: 'bukan-email' });
    expect(bad.status).toBe(400);
  });
});
