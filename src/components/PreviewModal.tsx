import React, { useEffect, useState } from 'react';
import {
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { FileObject } from '../types/storage';
import {
  buildObjectUri,
  formatBytes,
  formatDateTime,
  getReadableFileType,
} from '../utils/formatters';
import { getBlob } from '../utils/storageEngine';

interface PreviewModalProps {
  file: FileObject | null;
  bucketName: string;
  bucketIsPublic: boolean;
  folderPathLabel: string;
  onClose: () => void;
  onDownload: (file: FileObject) => void;
  onCopyUri: (file: FileObject) => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  file,
  bucketName,
  bucketIsPublic,
  folderPathLabel,
  onClose,
  onDownload,
  onCopyUri,
}) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    async function loadFilePreview() {
      if (!file) {
        setObjectUrl(null);
        setTextContent(null);
        setErrorMsg(null);
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      setObjectUrl(null);
      setTextContent(null);

      try {
        const blob = await getBlob(file.id);
        if (!active) return;

        if (!blob) {
          setErrorMsg(
            'Data biner berkas tidak ditemukan di IndexedDB. Silakan unggah ulang atau reset data demo.'
          );
          setLoading(false);
          return;
        }

        const ext = file.extension.toLowerCase();
        const isText =
          file.mimeType.startsWith('text/') ||
          ['txt', 'csv', 'md', 'json', 'log'].includes(ext);

        if (isText) {
          const text = await blob.text();
          if (!active) return;
          setTextContent(text);
        } else if (
          file.mimeType === 'application/pdf' ||
          ext === 'pdf' ||
          file.mimeType.startsWith('image/') ||
          ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)
        ) {
          createdUrl = URL.createObjectURL(blob);
          setObjectUrl(createdUrl);
        }
      } catch {
        if (active) {
          setErrorMsg('Gagal memuat pratinjau berkas dari penyimpanan lokal.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadFilePreview();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [file]);

  if (!file) return null;

  const ext = file.extension.toLowerCase();
  const isPdf = file.mimeType === 'application/pdf' || ext === 'pdf';
  const isImage =
    file.mimeType.startsWith('image/') ||
    ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext);
  const isText =
    file.mimeType.startsWith('text/') ||
    ['txt', 'csv', 'md', 'json', 'log'].includes(ext);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              {isImage ? (
                <ImageIcon className="h-4.5 w-4.5" />
              ) : ['xlsx', 'xls', 'csv'].includes(ext) ? (
                <FileSpreadsheet className="h-4.5 w-4.5" />
              ) : (
                <FileText className="h-4.5 w-4.5" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="preview-modal-title"
                className="font-display text-sm font-semibold text-slate-900 truncate"
                title={file.name}
              >
                {file.name}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                <span>{getReadableFileType(file.extension)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{formatBytes(file.size)}</span>
                <span aria-hidden="true">·</span>
                <span>{bucketIsPublic ? 'Publik Baca' : 'Privat Institusi'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono truncate max-w-xs">
                  {buildObjectUri(bucketName, folderPathLabel, file.name)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onCopyUri(file)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Salin URI</span>
            </button>
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
              aria-label="Tutup pratinjau"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Preview Content Stage */}
        <div className="flex-1 overflow-auto bg-slate-50 p-4 sm:p-6">
          {loading ? (
            <div className="flex h-72 items-center justify-center text-xs text-slate-500">
              Memuat pratinjau berkas...
            </div>
          ) : errorMsg ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-xs text-red-700">
              {errorMsg}
            </div>
          ) : isPdf && objectUrl ? (
            <div className="flex flex-col gap-3">
              <iframe
                src={objectUrl}
                title={`Pratinjau ${file.name}`}
                className="h-[62vh] w-full rounded-lg border border-slate-200 bg-white"
              />
              <p className="text-center text-[11px] text-slate-500">
                Jika pratinjau PDF tidak tampil pada browser seluler, gunakan tombol{' '}
                <button
                  type="button"
                  onClick={() => onDownload(file)}
                  className="font-medium text-[#2563EB] underline cursor-pointer"
                >
                  Unduh
                </button>{' '}
                untuk membuka dokumen secara langsung.
              </p>
            </div>
          ) : isImage && objectUrl ? (
            <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-slate-200 bg-white p-4">
              <img
                src={objectUrl}
                alt={file.name}
                className="max-h-[62vh] max-w-full rounded object-contain"
              />
            </div>
          ) : isText && textContent !== null ? (
            <div className="overflow-auto rounded-lg border border-slate-200 bg-white p-4">
              <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-800">
                {textContent}
              </pre>
            </div>
          ) : (
            /* Rich Metadata Information Card for Office Documents (.docx, .xlsx, etc.) */
            <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                  {['xlsx', 'xls'].includes(ext) ? (
                    <FileSpreadsheet className="h-6 w-6" />
                  ) : (
                    <FileText className="h-6 w-6" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-sm font-semibold text-slate-900 break-all">
                    {file.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Format dokumen Office ({getReadableFileType(file.extension)}) tersimpan utuh di penyimpanan objek browser dan siap diunduh untuk dibuka di Microsoft Office atau Google Workspace.
                  </p>
                </div>
              </div>

              <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-500">Tipe Berkas</dt>
                  <dd className="font-medium text-slate-900">
                    {getReadableFileType(file.extension)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-500">Ukuran Objek</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatBytes(file.size)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-500">Bucket & Lokasi</dt>
                  <dd className="font-mono text-slate-800">
                    {bucketName}
                    {folderPathLabel ? `/${folderPathLabel}` : ''}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-500">Waktu Unggah</dt>
                  <dd className="font-mono text-slate-800 tabular-nums">
                    {formatDateTime(file.createdAt)}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => onDownload(file)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh Berkas Asli</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
