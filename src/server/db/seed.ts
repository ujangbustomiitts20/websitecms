import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { getDb } from './index.js';
import { runMigrations } from './migrate.js';
import { getEnv } from '../config/env.js';
import { newId, nowIso } from '../utils/crypto.js';
import { BUILTIN_COMPONENTS } from '../../shared/schemas/components.js';
import { RBAC_ACTIONS, RBAC_MODULES, type ThemeTokens } from '../../shared/types/cms.js';

export const DEFAULT_THEME_TOKENS: ThemeTokens = {
  primaryColor: '#1d4ed8',
  secondaryColor: '#0f172a',
  accentColor: '#f59e0b',
  backgroundColor: '#ffffff',
  surfaceColor: '#f8fafc',
  textColor: '#0f172a',
  mutedTextColor: '#475569',
  darkBackgroundColor: '#0b1120',
  darkSurfaceColor: '#1e293b',
  darkTextColor: '#f8fafc',
  fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  headingFontFamily: 'Plus Jakarta Sans, Inter, system-ui, sans-serif',
  baseFontSize: '16px',
  headingStyle: 'bold',
  buttonStyle: 'solid',
  containerWidth: '1240px',
  borderRadius: '10px',
  headerLayout: 'classic',
  footerLayout: 'columns',
  defaultMode: 'light',
  enableDarkModeToggle: true,
};

