import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
} from 'lucide-react';
import { Bucket, FileObject, FolderNode } from '../types/storage';
import { formatBytes, getFileCategory } from '../utils/formatters';

interface DirectoryTreeViewProps {
  bucket: Bucket;
  folders: FolderNode[];
  files: FileObject[];
  currentFolderId: string | null;
  onOpenFolder: (folderId: string | null) => void;
  onPreviewFile: (file: FileObject) => void;
  onDownloadFile: (file: FileObject) => void;
}

function renderSmallFileIcon(ext: string) {
  const lower = ext.toLowerCase();
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(lower)) {
    return <ImageIcon className="h-3.5 w-3.5 shrink-0 text-amber-600" />;
  }
  if (['xlsx', 'xls', 'csv'].includes(lower)) {
    return <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />;
  }
  if (lower === 'pdf') {
    return <FileText className="h-3.5 w-3.5 shrink-0 text-red-600" />;
  }
  if (['docx', 'doc'].includes(lower)) {
    return <FileText className="h-3.5 w-3.5 shrink-0 text-sky-600" />;
  }
  return <FileText className="h-3.5 w-3.5 shrink-0 text-slate-500" />;
}

export const DirectoryTreeView: React.FC<DirectoryTreeViewProps> = ({
  bucket,
  folders,
  files,
  currentFolderId,
  onOpenFolder,
  onPreviewFile,
  onDownloadFile,
}) => {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  const formatDistribution = useMemo(() => {
    const groups = {
      pdf: { key: 'pdf', label: 'PDF', count: 0, size: 0, color: 'bg-red-500', dot: 'bg-red-500' },
      office: { key: 'office', label: 'Office', count: 0, size: 0, color: 'bg-[#2563EB]', dot: 'bg-[#2563EB]' },
      image: { key: 'image', label: 'Gambar', count: 0, size: 0, color: 'bg-amber-500', dot: 'bg-amber-500' },
      text: { key: 'text', label: 'Teks/CSV', count: 0, size: 0, color: 'bg-emerald-600', dot: 'bg-emerald-600' },
    };
    let total = 0;
    for (const file of files) {
      const cat = getFileCategory(file.extension);
      groups[cat].count += 1;
      groups[cat].size += file.size;
      total += file.size;
    }
    return { items: Object.values(groups), total };
  }, [files]);

  const folderBranchMetrics = useMemo(() => {
    const metrics = new Map<string, { items: number; bytes: number }>();

    const compute = (folderId: string): { items: number; bytes: number } => {
      if (metrics.has(folderId)) return metrics.get(folderId)!;
      const childFolders = folders.filter((f) => f.parentId === folderId);
      const childFiles = files.filter((f) => f.folderId === folderId);

      let items = childFolders.length + childFiles.length;
      let bytes = childFiles.reduce((acc, f) => acc + f.size, 0);

      for (const sub of childFolders) {
        const subMetrics = compute(sub.id);
        items += subMetrics.items;
        bytes += subMetrics.bytes;
      }

      const result = { items, bytes };
      metrics.set(folderId, result);
      return result;
    };

    for (const f of folders) {
      compute(f.id);
    }
    return metrics;
  }, [folders, files]);

  const toggleCollapse = (folderId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  };

  const expandAll = () => setCollapsedIds(new Set());
  const collapseAll = () =>
    setCollapsedIds(new Set(folders.map((f) => f.id)));

  const renderBranch = (parentId: string | null) => {
    const childFolders = folders
      .filter((f) => f.parentId === parentId)
      .sort((a, b) => a.name.localeCompare(b.name));
    const childFiles = files
      .filter((f) => f.folderId === parentId)
      .sort((a, b) => a.name.localeCompare(b.name));

    if (childFolders.length === 0 && childFiles.length === 0) {
      return (
        <div className="py-1.5 pl-6 text-[11px] italic text-slate-400">
          Direktori kosong
        </div>
      );
    }

    return (
      <div className="space-y-1">
        {childFolders.map((folder) => {
          const isCollapsed = collapsedIds.has(folder.id);
          const isActive = currentFolderId === folder.id;
          const stats = folderBranchMetrics.get(folder.id) ?? {
            items: 0,
            bytes: 0,
          };

          return (
            <div key={folder.id}>
              <div
                className={`group flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleCollapse(folder.id)}
                    aria-label={isCollapsed ? `Perluas ${folder.name}` : `Lipat ${folder.name}`}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenFolder(folder.id)}
                    className="flex min-w-0 items-center gap-2 text-left font-medium cursor-pointer"
                  >
                    {isCollapsed ? (
                      <Folder className="h-4 w-4 shrink-0 text-[#2563EB]" />
                    ) : (
                      <FolderOpen className="h-4 w-4 shrink-0 text-[#2563EB]" />
                    )}
                    <span className="truncate">{folder.name}</span>
                  </button>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="hidden sm:inline text-[11px] text-slate-500 tabular-nums">
                    {stats.items} objek ·{' '}
                    <span className="font-mono">{formatBytes(stats.bytes)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenFolder(folder.id)}
                    className="rounded px-2 py-0.5 text-[11px] font-medium text-[#2563EB] opacity-80 hover:bg-[#EFF6FF] hover:opacity-100 cursor-pointer"
                  >
                    Masuk
                  </button>
                </div>
              </div>

              {!isCollapsed && (
                <div className="ml-4 border-l border-slate-200 pl-3 pt-0.5">
                  {renderBranch(folder.id)}
                </div>
              )}
            </div>
          );
        })}

        {childFiles.map((file) => (
          <div
            key={file.id}
            className="group flex items-center justify-between gap-2 rounded-md py-1.5 pl-6 pr-2 text-xs text-slate-700 transition-colors hover:bg-slate-50"
          >
            <button
              type="button"
              onClick={() => onPreviewFile(file)}
              className="flex min-w-0 items-center gap-2 text-left hover:text-[#2563EB] cursor-pointer"
            >
              {renderSmallFileIcon(file.extension)}
              <span className="truncate" title={file.name}>
                {file.name}
              </span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                {formatBytes(file.size)}
              </span>
              <button
                type="button"
                onClick={() => onPreviewFile(file)}
                title={`Lihat ${file.name}`}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDownloadFile(file)}
                title={`Unduh ${file.name}`}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#2563EB] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Bucket Format Composition Visual Bar */}
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-900">
              Komposisi Visual Format Berkas —{' '}
              <span className="font-mono text-[#2563EB]">{bucket.name}</span>
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Proporsi ukuran penyimpanan berdasarkan jenis dokumen di dalam bucket ini
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
            {formatBytes(formatDistribution.total)}
          </span>
        </div>

        {/* Stacked Proportional Bar */}
        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          {formatDistribution.total > 0 &&
            formatDistribution.items.map((item) => {
              const pct = (item.size / formatDistribution.total) * 100;
              if (pct <= 0) return null;
              return (
                <div
                  key={item.key}
                  style={{ width: `${Math.max(pct, 2)}%` }}
                  className={`${item.color} transition-all duration-200`}
                  title={`${item.label}: ${formatBytes(item.size)} (${Math.round(pct)}%)`}
                />
              );
            })}
        </div>

        {/* Clean Unboxed Legend */}
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-slate-600 tabular-nums">
          {formatDistribution.items.map((item) => (
            <div key={item.key} className="flex items-center gap-1.5">
              <span className={`inline-block h-2 w-2 rounded-xs ${item.dot}`} />
              <span className="font-medium text-slate-800">{item.label}</span>
              <span className="text-slate-400">·</span>
              <span>{item.count} berkas</span>
              <span className="text-slate-400">·</span>
              <span className="font-mono text-slate-700">
                {formatBytes(item.size)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Bucket Directory Tree */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <HardDrive className="h-4 w-4 text-[#2563EB]" />
            <span>Peta Struktur Hierarkis</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={expandAll}
              className="rounded px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 cursor-pointer"
            >
              Perluas Semua
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="rounded px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 cursor-pointer"
            >
              Lipat Semua
            </button>
          </div>
        </div>

        <div className="p-4">
          {/* Root Node */}
          <div
            className={`flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-semibold ${
              currentFolderId === null
                ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                : 'bg-slate-50 text-slate-900'
            }`}
          >
            <button
              type="button"
              onClick={() => onOpenFolder(null)}
              className="flex items-center gap-2 font-mono cursor-pointer"
            >
              <HardDrive className="h-4 w-4 text-[#2563EB]" />
              <span>{bucket.name} (Root)</span>
            </button>
            <span className="text-[11px] font-normal text-slate-500 tabular-nums">
              {folders.length} folder · {files.length} berkas
            </span>
          </div>

          <div className="ml-4 border-l border-slate-200 pl-3 pt-2">
            {renderBranch(null)}
          </div>
        </div>
      </div>
    </div>
  );
};
