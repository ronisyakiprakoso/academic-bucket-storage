import { supabase } from '../lib/supabase';
import {
  Bucket,
  BucketAccessLevel,
  FileObject,
  FolderNode,
  StorageMetadata,
} from '../types/storage';
import { buildInitialDemoDataset } from './demoGenerator';

export const STORAGE_BUCKET_NAME = 'edubucket-files';

interface BucketRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  access_level: BucketAccessLevel;
  is_default: boolean;
  created_at: string;
}

interface FolderRow {
  id: string;
  user_id: string;
  bucket_id: string;
  parent_id: string | null;
  name: string;
  created_at: string;
}

interface FileRow {
  id: string;
  user_id: string;
  bucket_id: string;
  folder_id: string | null;
  name: string;
  mime_type: string;
  size: number;
  extension: string;
  storage_path: string;
  created_at: string;
}

const blobCache = new Map<string, Blob>();
const pendingInitByUser = new Map<string, Promise<StorageMetadata>>();

function getClient() {
  if (!supabase) {
    throw new Error('Konfigurasi Supabase belum tersedia.');
  }
  return supabase;
}

function sanitizeStorageFilename(filename: string): string {
  const cleaned = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned || 'object.bin';
}

export function buildStoragePath(
  userId: string,
  fileId: string,
  filename: string
): string {
  return `${userId}/${fileId}/${sanitizeStorageFilename(filename)}`;
}

export function clearBlobCache(): void {
  blobCache.clear();
}

export function isSchemaMissingError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as { code?: string; message?: string };
  const code = candidate.code ?? '';
  const msg = (candidate.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === '42501' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('bucket not found') ||
    msg.includes('permission denied')
  );
}

function mapBucketRow(row: BucketRow): Bucket {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    accessLevel: row.access_level,
    isDefault: row.is_default,
    createdAt: row.created_at,
  };
}

function mapFolderRow(row: FolderRow): FolderNode {
  return {
    id: row.id,
    bucketId: row.bucket_id,
    parentId: row.parent_id,
    name: row.name,
    createdAt: row.created_at,
  };
}

function mapFileRow(row: FileRow): FileObject {
  return {
    id: row.id,
    bucketId: row.bucket_id,
    folderId: row.folder_id,
    name: row.name,
    mimeType: row.mime_type,
    size: Number(row.size) || 0,
    extension: row.extension,
    storagePath: row.storage_path,
    createdAt: row.created_at,
  };
}

async function removeStoragePaths(paths: string[]): Promise<void> {
  const cleanPaths = paths.filter(Boolean);
  if (cleanPaths.length === 0) return;

  const client = getClient();
  for (const p of cleanPaths) {
    blobCache.delete(p);
  }

  for (let i = 0; i < cleanPaths.length; i += 100) {
    const chunk = cleanPaths.slice(i, i + 100);
    const { error } = await client.storage
      .from(STORAGE_BUCKET_NAME)
      .remove(chunk);
    if (error && !isSchemaMissingError(error)) {
      throw error;
    }
  }
}

