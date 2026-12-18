import type { Station } from '../types/radio';

export interface OfflineAudioMeta {
  id: string;
  station: Station;
  sizeBytes: number;
  contentType: string;
  savedAt: string;
}

export interface OfflineAudioRecord extends OfflineAudioMeta {
  blob: Blob;
}

export const OFFLINE_META_CACHE_KEY = 'quran_radio_offline_meta_v1';

const DB_NAME = 'quran_radio_offline_audio_v1';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';
const RECORDED_FILE_EXT_RE = /\.(mp3|m4a|aac|ogg|opus|wav|flac|webm)$/i;

export function isOfflineSupportedEnvironment(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof indexedDB !== 'undefined' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  );
}

export function isOfflineDownloadable(station: Station): boolean {
  if (station.streamType !== 'audio' || !station.streamUrl) {
    return false;
  }
  if (station.id.startsWith('recorded-quran-')) {
    return true;
  }
  try {
    const parsed = new URL(station.streamUrl);
    const path = parsed.pathname.toLowerCase();
    if (path.includes('/radio/')) return false;
    return RECORDED_FILE_EXT_RE.test(path);
  } catch {
    return false;
  }
}

export function formatByteSize(bytes: number): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (safe < 1024) return `${Math.round(safe)} B`;
  const kb = safe / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

function openOfflineDb(): Promise<IDBDatabase> {
  if (!isOfflineSupportedEnvironment()) {
    return Promise.reject(new Error('IndexedDB not available'));
  }
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open offline DB'));
  });
}

function stripBlob(record: OfflineAudioRecord): OfflineAudioMeta {
  return {
    id: record.id,
    station: record.station,
    sizeBytes: record.sizeBytes,
    contentType: record.contentType,
    savedAt: record.savedAt,
  };
}

export async function saveOfflineTrack(
  station: Station,
  blob: Blob
): Promise<OfflineAudioMeta> {
  const db = await openOfflineDb();
  const record: OfflineAudioRecord = {
    id: station.id,
    station: { ...station, isCustom: false },
    sizeBytes: blob.size,
    contentType: blob.type || 'audio/mpeg',
    savedAt: new Date().toISOString(),
    blob,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(stripBlob(record));
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save offline audio'));
    };
  });
}

export async function getOfflineTrackBlob(stationId: string): Promise<Blob | null> {
  if (!isOfflineSupportedEnvironment()) return null;
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(stationId);
      req.onsuccess = () => {
        const record = req.result as OfflineAudioRecord | undefined;
        db.close();
        resolve(record?.blob ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to read offline audio'));
      };
    });
  } catch {
    return null;
  }
}

export async function listOfflineTracks(): Promise<OfflineAudioMeta[]> {
  if (!isOfflineSupportedEnvironment()) return [];
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const raw = (req.result as OfflineAudioRecord[] | undefined) ?? [];
        db.close();
        const metas = raw
          .filter((item) => item && item.id && item.station)
          .map(stripBlob)
          .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
        resolve(metas);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to list offline tracks'));
      };
    });
  } catch {
    return [];
  }
}

export async function removeOfflineTrack(stationId: string): Promise<void> {
  if (!isOfflineSupportedEnvironment()) return;
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(stationId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete offline track'));
    };
  });
}

export async function clearAllOfflineTracks(): Promise<void> {
  if (!isOfflineSupportedEnvironment()) return;
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to clear offline library'));
    };
  });
}

export async function downloadAudioBlobWithProgress(
  url: string,
  onProgress: (pct: number, loadedBytes: number, totalBytes: number) => void,
  signal?: AbortSignal
): Promise<Blob> {
  const response = await fetch(url, { mode: 'cors', signal });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const contentType = response.headers.get('content-type') || 'audio/mpeg';
  const totalHeader = response.headers.get('content-length');
  const totalBytes = totalHeader ? Number.parseInt(totalHeader, 10) : 0;

  if (!response.body || typeof response.body.getReader !== 'function') {
    onProgress(50, 0, totalBytes);
    const blob = await response.blob();
    onProgress(100, blob.size, blob.size);
    return blob;
  }

  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let loadedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(new Uint8Array(value));
      loadedBytes += value.byteLength;
      const pct =
        totalBytes > 0
          ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100))
          : 50;
      onProgress(pct, loadedBytes, totalBytes);
    }
  }

  onProgress(100, loadedBytes, totalBytes || loadedBytes);
  return new Blob(chunks, { type: contentType });
}
