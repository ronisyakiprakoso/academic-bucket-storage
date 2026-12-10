import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Globe,
  Lock,
  X,
} from 'lucide-react';
import { BucketStats, StorageMetadata } from '../types/storage';
import { formatBytes, getFileCategory } from '../utils/formatters';

interface StorageSummaryModalProps {
  isOpen: boolean;
  metadata: StorageMetadata;
  statsByBucket: Record<string, BucketStats>;
  totalStorageBytes: number;
  onClose: () => void;
  onExportManifest: () => void;
}

const BUCKET_SLICE_COLORS = [
  '#2563EB', // Cobalt
  '#0EA5E9', // Sky
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#6366F1', // Indigo
  '#EC4899', // Rose
];

export const StorageSummaryModal: React.FC<StorageSummaryModalProps> = ({
  isOpen,
  metadata,
  statsByBucket,
  totalStorageBytes,
  onClose,
  onExportManifest,
}) => {
  const [hoveredBucketId, setHoveredBucketId] = useState<string | null>(null);

  const categoryBreakdown = useMemo(() => {
    const categories = {
      pdf: { label: 'Dokumen PDF', count: 0, size: 0, barColor: 'bg-red-500' },
      office: {
        label: 'Dokumen Office (.docx / .xlsx)',
        count: 0,
        size: 0,
        barColor: 'bg-[#2563EB]',
      },
      image: {
        label: 'Gambar (.png / .jpg)',
        count: 0,
        size: 0,
        barColor: 'bg-amber-500',
      },
      text: {
        label: 'Data & Teks (.csv / .txt)',
        count: 0,
        size: 0,
        barColor: 'bg-emerald-600',
      },
    };

    for (const file of metadata.files) {
      const cat = getFileCategory(file.extension);
      categories[cat].count += 1;
      categories[cat].size += file.size;
    }

    return Object.values(categories);
  }, [metadata.files]);

  const donutSegments = useMemo(() => {
    const safeTotal = Math.max(totalStorageBytes, 1);
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let cumulativeFraction = 0;

    return metadata.buckets.map((bucket, index) => {
      const stats = statsByBucket[bucket.id] ?? {
        itemCount: 0,
        folderCount: 0,
        fileCount: 0,
        totalSize: 0,
      };
      const fraction = totalStorageBytes > 0 ? stats.totalSize / safeTotal : 0;
      const strokeLength = fraction * circumference;
      const strokeOffset = -cumulativeFraction * circumference;
      cumulativeFraction += fraction;

      return {
        bucket,
        stats,
        pct: Math.round(fraction * 100),
        color: BUCKET_SLICE_COLORS[index % BUCKET_SLICE_COLORS.length],
        strokeLength,
        strokeOffset,
        circumference,
        radius,
      };
    });
  }, [metadata.buckets, statsByBucket, totalStorageBytes]);

  if (!isOpen) return null;

  const safeTotal = Math.max(totalStorageBytes, 1);
  const hoveredSegment = hoveredBucketId
    ? donutSegments.find((s) => s.bucket.id === hoveredBucketId) ?? null
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="storage-summary-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <BarChart3 className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="storage-summary-title"
                className="font-display text-base font-semibold text-slate-900"
              >
                Visualisasi & Ringkasan Penyimpanan
              </h2>
              <p className="text-[11px] text-slate-500">
                Distribusi kapasitas dan inventaris objek di seluruh bucket
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup ringkasan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Top Metrics Strip */}
          <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/70">
            <div className="px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">Total Bucket</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {metadata.buckets.length}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">Folder & Berkas</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {metadata.folders.length} · {metadata.files.length}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">Total Terpakai</div>
              <div className="mt-1 font-mono text-lg font-semibold text-[#2563EB] tabular-nums">
                {formatBytes(totalStorageBytes)}
              </div>
            </div>
          </div>

          {/* Interactive SVG Donut Chart + Per-Bucket Breakdown */}
          <div className="grid grid-cols-1 gap-5 rounded-lg border border-slate-200 p-4 sm:grid-cols-[170px_1fr] sm:items-center">
            <div className="relative mx-auto flex h-[144px] w-[144px] items-center justify-center">
              <svg
                viewBox="0 0 140 140"
                className="h-full w-full -rotate-90"
                role="img"
                aria-label="Grafik donat distribusi ukuran bucket"
              >
                <circle
                  cx="70"
                  cy="70"
                  r="52"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="16"
                />
                {donutSegments.map((seg) => {
                  if (seg.strokeLength <= 0) return null;
                  const isHighlighted = hoveredBucketId === seg.bucket.id;
                  return (
                    <circle
                      key={seg.bucket.id}
                      cx="70"
                      cy="70"
                      r={seg.radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isHighlighted ? 20 : 16}
                      strokeDasharray={`${seg.strokeLength} ${seg.circumference}`}
                      strokeDashoffset={seg.strokeOffset}
                      className="transition-all duration-150 cursor-pointer"
                      onMouseEnter={() => setHoveredBucketId(seg.bucket.id)}
                      onMouseLeave={() => setHoveredBucketId(null)}
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                  {hoveredSegment
                    ? formatBytes(hoveredSegment.stats.totalSize)
                    : formatBytes(totalStorageBytes)}
                </span>
                <span className="mt-0.5 text-[10px] text-slate-500 truncate max-w-[90px]">
                  {hoveredSegment ? `${hoveredSegment.pct}%` : 'Total'}
                </span>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {donutSegments.map((seg) => {
                const isPublic = seg.bucket.accessLevel === 'public-read';
                const isHovered = hoveredBucketId === seg.bucket.id;
                return (
                  <div
                    key={seg.bucket.id}
                    onMouseEnter={() => setHoveredBucketId(seg.bucket.id)}
                    onMouseLeave={() => setHoveredBucketId(null)}
                    className={`flex items-center justify-between gap-3 px-2 py-2 rounded transition-colors ${
                      isHovered ? 'bg-slate-50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-xs"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-mono text-xs font-medium text-slate-900 truncate">
                        {seg.bucket.name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 shrink-0">
                        {isPublic ? (
                          <Globe className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Lock className="h-3 w-3 text-slate-400" />
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-600 tabular-nums shrink-0">
                      <span>{seg.stats.fileCount} berkas</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {formatBytes(seg.stats.totalSize)}
                      </span>
                      <span className="font-mono text-slate-400">({seg.pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Per-Format Breakdown */}
          <div>
            <h3 className="text-xs font-semibold text-slate-800">
              Distribusi Format Berkas
            </h3>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {categoryBreakdown.map((cat) => {
                const pct = Math.round((cat.size / safeTotal) * 100);
                return (
                  <div
                    key={cat.label}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">{cat.label}</span>
                      <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                        {cat.count} berkas
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                      <span className="font-mono">{formatBytes(cat.size)}</span>
                      <span className="font-mono">{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${cat.barColor}`}
                        style={{ width: `${Math.max(cat.count > 0 ? 4 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <span className="text-[11px] text-slate-500">
            Unduh struktur bucket dan metadata sebagai berkas manifest JSON.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={onExportManifest}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Ekspor Manifest JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
