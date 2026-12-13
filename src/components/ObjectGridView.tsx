import React, { useEffect, useState } from 'react';
import {
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderInput,
  FolderOpen,
  Image as ImageIcon,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  FileObject,
  FolderNode,
  ObjectTypeFilter,
  SearchScope,
} from '../types/storage';
import { FileLocationMeta } from './ObjectTable';
import {
  formatBytes,
  getFileCategory,
  getReadableFileType,
} from '../utils/formatters';
import { getBlob } from '../utils/storageEngine';

interface FileThumbnailStageProps {
  file: FileObject;
  onClick: () => void;
}

const FileThumbnailStage: React.FC<FileThumbnailStageProps> = ({
  file,
  onClick,
}) => {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const ext = file.extension.toLowerCase();
  const category = getFileCategory(ext);
  const isImage = category === 'image';

  useEffect(() => {
    let active = true;
    let url: string | null = null;

    if (!isImage) {
      setThumbUrl(null);
      return;
    }

    getBlob(file)
      .then((blob) => {
        if (!active || !blob) return;
        url = URL.createObjectURL(blob);
        setThumbUrl(url);
      })
      .catch(() => {
        // Fallback to icon stage
      });

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, isImage]);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group/thumb relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden border-b border-slate-100 bg-slate-50 transition-colors hover:bg-slate-100/70 cursor-pointer"
    >
      {isImage && thumbUrl ? (
        <img
          src={thumbUrl}
          alt={file.name}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-200 group-hover/thumb:scale-[1.03]"
        />
      ) : category === 'pdf' ? (
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-12 w-10 flex-col justify-between rounded border border-red-200 bg-white p-1.5 shadow-2xs">
            <div className="h-1.5 w-5 rounded-xs bg-red-500" />
            <div className="space-y-1">
              <div className="h-1 w-full rounded-xs bg-slate-200" />
              <div className="h-1 w-4/5 rounded-xs bg-slate-200" />
              <div className="h-1 w-3/5 rounded-xs bg-slate-200" />
            </div>
          </div>
          <span className="font-mono text-[10px] font-semibold text-red-700">
            .PDF
          </span>
        </div>
      ) : ['xlsx', 'xls', 'csv'].includes(ext) ? (
        <div className="flex flex-col items-center gap-2">
          <div className="grid h-12 w-12 grid-cols-3 grid-rows-3 gap-0.5 rounded border border-emerald-200 bg-white p-1.5 shadow-2xs">
            <div className="col-span-3 rounded-xs bg-emerald-500/80" />
            <div className="rounded-xs bg-emerald-100" />
            <div className="rounded-xs bg-slate-100" />
            <div className="rounded-xs bg-slate-100" />
            <div className="rounded-xs bg-emerald-100" />
            <div className="rounded-xs bg-slate-100" />
            <div className="rounded-xs bg-slate-100" />
          </div>
          <span className="font-mono text-[10px] font-semibold text-emerald-700">
            .{ext.toUpperCase()}
          </span>
        </div>
      ) : category === 'office' ? (
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-12 w-10 flex-col justify-between rounded border border-blue-200 bg-white p-1.5 shadow-2xs">
            <div className="h-1.5 w-6 rounded-xs bg-[#2563EB]" />
            <div className="space-y-1">
              <div className="h-1 w-full rounded-xs bg-slate-200" />
              <div className="h-1 w-full rounded-xs bg-slate-200" />
              <div className="h-1 w-2/3 rounded-xs bg-slate-200" />
            </div>
          </div>
          <span className="font-mono text-[10px] font-semibold text-[#1D4ED8]">
            .{ext.toUpperCase()}
          </span>
        </div>
      ) : isImage ? (
        <div className="flex flex-col items-center gap-1.5 text-amber-600">
          <ImageIcon className="h-7 w-7" />
          <span className="font-mono text-[10px] font-semibold">
            .{ext.toUpperCase()}
          </span>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-12 w-10 flex-col justify-between rounded border border-slate-200 bg-white p-1.5 shadow-2xs">
            <div className="h-1.5 w-4 rounded-xs bg-slate-500" />
            <div className="space-y-1">
              <div className="h-1 w-full rounded-xs bg-slate-200" />
              <div className="h-1 w-5/6 rounded-xs bg-slate-200" />
              <div className="h-1 w-3/4 rounded-xs bg-slate-200" />
            </div>
          </div>
          <span className="font-mono text-[10px] font-semibold text-slate-600">
            {ext ? `.${ext.toUpperCase()}` : 'TEKS'}
          </span>
        </div>
      )}
    </button>
  );
};

