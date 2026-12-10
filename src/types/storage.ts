export type BucketAccessLevel = 'public-read' | 'private';

export interface Bucket {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  isDefault?: boolean;
  accessLevel?: BucketAccessLevel;
}

export interface FolderNode {
  id: string;
  bucketId: string;
  parentId: string | null;
  name: string;
  createdAt: string;
}

export interface FileObject {
  id: string;
  bucketId: string;
  folderId: string | null;
  name: string;
  mimeType: string;
  size: number;
  extension: string;
  storagePath?: string;
  createdAt: string;
}

export interface StorageMetadata {
  version: number;
  buckets: Bucket[];
  folders: FolderNode[];
  files: FileObject[];
}

export interface BucketStats {
  itemCount: number;
  folderCount: number;
  fileCount: number;
  totalSize: number;
}

export interface SearchMatchItem {
  kind: 'folder' | 'file';
  item: FolderNode | FileObject;
  bucketId: string;
  bucketName: string;
  relativePath: string;
}

export type ObjectTypeFilter =
  | 'all'
  | 'folder'
  | 'pdf'
  | 'office'
  | 'image'
  | 'text';

export type ObjectSortOption =
  | 'name-asc'
  | 'name-desc'
  | 'newest'
  | 'size-desc';

export type SearchScope = 'bucket' | 'global';

export type WorkspaceViewMode = 'table' | 'grid' | 'tree';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
