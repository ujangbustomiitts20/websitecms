import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const PORT = 3456;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.resolve(process.cwd(), 'docs/manual-images');
const TEMP_DB = path.resolve(process.cwd(), 'storage/database/manual-capture.sqlite');

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const suf of ['', '-wal', '-shm']) {
  if (fs.existsSync(TEMP_DB + suf)) fs.unlinkSync(TEMP_DB + suf);
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('Server failed to start within timeout');
}

async function clickButtonByText(page, text, exact = false) {
  await page.evaluate(
    (targetText, isExact) => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const btn = buttons.find((b) => {
        const t = (b.textContent || '').trim();
        return isExact ? t === targetText : t.includes(targetText);
      });
      if (!btn) throw new Error(`Button not found: ${targetText}`);
      btn.click();
    },
    text,
    exact
  );
  await new Promise((r) => setTimeout(r, 600));
}

async function main() {
  const serverProc = spawn('node', ['dist/server/index.js'], {
    env: { ...process.env, PORT: String(PORT), APP_URL: BASE_URL, DATABASE_PATH: TEMP_DB },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  serverProc.stderr.on('data', (d) => process.stderr.write(d));

  let browser;
  try {
    await waitForServer(BASE_URL);
    console.log('Server ready at', BASE_URL);

    // Seed 1 sample media image + 1 sample form submission so screenshots show realistic live data
    const loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'superadmin@situskampus.ac.id', password: 'SuperAdmin123!' }),
    });
    const setCookie = loginRes.headers.get('set-cookie') || '';
    const cookieHeader = setCookie.split(';')[0];
    const loginData = await loginRes.json();
    const csrf = loginData.csrfToken;

    // Upload sample banner PNG to Media Library
    const samplePng = await sharp({
      create: { width: 800, height: 450, channels: 4, background: { r: 29, g: 78, b: 216, alpha: 1 } },
    })
      .png()
      .toBuffer();

    const fd = new FormData();
    fd.append('files', new Blob([samplePng], { type: 'image/png' }), 'kampus-hero-banner.png');
    fd.append('altText', 'Banner Utama Kampus Digital');
    fd.append('caption', 'Ilustrasi visual portal informasi resmi kampus');
    await fetch(`${BASE_URL}/api/v1/media/upload`, {
      method: 'POST',
      headers: { Cookie: cookieHeader, 'x-csrf-token': csrf },
      body: fd,
    });

    // Submit 1 realistic contact form entry
    await fetch(`${BASE_URL}/api/v1/public/forms/kontak-kami/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama_lengkap: 'Dewi Anggraini',
        email: 'dewi.anggraini@example.ac.id',
        telepon: '+62 812 9000 1122',
        topik: 'Kemitraan & Kolaborasi',
        nama_instansi: 'Nusantara Innovation Hub',
        pesan: 'Halo tim SitusKampus, kami ingin menjajaki program kolaborasi riset digital untuk tahun 2027.',
      }),
    });

    browser = await puppeteer.launch({
      executablePath: '/usr/bin/google-chrome',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

    // === 1-8: PUBLIC WEBSITE SCREENSHOTS ===
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle0' });
    await page.screenshot({ path: path.join(OUT_DIR, '01-public-home-light.png') });
    console.log('Captured 01-public-home-light.png');

    // Click Cookie "Setuju" button & Dark Mode toggle!
    await page.click('#cms-cookie-accept');
    await page.click('#cms-theme-toggle');
    await new Promise((r) => setTimeout(r, 350));
    await page.screenshot({ path: path.join(OUT_DIR, '02-public-home-dark.png') });
    console.log('Captured 02-public-home-dark.png');

    // Switch back to Light Mode
    await page.click('#cms-theme-toggle');
    await new Promise((r) => setTimeout(r, 250));

    // Multilanguage EN
    await page.goto(`${BASE_URL}/?lang=en`, { waitUntil: 'networkidle0' });
    await page.screenshot({ path: path.join(OUT_DIR, '03-public-home-en.png') });
    console.log('Captured 03-public-home-en.png');

    // About Us
    await page.goto(`${BASE_URL}/tentang-kami`, { waitUntil: 'networkidle0' });
    await page.screenshot({ path: path.join(OUT_DIR, '05-public-about.png'), fullPage: false });
    console.log('Captured 05-public-about.png');

    // Services
    await page.goto(`${BASE_URL}/layanan`, { waitUntil: 'networkidle0' });
    await page.screenshot({ path: path.join(OUT_DIR, '06-public-services.png'), fullPage: false });
    console.log('Captured 06-public-services.png');

    // Contact Form
    await page.goto(`${BASE_URL}/kontak`, { waitUntil: 'networkidle0' });
    await page.screenshot({ path: path.join(OUT_DIR, '07-public-contact-form.png'), fullPage: false });
    console.log('Captured 07-public-contact-form.png');

    // News Archive
    await page.goto(`${BASE_URL}/berita`, { waitUntil: 'networkidle0' });
    await page.screenshot({ path: path.join(OUT_DIR, '08-public-news-archive.png'), fullPage: false });
    console.log('Captured 08-public-news-archive.png');

    // Mobile Responsive + Drawer
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle0' });
    await page.click('#cms-mobile-toggle');
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: path.join(OUT_DIR, '04-public-home-mobile.png') });
    console.log('Captured 04-public-home-mobile.png');

    // === 9-25: ADMIN PANEL SCREENSHOTS ===
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle0' });
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUT_DIR, '09-admin-login.png') });
    console.log('Captured 09-admin-login.png');

    // Perform real login
    await page.type('input[type="password"]', 'SuperAdmin123!');
    await page.click('button[type="submit"]');
    await page.waitForSelector('aside', { timeout: 10000 });
    await new Promise((r) => setTimeout(r, 900));
    await page.screenshot({ path: path.join(OUT_DIR, '10-admin-dashboard.png') });
    console.log('Captured 10-admin-dashboard.png');

    // Pages & Visual Page Builder
    await clickButtonByText(page, 'Halaman & Page Builder');
    await new Promise((r) => setTimeout(r, 500));
    await clickButtonByText(page, 'Beranda');
    await new Promise((r) => setTimeout(r, 500));
    await clickButtonByText(page, 'Konfigurasi');
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUT_DIR, '11-admin-pages-builder.png') });
    console.log('Captured 11-admin-pages-builder.png');

    // Page Settings & SEO
    await clickButtonByText(page, 'Pengaturan & SEO');
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUT_DIR, '12-admin-pages-settings.png') });
    console.log('Captured 12-admin-pages-settings.png');

    // Page Revisions
    await clickButtonByText(page, 'Revisi (');
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUT_DIR, '13-admin-pages-revisions.png') });
    console.log('Captured 13-admin-pages-revisions.png');

    // Dynamic Menu + Preview
    await clickButtonByText(page, 'Dynamic Menu');
    await new Promise((r) => setTimeout(r, 600));
    await clickButtonByText(page, 'Preview Struktur Menu');
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: path.join(OUT_DIR, '14-admin-menus.png') });
    console.log('Captured 14-admin-menus.png');

    // Content Management (19 Modules)
    await clickButtonByText(page, 'Konten (19 Modul)');
    await new Promise((r) => setTimeout(r, 600));
    await page.screenshot({ path: path.join(OUT_DIR, '15-admin-content-modules.png') });
    console.log('Captured 15-admin-content-modules.png');

    await clickButtonByText(page, 'Kategori (');
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUT_DIR, '16-admin-content-categories.png') });
    console.log('Captured 16-admin-content-categories.png');

    // Media Library
    await clickButtonByText(page, 'Media Library');
    await new Promise((r) => setTimeout(r, 600));
    // Click first media card to show metadata inspector
    await page.evaluate(() => {
      const card = document.querySelector('main img')?.closest('button');
      if (card) card.click();
    });
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: path.join(OUT_DIR, '17-admin-media-library.png') });
    console.log('Captured 17-admin-media-library.png');

    // Form Builder & Submissions
    await clickButtonByText(page, 'Form Builder');
    await new Promise((r) => setTimeout(r, 600));
    await clickButtonByText(page, 'Formulir Kontak Resmi');
    await new Promise((r) => setTimeout(r, 500));
    await page.screenshot({ path: path.join(OUT_DIR, '18-admin-forms-builder.png') });
    console.log('Captured 18-admin-forms-builder.png');

    await clickButtonByText(page, 'Kiriman (');
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUT_DIR, '19-admin-forms-submissions.png') });
    console.log('Captured 19-admin-forms-submissions.png');

    // Theme Customization
    await clickButtonByText(page, 'Theme & Design');
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(OUT_DIR, '20-admin-theme.png') });
    console.log('Captured 20-admin-theme.png');

    // Header, Footer & General Settings
    await clickButtonByText(page, 'Header, Footer & Settings');
    await new Promise((r) => setTimeout(r, 600));
    await page.screenshot({ path: path.join(OUT_DIR, '21-admin-settings.png') });
    console.log('Captured 21-admin-settings.png');

    // Multilanguage
    await clickButtonByText(page, 'Multilanguage');
    await new Promise((r) => setTimeout(r, 600));
    await page.screenshot({ path: path.join(OUT_DIR, '22-admin-multilanguage.png') });
    console.log('Captured 22-admin-multilanguage.png');

    // SEO & Redirects
    await clickButtonByText(page, 'SEO & Redirects');
    await new Promise((r) => setTimeout(r, 500));
    await page.screenshot({ path: path.join(OUT_DIR, '23-admin-redirects.png') });
    console.log('Captured 23-admin-redirects.png');

    // Users, RBAC & Audit
    await clickButtonByText(page, 'Users, RBAC & Audit');
    await new Promise((r) => setTimeout(r, 600));
    await page.screenshot({ path: path.join(OUT_DIR, '24-admin-rbac-users.png') });
    console.log('Captured 24-admin-rbac-users.png');

    await clickButtonByText(page, 'Role & Permission');
    await new Promise((r) => setTimeout(r, 500));
    await clickButtonByText(page, 'Atur Izin');
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUT_DIR, '25-admin-rbac-roles.png') });
    console.log('Captured 25-admin-rbac-roles.png');

    await clickButtonByText(page, 'Audit Log');
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUT_DIR, '26-admin-audit-log.png') });
    console.log('Captured 26-admin-audit-log.png');

    console.log('ALL 26 LIVE SCREENSHOTS CAPTURED SUCCESSFULLY!');
  } finally {
    if (browser) await browser.close();
    serverProc.kill('SIGTERM');
    for (const suf of ['', '-wal', '-shm']) {
      if (fs.existsSync(TEMP_DB + suf)) fs.unlinkSync(TEMP_DB + suf);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