export async function fetchAllMetadata(
  userId: string
): Promise<StorageMetadata> {
  const client = getClient();

  const [bucketsRes, foldersRes, filesRes] = await Promise.all([
    client
      .from('buckets')
      .select('id,user_id,name,description,access_level,is_default,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    client
      .from('folders')
      .select('id,user_id,bucket_id,parent_id,name,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    client
      .from('files')
      .select(
        'id,user_id,bucket_id,folder_id,name,mime_type,size,extension,storage_path,created_at'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
  ]);

  if (bucketsRes.error) throw bucketsRes.error;
  if (foldersRes.error) throw foldersRes.error;
  if (filesRes.error) throw filesRes.error;

  return {
    version: 1,
    buckets: ((bucketsRes.data ?? []) as BucketRow[]).map(mapBucketRow),
    folders: ((foldersRes.data ?? []) as FolderRow[]).map(mapFolderRow),
    files: ((filesRes.data ?? []) as FileRow[]).map(mapFileRow),
  };
}

export async function initializeStorage(
  userId: string
): Promise<StorageMetadata> {
  const inFlight = pendingInitByUser.get(userId);
  if (inFlight) return inFlight;

  const task = (async () => {
    const existing = await fetchAllMetadata(userId);
    const isIncompleteDefaultSeed =
      existing.buckets.length > 0 &&
      existing.folders.length === 0 &&
      existing.files.length === 0 &&
      existing.buckets.every((b) => b.isDefault);

    if (existing.buckets.length > 0 && !isIncompleteDefaultSeed) {
      return existing;
    }
    return resetStorageToDemo(userId);
  })();

  pendingInitByUser.set(userId, task);
  try {
    return await task;
  } finally {
    pendingInitByUser.delete(userId);
  }
}

export async function resetStorageToDemo(
  userId: string
): Promise<StorageMetadata> {
  const client = getClient();
  clearBlobCache();

  // 1. Collect existing storage paths for this user and clean up Storage + Postgres
  const { data: existingFiles, error: existingFilesError } = await client
    .from('files')
    .select('storage_path')
    .eq('user_id', userId);
  if (existingFilesError) throw existingFilesError;

  const pathsToDelete = ((existingFiles ?? []) as Array<{ storage_path: string }>).map(
    (r) => r.storage_path
  );
  await removeStoragePaths(pathsToDelete);

  const { error: deleteBucketsError } = await client
    .from('buckets')
    .delete()
    .eq('user_id', userId);
  if (deleteBucketsError) throw deleteBucketsError;

  // 2. Build fresh per-user demo dataset
  const { metadata, blobs } = await buildInitialDemoDataset();
  const filesWithPaths: FileObject[] = metadata.files.map((file) => ({
    ...file,
    storagePath: buildStoragePath(userId, file.id, file.name),
  }));

  // 3. Upload demo blobs to Supabase Storage in parallel batches
  for (let i = 0; i < filesWithPaths.length; i += 4) {
    const batch = filesWithPaths.slice(i, i + 4);
    await Promise.all(
      batch.map(async (file) => {
        const blob = blobs.get(file.id);
        if (!blob || !file.storagePath) return;
        const { error: uploadError } = await client.storage
          .from(STORAGE_BUCKET_NAME)
          .upload(file.storagePath, blob, {
            contentType: file.mimeType,
            upsert: true,
          });
        if (uploadError) throw uploadError;
        blobCache.set(file.storagePath, blob);
      })
    );
  }

  // 4. Insert buckets, then folders level-by-level (so child folders pass RLS parent_id checks), then files
  if (metadata.buckets.length > 0) {
    const { error } = await client.from('buckets').insert(
      metadata.buckets.map((b) => ({
        id: b.id,
        user_id: userId,
        name: b.name,
        description: b.description,
        access_level: b.accessLevel ?? 'private',
        is_default: Boolean(b.isDefault),
        created_at: b.createdAt,
      }))
    );
    if (error) throw error;
  }

  let remainingFolders = [...metadata.folders];
  const insertedFolderIds = new Set<string>();
  while (remainingFolders.length > 0) {
    const ready = remainingFolders.filter(
      (fld) => fld.parentId === null || insertedFolderIds.has(fld.parentId)
    );
    const batch = ready.length > 0 ? ready : remainingFolders;
    const { error } = await client.from('folders').insert(
      batch.map((fld) => ({
        id: fld.id,
        user_id: userId,
        bucket_id: fld.bucketId,
        parent_id: fld.parentId,
        name: fld.name,
        created_at: fld.createdAt,
      }))
    );
    if (error) throw error;
    for (const fld of batch) {
      insertedFolderIds.add(fld.id);
    }
    remainingFolders = remainingFolders.filter(
      (fld) => !insertedFolderIds.has(fld.id)
    );
  }

  if (filesWithPaths.length > 0) {
    const { error } = await client.from('files').insert(
      filesWithPaths.map((fl) => ({
        id: fl.id,
        user_id: userId,
        bucket_id: fl.bucketId,
        folder_id: fl.folderId,
        name: fl.name,
        mime_type: fl.mimeType,
        size: fl.size,
        extension: fl.extension,
        storage_path: fl.storagePath ?? buildStoragePath(userId, fl.id, fl.name),
        created_at: fl.createdAt,
      }))
    );
    if (error) throw error;
  }

  return {
    version: 1,
    buckets: metadata.buckets,
    folders: metadata.folders,
    files: filesWithPaths,
  };
}

export async function createBucketRecord(
  userId: string,
  bucket: Bucket
): Promise<void> {
  const client = getClient();
  const { error } = await client.from('buckets').insert({
    id: bucket.id,
    user_id: userId,
    name: bucket.name,
    description: bucket.description,
    access_level: bucket.accessLevel ?? 'private',
    is_default: Boolean(bucket.isDefault),
    created_at: bucket.createdAt,
  });
  if (error) throw error;
}

export async function updateBucketAccessRecord(
  userId: string,
  bucketId: string,
  accessLevel: BucketAccessLevel
): Promise<void> {
  const client = getClient();
  const { error } = await client
    .from('buckets')
    .update({ access_level: accessLevel })
    .eq('id', bucketId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function deleteBucketRecord(
  userId: string,
  bucketId: string,
  storagePathsToRemove: string[]
): Promise<void> {
  const client = getClient();
  await removeStoragePaths(storagePathsToRemove);
  const { error } = await client
    .from('buckets')
    .delete()
    .eq('id', bucketId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function createFolderRecord(
  userId: string,
  folder: FolderNode
): Promise<void> {
  const client = getClient();
  const { error } = await client.from('folders').insert({
    id: folder.id,
    user_id: userId,
    bucket_id: folder.bucketId,
    parent_id: folder.parentId,
    name: folder.name,
    created_at: folder.createdAt,
  });
  if (error) throw error;
}

export async function renameFolderRecord(
  userId: string,
  folderId: string,
  name: string
): Promise<void> {
  const client = getClient();
  const { error } = await client
    .from('folders')
    .update({ name })
    .eq('id', folderId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function deleteFolderTreeRecords(
  userId: string,
  folderIds: string[],
  storagePathsToRemove: string[]
): Promise<void> {
  const client = getClient();
  await removeStoragePaths(storagePathsToRemove);
  if (folderIds.length === 0) return;
  const { error } = await client
    .from('folders')
    .delete()
    .eq('user_id', userId)
    .in('id', folderIds);
  if (error) throw error;
}

export async function uploadFileRecord(
  userId: string,
  fileMeta: Omit<FileObject, 'storagePath'>,
  rawBlob: Blob
): Promise<FileObject> {
  const client = getClient();
  const storagePath = buildStoragePath(userId, fileMeta.id, fileMeta.name);

  const { error: uploadError } = await client.storage
    .from(STORAGE_BUCKET_NAME)
    .upload(storagePath, rawBlob, {
      contentType: fileMeta.mimeType,
      upsert: true,
    });
  if (uploadError) throw uploadError;

  const { error: insertError } = await client.from('files').insert({
    id: fileMeta.id,
    user_id: userId,
    bucket_id: fileMeta.bucketId,
    folder_id: fileMeta.folderId,
    name: fileMeta.name,
    mime_type: fileMeta.mimeType,
    size: fileMeta.size,
    extension: fileMeta.extension,
    storage_path: storagePath,
    created_at: fileMeta.createdAt,
  });

  if (insertError) {
    // Clean up orphaned storage blob if metadata insert fails
    await client.storage.from(STORAGE_BUCKET_NAME).remove([storagePath]);
    throw insertError;
  }

  blobCache.set(storagePath, rawBlob);
  return {
    ...fileMeta,
    storagePath,
  };
}

export async function renameFileRecord(
  userId: string,
  fileId: string,
  name: string,
  extension: string,
  mimeType: string
): Promise<void> {
  const client = getClient();
  const { error } = await client
    .from('files')
    .update({
      name,
      extension,
      mime_type: mimeType,
    })
    .eq('id', fileId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function deleteFileRecords(
  userId: string,
  fileIds: string[],
  storagePathsToRemove: string[]
): Promise<void> {
  const client = getClient();
  await removeStoragePaths(storagePathsToRemove);
  if (fileIds.length === 0) return;
  const { error } = await client
    .from('files')
    .delete()
    .eq('user_id', userId)
    .in('id', fileIds);
  if (error) throw error;
}

export async function moveRecords(
  userId: string,
  params: {
    topFolderIds: string[];
    descendantOnlyFolderIds: string[];
    directFileIds: string[];
    descendantFolderFileIds: string[];
    targetBucketId: string;
    targetFolderId: string | null;
  }
): Promise<void> {
  const client = getClient();

  if (params.topFolderIds.length > 0) {
    const { error } = await client
      .from('folders')
      .update({
        bucket_id: params.targetBucketId,
        parent_id: params.targetFolderId,
      })
      .eq('user_id', userId)
      .in('id', params.topFolderIds);
    if (error) throw error;
  }

  if (params.descendantOnlyFolderIds.length > 0) {
    const { error } = await client
      .from('folders')
      .update({ bucket_id: params.targetBucketId })
      .eq('user_id', userId)
      .in('id', params.descendantOnlyFolderIds);
    if (error) throw error;
  }

  if (params.directFileIds.length > 0) {
    const { error } = await client
      .from('files')
      .update({
        bucket_id: params.targetBucketId,
        folder_id: params.targetFolderId,
      })
      .eq('user_id', userId)
      .in('id', params.directFileIds);
    if (error) throw error;
  }

  if (params.descendantFolderFileIds.length > 0) {
    const { error } = await client
      .from('files')
      .update({ bucket_id: params.targetBucketId })
      .eq('user_id', userId)
      .in('id', params.descendantFolderFileIds);
    if (error) throw error;
  }
}

export async function getBlob(file: FileObject): Promise<Blob | undefined> {
  const storagePath = file.storagePath;
  if (!storagePath) return undefined;

  const cached = blobCache.get(storagePath);
  if (cached) return cached;

  const client = getClient();
  const { data, error } = await client.storage
    .from(STORAGE_BUCKET_NAME)
    .download(storagePath);

  if (error || !data) {
    return undefined;
  }

  const normalized =
    file.mimeType && data.type !== file.mimeType
      ? new Blob([data], { type: file.mimeType })
      : data;

  blobCache.set(storagePath, normalized);
  return normalized;
}
