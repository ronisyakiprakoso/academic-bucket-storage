import React from 'react';
import {
  Database,
  HardDrive,
  LogOut,
  Plus,
  RotateCcw,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Bucket, BucketStats } from '../types/storage';
import { formatBytes } from '../utils/formatters';

interface BucketSidebarProps {
  buckets: Bucket[];
  activeBucketId: string;
  statsByBucket: Record<string, BucketStats>;
  totalStorageBytes: number;
  totalObjectCount: number;
  userEmail: string;
  userName?: string;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelectBucket: (bucketId: string) => void;
  onOpenCreateBucket: () => void;
  onRequestDeleteBucket: (bucket: Bucket) => void;
  onRequestResetDemo: () => void;
  onOpenStorageSummary: () => void;
  onSignOut: () => void;
}

const SIMULATED_QUOTA_BYTES = 50 * 1024 * 1024; // 50 MB institutional browser sandbox quota

export const BucketSidebar: React.FC<BucketSidebarProps> = ({
  buckets,
  activeBucketId,
  statsByBucket,
  totalStorageBytes,
  totalObjectCount,
  userEmail,
  userName,
  isOpenMobile,
  onCloseMobile,
  onSelectBucket,
  onOpenCreateBucket,
  onRequestDeleteBucket,
  onRequestResetDemo,
  onOpenStorageSummary,
  onSignOut,
}) => {
  const usageRatio = Math.min(
    100,
    Math.max(totalStorageBytes > 0 ? 2 : 0, (totalStorageBytes / SIMULATED_QUOTA_BYTES) * 100)
  );

  const sidebarContent = (
    <aside className="flex h-full w-[276px] shrink-0 flex-col border-r border-slate-800 bg-[#0F172A] text-slate-200">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm">
            <HardDrive className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <span className="font-display block text-base font-bold tracking-tight text-white whitespace-nowrap truncate">
              EduBucket
            </span>
            <span className="block text-[11px] font-medium text-slate-400 whitespace-nowrap truncate">
              Cloud Object Storage
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
          aria-label="Tutup panel bucket"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Action + Section Header */}
      <div className="px-4 pt-4 pb-2">
        <button
          type="button"
          onClick={onOpenCreateBucket}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Buat Bucket</span>
        </button>
      </div>

      <div className="flex items-center justify-between px-5 pt-3 pb-1.5">
        <span className="text-xs font-semibold text-slate-400">
          Daftar Bucket ({buckets.length})
        </span>
      </div>

      {/* Bucket List */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-1 space-y-1"
        aria-label="Navigasi bucket penyimpanan"
      >
        {buckets.map((bucket) => {
          const isActive = bucket.id === activeBucketId;
          const stats = statsByBucket[bucket.id] ?? {
            itemCount: 0,
            folderCount: 0,
            fileCount: 0,
            totalSize: 0,
          };

          return (
            <div
              key={bucket.id}
              className={`group flex items-center justify-between rounded-lg border px-3 py-2.5 transition-colors duration-150 ${
                isActive
                  ? 'border-[#3B82F6]/40 bg-[#1E293B] text-white'
                  : 'border-transparent text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectBucket(bucket.id);
                  onCloseMobile();
                }}
                className="flex min-w-0 flex-1 items-start gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3B82F6] rounded"
              >
                <Database
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#60A5FA]' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div
                    className={`font-mono text-[13px] font-medium truncate ${
                      isActive ? 'text-white' : 'text-slate-200'
                    }`}
                    title={bucket.name}
                  >
                    {bucket.name}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
                    <span>{stats.itemCount} item</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{formatBytes(stats.totalSize)}</span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRequestDeleteBucket(bucket);
                }}
                title={`Hapus ${bucket.name}`}
                aria-label={`Hapus bucket ${bucket.name}`}
                className="ml-1 shrink-0 rounded-md p-1.5 text-slate-500 opacity-75 transition-colors hover:bg-red-950/70 hover:text-red-400 hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}

        {buckets.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-700 px-3 py-6 text-center text-xs text-slate-400">
            Belum ada bucket tersedia. Buat bucket baru untuk mulai menyimpan objek.
          </div>
        )}
      </nav>

      {/* Storage Capacity Summary + Reset */}
      <div className="border-t border-slate-800 bg-[#0B1220] px-4 py-3.5 space-y-2.5">
        <div>
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-medium text-slate-300">Total Penyimpanan</span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {formatBytes(totalStorageBytes)}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-[#3B82F6] transition-all duration-200"
              style={{ width: `${usageRatio}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
            <span>{totalObjectCount} total objek</span>
            <span className="font-mono">Kuota 50 MB</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenStorageSummary();
              onCloseMobile();
            }}
            className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-2 text-[11px] font-medium text-slate-200 transition-colors duration-150 hover:border-blue-500/50 hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ringkasan
          </button>

          <button
            type="button"
            onClick={onRequestResetDemo}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/50 px-2.5 py-2 text-[11px] font-medium text-slate-300 transition-colors duration-150 hover:border-red-800/70 hover:bg-red-950/60 hover:text-red-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 shrink-0" />
            <span>Reset Demo</span>
          </button>
        </div>

        {/* Authenticated Account Row */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-800 text-slate-300">
              <User className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              {userName && (
                <div className="truncate text-[11px] font-medium text-slate-200">
                  {userName}
                </div>
              )}
              <div
                className="truncate font-mono text-[10px] text-slate-400"
                title={userEmail}
              >
                {userEmail}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Keluar dari akun"
            aria-label="Keluar dari akun"
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-800/60 px-2 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:border-red-800/70 hover:bg-red-950/60 hover:text-red-300 cursor-pointer"
          >
            <LogOut className="h-3 w-3" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <div className="hidden md:flex md:h-screen md:sticky md:top-0">
        {sidebarContent}
      </div>

      {/* Mobile Slide-Over Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 flex md:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
