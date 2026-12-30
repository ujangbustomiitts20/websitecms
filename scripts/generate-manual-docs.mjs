import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { MANUAL_CHAPTERS, MANUAL_META } from '../src/shared/manual/manualContent.ts';

const IMG_DIR = path.resolve(process.cwd(), 'docs/manual-images');
const MD_OUT = path.resolve(process.cwd(), 'docs/USER-MANUAL.md');
const DOCX_OUT = path.resolve(process.cwd(), 'docs/USER-MANUAL-SITUSKAMPUS-CMS.docx');

function generateMarkdown() {
  const lines = [];
  lines.push(`# ${MANUAL_META.title}`);
  lines.push(`**${MANUAL_META.subtitle}**`);
  lines.push('');
  lines.push(`- **Versi**: ${MANUAL_META.version}`);
  lines.push(`- **Tanggal Pembaruan**: ${MANUAL_META.updatedAt}`);
  lines.push(`- **Akses Interaktif Live**: \`/manual\` (atau tombol **Buku Panduan** pada Sidebar Admin Panel & Footer Website)`);
  lines.push(`- **Versi Microsoft Word (.docx)**: [USER-MANUAL-SITUSKAMPUS-CMS.docx](./USER-MANUAL-SITUSKAMPUS-CMS.docx)`);
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## Daftar Isi');
  lines.push('');

  const allFigures = [];
  for (const ch of MANUAL_CHAPTERS) {
    lines.push(`- [Bab ${ch.number}: ${ch.title}](#bab-${ch.number})`);
    for (const sub of ch.subsections) {
      lines.push(`  - [${sub.title}](#${sub.id})`);
      if (sub.figure) allFigures.push(sub.figure);
    }
  }

  lines.push('');
  lines.push(`## Daftar Gambar (${allFigures.length} Screenshot Live)`);
  lines.push('');
  for (const fig of allFigures) {
    lines.push(`- **Gambar ${fig.number}**: ${fig.caption} (\`docs/manual-images/${fig.file}\`)`);
  }
  lines.push('');
  lines.push('---');
  lines.push('');

  for (const ch of MANUAL_CHAPTERS) {
    lines.push(`<a id="bab-${ch.number}"></a>`);
    lines.push(`## Bab ${ch.number}: ${ch.title}`);
    lines.push('');
    lines.push(`> ${ch.summary}`);
    lines.push('');

    for (const sub of ch.subsections) {
      lines.push(`<a id="${sub.id}"></a>`);
      lines.push(`### ${sub.title}`);
      lines.push('');
      for (const p of sub.paragraphs) {
        lines.push(p);
        lines.push('');
      }
      if (sub.whereItAppears) {
        lines.push('| Aspek | Keterangan |');
        lines.push('| --- | --- |');
        lines.push(`| **Diatur di Admin Panel** | ${sub.whereItAppears.adminLocation} |`);
        lines.push(`| **Tampil di Website Publik** | ${sub.whereItAppears.publicLocation} |`);
        lines.push(`| **Contoh Hasil Nyata** | ${sub.whereItAppears.exampleResult} |`);
        lines.push('');
      }
      if (sub.steps?.length) {
        lines.push('**Langkah-langkah:**');
        sub.steps.forEach((st, i) => lines.push(`${i + 1}. ${st}`));
        lines.push('');
      }
      if (sub.bullets?.length) {
        for (const b of sub.bullets) lines.push(`- ${b}`);
        lines.push('');
      }
      if (sub.table) {
        lines.push(`| ${sub.table.headers.join(' | ')} |`);
        lines.push(`| ${sub.table.headers.map(() => '---').join(' | ')} |`);
        for (const row of sub.table.rows) {
          lines.push(`| ${row.map((c) => c.replace(/\n/g, '<br/>')).join(' | ')} |`);
        }
        lines.push('');
      }
      if (sub.tips?.length) {
        for (const t of sub.tips) lines.push(`> **Tips:** ${t}`);
        lines.push('');
      }
      if (sub.figure) {
        lines.push(`![Gambar ${sub.figure.number}: ${sub.figure.caption}](./manual-images/${sub.figure.file})`);
        lines.push(`*Gambar ${sub.figure.number}: ${sub.figure.caption}*`);
        lines.push('');
      }
    }
  }

  fs.writeFileSync(MD_OUT, lines.join('\n'), 'utf-8');
  console.log('Generated Markdown:', MD_OUT);
}

