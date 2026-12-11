import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  idbCacheFile,
  idbDeleteRecord,
  idbEnqueueSync,
  idbGetCachedFile,
  idbGetCollection,
  idbGetPendingFileUploads,
  idbGetSyncQueue,
  idbPutRecord,
  idbQueueFileUpload,
  idbRemovePendingFileUpload,
  idbRemoveSyncItem,
  idbSetMeta,
} from './offlineDb';
import type { CollectionName } from '../shared/types';

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export const ALL_COLLECTIONS: CollectionName[] = [
  'users',
  'subjects',
  'lessons',
  'materials',
  'studySessions',
  'skills',
  'skillResources',
  'transactions',
  'budgets',
  'savingsGoals',
  'debts',
  'healthRecords',
  'healthMeasurements',
  'prayerLogs',
  'quranLogs',
  'adhkarLogs',
  'tasks',
  'habits',
  'goals',
  'journalEntries',
  'people',
  'memories',
  'aiConversations',
  'aiApprovals',
  'notifications',
  'feedbackLogs',
];

function stripServerMeta(payload: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (k === 'id' || k === 'createdAt' || k === 'updatedAt' || v === undefined) continue;
    clean[k] = v;
  }
  return clean;
}

export async function saveOfflineFirst<T extends { id: string; ownerId: string; clientUpdatedAtMs?: number }>(
  collectionName: CollectionName,
  record: T,
  isOnline: boolean
): Promise<T> {
  const nowMs = Date.now();
  const normalized: T = {
    ...record,
    clientUpdatedAtMs: nowMs,
  };
  const plain = normalized as unknown as Record<string, unknown>;

  // 1. Always write to IndexedDB immediately so UI & offline persistence never fail
  await idbPutRecord(record.ownerId, collectionName, record.id, plain, false);

  // 2. Enqueue for sync
  await idbEnqueueSync({
    id: `${collectionName}:${record.id}`,
    ownerId: record.ownerId,
    op: 'upsert',
    collectionName,
    docId: record.id,
    payload: plain,
    clientTimestampMs: nowMs,
    retries: 0,
    status: 'pending',
  });

  // 3. Attempt immediate cloud sync if online and verified
  if (isOnline && auth.currentUser?.uid === record.ownerId && auth.currentUser.emailVerified) {
    try {
      await pushRecordToFirestore(collectionName, record.id, plain, nowMs);
      await idbPutRecord(record.ownerId, collectionName, record.id, plain, true);
      await idbRemoveSyncItem(`${collectionName}:${record.id}`);
    } catch (err) {
      console.warn(`Deferred sync for ${collectionName}/${record.id}:`, err);
    }
  }

  return normalized;
}

export async function deleteOfflineFirst(
  ownerId: string,
  collectionName: CollectionName,
  docId: string,
  isOnline: boolean
): Promise<void> {
  await idbDeleteRecord(ownerId, collectionName, docId);
  await idbEnqueueSync({
    id: `${collectionName}:${docId}`,
    ownerId,
    op: 'delete',
    collectionName,
    docId,
    clientTimestampMs: Date.now(),
    retries: 0,
    status: 'pending',
  });

  if (isOnline && auth.currentUser?.uid === ownerId && auth.currentUser.emailVerified) {
    try {
      await deleteDoc(doc(db, collectionName, docId));
      await idbRemoveSyncItem(`${collectionName}:${docId}`);
    } catch (err) {
      console.warn(`Deferred delete for ${collectionName}/${docId}:`, err);
    }
  }
}

