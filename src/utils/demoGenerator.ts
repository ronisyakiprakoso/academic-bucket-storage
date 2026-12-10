import { Bucket, FileObject, FolderNode, StorageMetadata } from '../types/storage';

export const QUICK_FOLDER_PRESETS: Record<
  string,
  Array<{ name: string; hint: string }>
> = {
  'bucket-akademik': [
    { name: 'Data_Mahasiswa', hint: 'Biodata & NIM aktif' },
    { name: 'Data_Nilai', hint: 'Rekap nilai mata kuliah' },
    { name: 'Kartu_Rencana_Studi', hint: 'Berkas KRS semester' },
    { name: 'Transkrip_Nilai', hint: 'Transkrip akademik resmi' },
  ],
  'bucket-dosen': [
    { name: 'Data_Dosen', hint: 'Profil & NIDN pengajar' },
    { name: 'RPS', hint: 'Rencana Pembelajaran Semester' },
    { name: 'Materi_Pengajaran', hint: 'Slide & modul perkuliahan' },
  ],
};

function sanitizePdfText(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

/**
 * Generates a syntactically valid PDF 1.4 binary blob with accurate xref byte offsets
 * so browser PDF viewers render the document cleanly during inline preview.
 */
export function createValidPdfBlob(title: string, lines: string[]): Blob {
  const safeTitle = sanitizePdfText(title);
  const safeLines = lines.map(sanitizePdfText);

  const streamCommands: string[] = [
    'BT',
    '/F2 15 Tf',
    '56 760 Td',
    `(${safeTitle}) Tj`,
    '/F1 10 Tf',
    '0 -22 Td',
    '(Universitas Pamulang - Fakultas Ilmu Komputer - Prodi Sistem Informasi S-1) Tj',
    '0 -16 Td',
    '(--------------------------------------------------------------------------------) Tj',
    '0 -24 Td',
    '/F1 11 Tf',
  ];

  safeLines.forEach((line, index) => {
    if (index > 0) {
      streamCommands.push('0 -18 Td');
    }
    streamCommands.push(`(${line}) Tj`);
  });

  streamCommands.push('ET');
  const streamBody = streamCommands.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${offsets[i].toString().padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

/**
 * Generates a crisp PNG image diagram using Canvas for academic preview demos.
 */
export async function createDemoPngBlob(
  heading: string,
  subtitle: string,
  accentLabel: string
): Promise<Blob> {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Background
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Outer border card
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(40, 40, 880, 460);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.strokeRect(40, 40, 880, 460);

      // Midnight Cobalt header band
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(40, 40, 880, 76);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(heading, 72, 86);

      ctx.fillStyle = '#93C5FD';
      ctx.font = '14px monospace';
      ctx.fillText(accentLabel, 720, 84);

      // Subtitle
      ctx.fillStyle = '#334155';
      ctx.font = '18px sans-serif';
      ctx.fillText(subtitle, 72, 160);

      // Simple architecture diagram boxes
      const nodes = [
        { x: 96, y: 220, w: 200, h: 110, title: 'Client Browser', desc: 'UI Workspace & Search' },
        { x: 380, y: 220, w: 200, h: 110, title: 'Bucket Router', desc: 'Hierarki Folder & Path' },
        { x: 664, y: 220, w: 200, h: 110, title: 'Object Storage', desc: 'Metadata + Blob Store' },
      ];

      nodes.forEach((node, idx) => {
        ctx.fillStyle = '#EFF6FF';
        ctx.fillRect(node.x, node.y, node.w, node.h);
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 2;
        ctx.strokeRect(node.x, node.y, node.w, node.h);

        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(node.title, node.x + 18, node.y + 44);

        ctx.fillStyle = '#475569';
        ctx.font = '13px sans-serif';
        ctx.fillText(node.desc, node.x + 18, node.y + 72);

        if (idx < nodes.length - 1) {
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(node.x + node.w + 8, node.y + 55);
          ctx.lineTo(node.x + node.w + 76, node.y + 55);
          ctx.stroke();
        }
      });

      // Footer note
      ctx.fillStyle = '#64748B';
      ctx.font = '13px sans-serif';
      ctx.fillText(
        'Universitas Pamulang • Fakultas Ilmu Komputer • Simulasi Cloud Bucket Storage',
        72,
        452
      );

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (blob) return blob;
    }
  }

  // Fallback 1x1 transparent PNG
  const fallbackBytes = new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1,
    0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84,
    120, 156, 99, 96, 0, 0, 0, 2, 0, 1, 226, 33, 188, 51, 0, 0, 0, 0, 73, 69,
    78, 68, 174, 66, 96, 130,
  ]);
  return new Blob([fallbackBytes], { type: 'image/png' });
}

