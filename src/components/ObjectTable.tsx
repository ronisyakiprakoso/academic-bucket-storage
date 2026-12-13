import React from 'react';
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
  Search,
  Trash2,
} from 'lucide-react';
import {
  FileObject,
  FolderNode,
  ObjectTypeFilter,
  SearchMatchItem,
  SearchScope,
} from '../types/storage';
import {
  formatBytes,
  formatDateTime,
  getReadableFileType,
} from '../utils/formatters';

export interface FileLocationMeta {
  bucketId: string;
  bucketName: string;
  relativePath: string;
}

interface ObjectTableProps {
  folders: FolderNode[];
  files: FileObject[];
  totalUnfilteredCount: number;
  typeFilter: ObjectTypeFilter;
  searchQuery: string;
  searchScope: SearchScope;
  searchResults: SearchMatchItem[];
  isCrossFolderFilter?: boolean;
  fileLocationMap?: Record<string, FileLocationMeta>;
  selectedFolderIds: string[];
  selectedFileIds: string[];
  onToggleSelectFolder: (folderId: string) => void;
  onToggleSelectFile: (fileId: string) => void;
  onToggleSelectAllVisible: () => void;
  onClearSelection: () => void;
  onRequestBulkMove: () => void;
  onRequestBulkDelete: () => void;
  onOpenFolder: (folderId: string, bucketId?: string) => void;
  onJumpToSearchFolder: (folderId: string | null, bucketId: string) => void;
  onJumpToFileLocation?: (folderId: string | null, bucketId: string) => void;
  onSwitchToGlobalScope?: () => void;
  onPreviewFile: (file: FileObject) => void;
  onDownloadFile: (file: FileObject) => void;
  onCopyFileUri: (file: FileObject, bucketName?: string, relativePath?: string) => void;
  onRequestRenameFolder: (folder: FolderNode) => void;
  onRequestRenameFile: (file: FileObject) => void;
  onRequestMoveFolder: (folder: FolderNode) => void;
  onRequestMoveFile: (file: FileObject) => void;
  onRequestDeleteFolder: (folder: FolderNode) => void;
  onRequestDeleteFile: (file: FileObject) => void;
  onOpenCreateFolder: () => void;
  onTriggerUpload: () => void;
  onClearSearch: () => void;
  onResetTypeFilter: () => void;
}

function getFilterLabel(filter: ObjectTypeFilter): string {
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

function renderFileIcon(extension: string) {
  const ext = extension.toLowerCase();
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) {
    return <ImageIcon className="h-4 w-4 shrink-0 text-amber-600" />;
  }
  if (['xlsx', 'xls', 'csv'].includes(ext)) {
    return <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" />;
  }
  if (ext === 'pdf') {
    return <FileText className="h-4 w-4 shrink-0 text-red-600" />;
  }
  if (['docx', 'doc'].includes(ext)) {
    return <FileText className="h-4 w-4 shrink-0 text-sky-600" />;
  }
  return <FileText className="h-4 w-4 shrink-0 text-slate-500" />;
}

