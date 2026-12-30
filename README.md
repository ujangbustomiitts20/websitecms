# SitusKampus — Enterprise Database-Driven Website & CMS

Website profesional 100% dinamis berbasis arsitektur **Database-Driven Website & Content Management System (CMS)**. Seluruh halaman, menu multi-level, section page builder, konten 19 modul, header/footer, tema (CSS Variables), formulir dinamis, bahasa, SEO, dan RBAC dikelola penuh dari **Admin Panel** tanpa mengubah source code atau melakukan redeploy.

## Fitur Utama
- **Dynamic Menu Management**: Multi-level nested menu, drag & drop urutan, lokasi (`header`, `footer`, `sidebar`, `mobile`), internal/external/page/category/custom link, icon, mega menu, open in new tab, toggle aktif/nonaktif, role visibility, jadwal publikasi, dan preview.
- **Dynamic Page Management**: CRUD & duplikasi halaman, dynamic slug & custom permalink, parent-child, template halaman, rich text editor tersanitasi, workflow (`draft`, `review`, `published`, `archived`), scheduled publishing, preview token, revision history & 1-click restore, SEO metadata, set homepage.
- **Visual Page Builder (Component Registry — 27 Komponen)**: Hero Banner, Image Slider, Text Editor, Image, Video, Button, Card, Grid Layout, Two Column, Three Column, Product List, Service List, News List, Gallery, Testimonial, FAQ Accordion, Counter & Statistik, Timeline, Organization Structure, Team Member, Client & Partner Logo, Call to Action, Contact Form, Maps, Document Download, Tabs, Divider & Spacer — lengkap dengan styling, animasi, responsive visibility (desktop/tablet/mobile), dan data source statis/dinamis.
- **Dynamic Content Management (19 Modul)**: Berita, Artikel, Pengumuman, Agenda Kegiatan, Produk, Layanan, Portfolio, Galeri Foto, Galeri Video, Dokumen & Download, Karier, FAQ, Testimonial, Mitra & Pelanggan, Struktur Organisasi, Profil Manajemen, Banner & Slider, Kategori, dan Tags.
- **Dynamic Header & Footer + General Settings**: Logo, favicon, nama website, tagline, top bar, sticky header, CTA, social media, alamat/telepon/email, copyright, footer columns, newsletter, Google Maps/OSM, WhatsApp floating button, SMTP, Maintenance mode, Cookie consent, Backup DB, dan Cache clear.
- **Theme Customization**: CSS Variables design tokens, light/dark mode, live preview, sanitized custom CSS (Super Admin), reset default.
- **Dynamic Form Builder**: 10 tipe field, required, validation rules, conditional fields, anti-spam honeypot, email notification, submission manager, export CSV & Excel (`.xlsx`).
- **Media Library**: Drag & drop multi-file upload, folder management, kompresi gambar & konversi WebP otomatis (`sharp`), alt text, caption, metadata, dan usage tracking.
- **Users & Dynamic RBAC**: 6 role awal, 128 permissions (16 modul × 8 aksi), role & permission dinamis, audit trail.
- **Multilanguage**: Bahasa Indonesia & Inggris default, tambah bahasa dinamis, terjemahan menu/halaman/konten/slug, language switcher, fallback otomatis.
- **SEO, Pencarian Global & Aksesibilitas**: Tagged caching + auto-invalidation, Open Graph, Canonical URL, JSON-LD Structured Data, Pencarian Global (`/cari` & modal `Ctrl+K`), Peta Situs HTML (`/peta-situs`), Dynamic `/sitemap.xml`, `/rss.xml`, `/robots.txt`, 301/302 Redirect Manager, Breadcrumb, Estimasi Waktu Baca, Share & Print Bar, Konten Terkait, Filter Kategori & Pagination Arsip, Reading Progress Bar, Pengatur Ukuran Teks (`A-`/`A+`), Lightbox Zoom, Back-to-Top, Custom 404, dan Public REST API.

## Quick Start
```bash
npm install
npm run db:setup
npm run build
npm start
```
Lihat dokumentasi lengkap di [docs/USER-MANUAL.md](docs/USER-MANUAL.md), [docs/USER-MANUAL-SITUSKAMPUS-CMS.docx](docs/USER-MANUAL-SITUSKAMPUS-CMS.docx) (atau akses live di `/manual`), [docs/DEPLOYMENT-GUIDE.md](docs/DEPLOYMENT-GUIDE.md), [docs/M01-AUDIT-REQUIREMENTS.md](docs/M01-AUDIT-REQUIREMENTS.md), [docs/M02-ARCHITECTURE-ERD.md](docs/M02-ARCHITECTURE-ERD.md), dan [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md).
