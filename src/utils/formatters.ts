export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  const value = bytes / Math.pow(k, i);
  return `${value >= 10 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${sizes[i]}`;
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  if (parts.length < 2) return '';
  return parts.pop()?.toLowerCase() || '';
}

export function validateBucketName(name: string, existingNames: string[]): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Nama bucket wajib diisi.';
  }
  if (trimmed.length < 3 || trimmed.length > 63) {
    return 'Nama bucket harus terdiri dari 3 hingga 63 karakter.';
  }
  if (!/^[a-z0-9-]+$/.test(trimmed)) {
    return 'Gunakan hanya huruf kecil (a-z), angka (0-9), dan tanda hubung (-).';
  }
  if (!/^[a-z0-9]/.test(trimmed) || !/[a-z0-9]$/.test(trimmed)) {
    return 'Nama bucket harus diawali dan diakhiri huruf kecil atau angka.';
  }
  if (trimmed.includes('--')) {
    return 'Hindari penggunaan tanda hubung ganda (--).';
  }
  if (existingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase())) {
    return `Bucket "${trimmed}" sudah terdaftar.`;
  }
  return null;
}

export function validateFolderName(
  name: string,
  siblingNames: string[]
): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Nama folder wajib diisi.';
  }
  if (trimmed.length > 80) {
    return 'Nama folder maksimal 80 karakter.';
  }
  if (/[\\/:*?"<>|]/.test(trimmed)) {
    return 'Nama folder tidak boleh mengandung karakter \\ / : * ? " < > |';
  }
  if (siblingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase())) {
    return `Folder "${trimmed}" sudah ada di direktori ini.`;
  }
  return null;
}

export function inferMimeType(filename: string, providedMime?: string): string {
  if (providedMime && providedMime !== 'application/octet-stream') {
    return providedMime;
  }
  const ext = getFileExtension(filename);
  const map: Record<string, string> = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    svg: 'image/svg+xml',
    txt: 'text/plain',
    csv: 'text/csv',
    md: 'text/markdown',
    json: 'application/json',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    doc: 'application/msword',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    xls: 'application/vnd.ms-excel',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  };
  return map[ext] || 'application/octet-stream';
}

export function getReadableFileType(ext: string): string {
  const map: Record<string, string> = {
    pdf: 'Dokumen PDF',
    docx: 'Dokumen Word',
    doc: 'Dokumen Word',
    xlsx: 'Spreadsheet Excel',
    xls: 'Spreadsheet Excel',
    pptx: 'Presentasi PowerPoint',
    png: 'Gambar PNG',
    jpg: 'Gambar JPEG',
    jpeg: 'Gambar JPEG',
    webp: 'Gambar WebP',
    csv: 'Data CSV',
    txt: 'Teks Polos',
    md: 'Markdown',
    json: 'Data JSON',
  };
  return map[ext.toLowerCase()] || (ext ? `Berkas .${ext.toUpperCase()}` : 'Berkas');
}

export function validateFileName(
  name: string,
  siblingNames: string[]
): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Nama berkas wajib diisi.';
  }
  if (trimmed.length > 140) {
    return 'Nama berkas maksimal 140 karakter.';
  }
  if (/[\\/:*?"<>|]/.test(trimmed)) {
    return 'Nama berkas tidak boleh mengandung karakter \\ / : * ? " < > |';
  }
  if (siblingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase())) {
    return `Berkas "${trimmed}" sudah ada di direktori ini.`;
  }
  return null;
}

export function buildObjectUri(
  bucketName: string,
  folderPath: string | null | undefined,
  fileName: string
): string {
  const cleanFolder = folderPath
    ? folderPath
        .split(' / ')
        .map((s) => s.trim())
        .filter(Boolean)
        .join('/')
    : '';
  return cleanFolder
    ? `s3://${bucketName}/${cleanFolder}/${fileName}`
    : `s3://${bucketName}/${fileName}`;
}

export function getFileCategory(
  extension: string
): 'pdf' | 'office' | 'image' | 'text' {
  const ext = extension.toLowerCase();
  if (ext === 'pdf') return 'pdf';
  if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext)) return 'office';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) return 'image';
  return 'text';
}