export function createOfficeMockBlob(
  filename: string,
  mimeType: string,
  summaryText: string
): Blob {
  const paddedContent = `${summaryText}\n\n[Simulasi Payload Dokumen: ${filename}]\n${'='.repeat(48)}\n`.repeat(
    6
  );
  return new Blob([paddedContent], { type: mimeType });
}

export interface SeedBuildResult {
  metadata: StorageMetadata;
  blobs: Map<string, Blob>;
}

export async function buildInitialDemoDataset(): Promise<SeedBuildResult> {
  const now = new Date('2026-12-10T08:00:00.000Z');
  const ts = (offsetMinutes: number) =>
    new Date(now.getTime() - offsetMinutes * 60_000).toISOString();

  const uid = (prefix: string) => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  };

  const bAkademikId = uid('b');
  const bDosenId = uid('b');
  const bMateriId = uid('b');
  const bAdminId = uid('b');
  const bArsipId = uid('b');

  const fldAkMhsId = uid('fld');
  const fldAkNilaiId = uid('fld');
  const fldAkTranskripId = uid('fld');
  const fldDsDataId = uid('fld');
  const fldDsRpsId = uid('fld');
  const fldMtCloudId = uid('fld');
  const fldMtCloudModId = uid('fld');
  const fldAdSkId = uid('fld');
  const fldAr2025Id = uid('fld');

  const buckets: Bucket[] = [
    {
      id: bAkademikId,
      name: 'bucket-akademik',
      description: 'Penyimpanan data mahasiswa, nilai, KRS, dan transkrip akademik.',
      createdAt: ts(2400),
      isDefault: true,
      accessLevel: 'private',
    },
    {
      id: bDosenId,
      name: 'bucket-dosen',
      description: 'Penyimpanan data dosen, RPS, dan perangkat pengajaran.',
      createdAt: ts(2380),
      isDefault: true,
      accessLevel: 'private',
    },
    {
      id: bMateriId,
      name: 'bucket-materi',
      description: 'Penyimpanan materi perkuliahan, modul praktikum, dan referensi.',
      createdAt: ts(2360),
      isDefault: true,
      accessLevel: 'public-read',
    },
    {
      id: bAdminId,
      name: 'bucket-administrasi',
      description: 'Dokumen administrasi tata usaha, surat keputusan, dan berita acara.',
      createdAt: ts(2340),
      isDefault: true,
      accessLevel: 'private',
    },
    {
      id: bArsipId,
      name: 'bucket-arsip',
      description: 'Penyimpanan arsip akademik dan laporan evaluasi tahunan.',
      createdAt: ts(2320),
      isDefault: true,
      accessLevel: 'public-read',
    },
  ];

  const folders: FolderNode[] = [
    // bucket-akademik
    {
      id: fldAkMhsId,
      bucketId: bAkademikId,
      parentId: null,
      name: 'Data_Mahasiswa',
      createdAt: ts(1800),
    },
    {
      id: fldAkNilaiId,
      bucketId: bAkademikId,
      parentId: null,
      name: 'Data_Nilai',
      createdAt: ts(1780),
    },
    {
      id: fldAkTranskripId,
      bucketId: bAkademikId,
      parentId: null,
      name: 'Transkrip_Nilai',
      createdAt: ts(1750),
    },
    // bucket-dosen
    {
      id: fldDsDataId,
      bucketId: bDosenId,
      parentId: null,
      name: 'Data_Dosen',
      createdAt: ts(1600),
    },
    {
      id: fldDsRpsId,
      bucketId: bDosenId,
      parentId: null,
      name: 'RPS',
      createdAt: ts(1580),
    },
    // bucket-materi
    {
      id: fldMtCloudId,
      bucketId: bMateriId,
      parentId: null,
      name: 'Cloud_Computing',
      createdAt: ts(1400),
    },
    {
      id: fldMtCloudModId,
      bucketId: bMateriId,
      parentId: fldMtCloudId,
      name: 'Pertemuan_01_04',
      createdAt: ts(1380),
    },
    // bucket-administrasi
    {
      id: fldAdSkId,
      bucketId: bAdminId,
      parentId: null,
      name: 'Surat_Keputusan',
      createdAt: ts(1200),
    },
    // bucket-arsip
    {
      id: fldAr2025Id,
      bucketId: bArsipId,
      parentId: null,
      name: 'Arsip_2025_2026',
      createdAt: ts(1000),
    },
  ];

  const blobs = new Map<string, Blob>();
  const files: FileObject[] = [];

  const addSeedFile = (
    bucketId: string,
    folderId: string | null,
    name: string,
    mimeType: string,
    extension: string,
    blob: Blob,
    offsetMin: number
  ) => {
    const id = uid('file');
    blobs.set(id, blob);
    files.push({
      id,
      bucketId,
      folderId,
      name,
      mimeType,
      size: blob.size,
      extension,
      createdAt: ts(offsetMin),
    });
  };

  // 1. bucket-akademik (4 files)
  addSeedFile(
    bAkademikId,
    fldAkMhsId,
    'Daftar_Mahasiswa_SI_2024.xlsx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'xlsx',
    createOfficeMockBlob(
      'Daftar_Mahasiswa_SI_2024.xlsx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Rekap Mahasiswa Aktif Program Studi Sistem Informasi S-1 Angkatan 2024'
    ),
    900
  );
  addSeedFile(
    bAkademikId,
    fldAkNilaiId,
    'Rekap_Nilai_Cloud_Computing.csv',
    'text/csv',
    'csv',
    new Blob(
      [
        'NIM,Nama_Mahasiswa,Mata_Kuliah,UTS,UAS,Nilai_Akhir,Grade\n221011400101,Aditya Pratama,Cloud Computing,86,90,88.4,A\n221011400102,Siti Rahmawati,Cloud Computing,82,85,83.8,A-\n221011400103,Bagas Permana,Cloud Computing,78,84,81.6,A-\n221011400104,Nadia Kusuma,Cloud Computing,90,92,91.2,A\n',
      ],
      { type: 'text/csv' }
    ),
    840
  );
  addSeedFile(
    bAkademikId,
    fldAkTranskripId,
    'Transkrip_Sementara_221011400101.pdf',
    'application/pdf',
    'pdf',
    createValidPdfBlob('TRANSKRIP NILAI SEMENTARA MAHASISWA', [
      'Nama Mahasiswa : Aditya Pratama',
      'NIM            : 221011400101',
      'Program Studi  : Sistem Informasi S-1',
      'Semester Aktif : 6 (Genap 2025/2026)',
      'Indeks Prestasi Kumulatif (IPK) : 3.82',
      'Status Akademik: Aktif - Memenuhi Syarat Yudisium',
    ]),
    780
  );
  addSeedFile(
    bAkademikId,
    null,
    'Panduan_Registrasi_KRS_2026.pdf',
    'application/pdf',
    'pdf',
    createValidPdfBlob('PANDUAN PENGISIAN KRS SEMESTER GASAL', [
      '1. Mahasiswa wajib melunasi biaya registrasi sebelum jadwal pengisian KRS.',
      '2. Konsultasikan rencana pengambilan SKS dengan Dosen Pembimbing Akademik.',
      '3. Batas maksimal pengambilan mata kuliah mengacu pada IPS semester sebelumnya.',
      '4. Simpan bukti KRS berstempel digital ke dalam folder Kartu_Rencana_Studi.',
    ]),
    720
  );

  // 2. bucket-dosen (3 files)
  addSeedFile(
    bDosenId,
    fldDsDataId,
    'Direktori_Dosen_FIK_Unpam.xlsx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'xlsx',
    createOfficeMockBlob(
      'Direktori_Dosen_FIK_Unpam.xlsx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Daftar NIDN, Jabatan Fungsional, dan Bidang Keahlian Dosen Fakultas Ilmu Komputer'
    ),
    680
  );
  addSeedFile(
    bDosenId,
    fldDsRpsId,
    'RPS_Cloud_Computing_SI_S1.pdf',
    'application/pdf',
    'pdf',
    createValidPdfBlob('RENCANA PEMBELAJARAN SEMESTER (RPS)', [
      'Mata Kuliah   : Cloud Computing & Arsitektur Terdistribusi',
      'Kode / SKS    : SI-408 / 3 SKS',
      'Capaian Utama : Merancang layanan penyimpanan objek, komputasi awan, dan deployment publik.',
      'Evaluasi      : Tugas Terstruktur (20%), UTS (30%), Proyek UAS Cloud Storage (50%).',
    ]),
    640
  );
  addSeedFile(
    bDosenId,
    null,
    'Surat_Tugas_Mengajar_2026.docx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'docx',
    createOfficeMockBlob(
      'Surat_Tugas_Mengajar_2026.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Surat Tugas Pengajaran Semester Genap Tahun Akademik 2025/2026 Prodi Sistem Informasi'
    ),
    600
  );

  // 3. bucket-materi (3 files)
  addSeedFile(
    bMateriId,
    fldMtCloudModId,
    'Modul_01_Pengantar_Object_Storage.pdf',
    'application/pdf',
    'pdf',
    createValidPdfBlob('MODUL 01: KONSEP DASAR OBJECT STORAGE', [
      'Object Storage mengelola data sebagai objek terpisah beserta metadata dan ID unik.',
      'Berbeda dengan File Storage hierarkis tradisional atau Block Storage berlatensi rendah,',
      'Object Storage unggul dalam skalabilitas tinggi, akses HTTP/REST, dan ketahanan data.',
      'Contoh layanan industri: Amazon S3, Google Cloud Storage, dan Azure Blob Storage.',
    ]),
    520
  );
  addSeedFile(
    bMateriId,
    fldMtCloudId,
    'Arsitektur_Cloud_Bucket_Diagram.png',
    'image/png',
    'png',
    await createDemoPngBlob(
      'Arsitektur Simulasi Cloud Bucket Storage',
      'Alur Penyimpanan Metadata & Binary Blob Lintas Direktori',
      'DIAGRAM PNG'
    ),
    480
  );
  addSeedFile(
    bMateriId,
    null,
    'Checklist_Praktikum_Deployment.txt',
    'text/plain',
    'txt',
    new Blob(
      [
        'CHECKLIST PRAKTIKUM DEPLOYMENT CLOUD BUCKET STORAGE\n===================================================\n1. Verifikasi 5 bucket institusi telah tersedia.\n2. Uji pembuatan dan penghapusan bucket kustom.\n3. Pastikan struktur folder akademik (Data_Mahasiswa, RPS, dll) terorganisasi.\n4. Unggah minimal 3 berkas per bucket (PDF, DOCX, XLSX, PNG/JPG).\n5. Lakukan pencarian lintas sub-folder dan uji tautan publik hasil deployment.\n',
      ],
      { type: 'text/plain' }
    ),
    440
  );

  // 4. bucket-administrasi (3 files)
  addSeedFile(
    bAdminId,
    fldAdSkId,
    'SK_Kalender_Akademik_2025_2026.pdf',
    'application/pdf',
    'pdf',
    createValidPdfBlob('SURAT KEPUTUSAN KALENDER AKADEMIK', [
      'Nomor Dokumen : SK/UNPAM-FIK/2025/041',
      'Perihal       : Penetapan Jadwal Perkuliahan, UTS, dan UAS Tahun Akademik 2025/2026',
      'Pelaksanaan UAS Proyek Cloud Computing dijadwalkan pada Desember 2026.',
      'Seluruh unit tata usaha wajib mengarsipkan dokumen evaluasi ke bucket-administrasi.',
    ]),
    360
  );
  addSeedFile(
    bAdminId,
    null,
    'Template_Berita_Acara_Ujian.docx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'docx',
    createOfficeMockBlob(
      'Template_Berita_Acara_Ujian.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Formulir Resmi Berita Acara Pelaksanaan Ujian Akhir Semester Fakultas Ilmu Komputer'
    ),
    320
  );
  addSeedFile(
    bAdminId,
    null,
    'Anggaran_Lab_Komputasi_2026.xlsx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'xlsx',
    createOfficeMockBlob(
      'Anggaran_Lab_Komputasi_2026.xlsx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Rincian Kebutuhan Infrastruktur Laboratorium Cloud & Jaringan Tahun 2026'
    ),
    280
  );

  // 5. bucket-arsip (3 files)
  addSeedFile(
    bArsipId,
    fldAr2025Id,
    'Laporan_Evaluasi_Prodi_SI_2025.pdf',
    'application/pdf',
    'pdf',
    createValidPdfBlob('LAPORAN EVALUASI TAHUNAN PRODI SISTEM INFORMASI', [
      'Periode Laporan : Tahun Akademik 2025/2026',
      'Ringkasan       : Digitalisasi arsip akademik terpusat meningkatkan efisiensi pencarian',
      'dokumen mahasiswa dan perangkat RPS dosen hingga 80% dibanding penyimpanan lokal.',
    ]),
    200
  );
  addSeedFile(
    bArsipId,
    fldAr2025Id,
    'Sertifikat_Akreditasi_Banner.png',
    'image/png',
    'png',
    await createDemoPngBlob(
      'Arsip Digital Program Studi Sistem Informasi',
      'Visualisasi Ringkasan Standar Penyimpanan Dokumen Institusi',
      'ARSIP PNG'
    ),
    160
  );
  addSeedFile(
    bArsipId,
    null,
    'Log_Retensi_Dokumen_Akademik.csv',
    'text/csv',
    'csv',
    new Blob(
      [
        'Kode_Arsip,Kategori,Periode_Simpan,Status\nARS-001,Transkrip_Lulusan,Permanen,Tersimpan\nARS-002,RPS_Kurikulum_OBE,5_Tahun,Tersimpan\nARS-003,Berita_Acara_UAS,5_Tahun,Tersimpan\n',
      ],
      { type: 'text/csv' }
    ),
    120
  );

  return {
    metadata: {
      version: 1,
      buckets,
      folders,
      files,
    },
    blobs,
  };
}
