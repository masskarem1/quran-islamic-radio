import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface TrendingEntry {
  stationId: string;
  plays: number;
}

export interface StationPulseData {
  configured: boolean;
  dayKey?: string;
  trendingToday: TrendingEntry[];
  trendingAllTime: TrendingEntry[];
  reportCounts: Record<string, number>;
  reportedBrokenIds: string[];
}

export interface ReportStationResult {
  ok: boolean;
  alreadyReported: boolean;
  reportCount: number;
}

const REPORTED_STORAGE_KEY = 'quran_radio_reported_stations';

function loadSessionReportedIds(): string[] {
  try {
    const raw = window.sessionStorage.getItem(REPORTED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveSessionReportedIds(ids: string[]) {
  try {
    window.sessionStorage.setItem(REPORTED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage failures
  }
}

export function useStationPulse() {
  const [pulseData, setPulseData] = useState<StationPulseData>({
    configured: false,
    trendingToday: [],
    trendingAllTime: [],
    reportCounts: {},
    reportedBrokenIds: [],
  });
  const [userReportedList, setUserReportedList] = useState<string[]>(() =>
    loadSessionReportedIds()
  );

  const recordedPlaysRef = useRef<Set<string>>(new Set());

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/station-pulse', { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as Partial<StationPulseData>;
      if (!json.configured) return;
      setPulseData({
        configured: true,
        dayKey: json.dayKey,
        trendingToday: Array.isArray(json.trendingToday) ? json.trendingToday : [],
        trendingAllTime: Array.isArray(json.trendingAllTime)
          ? json.trendingAllTime
          : [],
        reportCounts:
          json.reportCounts && typeof json.reportCounts === 'object'
            ? json.reportCounts
            : {},
        reportedBrokenIds: Array.isArray(json.reportedBrokenIds)
          ? json.reportedBrokenIds
          : [],
      });
    } catch {
      // Silently ignore network errors
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const recordPlay = useCallback(
    async (stationId: string) => {
      if (!stationId || recordedPlaysRef.current.has(stationId)) return;
      recordedPlaysRef.current.add(stationId);
      try {
        const res = await fetch('/api/station-pulse', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'play', stationId }),
        });
        if (!res.ok) return;
        const json = (await res.json()) as { configured?: boolean; counted?: boolean };
        if (json.configured && json.counted) {
          void refresh();
        }
      } catch {
        // Silently ignore telemetry error
      }
    },
    [refresh]
  );

  const reportBrokenStation = useCallback(
    async (stationId: string): Promise<ReportStationResult> => {
      const alreadyLocal = userReportedList.includes(stationId);
      if (!alreadyLocal) {
        const next = [...userReportedList, stationId];
        setUserReportedList(next);
        saveSessionReportedIds(next);
      }

      try {
        const res = await fetch('/api/station-pulse', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'report', stationId }),
        });
        if (!res.ok) {
          return { ok: false, alreadyReported: alreadyLocal, reportCount: 0 };
        }
        const json = (await res.json()) as {
          configured?: boolean;
          ok?: boolean;
          alreadyReported?: boolean;
          reportCount?: number;
        };
        if (json.configured && json.ok) {
          void refresh();
          return {
            ok: true,
            alreadyReported: Boolean(json.alreadyReported),
            reportCount: Number(json.reportCount) || 1,
          };
        }
      } catch {
        // Ignore network failure and return optimistic local status
      }

      return { ok: true, alreadyReported: alreadyLocal, reportCount: 1 };
    },
    [refresh, userReportedList]
  );

  const reportedBrokenIds = useMemo(
    () => new Set(pulseData.reportedBrokenIds),
    [pulseData.reportedBrokenIds]
  );

  const userReportedIds = useMemo(
    () => new Set(userReportedList),
    [userReportedList]
  );

  return {
    configured: pulseData.configured,
    trendingToday: pulseData.trendingToday,
    trendingAllTime: pulseData.trendingAllTime,
    reportCounts: pulseData.reportCounts,
    reportedBrokenIds,
    userReportedIds,
    recordPlay,
    reportBrokenStation,
    refresh,
  };
}