interface ObjectGridViewProps {
  folders: FolderNode[];
  files: FileObject[];
  allBucketFolders: FolderNode[];
  allBucketFiles: FileObject[];
  totalUnfilteredCount: number;
  typeFilter: ObjectTypeFilter;
  searchScope?: SearchScope;
  isCrossFolderFilter?: boolean;
  fileLocationMap?: Record<string, FileLocationMeta>;
  selectedFolderIds: string[];
  selectedFileIds: string[];
  onToggleSelectFolder: (folderId: string) => void;
  onToggleSelectFile: (fileId: string) => void;
  onClearSelection: () => void;
  onRequestBulkMove: () => void;
  onRequestBulkDelete: () => void;
  onOpenFolder: (folderId: string) => void;
  onJumpToFileLocation?: (folderId: string | null, bucketId: string) => void;
  onSwitchToGlobalScope?: () => void;
  onPreviewFile: (file: FileObject) => void;
  onDownloadFile: (file: FileObject) => void;
  onCopyFileUri: (file: FileObject) => void;
  onRequestRenameFolder: (folder: FolderNode) => void;
  onRequestRenameFile: (file: FileObject) => void;
  onRequestMoveFolder: (folder: FolderNode) => void;
  onRequestMoveFile: (file: FileObject) => void;
  onRequestDeleteFolder: (folder: FolderNode) => void;
  onRequestDeleteFile: (file: FileObject) => void;
  onOpenCreateFolder: () => void;
  onTriggerUpload: () => void;
  onResetTypeFilter: () => void;
}

function getGridFilterLabel(filter: ObjectTypeFilter): string {
  switch (filter) {
    case 'pdf':
      return 'PDF';
    case 'office':
      return 'Office';
    case 'image':
      return 'Gambar';
    case 'text':
      return 'Teks/CSV';
    case 'folder':
      return 'Folder';
    default:
      return 'Semua';
  }
}

