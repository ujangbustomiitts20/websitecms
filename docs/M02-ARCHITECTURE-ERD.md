# Solution Architecture & Entity Relationship Diagram (M02)

## 1. Arsitektur Sistem (Modular Monolith + Shared Component Registry)

```mermaid
flowchart TB
    subgraph Client["Browser / Crawlers"]
        PublicVisitor["Public Website Visitor / Search Engine Bot"]
        AdminUser["CMS Administrator / Editor / Reviewer"]
    end

    subgraph Edge["Express 5 Application Server (Node.js 22 + TypeScript)"]
        SecMW["Security Middleware\n(Helmet, Rate Limit, CORS, CSRF, Session Auth, RBAC)"]
        CacheLayer["Tagged Cache Manager\n(Auto-Invalidation on Mutations)"]
        SSRRouter["Dynamic Public SSR Router\n(/* Slug, Redirects, Sitemap, Robots, 404, Preview)"]
        AdminAPI["Modular REST API (/api/v1/*)\nAuth, RBAC, Menus, Pages, Sections, Content, Media, Forms, Themes, Settings, i18n"]
        AdminSPA["Admin Panel SPA (/admin/*)\nReact 19 + Vite + Tailwind CSS"]
    end

    subgraph Shared["Shared Domain & Component Layer"]
        CompRegistry["Page Builder Component Registry\n(27 Reusable Components + Zod Config Schemas)"]
        ThemeEngine["CSS Variables & Design Token Generator"]
        I18nEngine["Multilanguage Resolver & Fallback Engine"]
    end

    subgraph Data["Persistence & Storage Layer"]
        Drizzle["Drizzle ORM + Repository/Service Layer"]
        DB[("SQLite WAL (Dev/Local)\nPostgreSQL 16 (Production Ready)")]
        Storage[("Local Media Storage + Sharp WebP Pipeline\n/storage/uploads")]
        AuditLog["Audit Trail & Structured Logger"]
    end

    PublicVisitor --> SecMW --> SSRRouter
    AdminUser --> SecMW --> AdminSPA
    AdminSPA --> AdminAPI
    SSRRouter --> CacheLayer --> Drizzle
    SSRRouter --> CompRegistry
    SSRRouter --> ThemeEngine
    SSRRouter --> I18nEngine
    AdminAPI --> Drizzle
    AdminAPI --> CacheLayer
    AdminAPI --> Storage
    AdminAPI --> AuditLog
    Drizzle --> DB
```

## 2. Struktur Direktori Project

```text
/home/llm/situskampus
├── docs/                           # Dokumentasi arsitektur, ERD, deployment, operasional
├── migrations/                     # SQL migrations terurut (0001_init.sql, ...)
├── storage/                        # Upload media, WebP derivatives, backup JSON/SQLite
├── src/
│   ├── server/                     # Backend Express + Business Logic + SSR
│   │   ├── config/                 # Env schema (Zod), DB connection, logger, cache
│   │   ├── db/                     # Drizzle schema (28 tabel), migrator, seeder
│   │   ├── middleware/             # Auth, RBAC, CSRF, rateLimit, errorHandler, audit, maintenance
│   │   ├── services/               # Business logic layer (terpisah dari HTTP controller)
│   │   ├── routes/                 # Modular API routes (/api/v1/*)
│   │   ├── ssr/                    # Public SSR renderer, meta/SEO/OG/JSON-LD, sitemap, robots, redirects
│   │   ├── utils/                  # Sanitizer, slugify, token, file-validation, csv/xlsx exporter
│   │   └── app.ts & index.ts       # Express bootstrap & graceful shutdown
│   ├── shared/                     # Kode bersama Backend SSR & Frontend Admin/Public
│   │   ├── types/                  # Domain interfaces & DTO types
│   │   ├── schemas/                # Zod schemas untuk 27 page builder components & modules
│   │   └── components/             # Component Registry (27 komponen visual + renderer)
│   ├── client/                     # React 19 Admin Panel & Public Hydration
│   │   ├── admin/                  # Admin Dashboard, Page Builder, Menu Builder, Form Builder, Media, Content, Theme, RBAC, i18n, Settings
│   │   ├── public/                 # Public interactive island / hydration & theme/lang switcher
│   │   └── styles/                 # Tailwind CSS + Design Token CSS Variables
├── tests/                          # Vitest + Supertest (unit, integration, security, E2E acceptance)
├── docker-compose.yml              # Production stack (App + PostgreSQL 16 + Nginx reverse proxy)
├── Dockerfile                      # Multi-stage production container
├── DEVELOPMENT_PROGRESS.md         # Pelacakan progres M01–M16
└── package.json
```

