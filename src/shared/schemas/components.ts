import { z } from 'zod';
import type { SectionDataSource, SectionStyle, SectionVisibility } from '../types/cms.js';

export interface ComponentFieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'richtext' | 'url' | 'image' | 'number' | 'boolean' | 'select' | 'json' | 'form_select';
  options?: { label: string; value: string }[];
  placeholder?: string;
}

export interface ComponentDefinition {
  type: string;
  name: string;
  category: 'hero' | 'content' | 'layout' | 'dynamic' | 'interactive' | 'organization' | 'utility';
  description: string;
  icon: string;
  supportsDynamicData: boolean;
  defaultContentType?: string;
  fields: ComponentFieldDef[];
  defaultConfig: Record<string, unknown>;
}

export const sectionStyleSchema = z
  .object({
    backgroundColor: z.string().max(64).optional(),
    backgroundImage: z.string().max(1000).optional(),
    textColor: z.string().max(64).optional(),
    fontFamily: z.string().max(128).optional(),
    fontSize: z.string().max(32).optional(),
    marginTop: z.string().max(32).optional(),
    marginBottom: z.string().max(32).optional(),
    paddingTop: z.string().max(32).optional(),
    paddingBottom: z.string().max(32).optional(),
    paddingX: z.string().max(32).optional(),
    alignment: z.enum(['left', 'center', 'right']).optional(),
    size: z.enum(['sm', 'md', 'lg', 'full']).optional(),
    borderWidth: z.string().max(32).optional(),
    borderColor: z.string().max(64).optional(),
    borderRadius: z.string().max(32).optional(),
    animation: z.enum(['none', 'fade-in', 'slide-up', 'zoom-in']).optional(),
  })
  .default({});

export const sectionVisibilitySchema = z
  .object({
    desktop: z.boolean().default(true),
    tablet: z.boolean().default(true),
    mobile: z.boolean().default(true),
  })
  .default({ desktop: true, tablet: true, mobile: true });

export const sectionDataSourceSchema = z
  .object({
    mode: z.enum(['static', 'dynamic']).default('static'),
    contentType: z.string().max(64).optional(),
    categorySlug: z.string().max(128).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
    sortBy: z.enum(['published_at', 'sort_order', 'title']).optional(),
    featuredOnly: z.boolean().optional(),
  })
  .default({ mode: 'static' });

