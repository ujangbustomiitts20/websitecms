export const CONTENT_MODULES = [
  { type: 'news', label: 'Berita', pluralLabel: 'Berita', slugPrefix: 'berita', icon: 'newspaper' },
  { type: 'article', label: 'Artikel', pluralLabel: 'Artikel', slugPrefix: 'artikel', icon: 'file-text' },
  { type: 'announcement', label: 'Pengumuman', pluralLabel: 'Pengumuman', slugPrefix: 'pengumuman', icon: 'megaphone' },
  { type: 'event', label: 'Agenda Kegiatan', pluralLabel: 'Agenda Kegiatan', slugPrefix: 'agenda', icon: 'calendar' },
  { type: 'product', label: 'Produk', pluralLabel: 'Produk', slugPrefix: 'produk', icon: 'package' },
  { type: 'service', label: 'Layanan', pluralLabel: 'Layanan', slugPrefix: 'layanan', icon: 'briefcase' },
  { type: 'portfolio', label: 'Portfolio', pluralLabel: 'Portfolio', slugPrefix: 'portfolio', icon: 'folder-kanban' },
  { type: 'photo_gallery', label: 'Galeri Foto', pluralLabel: 'Galeri Foto', slugPrefix: 'galeri-foto', icon: 'images' },
  { type: 'video_gallery', label: 'Galeri Video', pluralLabel: 'Galeri Video', slugPrefix: 'galeri-video', icon: 'video' },
  { type: 'document', label: 'Dokumen & Download', pluralLabel: 'Dokumen', slugPrefix: 'dokumen', icon: 'file-down' },
  { type: 'career', label: 'Karier & Lowongan', pluralLabel: 'Karier', slugPrefix: 'karier', icon: 'user-plus' },
  { type: 'faq', label: 'FAQ', pluralLabel: 'FAQ', slugPrefix: 'faq', icon: 'help-circle' },
  { type: 'testimonial', label: 'Testimonial', pluralLabel: 'Testimonial', slugPrefix: 'testimonial', icon: 'quote' },
  { type: 'partner', label: 'Mitra & Pelanggan', pluralLabel: 'Mitra', slugPrefix: 'mitra', icon: 'handshake' },
  { type: 'org_structure', label: 'Struktur Organisasi', pluralLabel: 'Struktur Organisasi', slugPrefix: 'struktur-organisasi', icon: 'network' },
  { type: 'management_profile', label: 'Profil Manajemen', pluralLabel: 'Profil Manajemen', slugPrefix: 'manajemen', icon: 'users' },
  { type: 'banner', label: 'Banner & Slider', pluralLabel: 'Banner & Slider', slugPrefix: 'banner', icon: 'image' },
] as const;

export type ContentModuleType = (typeof CONTENT_MODULES)[number]['type'];

export const RBAC_MODULES = [
  'dashboard',
  'menus',
  'pages',
  'sections',
  'content',
  'categories',
  'tags',
  'media',
  'forms',
  'themes',
  'settings',
  'languages',
  'users',
  'roles',
  'redirects',
  'audit_logs',
] as const;

export const RBAC_ACTIONS = [
  'view',
  'create',
  'update',
  'delete',
  'publish',
  'approve',
  'export',
  'restore',
] as const;

export type RbacModule = (typeof RBAC_MODULES)[number];
export type RbacAction = (typeof RBAC_ACTIONS)[number];

export interface ThemeTokens {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  darkBackgroundColor: string;
  darkSurfaceColor: string;
  darkTextColor: string;
  fontFamily: string;
  headingFontFamily: string;
  baseFontSize: string;
  headingStyle: 'bold' | 'editorial' | 'minimal' | 'uppercase';
  buttonStyle: 'solid' | 'outline' | 'pill' | 'soft';
  containerWidth: string;
  borderRadius: string;
  headerLayout: 'classic' | 'centered' | 'split' | 'minimal';
  footerLayout: 'columns' | 'centered' | 'compact';
  defaultMode: 'light' | 'dark' | 'system';
  enableDarkModeToggle: boolean;
}

export interface SectionStyle {
  backgroundColor?: string;
  backgroundImage?: string;
  textColor?: string;
  fontFamily?: string;
  fontSize?: string;
  marginTop?: string;
  marginBottom?: string;
  paddingTop?: string;
  paddingBottom?: string;
  paddingX?: string;
  alignment?: 'left' | 'center' | 'right';
  size?: 'sm' | 'md' | 'lg' | 'full';
  borderWidth?: string;
  borderColor?: string;
  borderRadius?: string;
  animation?: 'none' | 'fade-in' | 'slide-up' | 'zoom-in';
}

export interface SectionVisibility {
  desktop: boolean;
  tablet: boolean;
  mobile: boolean;
}

export interface SectionDataSource {
  mode: 'static' | 'dynamic';
  contentType?: string;
  categorySlug?: string;
  limit?: number;
  sortBy?: 'published_at' | 'sort_order' | 'title';
  featuredOnly?: boolean;
}

export interface PageSectionDTO {
  id: string;
  pageId: string;
  componentType: string;
  title: string;
  config: Record<string, unknown>;
  style: SectionStyle;
  visibility: SectionVisibility;
  dataSource: SectionDataSource;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItemNode {
  id: string;
  menuId: string;
  parentId: string | null;
  title: string;
  linkType: 'internal' | 'external' | 'page' | 'category' | 'custom';
  url: string;
  resolvedUrl: string;
  pageId: string | null;
  categoryId: string | null;
  icon: string;
  megaMenu: {
    enabled?: boolean;
    columns?: number;
    description?: string;
    featuredImage?: string;
    featuredTitle?: string;
    featuredUrl?: string;
  };
  openInNewTab: boolean;
  sortOrder: number;
  isActive: boolean;
  roleVisibility: string[];
  publishAt: string | null;
  unpublishAt: string | null;
  children: MenuItemNode[];
}

export interface SeoMetadata {
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
  structuredDataType?: 'WebPage' | 'Article' | 'NewsArticle' | 'Organization' | 'FAQPage' | 'Product';
}
