import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Station } from '../types/radio';
import {
  clearAllOfflineTracks,
  downloadAudioBlobWithProgress,
  getOfflineTrackBlob,
  isOfflineDownloadable,
  isOfflineSupportedEnvironment,
  listOfflineTracks,
  OFFLINE_META_CACHE_KEY,
  removeOfflineTrack,
  saveOfflineTrack,
  type OfflineAudioMeta,
} from '../utils/offlineAudioStore';

export interface OfflineDownloadProgress {
  pct: number;
  loadedBytes: number;
  totalBytes: number;
}

function loadCachedOfflineMeta(): OfflineAudioMeta[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_META_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is OfflineAudioMeta =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as OfflineAudioMeta).id === 'string' &&
        Boolean((item as OfflineAudioMeta).station)
    );
  } catch {
    return [];
  }
}

function persistOfflineMetaCache(list: OfflineAudioMeta[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_META_CACHE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function useOfflineLibrary() {
  const [savedTracks, setSavedTracks] = useState<OfflineAudioMeta[]>(
    loadCachedOfflineMeta
  );
  const [downloadingMap, setDownloadingMap] = useState<
    Record<string, OfflineDownloadProgress>
  >({});
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const savedIdsRef = useRef<Set<string>>(
    new Set(savedTracks.map((item) => item.id))
  );

  const savedIds = useMemo(() => {
    const next = new Set(savedTracks.map((item) => item.id));
    savedIdsRef.current = next;
    return next;
  }, [savedTracks]);

  const totalSizeBytes = useMemo(
    () => savedTracks.reduce((sum, item) => sum + (item.sizeBytes || 0), 0),
    [savedTracks]
  );

  useEffect(() => {
    let cancelled = false;
    void listOfflineTracks().then((metas) => {
      if (cancelled) return;
      setSavedTracks(metas);
      persistOfflineMetaCache(metas);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const hasOfflineCopy = useCallback(
    (stationId: string) => savedIdsRef.current.has(stationId),
    []
  );

  const resolveOfflineBlobUrl = useCallback(
    async (stationId: string): Promise<string | null> => {
      const blob = await getOfflineTrackBlob(stationId);
      if (!blob) return null;
      return URL.createObjectURL(blob);
    },
    []
  );

  const cancelDownload = useCallback((stationId: string) => {
    const controller = abortControllersRef.current.get(stationId);
    if (controller) {
      controller.abort();
      abortControllersRef.current.delete(stationId);
    }
    setDownloadingMap((prev) => {
      if (!(stationId in prev)) return prev;
      const next = { ...prev };
      delete next[stationId];
      return next;
    });
  }, []);

  const downloadTrack = useCallback(
    async (
      station: Station
    ): Promise<{
      ok: boolean;
      error?: 'unsupported' | 'aborted' | 'network' | 'quota';
    }> => {
      if (!isOfflineSupportedEnvironment() || !isOfflineDownloadable(station)) {
        return { ok: false, error: 'unsupported' };
      }
      if (!station.streamUrl) {
        return { ok: false, error: 'unsupported' };
      }

      abortControllersRef.current.get(station.id)?.abort();
      const controller = new AbortController();
      abortControllersRef.current.set(station.id, controller);

      setDownloadingMap((prev) => ({
        ...prev,
        [station.id]: { pct: 0, loadedBytes: 0, totalBytes: 0 },
      }));

      try {
        const blob = await downloadAudioBlobWithProgress(
          station.streamUrl,
          (pct, loadedBytes, totalBytes) => {
            setDownloadingMap((prev) => {
              if (!(station.id in prev)) return prev;
              return {
                ...prev,
                [station.id]: { pct, loadedBytes, totalBytes },
              };
            });
          },
          controller.signal
        );

        const meta = await saveOfflineTrack(station, blob);
        setSavedTracks((prev) => {
          const next = [meta, ...prev.filter((item) => item.id !== meta.id)];
          persistOfflineMetaCache(next);
          return next;
        });
        return { ok: true };
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return { ok: false, error: 'aborted' };
        }
        if (err instanceof DOMException && err.name === 'QuotaExceededError') {
          return { ok: false, error: 'quota' };
        }
        return { ok: false, error: 'network' };
      } finally {
        abortControllersRef.current.delete(station.id);
        setDownloadingMap((prev) => {
          if (!(station.id in prev)) return prev;
          const next = { ...prev };
          delete next[stationIdOrKey(station.id)];
          return next;
        });
      }
    },
    []
  );

  const removeTrack = useCallback(async (stationId: string) => {
    await removeOfflineTrack(stationId).catch(() => undefined);
    setSavedTracks((prev) => {
      const next = prev.filter((item) => item.id !== stationId);
      persistOfflineMetaCache(next);
      return next;
    });
  }, []);

  const clearAll = useCallback(async () => {
    for (const controller of abortControllersRef.current.values()) {
      controller.abort();
    }
    abortControllersRef.current.clear();
    setDownloadingMap({});
    await clearAllOfflineTracks().catch(() => undefined);
    setSavedTracks([]);
    persistOfflineMetaCache([]);
  }, []);

  return {
    savedTracks,
    savedIds,
    totalSizeBytes,
    downloadingMap,
    isOfflineSupported: isOfflineSupportedEnvironment(),
    isOnline,
    hasOfflineCopy,
    resolveOfflineBlobUrl,
    downloadTrack,
    cancelDownload,
    removeTrack,
    clearAll,
  };
}

function stationIdOrKey(id: string): string {
  return id;
}
