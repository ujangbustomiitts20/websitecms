# Panduan Deployment & Operasional — SitusKampus Database-Driven CMS (M16)

## 1. Persyaratan Sistem
- **Node.js**: v20 LTS atau v22 LTS (teruji pada `v22.22.1`)
- **RAM**: Minimal 512 MB (penggunaan normal runtime ~90–140 MB)
- **Disk**: Minimal 1 GB + ruang penyimpanan media uploads

## 2. Instalasi & Menjalankan Lokal (Development / Production)

```bash
# 1. Salin konfigurasi environment
cp .env.example .env
# Edit .env dan pastikan SESSION_SECRET & ADMIN_DEFAULT_PASSWORD diubah untuk production!

# 2. Instal dependency
npm install

# 3. Migrasi database (29 tabel) & Seeder data awal
npm run db:setup

# 4. Build Admin SPA + Backend TypeScript
npm run build

# 5. Jalankan server
npm start
# atau mode development dengan hot-reload:
npm run dev
```

- **Website Publik**: `http://localhost:3000/`
- **Admin Panel**: `http://localhost:3000/admin`
- **Health Check**: `http://localhost:3000/api/health`
- **XML Sitemap**: `http://localhost:3000/sitemap.xml`
- **Robots.txt**: `http://localhost:3000/robots.txt`

### Kredensial Default Seeder (Wajib Diubah di Production)
- **Super Administrator**: `superadmin@situskampus.ac.id` / `SuperAdmin123!`
- **Editor**: `editor@situskampus.ac.id` / `Editor123!`

## 3. Deployment Container (Docker)

```bash
docker compose up -d --build
```

## 4. Reverse Proxy Nginx (Produksi HTTPS)

```nginx
server {
    listen 443 ssl http2;
    server_name domain-anda.ac.id;

    client_max_body_size 15M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## 5. Pengujian Otomatis

```bash
npm run typecheck
npm test
```

## 6. Menambahkan Komponen Page Builder Baru (Extensibility)
1. Tambahkan definisi komponen pada `src/shared/schemas/components.ts` atau daftarkan via `POST /api/v1/pages/components`.
2. Tambahkan case rendering pada `src/server/ssr/componentRenderer.ts` (komponen yang belum memiliki case khusus otomatis dirender oleh renderer generik yang aman).