async function pushRecordToFirestore(
  collectionName: CollectionName,
  docId: string,
  payload: Record<string, unknown>,
  clientUpdatedAtMs: number
): Promise<void> {
  const docRef = doc(db, collectionName, docId);
  const cleanFields = stripServerMeta(payload);

  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      await setDoc(docRef, {
        ...cleanFields,
        clientUpdatedAtMs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data();
      const remoteUpdatedMs = Number(existingData?.clientUpdatedAtMs || 0);
      // Conflict resolution: preserve newer data; never silently overwrite newer remote record
      if (remoteUpdatedMs > clientUpdatedAtMs + 2000) {
        const mergedRemote = { id: docId, ...existingData } as Record<string, unknown>;
        await idbPutRecord(String(existingData.ownerId), collectionName, docId, mergedRemote, true);
        await idbSetMeta(`conflict:${collectionName}:${docId}`, {
          collectionName,
          docId,
          resolvedWith: 'remote_newer',
          atMs: Date.now(),
        });
        return;
      }

      await setDoc(
        docRef,
        {
          ...cleanFields,
          createdAt: existingData.createdAt ?? serverTimestamp(),
          clientUpdatedAtMs,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${docId}`);
    }
    throw err;
  }
}

export async function flushSyncQueue(ownerId: string): Promise<{ synced: number; failed: number }> {
  if (!navigator.onLine || auth.currentUser?.uid !== ownerId || !auth.currentUser.emailVerified) {
    return { synced: 0, failed: 0 };
  }

  // 1. Flush any pending offline file uploads first
  const idToken = await auth.currentUser.getIdToken();
  const pendingFiles = await idbGetPendingFileUploads(ownerId);
  for (const pf of pendingFiles) {
    try {
      const form = new FormData();
      form.append('file', pf.blob, pf.fileName);
      form.append('category', pf.category);
      const res = await fetch('/api/files/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
        body: form,
      });
      if (res.ok) {
        const uploaded = (await res.json()) as { fileId: string };
        // Update any local/queued materials, healthRecords, memories referencing temporary fileId
        await remapFileIdReferences(ownerId, pf.fileId, uploaded.fileId);
        if (pf.allowOfflineCache && (!pf.isSensitive || pf.allowOfflineCache)) {
          await idbCacheFile({
            fileId: uploaded.fileId,
            ownerId,
            fileName: pf.fileName,
            mimeType: pf.mimeType,
            blob: pf.blob,
            cachedAtMs: Date.now(),
            isSensitive: pf.isSensitive,
          });
        }
        await idbRemovePendingFileUpload(pf.fileId);
      }
    } catch (err) {
      console.warn('Pending file upload sync failed:', err);
    }
  }

  // 2. Flush queued Firestore writes/deletes
  const queue = await idbGetSyncQueue(ownerId);
  let synced = 0;
  let failed = 0;

  for (const item of queue) {
    try {
      if (item.op === 'delete') {
        await deleteDoc(doc(db, item.collectionName, item.docId));
      } else if (item.payload) {
        await pushRecordToFirestore(
          item.collectionName as CollectionName,
          item.docId,
          item.payload,
          item.clientTimestampMs
        );
        await idbPutRecord(ownerId, item.collectionName as CollectionName, item.docId, item.payload, true);
      }
      await idbRemoveSyncItem(item.id);
      synced += 1;
    } catch (err) {
      failed += 1;
      await idbEnqueueSync({
        ...item,
        retries: item.retries + 1,
        status: 'failed',
        error: err instanceof Error ? err.message : 'Sync failed',
      });
    }
  }

  await idbSetMeta(`lastSyncAtMs:${ownerId}`, Date.now());
  return { synced, failed };
}

async function remapFileIdReferences(ownerId: string, tempFileId: string, realFileId: string): Promise<void> {
  const cols: CollectionName[] = ['materials', 'healthRecords', 'memories', 'people', 'users'];
  for (const col of cols) {
    const items = await idbGetCollection<Record<string, unknown>>(ownerId, col);
    for (const item of items) {
      if (item.fileId === tempFileId || item.photoFileId === tempFileId) {
        const updated = {
          ...item,
          ...(item.fileId === tempFileId ? { fileId: realFileId } : {}),
          ...(item.photoFileId === tempFileId ? { photoFileId: realFileId } : {}),
          clientUpdatedAtMs: Date.now(),
        };
        const id = String(item.id);
        await idbPutRecord(ownerId, col, id, updated, false);
        await idbEnqueueSync({
          id: `${col}:${id}`,
          ownerId,
          op: 'upsert',
          collectionName: col,
          docId: id,
          payload: updated,
          clientTimestampMs: Date.now(),
          retries: 0,
          status: 'pending',
        });
      }
    }
  }
}

export async function pullCollectionFromCloud<T extends { id: string }>(
  ownerId: string,
  collectionName: CollectionName
): Promise<T[]> {
  const localRecords = await idbGetCollection<T & { clientUpdatedAtMs?: number }>(ownerId, collectionName);
  const queue = await idbGetSyncQueue(ownerId);
  const pendingIds = new Set(
    queue.filter((q) => q.collectionName === collectionName).map((q) => q.docId)
  );

  if (!navigator.onLine || auth.currentUser?.uid !== ownerId || !auth.currentUser.emailVerified) {
    return localRecords;
  }

  try {
    if (collectionName === 'users') {
      const userSnap = await getDoc(doc(db, 'users', ownerId));
      if (userSnap.exists()) {
        const remote = { id: userSnap.id, ...userSnap.data() } as unknown as T & { clientUpdatedAtMs?: number };
        if (!pendingIds.has(ownerId)) {
          await idbPutRecord(ownerId, 'users', ownerId, remote as unknown as Record<string, unknown>, true);
          return [remote];
        }
      }
      return localRecords;
    }

    const q = query(collection(db, collectionName), where('ownerId', '==', ownerId), limit(250));
    const snapshot = await getDocs(q);
    const mergedMap = new Map<string, T & { clientUpdatedAtMs?: number }>();

    for (const docSnap of snapshot.docs) {
      const remote = { id: docSnap.id, ...docSnap.data() } as unknown as T & { clientUpdatedAtMs?: number };
      mergedMap.set(docSnap.id, remote);
      if (!pendingIds.has(docSnap.id)) {
        await idbPutRecord(ownerId, collectionName, docSnap.id, remote as unknown as Record<string, unknown>, true);
      }
    }

    // Preserve un-synced local records
    for (const localItem of localRecords) {
      if (pendingIds.has(localItem.id)) {
        const queuedOp = queue.find((x) => x.collectionName === collectionName && x.docId === localItem.id);
        if (queuedOp?.op === 'delete') {
          mergedMap.delete(localItem.id);
        } else {
          mergedMap.set(localItem.id, localItem);
        }
      }
    }

    return Array.from(mergedMap.values());
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.LIST, collectionName);
    }
    return localRecords;
  }
}

export async function uploadFileOfflineFirst(params: {
  ownerId: string;
  file: File;
  category: string;
  allowOfflineCache: boolean;
  isSensitive: boolean;
  isOnline: boolean;
}): Promise<{ fileId: string; fileName: string; fileSize: number; mimeType: string; uploadedOnline: boolean }> {
  const { ownerId, file, category, allowOfflineCache, isSensitive, isOnline } = params;

  if (isOnline && auth.currentUser?.uid === ownerId) {
    try {
      const token = await auth.currentUser.getIdToken();
      const form = new FormData();
      form.append('file', file);
      form.append('category', category);
      const res = await fetch('/api/files/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (res.ok) {
        const meta = (await res.json()) as { fileId: string; originalName: string; size: number; mimeType: string };
        if (allowOfflineCache && !isSensitive) {
          await idbCacheFile({
            fileId: meta.fileId,
            ownerId,
            fileName: meta.originalName,
            mimeType: meta.mimeType,
            blob: file,
            cachedAtMs: Date.now(),
            isSensitive,
          });
        } else if (allowOfflineCache && isSensitive) {
          await idbCacheFile({
            fileId: meta.fileId,
            ownerId,
            fileName: meta.originalName,
            mimeType: meta.mimeType,
            blob: file,
            cachedAtMs: Date.now(),
            isSensitive: true,
          });
        }
        return {
          fileId: meta.fileId,
          fileName: meta.originalName,
          fileSize: meta.size,
          mimeType: meta.mimeType,
          uploadedOnline: true,
        };
      }
    } catch (err) {
      console.warn('Online file upload failed, queuing offline:', err);
    }
  }

  // Offline fallback queue
  const tempFileId = `local_${generateId()}`;
  await idbQueueFileUpload({
    fileId: tempFileId,
    ownerId,
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    category,
    blob: file,
    allowOfflineCache,
    isSensitive,
    createdAtMs: Date.now(),
  });

  if (allowOfflineCache || !isSensitive) {
    await idbCacheFile({
      fileId: tempFileId,
      ownerId,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      blob: file,
      cachedAtMs: Date.now(),
      isSensitive,
    });
  }

  return {
    fileId: tempFileId,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || 'application/octet-stream',
    uploadedOnline: false,
  };
}

export async function loadFileBlobOfflineFirst(
  ownerId: string,
  fileId: string,
  cacheIfFetched: boolean,
  isSensitive: boolean
): Promise<{ blob: Blob; mimeType: string; fileName: string } | null> {
  const cached = await idbGetCachedFile(ownerId, fileId);
  if (cached) {
    return { blob: cached.blob, mimeType: cached.mimeType, fileName: cached.fileName };
  }

  if (!navigator.onLine || !auth.currentUser) {
    return null;
  }

  try {
    const token = await auth.currentUser.getIdToken();
    const res = await fetch(`/api/files/${encodeURIComponent(fileId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    const mimeType = res.headers.get('Content-Type') || blob.type || 'application/octet-stream';
    const disp = res.headers.get('Content-Disposition') || '';
    const nameMatch = disp.match(/filename="([^"]+)"/);
    const fileName = nameMatch ? decodeURIComponent(nameMatch[1]) : fileId;

    if (cacheIfFetched) {
      await idbCacheFile({
        fileId,
        ownerId,
        fileName,
        mimeType,
        blob,
        cachedAtMs: Date.now(),
        isSensitive,
      });
    }
    return { blob, mimeType, fileName };
  } catch {
    return null;
  }
}
