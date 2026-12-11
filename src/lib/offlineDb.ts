import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CollectionName, SyncQueueItem } from '../shared/types';

export interface StoredRecordEntry {
  key: string; // `${ownerId}:${collectionName}:${id}`
  ownerId: string;
  collectionName: CollectionName;
  id: string;
  data: Record<string, unknown>;
  clientUpdatedAtMs: number;
  synced: boolean;
}

export interface CachedFileEntry {
  key: string; // `${ownerId}:${fileId}`
  fileId: string;
  ownerId: string;
  fileName: string;
  mimeType: string;
  blob: Blob;
  cachedAtMs: number;
  isSensitive: boolean;
}

export interface PendingFileUploadEntry {
  fileId: string;
  ownerId: string;
  fileName: string;
  mimeType: string;
  category: string;
  blob: Blob;
  allowOfflineCache: boolean;
  isSensitive: boolean;
  createdAtMs: number;
}

interface LifeOSDBSchema extends DBSchema {
  records: {
    key: string;
    value: StoredRecordEntry;
    indexes: {
      'by-owner-collection': [string, string];
      'by-owner': string;
    };
  };
  syncQueue: {
    key: string;
    value: SyncQueueItem & { ownerId: string };
    indexes: {
      'by-owner': string;
      'by-status': string;
    };
  };
  cachedFiles: {
    key: string;
    value: CachedFileEntry;
    indexes: {
      'by-owner': string;
    };
  };
  pendingFileUploads: {
    key: string;
    value: PendingFileUploadEntry;
    indexes: {
      'by-owner': string;
    };
  };
  meta: {
    key: string;
    value: { key: string; value: unknown };
  };
}

let dbPromise: Promise<IDBPDatabase<LifeOSDBSchema>> | null = null;

export function getOfflineDB(): Promise<IDBPDatabase<LifeOSDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<LifeOSDBSchema>('my-life-os-db', 1, {
      upgrade(db) {
        const records = db.createObjectStore('records', { keyPath: 'key' });
        records.createIndex('by-owner-collection', ['ownerId', 'collectionName']);
        records.createIndex('by-owner', 'ownerId');

        const queue = db.createObjectStore('syncQueue', { keyPath: 'id' });
        queue.createIndex('by-owner', 'ownerId');
        queue.createIndex('by-status', 'status');

        const files = db.createObjectStore('cachedFiles', { keyPath: 'key' });
        files.createIndex('by-owner', 'ownerId');

        const pendingUploads = db.createObjectStore('pendingFileUploads', { keyPath: 'fileId' });
        pendingUploads.createIndex('by-owner', 'ownerId');

        db.createObjectStore('meta', { keyPath: 'key' });
      },
    });
  }
  return dbPromise;
}

export async function idbGetCollection<T>(ownerId: string, collectionName: CollectionName): Promise<T[]> {
  const db = await getOfflineDB();
  const entries = await db.getAllFromIndex('records', 'by-owner-collection', [ownerId, collectionName]);
  return entries.map((e) => e.data as unknown as T);
}

export async function idbPutRecord(
  ownerId: string,
  collectionName: CollectionName,
  id: string,
  data: Record<string, unknown>,
  synced: boolean
): Promise<void> {
  const db = await getOfflineDB();
  const clientUpdatedAtMs = Number(data.clientUpdatedAtMs || Date.now());
  await db.put('records', {
    key: `${ownerId}:${collectionName}:${id}`,
    ownerId,
    collectionName,
    id,
    data,
    clientUpdatedAtMs,
    synced,
  });
}

export async function idbDeleteRecord(ownerId: string, collectionName: CollectionName, id: string): Promise<void> {
  const db = await getOfflineDB();
  await db.delete('records', `${ownerId}:${collectionName}:${id}`);
}

export async function idbGetSyncQueue(ownerId: string): Promise<Array<SyncQueueItem & { ownerId: string }>> {
  const db = await getOfflineDB();
  return db.getAllFromIndex('syncQueue', 'by-owner', ownerId);
}

export async function idbEnqueueSync(item: SyncQueueItem & { ownerId: string }): Promise<void> {
  const db = await getOfflineDB();
  // Deduplicate: replace any existing queued operation for the same collection + docId
  const existing = await db.getAllFromIndex('syncQueue', 'by-owner', item.ownerId);
  const match = existing.find((q) => q.collectionName === item.collectionName && q.docId === item.docId);
  if (match) {
    await db.delete('syncQueue', match.id);
  }
  await db.put('syncQueue', item);
}

export async function idbRemoveSyncItem(id: string): Promise<void> {
  const db = await getOfflineDB();
  await db.delete('syncQueue', id);
}

export async function idbCacheFile(entry: Omit<CachedFileEntry, 'key'>): Promise<void> {
  const db = await getOfflineDB();
  await db.put('cachedFiles', {
    ...entry,
    key: `${entry.ownerId}:${entry.fileId}`,
  });
}

export async function idbGetCachedFile(ownerId: string, fileId: string): Promise<CachedFileEntry | undefined> {
  const db = await getOfflineDB();
  return db.get('cachedFiles', `${ownerId}:${fileId}`);
}

export async function idbQueueFileUpload(entry: PendingFileUploadEntry): Promise<void> {
  const db = await getOfflineDB();
  await db.put('pendingFileUploads', entry);
}

export async function idbGetPendingFileUploads(ownerId: string): Promise<PendingFileUploadEntry[]> {
  const db = await getOfflineDB();
  return db.getAllFromIndex('pendingFileUploads', 'by-owner', ownerId);
}

export async function idbRemovePendingFileUpload(fileId: string): Promise<void> {
  const db = await getOfflineDB();
  await db.delete('pendingFileUploads', fileId);
}

export async function idbClearSensitiveCaches(ownerId: string): Promise<void> {
  const db = await getOfflineDB();
  const files = await db.getAllFromIndex('cachedFiles', 'by-owner', ownerId);
  for (const f of files) {
    if (f.isSensitive) {
      await db.delete('cachedFiles', f.key);
    }
  }
}

export async function idbSetMeta(key: string, value: unknown): Promise<void> {
  const db = await getOfflineDB();
  await db.put('meta', { key, value });
}

export async function idbGetMeta<T>(key: string): Promise<T | undefined> {
  const db = await getOfflineDB();
  const row = await db.get('meta', key);
  return row?.value as T | undefined;
}
