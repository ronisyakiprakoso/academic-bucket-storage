import React from 'react';
import {
  ArrowUpDown,
  ChevronRight,
  FolderPlus,
  Globe,
  HardDrive,
  LayoutGrid,
  List,
  Lock,
  Menu,
  Network,
  Search,
  Upload,
  X,
} from 'lucide-react';
import {
  Bucket,
  FolderNode,
  ObjectSortOption,
  ObjectTypeFilter,
  SearchScope,
  WorkspaceViewMode,
} from '../types/storage';
import { formatBytes } from '../utils/formatters';

interface WorkspaceHeaderProps {
  activeBucket: Bucket | null;
  breadcrumbs: FolderNode[];
  searchQuery: string;
  searchScope: SearchScope;
  typeFilter: ObjectTypeFilter;
  sortBy: ObjectSortOption;
  viewMode: WorkspaceViewMode;
  folderCount: number;
  fileCount: number;
  bucketTotalSize: number;
  onOpenMobileSidebar: () => void;
  onNavigateFolder: (folderId: string | null) => void;
  onSearchChange: (value: string) => void;
  onSearchScopeChange: (scope: SearchScope) => void;
  onTypeFilterChange: (filter: ObjectTypeFilter) => void;
  onSortChange: (sort: ObjectSortOption) => void;
  onViewModeChange: (mode: WorkspaceViewMode) => void;
  onToggleBucketAccess: () => void;
  onOpenCreateFolder: () => void;
  onTriggerUploadClick: () => void;
}

const TYPE_FILTER_OPTIONS: Array<{ id: ObjectTypeFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'folder', label: 'Folder' },
  { id: 'pdf', label: 'PDF' },
  { id: 'office', label: 'Office' },
  { id: 'image', label: 'Gambar' },
  { id: 'text', label: 'Teks/CSV' },
];

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
  activeBucket,
  breadcrumbs,
  searchQuery,
  searchScope,
  typeFilter,
  sortBy,
  viewMode,
  folderCount,
  fileCount,
  bucketTotalSize,
  onOpenMobileSidebar,
  onNavigateFolder,
  onSearchChange,
  onSearchScopeChange,
  onTypeFilterChange,
  onSortChange,
  onViewModeChange,
  onToggleBucketAccess,
  onOpenCreateFolder,
  onTriggerUploadClick,
}) => {
  const isPublic = activeBucket?.accessLevel === 'public-read';

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      {/* Row 1: Breadcrumbs & Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 md:hidden cursor-pointer"
            aria-label="Buka daftar bucket"
          >
            <Menu className="h-4 w-4" />
          </button>

          {activeBucket ? (
            <nav
              aria-label="Navigasi direktori breadcrumb"
              className="flex min-w-0 flex-wrap items-center gap-1 text-sm"
            >
              <button
                type="button"
                onClick={() => onNavigateFolder(null)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  breadcrumbs.length === 0
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-[#2563EB]'
                }`}
              >
                <HardDrive className="h-3.5 w-3.5 shrink-0" />
                <span>{activeBucket.name}</span>
              </button>

              {breadcrumbs.map((folder, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={folder.id}>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() => onNavigateFolder(folder.id)}
                      className={`rounded-md px-2 py-1 text-[13px] font-medium transition-colors whitespace-nowrap max-w-[200px] truncate cursor-pointer ${
                        isLast
                          ? 'bg-[#EFF6FF] font-semibold text-[#1D4ED8]'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                      title={folder.name}
                    >
                      {folder.name}
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>
          ) : (
            <span className="font-display text-sm font-semibold text-slate-700">
              Tidak ada bucket dipilih
            </span>
          )}
        </div>

        {/* Action Buttons */}
        {activeBucket && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCreateFolder}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderPlus className="h-4 w-4 shrink-0 text-slate-500" />
              <span>Folder Baru</span>
            </button>

            <button
              type="button"
              onClick={onTriggerUploadClick}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-4 w-4 shrink-0" />
              <span>Unggah file</span>
            </button>
          </div>
        )}
      </div>

      {/* Row 2: Bucket Summary, Access Policy Toggle & Search */}
      {activeBucket && (
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3 lg:flex-row lg:items-center lg:justify-between sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-600 truncate" title={activeBucket.description}>
              {activeBucket.description}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{folderCount} folder</span>
              <span aria-hidden="true">·</span>
              <span>{fileCount} berkas</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-medium text-slate-700">
                {formatBytes(bucketTotalSize)}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onToggleBucketAccess}
                title="Klik untuk mengubah kebijakan akses bucket"
                className={`inline-flex items-center gap-1 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isPublic
                    ? 'text-emerald-700 hover:text-emerald-800'
                    : 'text-slate-600 hover:text-[#2563EB]'
                }`}
              >
                {isPublic ? (
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{isPublic ? 'Akses Publik Baca' : 'Akses Privat Institusi'}</span>
              </button>
            </div>
          </div>

          {/* Search Input + Scope Toggle */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
            <div
              className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 shrink-0"
              role="group"
              aria-label="Cakupan pencarian dan filter berkas"
            >
              <button
                type="button"
                onClick={() => onSearchScopeChange('bucket')}
                title="Cari nama dan filter tipe berkas hanya di bucket aktif"
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  searchScope === 'bucket'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bucket ini
              </button>
              <button
                type="button"
                onClick={() => onSearchScopeChange('global')}
                title="Cari nama dan filter tipe berkas di seluruh bucket Anda"
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  searchScope === 'global'
                    ? 'bg-white text-[#2563EB] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua bucket
              </button>
            </div>

            <div className="relative w-full sm:w-64 md:w-72 shrink-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari nama..."
                aria-label="Cari nama folder atau berkas"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Row 3: Type Filter Segmented Bar & Sort Selector */}
      {activeBucket && !searchQuery.trim() && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-2.5 sm:px-6">
          <div
            className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1"
            role="tablist"
            aria-label="Filter tipe objek"
          >
            {TYPE_FILTER_OPTIONS.map((opt) => {
              const active = typeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onTypeFilterChange(opt.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#1D4ED8] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <label htmlFor="object-sort-select" className="sr-only">
                Urutkan objek
              </label>
              <select
                id="object-sort-select"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as ObjectSortOption)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 cursor-pointer"
              >
                <option value="name-asc">Urut: Nama (A–Z)</option>
                <option value="name-desc">Urut: Nama (Z–A)</option>
                <option value="newest">Urut: Terbaru</option>
                <option value="size-desc">Urut: Ukuran Terbesar</option>
              </select>
            </div>

            {/* View Mode Switcher */}
            <div
              className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0"
              role="group"
              aria-label="Mode tampilan visualisasi"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('table')}
                title="Tampilan Tabel"
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="h-3.5 w-3.5 shrink-0" />
                <span>Tabel</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                title="Tampilan Grid Kartu & Thumbnail"
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('tree')}
                title="Visualisasi Peta Struktur Direktori"
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'tree'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Network className="h-3.5 w-3.5 shrink-0" />
                <span>Peta Struktur</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
