export interface ManualFigure {
  number: number;
  file: string;
  caption: string;
}

export interface ManualTable {
  headers: string[];
  rows: string[][];
}

export interface ManualWhereItAppears {
  adminLocation: string;
  publicLocation: string;
  exampleResult: string;
}

export interface ManualSubsection {
  id: string;
  title: string;
  paragraphs: string[];
  whereItAppears?: ManualWhereItAppears;
  steps?: string[];
  bullets?: string[];
  tips?: string[];
  table?: ManualTable;
  figure?: ManualFigure;
}

export interface ManualChapter {
  id: string;
  number: number;
  title: string;
  summary: string;
  adminTab?: string;
  publicLink?: string;
  subsections: ManualSubsection[];
}

export const MANUAL_META = {
  title: 'Buku Panduan Pengguna (User Manual)',
  subtitle: 'SitusKampus — Enterprise Database-Driven Website & Content Management System (CMS)',
  version: '1.2.0',
  updatedAt: '30 Desember 2026',
  docxDownloadUrl: '/docs-download/USER-MANUAL-SITUSKAMPUS-CMS.docx',
};

export const MANUAL_CHAPTERS: ManualChapter[] = [
  {
    id: 'bab-1-pendahuluan',
    number: 1,
    title: 'Pendahuluan, Alur Kerja & Peta Lokasi Tampil',
    summary:
      'Pengenalan konsep Database-Driven Website & CMS, alamat akses utama, kredensial awal, serta peta lengkap yang menunjukkan di mana setiap fitur Admin akan tampil di Website Publik.',
    publicLink: '/',
    subsections: [
      {
        id: '1-1-tentang-sistem',
        title: '1.1 Tentang SitusKampus CMS',
        paragraphs: [
          'SitusKampus CMS adalah platform website profesional berbasis konsep Database-Driven Website dan Content Management System (CMS). Artinya, seluruh tampilan yang dilihat pengunjung — mulai dari logo, menu navigasi, halaman, banner, berita, formulir, warna tema, hingga footer — berasal langsung dari database yang Anda kelola melalui Admin Panel tanpa perlu menyentuh kode program (source code).',
          'Setiap kali Anda menekan tombol "Simpan" di Admin Panel, sistem langsung menyimpan data ke database dan membersihkan cache otomatis sehingga hasilnya langsung berubah secara real-time di website publik.',
        ],
        table: {
          headers: ['Komponen / Alamat', 'URL Akses', 'Keterangan'],
          rows: [
            ['Website Publik (Beranda)', '/', 'Halaman depan dinamis yang dilihat pengunjung website'],
            ['Pencarian Global', '/cari (atau /search)', 'Pencarian lintas Halaman & 17 Modul Konten lengkap dengan filter jenis & pintasan Ctrl+K'],
            ['Peta Situs HTML', '/peta-situs (atau /sitemap)', 'Indeks ramah pengunjung berisi seluruh halaman & 17 modul konten'],
            ['RSS 2.0 Feed', '/rss.xml', 'Umpan XML otomatis untuk Berita, Artikel, Pengumuman, dan Agenda terbaru'],
            ['Admin Panel CMS', '/admin', 'Ruang kendali khusus admin/editor berbasis RBAC untuk mengubah seluruh isi website'],
            ['Panduan Pengguna Live', '/manual (atau /panduan)', 'User manual interaktif ini (pencarian, zoom gambar, cetak PDF, unduh Word .docx)'],
            ['XML Sitemap Dinamis', '/sitemap.xml', 'Daftar tautan otomatis untuk mesin pencari (Google/Bing)'],
            ['Robots.txt Dinamis', '/robots.txt', 'Aturan indeks mesin pencari yang bisa diatur dari Settings'],
            ['Public REST API (Headless)', '/api/v1/public/*', 'API publik JSON untuk bootstrap, halaman, konten, pencarian, formulir, dan newsletter'],
            ['Health Check Endpoint', '/api/health', 'Status kesehatan server untuk tim IT / DevOps'],
          ],
        },
      },
      {
        id: '1-2-kredensial-awal',
        title: '1.2 Kredensial Awal & Keamanan',
        paragraphs: [
          'Saat pertama kali dijalankan dengan data awal (seeder), sistem menyediakan dua akun contoh untuk pengujian. Demi keamanan, segera ganti kata sandi bawaan sebelum website digunakan secara publik.',
        ],
        table: {
          headers: ['Role', 'Email', 'Kata Sandi Default', 'Hak Akses Utama'],
          rows: [
            ['Super Administrator', 'superadmin@situskampus.ac.id', 'SuperAdmin123!', 'Akses penuh seluruh 11 menu, RBAC, Settings, Backup DB, dan Custom CSS'],
            ['Editor', 'editor@situskampus.ac.id', 'Editor123!', 'Mengelola halaman, menu, 19 modul konten, media, form, dan terjemahan'],
          ],
        },
        tips: [
          'Seluruh aktivitas Admin dilindungi HTTP-only Cookie, token CSRF otomatis, Rate Limiting login, validasi input, dan pencatatan Audit Trail.',
        ],
      },
      {
        id: '1-3-peta-lokasi-tampil',
        title: '1.3 Peta Cepat: Fitur di Admin Panel → Tampil di Mana pada Website Publik?',
        paragraphs: [
          'Tabel peta di bawah ini dirancang agar pengguna baru maupun staf non-teknis dapat langsung memahami hubungan antara setiap menu di Admin Panel dengan posisi tampilnya di Website Publik beserta contoh hasil nyatanya.',
        ],
        table: {
          headers: ['Menu di Admin Panel', 'Fungsi Utama', 'Tampil di Mana pada Website Publik?', 'Contoh Hasil Nyata'],
          rows: [
            [
              'Dashboard',
              'Memantau statistik kunjungan, jumlah konten, pesan masuk, dan status server',
              'Internal Admin Panel (tidak tampil ke pengunjung); angkanya bertambah otomatis dari aktivitas pengunjung di website publik',
              'Saat pengunjung membuka /berita atau mengirim form kontak, angka "Kunjungan Halaman" dan "Pesan Masuk Baru" langsung bertambah',
            ],
            [
              'Halaman & Page Builder',
              'Membuat halaman web baru dan menyusun tampilan visual (27 komponen)',
              'Area Isi Utama (Body) pada alamat URL halaman: / (Beranda), /tentang-kami, /layanan, /kontak, atau /slug-baru',
              'Membuat halaman slug "beasiswa-2027" + Hero Banner → langsung bisa dibuka di /beasiswa-2027 (lihat Gambar 27)',
            ],
            [
              'Dynamic Menu',
              'Mengatur tombol navigasi, submenu bertingkat, dan Mega Menu',
              'Bar Navigasi Header (atas), Footer (bawah), Sidebar (samping), dan Mobile Drawer (ikon ☰ di HP)',
              'Menambahkan item "Beasiswa 2027" ke menu Header → tombol "Beasiswa 2027" langsung muncul di baris menu atas (lihat Gambar 27)',
            ],
            [
              'Konten (19 Modul)',
              'Mengisi Berita, Artikel, Agenda, Produk, Layanan, FAQ, Dokumen, dll.',
              'Halaman Arsip & Detail otomatis (/berita, /artikel/:slug, /layanan, /faq, /dokumen) + blok dinamis di Beranda + /sitemap.xml',
              'Mempublikasikan artikel baru → langsung tampil di /artikel/strategi-transformasi-digital... (lihat Gambar 30)',
            ],
            [
              'Media Library',
              'Mengunggah gambar/dokumen dan otomatis mengompres ke WebP',
              'Menjadi sumber file (/uploads/...) yang tampil di Logo Header, Banner Hero, Galeri Foto, Artikel, dan Dokumen Unduhan',
              'Upload logo PNG → otomatis jadi .webp → ditempel di Settings → logo baru langsung tampil di pojok kiri atas Header (lihat Gambar 28)',
            ],
            [
              'Form Builder',
              'Membuat formulir isian pengunjung & mengekspor data masuk',
              'Tampil di dalam halaman publik mana pun yang memasang komponen "Contact Form" (mis. /kontak atau /beasiswa-2027)',
              'Pengunjung mengisi form & klik Kirim → muncul pesan sukses hijau di halaman & data masuk ke tab Kiriman + siap export Excel (lihat Gambar 29)',
            ],
            [
              'Theme & Design',
              'Mengubah warna tema, font, gaya tombol, radius, dan mode gelap',
              'Memengaruhi seluruh tampilan Website Publik (Top Bar, Header, Tombol, Kartu, Link, Footer, dan Dark Mode)',
              'Mengganti Primary Color ke Hijau (#059669) & Button Style "Pill" → seluruh tombol & aksen beranda berubah hijau membulat (lihat Gambar 28)',
            ],
            [
              'Header, Footer & Settings',
              'Mengatur logo, nama situs, Top Bar, tombol CTA, kontak, Footer, WhatsApp, Cookie, dan Maintenance',
              'Bagian paling atas (Top Bar & Header), paling bawah (Footer, Peta, Copyright), sudut layar (Cookie Consent & tombol WhatsApp)',
              'Ubah teks Top Bar, Logo, dan Copyright → bar info atas, logo header, dan teks hak cipta footer langsung berubah (lihat Gambar 28)',
            ],
            [
              'Multilanguage',
              'Menambah bahasa & menerjemahkan menu, halaman, artikel, dan URL slug',
              'Tombol pemilih bahasa ID / EN di Top Bar/Header serta seluruh teks & URL versi bahasa (mis. /?lang=en, /about-us?lang=en)',
              'Pengunjung mengklik tombol "EN" → menu berubah menjadi Home, About Us, Publications, Services, Contact (lihat Gambar 3)',
            ],
            [
              'SEO & Redirects',
              'Mengalihkan URL lama ke URL baru (301/302) & memantau Sitemap/Robots',
              'Bekerja otomatis saat pengunjung/Google membuka URL lama (langsung diarahkan ke halaman tujuan) + /sitemap.xml & /robots.txt',
              'Buat redirect /profil-lama → /tentang-kami (301) → pengunjung yang membuka /profil-lama otomatis masuk ke /tentang-kami tanpa 404',
            ],
            [
              'Users, RBAC & Audit',
              'Mengatur akun staf, hak akses per menu, dan riwayat aktivitas',
              'Internal Admin Panel: menentukan menu apa saja yang muncul di sidebar setiap staf dan mencatat seluruh riwayat perubahan',
              'Akun "Editor" yang login hanya melihat menu konten/halaman dan tidak melihat pengaturan RBAC/Custom CSS milik Super Admin',
            ],
          ],
        },
        tips: [
          'Ingin langsung melihat bukti visual sebelum dan sesudah perubahan? Lompat ke Bab 15 (Studi Kasus & Contoh Hasil Perubahan Nyata — Gambar 27 s.d. 30).',
        ],
      },
    ],
  },
  {
    id: 'bab-2-website-publik',
    number: 2,
    title: 'Panduan Website Publik (Tampilan Pengunjung)',
    summary:
      'Mengenal bagian-bagian utama Website Publik (Top Bar, Header, Body, Footer, Dark Mode, Bahasa, Mobile) agar Anda tahu persis lokasi setiap elemen sebelum mengubahnya dari Admin Panel.',
    publicLink: '/',
    subsections: [
      {
        id: '2-1-beranda-header-cookie',
        title: '2.1 Anatomi Beranda: Top Bar, Header, Hero, Cookie Consent & WhatsApp',
        paragraphs: [
          'Halaman Beranda (/) terbagi menjadi 5 zona visual yang semuanya dapat diatur dari Admin Panel:',
          '1) Top Bar (paling atas): teks pengumuman, nomor telepon, email, dan pemilih bahasa (diatur di Settings & Multilanguage). 2) Header Sticky: logo, nama situs, menu navigasi multi-level/Mega Menu, tombol Mode Gelap (◐), dan tombol CTA biru (diatur di Settings, Dynamic Menu, & Theme). 3) Area Isi/Hero: susunan section dari Visual Page Builder. 4) Footer (paling bawah): profil singkat, kolom tautan cepat, peta lokasi, newsletter, dan hak cipta. 5) Elemen Mengambang: Cookie Consent di kiri bawah dan tombol WhatsApp di kanan bawah.',
        ],
        whereItAppears: {
          adminLocation: 'Header, Footer & Settings + Dynamic Menu + Halaman & Page Builder (halaman Beranda)',
          publicLocation: 'Halaman Utama (/) — dari Top Bar paling atas hingga Footer dan tombol mengambang di bawah',
          exampleResult: 'Banner Cookie Consent tampil di kiri bawah; saat pengunjung mengklik "Setuju", preferensi tersimpan di browser dan banner langsung menghilang.',
        },
        figure: {
          number: 1,
          file: '01-public-home-light.png',
          caption: 'Tampilan Beranda Website Publik (Light Mode) lengkap dengan Top Bar, Header, Hero Banner, Cookie Consent Banner, dan Tombol WhatsApp.',
        },
      },
      {
        id: '2-2-dark-mode',
        title: '2.2 Mode Gelap (Dark Mode) & Persistensi Preferensi',
        paragraphs: [
          'Pengunjung dapat mengklik ikon tombol ◐ di kanan atas Header untuk beralih seketika antara Light Mode dan Dark Mode. Warna gelap/terang diambil otomatis dari variabel tema yang diatur di menu Theme & Design.',
        ],
        whereItAppears: {
          adminLocation: 'Theme & Design (opsi "Aktifkan Tombol Dark Mode" & warna Dark Background/Surface/Text)',
          publicLocation: 'Ikon ◐ di kanan atas Header Website Publik; mengubah latar & teks seluruh halaman',
          exampleResult: 'Mengklik ikon ◐ mengubah latar putih menjadi gelap elegan (slate/navy) dan preferensi tetap tersimpan saat pindah halaman.',
        },
        figure: {
          number: 2,
          file: '02-public-home-dark.png',
          caption: 'Tampilan Beranda dalam Dark Mode setelah Cookie Consent disetujui (banner otomatis tertutup).',
        },
      },
      {
        id: '2-3-multilanguage-publik',
        title: '2.3 Beralih Bahasa (Language Switcher)',
        paragraphs: [
          'Melalui tombol ID / EN di pojok kanan Top Bar, pengunjung dapat mengganti bahasa website. Label menu navigasi, judul halaman, ringkasan, isi konten, hingga alamat URL terlokalisasi (contoh: /about-us?lang=en) otomatis berubah. Jika terjemahan suatu item belum diisi, sistem otomatis menampilkan bahasa default (fallback) agar halaman tidak pernah kosong.',
        ],
        whereItAppears: {
          adminLocation: 'Menu Multilanguage (Daftar Bahasa & Editor Terjemahan)',
          publicLocation: 'Tombol ID / EN di pojok kanan Top Bar (atau Header) dan seluruh teks halaman/menu',
          exampleResult: 'Saat memilih EN (/?lang=en), menu "Beranda, Tentang Kami, Publikasi, Layanan, Kontak" berubah menjadi "Home, About Us, Publications, Services, Contact".',
        },
        figure: {
          number: 3,
          file: '03-public-home-en.png',
          caption: 'Tampilan Website Publik dalam Bahasa Inggris (?lang=en) dengan label navigasi yang telah diterjemahkan.',
        },
      },
      {
        id: '2-4-mobile-responsif',
        title: '2.4 Tampilan Responsif Mobile & Drawer Menu',
        paragraphs: [
          'Saat dibuka dari smartphone atau tablet, tata letak otomatis menyesuaikan lebar layar dan bar navigasi berubah menjadi tombol hamburger (☰) yang membuka Mobile Drawer Menu.',
        ],
        whereItAppears: {
          adminLocation: 'Dynamic Menu (lokasi "mobile" — jika kosong otomatis mengikuti menu "header") & visibility perangkat di Page Builder',
          publicLocation: 'Layar smartphone (< 960px) — tombol ☰ di pojok kanan atas Header membuka panel menu tarik-turun',
          exampleResult: 'Pada layar 390×844, seluruh menu tampil vertikal rapi sehingga mudah disentuh jari tanpa terpotong.',
        },
        figure: {
          number: 4,
          file: '04-public-home-mobile.png',
          caption: 'Tampilan Website Publik pada perangkat Mobile (390×844) dengan Mobile Drawer Menu terbuka.',
        },
      },
      {
        id: '2-5-halaman-tentang-layanan-kontak-berita',
        title: '2.5 Halaman Dinamis: Tentang Kami (/tentang-kami)',
        paragraphs: [
          'Halaman Tentang Kami adalah contoh halaman CMS yang tersusun dari gabungan komponen statis (Two Column Visi & Misi, Timeline Sejarah) dan komponen dinamis (Profil Pimpinan & Bagan Struktur Organisasi) dari Visual Page Builder.',
        ],
        whereItAppears: {
          adminLocation: 'Halaman & Page Builder (pilih halaman "Tentang Kami") + Modul Konten (Profil Manajemen & Struktur Organisasi)',
          publicLocation: 'URL /tentang-kami (atau klik menu "Tentang Kami" di Header)',
          exampleResult: 'Menambah anggota pimpinan baru di modul Profil Manajemen otomatis memunculkan kartu profilnya di halaman /tentang-kami tanpa perlu mengedit halaman tersebut.',
        },
        figure: {
          number: 5,
          file: '05-public-about.png',
          caption: 'Halaman Tentang Kami (/tentang-kami) dengan section Two Column Layout Visi & Misi serta Timeline Sejarah.',
        },
      },
      {
        id: '2-6-halaman-layanan-capture',
        title: '2.6 Halaman Layanan & Dokumen Resmi (/layanan)',
        paragraphs: [
          'Halaman /layanan secara otomatis menarik seluruh data berstatus Published dari modul Layanan (service) dan berkas resmi dari modul Dokumen & Download (document).',
        ],
        whereItAppears: {
          adminLocation: 'Halaman & Page Builder (komponen Service List & Document Download) + Konten (modul Layanan & Dokumen)',
          publicLocation: 'URL /layanan (klik menu "Layanan" di Header)',
          exampleResult: 'Menambahkan 1 layanan baru di modul Konten → Layanan (Published) langsung menampilkan kartu layanan baru di halaman /layanan.',
        },
        figure: {
          number: 6,
          file: '06-public-services.png',
          caption: 'Halaman Layanan (/layanan) dengan Service List dinamis dan Document Download.',
        },
      },
      {
        id: '2-7-halaman-kontak-capture',
        title: '2.7 Halaman Kontak & Formulir Dinamis (/kontak)',
        paragraphs: [
          'Halaman /kontak menanamkan formulir dari Dynamic Form Builder (termasuk conditional field "Nama Instansi" yang otomatis muncul jika topik "Kemitraan & Kolaborasi" dipilih) serta peta lokasi.',
        ],
        whereItAppears: {
          adminLocation: 'Form Builder ("Formulir Kontak Resmi") + Halaman & Page Builder (halaman "Kontak")',
          publicLocation: 'URL /kontak (klik menu "Kontak" atau tombol CTA "Hubungi Kami" di Header)',
          exampleResult: 'Setiap pesan yang dikirim pengunjung langsung muncul di Admin Panel pada Dashboard ("Pesan Masuk Baru") dan tab Kiriman di Form Builder.',
        },
        figure: {
          number: 7,
          file: '07-public-contact-form.png',
          caption: 'Halaman Kontak (/kontak) menampilkan Formulir Kontak Resmi hasil Dynamic Form Builder.',
        },
      },
      {
        id: '2-8-arsip-berita-capture',
        title: '2.8 Halaman Arsip & Pencarian Berita (/berita)',
        paragraphs: [
          'Setiap jenis konten dari 17 modul memiliki halaman arsip dan detail otomatis (misalnya /berita, /artikel, /pengumuman, /agenda, /produk, /faq). Pengunjung dapat mencari berita lewat kolom pencarian dan mengklik judul untuk membaca detailnya.',
        ],
        whereItAppears: {
          adminLocation: 'Konten (19 Modul) → pilih modul Berita / Artikel / Pengumuman / dll.',
          publicLocation: 'Halaman Arsip (/berita, /artikel, dst.) & Halaman Detail (/berita/:slug, /artikel/:slug) + menu dropdown Publikasi',
          exampleResult: 'Artikel atau berita baru yang dipublikasikan otomatis muncul di urutan paling atas halaman arsip beserta ringkasan dan tanggal terbitnya.',
        },
        figure: {
          number: 8,
          file: '08-public-news-archive.png',
          caption: 'Halaman Arsip Berita (/berita) dengan fitur pencarian dan kartu publikasi dinamis.',
        },
      },
    ],
  },
  {
    id: 'bab-3-login-admin',
    number: 3,
    title: 'Akses & Login Admin Panel',
    summary: 'Langkah masuk ke ruang kendali Admin Panel CMS dengan autentikasi aman.',
    adminTab: 'dashboard',
    subsections: [
      {
        id: '3-1-langkah-login',
        title: '3.1 Cara Login ke Admin Panel',
        paragraphs: [
          'Admin Panel dapat dibuka dengan mengetik alamat /admin di browser atau mengklik tautan "Admin Panel" pada bagian paling bawah Footer website publik.',
        ],
        whereItAppears: {
          adminLocation: 'Halaman Login (/admin) → setelah berhasil login langsung masuk ke Dashboard & Sidebar 11 Menu',
          publicLocation: 'Tautan akses tersedia di Footer kanan bawah website publik ("Admin Panel") — halaman Admin sendiri tidak dapat diubah oleh pengunjung umum',
          exampleResult: 'Login sebagai Super Administrator menampilkan seluruh 11 menu sidebar; login sebagai Editor hanya menampilkan menu konten yang diizinkan.',
        },
        steps: [
          'Buka browser dan kunjungi http://domain-anda/admin.',
          'Masukkan alamat Email akun CMS yang terdaftar.',
          'Masukkan Kata Sandi Anda.',
          'Klik tombol "Masuk ke Dashboard".',
          'Menu sidebar di sisi kiri otomatis menyesuaikan dengan hak akses (RBAC) akun Anda.',
        ],
        tips: [
          'Untuk keluar dengan aman setelah selesai bekerja, klik tombol merah "Keluar" di kiri bawah sidebar.',
        ],
        figure: {
          number: 9,
          file: '09-admin-login.png',
          caption: 'Tampilan halaman Login Admin Panel (/admin).',
        },
      },
    ],
  },
  {
    id: 'bab-4-dashboard',
    number: 4,
    title: 'Dashboard Admin',
    summary: 'Pusat ringkasan statistik halaman, konten, kunjungan pengunjung, pesan formulir masuk, antrian persetujuan, storage, dan kesehatan sistem.',
    adminTab: 'dashboard',
    subsections: [
      {
        id: '4-1-membaca-dashboard',
        title: '4.1 Fitur dan Metrik pada Dashboard',
        paragraphs: [
          'Dashboard adalah halaman pertama yang tampil setelah login. Seluruh angka di dalamnya dibaca secara langsung (live) dari database.',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → Menu "Dashboard" (halaman utama setelah login)',
          publicLocation: 'Tidak tampil ke publik — justru merekam & merangkum hasil interaksi pengunjung dari Website Publik secara real-time',
          exampleResult: 'Begitu pengunjung mengisi form di /kontak atau membuka /layanan, angka "Pesan Masuk Baru" dan "Kunjungan Halaman" langsung meningkat dan muncul di panel pratinjau Dashboard.',
        },
        bullets: [
          'Quick Actions (Baris Atas): Tombol pintas + Halaman Baru, + Konten Baru, Unggah Media, dan Lihat Website Publik.',
          '6 Kartu Statistik Utama: Total Halaman (& jumlah published), Berita & Artikel, Kunjungan Halaman, Pengguna Aktif, Pesan Masuk Baru, dan Konten Menunggu Persetujuan (status review).',
          'Konten Terbaru: 8 item konten terakhir yang dibuat/diedit beserta lencana statusnya.',
          'Pesan Masuk & Antrian Review: Pratinjau cepat pesan formulir terbaru dan daftar konten yang menunggu persetujuan.',
          'Kesehatan Sistem, Storage & Aktivitas Terakhir: Status server (HEALTHY), memori RSS, total ruang upload terpakai, Cache Hit Rate, dan ringkasan Audit Trail.',
        ],
        figure: {
          number: 10,
          file: '10-admin-dashboard.png',
          caption: 'Dashboard Admin CMS menampilkan statistik aktual, pesan masuk, status kesehatan server, dan aktivitas audit.',
        },
      },
    ],
  },
  {
    id: 'bab-5-pages-builder',
    number: 5,
    title: 'Dynamic Page Management & Visual Page Builder (27 Komponen)',
    summary:
      'Membuat halaman baru tanpa coding, menyusun tata letak dengan 27 komponen drag & drop, mengatur SEO/template/jadwal tayang, serta mengembalikan (restore) revisi lama.',
    adminTab: 'pages',
    subsections: [
      {
        id: '5-1-membuat-halaman-dan-builder',
        title: '5.1 Membuat Halaman & Menyusun Section di Visual Page Builder',
        paragraphs: [
          'Menu "Halaman & Page Builder" digunakan untuk membuat halaman web mandiri (seperti Beranda, Profil, Beasiswa, Promo, Landing Page) dan menyusun blok tampilannya dari atas ke bawah secara visual.',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → "Halaman & Page Builder" → Tab "Visual Builder"',
          publicLocation: 'Tampil sebagai Area Isi Utama (Body) pada alamat URL halaman: /{slug} (atau / jika ditandai sebagai Halaman Utama / Homepage)',
          exampleResult: 'Menambahkan komponen Hero Banner + Contact Form pada halaman slug "beasiswa-2027" lalu menerbitkannya membuat halaman /beasiswa-2027 langsung tampil lengkap (lihat contoh hasil nyata di Gambar 27).',
        },
        steps: [
          'Ketik judul halaman baru di kolom kanan atas lalu klik "+ Buat Halaman". Halaman baru tersimpan sebagai Draft.',
          'Klik nama halaman di panel kiri ("Daftar Halaman") untuk membukanya. Gunakan tombol "Duplikasi" jika ingin menyalin halaman yang sudah ada.',
          'Pada tab "Visual Builder", klik salah satu dari 27 komponen di daftar "Component Registry" untuk menambahkannya ke halaman.',
          'Seret & lepas (Drag & Drop) baris section pada panel kanan ("Susunan Section") untuk mengubah urutan tampil dari atas ke bawah.',
          'Klik tombol "Konfigurasi" pada section mana pun untuk mengatur Judul Section, Status Aktif/Nonaktif, Sumber Data (Statis / Dinamis dari DB), Warna & Spacing, Animasi, Visibilitas Perangkat (Desktop/Tablet/Mobile), serta Konten JSON.',
          'Klik "Simpan Section". Urutan dan tampilan pada halaman publik langsung berubah seketika.',
        ],
        figure: {
          number: 11,
          file: '11-admin-pages-builder.png',
          caption: 'Visual Page Builder menampilkan daftar halaman, Component Registry (27 komponen), susunan section drag & drop, dan panel konfigurasi section.',
        },
      },
      {
        id: '5-2-daftar-27-komponen',
        title: '5.2 Daftar Lengkap 27 Komponen Page Builder & Hasil Tampilnya',
        paragraphs: [
          'Seluruh 27 komponen di bawah ini dapat dipasang berulang kali dan dikombinasikan bebas di halaman mana pun. Komponen bertanda "Ya" pada kolom Data Dinamis akan otomatis menampilkan data terbaru dari modul Konten terkait tanpa perlu diedit manual.',
        ],
        table: {
          headers: ['No', 'Tipe Komponen', 'Data Dinamis', 'Tampil Seperti Apa di Halaman Publik?'],
          rows: [
            ['1', 'Hero Banner (hero_banner)', 'Ya (banner)', 'Blok pembuka besar di atas halaman dengan lencana, judul besar, deskripsi, gambar, dan 2 tombol aksi'],
            ['2', 'Image Slider (image_slider)', 'Ya (banner)', 'Banner geser (carousel) otomatis dengan tombol panah kiri/kanan dan titik indikator'],
            ['3', 'Text Editor (text_editor)', 'Statis', 'Paragraf teks terformat (heading, tebal, miring, daftar poin, tautan) tersanitasi'],
            ['4', 'Image (image)', 'Statis', 'Gambar tunggal responsif (lazy-load) lengkap dengan keterangan/caption di bawahnya'],
            ['5', 'Video (video)', 'Ya (video_gallery)', 'Pemutar video MP4/WebM atau bingkai embed YouTube/Vimeo responsif'],
            ['6', 'Button (button)', 'Statis', 'Tombol aksi menonjol (Primary / Secondary / Outline) rata kiri, tengah, atau kanan'],
            ['7', 'Card (card)', 'Statis', 'Deretan kartu bergambar dengan judul, ringkasan singkat, dan tombol baca selengkapnya'],
            ['8', 'Grid Layout (grid_layout)', 'Statis', 'Kotak informasi berjajar rapi dalam 2, 3, atau 4 kolom'],
            ['9', 'Two Column Layout', 'Statis', 'Dua kolom berdampingan (cocok untuk Visi & Misi atau Teks + Foto)'],
            ['10', 'Three Column Layout', 'Statis', 'Tiga kolom sejajar untuk menonjolkan 3 keunggulan atau pilar utama'],
            ['11', 'Product List (product_list)', 'Ya (product)', 'Daftar kartu produk terbaru otomatis dari modul Konten → Produk'],
            ['12', 'Service List (service_list)', 'Ya (service)', 'Daftar kartu layanan aktif otomatis dari modul Konten → Layanan (contoh: Gambar 6)'],
            ['13', 'News List (news_list)', 'Ya (news)', 'Daftar berita/artikel terbaru lengkap dengan tombol "Lihat Semua" ke halaman arsip'],
            ['14', 'Gallery (gallery)', 'Ya (photo_gallery)', 'Grid galeri foto responsif dengan judul dan caption'],
            ['15', 'Testimonial (testimonial)', 'Ya (testimonial)', 'Kartu kutipan testimoni lengkap dengan nama, jabatan, dan instansi pemberi testimoni'],
            ['16', 'FAQ Accordion (faq_accordion)', 'Ya (faq)', 'Daftar tanya-jawab yang bisa diklik untuk membuka/menutup jawabannya'],
            ['17', 'Counter & Statistik', 'Statis', 'Deretan kotak angka besar (mis. 15.000+ Mahasiswa, 98% Lulusan Terserap)'],
            ['18', 'Timeline (timeline)', 'Statis', 'Garis waktu vertikal kronologis untuk sejarah, tahapan seleksi, atau roadmap (contoh: Gambar 5)'],
            ['19', 'Organization Structure', 'Ya (org_structure)', 'Bagan hierarki unit dan jabatan organisasi dari modul Struktur Organisasi'],
            ['20', 'Team Member (team_member)', 'Ya (management_profile)', 'Kartu foto/inisial, nama, dan jabatan tim manajemen/pimpinan'],
            ['21', 'Client & Partner Logo', 'Ya (partner)', 'Deretan kotak logo mitra, sponsor, atau instansi kerja sama'],
            ['22', 'Call to Action (call_to_action)', 'Statis', 'Kotak ajakan berwarna menonjol dengan teks persuasi dan tombol aksi'],
            ['23', 'Contact Form (contact_form)', 'Form Builder', 'Menampilkan formulir interaktif dari Form Builder langsung di halaman (contoh: Gambar 7 & 29)'],
            ['24', 'Maps (maps)', 'Statis', 'Peta lokasi interaktif Google Maps atau OpenStreetMap'],
            ['25', 'Document Download', 'Ya (document)', 'Daftar dokumen resmi lengkap dengan tombol unduh berkas (contoh: Gambar 6)'],
            ['26', 'Tabs (tabs)', 'Statis', 'Panel tab klik-pindah untuk merangkum banyak informasi tanpa membuat halaman terlalu panjang'],
            ['27', 'Divider & Spacer', 'Statis', 'Garis pemisah horizontal atau ruang kosong vertikal antar bagian'],
          ],
        },
      },
      {
        id: '5-3-pengaturan-halaman-seo',
        title: '5.3 Pengaturan Halaman, Permalink, Template, Workflow & SEO',
        paragraphs: [
          'Tab "Pengaturan & SEO" mengendalikan alamat URL halaman, jenis layout template (Default, Landing, Full Width, Sidebar Kiri/Kanan, Blank Canvas), status tayang (Draft, Review, Published, Archived), jadwal tayang otomatis, penanda Halaman Utama (Homepage), serta judul/deskripsi SEO di Google.',
        ],
        whereItAppears: {
          adminLocation: 'Halaman & Page Builder → pilih halaman → Tab "Pengaturan & SEO"',
          publicLocation: 'Menentukan URL publik (/{slug} atau custom permalink), judul tab browser (<title>), pratinjau share media sosial (Open Graph), dan kemunculan di /sitemap.xml',
          exampleResult: 'Mengubah status halaman dari "Draft" ke "Published" membuat halaman langsung bisa dibuka publik (sebelumnya 404 untuk tamu) dan otomatis terdaftar di /sitemap.xml.',
        },
        steps: [
          'Klik tab "Pengaturan & SEO" pada halaman yang sedang dibuka.',
          'Atur Slug URL (mis. beasiswa-2027) atau Custom Permalink (mis. /program/beasiswa-2027).',
          'Ubah Status Publikasi ke "Published" agar halaman dapat diakses pengunjung (gunakan "Live Preview" untuk mengecek saat masih Draft).',
          'Isi SEO Meta Title & Meta Description lalu klik "Simpan Perubahan Halaman".',
        ],
        figure: {
          number: 12,
          file: '12-admin-pages-settings.png',
          caption: 'Tab Pengaturan & SEO Halaman mencakup slug, custom permalink, template, workflow status, jadwal publikasi, dan metadata SEO.',
        },
      },
      {
        id: '5-4-revisi-restore',
        title: '5.4 Revision History & Restore Versi Sebelumnya',
        paragraphs: [
          'Setiap kali halaman atau susunan section disimpan, sistem otomatis menyimpan salinan cadangan versi (snapshot) di database sehingga Anda selalu bisa membatalkan kesalahan edit dengan 1 klik.',
        ],
        whereItAppears: {
          adminLocation: 'Halaman & Page Builder → pilih halaman → Tab "Revisi (N)"',
          publicLocation: 'Mengembalikan seluruh isi teks dan urutan section pada URL publik halaman tersebut ke kondisi persis seperti versi yang dipilih',
          exampleResult: 'Jika teks atau banner halaman tidak sengaja terhapus pada versi #4, klik "Restore Versi Ini" pada versi #3 → tampilan publik langsung kembali utuh seperti versi #3.',
        },
        steps: [
          'Klik tab "Revisi (N)" pada halaman terkait.',
          'Periksa daftar versi, catatan perubahan, nama editor, dan waktu simpan.',
          'Klik tombol "Restore Versi Ini" pada versi yang diinginkan.',
          'Refresh halaman publik untuk melihat konten dan section kembali seperti semula.',
        ],
        figure: {
          number: 13,
          file: '13-admin-pages-revisions.png',
          caption: 'Tab Riwayat Revisi Halaman lengkap dengan tombol Restore Versi Ini.',
        },
      },
    ],
  },
  {
    id: 'bab-6-dynamic-menu',
    number: 6,
    title: 'Dynamic Menu Management',
    summary:
      'Mengelola menu navigasi Header, Footer, Sidebar, dan Mobile secara dinamis dengan submenu bertingkat, Mega Menu, drag & drop urutan, dan sakelar aktif/nonaktif instan.',
    adminTab: 'menus',
    subsections: [
      {
        id: '6-1-kelola-menu',
        title: '6.1 Membuat Menu, Submenu Multi-Level & Menghubungkan ke Halaman CMS',
        paragraphs: [
          'Semua tautan navigasi yang diklik pengunjung pada website berasal dari modul "Dynamic Menu". Anda dapat menghubungkan item menu ke Halaman CMS, Kategori Konten, tautan internal (/berita), maupun tautan eksternal (https://...).',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → Menu "Dynamic Menu" (pilih grup lokasi: Header, Footer, Sidebar, atau Mobile)',
          publicLocation: 'Lokasi "header" tampil di bar navigasi atas semua halaman; "footer" di kolom tautan bawah; "sidebar" pada halaman bertemplate Sidebar; "mobile" pada menu ☰ di HP',
          exampleResult: 'Menambahkan item "Beasiswa 2027" bertipe Halaman CMS ke menu Header → tombol "Beasiswa 2027" langsung tampil di bar navigasi atas dan saat diklik membuka /beasiswa-2027 (lihat Gambar 27).',
        },
        steps: [
          'Pilih lokasi menu di panel kiri ("Daftar Menu", mis. Navigasi Utama / header).',
          'Isi Label menu (mis. "Beasiswa 2027") dan pilih Tipe Link (mis. "Halaman CMS", lalu pilih halamannya dari dropdown).',
          'Jika ingin menjadikannya submenu, pilih menu induknya pada dropdown "Submenu dari".',
          'Centang "Aktifkan Mega Menu" pada menu induk jika ingin panel dropdown lebar multi-kolom dengan deskripsi.',
          'Klik "+ Tambah ke Menu". Seret & lepas (drag & drop) item di panel kanan untuk mengubah urutan kiri-ke-kanan.',
          'Klik tombol "Preview Struktur Menu" untuk memastikan hierarki sudah benar sebelum mengecek Website Publik.',
        ],
        tips: [
          'Ingin menyembunyikan menu sementara tanpa menghapusnya? Klik badge hijau "Aktif" menjadi abu-abu "Nonaktif" — menu tersebut seketika hilang dari Website Publik.',
        ],
        figure: {
          number: 14,
          file: '14-admin-menus.png',
          caption: 'Halaman Dynamic Menu Management lengkap dengan daftar lokasi menu, form item multi-level/Mega Menu, drag & drop urutan, dan panel Preview Struktur Menu.',
        },
      },
    ],
  },
  {
    id: 'bab-7-content-management',
    number: 7,
    title: 'Dynamic Content Management (19 Modul)',
    summary:
      'Mengelola 17 modul konten publikasi ditambah Kategori dan Tags dengan pencarian, filter status, dan halaman arsip/detail publik otomatis.',
    adminTab: 'content',
    subsections: [
      {
        id: '7-1-kelola-17-modul',
        title: '7.1 Mengelola 17 Modul Konten & Lokasi Tampil Masing-Masing',
        paragraphs: [
          'Menu "Konten (19 Modul)" menyediakan satu tempat terpadu untuk menulis berita, artikel, pengumuman, agenda, katalog produk/layanan, dokumen unduhan, FAQ, testimoni, hingga struktur organisasi. Setiap modul memiliki halaman arsip dan detail publik sendiri, sekaligus dapat ditarik otomatis ke komponen Page Builder.',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → "Konten (19 Modul)" → pilih tombol pil modul yang diinginkan',
          publicLocation: '1) Halaman Arsip & Detail khusus masing-masing modul (lihat kolom URL pada tabel di bawah), 2) Section dinamis Page Builder di Beranda/Tentang/Layanan, 3) Otomatis masuk ke /sitemap.xml',
          exampleResult: 'Membuat & menerbitkan Artikel baru di modul Artikel → langsung terbuka di /artikel/:slug dengan tata letak artikel lengkap (lihat contoh hasil nyata di Gambar 30).',
        },
        table: {
          headers: ['No', 'Modul Konten', 'Tampil di URL Publik', 'Tampil Juga di Komponen Page Builder'],
          rows: [
            ['1', 'Berita (news)', '/berita & /berita/:slug', 'News List (Beranda)'],
            ['2', 'Artikel (article)', '/artikel & /artikel/:slug', 'News List (dengan sumber artikel)'],
            ['3', 'Pengumuman (announcement)', '/pengumuman & /pengumuman/:slug', 'News List / Arsip Publikasi'],
            ['4', 'Agenda Kegiatan (event)', '/agenda & /agenda/:slug', 'Daftar Agenda / Arsip'],
            ['5', 'Produk (product)', '/produk & /produk/:slug', 'Product List'],
            ['6', 'Layanan (service)', '/layanan & /layanan/:slug', 'Service List (Halaman Layanan — Gambar 6)'],
            ['7', 'Portfolio (portfolio)', '/portfolio & /portfolio/:slug', 'Grid / Arsip Portfolio'],
            ['8', 'Galeri Foto (photo_gallery)', '/galeri-foto', 'Gallery'],
            ['9', 'Galeri Video (video_gallery)', '/galeri-video', 'Video'],
            ['10', 'Dokumen & Download (document)', '/dokumen', 'Document Download (Halaman Layanan — Gambar 6)'],
            ['11', 'Karier & Lowongan (career)', '/karier & /karier/:slug', 'Halaman Arsip Karier'],
            ['12', 'FAQ (faq)', '/faq', 'FAQ Accordion'],
            ['13', 'Testimonial (testimonial)', '/testimonial', 'Testimonial (Beranda)'],
            ['14', 'Mitra & Pelanggan (partner)', '/mitra', 'Client & Partner Logo (Beranda)'],
            ['15', 'Struktur Organisasi (org_structure)', '/struktur-organisasi', 'Organization Structure (Tentang Kami)'],
            ['16', 'Profil Manajemen (management_profile)', '/manajemen', 'Team Member (Tentang Kami)'],
            ['17', 'Banner & Slider (banner)', '/banner', 'Hero Banner / Image Slider'],
          ],
        },
        steps: [
          'Pilih jenis modul konten pada deretan tombol di atas (mis. Berita atau Artikel).',
          'Klik "+ Tambah [Modul]", isi Judul, Kategori, Status ("Published" agar langsung tampil), Ringkasan, Isi Konten HTML, dan Metadata JSON bila perlu.',
          'Klik "Simpan". Klik tautan "Lihat" di kolom Aksi untuk langsung membuka hasil jadinya di Website Publik.',
        ],
        figure: {
          number: 15,
          file: '15-admin-content-modules.png',
          caption: 'Antarmuka Dynamic Content Management dengan pemilih 17 modul konten, filter status, pencarian, dan aksi CRUD.',
        },
      },
      {
        id: '7-2-kategori-tags',
        title: '7.2 Mengelola Kategori (Modul #18) & Tags (Modul #19)',
        paragraphs: [
          'Kategori dan Tags membantu pengunjung menyaring berita/artikel berdasarkan topik. Kategori juga bisa langsung dipilih sebagai tujuan tautan pada Dynamic Menu.',
        ],
        whereItAppears: {
          adminLocation: 'Konten (19 Modul) → klik tombol "Kategori" atau "Tags" di kanan atas',
          publicLocation: 'Tampil sebagai lencana/filter topik pada halaman Arsip (?category=slug) dan dapat dipasang sebagai item navigasi di Menu Header/Footer',
          exampleResult: 'Membuat kategori "Beasiswa" di modul Artikel lalu memilihnya pada artikel baru membuat pengunjung bisa memfilter khusus artikel bertopik Beasiswa.',
        },
        figure: {
          number: 16,
          file: '16-admin-content-categories.png',
          caption: 'Halaman pengelolaan Kategori per modul konten (dan tab Tags di sebelahnya).',
        },
      },
    ],
  },
  {
    id: 'bab-8-media-library',
    number: 8,
    title: 'Media Library & Optimasi Gambar WebP',
    summary:
      'Pusat unggah gambar dan berkas (drag & drop), folder, kompresi WebP otomatis, alt text SEO, dan pelacakan lokasi pemakaian file.',
    adminTab: 'media',
    subsections: [
      {
        id: '8-1-upload-optimasi',
        title: '8.1 Mengunggah, Mengorganisasi Folder & Mengoptimasi Media',
        paragraphs: [
          'Semua gambar (PNG/JPG/WebP/SVG) dan dokumen (PDF/DOCX/XLSX) dikelola melalui Media Library. Setiap gambar yang diunggah otomatis dikompres dan dikonversi ke format WebP oleh mesin Sharp agar halaman publik ringan dan cepat dibuka.',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → Menu "Media Library"',
          publicLocation: 'Setiap berkas tersimpan di alamat /uploads/... dan akan tampil di Website Publik saat URL-nya dipasang di Logo/Favicon (Settings), Gambar Hero/Card/Galeri (Page Builder), atau Lampiran Konten/Dokumen',
          exampleResult: 'Mengunggah file logo PNG → sistem otomatis menghasilkan versi .webp lebih ringan → salin URL WebP ke Settings "URL Logo" → logo baru langsung tampil tajam di Header Website Publik (lihat Gambar 28).',
        },
        steps: [
          'Buka menu "Media Library". Opsional: buat folder di panel kiri (mis. "Logo", "Banner", "Dokumen").',
          'Seret & lepas file ke area kotak putus-putus atau klik "+ Unggah File".',
          'Klik kartu file untuk melihat panel detail kanan: dimensi piksel, ukuran file, URL Asli, URL WebP, dan jumlah halaman/konten yang memakai file tersebut.',
          'Isi Alt Text (penting untuk SEO Google Images) dan Caption lalu klik "Simpan".',
          'Salin URL WebP untuk digunakan pada Settings, Page Builder, atau Konten.',
        ],
        figure: {
          number: 17,
          file: '17-admin-media-library.png',
          caption: 'Media Library dengan area drag & drop upload, folder, lencana WebP, serta panel metadata dan informasi penggunaan file.',
        },
      },
    ],
  },
  {
    id: 'bab-9-form-builder',
    number: 9,
    title: 'Dynamic Form Builder & Manajemen Kiriman',
    summary:
      'Membuat formulir pendaftaran/kontak/survei dengan 10 tipe field, memasangnya ke halaman publik, menerima pesan masuk, dan ekspor CSV/Excel.',
    adminTab: 'forms',
    subsections: [
      {
        id: '9-1-membuat-form',
        title: '9.1 Membuat Formulir & Mengatur 10 Tipe Field',
        paragraphs: [
          'Form Builder memungkinkan Anda membuat berbagai jenis formulir (Kontak, Pendaftaran Beasiswa, Pengaduan, Survei, Lamaran Kerja) tanpa perlu programmer, lalu menempelkannya ke halaman mana saja lewat Page Builder.',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → "Form Builder" → Tab "Desain Field" (lalu sematkan melalui Page Builder → komponen "Contact Form")',
          publicLocation: 'Tampil di dalam halaman publik tempat komponen Contact Form dipasang (contoh: /kontak pada Gambar 7 atau /beasiswa-2027 pada Gambar 29)',
          exampleResult: 'Membuat "Formulir Pendaftaran Beasiswa 2027" berisi field Nama, Email, dan Dropdown Jalur Beasiswa → setelah dipasang di halaman /beasiswa-2027, pengunjung langsung bisa mengisi dan mengirim datanya (lihat Gambar 29).',
        },
        table: {
          headers: ['Tipe Field', 'Tampil Sebagai Input Apa & Validasi Otomatisnya'],
          rows: [
            ['text', 'Kotak ketik 1 baris (mendukung batas min/maks karakter)'],
            ['textarea', 'Kotak ketik lebar multi-baris untuk pesan atau alamat'],
            ['email', 'Kotak email dengan pemeriksaan format alamat email otomatis'],
            ['number', 'Kotak angka numerik (mendukung batas nilai minimum/maksimum)'],
            ['phone', 'Kotak nomor telepon / WhatsApp'],
            ['date', 'Pemilih tanggal kalender (date picker)'],
            ['dropdown', 'Daftar pilihan tarik-turun (opsi dipisahkan tanda koma)'],
            ['radio', 'Pilihan tunggal bulat (radio button)'],
            ['checkbox', 'Kotak centang (persetujuan atau pilihan ganda)'],
            ['file', 'Tombol pilih file lampiran aman (divalidasi server)'],
          ],
        },
        steps: [
          'Buka "Form Builder", ketik nama formulir baru lalu klik "+ Buat Formulir".',
          'Atur Email Notifikasi (opsional) dan Label Tombol Kirim.',
          'Klik "+ Tambah Field" untuk menambahkan pertanyaan, pilih tipe field, isi opsi (untuk dropdown/radio/checkbox), dan centang "Wajib" jika harus diisi.',
          'Klik "Simpan Formulir", catat slug formulir, lalu pasangkan di Page Builder menggunakan komponen Contact Form.',
        ],
        figure: {
          number: 18,
          file: '18-admin-forms-builder.png',
          caption: 'Dynamic Form Builder menampilkan editor field, tipe input, opsi pilihan, dan status wajib isi.',
        },
      },
      {
        id: '9-2-kiriman-export',
        title: '9.2 Melihat Data Kiriman Pengunjung & Export CSV / Excel',
        paragraphs: [
          'Begitu pengunjung menekan tombol Kirim pada website publik, data melewati pemeriksaan anti-spam honeypot lalu langsung masuk ke daftar Kiriman Admin.',
        ],
        whereItAppears: {
          adminLocation: 'Form Builder → pilih formulir → Tab "Kiriman (N)" (ringkasannya juga tampil di Dashboard Admin)',
          publicLocation: 'Pengunjung menerima pesan konfirmasi hijau tepat di bawah formulir (lihat Gambar 29); data isian hanya dapat dilihat oleh Admin yang berwenang',
          exampleResult: 'Klik "Export Excel" langsung mengunduh file .xlsx rapi berisi seluruh kolom jawaban pendaftar yang siap dibuka di Microsoft Excel.',
        },
        steps: [
          'Klik tab "Kiriman (N)" pada formulir yang dipilih.',
          'Ubah status tindak lanjut (New, Read, Replied, Spam, Archived) untuk menandai progres layanan tim Anda.',
          'Klik "Export CSV" atau "Export Excel" untuk mengunduh rekap data kiriman.',
        ],
        figure: {
          number: 19,
          file: '19-admin-forms-submissions.png',
          caption: 'Tab Kiriman Formulir menampilkan data isian pengunjung, manajemen status, serta tombol Export CSV dan Export Excel.',
        },
      },
    ],
  },
  {
    id: 'bab-10-theme-customization',
    number: 10,
    title: 'Theme Customization & Design Tokens',
    summary:
      'Mengubah identitas warna, font, gaya tombol, radius sudut, mode gelap, dan Custom CSS untuk seluruh website dengan pratinjau langsung (Live Preview).',
    adminTab: 'themes',
    subsections: [
      {
        id: '10-1-kustomisasi-tema',
        title: '10.1 Mengatur Warna, Tipografi, Gaya Tombol & Live Preview',
        paragraphs: [
          'Menu "Theme & Design" mengubah tampilan seluruh Website Publik secara serentak menggunakan Design Tokens (CSS Variables) tanpa menyentuh file CSS.',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → Menu "Theme & Design" (dilengkapi panel Live Preview di sebelah kanan)',
          publicLocation: 'Memengaruhi SELURUH halaman Website Publik: warna Top Bar, tombol CTA Header, tombol Hero, warna link aktif, kartu konten, gaya sudut tombol/kartu, font teks, hingga Dark Mode',
          exampleResult: 'Mengubah Primary Color dari Biru (#1d4ed8) ke Hijau Zamrud (#059669) dan Button Style ke "Pill" langsung mengubah tampilan Beranda secara menyeluruh (bandingkan Gambar 1 vs Gambar 28).',
        },
        steps: [
          'Buka menu "Theme & Design".',
          'Pilih warna Primary, Secondary, Accent, Background, Surface, Text, serta warna Dark Mode.',
          'Atur Font Family, ukuran font, lebar kontainer, Border Radius, gaya judul, dan gaya tombol (Solid / Pill / Outline / Soft).',
          'Khusus Super Admin: dapat menambahkan Custom CSS terbatas di kotak bawah (sistem otomatis menolak kode berbahaya seperti javascript: atau @import).',
          'Klik "Simpan & Terapkan Tema". Cek perubahan langsung pada panel "Live Preview Website Publik" di kanan, atau klik "Reset Default Theme" untuk kembali ke gaya awal.',
        ],
        figure: {
          number: 20,
          file: '20-admin-theme.png',
          caption: 'Halaman Theme Customization dengan Design Tokens, Color Pickers, Custom CSS terbatas, dan Live Preview Website Publik berdampingan.',
        },
      },
    ],
  },
  {
    id: 'bab-11-settings-header-footer',
    number: 11,
    title: 'Dynamic Header, Footer & General Settings',
    summary:
      'Mengatur logo, favicon, nama website, Top Bar, tombol CTA Header, kolom Footer, tombol WhatsApp, Cookie Consent, SMTP, Maintenance Mode, Cache, dan Backup Database.',
    adminTab: 'settings',
    subsections: [
      {
        id: '11-1-konfigurasi-umum',
        title: '11.1 Identitas Website, Header, Footer, SEO, SMTP, Cache & Backup',
        paragraphs: [
          'Semua elemen global yang muncul di bagian atas (Header), bagian bawah (Footer), dan sudut layar Website Publik dikendalikan dari menu "Header, Footer & Settings".',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → Menu "Header, Footer & Settings"',
          publicLocation: '1) Bar paling atas (Top Bar & info kontak), 2) Header (Logo, Nama Situs, Tagline, tombol CTA), 3) Footer paling bawah (Deskripsi, Kolom Tautan, Peta, Newsletter, Copyright), 4) Sudut layar (Cookie Consent & tombol WhatsApp), 5) Halaman Maintenance 503 bila Mode Maintenance aktif',
          exampleResult: 'Mengisi URL Logo WebP, mengubah Nama Situs menjadi "Kampus Nusantara Digital", dan memperbarui teks Top Bar & Copyright langsung terlihat di bagian atas dan bawah Beranda (lihat Gambar 28).',
        },
        bullets: [
          'Identitas Website & Perusahaan: Nama Website, Tagline, URL Logo & Favicon (dari Media Library), Alamat, Telepon, Email Resmi, Nomor WhatsApp, dan Embed Peta.',
          'Header & Footer Dinamis: Sakelar Top Bar, Sticky Header, Tombol CTA Header (Label & URL), Teks Copyright & Deskripsi Footer, Newsletter, Peta Footer, Tombol WhatsApp Mengambang, Kolom Footer JSON, dan Social Media JSON.',
          'SEO, Analytics, Maintenance & Cookie Consent: Akhiran Judul SEO, Meta Description default, ID Google Analytics, isi /robots.txt, Sakelar Mode Maintenance (menampilkan halaman perawatan 503 bagi tamu, sementara Admin tetap bisa melihat situs), dan Sakelar Banner Cookie Consent.',
          'SMTP, Cache & Backup Database: Konfigurasi server email SMTP + tombol "Uji SMTP", tombol "Bersihkan Cache", dan "+ Buat Backup DB" untuk menyimpan salinan database.',
        ],
        steps: [
          'Ubah pengaturan pada blok yang diinginkan.',
          'Klik tombol biru "Simpan Seluruh Pengaturan" di bagian bawah.',
          'Refresh Website Publik untuk melihat perubahan secara instan.',
        ],
        figure: {
          number: 21,
          file: '21-admin-settings.png',
          caption: 'Halaman General Settings, Header & Footer lengkap dengan tombol Bersihkan Cache dan Buat Backup DB.',
        },
      },
    ],
  },
  {
    id: 'bab-12-multilanguage',
    number: 12,
    title: 'Multilanguage (Bahasa & Terjemahan)',
    summary: 'Mengelola bahasa aktif (ID & EN), menambah bahasa baru, dan menerjemahkan menu, halaman, konten, serta alamat URL terlokalisasi.',
    adminTab: 'i18n',
    subsections: [
      {
        id: '12-1-kelola-bahasa-terjemahan',
        title: '12.1 Menambah Bahasa & Mengisi Terjemahan',
        paragraphs: [
          'Secara bawaan tersedia Bahasa Indonesia (id, default/fallback) dan Bahasa Inggris (en). Anda dapat menambah bahasa lain (mis. Arab/RTL, Jepang, Melayu) dan menerjemahkan setiap item menu, halaman, maupun artikel.',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → Menu "Multilanguage"',
          publicLocation: 'Tombol pemilih bahasa (ID / EN / bahasa baru) di pojok kanan Top Bar, serta teks menu, judul/isi halaman, dan URL terlokalisasi (mis. /about-us?lang=en)',
          exampleResult: 'Setelah mengisi terjemahan EN untuk menu dan halaman, pengunjung yang mengklik tombol "EN" langsung melihat tampilan berbahasa Inggris seperti pada Gambar 3.',
        },
        steps: [
          'Panel kiri ("Daftar Bahasa"): isi Kode (mis. ms), Nama, dan Native Name lalu klik "+ Tambah Bahasa" untuk menambah bahasa baru.',
          'Panel kanan ("Editor Terjemahan"): pilih Bahasa tujuan, pilih Jenis Entitas (Halaman CMS / Item Menu / Konten), lalu pilih itemnya.',
          'Ketik terjemahan Judul/Label, Slug URL (mis. tentang-kami → about-us), dan Ringkasan, lalu klik "Simpan Terjemahan".',
        ],
        figure: {
          number: 22,
          file: '22-admin-multilanguage.png',
          caption: 'Halaman Multilanguage Management untuk manajemen bahasa aktif dan editor terjemahan menu, halaman, konten, serta slug.',
        },
      },
    ],
  },
  {
    id: 'bab-13-seo-redirects',
    number: 13,
    title: 'SEO, XML Sitemap, Robots.txt & Redirect Management',
    summary: 'Mengalihkan tautan lama ke tautan baru (301/302) agar tidak muncul error 404, serta memeriksa /sitemap.xml dan /robots.txt dinamis.',
    adminTab: 'redirects',
    subsections: [
      {
        id: '13-1-kelola-redirect',
        title: '13.1 Membuat Aturan Redirect 301/302 & Memverifikasi Sitemap',
        paragraphs: [
          'Jika Anda mengganti alamat (slug) suatu halaman atau memindahkan tautan dari website lama, buat aturan Redirect agar pengunjung dan mesin pencari Google otomatis diarahkan ke halaman baru.',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → Menu "SEO & Redirects"',
          publicLocation: 'Bekerja di balik layar saat pengunjung/Google membuka Path Lama di browser (otomatis pindah ke Target Baru), serta memperbarui file publik /sitemap.xml dan /robots.txt',
          exampleResult: 'Menambahkan redirect "/profil-lama" → "/tentang-kami" (301): setiap orang yang mengklik tautan lama "/profil-lama" langsung mendarat mulus di "/tentang-kami" dan angka "Hits" di Admin naik +1.',
        },
        steps: [
          'Buka menu "SEO & Redirects".',
          'Isi Path Lama (mis. /profil-lama), Target Baru (mis. /tentang-kami), dan pilih kode HTTP (301 Permanent atau 302 Temporary).',
          'Klik "+ Tambah Redirect".',
          'Gunakan tombol pintas "Buka /sitemap.xml ↗" dan "Buka /robots.txt ↗" di kanan atas untuk meninjau file SEO publik.',
        ],
        figure: {
          number: 23,
          file: '23-admin-redirects.png',
          caption: 'Halaman SEO & Redirect Management beserta hit counter dan pintasan ke XML Sitemap dan Robots.txt.',
        },
      },
    ],
  },
  {
    id: 'bab-14-users-rbac-audit',
    number: 14,
    title: 'User Management, RBAC & Audit Trail',
    summary:
      'Mengatur akun staf pengelola, hak akses (Role & Permission) per menu/aksi, serta memantau catatan jejak aktivitas (Audit Log).',
    adminTab: 'rbac',
    subsections: [
      {
        id: '14-1-manajemen-pengguna',
        title: '14.1 Manajemen Pengguna (Users)',
        paragraphs: [
          'Pada tab "Pengguna", administrator menambah akun staf baru (mis. staf Humas, Editor Berita, Reviewer) beserta perannya, atau menonaktifkan akun staf yang sudah tidak bertugas.',
        ],
        whereItAppears: {
          adminLocation: 'Sidebar Admin → "Users, RBAC & Audit" → Tab "Pengguna"',
          publicLocation: 'Internal Admin Panel — menentukan siapa saja yang bisa login di /admin (nama penulis konten juga dapat tampil sebagai byline di artikel publik seperti "Oleh Super Administrator" pada Gambar 30)',
          exampleResult: 'Menambah akun staf baru dengan role "Editor" → staf tersebut bisa langsung login di /admin menggunakan email & kata sandinya.',
        },
        steps: [
          'Buka menu "Users, RBAC & Audit" → Tab "Pengguna".',
          'Isi Nama Lengkap, Email, Kata Sandi (minimal 8 karakter), pilih Role, lalu klik "+ Tambah User".',
          'Klik "Hapus" pada baris pengguna untuk menonaktifkan akun dan mencabut sesi loginnya seketika.',
        ],
        figure: {
          number: 24,
          file: '24-admin-rbac-users.png',
          caption: 'Tab Manajemen Pengguna pada modul Users, RBAC & Audit.',
        },
      },
      {
        id: '14-2-role-permission-matrix',
        title: '14.2 Role Dinamis & Permission Matrix (RBAC)',
        paragraphs: [
          'Sistem menyediakan 6 role awal (Super Administrator, Administrator, Editor, Author, Reviewer, Viewer) dengan 128 izin granular (16 modul × 8 aksi: view, create, update, delete, publish, approve, export, restore). Anda juga bisa membuat role kustom baru.',
        ],
        whereItAppears: {
          adminLocation: 'Users, RBAC & Audit → Tab "Role & Permission" → tombol "Atur Izin"',
          publicLocation: 'Mengatur menu sidebar apa saja yang muncul bagi tiap akun di Admin Panel, tombol aksi apa yang boleh dijalankan, serta visibilitas item menu tertentu yang dibatasi per Role',
          exampleResult: 'Jika role "Author" tidak dicentang izin "settings.update", menu "Header, Footer & Settings" tidak akan muncul di sidebar Author dan akses API-nya otomatis ditolak (HTTP 403).',
        },
        steps: [
          'Klik tab "Role & Permission".',
          'Isi Nama Role & Deskripsi lalu klik "+ Buat Role" jika membutuhkan peran baru.',
          'Klik "Atur Izin" pada role yang dipilih, centang izin modul.aksi yang diperbolehkan, lalu klik "Simpan Izin".',
        ],
        figure: {
          number: 25,
          file: '25-admin-rbac-roles.png',
          caption: 'Tab Role & Permission Matrix menampilkan daftar role dan kotak centang izin granular per modul.',
        },
      },
      {
        id: '14-3-audit-log',
        title: '14.3 Audit Trail (Log Aktivitas Pengguna)',
        paragraphs: [
          'Setiap aksi penting — login, membuat/mengubah halaman, mengganti tema, menghapus konten, restore revisi, backup DB, hingga clear cache — terekam otomatis secara kronologis di tab "Audit Log".',
        ],
        whereItAppears: {
          adminLocation: 'Users, RBAC & Audit → Tab "Audit Log" (5 aktivitas terakhir juga muncul di Dashboard Admin)',
          publicLocation: 'Internal Admin Panel — digunakan untuk keamanan, akuntabilitas tim, dan pelacakan perubahan website',
          exampleResult: 'Jika ada perubahan warna tema atau penghapusan menu, Super Admin langsung dapat melihat siapa pelakunya, modul apa yang diubah, dan jam berapa dilakukan.',
        },
        figure: {
          number: 26,
          file: '26-admin-audit-log.png',
          caption: 'Tab Audit Log menampilkan jejak aktivitas seluruh pengguna Admin Panel secara kronologis.',
        },
      },
    ],
  },
  {
    id: 'bab-15-contoh-hasil-nyata',
    number: 15,
    title: 'Studi Kasus & Contoh Hasil Perubahan Nyata (Dari Admin ke Website Publik)',
    summary:
      'Empat contoh nyata lengkap dengan screenshot live yang memperlihatkan langkah di Admin Panel dan bagaimana hasilnya langsung tampil di Website Publik tanpa ubah source code.',
    publicLink: '/',
    subsections: [
      {
        id: '15-1-contoh-halaman-menu-baru',
        title: '15.1 Contoh Hasil #1: Membuat Halaman Baru + Page Builder + Menu Header',
        paragraphs: [
          'Skenario: Tim kampus ingin membuka halaman pendaftaran "Program Beasiswa Unggulan 2027" dan menampilkannya langsung di bar navigasi atas (Header) agar mudah ditemukan pengunjung.',
        ],
        whereItAppears: {
          adminLocation: '1) Halaman & Page Builder (+ Buat Halaman "Program Beasiswa Unggulan 2027", slug "beasiswa-2027", tambah Hero Banner & Contact Form, set Published) → 2) Dynamic Menu (Header → Tambah "Beasiswa 2027" bertipe Halaman CMS)',
          publicLocation: '1) Tautan menu "Beasiswa 2027" tampil di Bar Navigasi Header di semua halaman → 2) Isi halaman tampil penuh di alamat /beasiswa-2027',
          exampleResult: 'Perhatikan Gambar 27: tombol "Beasiswa 2027" langsung muncul di sebelah kanan "Kontak" pada Header, dan halaman /beasiswa-2027 menampilkan header biru, Hero Banner "Beasiswa Unggulan Nusantara 2027", serta Formulir Pendaftaran di bawahnya.',
        },
        figure: {
          number: 27,
          file: '27-hasil-halaman-menu-baru.png',
          caption: 'Contoh Hasil Nyata #1: Menu "Beasiswa 2027" otomatis muncul di Header dan halaman baru /beasiswa-2027 lengkap dengan Hero Banner & Formulir langsung tayang di Website Publik.',
        },
      },
      {
        id: '15-2-contoh-tema-logo-topbar',
        title: '15.2 Contoh Hasil #2: Mengganti Warna Tema, Logo WebP, Nama Situs & Top Bar',
        paragraphs: [
          'Skenario: Organisasi melakukan rebranding dari tema Biru bawaan (Gambar 1) menjadi tema Hijau Zamrud dengan tombol membulat (Pill), mengunggah Logo WebP baru "KAMPUS GO", mengubah nama situs menjadi "Kampus Nusantara Digital", dan memperbarui teks pengumuman Top Bar serta Copyright Footer.',
        ],
        whereItAppears: {
          adminLocation: '1) Media Library (upload PNG logo → otomatis jadi .webp) → 2) Theme & Design (Primary #059669, Button Style "Pill") → 3) Header, Footer & Settings (tempel URL Logo WebP, ubah Nama Situs, Top Bar Text, dan Footer Copyright)',
          publicLocation: 'Langsung mengubah tampilan visual seluruh Website Publik — paling terlihat pada Top Bar, pojok kiri Header (Logo & Nama), tombol CTA, serta tombol Hero di Beranda (/)',
          exampleResult: 'Bandingkan Gambar 1 (Sebelum) dengan Gambar 28 (Sesudah): Top Bar kini hijau tua bertuliskan "INFO TERBARU: Pendaftaran Beasiswa Unggulan 2027 Resmi Dibuka!", logo "KAMPUS GO" menggantikan kotak "SI", nama situs berubah, dan seluruh tombol berubah menjadi hijau zamrud berbentuk kapsul (pill).',
        },
        figure: {
          number: 28,
          file: '28-hasil-tema-logo-footer.png',
          caption: 'Contoh Hasil Nyata #2: Perubahan Warna Tema ke Hijau Zamrud + Tombol Pill + Logo WebP "KAMPUS GO" + Teks Top Bar baru langsung tampil di Beranda Website Publik (bandingkan dengan Gambar 1).',
        },
      },
      {
        id: '15-3-contoh-form-terkirim',
        title: '15.3 Contoh Hasil #3: Pengunjung Mengisi Formulir Dinamis & Konfirmasi Sukses',
        paragraphs: [
          'Skenario: Setelah formulir "Formulir Pendaftaran Beasiswa 2027" dibuat di Form Builder dan disematkan ke halaman /beasiswa-2027, calon mahasiswa mengisi Nama Lengkap, Email Aktif, dan memilih Jalur Beasiswa lalu mengklik tombol Kirim.',
        ],
        whereItAppears: {
          adminLocation: 'Form Builder (buat field Nama, Email, Dropdown Jalur) + Page Builder (komponen Contact Form) → hasil kiriman masuk ke Form Builder Tab "Kiriman" & Dashboard Admin',
          publicLocation: 'Formulir tampil di bagian isi halaman /beasiswa-2027; setelah tombol Kirim ditekan, notifikasi sukses berwarna hijau langsung muncul tepat di bawah kolom formulir',
          exampleResult: 'Perhatikan Gambar 29: pesan hijau "Terima kasih, data Anda telah berhasil dikirim." tampil instan tanpa reload halaman penuh, sementara data "Rizky Ramadhan — Prestasi Akademik" otomatis masuk ke tabel Kiriman Admin dan siap diekspor ke CSV/Excel.',
        },
        figure: {
          number: 29,
          file: '29-hasil-form-terkirim.png',
          caption: 'Contoh Hasil Nyata #3: Formulir Pendaftaran Beasiswa 2027 tampil di halaman publik dan menampilkan pesan sukses hijau setelah diisi & dikirim pengunjung.',
        },
      },
      {
        id: '15-4-contoh-artikel-publik',
        title: '15.4 Contoh Hasil #4: Publikasi Artikel Baru Langsung Tayang di /artikel/:slug',
        paragraphs: [
          'Skenario: Editor menulis artikel baru berjudul "Strategi Transformasi Digital Kampus Berbasis CMS Tanpa Coding" pada modul Konten → Artikel dengan status Published.',
        ],
        whereItAppears: {
          adminLocation: 'Konten (19 Modul) → pilih "Artikel" → "+ Tambah Artikel" → isi judul, ringkasan, isi HTML, set Status "Published" → Simpan',
          publicLocation: '1) Halaman Detail publik di /artikel/strategi-transformasi-digital-kampus-berbasis-cms-tanpa-coding, 2) Daftar Arsip di /artikel, 3) Tautan otomatis di /sitemap.xml & /rss.xml',
          exampleResult: 'Perhatikan Gambar 30: artikel langsung tampil dengan tipografi rapi, tautan "← Kembali ke Artikel", nama penulis & tanggal terbit, ringkasan, subjudul, serta poin-poin terformat lengkap dengan Header & Footer dinamis.',
        },
        figure: {
          number: 30,
          file: '30-hasil-artikel-publik.png',
          caption: 'Contoh Hasil Nyata #4: Artikel yang baru dipublikasikan dari Admin Panel langsung tampil rapi di halaman detail publik /artikel/:slug.',
        },
      },
    ],
  },
  {
    id: 'bab-16-fitur-web-lanjutan',
    number: 16,
    title: 'Fitur Web Lanjutan, Aksesibilitas, RSS, Peta Situs & Public API',
    summary:
      'Panduan lengkap seluruh fitur tambahan pada website: Pencarian Global & Modal Ctrl+K, Pengalaman Baca Modern (Breadcrumb, Waktu Baca, Share/Print, Konten Terkait, Progress Bar, Back-to-Top), Peta Situs HTML, RSS Feed, Aksesibilitas Ukuran Teks, Lightbox Gambar, Newsletter Footer, Custom 404, serta Public REST API.',
    publicLink: '/cari',
    subsections: [
      {
        id: '16-1-pencarian-global',
        title: '16.1 Pencarian Global (/cari) & Modal Pencarian Cepat (🔍 / Ctrl+K)',
        paragraphs: [
          'Pengunjung tidak perlu membuka satu per satu halaman untuk mencari informasi. Website dilengkapi dua cara pencarian lintas seluruh isi website (Halaman CMS + seluruh 17 Modul Konten berstatus Published):',
          '1) Modal Pencarian Cepat: klik ikon kaca pembesar (🔍) di kanan atas Header atau tekan pintasan keyboard Ctrl + K (Cmd + K di Mac) dari halaman mana pun. Begitu mengetik minimal 2 huruf, pratinjau hasil langsung muncul secara real-time tanpa berpindah halaman.',
          '2) Halaman Pencarian Global (/cari): tekan Enter dari modal atau klik tautan "Pencarian" di Footer untuk melihat seluruh hasil lengkap dengan tombol filter per jenis konten (Semua, Halaman, Berita, Artikel, Layanan, Dokumen, dll.) beserta jumlah temuan pada setiap kategori.',
        ],
        whereItAppears: {
          adminLocation: 'Bekerja otomatis membaca seluruh Halaman & Konten berstatus Published (tidak perlu konfigurasi manual)',
          publicLocation: 'Ikon 🔍 di kanan atas Header (buka modal Ctrl+K), halaman penuh /cari (atau /search), tautan Footer "Pencarian", serta tombol pintas di halaman 404',
          exampleResult: 'Mengetik "Digital" langsung menampilkan 17 hasil lintas Halaman, Berita, Artikel, Pengumuman, Agenda, Layanan, Galeri, Karier, Testimoni, hingga Struktur Organisasi (lihat Gambar 31 & 32).',
        },
        figure: {
          number: 31,
          file: '31-fitur-pencarian-global.png',
          caption: 'Halaman Pencarian Global (/cari?q=Digital) menampilkan kotak cari, filter pil jumlah hasil per modul, dan daftar hasil lintas halaman & konten.',
        },
      },
      {
        id: '16-2-modal-pencarian-cepat',
        title: '16.2 Pratinjau Instan pada Modal Pencarian Cepat (Ctrl+K)',
        paragraphs: [
          'Modal Pencarian Cepat memanggil endpoint /api/v1/public/search secara langsung saat pengunjung mengetik, menampilkan hingga 8 hasil teratas beserta lencana jenis konten dan tautan "Lihat seluruh hasil →" ke halaman /cari. Tekan tombol Esc atau klik di luar kotak dialog untuk menutupnya.',
        ],
        figure: {
          number: 32,
          file: '32-fitur-quick-search-modal.png',
          caption: 'Modal Pencarian Cepat (ikon 🔍 / Ctrl+K) terbuka di atas Beranda dengan pratinjau hasil pencarian secara instan.',
        },
      },
      {
        id: '16-3-pengalaman-baca-modern',
        title: '16.3 Halaman Detail Modern: Breadcrumb, Waktu Baca, Share/Cetak, Progress Bar & Konten Terkait',
        paragraphs: [
          'Setiap halaman detail konten (/berita/:slug, /artikel/:slug, /pengumuman/:slug, /layanan-item/:slug, dll.) dilengkapi perangkat baca profesional yang meningkatkan kenyamanan pengunjung dan distribusi informasi:',
        ],
        whereItAppears: {
          adminLocation: 'Otomatis aktif untuk seluruh konten yang dipublikasikan lewat menu "Konten (19 Modul)"',
          publicLocation: 'Seluruh halaman detail konten (/:modul/:slug): Reading Progress Bar di tepi paling atas layar, Breadcrumb & Meta di atas judul, Share/Print Bar di bawah isi, Konten Terkait di bawah artikel, dan tombol ↑ di kanan bawah saat di-scroll',
          exampleResult: 'Saat pengunjung membaca artikel dan menggulir ke bawah, garis progres baca di tepi atas ikut memanjang, tombol ↑ muncul di atas WhatsApp, tombol "Salin Tautan" berubah menjadi "✓ Tautan Tersalin!", dan 3 kartu "Artikel Terkait" tampil otomatis di bawah (lihat Gambar 33).',
        },
        bullets: [
          'Breadcrumb Navigation: Jejak posisi halaman (contoh: Beranda › Artikel › Judul Artikel) untuk navigasi mundur cepat dan optimasi SEO.',
          'Estimasi Waktu Baca & Penghitung Pembaca: Menampilkan perkiraan durasi baca (⏱ X menit baca) dan jumlah kali dibaca (👁 views) yang bertambah otomatis.',
          'Share & Print Bar: Tombol Salin Tautan (1-klik copy clipboard), Bagikan ke WhatsApp, X / Twitter, LinkedIn, serta tombol Cetak (🖨) dengan tata letak khusus cetak (@media print) yang otomatis menyembunyikan header, footer, dan tombol mengambang.',
          'Konten Terkait (Related Content): Menampilkan otomatis hingga 3 publikasi relevan dari modul/kategori yang sama.',
          'Reading Progress Bar & Back-to-Top (↑): Garis indikator progres baca di paling atas jendela browser dan tombol panah ↑ untuk melompat mulus kembali ke atas halaman.',
        ],
        figure: {
          number: 33,
          file: '33-fitur-detail-share-related.png',
          caption: 'Halaman Detail Artikel modern lengkap dengan Reading Progress Bar, tombol Share & Cetak, 3 kartu Artikel Terkait, dan tombol Back-to-Top (↑).',
        },
      },
      {
        id: '16-4-peta-situs-rss-arsip',
        title: '16.4 Peta Situs HTML (/peta-situs), RSS Feed (/rss.xml), Filter Kategori & Pagination Arsip',
        paragraphs: [
          'Selain /sitemap.xml yang dibaca mesin pencari Google, website juga menyediakan Peta Situs HTML (/peta-situs) yang ramah dibaca manusia serta umpan RSS 2.0 (/rss.xml) agar pembaca berita atau sistem agregator dapat memantau publikasi terbaru secara otomatis.',
          'Pada setiap halaman arsip modul (/berita, /artikel, /produk, /dokumen, dll.), pengunjung kini juga dapat menyaring konten dengan 1 klik lewat tombol Filter Kategori ("Semua" + daftar kategori modul), melihat chip filter Tag, dan berpindah halaman dengan Pagination (← Sebelumnya / 1 / 2 / Berikutnya →) saat jumlah item melebihi 12.',
        ],
        whereItAppears: {
          adminLocation: 'Tersinkronisasi otomatis dari Halaman CMS, 17 Modul Konten, dan Kategori yang dikelola di Admin Panel',
          publicLocation: 'Halaman /peta-situs (tautan "Peta Situs" di Footer), /rss.xml (tautan "RSS Feed" di Footer & tag <link rel="alternate">), serta toolbar atas & navigasi bawah seluruh halaman arsip modul',
          exampleResult: 'Membuka /peta-situs langsung menampilkan daftar semua Halaman CMS, daftar tautan utilitas (/cari, /rss.xml, /sitemap.xml, /robots.txt, /manual), dan 17 kartu modul lengkap dengan jumlah item & 5 judul terbaru (lihat Gambar 34).',
        },
        figure: {
          number: 34,
          file: '34-fitur-peta-situs-html.png',
          caption: 'Halaman Peta Situs HTML (/peta-situs) menampilkan seluruh Halaman CMS, tautan Utilitas/Feed, dan indeks 17 Modul Konten Publikasi.',
        },
      },
      {
        id: '16-5-aksesibilitas-newsletter-404-preview',
        title: '16.5 Aksesibilitas (A-/A+), Lightbox Zoom, Newsletter Footer, Custom 404 & Live Preview',
        paragraphs: [
          'Berikut fitur-fitur pendukung lainnya yang aktif di seluruh website agar pengalaman pengunjung dan pengelola benar-benar lengkap:',
        ],
        table: {
          headers: ['Fitur', 'Lokasi Tampil / Cara Menggunakan', 'Hasil & Manfaat'],
          rows: [
            [
              'Pengatur Ukuran Teks (A- / A+)',
              'Tombol "A-" dan "A+" di kanan atas Header (sebelah ikon 🔍 dan ◐)',
              'Memperbesar atau memperkecil skala teks website (85%–125%) dan tersimpan otomatis di browser untuk kenyamanan aksesibilitas',
            ],
            [
              'Image Lightbox Zoom',
              'Klik gambar pada artikel, galeri foto, atau kartu konten (yang bukan tautan)',
              'Membuka pratinjau gambar layar penuh berlatar gelap beserta keterangan (alt text); tekan Esc atau × untuk menutup',
            ],
            [
              'Newsletter Buletin di Footer',
              'Kolom "Buletin & Pembaruan" di Footer Website Publik (aktif/nonaktif via Settings)',
              'Email pelanggan otomatis tersimpan ke Form Builder ("Newsletter Subscribers") sehingga admin bisa melihat daftar subscriber dan mengekspornya ke CSV/Excel',
            ],
            [
              'Live Preview Draft (?preview=TOKEN)',
              'Admin Panel → Halaman & Page Builder → Tab "Live Preview" atau tombol "Buka Tab ↗"',
              'Menampilkan pratinjau halaman yang masih berstatus Draft dengan pita kuning "MODE PREVIEW" di bagian atas tanpa membukanya untuk pengunjung umum',
            ],
            [
              'Custom 404 Page',
              'Otomatis tampil bila pengunjung membuka alamat URL yang tidak ada',
              'Tampil rapi mengikuti tema & header/footer website lengkap dengan tombol pintas "Kembali ke Beranda", "Cari di Website", dan "Buka Peta Situs"',
            ],
            [
              'Mode Maintenance (HTTP 503)',
              'Diaktifkan di Header, Footer & Settings → "Aktifkan Mode Maintenance"',
              'Menampilkan halaman perawatan bagi pengunjung umum, sementara Admin yang sudah login tetap dapat mengakses dan memeriksa website normal',
            ],
          ],
        },
      },
      {
        id: '16-6-public-rest-api',
        title: '16.6 Referensi Public REST API (Integrasi Aplikasi Mobile / Headless)',
        paragraphs: [
          'Selain website SSR bawaan, seluruh data publik CMS juga tersedia dalam format JSON melalui Public REST API sehingga dapat dihubungkan ke aplikasi mobile kampus, kiosk informasi, atau portal eksternal lainnya:',
        ],
        table: {
          headers: ['Method & Endpoint', 'Parameter Utama', 'Fungsi / Data yang Dikembalikan'],
          rows: [
            ['GET /api/health', '-', 'Status kesehatan server & timestamp'],
            ['GET /api/v1/public/bootstrap', '?lang=id|en', 'Konfigurasi global publik: bahasa aktif, settings publik, tema aktif, dan seluruh struktur menu (header/footer/sidebar/mobile)'],
            ['GET /api/v1/public/pages', '?slug=...&lang=...&preview=...', 'Data lengkap halaman CMS beserta susunan section Page Builder'],
            ['GET /api/v1/public/content/:type', '?category=&tag=&search=&page=&limit=&lang=', 'Daftar konten berstatus Published dengan pagination dari salah satu dari 17 modul'],
            ['GET /api/v1/public/content/:type/categories', '-', 'Daftar kategori aktif pada modul konten tertentu'],
            ['GET /api/v1/public/content/:type/:slug', '?lang=...', 'Detail lengkap 1 konten beserta tag dan metadata JSON'],
            ['GET /api/v1/public/search', '?q=...&type=all|page|news|...&limit=20', 'Pencarian global lintas Halaman CMS & 17 Modul Konten'],
            ['GET /api/v1/public/forms/:slug', '-', 'Definisi formulir aktif beserta daftar field, validasi, dan conditional logic'],
            ['POST /api/v1/public/forms/:slug/submit', 'JSON / multipart/form-data', 'Mengirim isian formulir pengunjung (dilindungi rate limit & honeypot anti-spam)'],
            ['POST /api/v1/public/newsletter', '{"email":"..."}', 'Mendaftarkan email ke daftar pelanggan buletin ("Newsletter Subscribers")'],
          ],
        },
      },
    ],
  },
  {
    id: 'bab-17-quick-recipes-troubleshooting',
    number: 17,
    title: 'Skenario Cepat (Quick Recipes) & Troubleshooting',
    summary: 'Panduan ringkas tugas harian yang paling sering dikerjakan beserta solusi cepat jika menemui kendala.',
    subsections: [
      {
        id: '17-1-alur-cepat',
        title: '17.1 Resep Cepat Tugas Harian (Aksi di Admin → Hasil di Publik)',
        paragraphs: ['Gunakan tabel berikut sebagai panduan kilat untuk pekerjaan operasional sehari-hari:'],
        table: {
          headers: ['Tujuan', 'Langkah Singkat di Admin Panel', 'Di Mana Hasilnya Terlihat'],
          rows: [
            [
              'Membuat halaman baru & memasangnya di Header',
              '1. Halaman & Page Builder → + Buat Halaman → tambah section → ubah Status ke Published → Simpan.\n2. Dynamic Menu → pilih Header → + Tambah Item (Tipe: Halaman CMS) → pilih halaman.',
              'Tombol menu baru muncul di Header atas & halaman bisa dibuka di /{slug} (Gambar 27)',
            ],
            [
              'Mengganti Logo Website',
              '1. Media Library → upload logo → klik kartu file → salin URL WebP.\n2. Header, Footer & Settings → tempel di "URL Logo" → Simpan.',
              'Pojok kiri atas Header seluruh halaman website (Gambar 28)',
            ],
            [
              'Mengubah Warna Utama Website',
              'Theme & Design → ubah Primary Color & Button Style → Simpan & Terapkan Tema.',
              'Seluruh tombol, link, dan aksen warna di Website Publik + Live Preview (Gambar 28)',
            ],
            [
              'Membatalkan Kesalahan Edit Halaman',
              'Halaman & Page Builder → pilih halaman → tab Revisi → klik "Restore Versi Ini".',
              'Isi & susunan section halaman publik kembali persis seperti versi sebelumnya',
            ],
            [
              'Memasang Formulir Baru & Unduh Rekap Excel',
              '1. Form Builder → + Buat Formulir → susun field → Simpan.\n2. Page Builder → tambah komponen Contact Form → pilih slug form.\n3. Cek hasil di Form Builder → Tab Kiriman → Export Excel.',
              'Formulir tampil di halaman publik (Gambar 29) & rekap .xlsx terunduh ke komputer Admin',
            ],
            [
              'Menampilkan Halaman Perawatan (Maintenance)',
              'Header, Footer & Settings → centang "Aktifkan Mode Maintenance" → Simpan.',
              'Pengunjung umum melihat halaman Maintenance 503; Admin yang login tetap bisa meninjau situs',
            ],
          ],
        },
      },
      {
        id: '17-2-troubleshooting',
        title: '17.2 Pemecahan Masalah (Troubleshooting)',
        paragraphs: ['Jika menemukan kendala operasional, periksa tabel penanganan cepat berikut:'],
        table: {
          headers: ['Kendala', 'Kemungkinan Penyebab', 'Solusi'],
          rows: [
            ['Halaman baru tampil 404 di website publik', 'Status halaman masih Draft/Review atau jadwal publikasi di masa depan.', 'Ubah status halaman menjadi Published dan kosongkan Jadwal Publikasi jika ingin tayang segera.'],
            ['Menu baru tidak muncul di website publik', 'Item menu berstatus Nonaktif, dibatasi role tertentu, atau jadwal publikasi belum tiba.', 'Pastikan status item menu "Aktif" (hijau) dan kolom Visibilitas Role dikosongkan agar tampil untuk semua pengunjung.'],
            ['Upload file ditolak (400)', 'Format file berbahaya/tidak diizinkan atau ukuran melebihi batas (default 10 MB).', 'Gunakan format resmi (JPG, PNG, WebP, GIF, SVG, PDF, DOCX, XLSX, CSV, MP4, WebM) di bawah 10 MB.'],
            ['Kolom Custom CSS tidak muncul di Theme', 'Akun login bukan Super Administrator.', 'Custom CSS hanya tersedia untuk role super_admin demi keamanan sistem.'],
            ['Perubahan belum terlihat di browser', 'Cache browser lokal atau cache server.', 'Klik "Bersihkan Cache" di menu Settings lalu tekan Ctrl+F5 (hard refresh) di browser.'],
            ['Email notifikasi formulir tidak terkirim', 'Host/port/kredensial SMTP belum dikonfigurasi.', 'Lengkapi blok SMTP di menu Settings lalu klik tombol "Uji SMTP" untuk verifikasi koneksi.'],
          ],
        },
      },
    ],
  },
];