## 3. Entity Relationship Diagram (ERD — 28 Tabel Ternormalisasi)

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : belongs_to
    users ||--o{ sessions : owns
    users ||--o{ audit_logs : performs

    menus ||--o{ menu_items : contains
    menu_items ||--o{ menu_items : parent_of
    pages ||--o{ menu_items : linked_by
    categories ||--o{ menu_items : linked_by

    page_templates ||--o{ pages : formats
    pages ||--o{ pages : parent_of
    pages ||--o{ page_sections : composed_of
    components ||--o{ page_sections : defines_type
    pages ||--o{ page_revisions : snapshots

    categories ||--o{ categories : parent_of
    categories ||--o{ posts : classifies
    posts ||--o{ post_tags : tagged_with
    tags ||--o{ post_tags : applied_to

    media_folders ||--o{ media_folders : parent_of
    media_folders ||--o{ media : organizes
    media ||--o{ media_usages : referenced_in

    forms ||--o{ form_fields : defines
    forms ||--o{ form_submissions : receives

    languages ||--o{ translations : localizes

    users {
        text id PK
        text name
        text email UK
        text password_hash
        text status
        text avatar_url
        datetime last_login_at
        datetime deleted_at
    }
    roles {
        text id PK
        text name UK
        text slug UK
        text description
        boolean is_system
    }
    permissions {
        text id PK
        text module
        text action
        text code UK
    }
    menus {
        text id PK
        text name
        text slug UK
        text location
        boolean is_active
    }
    menu_items {
        text id PK
        text menu_id FK
        text parent_id FK
        text title
        text link_type
        text url
        text page_id FK
        text category_id FK
        text icon
        text mega_menu_json
        boolean open_in_new_tab
        integer sort_order
        boolean is_active
        text role_visibility_json
        datetime publish_at
        datetime unpublish_at
    }
    pages {
        text id PK
        text parent_id FK
        text template_id FK
        text title
        text slug UK
        text custom_permalink UK
        text content_html
        text excerpt
        text featured_image_id FK
        text status
        boolean is_homepage
        datetime published_at
        datetime scheduled_at
        text seo_json
        datetime deleted_at
    }
    page_sections {
        text id PK
        text page_id FK
        text component_type FK
        text title
        text config_json
        text style_json
        text visibility_json
        text data_source_json
        integer sort_order
        boolean is_active
    }
    page_revisions {
        text id PK
        text page_id FK
        integer version_number
        text snapshot_json
        text change_note
        text created_by FK
    }
    posts {
        text id PK
        text content_type
        text category_id FK
        text title
        text slug
        text excerpt
        text content_html
        text featured_image_id FK
        text metadata_json
        text status
        integer sort_order
        boolean is_featured
        datetime published_at
        text seo_json
        datetime deleted_at
    }
    media {
        text id PK
        text folder_id FK
        text filename
        text original_name
        text mime_type
        integer size_bytes
        integer width
        integer height
        text url
        text webp_url
        text alt_text
        text caption
        text metadata_json
        datetime deleted_at
    }
    forms {
        text id PK
        text name
        text slug UK
        text description
        text settings_json
        boolean is_active
    }
    form_fields {
        text id PK
        text form_id FK
        text name
        text label
        text field_type
        boolean is_required
        text options_json
        text validation_json
        text conditional_json
        integer sort_order
    }
    form_submissions {
        text id PK
        text form_id FK
        text data_json
        text files_json
        text status
        text ip_address
        text user_agent
    }
    settings {
        text id PK
        text group_name
        text key UK
        text value_json
        boolean is_public
    }
    themes {
        text id PK
        text name
        text slug UK
        boolean is_active
        text tokens_json
        text custom_css
    }
    languages {
        text id PK
        text code UK
        text name
        text native_name
        boolean is_default
        boolean is_active
        text direction
    }
    translations {
        text id PK
        text language_code FK
        text entity_type
        text entity_id
        text field_name
        text translated_value
    }
    redirects {
        text id PK
        text source_path UK
        text target_path
        integer status_code
        boolean is_active
        integer hit_count
    }
    page_views {
        text id PK
        text path
        text entity_type
        text entity_id
        text referrer
        text user_agent_hash
        datetime viewed_at
    }
```

## 4. Keputusan Arsitektur Kunci

1. **Zero Hardcoded Content**: Semua identitas website, menu, halaman, section, artikel, header/footer, tema, bahasa, dan formulir disimpan di database. Halaman publik pertama kali berjalan menggunakan data hasil database seeder yang 100% dapat diubah/dihapus dari Admin Panel.
2. **Unified Content Architecture (`posts` + `content_type` + `metadata_json`)**: Seluruh 19 modul konten (berita, artikel, pengumuman, agenda, produk, layanan, portfolio, galeri foto, galeri video, dokumen, karier, FAQ, testimonial, mitra, struktur organisasi, profil manajemen, banner/slider, kategori, tags) memakai arsitektur ternormalisasi `posts` + `categories` + `tags` + `post_tags` dengan schema validasi Zod khusus per `content_type`, sehingga semua modul otomatis memiliki CRUD, search, filter, pagination, sorting, status publikasi, preview, multilanguage, SEO, dan revision/audit log.
3. **Extensible Component Registry**: 27 tipe komponen Page Builder terdaftar di tabel `components` sekaligus di `src/shared/components/registry.ts`. Menambah komponen baru cukup mendaftarkan 1 definisi + React renderer + Zod schema tanpa menyentuh core Page Builder.
4. **Security by Design**: Tidak ada `eval()`, `new Function()`, atau template code execution dari CMS. HTML editor dan Custom CSS disanitasi ketat (`sanitize-html` & CSS whitelist validator). Session disimpan di DB dengan HTTP-only cookie + CSRF double-submit/header token.
5. **Caching & Auto-Invalidation**: Public SSR membaca dari tagged cache (`page:<slug>`, `menu:<location>`, `theme:active`, `settings:public`, `content:<type>`). Setiap operasi write di Admin otomatis meng-invalidate tag terkait sehingga perubahan langsung tampil di website publik tanpa restart atau redeploy.