export function seedDatabase(dbPath?: string): { seeded: boolean; adminEmail: string } {
  runMigrations(dbPath);
  const db = getDb(dbPath);
  const env = getEnv();
  const now = nowIso();

  // 1. Roles
  const roleDefs = [
    { slug: 'super_admin', name: 'Super Administrator', description: 'Akses penuh ke seluruh sistem, keamanan, custom CSS, dan konfigurasi.', is_system: 1 },
    { slug: 'admin', name: 'Administrator', description: 'Mengelola seluruh konten, halaman, menu, tema, formulir, dan pengguna.', is_system: 1 },
    { slug: 'editor', name: 'Editor', description: 'Membuat, menyunting, mempublikasikan, dan menyetujui halaman serta konten.', is_system: 1 },
    { slug: 'author', name: 'Author', description: 'Membuat dan menyunting draf konten serta halaman sendiri.', is_system: 1 },
    { slug: 'reviewer', name: 'Reviewer', description: 'Meninjau dan menyetujui konten yang menunggu persetujuan.', is_system: 1 },
    { slug: 'viewer', name: 'Viewer', description: 'Hanya melihat dashboard dan konten internal tanpa hak ubah.', is_system: 1 },
  ];

  const roleIds = new Map<string, string>();
  for (const r of roleDefs) {
    const existing = db.prepare('SELECT id FROM roles WHERE slug = ?').get(r.slug) as { id: string } | undefined;
    if (existing) {
      roleIds.set(r.slug, existing.id);
    } else {
      const id = newId();
      db.prepare(
        'INSERT INTO roles (id, name, slug, description, is_system, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(id, r.name, r.slug, r.description, r.is_system, now, now);
      roleIds.set(r.slug, id);
    }
  }

  // 2. Permissions (16 modules x 8 actions)
  const permIds = new Map<string, string>();
  const insertPerm = db.prepare(
    'INSERT OR IGNORE INTO permissions (id, module, action, code, description, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const mod of RBAC_MODULES) {
    for (const act of RBAC_ACTIONS) {
      const code = `${mod}.${act}`;
      const existing = db.prepare('SELECT id FROM permissions WHERE code = ?').get(code) as { id: string } | undefined;
      if (existing) {
        permIds.set(code, existing.id);
      } else {
        const id = newId();
        insertPerm.run(id, mod, act, code, `${act} on ${mod}`, now);
        permIds.set(code, id);
      }
    }
  }

  const grant = db.prepare(
    'INSERT OR IGNORE INTO role_permissions (role_id, permission_id, created_at) VALUES (?, ?, ?)'
  );

  // Super Admin -> all permissions
  const superAdminRoleId = roleIds.get('super_admin')!;
  for (const pid of permIds.values()) {
    grant.run(superAdminRoleId, pid, now);
  }

  // Admin -> all except roles.delete
  const adminRoleId = roleIds.get('admin')!;
  for (const [code, pid] of permIds.entries()) {
    if (code !== 'roles.delete') grant.run(adminRoleId, pid, now);
  }

  // Editor -> content, pages, sections, menus, media, categories, tags, forms, dashboard, languages
  const editorRoleId = roleIds.get('editor')!;
  const editorMods = new Set(['dashboard', 'menus', 'pages', 'sections', 'content', 'categories', 'tags', 'media', 'forms', 'languages']);
  for (const [code, pid] of permIds.entries()) {
    const [mod, act] = code.split('.');
    if (editorMods.has(mod) && act !== 'delete') grant.run(editorRoleId, pid, now);
  }

  // Author -> view, create, update on pages/sections/content/media/categories/tags + dashboard.view
  const authorRoleId = roleIds.get('author')!;
  for (const [code, pid] of permIds.entries()) {
    const [mod, act] = code.split('.');
    if (code === 'dashboard.view' || (['pages', 'sections', 'content', 'media', 'categories', 'tags'].includes(mod) && ['view', 'create', 'update'].includes(act))) {
      grant.run(authorRoleId, pid, now);
    }
  }

  // Reviewer -> view & approve/publish on pages/content + dashboard.view
  const reviewerRoleId = roleIds.get('reviewer')!;
  for (const [code, pid] of permIds.entries()) {
    const [mod, act] = code.split('.');
    if (code === 'dashboard.view' || (['pages', 'content', 'menus'].includes(mod) && ['view', 'approve', 'publish'].includes(act))) {
      grant.run(reviewerRoleId, pid, now);
    }
  }

  // Viewer -> view on dashboard, pages, content, menus, media
  const viewerRoleId = roleIds.get('viewer')!;
  for (const [code, pid] of permIds.entries()) {
    const [mod, act] = code.split('.');
    if (act === 'view' && ['dashboard', 'pages', 'content', 'menus', 'media'].includes(mod)) {
      grant.run(viewerRoleId, pid, now);
    }
  }

  // 3. Default Users
  let adminUser = db.prepare('SELECT id FROM users WHERE email = ?').get(env.ADMIN_DEFAULT_EMAIL) as { id: string } | undefined;
  if (!adminUser) {
    const id = newId();
    const hash = bcrypt.hashSync(env.ADMIN_DEFAULT_PASSWORD, 10);
    db.prepare(
      'INSERT INTO users (id, name, email, password_hash, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, 'Super Administrator', env.ADMIN_DEFAULT_EMAIL, hash, 'active', now, now);
    db.prepare('INSERT OR IGNORE INTO user_roles (user_id, role_id, created_at) VALUES (?, ?, ?)').run(id, superAdminRoleId, now);
    adminUser = { id };
  }

  const editorEmail = 'editor@situskampus.ac.id';
  const existingEditor = db.prepare('SELECT id FROM users WHERE email = ?').get(editorEmail) as { id: string } | undefined;
  if (!existingEditor) {
    const id = newId();
    const hash = bcrypt.hashSync('Editor123!', 10);
    db.prepare(
      'INSERT INTO users (id, name, email, password_hash, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, 'Tim Editor Konten', editorEmail, hash, 'active', adminUser.id, now, now);
    db.prepare('INSERT OR IGNORE INTO user_roles (user_id, role_id, created_at) VALUES (?, ?, ?)').run(id, editorRoleId, now);
  }

  // 4. Languages (ID default, EN active)
  const langDefs = [
    { code: 'id', name: 'Indonesian', native_name: 'Bahasa Indonesia', direction: 'ltr', is_default: 1, is_active: 1, sort_order: 1 },
    { code: 'en', name: 'English', native_name: 'English', direction: 'ltr', is_default: 0, is_active: 1, sort_order: 2 },
  ];
  for (const l of langDefs) {
    db.prepare(
      'INSERT OR IGNORE INTO languages (id, code, name, native_name, direction, is_default, is_active, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(newId(), l.code, l.name, l.native_name, l.direction, l.is_default, l.is_active, l.sort_order, now, now);
  }

  // 5. Components Registry (27 built-in components)
  BUILTIN_COMPONENTS.forEach((comp, idx) => {
    const existing = db.prepare('SELECT id FROM components WHERE type = ?').get(comp.type);
    if (!existing) {
      db.prepare(
        'INSERT INTO components (id, type, name, category, description, icon, schema_json, default_config_json, is_active, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)'
      ).run(
        newId(),
        comp.type,
        comp.name,
        comp.category,
        comp.description,
        comp.icon,
        JSON.stringify({ fields: comp.fields, supportsDynamicData: comp.supportsDynamicData, defaultContentType: comp.defaultContentType }),
        JSON.stringify(comp.defaultConfig),
        idx + 1,
        now,
        now
      );
    }
  });

  // 6. Page Templates
  const templates = [
    { slug: 'default', name: 'Default Page', description: 'Header, container standar, dan footer.', layout: { container: 'default', showHeader: true, showFooter: true, showSidebar: false } },
    { slug: 'landing', name: 'Landing Page', description: 'Full-bleed sections cocok untuk beranda dan kampanye.', layout: { container: 'full', showHeader: true, showFooter: true, showSidebar: false } },
    { slug: 'full-width', name: 'Full Width', description: 'Konten melebar penuh tanpa sidebar.', layout: { container: 'wide', showHeader: true, showFooter: true, showSidebar: false } },
    { slug: 'sidebar-left', name: 'Sidebar Kiri', description: 'Menu sidebar di kiri dengan konten utama di kanan.', layout: { container: 'default', showHeader: true, showFooter: true, showSidebar: 'left' } },
    { slug: 'sidebar-right', name: 'Sidebar Kanan', description: 'Konten utama di kiri dengan menu sidebar di kanan.', layout: { container: 'default', showHeader: true, showFooter: true, showSidebar: 'right' } },
    { slug: 'blank', name: 'Blank Canvas', description: 'Tanpa header dan footer, cocok untuk microsite/popup.', layout: { container: 'full', showHeader: false, showFooter: false, showSidebar: false } },
  ];
  const templateIds = new Map<string, string>();
  for (const t of templates) {
    const existing = db.prepare('SELECT id FROM page_templates WHERE slug = ?').get(t.slug) as { id: string } | undefined;
    if (existing) {
      templateIds.set(t.slug, existing.id);
    } else {
      const id = newId();
      db.prepare(
        'INSERT INTO page_templates (id, name, slug, description, layout_config_json, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)'
      ).run(id, t.name, t.slug, t.description, JSON.stringify(t.layout), now, now);
      templateIds.set(t.slug, id);
    }
  }

  // 7. Default Theme
  const existingTheme = db.prepare('SELECT id FROM themes WHERE slug = ?').get('default-corporate');
  if (!existingTheme) {
    db.prepare(
      'INSERT INTO themes (id, name, slug, is_active, is_default, tokens_json, custom_css, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, 1, 1, ?, ?, ?, ?, ?, ?)'
    ).run(newId(), 'Default Modern Corporate', 'default-corporate', JSON.stringify(DEFAULT_THEME_TOKENS), '', adminUser.id, adminUser.id, now, now);
  }

  // 8. Settings (General, Header, Footer, SEO, SMTP, Maintenance, Analytics, Cookie, Backup)
  const defaultSettings: { group: string; key: string; value: unknown; isPublic: number }[] = [
    { group: 'general', key: 'site.name', value: 'SitusKampus Digital Portal', isPublic: 1 },
    { group: 'general', key: 'site.tagline', value: 'Portal Resmi Informasi, Layanan & Inovasi Terpadu', isPublic: 1 },
    { group: 'general', key: 'site.logo_url', value: '', isPublic: 1 },
    { group: 'general', key: 'site.favicon_url', value: '', isPublic: 1 },
    { group: 'general', key: 'site.default_language', value: 'id', isPublic: 1 },
    { group: 'general', key: 'site.timezone', value: 'Asia/Jakarta', isPublic: 1 },
    { group: 'general', key: 'site.date_format', value: 'DD MMMM YYYY', isPublic: 1 },
    { group: 'company', key: 'company.name', value: 'Institut Teknologi & Sains Nusantara', isPublic: 1 },
    { group: 'company', key: 'company.address', value: 'Jl. Pendidikan Raya No. 88, Jakarta Selatan 12950', isPublic: 1 },
    { group: 'company', key: 'company.phone', value: '+62 21 5550 8899', isPublic: 1 },
    { group: 'company', key: 'company.email', value: 'halo@situskampus.ac.id', isPublic: 1 },
    { group: 'company', key: 'company.whatsapp', value: '6281234567890', isPublic: 1 },
    { group: 'company', key: 'company.maps_embed_url', value: 'https://www.openstreetmap.org/export/embed.html?bbox=106.81%2C-6.22%2C106.84%2C-6.19&layer=mapnik', isPublic: 1 },
    { group: 'header', key: 'header.topbar_enabled', value: true, isPublic: 1 },
    { group: 'header', key: 'header.topbar_text', value: 'Pendaftaran Semester Baru & Layanan Publik Terbuka Secara Daring', isPublic: 1 },
    { group: 'header', key: 'header.sticky', value: true, isPublic: 1 },
    { group: 'header', key: 'header.cta_enabled', value: true, isPublic: 1 },
    { group: 'header', key: 'header.cta_label', value: 'Hubungi Kami', isPublic: 1 },
    { group: 'header', key: 'header.cta_url', value: '/kontak', isPublic: 1 },
    { group: 'footer', key: 'footer.copyright', value: '© 2026 SitusKampus Digital Portal. Seluruh hak cipta dilindungi.', isPublic: 1 },
    { group: 'footer', key: 'footer.about_text', value: 'Platform informasi, publikasi akademik, dan layanan digital terpadu yang sepenuhnya dikelola melalui CMS modern.', isPublic: 1 },
    { group: 'footer', key: 'footer.columns', value: [
      { title: 'Tautan Cepat', links: [{ label: 'Beranda', url: '/' }, { label: 'Tentang Kami', url: '/tentang-kami' }, { label: 'Layanan', url: '/layanan' }, { label: 'Kontak', url: '/kontak' }] },
      { title: 'Publikasi', links: [{ label: 'Berita', url: '/berita' }, { label: 'Artikel', url: '/artikel' }, { label: 'Pengumuman', url: '/pengumuman' }, { label: 'Dokumen', url: '/dokumen' }] },
    ], isPublic: 1 },
    { group: 'footer', key: 'footer.newsletter_enabled', value: true, isPublic: 1 },
    { group: 'footer', key: 'footer.maps_enabled', value: false, isPublic: 1 },
    { group: 'footer', key: 'footer.whatsapp_enabled', value: true, isPublic: 1 },
    { group: 'footer', key: 'footer.whatsapp_message', value: 'Halo, saya ingin bertanya mengenai informasi pada website.', isPublic: 1 },
    { group: 'social', key: 'social.links', value: { facebook: 'https://facebook.com', instagram: 'https://instagram.com', linkedin: 'https://linkedin.com', youtube: 'https://youtube.com', x: '' }, isPublic: 1 },
    { group: 'seo', key: 'seo.default_title_suffix', value: ' | SitusKampus Digital Portal', isPublic: 1 },
    { group: 'seo', key: 'seo.default_description', value: 'Portal resmi informasi, berita, layanan, dan publikasi institusi.', isPublic: 1 },
    { group: 'seo', key: 'seo.robots_txt', value: 'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nSitemap: /sitemap.xml', isPublic: 1 },
    { group: 'seo', key: 'seo.og_default_image', value: '', isPublic: 1 },
    { group: 'analytics', key: 'analytics.ga_measurement_id', value: '', isPublic: 1 },
    { group: 'analytics', key: 'analytics.custom_head_meta', value: '', isPublic: 0 },
    { group: 'system', key: 'system.maintenance_mode', value: false, isPublic: 1 },
    { group: 'system', key: 'system.maintenance_message', value: 'Website sedang dalam pemeliharaan terjadwal. Kami akan segera kembali.', isPublic: 1 },
    { group: 'cookie', key: 'cookie.consent_enabled', value: true, isPublic: 1 },
    { group: 'cookie', key: 'cookie.consent_message', value: 'Website ini menggunakan cookie esensial untuk pengalaman terbaik dan keamanan sesi Anda.', isPublic: 1 },
    { group: 'smtp', key: 'smtp.host', value: '', isPublic: 0 },
    { group: 'smtp', key: 'smtp.port', value: 587, isPublic: 0 },
    { group: 'smtp', key: 'smtp.secure', value: false, isPublic: 0 },
    { group: 'smtp', key: 'smtp.user', value: '', isPublic: 0 },
    { group: 'smtp', key: 'smtp.pass', value: '', isPublic: 0 },
    { group: 'smtp', key: 'smtp.from_email', value: 'noreply@situskampus.ac.id', isPublic: 0 },
    { group: 'smtp', key: 'smtp.from_name', value: 'SitusKampus CMS', isPublic: 0 },
    { group: 'backup', key: 'backup.auto_enabled', value: false, isPublic: 0 },
    { group: 'backup', key: 'backup.retention_days', value: 14, isPublic: 0 },
  ];

  for (const s of defaultSettings) {
    db.prepare(
      'INSERT OR IGNORE INTO settings (id, group_name, key, value_json, is_public, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(newId(), s.group, s.key, JSON.stringify(s.value), s.isPublic, adminUser.id, now, now);
  }

  // 9. Categories & Tags
  const catIds = new Map<string, string>();
  const seedCats = [
    { content_type: 'news', name: 'Kampus & Akademik', slug: 'kampus-akademik' },
    { content_type: 'news', name: 'Prestasi & Riset', slug: 'prestasi-riset' },
    { content_type: 'article', name: 'Teknologi & Inovasi', slug: 'teknologi-inovasi' },
    { content_type: 'service', name: 'Layanan Publik', slug: 'layanan-publik' },
    { content_type: 'product', name: 'Produk Digital', slug: 'produk-digital' },
    { content_type: 'document', name: 'Pedoman & Peraturan', slug: 'pedoman-peraturan' },
  ];
  for (let i = 0; i < seedCats.length; i++) {
    const c = seedCats[i];
    const ex = db.prepare('SELECT id FROM categories WHERE content_type = ? AND slug = ?').get(c.content_type, c.slug) as { id: string } | undefined;
    if (ex) {
      catIds.set(`${c.content_type}:${c.slug}`, ex.id);
    } else {
      const id = newId();
      db.prepare(
        'INSERT INTO categories (id, content_type, name, slug, description, sort_order, is_active, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)'
      ).run(id, c.content_type, c.name, c.slug, `Kategori ${c.name}`, i + 1, adminUser.id, adminUser.id, now, now);
      catIds.set(`${c.content_type}:${c.slug}`, id);
    }
  }

  const seedTags = ['Transformasi Digital', 'Inovasi', 'Akademik', 'Publikasi', 'Layanan'];
  const tagIds: string[] = [];
  for (const tName of seedTags) {
    const slug = tName.toLowerCase().replace(/\s+/g, '-');
    const ex = db.prepare('SELECT id FROM tags WHERE slug = ?').get(slug) as { id: string } | undefined;
    if (ex) {
      tagIds.push(ex.id);
    } else {
      const id = newId();
      db.prepare('INSERT INTO tags (id, name, slug, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').run(
        id, tName, slug, adminUser.id, now, now
      );
      tagIds.push(id);
    }
  }

  // 10. Default Dynamic Form (kontak-kami)
  let contactFormId: string;
  const existingForm = db.prepare('SELECT id FROM forms WHERE slug = ?').get('kontak-kami') as { id: string } | undefined;
  if (existingForm) {
    contactFormId = existingForm.id;
  } else {
    contactFormId = newId();
    db.prepare(
      'INSERT INTO forms (id, name, slug, description, settings_json, is_active, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)'
    ).run(
      contactFormId,
      'Formulir Kontak Resmi',
      'kontak-kami',
      'Formulir pesan dan pertanyaan untuk pengunjung website.',
      JSON.stringify({
        submitLabel: 'Kirim Pesan',
        successMessage: 'Terima kasih! Pesan Anda telah kami terima dan akan segera ditindaklanjuti.',
        notifyEmail: 'halo@situskampus.ac.id',
        enableAntiSpam: true,
      }),
      adminUser.id,
      adminUser.id,
      now,
      now
    );

    const formFields = [
      { name: 'nama_lengkap', label: 'Nama Lengkap', field_type: 'text', placeholder: 'Masukkan nama lengkap Anda', is_required: 1, options: [], validation: { minLength: 2, maxLength: 120 }, conditional: {} },
      { name: 'email', label: 'Alamat Email', field_type: 'email', placeholder: 'nama@email.com', is_required: 1, options: [], validation: {}, conditional: {} },
      { name: 'telepon', label: 'Nomor Telepon / WhatsApp', field_type: 'phone', placeholder: '+62 812...', is_required: 0, options: [], validation: {}, conditional: {} },
      { name: 'topik', label: 'Topik Pertanyaan', field_type: 'dropdown', placeholder: 'Pilih topik', is_required: 1, options: ['Informasi Umum', 'Layanan Akademik', 'Kemitraan & Kolaborasi', 'Lainnya'], validation: {}, conditional: {} },
      { name: 'nama_instansi', label: 'Nama Instansi / Perusahaan', field_type: 'text', placeholder: 'Nama instansi Anda', is_required: 0, options: [], validation: {}, conditional: { field: 'topik', operator: 'equals', value: 'Kemitraan & Kolaborasi' } },
      { name: 'pesan', label: 'Pesan', field_type: 'textarea', placeholder: 'Tuliskan pesan Anda di sini...', is_required: 1, options: [], validation: { minLength: 10, maxLength: 2000 }, conditional: {} },
    ];

    formFields.forEach((f, idx) => {
      db.prepare(
        'INSERT INTO form_fields (id, form_id, name, label, field_type, placeholder, is_required, options_json, validation_json, conditional_json, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(newId(), contactFormId, f.name, f.label, f.field_type, f.placeholder, f.is_required, JSON.stringify(f.options), JSON.stringify(f.validation), JSON.stringify(f.conditional), idx + 1, now, now);
    });
  }

  // 11. Default Pages + Page Builder Sections + Initial Revisions
  const pageCount = (db.prepare('SELECT COUNT(*) as c FROM pages').get() as { c: number }).c;
  const pageIds = new Map<string, string>();
  if (pageCount === 0) {
    const homeId = newId();
    const aboutId = newId();
    const servicesId = newId();
    const contactId = newId();
    pageIds.set('beranda', homeId);
    pageIds.set('tentang-kami', aboutId);
    pageIds.set('layanan', servicesId);
    pageIds.set('kontak', contactId);

    const insertPage = db.prepare(
      `INSERT INTO pages (id, parent_id, template_id, title, slug, custom_permalink, excerpt, content_html, status, is_homepage, published_at, seo_json, preview_token, created_by, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    insertPage.run(
      homeId, null, templateIds.get('landing')!, 'Beranda', 'beranda', null,
      'Portal resmi informasi, layanan digital, berita, dan kolaborasi institusi.',
      '', 1, now,
      JSON.stringify({ metaTitle: 'Beranda', metaDescription: 'Portal resmi database-driven CMS dengan manajemen konten dan page builder dinamis.', structuredDataType: 'Organization' }),
      newId(), adminUser.id, adminUser.id, now, now
    );

    insertPage.run(
      aboutId, null, templateIds.get('default')!, 'Tentang Kami', 'tentang-kami', null,
      'Profil, visi misi, sejarah, dan pimpinan institusi.',
      '<p>Kami berkomitmen menghadirkan tata kelola informasi dan layanan digital yang modern, transparan, serta adaptif terhadap kebutuhan zaman.</p>',
      0, now,
      JSON.stringify({ metaTitle: 'Tentang Kami', metaDescription: 'Profil lengkap, visi misi, struktur organisasi, dan tim manajemen kami.', structuredDataType: 'WebPage' }),
      newId(), adminUser.id, adminUser.id, now, now
    );

    insertPage.run(
      servicesId, null, templateIds.get('default')!, 'Layanan', 'layanan', null,
      'Daftar layanan unggulan, produk digital, dan dokumen publik resmi.',
      '', 0, now,
      JSON.stringify({ metaTitle: 'Layanan & Solusi', metaDescription: 'Jelajahi berbagai layanan digital dan publik yang tersedia.', structuredDataType: 'WebPage' }),
      newId(), adminUser.id, adminUser.id, now, now
    );

    insertPage.run(
      contactId, null, templateIds.get('default')!, 'Kontak', 'kontak', null,
      'Hubungi kami melalui formulir resmi, peta lokasi, atau kanal komunikasi.',
      '', 0, now,
      JSON.stringify({ metaTitle: 'Hubungi Kami', metaDescription: 'Informasi alamat, kontak, peta lokasi, dan formulir pesan resmi.', structuredDataType: 'WebPage' }),
      newId(), adminUser.id, adminUser.id, now, now
    );

    const insertSec = db.prepare(
      `INSERT INTO page_sections (id, page_id, component_type, title, config_json, style_json, visibility_json, data_source_json, sort_order, is_active, created_by, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`
    );

    const homeSections = [
      {
        type: 'hero_banner',
        title: 'Hero Utama',
        config: {
          badge: 'Database-Driven Portal',
          heading: 'Membangun Ekosistem Digital yang Modern, Terbuka, dan Inovatif',
          description: 'Seluruh halaman, navigasi, tema, formulir, dan publikasi pada website ini dikelola secara dinamis melalui Admin Panel tanpa menyentuh source code.',
          primaryButtonLabel: 'Jelajahi Layanan',
          primaryButtonUrl: '/layanan',
          secondaryButtonLabel: 'Hubungi Kami',
          secondaryButtonUrl: '/kontak',
          imageUrl: '',
          overlayOpacity: 0.2,
        },
        style: { paddingTop: '5rem', paddingBottom: '5rem', alignment: 'center', animation: 'fade-in' },
        ds: { mode: 'static' },
      },
      {
        type: 'counter_stats',
        title: 'Statistik Utama',
        config: {
          heading: 'Dampak & Capaian Kami',
          description: 'Pertumbuhan berkelanjutan bersama civitas dan mitra strategis.',
          stats: [
            { value: '12500', suffix: '+', label: 'Pengguna & Civitas Aktif' },
            { value: '450', suffix: '+', label: 'Publikasi & Riset' },
            { value: '120', suffix: '+', label: 'Mitra Strategis' },
            { value: '99', suffix: '%', label: 'Ketersediaan Layanan' },
          ],
        },
        style: { paddingTop: '3.5rem', paddingBottom: '3.5rem', alignment: 'center' },
        ds: { mode: 'static' },
      },
      {
        type: 'service_list',
        title: 'Layanan Unggulan',
        config: { heading: 'Layanan Utama', description: 'Akses berbagai layanan terpadu secara cepat dan transparan.', columns: 3, items: [] },
        style: { paddingTop: '4rem', paddingBottom: '4rem' },
        ds: { mode: 'dynamic', contentType: 'service', limit: 3, sortBy: 'sort_order' },
      },
      {
        type: 'news_list',
        title: 'Berita Terbaru',
        config: { heading: 'Berita & Publikasi Terbaru', description: 'Ikuti perkembangan kegiatan, inovasi, dan pengumuman resmi terkini.', columns: 3, viewAllUrl: '/berita', items: [] },
        style: { paddingTop: '4rem', paddingBottom: '4rem' },
        ds: { mode: 'dynamic', contentType: 'news', limit: 3, sortBy: 'published_at' },
      },
      {
        type: 'testimonial',
        title: 'Testimoni Mitra',
        config: { heading: 'Testimoni & Kepercayaan', description: 'Suara dari mitra, alumni, dan pengguna layanan.', items: [] },
        style: { paddingTop: '4rem', paddingBottom: '4rem' },
        ds: { mode: 'dynamic', contentType: 'testimonial', limit: 3, sortBy: 'sort_order' },
      },
      {
        type: 'client_partner_logo',
        title: 'Mitra Strategis',
        config: { heading: 'Mitra & Kolaborator', description: 'Bekerja sama dengan institusi dan pemimpin industri.', logos: [] },
        style: { paddingTop: '3rem', paddingBottom: '3rem', alignment: 'center' },
        ds: { mode: 'dynamic', contentType: 'partner', limit: 8, sortBy: 'sort_order' },
      },
      {
        type: 'faq_accordion',
        title: 'FAQ Singkat',
        config: { heading: 'Pertanyaan Umum', description: 'Informasi cepat mengenai layanan dan akses publik.', items: [] },
        style: { paddingTop: '4rem', paddingBottom: '4rem' },
        ds: { mode: 'dynamic', contentType: 'faq', limit: 5, sortBy: 'sort_order' },
      },
      {
        type: 'call_to_action',
        title: 'Ajakan Kolaborasi',
        config: { heading: 'Ada Pertanyaan atau Ingin Bermitra?', description: 'Tim kami siap membantu Anda menemukan solusi dan informasi terbaik.', buttonLabel: 'Hubungi Tim Kami', buttonUrl: '/kontak' },
        style: { paddingTop: '4rem', paddingBottom: '4rem', alignment: 'center' },
        ds: { mode: 'static' },
      },
    ];

    homeSections.forEach((s, idx) => {
      insertSec.run(newId(), homeId, s.type, s.title, JSON.stringify(s.config), JSON.stringify(s.style), JSON.stringify({ desktop: true, tablet: true, mobile: true }), JSON.stringify(s.ds), idx + 1, adminUser.id, adminUser.id, now, now);
    });

    // About page sections
    insertSec.run(
      newId(), aboutId, 'two_column_layout', 'Visi & Misi',
      JSON.stringify({
        heading: 'Visi, Misi & Tata Kelola',
        description: 'Mendorong keunggulan berkelanjutan berbasis kolaborasi dan teknologi.',
        leftTitle: 'Visi Kami',
        leftHtml: '<p>Menjadi pusat unggulan pendidikan, riset terapan, dan pelayanan publik berbasis digital yang berdampak global.</p>',
        rightTitle: 'Misi Kami',
        rightHtml: '<ul><li>Menyelenggarakan layanan informasi yang transparan dan akuntabel.</li><li>Mengembangkan inovasi riset yang relevan dengan kebutuhan industri.</li><li>Membangun jejaring kemitraan nasional dan internasional.</li></ul>',
      }),
      JSON.stringify({ paddingTop: '3rem', paddingBottom: '3rem' }),
      JSON.stringify({ desktop: true, tablet: true, mobile: true }),
      JSON.stringify({ mode: 'static' }),
      1, adminUser.id, adminUser.id, now, now
    );
    insertSec.run(
      newId(), aboutId, 'timeline', 'Sejarah',
      JSON.stringify({
        heading: 'Tonggak Sejarah',
        description: 'Perjalanan inovasi dari masa ke masa.',
        items: [
          { year: '2016', title: 'Fondasi Kelembagaan', description: 'Pembentukan tata kelola akademik dan layanan terpadu.' },
          { year: '2021', title: 'Digitalisasi Layanan', description: 'Peluncuran portal layanan terintegrasi dan repositori terbuka.' },
          { year: '2026', title: 'Platform CMS Generasi Baru', description: 'Implementasi penuh website database-driven dengan page builder modular.' },
        ],
      }),
      JSON.stringify({ paddingTop: '3rem', paddingBottom: '3rem' }),
      JSON.stringify({ desktop: true, tablet: true, mobile: true }),
      JSON.stringify({ mode: 'static' }),
      2, adminUser.id, adminUser.id, now, now
    );
    insertSec.run(
      newId(), aboutId, 'team_member', 'Tim Manajemen',
      JSON.stringify({ heading: 'Profil Pimpinan & Manajemen', description: 'Dipimpin oleh praktisi dan akademisi berpengalaman.', members: [] }),
      JSON.stringify({ paddingTop: '3rem', paddingBottom: '3rem' }),
      JSON.stringify({ desktop: true, tablet: true, mobile: true }),
      JSON.stringify({ mode: 'dynamic', contentType: 'management_profile', limit: 6, sortBy: 'sort_order' }),
      3, adminUser.id, adminUser.id, now, now
    );
    insertSec.run(
      newId(), aboutId, 'organization_structure', 'Struktur Organisasi',
      JSON.stringify({ heading: 'Struktur Organisasi', description: 'Susunan unit dan kepemimpinan organisasi.', nodes: [] }),
      JSON.stringify({ paddingTop: '3rem', paddingBottom: '3rem' }),
      JSON.stringify({ desktop: true, tablet: true, mobile: true }),
      JSON.stringify({ mode: 'dynamic', contentType: 'org_structure', limit: 20, sortBy: 'sort_order' }),
      4, adminUser.id, adminUser.id, now, now
    );

    // Services page sections
    insertSec.run(
      newId(), servicesId, 'service_list', 'Daftar Layanan',
      JSON.stringify({ heading: 'Layanan Resmi', description: 'Seluruh layanan operasional dan akademik yang dapat diakses secara daring.', columns: 3, items: [] }),
      JSON.stringify({ paddingTop: '3rem', paddingBottom: '3rem' }),
      JSON.stringify({ desktop: true, tablet: true, mobile: true }),
      JSON.stringify({ mode: 'dynamic', contentType: 'service', limit: 12, sortBy: 'sort_order' }),
      1, adminUser.id, adminUser.id, now, now
    );
    insertSec.run(
      newId(), servicesId, 'document_download', 'Dokumen Layanan',
      JSON.stringify({ heading: 'Dokumen & Panduan', description: 'Unduh berkas panduan resmi.', documents: [] }),
      JSON.stringify({ paddingTop: '3rem', paddingBottom: '3rem' }),
      JSON.stringify({ desktop: true, tablet: true, mobile: true }),
      JSON.stringify({ mode: 'dynamic', contentType: 'document', limit: 6, sortBy: 'published_at' }),
      2, adminUser.id, adminUser.id, now, now
    );

    // Contact page sections
    insertSec.run(
      newId(), contactId, 'contact_form', 'Formulir Kontak',
      JSON.stringify({ heading: 'Hubungi Kami', description: 'Kirimkan pertanyaan, masukan, atau permintaan kemitraan Anda.', formSlug: 'kontak-kami' }),
      JSON.stringify({ paddingTop: '3rem', paddingBottom: '2rem' }),
      JSON.stringify({ desktop: true, tablet: true, mobile: true }),
      JSON.stringify({ mode: 'static' }),
      1, adminUser.id, adminUser.id, now, now
    );
    insertSec.run(
      newId(), contactId, 'maps', 'Peta Lokasi',
      JSON.stringify({ heading: 'Peta Lokasi', description: 'Jl. Pendidikan Raya No. 88, Jakarta Selatan', embedUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=106.81%2C-6.22%2C106.84%2C-6.19&layer=mapnik', height: 360 }),
      JSON.stringify({ paddingTop: '1rem', paddingBottom: '4rem' }),
      JSON.stringify({ desktop: true, tablet: true, mobile: true }),
      JSON.stringify({ mode: 'static' }),
      2, adminUser.id, adminUser.id, now, now
    );

    // Initial Revision Snapshot for seeded pages
    for (const [slug, pid] of pageIds.entries()) {
      const pRow = db.prepare('SELECT * FROM pages WHERE id = ?').get(pid);
      const sRows = db.prepare('SELECT * FROM page_sections WHERE page_id = ? ORDER BY sort_order ASC').all(pid);
      db.prepare(
        'INSERT INTO page_revisions (id, page_id, version_number, snapshot_json, change_note, created_by, created_at) VALUES (?, ?, 1, ?, ?, ?, ?)'
      ).run(newId(), pid, JSON.stringify({ page: pRow, sections: sRows }), `Initial seeded version (${slug})`, adminUser.id, now);
    }
  } else {
    const rows = db.prepare('SELECT id, slug FROM pages').all() as { id: string; slug: string }[];
    for (const r of rows) pageIds.set(r.slug, r.id);
  }

  // 12. Dynamic Menus (header, footer, sidebar, mobile)
  const menuCount = (db.prepare('SELECT COUNT(*) as c FROM menus').get() as { c: number }).c;
  if (menuCount === 0) {
    const headerMenuId = newId();
    const footerMenuId = newId();
    const sidebarMenuId = newId();
    const mobileMenuId = newId();

    const insertMenu = db.prepare(
      'INSERT INTO menus (id, name, slug, location, description, is_active, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)'
    );
    insertMenu.run(headerMenuId, 'Navigasi Utama Header', 'main-header', 'header', 'Menu navigasi utama pada header website.', adminUser.id, adminUser.id, now, now);
    insertMenu.run(footerMenuId, 'Navigasi Footer', 'main-footer', 'footer', 'Tautan bawah halaman website.', adminUser.id, adminUser.id, now, now);
    insertMenu.run(sidebarMenuId, 'Navigasi Sidebar', 'main-sidebar', 'sidebar', 'Menu untuk halaman bertemplate sidebar.', adminUser.id, adminUser.id, now, now);
    insertMenu.run(mobileMenuId, 'Navigasi Mobile', 'main-mobile', 'mobile', 'Menu khusus tampilan perangkat seluler.', adminUser.id, adminUser.id, now, now);

    const insertItem = db.prepare(
      `INSERT INTO menu_items (id, menu_id, parent_id, title, link_type, url, page_id, category_id, icon, mega_menu_json, open_in_new_tab, sort_order, is_active, role_visibility_json, created_by, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, '[]', ?, ?, ?, ?)`
    );

    const homeMenuId = newId();
    const aboutMenuId = newId();
    const infoMenuId = newId();
    const servicesMenuId = newId();
    const contactMenuId = newId();

    insertItem.run(homeMenuId, headerMenuId, null, 'Beranda', 'page', '/', pageIds.get('beranda') || null, null, 'home', '{}', 0, 1, adminUser.id, adminUser.id, now, now);
    insertItem.run(aboutMenuId, headerMenuId, null, 'Tentang Kami', 'page', '/tentang-kami', pageIds.get('tentang-kami') || null, null, 'info', '{}', 0, 2, adminUser.id, adminUser.id, now, now);
    insertItem.run(
      infoMenuId, headerMenuId, null, 'Publikasi', 'internal', '/berita', null, null, 'book-open',
      JSON.stringify({ enabled: true, columns: 2, description: 'Akses berita, artikel, pengumuman, agenda, dan dokumen resmi.' }),
      0, 3, adminUser.id, adminUser.id, now, now
    );
    // Multi-level children under Publikasi
    insertItem.run(newId(), headerMenuId, infoMenuId, 'Berita', 'internal', '/berita', null, null, 'newspaper', '{}', 0, 1, adminUser.id, adminUser.id, now, now);
    insertItem.run(newId(), headerMenuId, infoMenuId, 'Artikel', 'internal', '/artikel', null, null, 'file-text', '{}', 0, 2, adminUser.id, adminUser.id, now, now);
    insertItem.run(newId(), headerMenuId, infoMenuId, 'Pengumuman', 'internal', '/pengumuman', null, null, 'megaphone', '{}', 0, 3, adminUser.id, adminUser.id, now, now);
    insertItem.run(newId(), headerMenuId, infoMenuId, 'Agenda Kegiatan', 'internal', '/agenda', null, null, 'calendar', '{}', 0, 4, adminUser.id, adminUser.id, now, now);
    insertItem.run(newId(), headerMenuId, infoMenuId, 'Dokumen & Download', 'internal', '/dokumen', null, null, 'file-down', '{}', 0, 5, adminUser.id, adminUser.id, now, now);

    insertItem.run(servicesMenuId, headerMenuId, null, 'Layanan', 'page', '/layanan', pageIds.get('layanan') || null, null, 'briefcase', '{}', 0, 4, adminUser.id, adminUser.id, now, now);
    insertItem.run(contactMenuId, headerMenuId, null, 'Kontak', 'page', '/kontak', pageIds.get('kontak') || null, null, 'mail', '{}', 0, 5, adminUser.id, adminUser.id, now, now);

    // Footer menu items
    insertItem.run(newId(), footerMenuId, null, 'Beranda', 'page', '/', pageIds.get('beranda') || null, null, '', '{}', 0, 1, adminUser.id, adminUser.id, now, now);
    insertItem.run(newId(), footerMenuId, null, 'Tentang Kami', 'page', '/tentang-kami', pageIds.get('tentang-kami') || null, null, '', '{}', 0, 2, adminUser.id, adminUser.id, now, now);
    insertItem.run(newId(), footerMenuId, null, 'Berita', 'internal', '/berita', null, null, '', '{}', 0, 3, adminUser.id, adminUser.id, now, now);
    insertItem.run(newId(), footerMenuId, null, 'Karier', 'internal', '/karier', null, null, '', '{}', 0, 4, adminUser.id, adminUser.id, now, now);
    insertItem.run(newId(), footerMenuId, null, 'Kontak', 'page', '/kontak', pageIds.get('kontak') || null, null, '', '{}', 0, 5, adminUser.id, adminUser.id, now, now);

    // Sidebar menu items
    insertItem.run(newId(), sidebarMenuId, null, 'Tentang Kami', 'page', '/tentang-kami', pageIds.get('tentang-kami') || null, null, 'info', '{}', 0, 1, adminUser.id, adminUser.id, now, now);
    insertItem.run(newId(), sidebarMenuId, null, 'Layanan', 'page', '/layanan', pageIds.get('layanan') || null, null, 'briefcase', '{}', 0, 2, adminUser.id, adminUser.id, now, now);
    insertItem.run(newId(), sidebarMenuId, null, 'FAQ', 'internal', '/faq', null, null, 'help-circle', '{}', 0, 3, adminUser.id, adminUser.id, now, now);

    // Translations (EN) for main menu items
    const tr = db.prepare(
      'INSERT OR IGNORE INTO translations (id, language_code, entity_type, entity_id, field_name, translated_value, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    tr.run(newId(), 'en', 'menu_item', homeMenuId, 'title', 'Home', adminUser.id, now, now);
    tr.run(newId(), 'en', 'menu_item', aboutMenuId, 'title', 'About Us', adminUser.id, now, now);
    tr.run(newId(), 'en', 'menu_item', infoMenuId, 'title', 'Publications', adminUser.id, now, now);
    tr.run(newId(), 'en', 'menu_item', servicesMenuId, 'title', 'Services', adminUser.id, now, now);
    tr.run(newId(), 'en', 'menu_item', contactMenuId, 'title', 'Contact', adminUser.id, now, now);
    if (pageIds.get('beranda')) {
      tr.run(newId(), 'en', 'page', pageIds.get('beranda')!, 'title', 'Home', adminUser.id, now, now);
      tr.run(newId(), 'en', 'page', pageIds.get('beranda')!, 'excerpt', 'Official digital portal for information, services, news, and collaboration.', adminUser.id, now, now);
    }
    if (pageIds.get('tentang-kami')) {
      tr.run(newId(), 'en', 'page', pageIds.get('tentang-kami')!, 'title', 'About Us', adminUser.id, now, now);
      tr.run(newId(), 'en', 'page', pageIds.get('tentang-kami')!, 'slug', 'about-us', adminUser.id, now, now);
    }
  }

  // 13. Seed Unified Content across 17 Content Modules
  const postCount = (db.prepare('SELECT COUNT(*) as c FROM posts').get() as { c: number }).c;
  if (postCount === 0) {
    const insertPost = db.prepare(
      `INSERT INTO posts (id, content_type, category_id, title, slug, excerpt, content_html, metadata_json, status, is_featured, sort_order, published_at, seo_json, created_by, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const samplePosts: {
      type: string;
      catKey?: string;
      title: string;
      slug: string;
      excerpt: string;
      html: string;
      meta?: Record<string, unknown>;
      featured?: number;
      order?: number;
    }[] = [
      {
        type: 'news',
        catKey: 'news:kampus-akademik',
        title: 'Peluncuran Portal Layanan Digital Terpadu Generasi Baru',
        slug: 'peluncuran-portal-layanan-digital-terpadu',
        excerpt: 'Portal baru menghadirkan kemudahan pengelolaan konten, transparansi publikasi, dan akses layanan daring 24/7.',
        html: '<p>Institusi resmi meluncurkan portal layanan digital terpadu berbasis database-driven CMS yang memungkinkan seluruh unit kerja mempublikasikan informasi secara cepat, terstruktur, dan aman.</p><p>Dengan dukungan page builder modular dan manajemen menu dinamis, pengalaman pengunjung pada perangkat desktop maupun seluler meningkat signifikan.</p>',
        featured: 1,
        order: 1,
      },
      {
        type: 'news',
        catKey: 'news:prestasi-riset',
        title: 'Kolaborasi Riset Kecerdasan Buatan & Kota Cerdas bersama 12 Mitra Industri',
        slug: 'kolaborasi-riset-ai-kota-cerdas',
        excerpt: 'Program kemitraan strategis menghasilkan solusi teknologi terapan untuk efisiensi energi dan layanan publik.',
        html: '<p>Tim peneliti berhasil menandatangani nota kesepahaman dengan 12 mitra industri nasional dan internasional untuk pengembangan sistem analitik kota cerdas.</p>',
        featured: 1,
        order: 2,
      },
      {
        type: 'news',
        catKey: 'news:kampus-akademik',
        title: 'Seminar Nasional Transformasi Tata Kelola Institusi Berbasis Data',
        slug: 'seminar-nasional-tata-kelola-data',
        excerpt: 'Ratusan praktisi dan akademisi berkumpul membahas strategi keamanan informasi dan arsitektur sistem modern.',
        html: '<p>Seminar nasional ini mengulas praktik terbaik penerapan tata kelola data, keamanan siber, dan aksesibilitas layanan digital.</p>',
        order: 3,
      },
      {
        type: 'article',
        catKey: 'article:teknologi-inovasi',
        title: 'Mengapa Arsitektur Database-Driven CMS Penting untuk Organisasi Modern',
        slug: 'arsitektur-database-driven-cms-organisasi-modern',
        excerpt: 'Memahami keunggulan pengelolaan konten tanpa perubahan kode, RBAC granular, dan caching terstruktur.',
        html: '<p>Organisasi modern membutuhkan kecepatan dalam mempublikasikan informasi tanpa bergantung pada siklus deployment pengembang setiap kali terjadi perubahan teks atau navigasi.</p>',
        featured: 1,
      },
      {
        type: 'announcement',
        title: 'Jadwal Pemeliharaan Sistem & Pembukaan Pendaftaran Layanan Semester Baru',
        slug: 'jadwal-pendaftaran-layanan-semester-baru',
        excerpt: 'Pendaftaran layanan dan pengajuan berkas dibuka mulai tanggal 1 hingga 28 bulan berjalan.',
        html: '<p>Seluruh pemohon diharapkan menyiapkan dokumen digital dalam format PDF atau gambar beresolusi jelas sebelum mengunggah melalui formulir daring.</p>',
        meta: { priority: 'high', validUntil: '2027-01-31' },
      },
      {
        type: 'event',
        title: 'Konferensi Inovasi Digital & Pameran Karya 2027',
        slug: 'konferensi-inovasi-digital-2027',
        excerpt: 'Pameran inovasi, workshop teknologi, dan temu mitra industri selama dua hari.',
        html: '<p>Bergabunglah dalam konferensi tahunan yang menghadirkan pembicara kunci dari akademisi dan praktisi teknologi global.</p>',
        meta: { startDate: '2027-02-15T09:00:00Z', endDate: '2027-02-16T17:00:00Z', location: 'Auditorium Utama & Daring', registrationUrl: '/kontak' },
      },
      {
        type: 'product',
        catKey: 'product:produk-digital',
        title: 'Smart Academic Suite',
        slug: 'smart-academic-suite',
        excerpt: 'Platform manajemen pembelajaran, kehadiran, dan analitik performa terintegrasi.',
        html: '<p>Dirancang untuk efisiensi operasional lembaga pendidikan modern dengan integrasi API terbuka.</p>',
        meta: { price: 'Hubungi Kami', badge: 'Populer', features: ['SSO Terpadu', 'Analitik Real-Time', 'Mobile Ready'] },
      },
      {
        type: 'service',
        catKey: 'service:layanan-publik',
        title: 'Layanan Informasi & Administrasi Daring',
        slug: 'layanan-informasi-administrasi-daring',
        excerpt: 'Pengajuan surat, verifikasi dokumen, dan pelacakan status layanan secara transparan.',
        html: '<p>Akses layanan administrasi tanpa antre dengan verifikasi digital dan notifikasi otomatis.</p>',
        meta: { icon: 'shield-check', sla: '1x24 Jam Kerja' },
        order: 1,
      },
      {
        type: 'service',
        catKey: 'service:layanan-publik',
        title: 'Konsultasi Riset & Pengembangan Teknologi',
        slug: 'konsultasi-riset-pengembangan-teknologi',
        excerpt: 'Pendampingan riset terapan, audit sistem, dan kolaborasi inovasi bersama tim pakar.',
        html: '<p>Kami membantu institusi dan perusahaan merancang solusi digital berbasis bukti ilmiah.</p>',
        meta: { icon: 'cpu', sla: 'Jadwal Fleksibel' },
        order: 2,
      },
      {
        type: 'service',
        catKey: 'service:layanan-publik',
        title: 'Pelatihan & Sertifikasi Kompetensi',
        slug: 'pelatihan-sertifikasi-kompetensi',
        excerpt: 'Program peningkatan kapasitas SDM bidang rekayasa perangkat lunak, data, dan manajemen.',
        html: '<p>Kurikulum berbasis praktik industri dengan instruktur bersertifikat nasional dan internasional.</p>',
        meta: { icon: 'award', sla: 'Batch Bulanan' },
        order: 3,
      },
      {
        type: 'portfolio',
        title: 'Implementasi Portal Data Terbuka Regional',
        slug: 'implementasi-portal-data-terbuka-regional',
        excerpt: 'Membangun ekosistem data publik yang mudah diakses dan terstandardisasi.',
        html: '<p>Proyek kolaborasi strategis yang mengintegrasikan lebih dari 40 instansi dalam satu portal analitik.</p>',
        meta: { client: 'Konsorsium Layanan Publik', year: '2026', category: 'Digital Transformation' },
      },
      {
        type: 'photo_gallery',
        title: 'Gedung Pusat Inovasi & Laboratorium Digital',
        slug: 'gedung-pusat-inovasi-laboratorium',
        excerpt: 'Dokumentasi ruang kolaborasi dan laboratorium teknologi terbaru.',
        html: '<p>Ruang kolaborasi terbuka untuk mahasiswa, peneliti, dan mitra industri.</p>',
        meta: { imageUrl: '', takenAt: '2026-10-10' },
      },
      {
        type: 'video_gallery',
        title: 'Tur Virtual Kampus & Fasilitas Riset',
        slug: 'tur-virtual-kampus-fasilitas-riset',
        excerpt: 'Mengenal lebih dekat fasilitas modern dan ekosistem pembelajaran kami.',
        html: '<p>Video tur virtual berdurasi 5 menit.</p>',
        meta: { videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ', duration: '05:12' },
      },
      {
        type: 'document',
        catKey: 'document:pedoman-peraturan',
        title: 'Pedoman Layanan Publik & Standar Operasional 2026',
        slug: 'pedoman-layanan-publik-2026',
        excerpt: 'Dokumen resmi panduan prosedur akses layanan informasi dan kemitraan.',
        html: '<p>Dokumen ini memuat alur permohonan, estimasi waktu penyelesaian, serta standar mutu layanan.</p>',
        meta: { fileUrl: '/kontak', fileSize: '2.4 MB', fileType: 'PDF', documentNumber: 'DOC/2026/001' },
      },
      {
        type: 'career',
        title: 'Senior Fullstack Engineer (TypeScript / Node.js)',
        slug: 'senior-fullstack-engineer',
        excerpt: 'Bergabung bersama tim rekayasa platform digital untuk membangun layanan berskala nasional.',
        html: '<p>Kami mencari engineer berpengalaman dalam arsitektur web modern, keamanan aplikasi, dan desain database relasional.</p>',
        meta: { location: 'Jakarta / Hybrid', employmentType: 'Full-time', deadline: '2027-03-31', department: 'Direktorat Teknologi Informasi' },
      },
      {
        type: 'faq',
        title: 'Bagaimana cara mengakses layanan administrasi daring?',
        slug: 'faq-akses-layanan-daring',
        excerpt: 'Anda dapat mengakses seluruh layanan melalui menu Layanan atau mengirim formulir pada halaman Kontak.',
        html: '<p>Buka halaman <strong>Layanan</strong> untuk melihat daftar layanan aktif, atau gunakan formulir pada halaman <strong>Kontak</strong> agar tim kami dapat memandu Anda secara langsung.</p>',
        order: 1,
      },
      {
        type: 'faq',
        title: 'Apakah seluruh konten website dapat diperbarui tanpa developer?',
        slug: 'faq-update-konten-cms',
        excerpt: 'Ya, seluruh halaman, menu, banner, tema, formulir, dan bahasa dikelola sepenuhnya melalui Admin Panel.',
        html: '<p>Benar. Administrator dan Editor dapat menambah halaman, mengubah struktur menu, menyusun section page builder, hingga mengganti tema langsung dari dashboard CMS.</p>',
        order: 2,
      },
      {
        type: 'testimonial',
        title: 'Dr. Rina Kusuma',
        slug: 'testimoni-rina-kusuma',
        excerpt: 'Transformasi portal digital ini mempercepat koordinasi dan keterbukaan informasi secara luar biasa.',
        html: '<p>Transformasi portal digital ini mempercepat koordinasi dan keterbukaan informasi secara luar biasa. Pengelolaan konten kini jauh lebih efisien.</p>',
        meta: { role: 'Direktur Kemitraan', organization: 'Asosiasi Riset Nusantara', rating: 5 },
        order: 1,
      },
      {
        type: 'testimonial',
        title: 'Budi Santoso, M.T.',
        slug: 'testimoni-budi-santoso',
        excerpt: 'Akses dokumen, berita, dan layanan daring kini sangat responsif baik dari komputer maupun ponsel.',
        html: '<p>Akses dokumen, berita, dan layanan daring kini sangat responsif baik dari komputer maupun ponsel.</p>',
        meta: { role: 'VP Engineering', organization: 'Nusantara Tech Labs', rating: 5 },
        order: 2,
      },
      {
        type: 'partner',
        title: 'Nusantara Cloud Initiative',
        slug: 'mitra-nusantara-cloud',
        excerpt: 'Mitra infrastruktur cloud dan riset sistem terdistribusi.',
        html: '',
        meta: { websiteUrl: 'https://example.com', logoUrl: '', tier: 'Strategic Partner' },
        order: 1,
      },
      {
        type: 'partner',
        title: 'Konsorsium Pendidikan Digital Indonesia',
        slug: 'mitra-konsorsium-pendidikan',
        excerpt: 'Mitra kolaborasi kurikulum dan sertifikasi nasional.',
        html: '',
        meta: { websiteUrl: 'https://example.org', logoUrl: '', tier: 'Academic Partner' },
        order: 2,
      },
      {
        type: 'partner',
        title: 'Global Innovation Network',
        slug: 'mitra-global-innovation',
        excerpt: 'Jejaring riset dan pertukaran inovasi internasional.',
        html: '',
        meta: { websiteUrl: 'https://example.net', logoUrl: '', tier: 'Global Partner' },
        order: 3,
      },
      {
        type: 'org_structure',
        title: 'Dewan Pimpinan Utama',
        slug: 'org-dewan-pimpinan',
        excerpt: 'Penentu arah kebijakan strategis dan tata kelola institusi.',
        html: '',
        meta: { position: 'Pimpinan Tertinggi', level: 1, parentSlug: '' },
        order: 1,
      },
      {
        type: 'org_structure',
        title: 'Direktorat Akademik & Inovasi',
        slug: 'org-direktorat-akademik',
        excerpt: 'Mengelola program unggulan, riset, dan penjaminan mutu.',
        html: '',
        meta: { position: 'Direktorat', level: 2, parentSlug: 'org-dewan-pimpinan' },
        order: 2,
      },
      {
        type: 'org_structure',
        title: 'Direktorat Teknologi & Layanan Digital',
        slug: 'org-direktorat-teknologi',
        excerpt: 'Mengelola infrastruktur informasi, keamanan siber, dan portal CMS.',
        html: '',
        meta: { position: 'Direktorat', level: 2, parentSlug: 'org-dewan-pimpinan' },
        order: 3,
      },
      {
        type: 'management_profile',
        title: 'Prof. Dr. Hendra Wijaya',
        slug: 'profil-hendra-wijaya',
        excerpt: 'Pimpinan Institusi dengan pengalaman lebih dari 20 tahun di bidang manajemen inovasi.',
        html: '<p>Aktif mendorong transformasi digital dan kolaborasi riset internasional.</p>',
        meta: { position: 'Rektor / Direktur Utama', email: 'pimpinan@situskampus.ac.id', linkedin: '' },
        order: 1,
      },
      {
        type: 'management_profile',
        title: 'Dr. Siti Rahmawati',
        slug: 'profil-siti-rahmawati',
        excerpt: 'Kepala Pengembangan Akademik dan Penjaminan Mutu.',
        html: '<p>Berfokus pada kurikulum berbasis kompetensi dan akreditasi unggul.</p>',
        meta: { position: 'Wakil Direktur Akademik', email: 'akademik@situskampus.ac.id', linkedin: '' },
        order: 2,
      },
      {
        type: 'banner',
        title: 'Banner Utama Transformasi Digital',
        slug: 'banner-transformasi-digital',
        excerpt: 'Ekosistem layanan digital terpadu untuk seluruh pemangku kepentingan.',
        html: '',
        meta: { ctaLabel: 'Selengkapnya', ctaUrl: '/tentang-kami', imageUrl: '' },
        order: 1,
      },
    ];

    for (const p of samplePosts) {
      const id = newId();
      const catId = p.catKey ? catIds.get(p.catKey) || null : null;
      insertPost.run(
        id,
        p.type,
        catId,
        p.title,
        p.slug,
        p.excerpt,
        p.html,
        JSON.stringify(p.meta || {}),
        p.featured || 0,
        p.order || 0,
        now,
        JSON.stringify({ metaTitle: p.title, metaDescription: p.excerpt }),
        adminUser.id,
        adminUser.id,
        now,
        now
      );
      if (tagIds[0] && (p.type === 'news' || p.type === 'article')) {
        db.prepare('INSERT OR IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)').run(id, tagIds[0]);
      }
    }
  }

  // 14. Seed default redirect example
  db.prepare(
    'INSERT OR IGNORE INTO redirects (id, source_path, target_path, status_code, is_active, hit_count, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, 301, 1, 0, ?, ?, ?, ?)'
  ).run(newId(), '/home', '/', adminUser.id, adminUser.id, now, now);

  return { seeded: true, adminEmail: env.ADMIN_DEFAULT_EMAIL };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const res = seedDatabase();
  console.log('Seed complete:', res);
}
