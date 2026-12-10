import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Database,
  FolderInput,
  FolderPlus,
  Pencil,
  X,
} from 'lucide-react';
import { Bucket, FolderNode } from '../types/storage';
import {
  validateBucketName,
  validateFileName,
  validateFolderName,
} from '../utils/formatters';

interface CreateBucketModalProps {
  isOpen: boolean;
  existingBucketNames: string[];
  onClose: () => void;
  onCreate: (name: string, description: string) => void;
}

export const CreateBucketModal: React.FC<CreateBucketModalProps> = ({
  isOpen,
  existingBucketNames,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setDescription('');
      setTouched(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const validationError = validateBucketName(name, existingBucketNames);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (validationError) return;
    onCreate(
      name.trim(),
      description.trim() || 'Wadah penyimpanan objek institusi pendidikan.'
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-bucket-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Database className="h-4 w-4" />
            </div>
            <h2
              id="create-bucket-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              Buat Bucket Baru
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          <div>
            <label
              htmlFor="bucket-name-input"
              className="block text-xs font-medium text-slate-700"
            >
              Nama Bucket
            </label>
            <input
              id="bucket-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!touched) setTouched(true);
              }}
              placeholder="contoh: bucket-skripsi-2026"
              className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                touched && validationError
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-500/15'
                  : 'border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
              }`}
            />
            {touched && validationError ? (
              <p className="mt-1.5 text-xs text-red-600">{validationError}</p>
            ) : (
              <p className="mt-1.5 text-[11px] text-slate-500">
                Standar penamaan: huruf kecil (a–z), angka (0–9), dan tanda hubung (-), 3–63 karakter.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="bucket-desc-input"
              className="block text-xs font-medium text-slate-700"
            >
              Deskripsi Kegunaan (Opsional)
            </label>
            <input
              id="bucket-desc-input"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Penyimpanan naskah tugas akhir dan seminar"
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={Boolean(validationError)}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Simpan Bucket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CreateFolderModalProps {
  isOpen: boolean;
  currentPathLabel: string;
  siblingFolderNames: string[];
  onClose: () => void;
  onCreate: (name: string) => void;
}

export const CreateFolderModal: React.FC<CreateFolderModalProps> = ({
  isOpen,
  currentPathLabel,
  siblingFolderNames,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setTouched(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const validationError = validateFolderName(name, siblingFolderNames);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (validationError) return;
    onCreate(name.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-folder-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <FolderPlus className="h-4 w-4" />
            </div>
            <h2
              id="create-folder-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              Buat Folder Baru
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            Lokasi induk:{' '}
            <span className="font-mono font-medium text-slate-900">
              {currentPathLabel}
            </span>
          </div>

          <div>
            <label
              htmlFor="folder-name-input"
              className="block text-xs font-medium text-slate-700"
            >
              Nama Folder
            </label>
            <input
              id="folder-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!touched) setTouched(true);
              }}
              placeholder="contoh: Data_Mahasiswa atau Pertemuan_05"
              className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                touched && validationError
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-500/15'
                  : 'border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
              }`}
            />
            {touched && validationError && (
              <p className="mt-1.5 text-xs text-red-600">{validationError}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={Boolean(validationError)}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Buat Folder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface RenameObjectModalProps {
  isOpen: boolean;
  kind: 'folder' | 'file';
  initialName: string;
  siblingNames: string[];
  onClose: () => void;
  onRename: (newName: string) => void;
}

export const RenameObjectModal: React.FC<RenameObjectModalProps> = ({
  isOpen,
  kind,
  initialName,
  siblingNames,
  onClose,
  onRename,
}) => {
  const [name, setName] = useState(initialName);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
      setTouched(false);
    }
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  const trimmed = name.trim();
  const isUnchanged = trimmed === initialName;
  const validationError = isUnchanged
    ? null
    : kind === 'folder'
      ? validateFolderName(trimmed, siblingNames)
      : validateFileName(trimmed, siblingNames);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (validationError || !trimmed) return;
    if (!isUnchanged) {
      onRename(trimmed);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-object-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Pencil className="h-4 w-4" />
            </div>
            <h2
              id="rename-object-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              Ubah Nama {kind === 'folder' ? 'Folder' : 'Berkas'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          <div>
            <label
              htmlFor="rename-input"
              className="block text-xs font-medium text-slate-700"
            >
              Nama Baru
            </label>
            <input
              id="rename-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!touched) setTouched(true);
              }}
              className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                touched && validationError
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-500/15'
                  : 'border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
              }`}
            />
            {touched && validationError && (
              <p className="mt-1.5 text-xs text-red-600">{validationError}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={Boolean(validationError) || !trimmed}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface MoveObjectModalProps {
  isOpen: boolean;
  itemCount: number;
  itemSummaryLabel: string;
  buckets: Bucket[];
  allFolders: FolderNode[];
  excludedFolderIds: string[];
  initialBucketId: string;
  onClose: () => void;
  onMove: (targetBucketId: string, targetFolderId: string | null) => void;
}

export const MoveObjectModal: React.FC<MoveObjectModalProps> = ({
  isOpen,
  itemCount,
  itemSummaryLabel,
  buckets,
  allFolders,
  excludedFolderIds,
  initialBucketId,
  onClose,
  onMove,
}) => {
  const [targetBucketId, setTargetBucketId] = useState(initialBucketId);
  const [targetFolderId, setTargetFolderId] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setTargetBucketId(initialBucketId || buckets[0]?.id || '');
      setTargetFolderId('');
    }
  }, [isOpen, initialBucketId, buckets]);

  const folderOptions = useMemo(() => {
    const excluded = new Set(excludedFolderIds);
    const inBucket = allFolders.filter(
      (f) => f.bucketId === targetBucketId && !excluded.has(f.id)
    );
    const byId = new Map(inBucket.map((f) => [f.id, f]));
    const getPath = (id: string): string => {
      const node = byId.get(id);
      if (!node) return '';
      if (!node.parentId || !byId.has(node.parentId)) return node.name;
      return `${getPath(node.parentId)} / ${node.name}`;
    };
    return inBucket
      .map((f) => ({ id: f.id, label: getPath(f.id) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [allFolders, excludedFolderIds, targetBucketId]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetBucketId) return;
    onMove(targetBucketId, targetFolderId || null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-object-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <FolderInput className="h-4 w-4" />
            </div>
            <h2
              id="move-object-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              Pindahkan {itemCount > 1 ? `${itemCount} Objek` : 'Objek'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
            Objek dipilih:{' '}
            <span className="font-medium text-slate-900">{itemSummaryLabel}</span>
          </div>

          <div>
            <label
              htmlFor="move-bucket-select"
              className="block text-xs font-medium text-slate-700"
            >
              Bucket Tujuan
            </label>
            <select
              id="move-bucket-select"
              value={targetBucketId}
              onChange={(e) => {
                setTargetBucketId(e.target.value);
                setTargetFolderId('');
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            >
              {buckets.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="move-folder-select"
              className="block text-xs font-medium text-slate-700"
            >
              Folder Tujuan
            </label>
            <select
              id="move-folder-select"
              value={targetFolderId}
              onChange={(e) => setTargetFolderId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            >
              <option value="">(Root Bucket)</option>
              {folderOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pindahkan ke Sini
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ConfirmActionModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="confirm-dialog-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              {title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
