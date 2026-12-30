# Audit & Analisis Kebutuhan — SitusKampus / Enterprise Dynamic CMS (M01)

## 1. Hasil Audit Workspace & Lingkungan

Tanggal Audit: 2026-12-29  
Direktori Workspace: `/home/llm/situskampus`

| Komponen | Hasil Audit |
|---|---|
| Status Project | **Kosong** (belum ada source code, framework, maupun database) |
| Sistem Operasi | Linux (x86_64, 4 vCPU, 85 GB disk kosong, ~1.8 GB RAM tersedia) |
| Node.js / npm | `v22.22.1` / `9.2.0` (akses npm registry aktif, latency ~340ms) |
| Python | `3.14.4` |
| PHP / Composer | Tidak terpasang |
| Database Service Lokal | Tidak ada daemon PostgreSQL/MySQL/Redis aktif |
| Docker | CLI terpasang, daemon tidak dapat diakses dari sandbox |
| Git | `2.53.0` |

## 2. Rekomendasi Stack Teknologi

Berdasarkan hasil audit lingkungan (workspace kosong, Node.js v22 LTS tersedia, tidak ada daemon DB eksternal aktif, dan batasan memori ~1.8 GB RAM tersedia) serta kebutuhan sistem (Full SSR SEO, Visual Page Builder kaya interaksi, Media optimization WebP, RBAC, Multilanguage, dan automated testing E2E):

| Layer | Teknologi Pilihan | Alasan Pemilihan |
|---|---|---|
| **Bahasa** | TypeScript 5 (Strict Mode) | Type-safety penuh dari database schema hingga UI component registry |
| **Backend & SSR Server** | Node.js 22 + Express 5 + React SSR (`react-dom/server`) | Ringan (<150MB RAM), sangat cepat, SSR asli untuk SEO optimal, modular MVC/Service-Repository |
| **Frontend Admin & Public UI** | React 19 + Vite 6 + Tailwind CSS 4 | Shared Component Registry antara Visual Page Builder (Admin) dan SSR Public Website; build <5 detik |
| **Database Engine** | SQLite (`better-sqlite3` WAL mode) untuk dev/single-node + PostgreSQL 16 siap pakai untuk production | Zero-config lokal & sangat cepat; schema relasional ternormalisasi penuh dengan migration SQL & `docker-compose.yml` untuk PostgreSQL |
| **ORM & Migration** | Drizzle ORM + SQL Migrations | Ringan, zero binary bloat, query builder aman dari SQL Injection, dukungan penuh index, FK, unique constraint |
| **Validasi** | Zod | Validasi payload API, konfigurasi Page Builder JSON, Form Builder rules, dan environment variables |
| **Keamanan** | `bcryptjs`, `helmet`, `express-rate-limit`, `sanitize-html`, HTTP-only Signed Session + CSRF Token | Memenuhi seluruh checklist keamanan tanpa mengizinkan eksekusi kode arbitrer |
| **Media Processing** | `multer` + `sharp` | Upload multi-file, validasi MIME/magic-bytes, kompresi gambar, konversi WebP otomatis, ekstraksi dimensi/metadata |
| **Export & Email** | `xlsx` (Excel/CSV) + `nodemailer` (SMTP dinamis dari DB) | Export form submissions ke Excel/CSV & notifikasi email berbasis konfigurasi admin |
| **Testing** | Vitest + Supertest | Unit test, integration test, security test, dan full E2E acceptance test terhadap server & DB aktual |

## 3. Matriks Pemetaan Kebutuhan Fungsional (16 Domain)

