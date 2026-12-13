import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { Check, Copy, Database, Plus, RefreshCw, UploadCloud } from 'lucide-react';
import schemaSql from '../supabase/schema.sql?raw';
import {
  Bucket,
  BucketStats,
  FileObject,
  FolderNode,
  ObjectSortOption,
  ObjectTypeFilter,
  SearchMatchItem,
  SearchScope,
  StorageMetadata,
  ToastMessage,
  WorkspaceViewMode,
} from './types/storage';
import {
  buildObjectUri,
  getFileCategory,
  getFileExtension,
  inferMimeType,
} from './utils/formatters';
import {
  clearBlobCache,
  createBucketRecord,
  createFolderRecord,
  deleteBucketRecord,
  deleteFileRecords,
  deleteFolderTreeRecords,
  getBlob,
  initializeStorage,
  isSchemaMissingError,
  moveRecords,
  renameFileRecord,
  renameFolderRecord,
  resetStorageToDemo,
  updateBucketAccessRecord,
  uploadFileRecord,
} from './utils/storageEngine';
import { BucketSidebar } from './components/BucketSidebar';
import { WorkspaceHeader } from './components/WorkspaceHeader';
import { QuickFolderBar } from './components/QuickFolderBar';
import { DropUploadZone } from './components/DropUploadZone';
import { FileLocationMeta, ObjectTable } from './components/ObjectTable';
import { ObjectGridView } from './components/ObjectGridView';
import { DirectoryTreeView } from './components/DirectoryTreeView';
import {
  ConfirmActionModal,
  CreateBucketModal,
  CreateFolderModal,
  MoveObjectModal,
  RenameObjectModal,
} from './components/Modals';
import { PreviewModal } from './components/PreviewModal';
import { StorageSummaryModal } from './components/StorageSummaryModal';
import { ToastContainer } from './components/ToastContainer';
import { AuthGate } from './components/AuthGate';
import { isSupabaseConfigured, supabase } from './lib/supabase';

function createUniqueId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function collectDescendantFolderIds(
  rootFolderId: string,
  allFolders: FolderNode[]
): string[] {
  const collected = new Set<string>([rootFolderId]);
  let added = true;
  while (added) {
    added = false;
    for (const f of allFolders) {
      if (f.parentId && collected.has(f.parentId) && !collected.has(f.id)) {
        collected.add(f.id);
        added = true;
      }
    }
  }
  return Array.from(collected);
}

type ConfirmState =
  | { kind: 'bucket'; bucket: Bucket }
  | { kind: 'folder'; folder: FolderNode }
  | { kind: 'file'; file: FileObject }
  | { kind: 'bulk-delete'; folderIds: string[]; fileIds: string[] }
  | { kind: 'reset' }
  | null;

type RenameTarget =
  | { kind: 'folder'; folder: FolderNode }
  | { kind: 'file'; file: FileObject }
  | null;

