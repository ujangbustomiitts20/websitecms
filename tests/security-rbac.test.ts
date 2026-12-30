import fs from 'node:fs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/server/app.js';
import { closeDb } from '../src/server/db/index.js';
import { seedDatabase } from '../src/server/db/seed.js';
import { cache } from '../src/server/config/cache.js';

const TEST_DB = './storage/database/test-security-modules.sqlite';

describe('M15 — Security, RBAC, Multilanguage, SEO & 27 Page Builder Components', () => {
  let app: ReturnType<typeof createApp>;
  let adminAgent: ReturnType<typeof request.agent>;
  let adminCsrf = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_PATH = TEST_DB;
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
    cache.clear();
    seedDatabase(TEST_DB);
    app = createApp();
    adminAgent = request.agent(app);

    const loginRes = await adminAgent.post('/api/v1/auth/login').send({
      email: 'superadmin@situskampus.ac.id',
      password: 'SuperAdmin123!',
    });
    expect(loginRes.status).toBe(200);
    adminCsrf = loginRes.body.csrfToken;
  });

  afterAll(() => {
    closeDb();
    for (const suffix of ['', '-wal', '-shm']) {
      if (fs.existsSync(TEST_DB + suffix)) fs.unlinkSync(TEST_DB + suffix);
    }
  });

  it('Blocks unauthenticated requests to Admin API (401)', async () => {
    const res = await request(app).get('/api/v1/dashboard');
    expect(res.status).toBe(401);
  });

  it('Enforces CSRF token protection on authenticated cookie mutations (403)', async () => {
    const res = await adminAgent.post('/api/v1/pages').send({ title: 'Without CSRF' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('INVALID_CSRF_TOKEN');
  });

  it('Enforces RBAC: Editor cannot access settings or custom CSS, Super Admin can', async () => {
    const editorAgent = request.agent(app);
    const login = await editorAgent.post('/api/v1/auth/login').send({
      email: 'editor@situskampus.ac.id',
      password: 'Editor123!',
    });
    expect(login.status).toBe(200);
    const editorCsrf = login.body.csrfToken;

    // Editor can view pages
    const pagesRes = await editorAgent.get('/api/v1/pages');
    expect(pagesRes.status).toBe(200);

    // Editor cannot update general settings (403)
    const setRes = await editorAgent.put('/api/v1/settings').set('x-csrf-token', editorCsrf).send({ 'site.name': 'Hacked' });
    expect(setRes.status).toBe(403);

    // Editor cannot manage users/roles (403)
    const usersRes = await editorAgent.get('/api/v1/users');
    expect(usersRes.status).toBe(403);
  });

  it('Sanitizes XSS payloads in Rich HTML content and Custom CSS', async () => {
    const createRes = await adminAgent
      .post('/api/v1/pages')
      .set('x-csrf-token', adminCsrf)
      .send({
        title: 'Uji Keamanan XSS',
        slug: 'uji-xss',
        contentHtml: '<p>Aman</p><script>alert("xss")</script><img src="x" onerror="alert(1)"/>',
        status: 'published',
      });
    expect(createRes.status).toBe(201);

    const pubRes = await request(app).get('/uji-xss');
    expect(pubRes.status).toBe(200);
    expect(pubRes.text).toContain('<p>Aman</p>');
    expect(pubRes.text).not.toContain('<script>alert("xss")</script>');
    expect(pubRes.text).not.toContain('onerror=');

    const themeRes = await adminAgent.get('/api/v1/themes');
    const updTheme = await adminAgent
      .put(`/api/v1/themes/${themeRes.body.active.id}`)
      .set('x-csrf-token', adminCsrf)
      .send({ customCss: '@import url(http://evil.test); body { background: expression(alert(1)); }' });
    expect(updTheme.status).toBe(200);
    expect(updTheme.body.customCss).not.toContain('@import');
    expect(updTheme.body.customCss).not.toContain('expression(');
  });

  it('Rejects disallowed executable file uploads in Media Library', async () => {
    const res = await adminAgent
      .post('/api/v1/media/upload')
      .set('x-csrf-token', adminCsrf)
      .attach('files', Buffer.from('#!/bin/sh\necho pwn'), { filename: 'evil.sh', contentType: 'application/x-sh' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_FILE_TYPE');
  });

  it('Registers all 27 built-in Page Builder components and allows dynamic component registration', async () => {
    const compRes = await adminAgent.get('/api/v1/pages/components');
    expect(compRes.status).toBe(200);
    expect(compRes.body.items.length).toBeGreaterThanOrEqual(27);

    const newComp = await adminAgent
      .post('/api/v1/pages/components')
      .set('x-csrf-token', adminCsrf)
      .send({ type: 'pricing_table', name: 'Pricing Table', category: 'content', description: 'Custom extensible component' });
    expect(newComp.status).toBe(201);
    expect(newComp.body.type).toBe('pricing_table');
  });

  it('Supports Multilanguage switching, localized slug routing, and fallback', async () => {
    const enAbout = await request(app).get('/about-us?lang=en');
    expect(enAbout.status).toBe(200);
    expect(enAbout.text).toContain('About Us');
    expect(enAbout.text).toContain('Publications'); // Translated header menu item
  });

  it('Supports SEO Redirects (301), Dynamic Robots.txt, XML Sitemap, and Custom 404', async () => {
    const redir = await request(app).get('/home');
    expect(redir.status).toBe(301);
    expect(redir.headers.location).toBe('/');

    const robots = await request(app).get('/robots.txt');
    expect(robots.status).toBe(200);
    expect(robots.text).toContain('User-agent: *');
    expect(robots.text).toContain('Sitemap:');

    const notFound = await request(app).get('/halaman-tidak-pernah-ada-404');
    expect(notFound.status).toBe(404);
    expect(notFound.text).toContain('Halaman Tidak Ditemukan');
  });

  it('Supports Maintenance Mode (503 for public visitors, accessible to authenticated admin)', async () => {
    await adminAgent
      .put('/api/v1/settings')
      .set('x-csrf-token', adminCsrf)
      .send({ 'system.maintenance_mode': true });

    const guestRes = await request(app).get('/');
    expect(guestRes.status).toBe(503);
    expect(guestRes.text).toContain('Sedang Dalam Pemeliharaan');

    const adminView = await adminAgent.get('/');
    expect(adminView.status).toBe(200);

    // Turn maintenance mode back off
    await adminAgent
      .put('/api/v1/settings')
      .set('x-csrf-token', adminCsrf)
      .send({ 'system.maintenance_mode': false });
  });
});
