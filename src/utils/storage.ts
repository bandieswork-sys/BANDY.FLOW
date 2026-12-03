import { WorkspaceData } from '../types/workspace';

const DB_NAME = 'atelier-board-db';
const DB_VERSION = 1;
const WORKSPACE_STORE = 'workspace';
const MEDIA_STORE = 'media';
const WORKSPACE_KEY = 'primary-workspace';
const LS_FALLBACK_KEY = 'atelier_board_workspace_v1';

const objectUrlCache = new Map<string, string>();
let cloudMediaFetcher: ((mediaId: string) => Promise<Blob | null>) | null = null;
let cloudMediaUploader: ((mediaId: string, blob: Blob) => Promise<void>) | null = null;

export function setCloudMediaHooks(hooks: {
  fetcher: ((mediaId: string) => Promise<Blob | null>) | null;
  uploader: ((mediaId: string, blob: Blob) => Promise<void>) | null;
}) {
  cloudMediaFetcher = hooks.fetcher;
  cloudMediaUploader = hooks.uploader;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(WORKSPACE_STORE)) {
        db.createObjectStore(WORKSPACE_STORE);
      }
      if (!db.objectStoreNames.contains(MEDIA_STORE)) {
        db.createObjectStore(MEDIA_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadWorkspace(): Promise<WorkspaceData | null> {
  try {
    const db = await openDb();
    const data = await new Promise<WorkspaceData | null>((resolve, reject) => {
      const tx = db.transaction(WORKSPACE_STORE, 'readonly');
      const store = tx.objectStore(WORKSPACE_STORE);
      const req = store.get(WORKSPACE_KEY);
      req.onsuccess = () => resolve((req.result as WorkspaceData | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    if (data && data.boards && data.activeBoardId) {
      return data;
    }
  } catch {
    // Fallback to localStorage
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceData;
      if (parsed && parsed.boards && parsed.activeBoardId) {
        return parsed;
      }
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export async function saveWorkspace(data: WorkspaceData): Promise<void> {
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota error on fallback mirror
  }

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(WORKSPACE_STORE, 'readwrite');
      const store = tx.objectStore(WORKSPACE_STORE);
      const req = store.put(data, WORKSPACE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // IndexedDB unavailable
  }
}

export async function saveMediaBlob(mediaId: string, blob: Blob, skipCloudUpload = false): Promise<string> {
  const objectUrl = URL.createObjectURL(blob);
  objectUrlCache.set(mediaId, objectUrl);

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      const store = tx.objectStore(MEDIA_STORE);
      const req = store.put(blob, mediaId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Kept in memory cache even if IDB fails
  }

  if (!skipCloudUpload && cloudMediaUploader) {
    void cloudMediaUploader(mediaId, blob).catch((err) => {
      console.warn('Cloud media upload skipped:', err);
    });
  }
  return objectUrl;
}

export async function getMediaBlob(mediaId: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const store = tx.objectStore(MEDIA_STORE);
      const req = store.get(mediaId);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function resolveMediaUrl(src?: string): Promise<string | undefined> {
  if (!src) return undefined;
  if (!src.startsWith('idb://')) return src;
  const mediaId = src.slice(6);
  const cached = objectUrlCache.get(mediaId);
  if (cached) return cached;
  let blob = await getMediaBlob(mediaId);
  if (!blob && cloudMediaFetcher) {
    blob = await cloudMediaFetcher(mediaId);
    if (blob) {
      return saveMediaBlob(mediaId, blob, true);
    }
  }
  if (!blob) return undefined;
  const url = URL.createObjectURL(blob);
  objectUrlCache.set(mediaId, url);
  return url;
}

export function getCachedMediaUrl(src?: string): string | undefined {
  if (!src) return undefined;
  if (!src.startsWith('idb://')) return src;
  return objectUrlCache.get(src.slice(6));
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}