export const ObjectGridView: React.FC<ObjectGridViewProps> = ({
  folders,
  files,
  allBucketFolders,
  allBucketFiles,
  totalUnfilteredCount,
  typeFilter,
  searchScope = 'bucket',
  isCrossFolderFilter = false,
  fileLocationMap,
  selectedFolderIds,
  selectedFileIds,
  onToggleSelectFolder,
  onToggleSelectFile,
  onClearSelection,
  onRequestBulkMove,
  onRequestBulkDelete,
  onOpenFolder,
  onJumpToFileLocation,
  onSwitchToGlobalScope,
  onPreviewFile,
  onDownloadFile,
  onCopyFileUri,
  onRequestRenameFolder,
  onRequestRenameFile,
  onRequestMoveFolder,
  onRequestMoveFile,
  onRequestDeleteFolder,
  onRequestDeleteFile,
  onOpenCreateFolder,
  onTriggerUpload,
  onResetTypeFilter,
}) => {
  const visibleCount = folders.length + files.length;
  const filterLabel = getGridFilterLabel(typeFilter);

  if (
    visibleCount === 0 &&
    typeFilter !== 'all' &&
    (totalUnfilteredCount > 0 || isCrossFolderFilter)
  ) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-800">
          {isCrossFolderFilter
            ? `Tidak ada berkas kategori ${filterLabel}`
            : 'Tidak ada objek sesuai filter yang dipilih'}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {isCrossFolderFilter
            ? searchScope === 'global'
              ? `Belum ditemukan berkas ${filterLabel} di seluruh bucket Anda.`
              : `Tidak ditemukan berkas ${filterLabel} pada cakupan "Bucket ini". Anda dapat mencari di "Semua bucket" atau menampilkan semua objek.`
            : `Terdapat ${totalUnfilteredCount} objek di direktori ini pada kategori lainnya.`}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {isCrossFolderFilter &&
            searchScope === 'bucket' &&
            onSwitchToGlobalScope && (
              <button
                type="button"
                onClick={onSwitchToGlobalScope}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
              >
                Cari di Semua Bucket
              </button>
            )}
          <button
            type="button"
            onClick={onResetTypeFilter}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF] cursor-pointer"
          >
            Tampilkan Semua Objek
          </button>
        </div>
      </div>
    );
  }

  if (visibleCount === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white px-6 py-14 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <FolderOpen className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">
          Direktori ini masih kosong
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
          Buat sub-folder baru atau unggah dokumen akademik untuk melihat pratinjau visual dalam mode grid.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCreateFolder}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buat Folder Baru
          </button>
          <button
            type="button"
            onClick={onTriggerUpload}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Unggah file Pertama
          </button>
        </div>
      </div>
    );
  }

  const folderIdSet = new Set(selectedFolderIds);
  const fileIdSet = new Set(selectedFileIds);
  const totalSelected = selectedFolderIds.length + selectedFileIds.length;

  return (
    <div className="space-y-4">
      {isCrossFolderFilter && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              Filter <strong className="font-semibold text-slate-900">{filterLabel}</strong>{' '}
              ({searchScope === 'global' ? 'di semua bucket' : 'termasuk sub-folder'})
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-medium text-slate-700">
              {files.length} berkas
            </span>
          </div>
          <button
            type="button"
            onClick={onResetTypeFilter}
            className="text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tampilkan semua objek
          </button>
        </div>
      )}

      {totalSelected > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2563EB]/20 bg-[#EFF6FF] px-4 py-2.5 text-xs">
          <span className="font-medium text-[#1D4ED8] tabular-nums">
            {totalSelected} objek dipilih
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRequestBulkMove}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2563EB]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#1D4ED8] hover:bg-blue-50 whitespace-nowrap cursor-pointer"
            >
              <FolderInput className="h-3.5 w-3.5" />
              <span>Pindahkan</span>
            </button>
            <button
              type="button"
              onClick={onRequestBulkDelete}
              className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus Terpilih</span>
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-white/70 hover:text-slate-900 whitespace-nowrap cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Folder Grid Section */}
      {folders.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-500">
            Folder ({folders.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {folders.map((folder) => {
              const isSelected = folderIdSet.has(folder.id);
              const subFolderCount = allBucketFolders.filter(
                (f) => f.parentId === folder.id
              ).length;
              const childFileCount = allBucketFiles.filter(
                (f) => f.folderId === folder.id
              ).length;

              return (
                <div
                  key={folder.id}
                  className={`flex flex-col justify-between rounded-lg border bg-white p-3.5 transition-colors ${
                    isSelected
                      ? 'border-[#2563EB] bg-[#EFF6FF]/40'
                      : 'border-slate-200 hover:border-[#2563EB]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenFolder(folder.id)}
                      className="flex min-w-0 flex-1 items-start gap-2.5 text-left cursor-pointer"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                        <Folder className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className="text-xs font-semibold text-slate-900 truncate hover:text-[#2563EB]"
                          title={folder.name}
                        >
                          {folder.name}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          {subFolderCount} folder · {childFileCount} berkas
                        </div>
                      </div>
                    </button>

                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelectFolder(folder.id)}
                      aria-label={`Pilih folder ${folder.name}`}
                      className="mt-1 h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenFolder(folder.id)}
                      className="text-[11px] font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Buka folder
                    </button>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onRequestRenameFolder(folder)}
                        title="Ubah nama folder"
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestMoveFolder(folder)}
                        title="Pindahkan folder"
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                      >
                        <FolderInput className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteFolder(folder)}
                        title="Hapus folder"
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* File Visual Cards Section */}
      {files.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-500">
            Berkas ({files.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {files.map((file) => {
              const isSelected = fileIdSet.has(file.id);
              const ext = file.extension.toLowerCase();
              const location = isCrossFolderFilter ? fileLocationMap?.[file.id] : undefined;

              return (
                <div
                  key={file.id}
                  className={`flex flex-col overflow-hidden rounded-lg border bg-white transition-colors ${
                    isSelected
                      ? 'border-[#2563EB]'
                      : 'border-slate-200 hover:border-[#2563EB]/40'
                  }`}
                >
                  <div className="relative">
                    <FileThumbnailStage
                      file={file}
                      onClick={() => onPreviewFile(file)}
                    />
                    <div className="absolute top-2 right-2 rounded bg-white/90 p-1 shadow-2xs backdrop-blur-[1px]">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelectFile(file.id)}
                        aria-label={`Pilih berkas ${file.name}`}
                        className="block h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <button
                        type="button"
                        onClick={() => onPreviewFile(file)}
                        className="flex items-start gap-2 text-left text-xs font-semibold text-slate-900 hover:text-[#2563EB] cursor-pointer"
                      >
                        <span className="mt-0.5 shrink-0">
                          {['xlsx', 'xls', 'csv'].includes(ext) ? (
                            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                          ) : ext === 'pdf' ? (
                            <FileText className="h-3.5 w-3.5 text-red-600" />
                          ) : ['png', 'jpg', 'jpeg', 'webp'].includes(ext) ? (
                            <ImageIcon className="h-3.5 w-3.5 text-amber-600" />
                          ) : (
                            <FileText className="h-3.5 w-3.5 text-sky-600" />
                          )}
                        </span>
                        <span className="line-clamp-2 break-all" title={file.name}>
                          {file.name}
                        </span>
                      </button>

                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                        <span>{getReadableFileType(file.extension)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-slate-700">
                          {formatBytes(file.size)}
                        </span>
                      </div>

                      {location && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          <span className="truncate font-mono" title={location.relativePath}>
                            {location.relativePath}
                          </span>
                          {onJumpToFileLocation && (
                            <button
                              type="button"
                              onClick={() =>
                                onJumpToFileLocation(file.folderId, location.bucketId)
                              }
                              className="font-medium text-[#2563EB] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Buka lokasi
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => onPreviewFile(file)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] hover:underline cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Lihat</span>
                      </button>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onDownloadFile(file)}
                          title="Unduh berkas"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onCopyFileUri(file)}
                          title="Salin URI objek"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestRenameFile(file)}
                          title="Ubah nama berkas"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestMoveFile(file)}
                          title="Pindahkan berkas"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                        >
                          <FolderInput className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteFile(file)}
                          title="Hapus berkas"
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
