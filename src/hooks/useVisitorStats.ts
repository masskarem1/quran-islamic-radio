import { useCallback, useEffect, useRef, useState } from 'react';

export interface VisitorHistoryEntry {
  key: string;
  visits: number;
}

export interface VisitorStatsData {
  configured: boolean;
  timezone?: string;
  keys?: {
    day: string;
    month: string;
    year: string;
  };
  unique?: {
    today: number;
    month: number;
    year: number;
    forever: number;
  };
  visits?: {
    today: number;
    month: number;
    year: number;
    forever: number;
  };
  history?: {
    daily: VisitorHistoryEntry[];
    monthly: VisitorHistoryEntry[];
    yearly: VisitorHistoryEntry[];
  };
}

const VISITOR_ID_KEY = 'quran_radio_visitor_id';

function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `v-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
    window.localStorage.setItem(VISITOR_ID_KEY, created);
    return created;
  } catch {
    return `anon-${Date.now()}`;
  }
}

function getTodayStorageKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return `quran_radio_visit_recorded_${parts}`;
}

export function useVisitorStats() {
  const [data, setData] = useState<VisitorStatsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const lastFetchedAtRef = useRef<number>(0);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/visitors', { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as VisitorStatsData;
      lastFetchedAtRef.current = Date.now();
      setData(json);
    } catch {
      // Ignore network/offline errors
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const sessionKey = getTodayStorageKey();
    let alreadyRecorded = false;
    try {
      alreadyRecorded = window.sessionStorage.getItem(sessionKey) === '1';
    } catch {
      alreadyRecorded = false;
    }

    const run = async () => {
      setIsLoading(true);
      try {
        const res = alreadyRecorded
          ? await fetch('/api/visitors', { cache: 'no-store' })
          : await fetch('/api/visitors', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ visitorId: getOrCreateVisitorId() }),
            });

        if (!res.ok || cancelled) return;
        const json = (await res.json()) as VisitorStatsData;
        if (cancelled) return;
        lastFetchedAtRef.current = Date.now();
        setData(json);

        if (!alreadyRecorded && json.configured) {
          try {
            window.sessionStorage.setItem(sessionKey, '1');
          } catch {
            // ignore
          }
        }
      } catch {
        // Ignore network/offline errors
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void run();

    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastFetchedAtRef.current > 60_000
      ) {
        void refresh();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refresh]);

  return {
    data,
    isLoading,
    refresh,
  };
}