export const BUILTIN_COMPONENTS: ComponentDefinition[] = [
  {
    type: 'hero_banner',
    name: 'Hero Banner',
    category: 'hero',
    description: 'Banner utama dengan judul besar, deskripsi, tombol CTA, dan gambar latar.',
    icon: 'layout-template',
    supportsDynamicData: true,
    defaultContentType: 'banner',
    fields: [
      { key: 'badge', label: 'Badge / Label Atas', type: 'text' },
      { key: 'heading', label: 'Judul Utama', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'primaryButtonLabel', label: 'Teks Tombol Utama', type: 'text' },
      { key: 'primaryButtonUrl', label: 'URL Tombol Utama', type: 'url' },
      { key: 'secondaryButtonLabel', label: 'Teks Tombol Sekunder', type: 'text' },
      { key: 'secondaryButtonUrl', label: 'URL Tombol Sekunder', type: 'url' },
      { key: 'imageUrl', label: 'URL Gambar Hero', type: 'image' },
      { key: 'overlayOpacity', label: 'Opasitas Overlay (0-1)', type: 'number' },
    ],
    defaultConfig: {
      badge: 'Selamat Datang',
      heading: 'Transformasi Digital Pendidikan & Layanan Terpadu',
      description: 'Kelola seluruh konten, layanan akademik, publikasi, dan informasi institusi secara dinamis dari satu platform.',
      primaryButtonLabel: 'Jelajahi Layanan',
      primaryButtonUrl: '/layanan',
      secondaryButtonLabel: 'Hubungi Kami',
      secondaryButtonUrl: '/kontak',
      imageUrl: '',
      overlayOpacity: 0.45,
    },
  },
  {
    type: 'image_slider',
    name: 'Image Slider',
    category: 'hero',
    description: 'Carousel gambar multi-slide dengan caption dan tombol navigasi.',
    icon: 'gallery-horizontal',
    supportsDynamicData: true,
    defaultContentType: 'banner',
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'autoplay', label: 'Autoplay', type: 'boolean' },
      { key: 'intervalMs', label: 'Interval (ms)', type: 'number' },
      { key: 'slides', label: 'Daftar Slide (JSON array)', type: 'json' },
    ],
    defaultConfig: {
      heading: '',
      description: '',
      autoplay: true,
      intervalMs: 5000,
      slides: [
        { title: 'Fasilitas Modern', subtitle: 'Lingkungan belajar berbasis teknologi terkini', imageUrl: '', ctaLabel: 'Selengkapnya', ctaUrl: '/tentang-kami' },
      ],
    },
  },
  {
    type: 'text_editor',
    name: 'Text Editor',
    category: 'content',
    description: 'Blok teks kaya format (Rich Text / HTML tersanitasi).',
    icon: 'type',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul', type: 'text' },
      { key: 'description', label: 'Subjudul', type: 'textarea' },
      { key: 'html', label: 'Konten Rich Text', type: 'richtext' },
    ],
    defaultConfig: {
      heading: 'Tentang Kami',
      description: '',
      html: '<p>Konten teks yang dapat disunting sepenuhnya melalui Admin Panel.</p>',
    },
  },
  {
    type: 'image',
    name: 'Image',
    category: 'content',
    description: 'Menampilkan gambar dengan alt text, caption, dan link opsional.',
    icon: 'image',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'imageUrl', label: 'URL Gambar', type: 'image' },
      { key: 'altText', label: 'Alt Text', type: 'text' },
      { key: 'caption', label: 'Caption', type: 'text' },
      { key: 'linkUrl', label: 'URL Tautan Opsional', type: 'url' },
    ],
    defaultConfig: {
      heading: '',
      description: '',
      imageUrl: '',
      altText: 'Gambar',
      caption: '',
      linkUrl: '',
    },
  },
  {
    type: 'video',
    name: 'Video',
    category: 'content',
    description: 'Menampilkan video YouTube/Vimeo embed atau video file langsung.',
    icon: 'play-circle',
    supportsDynamicData: true,
    defaultContentType: 'video_gallery',
    fields: [
      { key: 'heading', label: 'Judul Video', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'videoUrl', label: 'URL Video / Embed', type: 'url' },
      { key: 'posterUrl', label: 'Poster Image', type: 'image' },
    ],
    defaultConfig: {
      heading: 'Video Profil',
      description: 'Tonton video pengenalan institusi kami.',
      videoUrl: '',
      posterUrl: '',
    },
  },
  {
    type: 'button',
    name: 'Button',
    category: 'content',
    description: 'Satu atau beberapa tombol aksi yang dapat disesuaikan.',
    icon: 'mouse-pointer-click',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'label', label: 'Label Tombol', type: 'text' },
      { key: 'url', label: 'URL Tujuan', type: 'url' },
      { key: 'variant', label: 'Variasi', type: 'select', options: [{ label: 'Primary', value: 'primary' }, { label: 'Secondary', value: 'secondary' }, { label: 'Outline', value: 'outline' }] },
      { key: 'openInNewTab', label: 'Buka di Tab Baru', type: 'boolean' },
    ],
    defaultConfig: {
      heading: '',
      description: '',
      label: 'Pelajari Lebih Lanjut',
      url: '/tentang-kami',
      variant: 'primary',
      openInNewTab: false,
    },
  },
  {
    type: 'card',
    name: 'Card',
    category: 'content',
    description: 'Kartu informasi tunggal atau daftar kartu dengan gambar dan aksi.',
    icon: 'credit-card',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'items', label: 'Daftar Kartu (JSON array)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Keunggulan Kami',
      description: 'Nilai utama yang kami tawarkan kepada seluruh pemangku kepentingan.',
      items: [
        { title: 'Inovasi Berkelanjutan', description: 'Riset dan pengembangan kurikulum adaptif berbasis industri.', icon: 'sparkles', linkUrl: '/layanan', linkLabel: 'Detail' },
        { title: 'Standar Internasional', description: 'Sistem penjaminan mutu dan akreditasi bereputasi.', icon: 'award', linkUrl: '/tentang-kami', linkLabel: 'Detail' },
        { title: 'Layanan Terintegrasi', description: 'Kemudahan akses layanan digital untuk civitas dan publik.', icon: 'globe', linkUrl: '/kontak', linkLabel: 'Detail' },
      ],
    },
  },
  {
    type: 'grid_layout',
    name: 'Grid Layout',
    category: 'layout',
    description: 'Tata letak grid responsif yang dapat diatur jumlah kolomnya (2–4 kolom).',
    icon: 'layout-grid',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'columns', label: 'Jumlah Kolom (2-4)', type: 'number' },
      { key: 'items', label: 'Item Grid (JSON array)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Program & Pilar Utama',
      description: '',
      columns: 3,
      items: [
        { title: 'Pendidikan', content: 'Program unggulan berorientasi masa depan.' },
        { title: 'Penelitian', content: 'Kolaborasi riset lintas disiplin.' },
        { title: 'Pengabdian', content: 'Dampak nyata bagi masyarakat luas.' },
      ],
    },
  },
  {
    type: 'two_column_layout',
    name: 'Two Column Layout',
    category: 'layout',
    description: 'Tata letak dua kolom fleksibel (teks + gambar atau dua blok konten).',
    icon: 'columns-2',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'leftTitle', label: 'Judul Kolom Kiri', type: 'text' },
      { key: 'leftHtml', label: 'Konten Kolom Kiri', type: 'richtext' },
      { key: 'rightTitle', label: 'Judul Kolom Kanan', type: 'text' },
      { key: 'rightHtml', label: 'Konten Kolom Kanan', type: 'richtext' },
      { key: 'rightImageUrl', label: 'Gambar Kolom Kanan (Opsional)', type: 'image' },
    ],
    defaultConfig: {
      heading: '',
      description: '',
      leftTitle: 'Visi & Misi Institusi',
      leftHtml: '<p>Mewujudkan ekosistem pendidikan tinggi yang unggul, inklusif, dan berdaya saing global melalui transformasi digital menyeluruh.</p>',
      rightTitle: 'Komitmen Kualitas',
      rightHtml: '<p>Kami mengedepankan transparansi, tata kelola modern, serta kolaborasi strategis dengan dunia usaha dan industri.</p>',
      rightImageUrl: '',
    },
  },
  {
    type: 'three_column_layout',
    name: 'Three Column Layout',
    category: 'layout',
    description: 'Tata letak tiga kolom sejajar untuk fitur, program, atau ringkasan.',
    icon: 'columns-3',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'columns', label: '3 Kolom (JSON array)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Tiga Fokus Strategis',
      description: '',
      columns: [
        { title: 'Kolom 1', html: '<p>Deskripsi kolom pertama.</p>' },
        { title: 'Kolom 2', html: '<p>Deskripsi kolom kedua.</p>' },
        { title: 'Kolom 3', html: '<p>Deskripsi kolom ketiga.</p>' },
      ],
    },
  },
  {
    type: 'product_list',
    name: 'Product List',
    category: 'dynamic',
    description: 'Menampilkan daftar produk secara dinamis dari database atau statis.',
    icon: 'shopping-bag',
    supportsDynamicData: true,
    defaultContentType: 'product',
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'columns', label: 'Kolom', type: 'number' },
      { key: 'items', label: 'Produk Statis (JSON)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Produk & Solusi Unggulan',
      description: 'Temukan inovasi produk dan karya unggulan kami.',
      columns: 3,
      items: [],
    },
  },
  {
    type: 'service_list',
    name: 'Service List',
    category: 'dynamic',
    description: 'Menampilkan daftar layanan dari modul Layanan atau data statis.',
    icon: 'briefcase',
    supportsDynamicData: true,
    defaultContentType: 'service',
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'columns', label: 'Kolom', type: 'number' },
      { key: 'items', label: 'Layanan Statis (JSON)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Layanan Utama',
      description: 'Layanan profesional yang dirancang untuk kemudahan dan transparansi.',
      columns: 3,
      items: [],
    },
  },
  {
    type: 'news_list',
    name: 'News List',
    category: 'dynamic',
    description: 'Menampilkan berita dan artikel terbaru secara dinamis dari database.',
    icon: 'newspaper',
    supportsDynamicData: true,
    defaultContentType: 'news',
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'columns', label: 'Kolom', type: 'number' },
      { key: 'viewAllUrl', label: 'URL Lihat Semua', type: 'url' },
      { key: 'items', label: 'Berita Statis (JSON)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Berita & Publikasi Terbaru',
      description: 'Informasi terkini seputar kegiatan, prestasi, dan pengumuman resmi.',
      columns: 3,
      viewAllUrl: '/berita',
      items: [],
    },
  },
  {
    type: 'gallery',
    name: 'Gallery',
    category: 'dynamic',
    description: 'Galeri foto responsif dengan lightbox dan caption.',
    icon: 'images',
    supportsDynamicData: true,
    defaultContentType: 'photo_gallery',
    fields: [
      { key: 'heading', label: 'Judul Galeri', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'columns', label: 'Kolom', type: 'number' },
      { key: 'items', label: 'Item Galeri (JSON)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Galeri Kegiatan',
      description: 'Dokumentasi visual momen penting dan fasilitas kami.',
      columns: 3,
      items: [],
    },
  },
  {
    type: 'testimonial',
    name: 'Testimonial',
    category: 'dynamic',
    description: 'Ulasan dan testimoni dari mitra, alumni, atau pelanggan.',
    icon: 'quote',
    supportsDynamicData: true,
    defaultContentType: 'testimonial',
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'items', label: 'Daftar Testimoni (JSON)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Apa Kata Mereka',
      description: 'Pengalaman nyata dari mitra dan pengguna layanan kami.',
      items: [],
    },
  },
  {
    type: 'faq_accordion',
    name: 'FAQ Accordion',
    category: 'interactive',
    description: 'Daftar pertanyaan yang sering diajukan dengan panel buka-tutup interaktif.',
    icon: 'help-circle',
    supportsDynamicData: true,
    defaultContentType: 'faq',
    fields: [
      { key: 'heading', label: 'Judul FAQ', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'items', label: 'Daftar FAQ (JSON array {question, answer})', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Pertanyaan yang Sering Diajukan',
      description: 'Jawaban cepat atas informasi yang paling banyak ditanyakan.',
      items: [],
    },
  },
  {
    type: 'counter_stats',
    name: 'Counter & Statistik',
    category: 'interactive',
    description: 'Menampilkan angka statistik dan pencapaian kunci.',
    icon: 'bar-chart-3',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'stats', label: 'Data Statistik (JSON array {value, suffix, label})', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Capaian dalam Angka',
      description: '',
      stats: [
        { value: '12500', suffix: '+', label: 'Mahasiswa Aktif' },
        { value: '450', suffix: '+', label: 'Dosen & Peneliti' },
        { value: '120', suffix: '+', label: 'Mitra Industri & Global' },
        { value: '98', suffix: '%', label: 'Kepuasan Layanan' },
      ],
    },
  },
  {
    type: 'timeline',
    name: 'Timeline',
    category: 'content',
    description: 'Linimasa sejarah, roadmap, atau tahapan proses secara kronologis.',
    icon: 'git-commit-vertical',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul Timeline', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'items', label: 'Event Timeline (JSON array {year, title, description})', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Perjalanan & Tonggak Sejarah',
      description: '',
      items: [
        { year: '2015', title: 'Pendirian Institusi', description: 'Memulai komitmen pada pendidikan berkualitas.' },
        { year: '2020', title: 'Transformasi Digital', description: 'Integrasi penuh layanan pembelajaran dan administrasi daring.' },
        { year: '2026', title: 'Ekspansi Global', description: 'Kolaborasi riset dan kemitraan internasional.' },
      ],
    },
  },
  {
    type: 'organization_structure',
    name: 'Organization Structure',
    category: 'organization',
    description: 'Bagan struktur organisasi berbasis hierarki dinamis.',
    icon: 'network',
    supportsDynamicData: true,
    defaultContentType: 'org_structure',
    fields: [
      { key: 'heading', label: 'Judul Struktur', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'nodes', label: 'Node Struktur (JSON)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Struktur Organisasi',
      description: 'Tata kelola pimpinan dan unit kerja.',
      nodes: [],
    },
  },
  {
    type: 'team_member',
    name: 'Team Member',
    category: 'organization',
    description: 'Kartu profil pimpinan, tim, atau manajemen dengan foto & jabatan.',
    icon: 'users',
    supportsDynamicData: true,
    defaultContentType: 'management_profile',
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'members', label: 'Anggota Tim (JSON)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Profil Pimpinan & Manajemen',
      description: 'Tim profesional yang berdedikasi memajukan institusi.',
      members: [],
    },
  },
  {
    type: 'client_partner_logo',
    name: 'Client & Partner Logo',
    category: 'dynamic',
    description: 'Daftar logo mitra, sponsor, dan pelanggan.',
    icon: 'handshake',
    supportsDynamicData: true,
    defaultContentType: 'partner',
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'logos', label: 'Logo Mitra (JSON)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Mitra & Kolaborator Strategis',
      description: 'Dipercaya oleh berbagai institusi dan mitra industri terkemuka.',
      logos: [],
    },
  },
  {
    type: 'call_to_action',
    name: 'Call to Action',
    category: 'content',
    description: 'Blok ajakan bertindak yang menonjol dengan tombol konversi.',
    icon: 'megaphone',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul CTA', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'buttonLabel', label: 'Label Tombol', type: 'text' },
      { key: 'buttonUrl', label: 'URL Tombol', type: 'url' },
    ],
    defaultConfig: {
      heading: 'Siap Berkolaborasi Bersama Kami?',
      description: 'Hubungi tim kami untuk informasi program, layanan, atau kemitraan.',
      buttonLabel: 'Hubungi Kami Sekarang',
      buttonUrl: '/kontak',
    },
  },
  {
    type: 'contact_form',
    name: 'Contact Form',
    category: 'interactive',
    description: 'Menyematkan formulir dinamis dari Dynamic Form Builder.',
    icon: 'mail',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul Formulir', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'formSlug', label: 'Pilih Formulir (slug)', type: 'form_select' },
    ],
    defaultConfig: {
      heading: 'Kirim Pesan kepada Kami',
      description: 'Silakan lengkapi formulir di bawah ini, tim kami akan segera merespons.',
      formSlug: 'kontak-kami',
    },
  },
  {
    type: 'maps',
    name: 'Maps',
    category: 'interactive',
    description: 'Peta lokasi interaktif (Google Maps / OpenStreetMap embed).',
    icon: 'map-pin',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul Peta', type: 'text' },
      { key: 'description', label: 'Alamat / Deskripsi', type: 'textarea' },
      { key: 'embedUrl', label: 'URL Embed Peta', type: 'url' },
      { key: 'height', label: 'Tinggi Peta (px)', type: 'number' },
    ],
    defaultConfig: {
      heading: 'Lokasi Kami',
      description: 'Kunjungi kantor pusat dan kampus utama kami.',
      embedUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=106.81%2C-6.22%2C106.84%2C-6.19&layer=mapnik',
      height: 380,
    },
  },
  {
    type: 'document_download',
    name: 'Document Download',
    category: 'dynamic',
    description: 'Daftar dokumen resmi dan berkas unduhan.',
    icon: 'file-down',
    supportsDynamicData: true,
    defaultContentType: 'document',
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'documents', label: 'Daftar Dokumen Statis (JSON)', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Dokumen & Unduhan Resmi',
      description: 'Unduh pedoman, formulir, dan laporan publik resmi.',
      documents: [],
    },
  },
  {
    type: 'tabs',
    name: 'Tabs',
    category: 'interactive',
    description: 'Konten terorganisir dalam beberapa tab interaktif.',
    icon: 'folder-open',
    supportsDynamicData: false,
    fields: [
      { key: 'heading', label: 'Judul Bagian', type: 'text' },
      { key: 'description', label: 'Deskripsi', type: 'textarea' },
      { key: 'tabs', label: 'Daftar Tab (JSON array {label, contentHtml})', type: 'json' },
    ],
    defaultConfig: {
      heading: 'Informasi Terstruktur',
      description: '',
      tabs: [
        { label: 'Ringkasan', contentHtml: '<p>Informasi ringkasan pada tab pertama.</p>' },
        { label: 'Persyaratan', contentHtml: '<p>Rincian persyaratan pada tab kedua.</p>' },
        { label: 'Jadwal', contentHtml: '<p>Jadwal dan tahapan pelaksanaan pada tab ketiga.</p>' },
      ],
    },
  },
  {
    type: 'divider_spacer',
    name: 'Divider & Spacer',
    category: 'utility',
    description: 'Garis pemisah atau ruang kosong vertikal antar section.',
    icon: 'minus',
    supportsDynamicData: false,
    fields: [
      { key: 'showLine', label: 'Tampilkan Garis', type: 'boolean' },
      { key: 'heightPx', label: 'Tinggi Spacer (px)', type: 'number' },
      { key: 'lineStyle', label: 'Gaya Garis', type: 'select', options: [{ label: 'Solid', value: 'solid' }, { label: 'Dashed', value: 'dashed' }, { label: 'Dotted', value: 'dotted' }] },
    ],
    defaultConfig: {
      showLine: true,
      heightPx: 32,
      lineStyle: 'solid',
    },
  },
];

export const COMPONENT_REGISTRY_MAP = new Map<string, ComponentDefinition>(
  BUILTIN_COMPONENTS.map((c) => [c.type, c])
);
