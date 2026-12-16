import { useCallback, useEffect, useMemo } from 'react';
import type { Station } from '../types/radio';
import { useLocalStorage } from './useLocalStorage';

export interface ListeningStatsState {
  dailyGoalMinutes: number;
  dailySeconds: Record<string, number>;
  stationSeconds: Record<string, number>;
}

const DEFAULT_STATS: ListeningStatsState = {
  dailyGoalMinutes: 30,
  dailySeconds: {},
  stationSeconds: {},
};

function toDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function useListeningStats(
  activeStation: Station,
  isPlaying: boolean,
  allStations: Station[]
) {
  const [stats, setStats] = useLocalStorage<ListeningStatsState>(
    'quran_radio_stats_v1',
    DEFAULT_STATS
  );

  // Increment listening duration every 15 seconds while actively playing
  useEffect(() => {
    if (!isPlaying) return;

    const intervalId = window.setInterval(() => {
      const todayKey = toDateKey();
      setStats((prev) => {
        const nextDaily: Record<string, number> = {
          ...prev.dailySeconds,
          [todayKey]: (prev.dailySeconds[todayKey] ?? 0) + 15,
        };

        // Prune older than 60 entries
        const keys = Object.keys(nextDaily).sort();
        if (keys.length > 60) {
          for (const k of keys.slice(0, keys.length - 60)) {
            delete nextDaily[k];
          }
        }

        return {
          ...prev,
          dailySeconds: nextDaily,
          stationSeconds: {
            ...prev.stationSeconds,
            [activeStation.id]: (prev.stationSeconds[activeStation.id] ?? 0) + 15,
          },
        };
      });
    }, 15000);

    return () => window.clearInterval(intervalId);
  }, [activeStation.id, isPlaying, setStats]);

  const setDailyGoalMinutes = useCallback(
    (minutes: number) => {
      setStats((prev) => ({ ...prev, dailyGoalMinutes: minutes }));
    },
    [setStats]
  );

  const mergeImportedStats = useCallback(
    (incoming: Partial<ListeningStatsState>) => {
      setStats((prev) => {
        const nextDaily = { ...prev.dailySeconds };
        for (const [k, v] of Object.entries(incoming.dailySeconds ?? {})) {
          nextDaily[k] = Math.max(nextDaily[k] ?? 0, v);
        }
        const keys = Object.keys(nextDaily).sort();
        if (keys.length > 60) {
          for (const k of keys.slice(0, keys.length - 60)) {
            delete nextDaily[k];
          }
        }

        const nextStations = { ...prev.stationSeconds };
        for (const [k, v] of Object.entries(incoming.stationSeconds ?? {})) {
          nextStations[k] = Math.max(nextStations[k] ?? 0, v);
        }

        const nextGoal =
          typeof incoming.dailyGoalMinutes === 'number' &&
          incoming.dailyGoalMinutes >= 5 &&
          incoming.dailyGoalMinutes <= 240
            ? incoming.dailyGoalMinutes
            : prev.dailyGoalMinutes;

        return {
          dailyGoalMinutes: nextGoal,
          dailySeconds: nextDaily,
          stationSeconds: nextStations,
        };
      });
    },
    [setStats]
  );

  const summary = useMemo(() => {
    const todayKey = toDateKey();
    const todaySeconds = stats.dailySeconds[todayKey] ?? 0;
    const todayMinutes = Math.floor(todaySeconds / 60);
    const goalSeconds = Math.max(60, stats.dailyGoalMinutes * 60);
    const goalProgressPct = Math.min(
      100,
      Math.round((todaySeconds / goalSeconds) * 100)
    );

    const totalSeconds = Object.values(stats.dailySeconds).reduce(
      (sum, val) => sum + val,
      0
    );
    const totalMinutes = Math.floor(totalSeconds / 60);

    // Calculate consecutive listening days ending today (or yesterday if not started today yet)
    let streakDays = 0;
    const cursor = new Date();
    if ((stats.dailySeconds[toDateKey(cursor)] ?? 0) < 30) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while ((stats.dailySeconds[toDateKey(cursor)] ?? 0) >= 30 && streakDays < 365) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    const stationMap = new Map(allStations.map((s) => [s.id, s]));
    const topStations = Object.entries(stats.stationSeconds)
      .sort((a, b) => b[1] - a[1])
      .map(([id, secs]) => {
        const station = stationMap.get(id);
        return station ? { station, minutes: Math.max(1, Math.round(secs / 60)) } : null;
      })
      .filter((x): x is { station: Station; minutes: number } => Boolean(x))
      .slice(0, 5);

    return {
      dailyGoalMinutes: stats.dailyGoalMinutes,
      todaySeconds,
      todayMinutes,
      goalProgressPct,
      streakDays,
      totalMinutes,
      topStations,
    };
  }, [allStations, stats]);

  return {
    ...summary,
    rawStats: stats,
    setDailyGoalMinutes,
    mergeImportedStats,
  };
}
