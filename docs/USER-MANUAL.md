# Buku Panduan Pengguna (User Manual)
**SitusKampus — Enterprise Database-Driven Website & Content Management System (CMS)**

- **Versi**: 1.2.0
- **Tanggal Pembaruan**: 30 Desember 2026
- **Akses Interaktif Live**: `/manual` (atau tombol **Buku Panduan** pada Sidebar Admin Panel & Footer Website)
- **Versi Microsoft Word (.docx)**: [USER-MANUAL-SITUSKAMPUS-CMS.docx](./USER-MANUAL-SITUSKAMPUS-CMS.docx)

---

## Daftar Isi

- [Bab 1: Pendahuluan, Alur Kerja & Peta Lokasi Tampil](#bab-1)
  - [1.1 Tentang SitusKampus CMS](#1-1-tentang-sistem)
  - [1.2 Kredensial Awal & Keamanan](#1-2-kredensial-awal)
  - [1.3 Peta Cepat: Fitur di Admin Panel → Tampil di Mana pada Website Publik?](#1-3-peta-lokasi-tampil)
- [Bab 2: Panduan Website Publik (Tampilan Pengunjung)](#bab-2)
  - [2.1 Anatomi Beranda: Top Bar, Header, Hero, Cookie Consent & WhatsApp](#2-1-beranda-header-cookie)
  - [2.2 Mode Gelap (Dark Mode) & Persistensi Preferensi](#2-2-dark-mode)
  - [2.3 Beralih Bahasa (Language Switcher)](#2-3-multilanguage-publik)
  - [2.4 Tampilan Responsif Mobile & Drawer Menu](#2-4-mobile-responsif)
  - [2.5 Halaman Dinamis: Tentang Kami (/tentang-kami)](#2-5-halaman-tentang-layanan-kontak-berita)
  - [2.6 Halaman Layanan & Dokumen Resmi (/layanan)](#2-6-halaman-layanan-capture)
  - [2.7 Halaman Kontak & Formulir Dinamis (/kontak)](#2-7-halaman-kontak-capture)
  - [2.8 Halaman Arsip & Pencarian Berita (/berita)](#2-8-arsip-berita-capture)
- [Bab 3: Akses & Login Admin Panel](#bab-3)
  - [3.1 Cara Login ke Admin Panel](#3-1-langkah-login)
- [Bab 4: Dashboard Admin](#bab-4)
  - [4.1 Fitur dan Metrik pada Dashboard](#4-1-membaca-dashboard)
- [Bab 5: Dynamic Page Management & Visual Page Builder (27 Komponen)](#bab-5)
  - [5.1 Membuat Halaman & Menyusun Section di Visual Page Builder](#5-1-membuat-halaman-dan-builder)
  - [5.2 Daftar Lengkap 27 Komponen Page Builder & Hasil Tampilnya](#5-2-daftar-27-komponen)
  - [5.3 Pengaturan Halaman, Permalink, Template, Workflow & SEO](#5-3-pengaturan-halaman-seo)
  - [5.4 Revision History & Restore Versi Sebelumnya](#5-4-revisi-restore)
- [Bab 6: Dynamic Menu Management](#bab-6)
  - [6.1 Membuat Menu, Submenu Multi-Level & Menghubungkan ke Halaman CMS](#6-1-kelola-menu)
- [Bab 7: Dynamic Content Management (19 Modul)](#bab-7)
  - [7.1 Mengelola 17 Modul Konten & Lokasi Tampil Masing-Masing](#7-1-kelola-17-modul)
  - [7.2 Mengelola Kategori (Modul #18) & Tags (Modul #19)](#7-2-kategori-tags)
- [Bab 8: Media Library & Optimasi Gambar WebP](#bab-8)
  - [8.1 Mengunggah, Mengorganisasi Folder & Mengoptimasi Media](#8-1-upload-optimasi)
- [Bab 9: Dynamic Form Builder & Manajemen Kiriman](#bab-9)
  - [9.1 Membuat Formulir & Mengatur 10 Tipe Field](#9-1-membuat-form)
  - [9.2 Melihat Data Kiriman Pengunjung & Export CSV / Excel](#9-2-kiriman-export)
- [Bab 10: Theme Customization & Design Tokens](#bab-10)
  - [10.1 Mengatur Warna, Tipografi, Gaya Tombol & Live Preview](#10-1-kustomisasi-tema)
- [Bab 11: Dynamic Header, Footer & General Settings](#bab-11)
  - [11.1 Identitas Website, Header, Footer, SEO, SMTP, Cache & Backup](#11-1-konfigurasi-umum)
- [Bab 12: Multilanguage (Bahasa & Terjemahan)](#bab-12)
  - [12.1 Menambah Bahasa & Mengisi Terjemahan](#12-1-kelola-bahasa-terjemahan)
- [Bab 13: SEO, XML Sitemap, Robots.txt & Redirect Management](#bab-13)
  - [13.1 Membuat Aturan Redirect 301/302 & Memverifikasi Sitemap](#13-1-kelola-redirect)
- [Bab 14: User Management, RBAC & Audit Trail](#bab-14)
  - [14.1 Manajemen Pengguna (Users)](#14-1-manajemen-pengguna)
  - [14.2 Role Dinamis & Permission Matrix (RBAC)](#14-2-role-permission-matrix)
  - [14.3 Audit Trail (Log Aktivitas Pengguna)](#14-3-audit-log)
- [Bab 15: Studi Kasus & Contoh Hasil Perubahan Nyata (Dari Admin ke Website Publik)](#bab-15)
  - [15.1 Contoh Hasil #1: Membuat Halaman Baru + Page Builder + Menu Header](#15-1-contoh-halaman-menu-baru)
  - [15.2 Contoh Hasil #2: Mengganti Warna Tema, Logo WebP, Nama Situs & Top Bar](#15-2-contoh-tema-logo-topbar)
  - [15.3 Contoh Hasil #3: Pengunjung Mengisi Formulir Dinamis & Konfirmasi Sukses](#15-3-contoh-form-terkirim)
  - [15.4 Contoh Hasil #4: Publikasi Artikel Baru Langsung Tayang di /artikel/:slug](#15-4-contoh-artikel-publik)
- [Bab 16: Fitur Web Lanjutan, Aksesibilitas, RSS, Peta Situs & Public API](#bab-16)
  - [16.1 Pencarian Global (/cari) & Modal Pencarian Cepat (🔍 / Ctrl+K)](#16-1-pencarian-global)
  - [16.2 Pratinjau Instan pada Modal Pencarian Cepat (Ctrl+K)](#16-2-modal-pencarian-cepat)
  - [16.3 Halaman Detail Modern: Breadcrumb, Waktu Baca, Share/Cetak, Progress Bar & Konten Terkait](#16-3-pengalaman-baca-modern)
  - [16.4 Peta Situs HTML (/peta-situs), RSS Feed (/rss.xml), Filter Kategori & Pagination Arsip](#16-4-peta-situs-rss-arsip)
  - [16.5 Aksesibilitas (A-/A+), Lightbox Zoom, Newsletter Footer, Custom 404 & Live Preview](#16-5-aksesibilitas-newsletter-404-preview)
  - [16.6 Referensi Public REST API (Integrasi Aplikasi Mobile / Headless)](#16-6-public-rest-api)
- [Bab 17: Skenario Cepat (Quick Recipes) & Troubleshooting](#bab-17)
  - [17.1 Resep Cepat Tugas Harian (Aksi di Admin → Hasil di Publik)](#17-1-alur-cepat)
  - [17.2 Pemecahan Masalah (Troubleshooting)](#17-2-troubleshooting)

## Daftar Gambar (34 Screenshot Live)

- **Gambar 1**: Tampilan Beranda Website Publik (Light Mode) lengkap dengan Top Bar, Header, Hero Banner, Cookie Consent Banner, dan Tombol WhatsApp. (`docs/manual-images/01-public-home-light.png`)
- **Gambar 2**: Tampilan Beranda dalam Dark Mode setelah Cookie Consent disetujui (banner otomatis tertutup). (`docs/manual-images/02-public-home-dark.png`)
- **Gambar 3**: Tampilan Website Publik dalam Bahasa Inggris (?lang=en) dengan label navigasi yang telah diterjemahkan. (`docs/manual-images/03-public-home-en.png`)
- **Gambar 4**: Tampilan Website Publik pada perangkat Mobile (390×844) dengan Mobile Drawer Menu terbuka. (`docs/manual-images/04-public-home-mobile.png`)
- **Gambar 5**: Halaman Tentang Kami (/tentang-kami) dengan section Two Column Layout Visi & Misi serta Timeline Sejarah. (`docs/manual-images/05-public-about.png`)
- **Gambar 6**: Halaman Layanan (/layanan) dengan Service List dinamis dan Document Download. (`docs/manual-images/06-public-services.png`)
- **Gambar 7**: Halaman Kontak (/kontak) menampilkan Formulir Kontak Resmi hasil Dynamic Form Builder. (`docs/manual-images/07-public-contact-form.png`)
- **Gambar 8**: Halaman Arsip Berita (/berita) dengan fitur pencarian dan kartu publikasi dinamis. (`docs/manual-images/08-public-news-archive.png`)
- **Gambar 9**: Tampilan halaman Login Admin Panel (/admin). (`docs/manual-images/09-admin-login.png`)
- **Gambar 10**: Dashboard Admin CMS menampilkan statistik aktual, pesan masuk, status kesehatan server, dan aktivitas audit. (`docs/manual-images/10-admin-dashboard.png`)
- **Gambar 11**: Visual Page Builder menampilkan daftar halaman, Component Registry (27 komponen), susunan section drag & drop, dan panel konfigurasi section. (`docs/manual-images/11-admin-pages-builder.png`)
- **Gambar 12**: Tab Pengaturan & SEO Halaman mencakup slug, custom permalink, template, workflow status, jadwal publikasi, dan metadata SEO. (`docs/manual-images/12-admin-pages-settings.png`)
- **Gambar 13**: Tab Riwayat Revisi Halaman lengkap dengan tombol Restore Versi Ini. (`docs/manual-images/13-admin-pages-revisions.png`)
- **Gambar 14**: Halaman Dynamic Menu Management lengkap dengan daftar lokasi menu, form item multi-level/Mega Menu, drag & drop urutan, dan panel Preview Struktur Menu. (`docs/manual-images/14-admin-menus.png`)
- **Gambar 15**: Antarmuka Dynamic Content Management dengan pemilih 17 modul konten, filter status, pencarian, dan aksi CRUD. (`docs/manual-images/15-admin-content-modules.png`)
- **Gambar 16**: Halaman pengelolaan Kategori per modul konten (dan tab Tags di sebelahnya). (`docs/manual-images/16-admin-content-categories.png`)
- **Gambar 17**: Media Library dengan area drag & drop upload, folder, lencana WebP, serta panel metadata dan informasi penggunaan file. (`docs/manual-images/17-admin-media-library.png`)
- **Gambar 18**: Dynamic Form Builder menampilkan editor field, tipe input, opsi pilihan, dan status wajib isi. (`docs/manual-images/18-admin-forms-builder.png`)
- **Gambar 19**: Tab Kiriman Formulir menampilkan data isian pengunjung, manajemen status, serta tombol Export CSV dan Export Excel. (`docs/manual-images/19-admin-forms-submissions.png`)
- **Gambar 20**: Halaman Theme Customization dengan Design Tokens, Color Pickers, Custom CSS terbatas, dan Live Preview Website Publik berdampingan. (`docs/manual-images/20-admin-theme.png`)
- **Gambar 21**: Halaman General Settings, Header & Footer lengkap dengan tombol Bersihkan Cache dan Buat Backup DB. (`docs/manual-images/21-admin-settings.png`)
- **Gambar 22**: Halaman Multilanguage Management untuk manajemen bahasa aktif dan editor terjemahan menu, halaman, konten, serta slug. (`docs/manual-images/22-admin-multilanguage.png`)
- **Gambar 23**: Halaman SEO & Redirect Management beserta hit counter dan pintasan ke XML Sitemap dan Robots.txt. (`docs/manual-images/23-admin-redirects.png`)
- **Gambar 24**: Tab Manajemen Pengguna pada modul Users, RBAC & Audit. (`docs/manual-images/24-admin-rbac-users.png`)
- **Gambar 25**: Tab Role & Permission Matrix menampilkan daftar role dan kotak centang izin granular per modul. (`docs/manual-images/25-admin-rbac-roles.png`)
- **Gambar 26**: Tab Audit Log menampilkan jejak aktivitas seluruh pengguna Admin Panel secara kronologis. (`docs/manual-images/26-admin-audit-log.png`)
- **Gambar 27**: Contoh Hasil Nyata #1: Menu "Beasiswa 2027" otomatis muncul di Header dan halaman baru /beasiswa-2027 lengkap dengan Hero Banner & Formulir langsung tayang di Website Publik. (`docs/manual-images/27-hasil-halaman-menu-baru.png`)
- **Gambar 28**: Contoh Hasil Nyata #2: Perubahan Warna Tema ke Hijau Zamrud + Tombol Pill + Logo WebP "KAMPUS GO" + Teks Top Bar baru langsung tampil di Beranda Website Publik (bandingkan dengan Gambar 1). (`docs/manual-images/28-hasil-tema-logo-footer.png`)
- **Gambar 29**: Contoh Hasil Nyata #3: Formulir Pendaftaran Beasiswa 2027 tampil di halaman publik dan menampilkan pesan sukses hijau setelah diisi & dikirim pengunjung. (`docs/manual-images/29-hasil-form-terkirim.png`)
- **Gambar 30**: Contoh Hasil Nyata #4: Artikel yang baru dipublikasikan dari Admin Panel langsung tampil rapi di halaman detail publik /artikel/:slug. (`docs/manual-images/30-hasil-artikel-publik.png`)
- **Gambar 31**: Halaman Pencarian Global (/cari?q=Digital) menampilkan kotak cari, filter pil jumlah hasil per modul, dan daftar hasil lintas halaman & konten. (`docs/manual-images/31-fitur-pencarian-global.png`)
- **Gambar 32**: Modal Pencarian Cepat (ikon 🔍 / Ctrl+K) terbuka di atas Beranda dengan pratinjau hasil pencarian secara instan. (`docs/manual-images/32-fitur-quick-search-modal.png`)
- **Gambar 33**: Halaman Detail Artikel modern lengkap dengan Reading Progress Bar, tombol Share & Cetak, 3 kartu Artikel Terkait, dan tombol Back-to-Top (↑). (`docs/manual-images/33-fitur-detail-share-related.png`)
- **Gambar 34**: Halaman Peta Situs HTML (/peta-situs) menampilkan seluruh Halaman CMS, tautan Utilitas/Feed, dan indeks 17 Modul Konten Publikasi. (`docs/manual-images/34-fitur-peta-situs-html.png`)

---

<a id="bab-1"></a>
## Bab 1: Pendahuluan, Alur Kerja & Peta Lokasi Tampil

> Pengenalan konsep Database-Driven Website & CMS, alamat akses utama, kredensial awal, serta peta lengkap yang menunjukkan di mana setiap fitur Admin akan tampil di Website Publik.

<a id="1-1-tentang-sistem"></a>
### 1.1 Tentang SitusKampus CMS

SitusKampus CMS adalah platform website profesional berbasis konsep Database-Driven Website dan Content Management System (CMS). Artinya, seluruh tampilan yang dilihat pengunjung — mulai dari logo, menu navigasi, halaman, banner, berita, formulir, warna tema, hingga footer — berasal langsung dari database yang Anda kelola melalui Admin Panel tanpa perlu menyentuh kode program (source code).

Setiap kali Anda menekan tombol "Simpan" di Admin Panel, sistem langsung menyimpan data ke database dan membersihkan cache otomatis sehingga hasilnya langsung berubah secara real-time di website publik.

| Komponen / Alamat | URL Akses | Keterangan |
| --- | --- | --- |
| Website Publik (Beranda) | / | Halaman depan dinamis yang dilihat pengunjung website |
| Pencarian Global | /cari (atau /search) | Pencarian lintas Halaman & 17 Modul Konten lengkap dengan filter jenis & pintasan Ctrl+K |
| Peta Situs HTML | /peta-situs (atau /sitemap) | Indeks ramah pengunjung berisi seluruh halaman & 17 modul konten |
| RSS 2.0 Feed | /rss.xml | Umpan XML otomatis untuk Berita, Artikel, Pengumuman, dan Agenda terbaru |
| Admin Panel CMS | /admin | Ruang kendali khusus admin/editor berbasis RBAC untuk mengubah seluruh isi website |
| Panduan Pengguna Live | /manual (atau /panduan) | User manual interaktif ini (pencarian, zoom gambar, cetak PDF, unduh Word .docx) |
| XML Sitemap Dinamis | /sitemap.xml | Daftar tautan otomatis untuk mesin pencari (Google/Bing) |
| Robots.txt Dinamis | /robots.txt | Aturan indeks mesin pencari yang bisa diatur dari Settings |
| Public REST API (Headless) | /api/v1/public/* | API publik JSON untuk bootstrap, halaman, konten, pencarian, formulir, dan newsletter |
| Health Check Endpoint | /api/health | Status kesehatan server untuk tim IT / DevOps |

<a id="1-2-kredensial-awal"></a>
### 1.2 Kredensial Awal & Keamanan

Saat pertama kali dijalankan dengan data awal (seeder), sistem menyediakan dua akun contoh untuk pengujian. Demi keamanan, segera ganti kata sandi bawaan sebelum website digunakan secara publik.

| Role | Email | Kata Sandi Default | Hak Akses Utama |
| --- | --- | --- | --- |
| Super Administrator | superadmin@situskampus.ac.id | SuperAdmin123! | Akses penuh seluruh 11 menu, RBAC, Settings, Backup DB, dan Custom CSS |
| Editor | editor@situskampus.ac.id | Editor123! | Mengelola halaman, menu, 19 modul konten, media, form, dan terjemahan |

> **Tips:** Seluruh aktivitas Admin dilindungi HTTP-only Cookie, token CSRF otomatis, Rate Limiting login, validasi input, dan pencatatan Audit Trail.

<a id="1-3-peta-lokasi-tampil"></a>
### 1.3 Peta Cepat: Fitur di Admin Panel → Tampil di Mana pada Website Publik?

Tabel peta di bawah ini dirancang agar pengguna baru maupun staf non-teknis dapat langsung memahami hubungan antara setiap menu di Admin Panel dengan posisi tampilnya di Website Publik beserta contoh hasil nyatanya.

| Menu di Admin Panel | Fungsi Utama | Tampil di Mana pada Website Publik? | Contoh Hasil Nyata |
| --- | --- | --- | --- |
| Dashboard | Memantau statistik kunjungan, jumlah konten, pesan masuk, dan status server | Internal Admin Panel (tidak tampil ke pengunjung); angkanya bertambah otomatis dari aktivitas pengunjung di website publik | Saat pengunjung membuka /berita atau mengirim form kontak, angka "Kunjungan Halaman" dan "Pesan Masuk Baru" langsung bertambah |
| Halaman & Page Builder | Membuat halaman web baru dan menyusun tampilan visual (27 komponen) | Area Isi Utama (Body) pada alamat URL halaman: / (Beranda), /tentang-kami, /layanan, /kontak, atau /slug-baru | Membuat halaman slug "beasiswa-2027" + Hero Banner → langsung bisa dibuka di /beasiswa-2027 (lihat Gambar 27) |
| Dynamic Menu | Mengatur tombol navigasi, submenu bertingkat, dan Mega Menu | Bar Navigasi Header (atas), Footer (bawah), Sidebar (samping), dan Mobile Drawer (ikon ☰ di HP) | Menambahkan item "Beasiswa 2027" ke menu Header → tombol "Beasiswa 2027" langsung muncul di baris menu atas (lihat Gambar 27) |
| Konten (19 Modul) | Mengisi Berita, Artikel, Agenda, Produk, Layanan, FAQ, Dokumen, dll. | Halaman Arsip & Detail otomatis (/berita, /artikel/:slug, /layanan, /faq, /dokumen) + blok dinamis di Beranda + /sitemap.xml | Mempublikasikan artikel baru → langsung tampil di /artikel/strategi-transformasi-digital... (lihat Gambar 30) |
| Media Library | Mengunggah gambar/dokumen dan otomatis mengompres ke WebP | Menjadi sumber file (/uploads/...) yang tampil di Logo Header, Banner Hero, Galeri Foto, Artikel, dan Dokumen Unduhan | Upload logo PNG → otomatis jadi .webp → ditempel di Settings → logo baru langsung tampil di pojok kiri atas Header (lihat Gambar 28) |
| Form Builder | Membuat formulir isian pengunjung & mengekspor data masuk | Tampil di dalam halaman publik mana pun yang memasang komponen "Contact Form" (mis. /kontak atau /beasiswa-2027) | Pengunjung mengisi form & klik Kirim → muncul pesan sukses hijau di halaman & data masuk ke tab Kiriman + siap export Excel (lihat Gambar 29) |
| Theme & Design | Mengubah warna tema, font, gaya tombol, radius, dan mode gelap | Memengaruhi seluruh tampilan Website Publik (Top Bar, Header, Tombol, Kartu, Link, Footer, dan Dark Mode) | Mengganti Primary Color ke Hijau (#059669) & Button Style "Pill" → seluruh tombol & aksen beranda berubah hijau membulat (lihat Gambar 28) |
| Header, Footer & Settings | Mengatur logo, nama situs, Top Bar, tombol CTA, kontak, Footer, WhatsApp, Cookie, dan Maintenance | Bagian paling atas (Top Bar & Header), paling bawah (Footer, Peta, Copyright), sudut layar (Cookie Consent & tombol WhatsApp) | Ubah teks Top Bar, Logo, dan Copyright → bar info atas, logo header, dan teks hak cipta footer langsung berubah (lihat Gambar 28) |
| Multilanguage | Menambah bahasa & menerjemahkan menu, halaman, artikel, dan URL slug | Tombol pemilih bahasa ID / EN di Top Bar/Header serta seluruh teks & URL versi bahasa (mis. /?lang=en, /about-us?lang=en) | Pengunjung mengklik tombol "EN" → menu berubah menjadi Home, About Us, Publications, Services, Contact (lihat Gambar 3) |
| SEO & Redirects | Mengalihkan URL lama ke URL baru (301/302) & memantau Sitemap/Robots | Bekerja otomatis saat pengunjung/Google membuka URL lama (langsung diarahkan ke halaman tujuan) + /sitemap.xml & /robots.txt | Buat redirect /profil-lama → /tentang-kami (301) → pengunjung yang membuka /profil-lama otomatis masuk ke /tentang-kami tanpa 404 |
| Users, RBAC & Audit | Mengatur akun staf, hak akses per menu, dan riwayat aktivitas | Internal Admin Panel: menentukan menu apa saja yang muncul di sidebar setiap staf dan mencatat seluruh riwayat perubahan | Akun "Editor" yang login hanya melihat menu konten/halaman dan tidak melihat pengaturan RBAC/Custom CSS milik Super Admin |

> **Tips:** Ingin langsung melihat bukti visual sebelum dan sesudah perubahan? Lompat ke Bab 15 (Studi Kasus & Contoh Hasil Perubahan Nyata — Gambar 27 s.d. 30).

<a id="bab-2"></a>
## Bab 2: Panduan Website Publik (Tampilan Pengunjung)

> Mengenal bagian-bagian utama Website Publik (Top Bar, Header, Body, Footer, Dark Mode, Bahasa, Mobile) agar Anda tahu persis lokasi setiap elemen sebelum mengubahnya dari Admin Panel.

<a id="2-1-beranda-header-cookie"></a>
### 2.1 Anatomi Beranda: Top Bar, Header, Hero, Cookie Consent & WhatsApp

Halaman Beranda (/) terbagi menjadi 5 zona visual yang semuanya dapat diatur dari Admin Panel:

1) Top Bar (paling atas): teks pengumuman, nomor telepon, email, dan pemilih bahasa (diatur di Settings & Multilanguage). 2) Header Sticky: logo, nama situs, menu navigasi multi-level/Mega Menu, tombol Mode Gelap (◐), dan tombol CTA biru (diatur di Settings, Dynamic Menu, & Theme). 3) Area Isi/Hero: susunan section dari Visual Page Builder. 4) Footer (paling bawah): profil singkat, kolom tautan cepat, peta lokasi, newsletter, dan hak cipta. 5) Elemen Mengambang: Cookie Consent di kiri bawah dan tombol WhatsApp di kanan bawah.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Header, Footer & Settings + Dynamic Menu + Halaman & Page Builder (halaman Beranda) |
| **Tampil di Website Publik** | Halaman Utama (/) — dari Top Bar paling atas hingga Footer dan tombol mengambang di bawah |
| **Contoh Hasil Nyata** | Banner Cookie Consent tampil di kiri bawah; saat pengunjung mengklik "Setuju", preferensi tersimpan di browser dan banner langsung menghilang. |

![Gambar 1: Tampilan Beranda Website Publik (Light Mode) lengkap dengan Top Bar, Header, Hero Banner, Cookie Consent Banner, dan Tombol WhatsApp.](./manual-images/01-public-home-light.png)
*Gambar 1: Tampilan Beranda Website Publik (Light Mode) lengkap dengan Top Bar, Header, Hero Banner, Cookie Consent Banner, dan Tombol WhatsApp.*

<a id="2-2-dark-mode"></a>
### 2.2 Mode Gelap (Dark Mode) & Persistensi Preferensi

Pengunjung dapat mengklik ikon tombol ◐ di kanan atas Header untuk beralih seketika antara Light Mode dan Dark Mode. Warna gelap/terang diambil otomatis dari variabel tema yang diatur di menu Theme & Design.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Theme & Design (opsi "Aktifkan Tombol Dark Mode" & warna Dark Background/Surface/Text) |
| **Tampil di Website Publik** | Ikon ◐ di kanan atas Header Website Publik; mengubah latar & teks seluruh halaman |
| **Contoh Hasil Nyata** | Mengklik ikon ◐ mengubah latar putih menjadi gelap elegan (slate/navy) dan preferensi tetap tersimpan saat pindah halaman. |

![Gambar 2: Tampilan Beranda dalam Dark Mode setelah Cookie Consent disetujui (banner otomatis tertutup).](./manual-images/02-public-home-dark.png)
*Gambar 2: Tampilan Beranda dalam Dark Mode setelah Cookie Consent disetujui (banner otomatis tertutup).*

<a id="2-3-multilanguage-publik"></a>
### 2.3 Beralih Bahasa (Language Switcher)

Melalui tombol ID / EN di pojok kanan Top Bar, pengunjung dapat mengganti bahasa website. Label menu navigasi, judul halaman, ringkasan, isi konten, hingga alamat URL terlokalisasi (contoh: /about-us?lang=en) otomatis berubah. Jika terjemahan suatu item belum diisi, sistem otomatis menampilkan bahasa default (fallback) agar halaman tidak pernah kosong.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Menu Multilanguage (Daftar Bahasa & Editor Terjemahan) |
| **Tampil di Website Publik** | Tombol ID / EN di pojok kanan Top Bar (atau Header) dan seluruh teks halaman/menu |
| **Contoh Hasil Nyata** | Saat memilih EN (/?lang=en), menu "Beranda, Tentang Kami, Publikasi, Layanan, Kontak" berubah menjadi "Home, About Us, Publications, Services, Contact". |

![Gambar 3: Tampilan Website Publik dalam Bahasa Inggris (?lang=en) dengan label navigasi yang telah diterjemahkan.](./manual-images/03-public-home-en.png)
*Gambar 3: Tampilan Website Publik dalam Bahasa Inggris (?lang=en) dengan label navigasi yang telah diterjemahkan.*

<a id="2-4-mobile-responsif"></a>
### 2.4 Tampilan Responsif Mobile & Drawer Menu

Saat dibuka dari smartphone atau tablet, tata letak otomatis menyesuaikan lebar layar dan bar navigasi berubah menjadi tombol hamburger (☰) yang membuka Mobile Drawer Menu.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Dynamic Menu (lokasi "mobile" — jika kosong otomatis mengikuti menu "header") & visibility perangkat di Page Builder |
| **Tampil di Website Publik** | Layar smartphone (< 960px) — tombol ☰ di pojok kanan atas Header membuka panel menu tarik-turun |
| **Contoh Hasil Nyata** | Pada layar 390×844, seluruh menu tampil vertikal rapi sehingga mudah disentuh jari tanpa terpotong. |

![Gambar 4: Tampilan Website Publik pada perangkat Mobile (390×844) dengan Mobile Drawer Menu terbuka.](./manual-images/04-public-home-mobile.png)
*Gambar 4: Tampilan Website Publik pada perangkat Mobile (390×844) dengan Mobile Drawer Menu terbuka.*

<a id="2-5-halaman-tentang-layanan-kontak-berita"></a>
### 2.5 Halaman Dinamis: Tentang Kami (/tentang-kami)

Halaman Tentang Kami adalah contoh halaman CMS yang tersusun dari gabungan komponen statis (Two Column Visi & Misi, Timeline Sejarah) dan komponen dinamis (Profil Pimpinan & Bagan Struktur Organisasi) dari Visual Page Builder.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Halaman & Page Builder (pilih halaman "Tentang Kami") + Modul Konten (Profil Manajemen & Struktur Organisasi) |
| **Tampil di Website Publik** | URL /tentang-kami (atau klik menu "Tentang Kami" di Header) |
| **Contoh Hasil Nyata** | Menambah anggota pimpinan baru di modul Profil Manajemen otomatis memunculkan kartu profilnya di halaman /tentang-kami tanpa perlu mengedit halaman tersebut. |

![Gambar 5: Halaman Tentang Kami (/tentang-kami) dengan section Two Column Layout Visi & Misi serta Timeline Sejarah.](./manual-images/05-public-about.png)
*Gambar 5: Halaman Tentang Kami (/tentang-kami) dengan section Two Column Layout Visi & Misi serta Timeline Sejarah.*

<a id="2-6-halaman-layanan-capture"></a>
### 2.6 Halaman Layanan & Dokumen Resmi (/layanan)

Halaman /layanan secara otomatis menarik seluruh data berstatus Published dari modul Layanan (service) dan berkas resmi dari modul Dokumen & Download (document).

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Halaman & Page Builder (komponen Service List & Document Download) + Konten (modul Layanan & Dokumen) |
| **Tampil di Website Publik** | URL /layanan (klik menu "Layanan" di Header) |
| **Contoh Hasil Nyata** | Menambahkan 1 layanan baru di modul Konten → Layanan (Published) langsung menampilkan kartu layanan baru di halaman /layanan. |

![Gambar 6: Halaman Layanan (/layanan) dengan Service List dinamis dan Document Download.](./manual-images/06-public-services.png)
*Gambar 6: Halaman Layanan (/layanan) dengan Service List dinamis dan Document Download.*

<a id="2-7-halaman-kontak-capture"></a>
### 2.7 Halaman Kontak & Formulir Dinamis (/kontak)

Halaman /kontak menanamkan formulir dari Dynamic Form Builder (termasuk conditional field "Nama Instansi" yang otomatis muncul jika topik "Kemitraan & Kolaborasi" dipilih) serta peta lokasi.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Form Builder ("Formulir Kontak Resmi") + Halaman & Page Builder (halaman "Kontak") |
| **Tampil di Website Publik** | URL /kontak (klik menu "Kontak" atau tombol CTA "Hubungi Kami" di Header) |
| **Contoh Hasil Nyata** | Setiap pesan yang dikirim pengunjung langsung muncul di Admin Panel pada Dashboard ("Pesan Masuk Baru") dan tab Kiriman di Form Builder. |

![Gambar 7: Halaman Kontak (/kontak) menampilkan Formulir Kontak Resmi hasil Dynamic Form Builder.](./manual-images/07-public-contact-form.png)
*Gambar 7: Halaman Kontak (/kontak) menampilkan Formulir Kontak Resmi hasil Dynamic Form Builder.*

<a id="2-8-arsip-berita-capture"></a>
### 2.8 Halaman Arsip & Pencarian Berita (/berita)

Setiap jenis konten dari 17 modul memiliki halaman arsip dan detail otomatis (misalnya /berita, /artikel, /pengumuman, /agenda, /produk, /faq). Pengunjung dapat mencari berita lewat kolom pencarian dan mengklik judul untuk membaca detailnya.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Konten (19 Modul) → pilih modul Berita / Artikel / Pengumuman / dll. |
| **Tampil di Website Publik** | Halaman Arsip (/berita, /artikel, dst.) & Halaman Detail (/berita/:slug, /artikel/:slug) + menu dropdown Publikasi |
| **Contoh Hasil Nyata** | Artikel atau berita baru yang dipublikasikan otomatis muncul di urutan paling atas halaman arsip beserta ringkasan dan tanggal terbitnya. |

![Gambar 8: Halaman Arsip Berita (/berita) dengan fitur pencarian dan kartu publikasi dinamis.](./manual-images/08-public-news-archive.png)
*Gambar 8: Halaman Arsip Berita (/berita) dengan fitur pencarian dan kartu publikasi dinamis.*

<a id="bab-3"></a>
## Bab 3: Akses & Login Admin Panel

> Langkah masuk ke ruang kendali Admin Panel CMS dengan autentikasi aman.

<a id="3-1-langkah-login"></a>
### 3.1 Cara Login ke Admin Panel

Admin Panel dapat dibuka dengan mengetik alamat /admin di browser atau mengklik tautan "Admin Panel" pada bagian paling bawah Footer website publik.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Halaman Login (/admin) → setelah berhasil login langsung masuk ke Dashboard & Sidebar 11 Menu |
| **Tampil di Website Publik** | Tautan akses tersedia di Footer kanan bawah website publik ("Admin Panel") — halaman Admin sendiri tidak dapat diubah oleh pengunjung umum |
| **Contoh Hasil Nyata** | Login sebagai Super Administrator menampilkan seluruh 11 menu sidebar; login sebagai Editor hanya menampilkan menu konten yang diizinkan. |

**Langkah-langkah:**
1. Buka browser dan kunjungi http://domain-anda/admin.
2. Masukkan alamat Email akun CMS yang terdaftar.
3. Masukkan Kata Sandi Anda.
4. Klik tombol "Masuk ke Dashboard".
5. Menu sidebar di sisi kiri otomatis menyesuaikan dengan hak akses (RBAC) akun Anda.

> **Tips:** Untuk keluar dengan aman setelah selesai bekerja, klik tombol merah "Keluar" di kiri bawah sidebar.

![Gambar 9: Tampilan halaman Login Admin Panel (/admin).](./manual-images/09-admin-login.png)
*Gambar 9: Tampilan halaman Login Admin Panel (/admin).*

<a id="bab-4"></a>
## Bab 4: Dashboard Admin

> Pusat ringkasan statistik halaman, konten, kunjungan pengunjung, pesan formulir masuk, antrian persetujuan, storage, dan kesehatan sistem.

<a id="4-1-membaca-dashboard"></a>
### 4.1 Fitur dan Metrik pada Dashboard

Dashboard adalah halaman pertama yang tampil setelah login. Seluruh angka di dalamnya dibaca secara langsung (live) dari database.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → Menu "Dashboard" (halaman utama setelah login) |
| **Tampil di Website Publik** | Tidak tampil ke publik — justru merekam & merangkum hasil interaksi pengunjung dari Website Publik secara real-time |
| **Contoh Hasil Nyata** | Begitu pengunjung mengisi form di /kontak atau membuka /layanan, angka "Pesan Masuk Baru" dan "Kunjungan Halaman" langsung meningkat dan muncul di panel pratinjau Dashboard. |

- Quick Actions (Baris Atas): Tombol pintas + Halaman Baru, + Konten Baru, Unggah Media, dan Lihat Website Publik.
- 6 Kartu Statistik Utama: Total Halaman (& jumlah published), Berita & Artikel, Kunjungan Halaman, Pengguna Aktif, Pesan Masuk Baru, dan Konten Menunggu Persetujuan (status review).
- Konten Terbaru: 8 item konten terakhir yang dibuat/diedit beserta lencana statusnya.
- Pesan Masuk & Antrian Review: Pratinjau cepat pesan formulir terbaru dan daftar konten yang menunggu persetujuan.
- Kesehatan Sistem, Storage & Aktivitas Terakhir: Status server (HEALTHY), memori RSS, total ruang upload terpakai, Cache Hit Rate, dan ringkasan Audit Trail.

![Gambar 10: Dashboard Admin CMS menampilkan statistik aktual, pesan masuk, status kesehatan server, dan aktivitas audit.](./manual-images/10-admin-dashboard.png)
*Gambar 10: Dashboard Admin CMS menampilkan statistik aktual, pesan masuk, status kesehatan server, dan aktivitas audit.*

<a id="bab-5"></a>
## Bab 5: Dynamic Page Management & Visual Page Builder (27 Komponen)

> Membuat halaman baru tanpa coding, menyusun tata letak dengan 27 komponen drag & drop, mengatur SEO/template/jadwal tayang, serta mengembalikan (restore) revisi lama.

<a id="5-1-membuat-halaman-dan-builder"></a>
### 5.1 Membuat Halaman & Menyusun Section di Visual Page Builder

Menu "Halaman & Page Builder" digunakan untuk membuat halaman web mandiri (seperti Beranda, Profil, Beasiswa, Promo, Landing Page) dan menyusun blok tampilannya dari atas ke bawah secara visual.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → "Halaman & Page Builder" → Tab "Visual Builder" |
| **Tampil di Website Publik** | Tampil sebagai Area Isi Utama (Body) pada alamat URL halaman: /{slug} (atau / jika ditandai sebagai Halaman Utama / Homepage) |
| **Contoh Hasil Nyata** | Menambahkan komponen Hero Banner + Contact Form pada halaman slug "beasiswa-2027" lalu menerbitkannya membuat halaman /beasiswa-2027 langsung tampil lengkap (lihat contoh hasil nyata di Gambar 27). |

**Langkah-langkah:**
1. Ketik judul halaman baru di kolom kanan atas lalu klik "+ Buat Halaman". Halaman baru tersimpan sebagai Draft.
2. Klik nama halaman di panel kiri ("Daftar Halaman") untuk membukanya. Gunakan tombol "Duplikasi" jika ingin menyalin halaman yang sudah ada.
3. Pada tab "Visual Builder", klik salah satu dari 27 komponen di daftar "Component Registry" untuk menambahkannya ke halaman.
4. Seret & lepas (Drag & Drop) baris section pada panel kanan ("Susunan Section") untuk mengubah urutan tampil dari atas ke bawah.
5. Klik tombol "Konfigurasi" pada section mana pun untuk mengatur Judul Section, Status Aktif/Nonaktif, Sumber Data (Statis / Dinamis dari DB), Warna & Spacing, Animasi, Visibilitas Perangkat (Desktop/Tablet/Mobile), serta Konten JSON.
6. Klik "Simpan Section". Urutan dan tampilan pada halaman publik langsung berubah seketika.

![Gambar 11: Visual Page Builder menampilkan daftar halaman, Component Registry (27 komponen), susunan section drag & drop, dan panel konfigurasi section.](./manual-images/11-admin-pages-builder.png)
*Gambar 11: Visual Page Builder menampilkan daftar halaman, Component Registry (27 komponen), susunan section drag & drop, dan panel konfigurasi section.*

<a id="5-2-daftar-27-komponen"></a>
### 5.2 Daftar Lengkap 27 Komponen Page Builder & Hasil Tampilnya

Seluruh 27 komponen di bawah ini dapat dipasang berulang kali dan dikombinasikan bebas di halaman mana pun. Komponen bertanda "Ya" pada kolom Data Dinamis akan otomatis menampilkan data terbaru dari modul Konten terkait tanpa perlu diedit manual.

| No | Tipe Komponen | Data Dinamis | Tampil Seperti Apa di Halaman Publik? |
| --- | --- | --- | --- |
| 1 | Hero Banner (hero_banner) | Ya (banner) | Blok pembuka besar di atas halaman dengan lencana, judul besar, deskripsi, gambar, dan 2 tombol aksi |
| 2 | Image Slider (image_slider) | Ya (banner) | Banner geser (carousel) otomatis dengan tombol panah kiri/kanan dan titik indikator |
| 3 | Text Editor (text_editor) | Statis | Paragraf teks terformat (heading, tebal, miring, daftar poin, tautan) tersanitasi |
| 4 | Image (image) | Statis | Gambar tunggal responsif (lazy-load) lengkap dengan keterangan/caption di bawahnya |
| 5 | Video (video) | Ya (video_gallery) | Pemutar video MP4/WebM atau bingkai embed YouTube/Vimeo responsif |
| 6 | Button (button) | Statis | Tombol aksi menonjol (Primary / Secondary / Outline) rata kiri, tengah, atau kanan |
| 7 | Card (card) | Statis | Deretan kartu bergambar dengan judul, ringkasan singkat, dan tombol baca selengkapnya |
| 8 | Grid Layout (grid_layout) | Statis | Kotak informasi berjajar rapi dalam 2, 3, atau 4 kolom |
| 9 | Two Column Layout | Statis | Dua kolom berdampingan (cocok untuk Visi & Misi atau Teks + Foto) |
| 10 | Three Column Layout | Statis | Tiga kolom sejajar untuk menonjolkan 3 keunggulan atau pilar utama |
| 11 | Product List (product_list) | Ya (product) | Daftar kartu produk terbaru otomatis dari modul Konten → Produk |
| 12 | Service List (service_list) | Ya (service) | Daftar kartu layanan aktif otomatis dari modul Konten → Layanan (contoh: Gambar 6) |
| 13 | News List (news_list) | Ya (news) | Daftar berita/artikel terbaru lengkap dengan tombol "Lihat Semua" ke halaman arsip |
| 14 | Gallery (gallery) | Ya (photo_gallery) | Grid galeri foto responsif dengan judul dan caption |
| 15 | Testimonial (testimonial) | Ya (testimonial) | Kartu kutipan testimoni lengkap dengan nama, jabatan, dan instansi pemberi testimoni |
| 16 | FAQ Accordion (faq_accordion) | Ya (faq) | Daftar tanya-jawab yang bisa diklik untuk membuka/menutup jawabannya |
| 17 | Counter & Statistik | Statis | Deretan kotak angka besar (mis. 15.000+ Mahasiswa, 98% Lulusan Terserap) |
| 18 | Timeline (timeline) | Statis | Garis waktu vertikal kronologis untuk sejarah, tahapan seleksi, atau roadmap (contoh: Gambar 5) |
| 19 | Organization Structure | Ya (org_structure) | Bagan hierarki unit dan jabatan organisasi dari modul Struktur Organisasi |
| 20 | Team Member (team_member) | Ya (management_profile) | Kartu foto/inisial, nama, dan jabatan tim manajemen/pimpinan |
| 21 | Client & Partner Logo | Ya (partner) | Deretan kotak logo mitra, sponsor, atau instansi kerja sama |
| 22 | Call to Action (call_to_action) | Statis | Kotak ajakan berwarna menonjol dengan teks persuasi dan tombol aksi |
| 23 | Contact Form (contact_form) | Form Builder | Menampilkan formulir interaktif dari Form Builder langsung di halaman (contoh: Gambar 7 & 29) |
| 24 | Maps (maps) | Statis | Peta lokasi interaktif Google Maps atau OpenStreetMap |
| 25 | Document Download | Ya (document) | Daftar dokumen resmi lengkap dengan tombol unduh berkas (contoh: Gambar 6) |
| 26 | Tabs (tabs) | Statis | Panel tab klik-pindah untuk merangkum banyak informasi tanpa membuat halaman terlalu panjang |
| 27 | Divider & Spacer | Statis | Garis pemisah horizontal atau ruang kosong vertikal antar bagian |

<a id="5-3-pengaturan-halaman-seo"></a>
### 5.3 Pengaturan Halaman, Permalink, Template, Workflow & SEO

Tab "Pengaturan & SEO" mengendalikan alamat URL halaman, jenis layout template (Default, Landing, Full Width, Sidebar Kiri/Kanan, Blank Canvas), status tayang (Draft, Review, Published, Archived), jadwal tayang otomatis, penanda Halaman Utama (Homepage), serta judul/deskripsi SEO di Google.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Halaman & Page Builder → pilih halaman → Tab "Pengaturan & SEO" |
| **Tampil di Website Publik** | Menentukan URL publik (/{slug} atau custom permalink), judul tab browser (<title>), pratinjau share media sosial (Open Graph), dan kemunculan di /sitemap.xml |
| **Contoh Hasil Nyata** | Mengubah status halaman dari "Draft" ke "Published" membuat halaman langsung bisa dibuka publik (sebelumnya 404 untuk tamu) dan otomatis terdaftar di /sitemap.xml. |

**Langkah-langkah:**
1. Klik tab "Pengaturan & SEO" pada halaman yang sedang dibuka.
2. Atur Slug URL (mis. beasiswa-2027) atau Custom Permalink (mis. /program/beasiswa-2027).
3. Ubah Status Publikasi ke "Published" agar halaman dapat diakses pengunjung (gunakan "Live Preview" untuk mengecek saat masih Draft).
4. Isi SEO Meta Title & Meta Description lalu klik "Simpan Perubahan Halaman".

![Gambar 12: Tab Pengaturan & SEO Halaman mencakup slug, custom permalink, template, workflow status, jadwal publikasi, dan metadata SEO.](./manual-images/12-admin-pages-settings.png)
*Gambar 12: Tab Pengaturan & SEO Halaman mencakup slug, custom permalink, template, workflow status, jadwal publikasi, dan metadata SEO.*

<a id="5-4-revisi-restore"></a>
### 5.4 Revision History & Restore Versi Sebelumnya

Setiap kali halaman atau susunan section disimpan, sistem otomatis menyimpan salinan cadangan versi (snapshot) di database sehingga Anda selalu bisa membatalkan kesalahan edit dengan 1 klik.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Halaman & Page Builder → pilih halaman → Tab "Revisi (N)" |
| **Tampil di Website Publik** | Mengembalikan seluruh isi teks dan urutan section pada URL publik halaman tersebut ke kondisi persis seperti versi yang dipilih |
| **Contoh Hasil Nyata** | Jika teks atau banner halaman tidak sengaja terhapus pada versi #4, klik "Restore Versi Ini" pada versi #3 → tampilan publik langsung kembali utuh seperti versi #3. |

**Langkah-langkah:**
1. Klik tab "Revisi (N)" pada halaman terkait.
2. Periksa daftar versi, catatan perubahan, nama editor, dan waktu simpan.
3. Klik tombol "Restore Versi Ini" pada versi yang diinginkan.
4. Refresh halaman publik untuk melihat konten dan section kembali seperti semula.

![Gambar 13: Tab Riwayat Revisi Halaman lengkap dengan tombol Restore Versi Ini.](./manual-images/13-admin-pages-revisions.png)
*Gambar 13: Tab Riwayat Revisi Halaman lengkap dengan tombol Restore Versi Ini.*

<a id="bab-6"></a>
## Bab 6: Dynamic Menu Management

> Mengelola menu navigasi Header, Footer, Sidebar, dan Mobile secara dinamis dengan submenu bertingkat, Mega Menu, drag & drop urutan, dan sakelar aktif/nonaktif instan.

<a id="6-1-kelola-menu"></a>
### 6.1 Membuat Menu, Submenu Multi-Level & Menghubungkan ke Halaman CMS

Semua tautan navigasi yang diklik pengunjung pada website berasal dari modul "Dynamic Menu". Anda dapat menghubungkan item menu ke Halaman CMS, Kategori Konten, tautan internal (/berita), maupun tautan eksternal (https://...).

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → Menu "Dynamic Menu" (pilih grup lokasi: Header, Footer, Sidebar, atau Mobile) |
| **Tampil di Website Publik** | Lokasi "header" tampil di bar navigasi atas semua halaman; "footer" di kolom tautan bawah; "sidebar" pada halaman bertemplate Sidebar; "mobile" pada menu ☰ di HP |
| **Contoh Hasil Nyata** | Menambahkan item "Beasiswa 2027" bertipe Halaman CMS ke menu Header → tombol "Beasiswa 2027" langsung tampil di bar navigasi atas dan saat diklik membuka /beasiswa-2027 (lihat Gambar 27). |

**Langkah-langkah:**
1. Pilih lokasi menu di panel kiri ("Daftar Menu", mis. Navigasi Utama / header).
2. Isi Label menu (mis. "Beasiswa 2027") dan pilih Tipe Link (mis. "Halaman CMS", lalu pilih halamannya dari dropdown).
3. Jika ingin menjadikannya submenu, pilih menu induknya pada dropdown "Submenu dari".
4. Centang "Aktifkan Mega Menu" pada menu induk jika ingin panel dropdown lebar multi-kolom dengan deskripsi.
5. Klik "+ Tambah ke Menu". Seret & lepas (drag & drop) item di panel kanan untuk mengubah urutan kiri-ke-kanan.
6. Klik tombol "Preview Struktur Menu" untuk memastikan hierarki sudah benar sebelum mengecek Website Publik.

> **Tips:** Ingin menyembunyikan menu sementara tanpa menghapusnya? Klik badge hijau "Aktif" menjadi abu-abu "Nonaktif" — menu tersebut seketika hilang dari Website Publik.

![Gambar 14: Halaman Dynamic Menu Management lengkap dengan daftar lokasi menu, form item multi-level/Mega Menu, drag & drop urutan, dan panel Preview Struktur Menu.](./manual-images/14-admin-menus.png)
*Gambar 14: Halaman Dynamic Menu Management lengkap dengan daftar lokasi menu, form item multi-level/Mega Menu, drag & drop urutan, dan panel Preview Struktur Menu.*

<a id="bab-7"></a>
## Bab 7: Dynamic Content Management (19 Modul)

> Mengelola 17 modul konten publikasi ditambah Kategori dan Tags dengan pencarian, filter status, dan halaman arsip/detail publik otomatis.

<a id="7-1-kelola-17-modul"></a>
### 7.1 Mengelola 17 Modul Konten & Lokasi Tampil Masing-Masing

Menu "Konten (19 Modul)" menyediakan satu tempat terpadu untuk menulis berita, artikel, pengumuman, agenda, katalog produk/layanan, dokumen unduhan, FAQ, testimoni, hingga struktur organisasi. Setiap modul memiliki halaman arsip dan detail publik sendiri, sekaligus dapat ditarik otomatis ke komponen Page Builder.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → "Konten (19 Modul)" → pilih tombol pil modul yang diinginkan |
| **Tampil di Website Publik** | 1) Halaman Arsip & Detail khusus masing-masing modul (lihat kolom URL pada tabel di bawah), 2) Section dinamis Page Builder di Beranda/Tentang/Layanan, 3) Otomatis masuk ke /sitemap.xml |
| **Contoh Hasil Nyata** | Membuat & menerbitkan Artikel baru di modul Artikel → langsung terbuka di /artikel/:slug dengan tata letak artikel lengkap (lihat contoh hasil nyata di Gambar 30). |

**Langkah-langkah:**
1. Pilih jenis modul konten pada deretan tombol di atas (mis. Berita atau Artikel).
2. Klik "+ Tambah [Modul]", isi Judul, Kategori, Status ("Published" agar langsung tampil), Ringkasan, Isi Konten HTML, dan Metadata JSON bila perlu.
3. Klik "Simpan". Klik tautan "Lihat" di kolom Aksi untuk langsung membuka hasil jadinya di Website Publik.

| No | Modul Konten | Tampil di URL Publik | Tampil Juga di Komponen Page Builder |
| --- | --- | --- | --- |
| 1 | Berita (news) | /berita & /berita/:slug | News List (Beranda) |
| 2 | Artikel (article) | /artikel & /artikel/:slug | News List (dengan sumber artikel) |
| 3 | Pengumuman (announcement) | /pengumuman & /pengumuman/:slug | News List / Arsip Publikasi |
| 4 | Agenda Kegiatan (event) | /agenda & /agenda/:slug | Daftar Agenda / Arsip |
| 5 | Produk (product) | /produk & /produk/:slug | Product List |
| 6 | Layanan (service) | /layanan & /layanan/:slug | Service List (Halaman Layanan — Gambar 6) |
| 7 | Portfolio (portfolio) | /portfolio & /portfolio/:slug | Grid / Arsip Portfolio |
| 8 | Galeri Foto (photo_gallery) | /galeri-foto | Gallery |
| 9 | Galeri Video (video_gallery) | /galeri-video | Video |
| 10 | Dokumen & Download (document) | /dokumen | Document Download (Halaman Layanan — Gambar 6) |
| 11 | Karier & Lowongan (career) | /karier & /karier/:slug | Halaman Arsip Karier |
| 12 | FAQ (faq) | /faq | FAQ Accordion |
| 13 | Testimonial (testimonial) | /testimonial | Testimonial (Beranda) |
| 14 | Mitra & Pelanggan (partner) | /mitra | Client & Partner Logo (Beranda) |
| 15 | Struktur Organisasi (org_structure) | /struktur-organisasi | Organization Structure (Tentang Kami) |
| 16 | Profil Manajemen (management_profile) | /manajemen | Team Member (Tentang Kami) |
| 17 | Banner & Slider (banner) | /banner | Hero Banner / Image Slider |

![Gambar 15: Antarmuka Dynamic Content Management dengan pemilih 17 modul konten, filter status, pencarian, dan aksi CRUD.](./manual-images/15-admin-content-modules.png)
*Gambar 15: Antarmuka Dynamic Content Management dengan pemilih 17 modul konten, filter status, pencarian, dan aksi CRUD.*

<a id="7-2-kategori-tags"></a>
### 7.2 Mengelola Kategori (Modul #18) & Tags (Modul #19)

Kategori dan Tags membantu pengunjung menyaring berita/artikel berdasarkan topik. Kategori juga bisa langsung dipilih sebagai tujuan tautan pada Dynamic Menu.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Konten (19 Modul) → klik tombol "Kategori" atau "Tags" di kanan atas |
| **Tampil di Website Publik** | Tampil sebagai lencana/filter topik pada halaman Arsip (?category=slug) dan dapat dipasang sebagai item navigasi di Menu Header/Footer |
| **Contoh Hasil Nyata** | Membuat kategori "Beasiswa" di modul Artikel lalu memilihnya pada artikel baru membuat pengunjung bisa memfilter khusus artikel bertopik Beasiswa. |

![Gambar 16: Halaman pengelolaan Kategori per modul konten (dan tab Tags di sebelahnya).](./manual-images/16-admin-content-categories.png)
*Gambar 16: Halaman pengelolaan Kategori per modul konten (dan tab Tags di sebelahnya).*

<a id="bab-8"></a>
## Bab 8: Media Library & Optimasi Gambar WebP

> Pusat unggah gambar dan berkas (drag & drop), folder, kompresi WebP otomatis, alt text SEO, dan pelacakan lokasi pemakaian file.

<a id="8-1-upload-optimasi"></a>
### 8.1 Mengunggah, Mengorganisasi Folder & Mengoptimasi Media

Semua gambar (PNG/JPG/WebP/SVG) dan dokumen (PDF/DOCX/XLSX) dikelola melalui Media Library. Setiap gambar yang diunggah otomatis dikompres dan dikonversi ke format WebP oleh mesin Sharp agar halaman publik ringan dan cepat dibuka.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → Menu "Media Library" |
| **Tampil di Website Publik** | Setiap berkas tersimpan di alamat /uploads/... dan akan tampil di Website Publik saat URL-nya dipasang di Logo/Favicon (Settings), Gambar Hero/Card/Galeri (Page Builder), atau Lampiran Konten/Dokumen |
| **Contoh Hasil Nyata** | Mengunggah file logo PNG → sistem otomatis menghasilkan versi .webp lebih ringan → salin URL WebP ke Settings "URL Logo" → logo baru langsung tampil tajam di Header Website Publik (lihat Gambar 28). |

**Langkah-langkah:**
1. Buka menu "Media Library". Opsional: buat folder di panel kiri (mis. "Logo", "Banner", "Dokumen").
2. Seret & lepas file ke area kotak putus-putus atau klik "+ Unggah File".
3. Klik kartu file untuk melihat panel detail kanan: dimensi piksel, ukuran file, URL Asli, URL WebP, dan jumlah halaman/konten yang memakai file tersebut.
4. Isi Alt Text (penting untuk SEO Google Images) dan Caption lalu klik "Simpan".
5. Salin URL WebP untuk digunakan pada Settings, Page Builder, atau Konten.

![Gambar 17: Media Library dengan area drag & drop upload, folder, lencana WebP, serta panel metadata dan informasi penggunaan file.](./manual-images/17-admin-media-library.png)
*Gambar 17: Media Library dengan area drag & drop upload, folder, lencana WebP, serta panel metadata dan informasi penggunaan file.*

<a id="bab-9"></a>
## Bab 9: Dynamic Form Builder & Manajemen Kiriman

> Membuat formulir pendaftaran/kontak/survei dengan 10 tipe field, memasangnya ke halaman publik, menerima pesan masuk, dan ekspor CSV/Excel.

<a id="9-1-membuat-form"></a>
### 9.1 Membuat Formulir & Mengatur 10 Tipe Field

Form Builder memungkinkan Anda membuat berbagai jenis formulir (Kontak, Pendaftaran Beasiswa, Pengaduan, Survei, Lamaran Kerja) tanpa perlu programmer, lalu menempelkannya ke halaman mana saja lewat Page Builder.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → "Form Builder" → Tab "Desain Field" (lalu sematkan melalui Page Builder → komponen "Contact Form") |
| **Tampil di Website Publik** | Tampil di dalam halaman publik tempat komponen Contact Form dipasang (contoh: /kontak pada Gambar 7 atau /beasiswa-2027 pada Gambar 29) |
| **Contoh Hasil Nyata** | Membuat "Formulir Pendaftaran Beasiswa 2027" berisi field Nama, Email, dan Dropdown Jalur Beasiswa → setelah dipasang di halaman /beasiswa-2027, pengunjung langsung bisa mengisi dan mengirim datanya (lihat Gambar 29). |

**Langkah-langkah:**
1. Buka "Form Builder", ketik nama formulir baru lalu klik "+ Buat Formulir".
2. Atur Email Notifikasi (opsional) dan Label Tombol Kirim.
3. Klik "+ Tambah Field" untuk menambahkan pertanyaan, pilih tipe field, isi opsi (untuk dropdown/radio/checkbox), dan centang "Wajib" jika harus diisi.
4. Klik "Simpan Formulir", catat slug formulir, lalu pasangkan di Page Builder menggunakan komponen Contact Form.

| Tipe Field | Tampil Sebagai Input Apa & Validasi Otomatisnya |
| --- | --- |
| text | Kotak ketik 1 baris (mendukung batas min/maks karakter) |
| textarea | Kotak ketik lebar multi-baris untuk pesan atau alamat |
| email | Kotak email dengan pemeriksaan format alamat email otomatis |
| number | Kotak angka numerik (mendukung batas nilai minimum/maksimum) |
| phone | Kotak nomor telepon / WhatsApp |
| date | Pemilih tanggal kalender (date picker) |
| dropdown | Daftar pilihan tarik-turun (opsi dipisahkan tanda koma) |
| radio | Pilihan tunggal bulat (radio button) |
| checkbox | Kotak centang (persetujuan atau pilihan ganda) |
| file | Tombol pilih file lampiran aman (divalidasi server) |

![Gambar 18: Dynamic Form Builder menampilkan editor field, tipe input, opsi pilihan, dan status wajib isi.](./manual-images/18-admin-forms-builder.png)
*Gambar 18: Dynamic Form Builder menampilkan editor field, tipe input, opsi pilihan, dan status wajib isi.*

<a id="9-2-kiriman-export"></a>
### 9.2 Melihat Data Kiriman Pengunjung & Export CSV / Excel

Begitu pengunjung menekan tombol Kirim pada website publik, data melewati pemeriksaan anti-spam honeypot lalu langsung masuk ke daftar Kiriman Admin.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Form Builder → pilih formulir → Tab "Kiriman (N)" (ringkasannya juga tampil di Dashboard Admin) |
| **Tampil di Website Publik** | Pengunjung menerima pesan konfirmasi hijau tepat di bawah formulir (lihat Gambar 29); data isian hanya dapat dilihat oleh Admin yang berwenang |
| **Contoh Hasil Nyata** | Klik "Export Excel" langsung mengunduh file .xlsx rapi berisi seluruh kolom jawaban pendaftar yang siap dibuka di Microsoft Excel. |

**Langkah-langkah:**
1. Klik tab "Kiriman (N)" pada formulir yang dipilih.
2. Ubah status tindak lanjut (New, Read, Replied, Spam, Archived) untuk menandai progres layanan tim Anda.
3. Klik "Export CSV" atau "Export Excel" untuk mengunduh rekap data kiriman.

![Gambar 19: Tab Kiriman Formulir menampilkan data isian pengunjung, manajemen status, serta tombol Export CSV dan Export Excel.](./manual-images/19-admin-forms-submissions.png)
*Gambar 19: Tab Kiriman Formulir menampilkan data isian pengunjung, manajemen status, serta tombol Export CSV dan Export Excel.*

<a id="bab-10"></a>
## Bab 10: Theme Customization & Design Tokens

> Mengubah identitas warna, font, gaya tombol, radius sudut, mode gelap, dan Custom CSS untuk seluruh website dengan pratinjau langsung (Live Preview).

<a id="10-1-kustomisasi-tema"></a>
### 10.1 Mengatur Warna, Tipografi, Gaya Tombol & Live Preview

Menu "Theme & Design" mengubah tampilan seluruh Website Publik secara serentak menggunakan Design Tokens (CSS Variables) tanpa menyentuh file CSS.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → Menu "Theme & Design" (dilengkapi panel Live Preview di sebelah kanan) |
| **Tampil di Website Publik** | Memengaruhi SELURUH halaman Website Publik: warna Top Bar, tombol CTA Header, tombol Hero, warna link aktif, kartu konten, gaya sudut tombol/kartu, font teks, hingga Dark Mode |
| **Contoh Hasil Nyata** | Mengubah Primary Color dari Biru (#1d4ed8) ke Hijau Zamrud (#059669) dan Button Style ke "Pill" langsung mengubah tampilan Beranda secara menyeluruh (bandingkan Gambar 1 vs Gambar 28). |

**Langkah-langkah:**
1. Buka menu "Theme & Design".
2. Pilih warna Primary, Secondary, Accent, Background, Surface, Text, serta warna Dark Mode.
3. Atur Font Family, ukuran font, lebar kontainer, Border Radius, gaya judul, dan gaya tombol (Solid / Pill / Outline / Soft).
4. Khusus Super Admin: dapat menambahkan Custom CSS terbatas di kotak bawah (sistem otomatis menolak kode berbahaya seperti javascript: atau @import).
5. Klik "Simpan & Terapkan Tema". Cek perubahan langsung pada panel "Live Preview Website Publik" di kanan, atau klik "Reset Default Theme" untuk kembali ke gaya awal.

![Gambar 20: Halaman Theme Customization dengan Design Tokens, Color Pickers, Custom CSS terbatas, dan Live Preview Website Publik berdampingan.](./manual-images/20-admin-theme.png)
*Gambar 20: Halaman Theme Customization dengan Design Tokens, Color Pickers, Custom CSS terbatas, dan Live Preview Website Publik berdampingan.*

<a id="bab-11"></a>
## Bab 11: Dynamic Header, Footer & General Settings

> Mengatur logo, favicon, nama website, Top Bar, tombol CTA Header, kolom Footer, tombol WhatsApp, Cookie Consent, SMTP, Maintenance Mode, Cache, dan Backup Database.

<a id="11-1-konfigurasi-umum"></a>
### 11.1 Identitas Website, Header, Footer, SEO, SMTP, Cache & Backup

Semua elemen global yang muncul di bagian atas (Header), bagian bawah (Footer), dan sudut layar Website Publik dikendalikan dari menu "Header, Footer & Settings".

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → Menu "Header, Footer & Settings" |
| **Tampil di Website Publik** | 1) Bar paling atas (Top Bar & info kontak), 2) Header (Logo, Nama Situs, Tagline, tombol CTA), 3) Footer paling bawah (Deskripsi, Kolom Tautan, Peta, Newsletter, Copyright), 4) Sudut layar (Cookie Consent & tombol WhatsApp), 5) Halaman Maintenance 503 bila Mode Maintenance aktif |
| **Contoh Hasil Nyata** | Mengisi URL Logo WebP, mengubah Nama Situs menjadi "Kampus Nusantara Digital", dan memperbarui teks Top Bar & Copyright langsung terlihat di bagian atas dan bawah Beranda (lihat Gambar 28). |

**Langkah-langkah:**
1. Ubah pengaturan pada blok yang diinginkan.
2. Klik tombol biru "Simpan Seluruh Pengaturan" di bagian bawah.
3. Refresh Website Publik untuk melihat perubahan secara instan.

- Identitas Website & Perusahaan: Nama Website, Tagline, URL Logo & Favicon (dari Media Library), Alamat, Telepon, Email Resmi, Nomor WhatsApp, dan Embed Peta.
- Header & Footer Dinamis: Sakelar Top Bar, Sticky Header, Tombol CTA Header (Label & URL), Teks Copyright & Deskripsi Footer, Newsletter, Peta Footer, Tombol WhatsApp Mengambang, Kolom Footer JSON, dan Social Media JSON.
- SEO, Analytics, Maintenance & Cookie Consent: Akhiran Judul SEO, Meta Description default, ID Google Analytics, isi /robots.txt, Sakelar Mode Maintenance (menampilkan halaman perawatan 503 bagi tamu, sementara Admin tetap bisa melihat situs), dan Sakelar Banner Cookie Consent.
- SMTP, Cache & Backup Database: Konfigurasi server email SMTP + tombol "Uji SMTP", tombol "Bersihkan Cache", dan "+ Buat Backup DB" untuk menyimpan salinan database.

![Gambar 21: Halaman General Settings, Header & Footer lengkap dengan tombol Bersihkan Cache dan Buat Backup DB.](./manual-images/21-admin-settings.png)
*Gambar 21: Halaman General Settings, Header & Footer lengkap dengan tombol Bersihkan Cache dan Buat Backup DB.*

<a id="bab-12"></a>
## Bab 12: Multilanguage (Bahasa & Terjemahan)

> Mengelola bahasa aktif (ID & EN), menambah bahasa baru, dan menerjemahkan menu, halaman, konten, serta alamat URL terlokalisasi.

<a id="12-1-kelola-bahasa-terjemahan"></a>
### 12.1 Menambah Bahasa & Mengisi Terjemahan

Secara bawaan tersedia Bahasa Indonesia (id, default/fallback) dan Bahasa Inggris (en). Anda dapat menambah bahasa lain (mis. Arab/RTL, Jepang, Melayu) dan menerjemahkan setiap item menu, halaman, maupun artikel.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → Menu "Multilanguage" |
| **Tampil di Website Publik** | Tombol pemilih bahasa (ID / EN / bahasa baru) di pojok kanan Top Bar, serta teks menu, judul/isi halaman, dan URL terlokalisasi (mis. /about-us?lang=en) |
| **Contoh Hasil Nyata** | Setelah mengisi terjemahan EN untuk menu dan halaman, pengunjung yang mengklik tombol "EN" langsung melihat tampilan berbahasa Inggris seperti pada Gambar 3. |

**Langkah-langkah:**
1. Panel kiri ("Daftar Bahasa"): isi Kode (mis. ms), Nama, dan Native Name lalu klik "+ Tambah Bahasa" untuk menambah bahasa baru.
2. Panel kanan ("Editor Terjemahan"): pilih Bahasa tujuan, pilih Jenis Entitas (Halaman CMS / Item Menu / Konten), lalu pilih itemnya.
3. Ketik terjemahan Judul/Label, Slug URL (mis. tentang-kami → about-us), dan Ringkasan, lalu klik "Simpan Terjemahan".

![Gambar 22: Halaman Multilanguage Management untuk manajemen bahasa aktif dan editor terjemahan menu, halaman, konten, serta slug.](./manual-images/22-admin-multilanguage.png)
*Gambar 22: Halaman Multilanguage Management untuk manajemen bahasa aktif dan editor terjemahan menu, halaman, konten, serta slug.*

<a id="bab-13"></a>
## Bab 13: SEO, XML Sitemap, Robots.txt & Redirect Management

> Mengalihkan tautan lama ke tautan baru (301/302) agar tidak muncul error 404, serta memeriksa /sitemap.xml dan /robots.txt dinamis.

<a id="13-1-kelola-redirect"></a>
### 13.1 Membuat Aturan Redirect 301/302 & Memverifikasi Sitemap

Jika Anda mengganti alamat (slug) suatu halaman atau memindahkan tautan dari website lama, buat aturan Redirect agar pengunjung dan mesin pencari Google otomatis diarahkan ke halaman baru.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → Menu "SEO & Redirects" |
| **Tampil di Website Publik** | Bekerja di balik layar saat pengunjung/Google membuka Path Lama di browser (otomatis pindah ke Target Baru), serta memperbarui file publik /sitemap.xml dan /robots.txt |
| **Contoh Hasil Nyata** | Menambahkan redirect "/profil-lama" → "/tentang-kami" (301): setiap orang yang mengklik tautan lama "/profil-lama" langsung mendarat mulus di "/tentang-kami" dan angka "Hits" di Admin naik +1. |

**Langkah-langkah:**
1. Buka menu "SEO & Redirects".
2. Isi Path Lama (mis. /profil-lama), Target Baru (mis. /tentang-kami), dan pilih kode HTTP (301 Permanent atau 302 Temporary).
3. Klik "+ Tambah Redirect".
4. Gunakan tombol pintas "Buka /sitemap.xml ↗" dan "Buka /robots.txt ↗" di kanan atas untuk meninjau file SEO publik.

![Gambar 23: Halaman SEO & Redirect Management beserta hit counter dan pintasan ke XML Sitemap dan Robots.txt.](./manual-images/23-admin-redirects.png)
*Gambar 23: Halaman SEO & Redirect Management beserta hit counter dan pintasan ke XML Sitemap dan Robots.txt.*

<a id="bab-14"></a>
## Bab 14: User Management, RBAC & Audit Trail

> Mengatur akun staf pengelola, hak akses (Role & Permission) per menu/aksi, serta memantau catatan jejak aktivitas (Audit Log).

<a id="14-1-manajemen-pengguna"></a>
### 14.1 Manajemen Pengguna (Users)

Pada tab "Pengguna", administrator menambah akun staf baru (mis. staf Humas, Editor Berita, Reviewer) beserta perannya, atau menonaktifkan akun staf yang sudah tidak bertugas.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Sidebar Admin → "Users, RBAC & Audit" → Tab "Pengguna" |
| **Tampil di Website Publik** | Internal Admin Panel — menentukan siapa saja yang bisa login di /admin (nama penulis konten juga dapat tampil sebagai byline di artikel publik seperti "Oleh Super Administrator" pada Gambar 30) |
| **Contoh Hasil Nyata** | Menambah akun staf baru dengan role "Editor" → staf tersebut bisa langsung login di /admin menggunakan email & kata sandinya. |

**Langkah-langkah:**
1. Buka menu "Users, RBAC & Audit" → Tab "Pengguna".
2. Isi Nama Lengkap, Email, Kata Sandi (minimal 8 karakter), pilih Role, lalu klik "+ Tambah User".
3. Klik "Hapus" pada baris pengguna untuk menonaktifkan akun dan mencabut sesi loginnya seketika.

![Gambar 24: Tab Manajemen Pengguna pada modul Users, RBAC & Audit.](./manual-images/24-admin-rbac-users.png)
*Gambar 24: Tab Manajemen Pengguna pada modul Users, RBAC & Audit.*

<a id="14-2-role-permission-matrix"></a>
### 14.2 Role Dinamis & Permission Matrix (RBAC)

Sistem menyediakan 6 role awal (Super Administrator, Administrator, Editor, Author, Reviewer, Viewer) dengan 128 izin granular (16 modul × 8 aksi: view, create, update, delete, publish, approve, export, restore). Anda juga bisa membuat role kustom baru.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Users, RBAC & Audit → Tab "Role & Permission" → tombol "Atur Izin" |
| **Tampil di Website Publik** | Mengatur menu sidebar apa saja yang muncul bagi tiap akun di Admin Panel, tombol aksi apa yang boleh dijalankan, serta visibilitas item menu tertentu yang dibatasi per Role |
| **Contoh Hasil Nyata** | Jika role "Author" tidak dicentang izin "settings.update", menu "Header, Footer & Settings" tidak akan muncul di sidebar Author dan akses API-nya otomatis ditolak (HTTP 403). |

**Langkah-langkah:**
1. Klik tab "Role & Permission".
2. Isi Nama Role & Deskripsi lalu klik "+ Buat Role" jika membutuhkan peran baru.
3. Klik "Atur Izin" pada role yang dipilih, centang izin modul.aksi yang diperbolehkan, lalu klik "Simpan Izin".

![Gambar 25: Tab Role & Permission Matrix menampilkan daftar role dan kotak centang izin granular per modul.](./manual-images/25-admin-rbac-roles.png)
*Gambar 25: Tab Role & Permission Matrix menampilkan daftar role dan kotak centang izin granular per modul.*

<a id="14-3-audit-log"></a>
### 14.3 Audit Trail (Log Aktivitas Pengguna)

Setiap aksi penting — login, membuat/mengubah halaman, mengganti tema, menghapus konten, restore revisi, backup DB, hingga clear cache — terekam otomatis secara kronologis di tab "Audit Log".

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Users, RBAC & Audit → Tab "Audit Log" (5 aktivitas terakhir juga muncul di Dashboard Admin) |
| **Tampil di Website Publik** | Internal Admin Panel — digunakan untuk keamanan, akuntabilitas tim, dan pelacakan perubahan website |
| **Contoh Hasil Nyata** | Jika ada perubahan warna tema atau penghapusan menu, Super Admin langsung dapat melihat siapa pelakunya, modul apa yang diubah, dan jam berapa dilakukan. |

![Gambar 26: Tab Audit Log menampilkan jejak aktivitas seluruh pengguna Admin Panel secara kronologis.](./manual-images/26-admin-audit-log.png)
*Gambar 26: Tab Audit Log menampilkan jejak aktivitas seluruh pengguna Admin Panel secara kronologis.*

<a id="bab-15"></a>
## Bab 15: Studi Kasus & Contoh Hasil Perubahan Nyata (Dari Admin ke Website Publik)

> Empat contoh nyata lengkap dengan screenshot live yang memperlihatkan langkah di Admin Panel dan bagaimana hasilnya langsung tampil di Website Publik tanpa ubah source code.

<a id="15-1-contoh-halaman-menu-baru"></a>
### 15.1 Contoh Hasil #1: Membuat Halaman Baru + Page Builder + Menu Header

Skenario: Tim kampus ingin membuka halaman pendaftaran "Program Beasiswa Unggulan 2027" dan menampilkannya langsung di bar navigasi atas (Header) agar mudah ditemukan pengunjung.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | 1) Halaman & Page Builder (+ Buat Halaman "Program Beasiswa Unggulan 2027", slug "beasiswa-2027", tambah Hero Banner & Contact Form, set Published) → 2) Dynamic Menu (Header → Tambah "Beasiswa 2027" bertipe Halaman CMS) |
| **Tampil di Website Publik** | 1) Tautan menu "Beasiswa 2027" tampil di Bar Navigasi Header di semua halaman → 2) Isi halaman tampil penuh di alamat /beasiswa-2027 |
| **Contoh Hasil Nyata** | Perhatikan Gambar 27: tombol "Beasiswa 2027" langsung muncul di sebelah kanan "Kontak" pada Header, dan halaman /beasiswa-2027 menampilkan header biru, Hero Banner "Beasiswa Unggulan Nusantara 2027", serta Formulir Pendaftaran di bawahnya. |

![Gambar 27: Contoh Hasil Nyata #1: Menu "Beasiswa 2027" otomatis muncul di Header dan halaman baru /beasiswa-2027 lengkap dengan Hero Banner & Formulir langsung tayang di Website Publik.](./manual-images/27-hasil-halaman-menu-baru.png)
*Gambar 27: Contoh Hasil Nyata #1: Menu "Beasiswa 2027" otomatis muncul di Header dan halaman baru /beasiswa-2027 lengkap dengan Hero Banner & Formulir langsung tayang di Website Publik.*

<a id="15-2-contoh-tema-logo-topbar"></a>
### 15.2 Contoh Hasil #2: Mengganti Warna Tema, Logo WebP, Nama Situs & Top Bar

Skenario: Organisasi melakukan rebranding dari tema Biru bawaan (Gambar 1) menjadi tema Hijau Zamrud dengan tombol membulat (Pill), mengunggah Logo WebP baru "KAMPUS GO", mengubah nama situs menjadi "Kampus Nusantara Digital", dan memperbarui teks pengumuman Top Bar serta Copyright Footer.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | 1) Media Library (upload PNG logo → otomatis jadi .webp) → 2) Theme & Design (Primary #059669, Button Style "Pill") → 3) Header, Footer & Settings (tempel URL Logo WebP, ubah Nama Situs, Top Bar Text, dan Footer Copyright) |
| **Tampil di Website Publik** | Langsung mengubah tampilan visual seluruh Website Publik — paling terlihat pada Top Bar, pojok kiri Header (Logo & Nama), tombol CTA, serta tombol Hero di Beranda (/) |
| **Contoh Hasil Nyata** | Bandingkan Gambar 1 (Sebelum) dengan Gambar 28 (Sesudah): Top Bar kini hijau tua bertuliskan "INFO TERBARU: Pendaftaran Beasiswa Unggulan 2027 Resmi Dibuka!", logo "KAMPUS GO" menggantikan kotak "SI", nama situs berubah, dan seluruh tombol berubah menjadi hijau zamrud berbentuk kapsul (pill). |

![Gambar 28: Contoh Hasil Nyata #2: Perubahan Warna Tema ke Hijau Zamrud + Tombol Pill + Logo WebP "KAMPUS GO" + Teks Top Bar baru langsung tampil di Beranda Website Publik (bandingkan dengan Gambar 1).](./manual-images/28-hasil-tema-logo-footer.png)
*Gambar 28: Contoh Hasil Nyata #2: Perubahan Warna Tema ke Hijau Zamrud + Tombol Pill + Logo WebP "KAMPUS GO" + Teks Top Bar baru langsung tampil di Beranda Website Publik (bandingkan dengan Gambar 1).*

<a id="15-3-contoh-form-terkirim"></a>
### 15.3 Contoh Hasil #3: Pengunjung Mengisi Formulir Dinamis & Konfirmasi Sukses

Skenario: Setelah formulir "Formulir Pendaftaran Beasiswa 2027" dibuat di Form Builder dan disematkan ke halaman /beasiswa-2027, calon mahasiswa mengisi Nama Lengkap, Email Aktif, dan memilih Jalur Beasiswa lalu mengklik tombol Kirim.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Form Builder (buat field Nama, Email, Dropdown Jalur) + Page Builder (komponen Contact Form) → hasil kiriman masuk ke Form Builder Tab "Kiriman" & Dashboard Admin |
| **Tampil di Website Publik** | Formulir tampil di bagian isi halaman /beasiswa-2027; setelah tombol Kirim ditekan, notifikasi sukses berwarna hijau langsung muncul tepat di bawah kolom formulir |
| **Contoh Hasil Nyata** | Perhatikan Gambar 29: pesan hijau "Terima kasih, data Anda telah berhasil dikirim." tampil instan tanpa reload halaman penuh, sementara data "Rizky Ramadhan — Prestasi Akademik" otomatis masuk ke tabel Kiriman Admin dan siap diekspor ke CSV/Excel. |

![Gambar 29: Contoh Hasil Nyata #3: Formulir Pendaftaran Beasiswa 2027 tampil di halaman publik dan menampilkan pesan sukses hijau setelah diisi & dikirim pengunjung.](./manual-images/29-hasil-form-terkirim.png)
*Gambar 29: Contoh Hasil Nyata #3: Formulir Pendaftaran Beasiswa 2027 tampil di halaman publik dan menampilkan pesan sukses hijau setelah diisi & dikirim pengunjung.*

<a id="15-4-contoh-artikel-publik"></a>
### 15.4 Contoh Hasil #4: Publikasi Artikel Baru Langsung Tayang di /artikel/:slug

Skenario: Editor menulis artikel baru berjudul "Strategi Transformasi Digital Kampus Berbasis CMS Tanpa Coding" pada modul Konten → Artikel dengan status Published.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Konten (19 Modul) → pilih "Artikel" → "+ Tambah Artikel" → isi judul, ringkasan, isi HTML, set Status "Published" → Simpan |
| **Tampil di Website Publik** | 1) Halaman Detail publik di /artikel/strategi-transformasi-digital-kampus-berbasis-cms-tanpa-coding, 2) Daftar Arsip di /artikel, 3) Tautan otomatis di /sitemap.xml & /rss.xml |
| **Contoh Hasil Nyata** | Perhatikan Gambar 30: artikel langsung tampil dengan tipografi rapi, tautan "← Kembali ke Artikel", nama penulis & tanggal terbit, ringkasan, subjudul, serta poin-poin terformat lengkap dengan Header & Footer dinamis. |

![Gambar 30: Contoh Hasil Nyata #4: Artikel yang baru dipublikasikan dari Admin Panel langsung tampil rapi di halaman detail publik /artikel/:slug.](./manual-images/30-hasil-artikel-publik.png)
*Gambar 30: Contoh Hasil Nyata #4: Artikel yang baru dipublikasikan dari Admin Panel langsung tampil rapi di halaman detail publik /artikel/:slug.*

<a id="bab-16"></a>
## Bab 16: Fitur Web Lanjutan, Aksesibilitas, RSS, Peta Situs & Public API

> Panduan lengkap seluruh fitur tambahan pada website: Pencarian Global & Modal Ctrl+K, Pengalaman Baca Modern (Breadcrumb, Waktu Baca, Share/Print, Konten Terkait, Progress Bar, Back-to-Top), Peta Situs HTML, RSS Feed, Aksesibilitas Ukuran Teks, Lightbox Gambar, Newsletter Footer, Custom 404, serta Public REST API.

<a id="16-1-pencarian-global"></a>
### 16.1 Pencarian Global (/cari) & Modal Pencarian Cepat (🔍 / Ctrl+K)

Pengunjung tidak perlu membuka satu per satu halaman untuk mencari informasi. Website dilengkapi dua cara pencarian lintas seluruh isi website (Halaman CMS + seluruh 17 Modul Konten berstatus Published):

1) Modal Pencarian Cepat: klik ikon kaca pembesar (🔍) di kanan atas Header atau tekan pintasan keyboard Ctrl + K (Cmd + K di Mac) dari halaman mana pun. Begitu mengetik minimal 2 huruf, pratinjau hasil langsung muncul secara real-time tanpa berpindah halaman.

2) Halaman Pencarian Global (/cari): tekan Enter dari modal atau klik tautan "Pencarian" di Footer untuk melihat seluruh hasil lengkap dengan tombol filter per jenis konten (Semua, Halaman, Berita, Artikel, Layanan, Dokumen, dll.) beserta jumlah temuan pada setiap kategori.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Bekerja otomatis membaca seluruh Halaman & Konten berstatus Published (tidak perlu konfigurasi manual) |
| **Tampil di Website Publik** | Ikon 🔍 di kanan atas Header (buka modal Ctrl+K), halaman penuh /cari (atau /search), tautan Footer "Pencarian", serta tombol pintas di halaman 404 |
| **Contoh Hasil Nyata** | Mengetik "Digital" langsung menampilkan 17 hasil lintas Halaman, Berita, Artikel, Pengumuman, Agenda, Layanan, Galeri, Karier, Testimoni, hingga Struktur Organisasi (lihat Gambar 31 & 32). |

![Gambar 31: Halaman Pencarian Global (/cari?q=Digital) menampilkan kotak cari, filter pil jumlah hasil per modul, dan daftar hasil lintas halaman & konten.](./manual-images/31-fitur-pencarian-global.png)
*Gambar 31: Halaman Pencarian Global (/cari?q=Digital) menampilkan kotak cari, filter pil jumlah hasil per modul, dan daftar hasil lintas halaman & konten.*

<a id="16-2-modal-pencarian-cepat"></a>
### 16.2 Pratinjau Instan pada Modal Pencarian Cepat (Ctrl+K)

Modal Pencarian Cepat memanggil endpoint /api/v1/public/search secara langsung saat pengunjung mengetik, menampilkan hingga 8 hasil teratas beserta lencana jenis konten dan tautan "Lihat seluruh hasil →" ke halaman /cari. Tekan tombol Esc atau klik di luar kotak dialog untuk menutupnya.

![Gambar 32: Modal Pencarian Cepat (ikon 🔍 / Ctrl+K) terbuka di atas Beranda dengan pratinjau hasil pencarian secara instan.](./manual-images/32-fitur-quick-search-modal.png)
*Gambar 32: Modal Pencarian Cepat (ikon 🔍 / Ctrl+K) terbuka di atas Beranda dengan pratinjau hasil pencarian secara instan.*

<a id="16-3-pengalaman-baca-modern"></a>
### 16.3 Halaman Detail Modern: Breadcrumb, Waktu Baca, Share/Cetak, Progress Bar & Konten Terkait

Setiap halaman detail konten (/berita/:slug, /artikel/:slug, /pengumuman/:slug, /layanan-item/:slug, dll.) dilengkapi perangkat baca profesional yang meningkatkan kenyamanan pengunjung dan distribusi informasi:

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Otomatis aktif untuk seluruh konten yang dipublikasikan lewat menu "Konten (19 Modul)" |
| **Tampil di Website Publik** | Seluruh halaman detail konten (/:modul/:slug): Reading Progress Bar di tepi paling atas layar, Breadcrumb & Meta di atas judul, Share/Print Bar di bawah isi, Konten Terkait di bawah artikel, dan tombol ↑ di kanan bawah saat di-scroll |
| **Contoh Hasil Nyata** | Saat pengunjung membaca artikel dan menggulir ke bawah, garis progres baca di tepi atas ikut memanjang, tombol ↑ muncul di atas WhatsApp, tombol "Salin Tautan" berubah menjadi "✓ Tautan Tersalin!", dan 3 kartu "Artikel Terkait" tampil otomatis di bawah (lihat Gambar 33). |

- Breadcrumb Navigation: Jejak posisi halaman (contoh: Beranda › Artikel › Judul Artikel) untuk navigasi mundur cepat dan optimasi SEO.
- Estimasi Waktu Baca & Penghitung Pembaca: Menampilkan perkiraan durasi baca (⏱ X menit baca) dan jumlah kali dibaca (👁 views) yang bertambah otomatis.
- Share & Print Bar: Tombol Salin Tautan (1-klik copy clipboard), Bagikan ke WhatsApp, X / Twitter, LinkedIn, serta tombol Cetak (🖨) dengan tata letak khusus cetak (@media print) yang otomatis menyembunyikan header, footer, dan tombol mengambang.
- Konten Terkait (Related Content): Menampilkan otomatis hingga 3 publikasi relevan dari modul/kategori yang sama.
- Reading Progress Bar & Back-to-Top (↑): Garis indikator progres baca di paling atas jendela browser dan tombol panah ↑ untuk melompat mulus kembali ke atas halaman.

![Gambar 33: Halaman Detail Artikel modern lengkap dengan Reading Progress Bar, tombol Share & Cetak, 3 kartu Artikel Terkait, dan tombol Back-to-Top (↑).](./manual-images/33-fitur-detail-share-related.png)
*Gambar 33: Halaman Detail Artikel modern lengkap dengan Reading Progress Bar, tombol Share & Cetak, 3 kartu Artikel Terkait, dan tombol Back-to-Top (↑).*

<a id="16-4-peta-situs-rss-arsip"></a>
### 16.4 Peta Situs HTML (/peta-situs), RSS Feed (/rss.xml), Filter Kategori & Pagination Arsip

Selain /sitemap.xml yang dibaca mesin pencari Google, website juga menyediakan Peta Situs HTML (/peta-situs) yang ramah dibaca manusia serta umpan RSS 2.0 (/rss.xml) agar pembaca berita atau sistem agregator dapat memantau publikasi terbaru secara otomatis.

Pada setiap halaman arsip modul (/berita, /artikel, /produk, /dokumen, dll.), pengunjung kini juga dapat menyaring konten dengan 1 klik lewat tombol Filter Kategori ("Semua" + daftar kategori modul), melihat chip filter Tag, dan berpindah halaman dengan Pagination (← Sebelumnya / 1 / 2 / Berikutnya →) saat jumlah item melebihi 12.

| Aspek | Keterangan |
| --- | --- |
| **Diatur di Admin Panel** | Tersinkronisasi otomatis dari Halaman CMS, 17 Modul Konten, dan Kategori yang dikelola di Admin Panel |
| **Tampil di Website Publik** | Halaman /peta-situs (tautan "Peta Situs" di Footer), /rss.xml (tautan "RSS Feed" di Footer & tag <link rel="alternate">), serta toolbar atas & navigasi bawah seluruh halaman arsip modul |
| **Contoh Hasil Nyata** | Membuka /peta-situs langsung menampilkan daftar semua Halaman CMS, daftar tautan utilitas (/cari, /rss.xml, /sitemap.xml, /robots.txt, /manual), dan 17 kartu modul lengkap dengan jumlah item & 5 judul terbaru (lihat Gambar 34). |

![Gambar 34: Halaman Peta Situs HTML (/peta-situs) menampilkan seluruh Halaman CMS, tautan Utilitas/Feed, dan indeks 17 Modul Konten Publikasi.](./manual-images/34-fitur-peta-situs-html.png)
*Gambar 34: Halaman Peta Situs HTML (/peta-situs) menampilkan seluruh Halaman CMS, tautan Utilitas/Feed, dan indeks 17 Modul Konten Publikasi.*

<a id="16-5-aksesibilitas-newsletter-404-preview"></a>
### 16.5 Aksesibilitas (A-/A+), Lightbox Zoom, Newsletter Footer, Custom 404 & Live Preview

Berikut fitur-fitur pendukung lainnya yang aktif di seluruh website agar pengalaman pengunjung dan pengelola benar-benar lengkap:

| Fitur | Lokasi Tampil / Cara Menggunakan | Hasil & Manfaat |
| --- | --- | --- |
| Pengatur Ukuran Teks (A- / A+) | Tombol "A-" dan "A+" di kanan atas Header (sebelah ikon 🔍 dan ◐) | Memperbesar atau memperkecil skala teks website (85%–125%) dan tersimpan otomatis di browser untuk kenyamanan aksesibilitas |
| Image Lightbox Zoom | Klik gambar pada artikel, galeri foto, atau kartu konten (yang bukan tautan) | Membuka pratinjau gambar layar penuh berlatar gelap beserta keterangan (alt text); tekan Esc atau × untuk menutup |
| Newsletter Buletin di Footer | Kolom "Buletin & Pembaruan" di Footer Website Publik (aktif/nonaktif via Settings) | Email pelanggan otomatis tersimpan ke Form Builder ("Newsletter Subscribers") sehingga admin bisa melihat daftar subscriber dan mengekspornya ke CSV/Excel |
| Live Preview Draft (?preview=TOKEN) | Admin Panel → Halaman & Page Builder → Tab "Live Preview" atau tombol "Buka Tab ↗" | Menampilkan pratinjau halaman yang masih berstatus Draft dengan pita kuning "MODE PREVIEW" di bagian atas tanpa membukanya untuk pengunjung umum |
| Custom 404 Page | Otomatis tampil bila pengunjung membuka alamat URL yang tidak ada | Tampil rapi mengikuti tema & header/footer website lengkap dengan tombol pintas "Kembali ke Beranda", "Cari di Website", dan "Buka Peta Situs" |
| Mode Maintenance (HTTP 503) | Diaktifkan di Header, Footer & Settings → "Aktifkan Mode Maintenance" | Menampilkan halaman perawatan bagi pengunjung umum, sementara Admin yang sudah login tetap dapat mengakses dan memeriksa website normal |

<a id="16-6-public-rest-api"></a>
### 16.6 Referensi Public REST API (Integrasi Aplikasi Mobile / Headless)

Selain website SSR bawaan, seluruh data publik CMS juga tersedia dalam format JSON melalui Public REST API sehingga dapat dihubungkan ke aplikasi mobile kampus, kiosk informasi, atau portal eksternal lainnya:

| Method & Endpoint | Parameter Utama | Fungsi / Data yang Dikembalikan |
| --- | --- | --- |
| GET /api/health | - | Status kesehatan server & timestamp |
| GET /api/v1/public/bootstrap | ?lang=id|en | Konfigurasi global publik: bahasa aktif, settings publik, tema aktif, dan seluruh struktur menu (header/footer/sidebar/mobile) |
| GET /api/v1/public/pages | ?slug=...&lang=...&preview=... | Data lengkap halaman CMS beserta susunan section Page Builder |
| GET /api/v1/public/content/:type | ?category=&tag=&search=&page=&limit=&lang= | Daftar konten berstatus Published dengan pagination dari salah satu dari 17 modul |
| GET /api/v1/public/content/:type/categories | - | Daftar kategori aktif pada modul konten tertentu |
| GET /api/v1/public/content/:type/:slug | ?lang=... | Detail lengkap 1 konten beserta tag dan metadata JSON |
| GET /api/v1/public/search | ?q=...&type=all|page|news|...&limit=20 | Pencarian global lintas Halaman CMS & 17 Modul Konten |
| GET /api/v1/public/forms/:slug | - | Definisi formulir aktif beserta daftar field, validasi, dan conditional logic |
| POST /api/v1/public/forms/:slug/submit | JSON / multipart/form-data | Mengirim isian formulir pengunjung (dilindungi rate limit & honeypot anti-spam) |
| POST /api/v1/public/newsletter | {"email":"..."} | Mendaftarkan email ke daftar pelanggan buletin ("Newsletter Subscribers") |

<a id="bab-17"></a>
## Bab 17: Skenario Cepat (Quick Recipes) & Troubleshooting

> Panduan ringkas tugas harian yang paling sering dikerjakan beserta solusi cepat jika menemui kendala.

<a id="17-1-alur-cepat"></a>
### 17.1 Resep Cepat Tugas Harian (Aksi di Admin → Hasil di Publik)

Gunakan tabel berikut sebagai panduan kilat untuk pekerjaan operasional sehari-hari:

| Tujuan | Langkah Singkat di Admin Panel | Di Mana Hasilnya Terlihat |
| --- | --- | --- |
| Membuat halaman baru & memasangnya di Header | 1. Halaman & Page Builder → + Buat Halaman → tambah section → ubah Status ke Published → Simpan.<br/>2. Dynamic Menu → pilih Header → + Tambah Item (Tipe: Halaman CMS) → pilih halaman. | Tombol menu baru muncul di Header atas & halaman bisa dibuka di /{slug} (Gambar 27) |
| Mengganti Logo Website | 1. Media Library → upload logo → klik kartu file → salin URL WebP.<br/>2. Header, Footer & Settings → tempel di "URL Logo" → Simpan. | Pojok kiri atas Header seluruh halaman website (Gambar 28) |
| Mengubah Warna Utama Website | Theme & Design → ubah Primary Color & Button Style → Simpan & Terapkan Tema. | Seluruh tombol, link, dan aksen warna di Website Publik + Live Preview (Gambar 28) |
| Membatalkan Kesalahan Edit Halaman | Halaman & Page Builder → pilih halaman → tab Revisi → klik "Restore Versi Ini". | Isi & susunan section halaman publik kembali persis seperti versi sebelumnya |
| Memasang Formulir Baru & Unduh Rekap Excel | 1. Form Builder → + Buat Formulir → susun field → Simpan.<br/>2. Page Builder → tambah komponen Contact Form → pilih slug form.<br/>3. Cek hasil di Form Builder → Tab Kiriman → Export Excel. | Formulir tampil di halaman publik (Gambar 29) & rekap .xlsx terunduh ke komputer Admin |
| Menampilkan Halaman Perawatan (Maintenance) | Header, Footer & Settings → centang "Aktifkan Mode Maintenance" → Simpan. | Pengunjung umum melihat halaman Maintenance 503; Admin yang login tetap bisa meninjau situs |

<a id="17-2-troubleshooting"></a>
### 17.2 Pemecahan Masalah (Troubleshooting)

Jika menemukan kendala operasional, periksa tabel penanganan cepat berikut:

| Kendala | Kemungkinan Penyebab | Solusi |
| --- | --- | --- |
| Halaman baru tampil 404 di website publik | Status halaman masih Draft/Review atau jadwal publikasi di masa depan. | Ubah status halaman menjadi Published dan kosongkan Jadwal Publikasi jika ingin tayang segera. |
| Menu baru tidak muncul di website publik | Item menu berstatus Nonaktif, dibatasi role tertentu, atau jadwal publikasi belum tiba. | Pastikan status item menu "Aktif" (hijau) dan kolom Visibilitas Role dikosongkan agar tampil untuk semua pengunjung. |
| Upload file ditolak (400) | Format file berbahaya/tidak diizinkan atau ukuran melebihi batas (default 10 MB). | Gunakan format resmi (JPG, PNG, WebP, GIF, SVG, PDF, DOCX, XLSX, CSV, MP4, WebM) di bawah 10 MB. |
| Kolom Custom CSS tidak muncul di Theme | Akun login bukan Super Administrator. | Custom CSS hanya tersedia untuk role super_admin demi keamanan sistem. |
| Perubahan belum terlihat di browser | Cache browser lokal atau cache server. | Klik "Bersihkan Cache" di menu Settings lalu tekan Ctrl+F5 (hard refresh) di browser. |
| Email notifikasi formulir tidak terkirim | Host/port/kredensial SMTP belum dikonfigurasi. | Lengkapi blok SMTP di menu Settings lalu klik tombol "Uji SMTP" untuk verifikasi koneksi. |