export const ObjectTable: React.FC<ObjectTableProps> = ({
  folders,
  files,
  totalUnfilteredCount,
  typeFilter,
  searchQuery,
  searchScope,
  searchResults,
  isCrossFolderFilter = false,
  fileLocationMap,
  selectedFolderIds,
  selectedFileIds,
  onToggleSelectFolder,
  onToggleSelectFile,
  onToggleSelectAllVisible,
  onClearSelection,
  onRequestBulkMove,
  onRequestBulkDelete,
  onOpenFolder,
  onJumpToSearchFolder,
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
  onClearSearch,
  onResetTypeFilter,
}) => {
  const isSearching = searchQuery.trim().length > 0;

  if (isSearching) {
    return (
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <Search className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>
              Pencarian {searchScope === 'global' ? 'di semua bucket' : 'di bucket aktif'} untuk{' '}
              <strong className="font-semibold text-slate-900">
                &ldquo;{searchQuery.trim()}&rdquo;
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-medium text-slate-700">
              {searchResults.length} ditemukan
            </span>
          </div>
          <button
            type="button"
            onClick={onClearSearch}
            className="text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tutup pencarian
          </button>
        </div>

        {searchResults.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-800">
              Tidak ada folder atau berkas yang cocok
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Coba kata kunci lain atau ubah cakupan pencarian ke Semua bucket.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 pl-4 pr-3">Nama & Lokasi Folder</th>
                  <th className="px-3 py-2.5 hidden sm:table-cell">Tipe</th>
                  <th className="px-3 py-2.5 text-right">Ukuran</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {searchResults.map((match) => {
                  if (match.kind === 'folder') {
                    const folder = match.item as FolderNode;
                    return (
                      <tr
                        key={`search-fld-${folder.id}`}
                        className="group transition-colors hover:bg-slate-50"
                      >
                        <td className="py-2.5 pl-4 pr-3">
                          <div className="flex items-start gap-2.5">
                            <Folder className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onOpenFolder(folder.id, match.bucketId)}
                                className="font-medium text-slate-900 hover:text-[#2563EB] hover:underline text-left cursor-pointer"
                              >
                                {folder.name}
                              </button>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-500 truncate">
                                Lokasi: {match.relativePath}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 hidden sm:table-cell whitespace-nowrap">
                          Folder
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-400 tabular-nums">
                          —
                        </td>
                        <td className="py-2.5 pl-3 pr-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenFolder(folder.id, match.bucketId)}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF] whitespace-nowrap cursor-pointer"
                            >
                              <FolderOpen className="h-3.5 w-3.5" />
                              <span>Buka</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  const file = match.item as FileObject;
                  return (
                    <tr
                      key={`search-file-${file.id}`}
                      className="group transition-colors hover:bg-slate-50"
                    >
                      <td className="py-2.5 pl-4 pr-3">
                        <div className="flex items-start gap-2.5">
                          <div className="mt-0.5">{renderFileIcon(file.extension)}</div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onPreviewFile(file)}
                              className="font-medium text-slate-900 hover:text-[#2563EB] hover:underline text-left break-all cursor-pointer"
                            >
                              {file.name}
                            </button>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                              <span className="font-mono">Lokasi: {match.relativePath}</span>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() =>
                                  onJumpToSearchFolder(file.folderId, match.bucketId)
                                }
                                className="font-medium text-[#2563EB] hover:underline whitespace-nowrap cursor-pointer"
                              >
                                Buka lokasi
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 hidden sm:table-cell whitespace-nowrap">
                        {getReadableFileType(file.extension)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {formatBytes(file.size)}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onPreviewFile(file)}
                            title="Lihat pratinjau"
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#2563EB] whitespace-nowrap cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span className="hidden lg:inline">Lihat</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadFile(file)}
                            title="Unduh berkas"
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#2563EB] whitespace-nowrap cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span className="hidden lg:inline">Unduh</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onCopyFileUri(file, match.bucketName, match.relativePath)
                            }
                            title="Salin URI objek"
                            className="inline-flex items-center rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteFile(file)}
                            title="Hapus berkas"
                            className="inline-flex items-center rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  const visibleCount = folders.length + files.length;
  const filterLabel = getFilterLabel(typeFilter);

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
          Buat sub-folder baru atau unggah dokumen akademik (.pdf, .docx, .xlsx, .jpg, .png) ke direktori aktif.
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
  const allVisibleSelected =
    visibleCount > 0 &&
    folders.every((f) => folderIdSet.has(f.id)) &&
    files.every((f) => fileIdSet.has(f.id));

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      {isCrossFolderFilter && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600">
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

      {/* Contextual Bulk Action Bar */}
      {totalSelected > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2563EB]/20 bg-[#EFF6FF] px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-medium text-[#1D4ED8] tabular-nums">
            <span>{totalSelected} objek dipilih</span>
          </div>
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

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
              <th className="w-10 py-2.5 pl-4 pr-1">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={onToggleSelectAllVisible}
                  aria-label="Pilih semua objek yang tampil"
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                />
              </th>
              <th className="py-2.5 pl-2 pr-3">Nama Objek</th>
              <th className="px-3 py-2.5 hidden sm:table-cell">Tipe</th>
              <th className="px-3 py-2.5 text-right">Ukuran</th>
              <th className="px-3 py-2.5 hidden lg:table-cell">Terakhir Diubah</th>
              <th className="py-2.5 pl-3 pr-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {folders.map((folder) => {
              const isSelected = folderIdSet.has(folder.id);
              return (
                <tr
                  key={folder.id}
                  className={`group transition-colors ${
                    isSelected ? 'bg-[#EFF6FF]/60' : 'hover:bg-slate-50/90'
                  }`}
                >
                  <td className="py-2.5 pl-4 pr-1">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelectFolder(folder.id)}
                      aria-label={`Pilih folder ${folder.name}`}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                    />
                  </td>
                  <td className="py-2.5 pl-2 pr-3">
                    <button
                      type="button"
                      onClick={() => onOpenFolder(folder.id)}
                      className="flex items-center gap-2.5 text-left font-medium text-slate-900 hover:text-[#2563EB] cursor-pointer"
                    >
                      <Folder className="h-4 w-4 shrink-0 text-[#2563EB]" />
                      <span className="truncate max-w-[220px] sm:max-w-md">
                        {folder.name}
                      </span>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-slate-500 hidden sm:table-cell whitespace-nowrap">
                    Folder
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-slate-400 tabular-nums whitespace-nowrap">
                    —
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500 tabular-nums hidden lg:table-cell whitespace-nowrap">
                    {formatDateTime(folder.createdAt)}
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right">
                    <div className="inline-flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={() => onOpenFolder(folder.id)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF] whitespace-nowrap cursor-pointer"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        <span>Buka</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestRenameFolder(folder)}
                        title={`Ubah nama ${folder.name}`}
                        aria-label={`Ubah nama folder ${folder.name}`}
                        className="inline-flex items-center rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestMoveFolder(folder)}
                        title={`Pindahkan ${folder.name}`}
                        aria-label={`Pindahkan folder ${folder.name}`}
                        className="inline-flex items-center rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                      >
                        <FolderInput className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteFolder(folder)}
                        title={`Hapus folder ${folder.name}`}
                        aria-label={`Hapus folder ${folder.name}`}
                        className="inline-flex items-center rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {files.map((file) => {
              const isSelected = fileIdSet.has(file.id);
              const location = isCrossFolderFilter ? fileLocationMap?.[file.id] : undefined;
              return (
                <tr
                  key={file.id}
                  className={`group transition-colors ${
                    isSelected ? 'bg-[#EFF6FF]/60' : 'hover:bg-slate-50/90'
                  }`}
                >
                  <td className="py-2.5 pl-4 pr-1">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelectFile(file.id)}
                      aria-label={`Pilih berkas ${file.name}`}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                    />
                  </td>
                  <td className="py-2.5 pl-2 pr-3">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5">{renderFileIcon(file.extension)}</div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onPreviewFile(file)}
                          className="text-left font-medium text-slate-900 hover:text-[#2563EB] hover:underline truncate max-w-[200px] sm:max-w-md block cursor-pointer"
                          title={file.name}
                        >
                          {file.name}
                        </button>
                        {location && (
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            <span className="font-mono">Lokasi: {location.relativePath}</span>
                            {onJumpToFileLocation && (
                              <>
                                <span aria-hidden="true">·</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onJumpToFileLocation(file.folderId, location.bucketId)
                                  }
                                  className="font-medium text-[#2563EB] hover:underline whitespace-nowrap cursor-pointer"
                                >
                                  Buka lokasi
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 hidden sm:table-cell whitespace-nowrap">
                    {getReadableFileType(file.extension)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                    {formatBytes(file.size)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500 tabular-nums hidden lg:table-cell whitespace-nowrap">
                    {formatDateTime(file.createdAt)}
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right">
                    <div className="inline-flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={() => onPreviewFile(file)}
                        title={`Lihat ${file.name}`}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#2563EB] whitespace-nowrap cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span className="hidden xl:inline">Lihat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadFile(file)}
                        title={`Unduh ${file.name}`}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#2563EB] whitespace-nowrap cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span className="hidden xl:inline">Unduh</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onCopyFileUri(file, location?.bucketName, location?.relativePath)
                        }
                        title="Salin URI objek"
                        aria-label={`Salin URI ${file.name}`}
                        className="inline-flex items-center rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestRenameFile(file)}
                        title={`Ubah nama ${file.name}`}
                        aria-label={`Ubah nama ${file.name}`}
                        className="inline-flex items-center rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestMoveFile(file)}
                        title={`Pindahkan ${file.name}`}
                        aria-label={`Pindahkan ${file.name}`}
                        className="inline-flex items-center rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
                      >
                        <FolderInput className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteFile(file)}
                        title={`Hapus ${file.name}`}
                        aria-label={`Hapus berkas ${file.name}`}
                        className="inline-flex items-center rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
