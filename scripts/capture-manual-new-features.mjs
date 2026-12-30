import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = 3458;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.resolve(process.cwd(), 'docs/manual-images');
const TEMP_DB = path.resolve(process.cwd(), 'storage/database/manual-new-features.sqlite');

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
  throw new Error('Server timeout');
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

    // Login & add 2 sample articles so Related Content appears on detail page
    const loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'superadmin@situskampus.ac.id', password: 'SuperAdmin123!' }),
    });
    const cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];
    const { csrfToken: csrf } = await loginRes.json();
    const apiHeaders = { 'Content-Type': 'application/json', Cookie: cookie, 'x-csrf-token': csrf };

    const art1 = await (
      await fetch(`${BASE_URL}/api/v1/content`, {
        method: 'POST',
        headers: apiHeaders,
        body: JSON.stringify({
          contentType: 'article',
          title: 'Panduan Optimasi Portal Digital Kampus Modern 2027',
          excerpt: 'Mengenal fitur pencarian global, aksesibilitas teks, RSS feed, dan berbagi artikel bagi civitas akademika.',
          contentHtml:
            '<p>Portal informasi kampus modern tidak hanya menyajikan informasi statis, tetapi juga menyediakan pengalaman baca yang nyaman, cepat ditemukan, dan ramah aksesibilitas di segala perangkat.</p><h3>Fitur Utama untuk Pengunjung</h3><ul><li><strong>Pencarian Global (Ctrl+K)</strong> untuk menelusuri halaman, berita, dokumen, dan layanan dalam hitungan detik.</li><li><strong>Aksesibilitas Ukuran Teks (A-/A+)</strong> dan Mode Gelap untuk kenyamanan membaca jangka panjang.</li><li><strong>Tombol Bagikan &amp; Cetak</strong> serta <strong>Konten Terkait</strong> untuk memperluas wawasan pembaca.</li></ul>',
          status: 'published',
        }),
      })
    ).json();

    await fetch(`${BASE_URL}/api/v1/content`, {
      method: 'POST',
      headers: apiHeaders,
      body: JSON.stringify({
        contentType: 'article',
        title: 'Standar Aksesibilitas & Keamanan Website Institusi',
        excerpt: 'Praktik terbaik penerapan WCAG, proteksi CSRF, dan optimasi gambar WebP otomatis.',
        contentHtml: '<p>Website institusi harus mudah diakses seluruh pengguna termasuk perangkat mobile dan pembaca layar.</p>',
        status: 'published',
      }),
    });

    await fetch(`${BASE_URL}/api/v1/content`, {
      method: 'POST',
      headers: apiHeaders,
      body: JSON.stringify({
        contentType: 'article',
        title: 'Mengelola Publikasi Multi-Bahasa Secara Efektif',
        excerpt: 'Cara menyajikan portal kampus dalam Bahasa Indonesia dan Inggris dengan fallback otomatis.',
        contentHtml: '<p>Dukungan multi-bahasa membantu kampus menjangkau mahasiswa dan mitra internasional.</p>',
        status: 'published',
      }),
    });

    browser = await puppeteer.launch({
      executablePath: '/usr/bin/google-chrome',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

    // Dismiss cookie banner once
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.getElementById('cms-cookie-accept')?.click());
    await new Promise((r) => setTimeout(r, 250));

    // Capture 32: Quick Search Modal (Ctrl+K) with live instant results + new header buttons
    await page.click('#cms-search-open');
    await page.type('#cms-quick-search-input', 'Digital');
    await new Promise((r) => setTimeout(r, 650));
    await page.screenshot({ path: path.join(OUT_DIR, '32-fitur-quick-search-modal.png') });
    console.log('Captured 32-fitur-quick-search-modal.png');

    // Capture 31: Global Search Page (/cari?q=Digital)
    await page.goto(`${BASE_URL}/cari?q=Digital`, { waitUntil: 'networkidle0' });
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: path.join(OUT_DIR, '31-fitur-pencarian-global.png') });
    console.log('Captured 31-fitur-pencarian-global.png');

    // Capture 33: Article Detail with Breadcrumb, Reading Time, View Counter, Share/Print Bar, Related Posts, Progress Bar & Back-to-Top
    await page.goto(`${BASE_URL}/artikel/${art1.slug}`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => window.scrollTo(0, 320));
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUT_DIR, '33-fitur-detail-share-related.png') });
    console.log('Captured 33-fitur-detail-share-related.png');

    // Capture 34: HTML Sitemap (/peta-situs)
    await page.goto(`${BASE_URL}/peta-situs`, { waitUntil: 'networkidle0' });
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: path.join(OUT_DIR, '34-fitur-peta-situs-html.png') });
    console.log('Captured 34-fitur-peta-situs-html.png');

    console.log('ALL 4 NEW FEATURE SCREENSHOTS CAPTURED SUCCESSFULLY!');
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
