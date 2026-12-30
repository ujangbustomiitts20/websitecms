import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const PORT = 3457;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.resolve(process.cwd(), 'docs/manual-images');
const TEMP_DB = path.resolve(process.cwd(), 'storage/database/manual-examples.sqlite');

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

async function assertOk(res, label) {
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`${label} failed (${res.status}): ${txt}`);
  }
  return res.json();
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
    console.log('Examples server ready at', BASE_URL);

    // Login as Super Admin
    const loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'superadmin@situskampus.ac.id', password: 'SuperAdmin123!' }),
    });
    const cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];
    const { csrfToken: csrf } = await assertOk(loginRes, 'login');
    const apiHeaders = { 'Content-Type': 'application/json', Cookie: cookie, 'x-csrf-token': csrf };

    // === CONTOH 1: Buat Formulir + Halaman Baru + Section Page Builder + Hubungkan ke Menu Header ===
    const createdForm = await assertOk(
      await fetch(`${BASE_URL}/api/v1/forms`, {
        method: 'POST',
        headers: apiHeaders,
        body: JSON.stringify({
          name: 'Formulir Pendaftaran Beasiswa 2027',
          slug: 'daftar-beasiswa-2027',
          submitLabel: 'Kirim Pendaftaran Beasiswa',
          successMessage: 'Pendaftaran Beasiswa Unggulan 2027 berhasil dikirim! Tim kami akan menghubungi Anda melalui email.',
          fields: [
            { name: 'nama_mahasiswa', label: 'Nama Lengkap Calon Penerima', fieldType: 'text', placeholder: 'Contoh: Rizky Ramadhan', isRequired: true },
            { name: 'email_aktif', label: 'Email Aktif', fieldType: 'email', placeholder: 'rizky@kampus.ac.id', isRequired: true },
            { name: 'jalur', label: 'Jalur Beasiswa', fieldType: 'dropdown', isRequired: true, options: ['Prestasi Akademik', 'Riset & Inovasi', 'KIP Kuliah'] },
          ],
        }),
      }),
      'create form'
    );

    const createdPage = await assertOk(
      await fetch(`${BASE_URL}/api/v1/pages`, {
        method: 'POST',
        headers: apiHeaders,
        body: JSON.stringify({
          title: 'Program Beasiswa Unggulan 2027',
          slug: 'beasiswa-2027',
          excerpt: 'Halaman resmi pendaftaran Beasiswa Unggulan 2027 yang dibuat 100% dari Admin Panel tanpa ubah source code.',
          status: 'published',
        }),
      }),
      'create page'
    );

    // Add Hero Banner + Contact Form sections via Page Builder
    await assertOk(
      await fetch(`${BASE_URL}/api/v1/pages/${createdPage.id}/sections`, {
        method: 'POST',
        headers: apiHeaders,
        body: JSON.stringify({
          componentType: 'hero_banner',
          title: 'Hero Beasiswa 2027',
          config: {
            badge: 'PENDAFTARAN DIBUKA',
            heading: 'Beasiswa Unggulan Nusantara 2027',
            description: 'Dukungan penuh biaya pendidikan dan riset bagi mahasiswa berprestasi di seluruh Indonesia. Dibuat langsung melalui Visual Page Builder tanpa mengubah kode.',
            primaryButtonLabel: 'Isi Formulir di Bawah',
            primaryButtonUrl: '#form-beasiswa',
          },
          style: { backgroundColor: '#eff6ff', paddingTop: '2.5rem', paddingBottom: '2.5rem', alignment: 'center' },
        }),
      }),
      'add hero section'
    );

    await assertOk(
      await fetch(`${BASE_URL}/api/v1/pages/${createdPage.id}/sections`, {
        method: 'POST',
        headers: apiHeaders,
        body: JSON.stringify({
          componentType: 'contact_form',
          title: 'Formulir Beasiswa',
          config: {
            heading: 'Formulir Pendaftaran Beasiswa 2027',
            description: 'Lengkapi data di bawah ini untuk mengikuti seleksi Beasiswa Unggulan 2027.',
            formSlug: createdForm.slug,
          },
          style: { paddingTop: '2rem', paddingBottom: '3rem' },
        }),
      }),
      'add form section'
    );

    // Link new page to Header Menu
    const menusData = await assertOk(
      await fetch(`${BASE_URL}/api/v1/menus`, { headers: { Cookie: cookie } }),
      'list menus'
    );
    const headerMenu = menusData.items.find((m) => m.location === 'header');
    if (headerMenu) {
      await assertOk(
        await fetch(`${BASE_URL}/api/v1/menus/${headerMenu.id}/items`, {
          method: 'POST',
          headers: apiHeaders,
          body: JSON.stringify({
            title: 'Beasiswa 2027',
            linkType: 'page',
            pageId: createdPage.id,
            isActive: true,
          }),
        }),
        'add header menu item'
      );
    }

    // === CONTOH 4: Publikasikan Artikel Baru di Modul Konten ===
    const createdArticle = await assertOk(
      await fetch(`${BASE_URL}/api/v1/content`, {
        method: 'POST',
        headers: apiHeaders,
        body: JSON.stringify({
          contentType: 'article',
          title: 'Strategi Transformasi Digital Kampus Berbasis CMS Tanpa Coding',
          excerpt: 'Bagaimana tim humas dan akademik dapat mempublikasikan halaman, berita, dan formulir pendaftaran secara mandiri dalam hitungan menit.',
          contentHtml:
            '<p>Dengan pendekatan <strong>Database-Driven CMS</strong>, setiap unit kerja dapat mempublikasikan berita, pengumuman, halaman program baru, dan formulir pendaftaran secara mandiri hanya dalam hitungan menit tanpa menunggu proses deployment ulang.</p><h3>Manfaat Utama bagi Organisasi</h3><ul><li><strong>Kecepatan publikasi</strong>: perubahan langsung tayang secara real-time di website publik dan otomatis terdaftar pada <code>/sitemap.xml</code>.</li><li><strong>Kontrol akses berjenjang (RBAC)</strong>: pembagian peran jelas antara Author, Editor, Reviewer, dan Administrator.</li><li><strong>Keamanan terjaga</strong>: sanitasi HTML otomatis, proteksi CSRF, dan pencatatan Audit Trail.</li></ul>',
          status: 'published',
        }),
      }),
      'create article'
    );

    browser = await puppeteer.launch({
      executablePath: '/usr/bin/google-chrome',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

    // Capture 27: Hasil halaman baru + menu "Beasiswa 2027" tampil di header publik!
    await page.goto(`${BASE_URL}/beasiswa-2027`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => {
      const cb = document.getElementById('cms-cookie-accept');
      if (cb) cb.click();
    });
    await new Promise((r) => setTimeout(r, 350));
    await page.screenshot({ path: path.join(OUT_DIR, '27-hasil-halaman-menu-baru.png') });
    console.log('Captured 27-hasil-halaman-menu-baru.png');

    // Capture 29: Pengunjung mengisi & mengirim formulir langsung di halaman /beasiswa-2027
    await page.evaluate(() => {
      document.querySelector('.cms-dynamic-form')?.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await page.type('input[name="nama_mahasiswa"]', 'Rizky Ramadhan');
    await page.type('input[name="email_aktif"]', 'rizky.ramadhan@kampus.ac.id');
    await page.select('select[name="jalur"]', 'Prestasi Akademik');
    await page.click('.cms-dynamic-form button[type="submit"]');
    await new Promise((r) => setTimeout(r, 900));
    await page.screenshot({ path: path.join(OUT_DIR, '29-hasil-form-terkirim.png') });
    console.log('Captured 29-hasil-form-terkirim.png');

    // Capture 30: Hasil publikasi artikel baru tampil di /artikel/:slug
    await page.goto(`${BASE_URL}/artikel/${createdArticle.slug}`, { waitUntil: 'networkidle0' });
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: path.join(OUT_DIR, '30-hasil-artikel-publik.png') });
    console.log('Captured 30-hasil-artikel-publik.png');

    // === CONTOH 2: Ubah Tema Warna ke Hijau Zamrud + Upload Logo WebP Baru + Ubah Topbar & Footer ===
    const logoSvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="44" viewBox="0 0 160 44"><rect width="160" height="44" rx="10" fill="#059669"/><text x="80" y="28" font-family="Arial,sans-serif" font-size="18" font-weight="bold" fill="#ffffff" text-anchor="middle">KAMPUS GO</text></svg>'
    );
    const logoPng = await sharp(logoSvg).png().toBuffer();
    const fd = new FormData();
    fd.append('files', new Blob([logoPng], { type: 'image/png' }), 'logo-kampus-emerald.png');
    const upData = await assertOk(
      await fetch(`${BASE_URL}/api/v1/media/upload`, {
        method: 'POST',
        headers: { Cookie: cookie, 'x-csrf-token': csrf },
        body: fd,
      }),
      'upload emerald logo'
    );
    const logoUrl = upData.items[0].webp_url;

    const themes = await assertOk(
      await fetch(`${BASE_URL}/api/v1/themes`, { headers: { Cookie: cookie } }),
      'get themes'
    );
    await assertOk(
      await fetch(`${BASE_URL}/api/v1/themes/${themes.active.id}`, {
        method: 'PUT',
        headers: apiHeaders,
        body: JSON.stringify({
          tokens: { primaryColor: '#059669', secondaryColor: '#064e3b', accentColor: '#f59e0b', buttonStyle: 'pill' },
        }),
      }),
      'update theme'
    );

    await assertOk(
      await fetch(`${BASE_URL}/api/v1/settings`, {
        method: 'PUT',
        headers: apiHeaders,
        body: JSON.stringify({
          'site.logo_url': logoUrl,
          'site.name': 'Kampus Nusantara Digital',
          'header.topbar_text': 'INFO TERBARU: Pendaftaran Beasiswa Unggulan 2027 Resmi Dibuka!',
          'footer.copyright': '© 2027 Kampus Nusantara Digital — Diubah Langsung dari Admin Panel.',
        }),
      }),
      'update settings'
    );

    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle0' });
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUT_DIR, '28-hasil-tema-logo-footer.png') });
    console.log('Captured 28-hasil-tema-logo-footer.png');

    console.log('ALL 4 REAL-WORLD EXAMPLE SCREENSHOTS CAPTURED SUCCESSFULLY!');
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