1. **Dynamic Menu Management (M06)**: Multi-level nested menu (`parent_id`), drag & drop urutan, lokasi (`header`, `footer`, `sidebar`, `mobile`), tipe link (`internal`, `external`, `page`, `category`, `custom`), icon, mega menu config, target `_blank`, status aktif, visibilitas berbasis role, jadwal publikasi (`publish_at`, `unpublish_at`), dan mode preview.
2. **Dynamic Page Management (M07)**: CRUD + duplikasi halaman, dynamic routing berbasis slug & custom permalink, hierarki parent-child, rich text editor, template halaman (`default`, `landing`, `full-width`, `sidebar-left`, `sidebar-right`, `blank`), featured image, workflow status (`draft`, `review`, `published`, `archived`), scheduled publishing, preview token, revision history & restore versi sebelumnya, SEO metadata lengkap, dan flag `is_homepage`.
3. **Dynamic Page Builder (M09)**: Visual drag & drop builder dengan **Component Registry** yang extensible dan **27 tipe komponen** (Hero Banner, Image Slider, Text Editor, Image, Video, Button, Card, Grid Layout, Two Column, Three Column, Product List, Service List, News List, Gallery, Testimonial, FAQ Accordion, Counter & Statistics, Timeline, Organization Structure, Team Member, Client & Partner Logo, Call to Action, Contact Form, Maps, Document Download, Tabs, Divider & Spacer), lengkap dengan konfigurasi styling, animasi, responsive visibility (desktop/tablet/mobile), status aktif, dan sumber data statis/dinamis.
4. **Dynamic Content Management (M10)**: 19 modul konten terstruktur (Berita, Artikel, Pengumuman, Agenda Kegiatan, Produk, Layanan, Portfolio, Galeri Foto, Galeri Video, Dokumen & Download, Karier & Lowongan, FAQ, Testimonial, Mitra & Pelanggan, Struktur Organisasi, Profil Manajemen, Banner & Slider, Kategori, Tags) dengan CRUD, pencarian, filter, pagination, sorting, status publikasi, dan preview.
5. **Dynamic Header & Footer (M05/M06)**: Logo, favicon, nama website, tagline, navigasi utama, top bar, sticky header, CTA button, social media, alamat, telepon, email, copyright, footer columns dinamis, quick links, newsletter, Google Maps embed, dan floating WhatsApp button — seluruhnya dari database.
6. **Theme Customization (M11)**: Design tokens berbasis CSS Variables (primary, secondary, accent, background, surface, text, font family, font size, heading style, button style, container width, border radius, header/footer layout, light/dark mode, custom CSS tersanitasi khusus Super Admin, live preview, reset default).
7. **Dynamic Form Builder (M12)**: Pembuatan form dinamis dengan 10 tipe field (text, textarea, email, number, phone, date, dropdown, radio, checkbox, file upload), required, validation rules, conditional logic, email notification, anti-spam (honeypot + rate limit + math/timestamp token), submission management, export CSV & Excel, dan integrasi langsung di Page Builder.
8. **Media Library (M08)**: Multi-file drag & drop upload, folder hierarkis, preview, kompresi otomatis & konversi WebP, alt text, caption, pencarian, metadata, pelacakan penggunaan file (`media_usages`), validasi tipe & ukuran file.
9. **User & Role Management (M04)**: RBAC dinamis dengan 6 role awal (Super Administrator, Administrator, Editor, Author, Reviewer, Viewer), 8 permission aksi per modul (`view`, `create`, `update`, `delete`, `publish`, `approve`, `export`, `restore`), dan penambahan role/permission baru dari Admin Panel.
10. **General Settings (M05)**: Identitas website, info perusahaan, bahasa, timezone, format tanggal, SMTP, social media, maintenance mode, analytics, SEO global, sitemap, robots.txt, cookie consent, backup config, dan cache management.
11. **Multilanguage (M13)**: Default Bahasa Indonesia (`id`) & Inggris (`en`), tambah bahasa dari admin, terjemahan menu, halaman, konten, slug terlokalisasi, language switcher di publik, dan fallback language otomatis.
12. **Admin Dashboard (M05)**: Statistik halaman, artikel, konten, pengguna, pengunjung/analytics, konten terbaru, antrian approval/review, pesan/submission masuk, aktivitas pengguna (audit log), penggunaan storage, quick actions, dan system health.
13. **Database Architecture (M02/M03)**: 28+ tabel ternormalisasi dengan PK, FK, index, unique constraint, soft delete, `created_by`/`updated_by`, timestamps, migration & seeder.
14. **Security (M15)**: Auth session aman, RBAC middleware, Zod server-side validation, CSRF token, XSS sanitization, parameterized queries, rate limiting, secure file upload, bcrypt password hashing, audit trail, env secrets, API access restrictions, zero arbitrary code execution.
15. **Performance & SEO (M14)**: In-memory/tagged cache + invalidation otomatis saat mutasi, lazy loading gambar, optimasi WebP, DB indexing, pagination, SEO-friendly URL, meta title/desc, Open Graph, Canonical, JSON-LD, XML Sitemap dinamis, Robots.txt dinamis, Custom 404, 301/302 Redirect Manager, responsive & accessible UI.
16. **Automated Testing & Acceptance (M15/M16)**: Verifikasi otomatis terhadap semua 14 skenario acceptance test tanpa dummy API dan tanpa hardcode konten.
