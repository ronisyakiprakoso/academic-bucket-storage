import { StorageMetadata } from '../types/storage';
import { buildInitialDemoDataset } from './demoGenerator';

const METADATA_KEY = 'edubucket_storage_metadata_v1';
const DB_NAME = 'edubucket_blob_store_v1';
const DB_VERSION = 1;
const STORE_NAME = 'blobs';

function openBlobDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function putBlob(fileId: string, blob: Blob): Promise<void> {
  const db = await openBlobDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, fileId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function putManyBlobs(entries: Map<string, Blob>): Promise<void> {
  if (entries.size === 0) return;
  const db = await openBlobDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    entries.forEach((blob, id) => {
      store.put(blob, id);
    });
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getBlob(fileId: string): Promise<Blob | undefined> {
  const db = await openBlobDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(fileId);
    req.onsuccess = () => {
      db.close();
      resolve(req.result as Blob | undefined);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function deleteBlobs(fileIds: string[]): Promise<void> {
  if (fileIds.length === 0) return;
  const db = await openBlobDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    fileIds.forEach((id) => store.delete(id));
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function clearAllBlobs(): Promise<void> {
  const db = await openBlobDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export function saveMetadata(metadata: StorageMetadata): void {
  localStorage.setItem(METADATA_KEY, JSON.stringify(metadata));
}

export function loadMetadataFromLocal(): StorageMetadata | null {
  try {
    const raw = localStorage.getItem(METADATA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StorageMetadata;
    if (
      parsed &&
      Array.isArray(parsed.buckets) &&
      Array.isArray(parsed.folders) &&
      Array.isArray(parsed.files)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function initializeStorage(): Promise<StorageMetadata> {
  const existing = loadMetadataFromLocal();
  if (existing && existing.buckets.length > 0) {
    // Ensure seeded blobs are still present if IndexedDB was cleared separately
    return existing;
  }
  return resetStorageToDemo();
}

export async function resetStorageToDemo(): Promise<StorageMetadata> {
  await clearAllBlobs();
  const { metadata, blobs } = await buildInitialDemoDataset();
  await putManyBlobs(blobs);
  saveMetadata(metadata);
  return metadata;
}