interface MoveTargets {
  folderIds: string[];
  fileIds: string[];
  label: string;
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [metadata, setMetadata] = useState<StorageMetadata | null>(null);
  const [storageLoadError, setStorageLoadError] = useState<
    'schema-missing' | 'load-failed' | null
  >(null);
  const [storageErrorDetail, setStorageErrorDetail] = useState<string | null>(null);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [showSchemaPreview, setShowSchemaPreview] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [activeBucketId, setActiveBucketId] = useState<string>('');
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchScope, setSearchScope] = useState<SearchScope>('bucket');
  const [typeFilter, setTypeFilter] = useState<ObjectTypeFilter>('all');
  const [sortBy, setSortBy] = useState<ObjectSortOption>('name-asc');
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('table');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [selectedFolderIds, setSelectedFolderIds] = useState<string[]>([]);
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);

  const [isCreateBucketOpen, setIsCreateBucketOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [isStorageSummaryOpen, setIsStorageSummaryOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<RenameTarget>(null);
  const [moveTargets, setMoveTargets] = useState<MoveTargets | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const [previewFile, setPreviewFile] = useState<FileObject | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const dragDepthRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = createUniqueId('toast');
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Clear selection on directory, filter, or scope change
  useEffect(() => {
    setSelectedFolderIds([]);
    setSelectedFileIds([]);
  }, [activeBucketId, currentFolderId, typeFilter, searchScope]);

  // Subscribe to Supabase Auth session and validate that user still exists in auth.users
  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    const client = supabase;
    let mounted = true;

    client.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        const currentSession = data.session ?? null;
        if (currentSession) {
          const { data: userData, error: userErr } = await client.auth.getUser();
          if (!mounted) return;
          if (userErr || !userData.user) {
            await client.auth.signOut();
            if (!mounted) return;
            setSession(null);
            setAuthLoading(false);
            return;
          }
        }
        setSession(currentSession);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load persisted metadata + seed demo into Supabase Storage & Postgres on sign-in
  useEffect(() => {
    if (!session) {
      setMetadata(null);
      setStorageLoadError(null);
      setStorageErrorDetail(null);
      return;
    }

    let mounted = true;
    setStorageLoadError(null);
    setStorageErrorDetail(null);

    initializeStorage(session.user.id)
      .then((initial) => {
        if (!mounted) return;
        setMetadata(initial);
        setActiveBucketId((prev) =>
          prev && initial.buckets.some((b) => b.id === prev)
            ? prev
            : initial.buckets[0]?.id ?? ''
        );
      })
      .catch(async (err) => {
        if (!mounted) return;
        const errObj = err as { code?: string; message?: string } | null;
        const code = errObj?.code ?? '';
        const detail = [code, errObj?.message].filter(Boolean).join(': ');

        // If FK violation (23503) occurred, check whether cached JWT user was deleted from auth.users
        if (code === '23503' && supabase) {
          const { data: userData, error: userErr } = await supabase.auth.getUser();
          if (!mounted) return;
          if (userErr || !userData.user) {
            await supabase.auth.signOut();
            if (!mounted) return;
            clearBlobCache();
            setSession(null);
            pushToast(
              'info',
              'Sesi akun kedaluwarsa',
              'Akun tidak lagi ditemukan di Supabase Auth. Silakan daftar atau masuk kembali.'
            );
            return;
          }
          setStorageErrorDetail(detail || null);
          setStorageLoadError('schema-missing');
          return;
        }

        setStorageErrorDetail(detail || null);
        if (isSchemaMissingError(err)) {
          setStorageLoadError('schema-missing');
        } else {
          setStorageLoadError('load-failed');
          pushToast(
            'error',
            'Gagal memuat data Supabase',
            'Periksa koneksi internet dan kebijakan akses project Supabase Anda.'
          );
        }
      });

    return () => {
      mounted = false;
    };
  }, [pushToast, reloadNonce, session]);

  const activeBucket = useMemo(() => {
    if (!metadata) return null;
    return metadata.buckets.find((b) => b.id === activeBucketId) ?? null;
  }, [metadata, activeBucketId]);

  const statsByBucket = useMemo(() => {
    const map: Record<string, BucketStats> = {};
    if (!metadata) return map;
    for (const b of metadata.buckets) {
      map[b.id] = { itemCount: 0, folderCount: 0, fileCount: 0, totalSize: 0 };
    }
    for (const fld of metadata.folders) {
      const entry = map[fld.bucketId];
      if (entry) {
        entry.folderCount += 1;
        entry.itemCount += 1;
      }
    }
    for (const fl of metadata.files) {
      const entry = map[fl.bucketId];
      if (entry) {
        entry.fileCount += 1;
        entry.itemCount += 1;
        entry.totalSize += fl.size;
      }
    }
    return map;
  }, [metadata]);

  const totalStorageBytes = useMemo(() => {
    if (!metadata) return 0;
    return metadata.files.reduce((sum, f) => sum + f.size, 0);
  }, [metadata]);

  const totalObjectCount = useMemo(() => {
    if (!metadata) return 0;
    return metadata.folders.length + metadata.files.length;
  }, [metadata]);

  // Global folder path lookup map (across all buckets)
  const globalFolderPathMap = useMemo(() => {
    if (!metadata) return new Map<string, string>();
    const byId = new Map<string, FolderNode>();
    for (const fld of metadata.folders) {
      byId.set(fld.id, fld);
    }
    const pathMap = new Map<string, string>();
    const resolvePath = (folderId: string, seen = new Set<string>()): string => {
      if (pathMap.has(folderId)) return pathMap.get(folderId)!;
      if (seen.has(folderId)) return '';
      seen.add(folderId);
      const node = byId.get(folderId);
      if (!node) return '';
      const parentPath = node.parentId ? resolvePath(node.parentId, seen) : '';
      const full = parentPath ? `${parentPath} / ${node.name}` : node.name;
      pathMap.set(folderId, full);
      return full;
    };
    for (const fld of metadata.folders) {
      resolvePath(fld.id);
    }
    return pathMap;
  }, [metadata]);

  const activeBucketFolders = useMemo(() => {
    if (!metadata || !activeBucket) return [];
    return metadata.folders.filter((f) => f.bucketId === activeBucket.id);
  }, [metadata, activeBucket]);

  const activeBucketFiles = useMemo(() => {
    if (!metadata || !activeBucket) return [];
    return metadata.files.filter((f) => f.bucketId === activeBucket.id);
  }, [metadata, activeBucket]);

  // Breadcrumb trail for currentFolderId
  const breadcrumbs = useMemo(() => {
    if (!currentFolderId) return [];
    const byId = new Map(activeBucketFolders.map((f) => [f.id, f]));
    const chain: FolderNode[] = [];
    let cursor: string | null = currentFolderId;
    const guard = new Set<string>();
    while (cursor && !guard.has(cursor)) {
      guard.add(cursor);
      const node = byId.get(cursor);
      if (!node) break;
      chain.unshift(node);
      cursor = node.parentId;
    }
    return chain;
  }, [activeBucketFolders, currentFolderId]);

  const unfilteredCurrentFolders = useMemo(() => {
    return activeBucketFolders.filter((f) => f.parentId === currentFolderId);
  }, [activeBucketFolders, currentFolderId]);

  const unfilteredCurrentFiles = useMemo(() => {
    return activeBucketFiles.filter((f) => f.folderId === currentFolderId);
  }, [activeBucketFiles, currentFolderId]);

  // Filtered and sorted folders/files for active directory
  const currentFolders = useMemo(() => {
    if (typeFilter !== 'all' && typeFilter !== 'folder') return [];
    const list = [...unfilteredCurrentFolders];
    list.sort((a, b) => {
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [unfilteredCurrentFolders, typeFilter, sortBy]);

  const isCrossFolderFilter =
    typeFilter === 'pdf' ||
    typeFilter === 'office' ||
    typeFilter === 'image' ||
    typeFilter === 'text';

  const currentFiles = useMemo(() => {
    if (typeFilter === 'folder') return [];

    let sourceFiles = unfilteredCurrentFiles;
    if (isCrossFolderFilter) {
      if (searchScope === 'global') {
        sourceFiles = metadata?.files ?? [];
      } else if (currentFolderId === null) {
        sourceFiles = activeBucketFiles;
      } else {
        const descendantIds = new Set(
          collectDescendantFolderIds(currentFolderId, activeBucketFolders)
        );
        sourceFiles = activeBucketFiles.filter(
          (f) => f.folderId !== null && descendantIds.has(f.folderId)
        );
      }
    }

    const filtered =
      typeFilter === 'all'
        ? sourceFiles
        : sourceFiles.filter(
            (f) =>
              getFileCategory(f.extension || getFileExtension(f.name)) ===
              typeFilter
          );

    const list = [...filtered];
    list.sort((a, b) => {
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'size-desc') return b.size - a.size;
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [
    typeFilter,
    isCrossFolderFilter,
    searchScope,
    metadata,
    currentFolderId,
    activeBucketFolders,
    activeBucketFiles,
    unfilteredCurrentFiles,
    sortBy,
  ]);

  const fileLocationMap = useMemo(() => {
    const map: Record<string, FileLocationMeta> = {};
    if (!isCrossFolderFilter || !metadata) return map;
    const bucketMap = new Map(metadata.buckets.map((b) => [b.id, b]));
    for (const fl of currentFiles) {
      const b = bucketMap.get(fl.bucketId);
      if (!b) continue;
      const folderPath = fl.folderId
        ? globalFolderPathMap.get(fl.folderId) || ''
        : '';
      map[fl.id] = {
        bucketId: b.id,
        bucketName: b.name,
        relativePath: folderPath ? `${b.name} / ${folderPath}` : `${b.name} (Root)`,
      };
    }
    return map;
  }, [isCrossFolderFilter, metadata, currentFiles, globalFolderPathMap]);

  // Cross-folder real-time search (active bucket OR all buckets)
  const searchResults = useMemo<SearchMatchItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !metadata) return [];

    const bucketMap = new Map(metadata.buckets.map((b) => [b.id, b]));
    const targetFolders =
      searchScope === 'global' ? metadata.folders : activeBucketFolders;
    const targetFiles =
      searchScope === 'global' ? metadata.files : activeBucketFiles;

    const matches: SearchMatchItem[] = [];

    for (const fld of targetFolders) {
      if (fld.name.toLowerCase().includes(q)) {
        const b = bucketMap.get(fld.bucketId);
        if (!b) continue;
        const parentPath = fld.parentId
          ? globalFolderPathMap.get(fld.parentId) || ''
          : '';
        matches.push({
          kind: 'folder',
          item: fld,
          bucketId: b.id,
          bucketName: b.name,
          relativePath: parentPath ? `${b.name} / ${parentPath}` : b.name,
        });
      }
    }

    for (const fl of targetFiles) {
      if (fl.name.toLowerCase().includes(q)) {
        const b = bucketMap.get(fl.bucketId);
        if (!b) continue;
        const folderPath = fl.folderId
          ? globalFolderPathMap.get(fl.folderId) || ''
          : '';
        matches.push({
          kind: 'file',
          item: fl,
          bucketId: b.id,
          bucketName: b.name,
          relativePath: folderPath ? `${b.name} / ${folderPath}` : `${b.name} (Root)`,
        });
      }
    }

    return matches;
  }, [
    searchQuery,
    searchScope,
    metadata,
    activeBucketFolders,
    activeBucketFiles,
    globalFolderPathMap,
  ]);

  const currentPathLabel = useMemo(() => {
    if (!activeBucket) return '';
    if (!currentFolderId) return activeBucket.name;
    const subPath = globalFolderPathMap.get(currentFolderId);
    return subPath ? `${activeBucket.name} / ${subPath}` : activeBucket.name;
  }, [activeBucket, currentFolderId, globalFolderPathMap]);

  const handleSelectBucket = (bucketId: string) => {
    setActiveBucketId(bucketId);
    setCurrentFolderId(null);
    setSearchQuery('');
  };

  const handleNavigateFolder = (folderId: string | null, bucketId?: string) => {
    if (bucketId && bucketId !== activeBucketId) {
      setActiveBucketId(bucketId);
    }
    setCurrentFolderId(folderId);
    setSearchQuery('');
  };

  const handleJumpToFileLocation = (folderId: string | null, bucketId: string) => {
    handleNavigateFolder(folderId, bucketId);
    setTypeFilter('all');
  };

  const handleToggleBucketAccess = async () => {
    if (!activeBucket || !session) return;
    const nextLevel =
      activeBucket.accessLevel === 'public-read' ? 'private' : 'public-read';
    try {
      await updateBucketAccessRecord(session.user.id, activeBucket.id, nextLevel);
      setMetadata((prev) =>
        prev
          ? {
              ...prev,
              buckets: prev.buckets.map((b) =>
                b.id === activeBucket.id ? { ...b, accessLevel: nextLevel } : b
              ),
            }
          : prev
      );
      pushToast(
        'info',
        `Kebijakan akses "${activeBucket.name}" diperbarui`,
        nextLevel === 'public-read'
          ? 'Mode Akses Publik Baca aktif.'
          : 'Mode Akses Privat Institusi aktif.'
      );
    } catch {
      pushToast('error', 'Gagal memperbarui kebijakan akses bucket');
    }
  };

  const handleCreateBucket = async (name: string, description: string) => {
    if (!session) return;
    const newBucket: Bucket = {
      id: createUniqueId('b'),
      name,
      description,
      createdAt: new Date().toISOString(),
      accessLevel: 'private',
    };
    try {
      await createBucketRecord(session.user.id, newBucket);
      setMetadata((prev) =>
        prev
          ? {
              ...prev,
              buckets: [...prev.buckets, newBucket],
            }
          : prev
      );
      setActiveBucketId(newBucket.id);
      setCurrentFolderId(null);
      setSearchQuery('');
      pushToast(
        'success',
        `Bucket "${name}" dibuat`,
        'Tersimpan di PostgreSQL & siap digunakan.'
      );
    } catch {
      pushToast('error', `Gagal membuat bucket "${name}"`);
    }
  };

  const handleCreateFolder = async (name: string) => {
    if (!activeBucket || !session) return;
    const newFolder: FolderNode = {
      id: createUniqueId('fld'),
      bucketId: activeBucket.id,
      parentId: currentFolderId,
      name,
      createdAt: new Date().toISOString(),
    };
    try {
      await createFolderRecord(session.user.id, newFolder);
      setMetadata((prev) =>
        prev
          ? {
              ...prev,
              folders: [...prev.folders, newFolder],
            }
          : prev
      );
      pushToast('success', `Folder "${name}" dibuat`);
    } catch (err) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : undefined;
      pushToast('error', `Gagal membuat folder "${name}"`, msg);
    }
  };

  const handleQuickFolderAction = async (
    folderName: string,
    existingFolder?: FolderNode
  ) => {
    if (existingFolder) {
      handleNavigateFolder(
        existingFolder.id === currentFolderId ? null : existingFolder.id
      );
      return;
    }
    if (!activeBucket || !session) return;
    const newFolder: FolderNode = {
      id: createUniqueId('fld'),
      bucketId: activeBucket.id,
      parentId: null,
      name: folderName,
      createdAt: new Date().toISOString(),
    };
    try {
      await createFolderRecord(session.user.id, newFolder);
      setMetadata((prev) =>
        prev
          ? {
              ...prev,
              folders: [...prev.folders, newFolder],
            }
          : prev
      );
      handleNavigateFolder(newFolder.id);
      pushToast('success', `Folder akademik "${folderName}" ditambahkan`);
    } catch (err) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : undefined;
      pushToast('error', `Gagal membuat folder "${folderName}"`, msg);
    }
  };

  const handleUploadFiles = useCallback(
    async (fileList: FileList | File[]) => {
      if (!activeBucket || !metadata || !session) return;
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      const existingNames = new Set(
        metadata.files
          .filter(
            (f) =>
              f.bucketId === activeBucket.id && f.folderId === currentFolderId
          )
          .map((f) => f.name.toLowerCase())
      );

      const newEntries: FileObject[] = [];

      try {
        for (const rawFile of incoming) {
          let finalName = rawFile.name;
          if (existingNames.has(finalName.toLowerCase())) {
            const dotIndex = finalName.lastIndexOf('.');
            const base = dotIndex > 0 ? finalName.slice(0, dotIndex) : finalName;
            const extPart = dotIndex > 0 ? finalName.slice(dotIndex) : '';
            let counter = 1;
            while (
              existingNames.has(`${base} (${counter})${extPart}`.toLowerCase())
            ) {
              counter += 1;
            }
            finalName = `${base} (${counter})${extPart}`;
          }
          existingNames.add(finalName.toLowerCase());

          const fileId = createUniqueId('file');
          const mimeType = inferMimeType(finalName, rawFile.type);

          const saved = await uploadFileRecord(
            session.user.id,
            {
              id: fileId,
              bucketId: activeBucket.id,
              folderId: currentFolderId,
              name: finalName,
              mimeType,
              size: rawFile.size,
              extension: getFileExtension(finalName),
              createdAt: new Date().toISOString(),
            },
            rawFile
          );

          newEntries.push(saved);
        }

        setMetadata((prev) =>
          prev
            ? {
                ...prev,
                files: [...prev.files, ...newEntries],
              }
            : prev
        );

        pushToast(
          'success',
          `${newEntries.length} berkas berhasil diunggah`,
          `Tersimpan di Supabase Storage (${currentPathLabel})`
        );
      } catch {
        pushToast(
          'error',
          'Gagal mengunggah berkas',
          'Pastikan bucket Storage "edubucket-files" dan kebijakan RLS telah aktif.'
        );
      }
    },
    [
      activeBucket,
      currentFolderId,
      currentPathLabel,
      metadata,
      pushToast,
      session,
    ]
  );

  const handleDownloadFile = useCallback(
    async (file: FileObject) => {
      try {
        const blob = await getBlob(file);
        if (!blob) {
          pushToast(
            'error',
            'Berkas tidak ditemukan',
            'Data biner tidak tersedia di Supabase Storage.'
          );
          return;
        }
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = file.name;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {
        pushToast('error', 'Gagal mengunduh berkas');
      }
    },
    [pushToast]
  );

  const handleCopyFileUri = useCallback(
    async (file: FileObject, overrideBucketName?: string) => {
      if (!metadata) return;
      const bucketName =
        overrideBucketName ||
        metadata.buckets.find((b) => b.id === file.bucketId)?.name ||
        'bucket';
      const folderPath = file.folderId
        ? globalFolderPathMap.get(file.folderId)
        : '';
      const uri = buildObjectUri(bucketName, folderPath, file.name);
      try {
        await navigator.clipboard.writeText(uri);
        pushToast('success', 'URI objek disalin', uri);
      } catch {
        pushToast('info', 'URI Objek', uri);
      }
    },
    [globalFolderPathMap, metadata, pushToast]
  );

  const handleRenameObject = async (newName: string) => {
    if (!renameTarget || !session) return;
    if (renameTarget.kind === 'folder') {
      const targetId = renameTarget.folder.id;
      try {
        await renameFolderRecord(session.user.id, targetId, newName);
        setMetadata((prev) =>
          prev
            ? {
                ...prev,
                folders: prev.folders.map((f) =>
                  f.id === targetId ? { ...f, name: newName } : f
                ),
              }
            : prev
        );
        pushToast('success', `Folder diubah menjadi "${newName}"`);
      } catch {
        pushToast('error', 'Gagal mengubah nama folder');
      }
    } else {
      const targetId = renameTarget.file.id;
      const newExt = getFileExtension(newName);
      const newMime = inferMimeType(newName, renameTarget.file.mimeType);
      try {
        await renameFileRecord(session.user.id, targetId, newName, newExt, newMime);
        setMetadata((prev) =>
          prev
            ? {
                ...prev,
                files: prev.files.map((f) =>
                  f.id === targetId
                    ? { ...f, name: newName, extension: newExt, mimeType: newMime }
                    : f
                ),
              }
            : prev
        );
        if (previewFile?.id === targetId) {
          setPreviewFile((prev) =>
            prev
              ? { ...prev, name: newName, extension: newExt, mimeType: newMime }
              : null
          );
        }
        pushToast('success', `Berkas diubah menjadi "${newName}"`);
      } catch {
        pushToast('error', 'Gagal mengubah nama berkas');
      }
    }
  };

  const handleMoveObjects = async (
    targetBucketId: string,
    targetFolderId: string | null
  ) => {
    if (!moveTargets || !metadata || !session) return;

    const topFolderSet = new Set(moveTargets.folderIds);
    const directFileSet = new Set(moveTargets.fileIds);

    // Collect all descendant folder IDs so nested items update bucketId if moved across buckets
    const allAffectedFolderIds = new Set<string>();
    for (const fid of moveTargets.folderIds) {
      for (const descId of collectDescendantFolderIds(fid, metadata.folders)) {
        allAffectedFolderIds.add(descId);
      }
    }

    const descendantOnlyFolderIds = Array.from(allAffectedFolderIds).filter(
      (id) => !topFolderSet.has(id)
    );
    const descendantFolderFileIds = metadata.files
      .filter(
        (fl) =>
          !directFileSet.has(fl.id) &&
          Boolean(fl.folderId && allAffectedFolderIds.has(fl.folderId))
      )
      .map((fl) => fl.id);

    try {
      await moveRecords(session.user.id, {
        topFolderIds: moveTargets.folderIds,
        descendantOnlyFolderIds,
        directFileIds: moveTargets.fileIds,
        descendantFolderFileIds,
        targetBucketId,
        targetFolderId,
      });

      setMetadata((prev) =>
        prev
          ? {
              ...prev,
              folders: prev.folders.map((fld) => {
                if (topFolderSet.has(fld.id)) {
                  return {
                    ...fld,
                    bucketId: targetBucketId,
                    parentId: targetFolderId,
                  };
                }
                if (allAffectedFolderIds.has(fld.id)) {
                  return {
                    ...fld,
                    bucketId: targetBucketId,
                  };
                }
                return fld;
              }),
              files: prev.files.map((fl) => {
                if (directFileSet.has(fl.id)) {
                  return {
                    ...fl,
                    bucketId: targetBucketId,
                    folderId: targetFolderId,
                  };
                }
                if (fl.folderId && allAffectedFolderIds.has(fl.folderId)) {
                  return {
                    ...fl,
                    bucketId: targetBucketId,
                  };
                }
                return fl;
              }),
            }
          : prev
      );

      setSelectedFolderIds([]);
      setSelectedFileIds([]);

      const targetBucketName =
        metadata.buckets.find((b) => b.id === targetBucketId)?.name ?? 'bucket';
      const targetFolderPath = targetFolderId
        ? globalFolderPathMap.get(targetFolderId)
        : '';
      pushToast(
        'success',
        'Objek berhasil dipindahkan',
        `Tujuan: ${targetBucketName}${targetFolderPath ? ` / ${targetFolderPath}` : ''}`
      );
    } catch {
      pushToast('error', 'Gagal memindahkan objek');
    }
  };

  const handleExportManifest = () => {
    if (!metadata) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      institution:
        'Universitas Pamulang — Fakultas Ilmu Komputer — Prodi Sistem Informasi S-1',
      summary: {
        totalBuckets: metadata.buckets.length,
        totalFolders: metadata.folders.length,
        totalFiles: metadata.files.length,
        totalBytes: totalStorageBytes,
      },
      buckets: metadata.buckets,
      folders: metadata.folders,
      files: metadata.files,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `edubucket-manifest-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast('success', 'Manifest JSON berhasil diunduh');
  };

  const handleExecuteConfirm = async () => {
    if (!confirmState || !metadata || !session) return;

    try {
      if (confirmState.kind === 'bucket') {
        const targetId = confirmState.bucket.id;
        const targetName = confirmState.bucket.name;
        const storagePathsToDelete = metadata.files
          .filter((f) => f.bucketId === targetId && Boolean(f.storagePath))
          .map((f) => f.storagePath as string);

        await deleteBucketRecord(session.user.id, targetId, storagePathsToDelete);

        const remainingBuckets = metadata.buckets.filter((b) => b.id !== targetId);
        setMetadata((prev) =>
          prev
            ? {
                ...prev,
                buckets: prev.buckets.filter((b) => b.id !== targetId),
                folders: prev.folders.filter((fld) => fld.bucketId !== targetId),
                files: prev.files.filter((fl) => fl.bucketId !== targetId),
              }
            : prev
        );

        if (activeBucketId === targetId) {
          setActiveBucketId(remainingBuckets[0]?.id ?? '');
          setCurrentFolderId(null);
          setSearchQuery('');
        }
        pushToast('info', `Bucket "${targetName}" dihapus`);
      } else if (confirmState.kind === 'folder') {
        const folderIdsToDelete = collectDescendantFolderIds(
          confirmState.folder.id,
          metadata.folders
        );
        const idSet = new Set(folderIdsToDelete);
        const storagePathsToDelete = metadata.files
          .filter((f) => f.folderId && idSet.has(f.folderId) && Boolean(f.storagePath))
          .map((f) => f.storagePath as string);

        await deleteFolderTreeRecords(
          session.user.id,
          folderIdsToDelete,
          storagePathsToDelete
        );

        setMetadata((prev) =>
          prev
            ? {
                ...prev,
                folders: prev.folders.filter((fld) => !idSet.has(fld.id)),
                files: prev.files.filter((fl) => !fl.folderId || !idSet.has(fl.folderId)),
              }
            : prev
        );

        if (currentFolderId && idSet.has(currentFolderId)) {
          setCurrentFolderId(confirmState.folder.parentId);
        }
        pushToast('info', `Folder "${confirmState.folder.name}" dihapus`);
      } else if (confirmState.kind === 'file') {
        const targetFile = confirmState.file;
        await deleteFileRecords(
          session.user.id,
          [targetFile.id],
          targetFile.storagePath ? [targetFile.storagePath] : []
        );
        setMetadata((prev) =>
          prev
            ? {
                ...prev,
                files: prev.files.filter((f) => f.id !== targetFile.id),
              }
            : prev
        );
        if (previewFile?.id === targetFile.id) {
          setPreviewFile(null);
        }
        pushToast('info', `Berkas "${targetFile.name}" dihapus`);
      } else if (confirmState.kind === 'bulk-delete') {
        const allFolderIds = new Set<string>();
        for (const fid of confirmState.folderIds) {
          for (const desc of collectDescendantFolderIds(fid, metadata.folders)) {
            allFolderIds.add(desc);
          }
        }
        const directFiles = new Set(confirmState.fileIds);
        const affectedFiles = metadata.files.filter(
          (f) =>
            directFiles.has(f.id) || (f.folderId && allFolderIds.has(f.folderId))
        );
        const fileDeleteSet = new Set(affectedFiles.map((f) => f.id));
        const storagePathsToDelete = affectedFiles
          .map((f) => f.storagePath)
          .filter((p): p is string => Boolean(p));

        await deleteFileRecords(
          session.user.id,
          Array.from(fileDeleteSet),
          storagePathsToDelete
        );
        await deleteFolderTreeRecords(
          session.user.id,
          Array.from(allFolderIds),
          []
        );

        setMetadata((prev) =>
          prev
            ? {
                ...prev,
                folders: prev.folders.filter((fld) => !allFolderIds.has(fld.id)),
                files: prev.files.filter((fl) => !fileDeleteSet.has(fl.id)),
              }
            : prev
        );

        setSelectedFolderIds([]);
        setSelectedFileIds([]);
        pushToast(
          'info',
          `${confirmState.folderIds.length + confirmState.fileIds.length} objek terpilih dihapus`
        );
      } else if (confirmState.kind === 'reset') {
        const fresh = await resetStorageToDemo(session.user.id);
        setMetadata(fresh);
        setActiveBucketId(fresh.buckets[0]?.id ?? '');
        setCurrentFolderId(null);
        setSearchQuery('');
        setTypeFilter('all');
        setPreviewFile(null);
        pushToast(
          'success',
          'Penyimpanan direset ke data demo awal',
          '5 bucket akademik beserta contoh folder dan berkas telah dipulihkan di Supabase.'
        );
      }
    } catch {
      pushToast('error', 'Operasi gagal dijalankan pada Supabase');
    }

    setConfirmState(null);
  };

  // Selection helpers
  const toggleSelectFolder = (folderId: string) => {
    setSelectedFolderIds((prev) =>
      prev.includes(folderId)
        ? prev.filter((id) => id !== folderId)
        : [...prev, folderId]
    );
  };

  const toggleSelectFile = (fileId: string) => {
    setSelectedFileIds((prev) =>
      prev.includes(fileId)
        ? prev.filter((id) => id !== fileId)
        : [...prev, fileId]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleFolderIds = currentFolders.map((f) => f.id);
    const visibleFileIds = currentFiles.map((f) => f.id);
    const allSelected =
      visibleFolderIds.every((id) => selectedFolderIds.includes(id)) &&
      visibleFileIds.every((id) => selectedFileIds.includes(id));

    if (allSelected) {
      setSelectedFolderIds([]);
      setSelectedFileIds([]);
    } else {
      setSelectedFolderIds(visibleFolderIds);
      setSelectedFileIds(visibleFileIds);
    }
  };

  // Drag & Drop handlers on the workspace panel
  const handleDragEnter = (e: React.DragEvent) => {
    if (!activeBucket) return;
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDraggingFiles(true);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!activeBucket) return;
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!activeBucket) return;
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDraggingFiles(false);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!activeBucket) return;
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingFiles(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleUploadFiles(e.dataTransfer.files);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    clearBlobCache();
    setSession(null);
    setMetadata(null);
    setActiveBucketId('');
    setCurrentFolderId(null);
    setStorageLoadError(null);
    setPreviewFile(null);
    setIsMobileSidebarOpen(false);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-xs font-medium text-slate-600">
        Memeriksa sesi autentikasi Supabase...
      </div>
    );
  }

  if (!isSupabaseConfigured || !session) {
    return <AuthGate />;
  }

  const handleCopySchemaSql = async () => {
    try {
      await navigator.clipboard.writeText(schemaSql);
      setCopiedSchema(true);
      window.setTimeout(() => setCopiedSchema(false), 2500);
    } catch {
      setShowSchemaPreview(true);
    }
  };

  if (storageLoadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
        <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Database className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-base font-semibold text-slate-900">
                {storageLoadError === 'schema-missing'
                  ? 'Skema Tabel atau Hak Akses Supabase Belum Lengkap'
                  : 'Gagal Menghubungkan ke Database Supabase'}
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {storageLoadError === 'schema-missing'
                  ? 'Autentikasi berhasil, namun tabel PostgreSQL (buckets, folders, files), hak akses GRANT/RLS untuk pengguna terautentikasi, atau bucket Storage "edubucket-files" belum aktif. Salin skrip SQL di bawah, jalankan di Supabase Dashboard -> SQL Editor -> New Query, lalu klik Coba Muat Ulang.'
                  : 'Terjadi kendala saat mengambil data bucket dari Supabase PostgreSQL. Periksa koneksi jaringan atau jalankan ulang skema SQL pada project Supabase Anda.'}
              </p>

              {storageErrorDetail && (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 font-mono text-[11px] text-amber-900 break-words">
                  Detail: {storageErrorDetail}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopySchemaSql()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  {copiedSchema ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedSchema ? 'Skema SQL Disalin' : 'Salin Skema SQL'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSchemaPreview((prev) => !prev)}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {showSchemaPreview ? 'Sembunyikan SQL' : 'Lihat SQL'}
                </button>
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Coba Muat Ulang</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Keluar
                </button>
              </div>

              {showSchemaPreview && (
                <pre className="mt-4 max-h-72 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3.5 font-mono text-[11px] leading-relaxed text-slate-100">
                  {schemaSql}
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!metadata) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-xs font-medium text-slate-600">
        Mempersiapkan bucket & data demo di Supabase Storage...
      </div>
    );
  }

  const activeStats = activeBucket
    ? statsByBucket[activeBucket.id] ?? {
        itemCount: 0,
        folderCount: 0,
        fileCount: 0,
        totalSize: 0,
      }
    : { itemCount: 0, folderCount: 0, fileCount: 0, totalSize: 0 };

  const excludedMoveFolderIds = (() => {
    if (!moveTargets) return [];
    const excluded = new Set<string>();
    for (const fid of moveTargets.folderIds) {
      for (const desc of collectDescendantFolderIds(fid, metadata.folders)) {
        excluded.add(desc);
      }
    }
    return Array.from(excluded);
  })();

  const renameSiblingNames = (() => {
    if (!renameTarget) return [];
    if (renameTarget.kind === 'folder') {
      return metadata.folders
        .filter(
          (f) =>
            f.bucketId === renameTarget.folder.bucketId &&
            f.parentId === renameTarget.folder.parentId &&
            f.id !== renameTarget.folder.id
        )
        .map((f) => f.name);
    }
    return metadata.files
      .filter(
        (f) =>
          f.bucketId === renameTarget.file.bucketId &&
          f.folderId === renameTarget.file.folderId &&
          f.id !== renameTarget.file.id
      )
      .map((f) => f.name);
  })();

  const confirmDialogConfig = (() => {
    if (!confirmState) return null;
    if (confirmState.kind === 'bucket') {
      const bStats = statsByBucket[confirmState.bucket.id];
      return {
        title: `Hapus bucket "${confirmState.bucket.name}"?`,
        description: `Tindakan ini akan menghapus bucket beserta seluruh ${bStats?.folderCount ?? 0} folder dan ${bStats?.fileCount ?? 0} berkas di dalamnya secara permanen.`,
        confirmLabel: 'Ya, Hapus Bucket',
      };
    }
    if (confirmState.kind === 'folder') {
      return {
        title: `Hapus folder "${confirmState.folder.name}"?`,
        description:
          'Seluruh sub-folder dan berkas di dalam folder ini akan ikut dihapus permanen dari database dan Supabase Storage.',
        confirmLabel: 'Ya, Hapus Folder',
      };
    }
    if (confirmState.kind === 'file') {
      return {
        title: `Hapus berkas "${confirmState.file.name}"?`,
        description:
          'Berkas akan dihapus permanen dari Supabase Storage dan kapasitas bucket diperbarui.',
        confirmLabel: 'Ya, Hapus Berkas',
      };
    }
    if (confirmState.kind === 'bulk-delete') {
      const total = confirmState.folderIds.length + confirmState.fileIds.length;
      return {
        title: `Hapus ${total} objek terpilih?`,
        description:
          'Seluruh folder, sub-folder, dan berkas yang dipilih akan dihapus permanen dari database dan Supabase Storage.',
        confirmLabel: `Hapus ${total} Objek`,
      };
    }
    return {
      title: 'Reset seluruh penyimpanan ke data demo awal?',
      description:
        'Semua bucket, folder, dan berkas unggahan akun Anda saat ini akan diganti kembali dengan 5 bucket standar institusi beserta berkas contoh.',
      confirmLabel: 'Reset Data Demo',
    };
  })();

  const previewBucket = previewFile
    ? metadata.buckets.find((b) => b.id === previewFile.bucketId) ?? activeBucket
    : activeBucket;

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Hidden Multi-File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif,.svg,.txt,.csv,.md,.json"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleUploadFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Left Sidebar: Bucket Navigation */}
      <BucketSidebar
        buckets={metadata.buckets}
        activeBucketId={activeBucketId}
        statsByBucket={statsByBucket}
        totalStorageBytes={totalStorageBytes}
        totalObjectCount={totalObjectCount}
        userEmail={session.user.email ?? 'Pengguna'}
        userName={
          typeof session.user.user_metadata?.full_name === 'string'
            ? session.user.user_metadata.full_name
            : undefined
        }
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onSelectBucket={handleSelectBucket}
        onOpenCreateBucket={() => setIsCreateBucketOpen(true)}
        onRequestDeleteBucket={(bucket) =>
          setConfirmState({ kind: 'bucket', bucket })
        }
        onRequestResetDemo={() => setConfirmState({ kind: 'reset' })}
        onOpenStorageSummary={() => setIsStorageSummaryOpen(true)}
        onSignOut={() => void handleSignOut()}
      />

      {/* Right Workspace Panel */}
      <main
        className="relative flex min-w-0 flex-1 flex-col"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <WorkspaceHeader
          activeBucket={activeBucket}
          breadcrumbs={breadcrumbs}
          searchQuery={searchQuery}
          searchScope={searchScope}
          typeFilter={typeFilter}
          sortBy={sortBy}
          viewMode={viewMode}
          folderCount={activeStats.folderCount}
          fileCount={activeStats.fileCount}
          bucketTotalSize={activeStats.totalSize}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onNavigateFolder={(fid) => handleNavigateFolder(fid)}
          onSearchChange={setSearchQuery}
          onSearchScopeChange={setSearchScope}
          onTypeFilterChange={setTypeFilter}
          onSortChange={setSortBy}
          onViewModeChange={setViewMode}
          onToggleBucketAccess={handleToggleBucketAccess}
          onOpenCreateFolder={() => setIsCreateFolderOpen(true)}
          onTriggerUploadClick={() => fileInputRef.current?.click()}
        />

        {/* Drag & Drop Full-Workspace Overlay */}
        {isDraggingFiles && activeBucket && (
          <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-[#2563EB]/10 backdrop-blur-[1px] md:left-[276px]">
            <div className="rounded-xl border-2 border-dashed border-[#2563EB] bg-white px-8 py-6 text-center shadow-lg">
              <UploadCloud className="mx-auto h-9 w-9 text-[#2563EB]" />
              <p className="mt-2 font-display text-sm font-semibold text-slate-900">
                Lepaskan berkas untuk mengunggah
              </p>
              <p className="mt-1 font-mono text-xs text-[#2563EB]">
                Tujuan: {currentPathLabel}
              </p>
            </div>
          </div>
        )}

        {/* Main Directory Content */}
        <div className="mx-auto w-full max-w-6xl flex-1 space-y-4 px-4 py-5 sm:px-6">
          {!activeBucket ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                <Database className="h-6 w-6" />
              </div>
              <h1 className="mt-4 font-display text-base font-semibold text-slate-900">
                Belum ada bucket terpilih
              </h1>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                Buat bucket baru untuk mulai menyusun folder akademik dan mengunggah dokumen institusi.
              </p>
              <button
                type="button"
                onClick={() => setIsCreateBucketOpen(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Buat Bucket Pertama</span>
              </button>
            </div>
          ) : (
            <>
              {!searchQuery.trim() && (
                <QuickFolderBar
                  activeBucketName={activeBucket.name}
                  bucketFolders={activeBucketFolders}
                  currentFolderId={currentFolderId}
                  onQuickCreateOrOpen={handleQuickFolderAction}
                />
              )}

              {!searchQuery.trim() && (
                <DropUploadZone
                  targetLabel={currentPathLabel}
                  isDraggingOver={isDraggingFiles}
                  onTriggerFilePicker={() => fileInputRef.current?.click()}
                />
              )}

              {searchQuery.trim() || viewMode === 'table' ? (
                <ObjectTable
                  folders={currentFolders}
                  files={currentFiles}
                  totalUnfilteredCount={
                    unfilteredCurrentFolders.length + unfilteredCurrentFiles.length
                  }
                  typeFilter={typeFilter}
                  searchQuery={searchQuery}
                  searchScope={searchScope}
                  searchResults={searchResults}
                  isCrossFolderFilter={isCrossFolderFilter}
                  fileLocationMap={fileLocationMap}
                  selectedFolderIds={selectedFolderIds}
                  selectedFileIds={selectedFileIds}
                  onToggleSelectFolder={toggleSelectFolder}
                  onToggleSelectFile={toggleSelectFile}
                  onToggleSelectAllVisible={toggleSelectAllVisible}
                  onClearSelection={() => {
                    setSelectedFolderIds([]);
                    setSelectedFileIds([]);
                  }}
                  onRequestBulkMove={() =>
                    setMoveTargets({
                      folderIds: selectedFolderIds,
                      fileIds: selectedFileIds,
                      label: `${selectedFolderIds.length + selectedFileIds.length} objek terpilih`,
                    })
                  }
                  onRequestBulkDelete={() =>
                    setConfirmState({
                      kind: 'bulk-delete',
                      folderIds: selectedFolderIds,
                      fileIds: selectedFileIds,
                    })
                  }
                  onOpenFolder={(folderId, bucketId) =>
                    handleNavigateFolder(folderId, bucketId)
                  }
                  onJumpToSearchFolder={(folderId, bucketId) =>
                    handleNavigateFolder(folderId, bucketId)
                  }
                  onJumpToFileLocation={handleJumpToFileLocation}
                  onSwitchToGlobalScope={() => setSearchScope('global')}
                  onPreviewFile={(file) => setPreviewFile(file)}
                  onDownloadFile={(file) => void handleDownloadFile(file)}
                  onCopyFileUri={(file, bName) =>
                    void handleCopyFileUri(file, bName)
                  }
                  onRequestRenameFolder={(folder) =>
                    setRenameTarget({ kind: 'folder', folder })
                  }
                  onRequestRenameFile={(file) =>
                    setRenameTarget({ kind: 'file', file })
                  }
                  onRequestMoveFolder={(folder) =>
                    setMoveTargets({
                      folderIds: [folder.id],
                      fileIds: [],
                      label: folder.name,
                    })
                  }
                  onRequestMoveFile={(file) =>
                    setMoveTargets({
                      folderIds: [],
                      fileIds: [file.id],
                      label: file.name,
                    })
                  }
                  onRequestDeleteFolder={(folder) =>
                    setConfirmState({ kind: 'folder', folder })
                  }
                  onRequestDeleteFile={(file) =>
                    setConfirmState({ kind: 'file', file })
                  }
                  onOpenCreateFolder={() => setIsCreateFolderOpen(true)}
                  onTriggerUpload={() => fileInputRef.current?.click()}
                  onClearSearch={() => setSearchQuery('')}
                  onResetTypeFilter={() => setTypeFilter('all')}
                />
              ) : viewMode === 'grid' ? (
                <ObjectGridView
                  folders={currentFolders}
                  files={currentFiles}
                  allBucketFolders={activeBucketFolders}
                  allBucketFiles={activeBucketFiles}
                  totalUnfilteredCount={
                    unfilteredCurrentFolders.length + unfilteredCurrentFiles.length
                  }
                  typeFilter={typeFilter}
                  searchScope={searchScope}
                  isCrossFolderFilter={isCrossFolderFilter}
                  fileLocationMap={fileLocationMap}
                  selectedFolderIds={selectedFolderIds}
                  selectedFileIds={selectedFileIds}
                  onToggleSelectFolder={toggleSelectFolder}
                  onToggleSelectFile={toggleSelectFile}
                  onClearSelection={() => {
                    setSelectedFolderIds([]);
                    setSelectedFileIds([]);
                  }}
                  onRequestBulkMove={() =>
                    setMoveTargets({
                      folderIds: selectedFolderIds,
                      fileIds: selectedFileIds,
                      label: `${selectedFolderIds.length + selectedFileIds.length} objek terpilih`,
                    })
                  }
                  onRequestBulkDelete={() =>
                    setConfirmState({
                      kind: 'bulk-delete',
                      folderIds: selectedFolderIds,
                      fileIds: selectedFileIds,
                    })
                  }
                  onOpenFolder={(folderId) => handleNavigateFolder(folderId)}
                  onJumpToFileLocation={handleJumpToFileLocation}
                  onSwitchToGlobalScope={() => setSearchScope('global')}
                  onPreviewFile={(file) => setPreviewFile(file)}
                  onDownloadFile={(file) => void handleDownloadFile(file)}
                  onCopyFileUri={(file) => void handleCopyFileUri(file)}
                  onRequestRenameFolder={(folder) =>
                    setRenameTarget({ kind: 'folder', folder })
                  }
                  onRequestRenameFile={(file) =>
                    setRenameTarget({ kind: 'file', file })
                  }
                  onRequestMoveFolder={(folder) =>
                    setMoveTargets({
                      folderIds: [folder.id],
                      fileIds: [],
                      label: folder.name,
                    })
                  }
                  onRequestMoveFile={(file) =>
                    setMoveTargets({
                      folderIds: [],
                      fileIds: [file.id],
                      label: file.name,
                    })
                  }
                  onRequestDeleteFolder={(folder) =>
                    setConfirmState({ kind: 'folder', folder })
                  }
                  onRequestDeleteFile={(file) =>
                    setConfirmState({ kind: 'file', file })
                  }
                  onOpenCreateFolder={() => setIsCreateFolderOpen(true)}
                  onTriggerUpload={() => fileInputRef.current?.click()}
                  onResetTypeFilter={() => setTypeFilter('all')}
                />
              ) : (
                <DirectoryTreeView
                  bucket={activeBucket}
                  folders={activeBucketFolders}
                  files={activeBucketFiles}
                  currentFolderId={currentFolderId}
                  onOpenFolder={(folderId) => handleNavigateFolder(folderId)}
                  onPreviewFile={(file) => setPreviewFile(file)}
                  onDownloadFile={(file) => void handleDownloadFile(file)}
                />
              )}
            </>
          )}
        </div>

        {/* Clean Institutional Footer */}
        <footer className="border-t border-slate-200 bg-white px-6 py-3 text-[11px] text-slate-500">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <span>
              Simulasi Cloud Bucket Storage · Program Studi Sistem Informasi S-1, Fakultas Ilmu Komputer, Universitas Pamulang
            </span>
            <span className="font-mono text-slate-400">
              Supabase Storage + PostgreSQL
            </span>
          </div>
        </footer>
      </main>

      {/* Dialogs & Preview Modal */}
      <CreateBucketModal
        isOpen={isCreateBucketOpen}
        existingBucketNames={metadata.buckets.map((b) => b.name)}
        onClose={() => setIsCreateBucketOpen(false)}
        onCreate={handleCreateBucket}
      />

      <CreateFolderModal
        isOpen={isCreateFolderOpen}
        currentPathLabel={currentPathLabel}
        siblingFolderNames={unfilteredCurrentFolders.map((f) => f.name)}
        onClose={() => setIsCreateFolderOpen(false)}
        onCreate={handleCreateFolder}
      />

      <RenameObjectModal
        isOpen={Boolean(renameTarget)}
        kind={renameTarget?.kind ?? 'file'}
        initialName={
          renameTarget?.kind === 'folder'
            ? renameTarget.folder.name
            : renameTarget?.file.name ?? ''
        }
        siblingNames={renameSiblingNames}
        onClose={() => setRenameTarget(null)}
        onRename={handleRenameObject}
      />

      <MoveObjectModal
        isOpen={Boolean(moveTargets)}
        itemCount={
          moveTargets
            ? moveTargets.folderIds.length + moveTargets.fileIds.length
            : 0
        }
        itemSummaryLabel={moveTargets?.label ?? ''}
        buckets={metadata.buckets}
        allFolders={metadata.folders}
        excludedFolderIds={excludedMoveFolderIds}
        initialBucketId={activeBucketId}
        onClose={() => setMoveTargets(null)}
        onMove={handleMoveObjects}
      />

      <ConfirmActionModal
        isOpen={Boolean(confirmDialogConfig)}
        title={confirmDialogConfig?.title ?? ''}
        description={confirmDialogConfig?.description ?? ''}
        confirmLabel={confirmDialogConfig?.confirmLabel ?? 'Konfirmasi'}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => void handleExecuteConfirm()}
      />

      <StorageSummaryModal
        isOpen={isStorageSummaryOpen}
        metadata={metadata}
        statsByBucket={statsByBucket}
        totalStorageBytes={totalStorageBytes}
        onClose={() => setIsStorageSummaryOpen(false)}
        onExportManifest={handleExportManifest}
      />

      <PreviewModal
        file={previewFile}
        bucketName={previewBucket?.name ?? ''}
        bucketIsPublic={previewBucket?.accessLevel === 'public-read'}
        folderPathLabel={
          previewFile?.folderId
            ? globalFolderPathMap.get(previewFile.folderId) ?? ''
            : ''
        }
        onClose={() => setPreviewFile(null)}
        onDownload={(file) => void handleDownloadFile(file)}
        onCopyUri={(file) => void handleCopyFileUri(file, previewBucket?.name)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