function styledTable(headers, rows) {
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' };
  const borders = { top: border, bottom: border, left: border, right: border };

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          borders,
          shading: { fill: '1D4ED8', type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 100, right: 100 },
          children: [
            new Paragraph({
              children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 18, font: 'Calibri' })],
            }),
          ],
        })
    ),
  });

  const bodyRows = rows.map(
    (row, idx) =>
      new TableRow({
        children: row.map(
          (cell) =>
            new TableCell({
              borders,
              shading: idx % 2 === 1 ? { fill: 'F8FAFC', type: ShadingType.CLEAR } : undefined,
              margins: { top: 70, bottom: 70, left: 100, right: 100 },
              children: cell.split('\n').map(
                (line) =>
                  new Paragraph({
                    spacing: { after: 40 },
                    children: [new TextRun({ text: line, size: 18, font: 'Calibri', color: '1E293B' })],
                  })
              ),
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...bodyRows],
  });
}

async function generateDocx() {
  const allFigures = [];
  for (const ch of MANUAL_CHAPTERS) {
    for (const sub of ch.subsections) {
      if (sub.figure) allFigures.push(sub.figure);
    }
  }

  const children = [];

  // === COVER PAGE ===
  children.push(
    new Paragraph({ spacing: { before: 1600, after: 200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'ENTERPRISE DATABASE-DRIVEN WEBSITE & CMS', bold: true, color: '1D4ED8', size: 24, font: 'Calibri' })] }),
    new Paragraph({ spacing: { after: 300 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: MANUAL_META.title.toUpperCase(), bold: true, color: '0F172A', size: 52, font: 'Calibri' })] }),
    new Paragraph({ spacing: { after: 600 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: MANUAL_META.subtitle, color: '475569', size: 26, font: 'Calibri' })] })
  );

  // Cover Hero Preview Image
  const coverImgPath = path.join(IMG_DIR, '10-admin-dashboard.png');
  if (fs.existsSync(coverImgPath)) {
    const buf = fs.readFileSync(coverImgPath);
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 600 },
        children: [
          new ImageRun({
            data: buf,
            transformation: { width: 540, height: 338 },
            type: 'png',
          }),
        ],
      })
    );
  }

  children.push(
    styledTable(
      ['Informasi Dokumen', 'Detail'],
      [
        ['Nama Sistem', 'SitusKampus — Enterprise Database-Driven Website & CMS'],
        ['Versi Dokumen', MANUAL_META.version],
        ['Tanggal Pembaruan', MANUAL_META.updatedAt],
        ['Cakupan Modul', 'Website Publik + 11 Modul Admin Panel + 27 Komponen Page Builder + 19 Modul Konten + Peta Lokasi Tampil + 4 Contoh Hasil Nyata + Fitur Web Lanjutan & Public API'],
        ['Jumlah Tangkapan Layar', `${allFigures.length} Gambar Live Capture Resolusi Tinggi (100% Cakupan Fitur Website)`],
        ['Akses Panduan Live', '/manual (tersedia langsung di dalam aplikasi CMS)'],
      ]
    ),
    new Paragraph({ children: [new PageBreak()] })
  );

  // === DAFTAR ISI (Word Auto TOC + Explicit Structured TOC) ===
  children.push(
    new Paragraph({
      text: 'DAFTAR ISI',
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 200 },
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: 'Catatan: Saat membuka file ini di Microsoft Word / LibreOffice Writer, klik kanan pada Daftar Isi otomatis di bawah lalu pilih "Update Field" untuk memperbarui nomor halaman secara otomatis.',
          italics: true,
          size: 18,
          color: '64748B',
          font: 'Calibri',
        }),
      ],
    }),
    new TableOfContents('Daftar Isi', {
      hyperlink: true,
      headingStyleRange: '1-2',
    }),
    new Paragraph({
      text: 'Ringkasan Struktur Bab',
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 300, after: 120 },
    }),
    styledTable(
      ['Bab', 'Judul Bab', 'Sub-bab & Cakupan'],
      MANUAL_CHAPTERS.map((ch) => [
        `Bab ${ch.number}`,
        ch.title,
        ch.subsections.map((s) => s.title).join('\n'),
      ])
    ),
    new Paragraph({ children: [new PageBreak()] })
  );

  // === DAFTAR GAMBAR ===
  children.push(
    new Paragraph({
      text: 'DAFTAR GAMBAR (CAPTURE LIVE)',
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 200 },
    }),
    styledTable(
      ['No', 'Nama Gambar', 'Keterangan'],
      allFigures.map((f) => [`Gambar ${f.number}`, f.file, f.caption])
    ),
    new Paragraph({ children: [new PageBreak()] })
  );

  // === ISI BAB 1 - 15 ===
  for (let cIdx = 0; cIdx < MANUAL_CHAPTERS.length; cIdx++) {
    const ch = MANUAL_CHAPTERS[cIdx];
    if (cIdx > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
    children.push(
      new Paragraph({
        text: `BAB ${ch.number}: ${ch.title.toUpperCase()}`,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 120, after: 160 },
      }),
      new Paragraph({
        spacing: { after: 200 },
        shading: { fill: 'EFF6FF', type: ShadingType.CLEAR },
        children: [new TextRun({ text: ch.summary, italics: true, color: '1E3A8A', size: 20, font: 'Calibri' })],
      })
    );

    for (const sub of ch.subsections) {
      children.push(
        new Paragraph({
          text: sub.title,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 260, after: 120 },
        })
      );

      for (const p of sub.paragraphs) {
        children.push(
          new Paragraph({
            spacing: { after: 120 },
            children: [new TextRun({ text: p, size: 21, font: 'Calibri', color: '1E293B' })],
          })
        );
      }

      if (sub.whereItAppears) {
        children.push(
          styledTable(
            ['Panduan Cepat Lokasi & Hasil', 'Penjelasan'],
            [
              ['Diatur di Admin Panel', sub.whereItAppears.adminLocation],
              ['Tampil di Website Publik', sub.whereItAppears.publicLocation],
              ['Contoh Hasil Nyata', sub.whereItAppears.exampleResult],
            ]
          ),
          new Paragraph({ spacing: { after: 120 }, children: [] })
        );
      }

      if (sub.steps?.length) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 80 },
            children: [new TextRun({ text: 'Langkah-langkah:', bold: true, size: 20, font: 'Calibri', color: '0F172A' })],
          })
        );
        sub.steps.forEach((st, idx) => {
          children.push(
            new Paragraph({
              spacing: { after: 70 },
              indent: { left: 360 },
              children: [
                new TextRun({ text: `${idx + 1}. `, bold: true, size: 20, font: 'Calibri', color: '1D4ED8' }),
                new TextRun({ text: st, size: 20, font: 'Calibri', color: '1E293B' }),
              ],
            })
          );
        });
      }

      if (sub.bullets?.length) {
        for (const b of sub.bullets) {
          children.push(
            new Paragraph({
              spacing: { after: 70 },
              indent: { left: 360 },
              children: [
                new TextRun({ text: '• ', bold: true, size: 20, font: 'Calibri', color: '1D4ED8' }),
                new TextRun({ text: b, size: 20, font: 'Calibri', color: '1E293B' }),
              ],
            })
          );
        }
      }

      if (sub.table) {
        children.push(new Paragraph({ spacing: { before: 80, after: 60 }, children: [] }));
        children.push(styledTable(sub.table.headers, sub.table.rows));
        children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
      }

      if (sub.tips?.length) {
        for (const tip of sub.tips) {
          children.push(
            new Paragraph({
              spacing: { before: 80, after: 120 },
              shading: { fill: 'FEF3C7', type: ShadingType.CLEAR },
              children: [
                new TextRun({ text: 'Tips: ', bold: true, size: 20, font: 'Calibri', color: '92400E' }),
                new TextRun({ text: tip, size: 20, font: 'Calibri', color: '78350F' }),
              ],
            })
          );
        }
      }

      if (sub.figure) {
        const imgPath = path.join(IMG_DIR, sub.figure.file);
        if (fs.existsSync(imgPath)) {
          const buf = fs.readFileSync(imgPath);
          const meta = await sharp(buf).metadata();
          const origW = meta.width || 1440;
          const origH = meta.height || 900;
          const isMobile = origH > origW;
          const targetW = isMobile ? 220 : 560;
          const targetH = Math.round((origH / origW) * targetW);

          children.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 140, after: 80 },
              children: [
                new ImageRun({
                  data: buf,
                  transformation: { width: targetW, height: targetH },
                  type: 'png',
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 200 },
              children: [
                new TextRun({
                  text: `Gambar ${sub.figure.number}: ${sub.figure.caption}`,
                  italics: true,
                  size: 18,
                  color: '475569',
                  font: 'Calibri',
                }),
              ],
            })
          );
        }
      }
    }
  }

  const doc = new Document({
    features: { updateFields: true },
    creator: 'SitusKampus CMS',
    title: MANUAL_META.title,
    description: MANUAL_META.subtitle,
    styles: {
      default: {
        heading1: {
          run: { font: 'Calibri', size: 32, bold: true, color: '1D4ED8' },
        },
        heading2: {
          run: { font: 'Calibri', size: 25, bold: true, color: '0F172A' },
        },
      },
    },
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${MANUAL_META.title} — SitusKampus CMS v${MANUAL_META.version}`,
                    size: 16,
                    color: '64748B',
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Halaman ', size: 16, color: '64748B', font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '64748B', font: 'Calibri' }),
                  new TextRun({ text: ' dari ', size: 16, color: '64748B', font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '64748B', font: 'Calibri' }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(DOCX_OUT, buffer);
  console.log(`Generated DOCX: ${DOCX_OUT} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
}

async function run() {
  generateMarkdown();
  await generateDocx();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
