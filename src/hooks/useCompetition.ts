import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QURAN_SURAHS } from '../data/recordedQuran';
import type { DayPeriod } from '../hooks/usePrayerTimes';
import type { Language, Station } from '../types/radio';
import {
  classifyStationTrack,
  computeBalancedTracksCount,
  computeEarnedBadges,
  computeSurahProgressPercent,
  computeTotalWeeklyPoints,
  createEmptyTrackSeconds,
  extractSurahNumberFromStationId,
  getCairoDayKey,
  getCompetitionWeekKey,
  getListeningMultiplier,
  isSurahFullyListened,
  KNOWLEDGE_TRACK_IDS,
  mergeSurahProgressSample,
  normalizeHalaqahCode,
  sanitizeCompletedSurahs,
  sanitizeDisplayName,
  sanitizeSurahProgressMap,
  type CommunityPulseSummary,
  type HalaqahJoinedRoom,
  type KnowledgeTrackId,
  type LeaderboardEntry,
  type SurahListeningProgress,
} from '../utils/competitionEngine';
import type { PlaybackProgressStore } from '../utils/playbackProgress';
import type { CompetitionBackupData } from '../utils/profileBackup';
import { useLocalStorage } from './useLocalStorage';

const COMPETITOR_STORAGE_KEY = 'quran_radio_competition_v1';
const VISITOR_ID_KEY = 'quran_radio_visitor_id';
const IDLE_THRESHOLD_SECONDS = 90 * 60; // 90 minutes without interaction
const SYNC_BATCH_SECONDS = 120; // Sync community minutes every 2 minutes

interface CompetitionLocalState {
  competitorId: string;
  displayName: string;
  isHiddenMode: boolean;
  optedInGlobal: boolean;
  weekKey: string;
  weeklyListeningPoints: number;
  weeklyBonusPoints: number;
  weeklyTrackSeconds: Record<KnowledgeTrackId, number>;
  allTimeTrackSeconds: Record<KnowledgeTrackId, number>;
  bakoorSecondsThisWeek: number;
  lastGoalRewardedDate: string | null;
  fridayKahfRewardedDate: string | null;
  lastQuizRewardedDate: string | null;
  totalQuizzesCompleted: number;
  completedSurahs: number[];
  surahProgress?: Record<string, SurahListeningProgress>;
  rewardedSurahsThisWeek: number[];
  khatmahCount: number;
  listenedQiraatIds: string[];
  joinedHalaqahs: HalaqahJoinedRoom[];
  activeHalaqahCode: string | null;
}

export interface CompetitionCloudSnapshot {
  configured: boolean;
  weekKey?: string;
  dayKey?: string;
  community?: CommunityPulseSummary;
  globalLeaderboard?: LeaderboardEntry[];
  selfRank?: number | null;
  selfPoints?: number | null;
  halaqah?: {
    code: string;
    name: string;
    leaderboard: LeaderboardEntry[];
  } | null;
}

function getOrCreateCompetitorId(): string {
  if (typeof window === 'undefined') return 'ssr-competitor';
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing && existing.trim()) return existing.trim();
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `comp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_ID_KEY, created);
    return created;
  } catch {
    return `comp-${Date.now()}`;
  }
}

function deriveFallbackTag(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 900;
  }
  return String(100 + Math.abs(hash));
}

function createInitialCompetitionState(): CompetitionLocalState {
  return {
    competitorId: getOrCreateCompetitorId(),
    displayName: '',
    isHiddenMode: false,
    optedInGlobal: true,
    weekKey: getCompetitionWeekKey(),
    weeklyListeningPoints: 0,
    weeklyBonusPoints: 0,
    weeklyTrackSeconds: createEmptyTrackSeconds(),
    allTimeTrackSeconds: createEmptyTrackSeconds(),
    bakoorSecondsThisWeek: 0,
    lastGoalRewardedDate: null,
    fridayKahfRewardedDate: null,
    lastQuizRewardedDate: null,
    totalQuizzesCompleted: 0,
    completedSurahs: [],
    surahProgress: {},
    rewardedSurahsThisWeek: [],
    khatmahCount: 0,
    listenedQiraatIds: [],
    joinedHalaqahs: [],
    activeHalaqahCode: null,
  };
}

function ensureCurrentWeek(prev: CompetitionLocalState): CompetitionLocalState {
  const currentWeek = getCompetitionWeekKey();
  if (prev.weekKey === currentWeek) return prev;
  return {
    ...prev,
    weekKey: currentWeek,
    weeklyListeningPoints: 0,
    weeklyBonusPoints: 0,
    weeklyTrackSeconds: createEmptyTrackSeconds(),
    bakoorSecondsThisWeek: 0,
    fridayKahfRewardedDate: null,
    rewardedSurahsThisWeek: [],
  };
}

interface UseCompetitionOptions {
  activeStation: Station;
  isPlaying: boolean;
  currentPeriod: DayPeriod;
  isFriday: boolean;
  todayMinutes: number;
  dailyGoalMinutes: number;
  streakDays: number;
  language: Language;
  progressStore?: PlaybackProgressStore;
  onToast?: (msg: string) => void;
}

export interface SurahResumeInfo {
  startAtSeconds?: number;
  startAtRatio?: number;
  positionSeconds: number;
  pct: number;
}

function getSurahDisplayName(surahNumber: number, language: Language): string {
  const found = QURAN_SURAHS.find((s) => s.number === surahNumber);
  if (!found) return String(surahNumber);
  return language === 'ar' ? found.nameAr : found.nameEn;
}

export function useCompetition({
  activeStation,
  isPlaying,
  currentPeriod,
  isFriday,
  todayMinutes,
  dailyGoalMinutes,
  streakDays,
  language,
  progressStore,
  onToast,
}: UseCompetitionOptions) {
  const [rawState, setRawState] = useLocalStorage<CompetitionLocalState>(
    COMPETITOR_STORAGE_KEY,
    createInitialCompetitionState()
  );

  // Normalize week lazily on read
  const state = useMemo(() => {
    const normalized = ensureCurrentWeek(rawState);
    return normalized.surahProgress
      ? normalized
      : { ...normalized, surahProgress: {} };
  }, [rawState]);

  const surahProgress = state.surahProgress ?? {};
  const stateRef = useRef(state);
  stateRef.current = state;
  const activeStationRef = useRef(activeStation);
  activeStationRef.current = activeStation;
  const languageRef = useRef(language);
  languageRef.current = language;

  const [cloudSnapshot, setCloudSnapshot] =
    useState<CompetitionCloudSnapshot | null>(null);
  const [isCloudLoading, setIsCloudLoading] = useState(false);
  const [halaqahError, setHalaqahError] = useState<string | null>(null);
  const [isIdlePromptOpen, setIsIdlePromptOpen] = useState(false);
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const code = normalizeHalaqahCode(
        new URLSearchParams(window.location.search).get('halaqah') || ''
      );
      return code || null;
    } catch {
      return null;
    }
  });

  const uninteractedSecondsRef = useRef(0);
  const lastActivityMarkRef = useRef(0);
  const pendingSyncSecondsRef = useRef(0);
  const lastTrackSyncedRef = useRef<KnowledgeTrackId>('quran');

  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;

  // Clean ?halaqah=CODE from URL after capturing so reload stays clean
  useEffect(() => {
    if (!pendingInviteCode || typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('halaqah')) {
        url.searchParams.delete('halaqah');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // Ignore history errors
    }
  }, [pendingInviteCode]);

  const weeklyPoints = useMemo(
    () =>
      computeTotalWeeklyPoints({
        weeklyListeningPoints: state.weeklyListeningPoints,
        weeklyBonusPoints: state.weeklyBonusPoints,
        weeklyTrackSeconds: state.weeklyTrackSeconds,
      }),
    [state.weeklyBonusPoints, state.weeklyListeningPoints, state.weeklyTrackSeconds]
  );

  const tracksBalancedCount = useMemo(
    () => computeBalancedTracksCount(state.weeklyTrackSeconds),
    [state.weeklyTrackSeconds]
  );

  const badges = useMemo(
    () =>
      computeEarnedBadges({
        weeklyTrackSeconds: state.weeklyTrackSeconds,
        allTimeTrackSeconds: state.allTimeTrackSeconds,
        bakoorSecondsThisWeek: state.bakoorSecondsThisWeek,
        fridayKahfRewarded: Boolean(state.fridayKahfRewardedDate),
        streakDays,
        completedSurahsCount: state.completedSurahs.length,
        khatmahCount: state.khatmahCount,
      }),
    [
      state.allTimeTrackSeconds,
      state.bakoorSecondsThisWeek,
      state.completedSurahs.length,
      state.fridayKahfRewardedDate,
      state.khatmahCount,
      state.weeklyTrackSeconds,
      streakDays,
    ]
  );

  const memberTag = useMemo(() => {
    const selfRow = cloudSnapshot?.globalLeaderboard?.find((e) => e.isSelf);
    if (selfRow?.memberTag) return selfRow.memberTag;
    const halaqahSelf = cloudSnapshot?.halaqah?.leaderboard?.find((e) => e.isSelf);
    if (halaqahSelf?.memberTag) return halaqahSelf.memberTag;
    return deriveFallbackTag(state.competitorId);
  }, [cloudSnapshot, state.competitorId]);

  const refreshCloud = useCallback(
    async (halaqahOverride?: string | null) => {
      if (typeof window === 'undefined') return;
      setIsCloudLoading(true);
      try {
        const params = new URLSearchParams({
          competitorId: state.competitorId,
        });
        const targetCode =
          halaqahOverride !== undefined ? halaqahOverride : state.activeHalaqahCode;
        if (targetCode) {
          params.set('halaqah', targetCode);
        }
        const res = await fetch(`/api/competition?${params.toString()}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const json = (await res.json()) as CompetitionCloudSnapshot;
        setCloudSnapshot(json);
      } catch {
        // Ignore network/offline errors
      } finally {
        setIsCloudLoading(false);
      }
    },
    [state.activeHalaqahCode, state.competitorId]
  );

  const syncWithServer = useCallback(
    async (
      deltaMinutes = 0,
      trackId: KnowledgeTrackId = 'quran',
      overrides?: Partial<{
        displayName: string;
        isHiddenMode: boolean;
        optedInGlobal: boolean;
        weeklyPoints: number;
        activeHalaqahCode: string | null;
      }>
    ) => {
      if (typeof window === 'undefined') return;
      try {
        const res = await fetch('/api/competition', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            action: 'sync',
            competitorId: state.competitorId,
            displayName: overrides?.displayName ?? state.displayName,
            isHiddenMode: overrides?.isHiddenMode ?? state.isHiddenMode,
            optedInGlobal: overrides?.optedInGlobal ?? state.optedInGlobal,
            weeklyPoints: overrides?.weeklyPoints ?? weeklyPoints,
            streakDays,
            tracksBalancedCount,
            badgesCount: badges.length,
            khatmahCount: state.khatmahCount,
            deltaMinutes,
            trackId,
            halaqahCodes: state.joinedHalaqahs.map((h) => h.code),
            activeHalaqahCode:
              overrides?.activeHalaqahCode !== undefined
                ? overrides.activeHalaqahCode
                : state.activeHalaqahCode,
          }),
        });
        if (!res.ok) return;
        const json = (await res.json()) as CompetitionCloudSnapshot;
        if (json.configured) {
          setCloudSnapshot(json);
        }
      } catch {
        // Ignore offline errors
      }
    },
    [
      badges.length,
      state.activeHalaqahCode,
      state.competitorId,
      state.displayName,
      state.isHiddenMode,
      state.joinedHalaqahs,
      state.khatmahCount,
      state.optedInGlobal,
      streakDays,
      tracksBalancedCount,
      weeklyPoints,
    ]
  );

  // Initial fetch on mount
  useEffect(() => {
    void refreshCloud();
  }, [refreshCloud]);

  // Listen for user interaction to ensure honest active-listening verification
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const markActive = () => {
      const now = Date.now();
      if (now - lastActivityMarkRef.current < 5000) return;
      lastActivityMarkRef.current = now;
      uninteractedSecondsRef.current = 0;
    };
    window.addEventListener('pointerdown', markActive, { passive: true });
    window.addEventListener('keydown', markActive, { passive: true });
    window.addEventListener('touchstart', markActive, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', markActive);
      window.removeEventListener('keydown', markActive);
      window.removeEventListener('touchstart', markActive);
    };
  }, []);

  const syncWithServerRef = useRef(syncWithServer);
  syncWithServerRef.current = syncWithServer;

  // 15-second competition accrual tick while playing
  useEffect(() => {
    if (!isPlaying) return;

    const timerId = window.setInterval(() => {
      uninteractedSecondsRef.current += 15;
      if (uninteractedSecondsRef.current >= IDLE_THRESHOLD_SECONDS) {
        setIsIdlePromptOpen(true);
        return;
      }

      const track = classifyStationTrack(activeStation);
      lastTrackSyncedRef.current = track;
      const { multiplier, isBakoor } = getListeningMultiplier({
        currentPeriod,
        isFriday,
      });
      const todayKey = getCairoDayKey();
      const stationNameCombined = `${activeStation.nameAr} ${activeStation.nameEn}`;
      const isKahfOrSeerah =
        extractSurahNumberFromStationId(activeStation.id) === 18 ||
        /كهف|kahf/i.test(stationNameCombined) ||
        track === 'seerah_fiqh';

      setRawState((prevRaw) => {
        const prev = ensureCurrentWeek(prevRaw);
        let bonusAdd = 0;
        let nextGoalDate = prev.lastGoalRewardedDate;
        let nextFridayKahfDate = prev.fridayKahfRewardedDate;

        if (todayMinutes >= dailyGoalMinutes && nextGoalDate !== todayKey) {
          bonusAdd += 50;
          nextGoalDate = todayKey;
        }
        if (isFriday && isKahfOrSeerah && nextFridayKahfDate !== todayKey) {
          bonusAdd += 50;
          nextFridayKahfDate = todayKey;
        }

        return {
          ...prev,
          weeklyListeningPoints: prev.weeklyListeningPoints + 2.5 * multiplier,
          weeklyBonusPoints: prev.weeklyBonusPoints + bonusAdd,
          weeklyTrackSeconds: {
            ...prev.weeklyTrackSeconds,
            [track]: (prev.weeklyTrackSeconds[track] ?? 0) + 15,
          },
          allTimeTrackSeconds: {
            ...prev.allTimeTrackSeconds,
            [track]: (prev.allTimeTrackSeconds[track] ?? 0) + 15,
          },
          bakoorSecondsThisWeek:
            prev.bakoorSecondsThisWeek + (isBakoor ? 15 : 0),
          lastGoalRewardedDate: nextGoalDate,
          fridayKahfRewardedDate: nextFridayKahfDate,
        };
      });

      pendingSyncSecondsRef.current += 15;
      if (pendingSyncSecondsRef.current >= SYNC_BATCH_SECONDS) {
        const minsToSync = Math.floor(pendingSyncSecondsRef.current / 60);
        pendingSyncSecondsRef.current %= 60;
        void syncWithServerRef.current(minsToSync, lastTrackSyncedRef.current);
      }
    }, 15000);

    return () => window.clearInterval(timerId);
  }, [
    activeStation,
    currentPeriod,
    dailyGoalMinutes,
    isFriday,
    isPlaying,
    setRawState,
    todayMinutes,
  ]);

  const surahTrackerRef = useRef<{
    stationId: string;
    surahNum: number | null;
    lastMediaTime: number;
    lastDuration: number;
    lastWallMs: number;
    pendingAddedSeconds: number;
    lastSavedWallMs: number;
  }>({
    stationId: activeStation.id,
    surahNum: extractSurahNumberFromStationId(activeStation.id),
    lastMediaTime: 0,
    lastDuration: 0,
    lastWallMs: 0,
    pendingAddedSeconds: 0,
    lastSavedWallMs: 0,
  });

  const commitSurahProgress = useCallback(
    (
      surahNumber: number,
      sample: {
        stationId: string;
        positionSeconds: number;
        durationSeconds: number;
        addedListenedSeconds: number;
        forceResetPosition?: boolean;
        markEndedCompleted?: boolean;
      }
    ) => {
      if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
        return;
      }
      const prevSnap = stateRef.current;
      const alreadyDone = prevSnap.completedSurahs.includes(surahNumber);
      const prevEntry = (prevSnap.surahProgress ?? {})[String(surahNumber)];
      const preview = mergeSurahProgressSample(prevEntry, sample);
      const shouldCompleteNow =
        !alreadyDone && (preview.newlyCompleted || Boolean(sample.markEndedCompleted));
      const willFinishKhatmah =
        shouldCompleteNow && prevSnap.completedSurahs.length + 1 >= 114;

      setRawState((prevRaw) => {
        const prev = ensureCurrentWeek(prevRaw);
        const progressMap = { ...(prev.surahProgress ?? {}) };
        const merged = mergeSurahProgressSample(
          progressMap[String(surahNumber)],
          sample
        );
        const nextEntry: SurahListeningProgress =
          sample.forceResetPosition || sample.markEndedCompleted
            ? {
                ...merged.next,
                positionSeconds: 0,
                ...(sample.markEndedCompleted && merged.next.durationSeconds > 0
                  ? { listenedSeconds: merged.next.durationSeconds }
                  : {}),
              }
            : merged.next;

        const isDoneAlready = prev.completedSurahs.includes(surahNumber);
        const completeNow =
          !isDoneAlready &&
          (merged.newlyCompleted || Boolean(sample.markEndedCompleted));

        if (!completeNow) {
          progressMap[String(surahNumber)] = nextEntry;
          return {
            ...prev,
            surahProgress: progressMap,
          };
        }

        const nextSurahs = [...prev.completedSurahs, surahNumber].sort(
          (a, b) => a - b
        );
        const alreadyRewarded = prev.rewardedSurahsThisWeek.includes(surahNumber);
        const surahBonus = alreadyRewarded ? 0 : 15;
        const nextRewarded = alreadyRewarded
          ? prev.rewardedSurahsThisWeek
          : [...prev.rewardedSurahsThisWeek, surahNumber];

        if (nextSurahs.length >= 114) {
          return {
            ...prev,
            completedSurahs: [],
            surahProgress: {},
            khatmahCount: prev.khatmahCount + 1,
            weeklyBonusPoints: prev.weeklyBonusPoints + surahBonus + 500,
            rewardedSurahsThisWeek: nextRewarded,
          };
        }

        progressMap[String(surahNumber)] = {
          ...nextEntry,
          positionSeconds: 0,
        };
        return {
          ...prev,
          completedSurahs: nextSurahs,
          surahProgress: progressMap,
          weeklyBonusPoints: prev.weeklyBonusPoints + surahBonus,
          rewardedSurahsThisWeek: nextRewarded,
        };
      });

      const lang = languageRef.current;
      const surahLabel = getSurahDisplayName(surahNumber, lang);
      if (willFinishKhatmah) {
        const nextKhatmahNum = prevSnap.khatmahCount + 1;
        onToastRef.current?.(
          lang === 'ar'
            ? `ما شاء الله! أتممت الختمة رقم ${nextKhatmahNum} للمصحف كاملًا (114 سورة) +500 نقطة!`
            : `MashaAllah! Completed full 114-Surah Khatmah #${nextKhatmahNum} (+500 pts)!`
        );
      } else if (shouldCompleteNow) {
        onToastRef.current?.(
          lang === 'ar'
            ? `تقبّل الله! اكتمل سماع سورة ${surahLabel} بالكامل وسُجّلت في ختمتك (+15 نقطة).`
            : `Completed listening to Surah ${surahLabel} — added to your Khatmah (+15 pts)!`
        );
      }
    },
    [setRawState]
  );

  const flushSurahTracker = useCallback(
    (forceResetPosition = false) => {
      const tracker = surahTrackerRef.current;
      if (!tracker.surahNum) return;
      if (tracker.lastDuration <= 0 && tracker.pendingAddedSeconds <= 0) return;

      const added = tracker.pendingAddedSeconds;
      const pos = tracker.lastMediaTime;
      const dur = tracker.lastDuration;
      const stId = tracker.stationId;
      const sNum = tracker.surahNum;

      tracker.pendingAddedSeconds = 0;
      tracker.lastSavedWallMs = Date.now();

      commitSurahProgress(sNum, {
        stationId: stId,
        positionSeconds: pos,
        durationSeconds: dur,
        addedListenedSeconds: added,
        forceResetPosition,
      });
    },
    [commitSurahProgress]
  );

  // Subscribe to PlaybackProgressStore for genuine cumulative Surah tracking
  useEffect(() => {
    if (!progressStore) return;

    const handleProgressSample = () => {
      const snap = progressStore.getSnapshot();
      const station = activeStationRef.current;
      const surahNum = extractSurahNumberFromStationId(station.id);
      const now = Date.now();
      const tracker = surahTrackerRef.current;

      if (tracker.stationId !== station.id) {
        tracker.stationId = station.id;
        tracker.surahNum = surahNum;
        tracker.lastMediaTime = snap.isSeekable ? snap.currentTime : 0;
        tracker.lastDuration = snap.isSeekable ? snap.duration : 0;
        tracker.lastWallMs = now;
        tracker.pendingAddedSeconds = 0;
        tracker.lastSavedWallMs = now;
        return;
      }

      if (!surahNum || !snap.isSeekable || snap.duration <= 0) {
        return;
      }

      if (tracker.lastWallMs === 0) {
        tracker.lastMediaTime = snap.currentTime;
        tracker.lastDuration = snap.duration;
        tracker.lastWallMs = now;
        tracker.lastSavedWallMs = now;
        return;
      }

      const mediaDelta = snap.currentTime - tracker.lastMediaTime;
      const wallDelta = Math.max(0, (now - tracker.lastWallMs) / 1000);
      // Only credit genuine forward playback (ignore seek jumps while allowing background throttle)
      const maxPlausibleAdvance = Math.min(15, wallDelta * 1.6 + 1.8);
      if (mediaDelta > 0 && mediaDelta <= maxPlausibleAdvance) {
        tracker.pendingAddedSeconds += mediaDelta;
      }

      tracker.lastMediaTime = snap.currentTime;
      tracker.lastDuration = snap.duration;
      tracker.lastWallMs = now;

      const prevEntry = (stateRef.current.surahProgress ?? {})[String(surahNum)];
      const baseListened = prevEntry?.listenedSeconds ?? 0;
      const crossedCompletion =
        !stateRef.current.completedSurahs.includes(surahNum) &&
        isSurahFullyListened(baseListened + tracker.pendingAddedSeconds, snap.duration);

      if (crossedCompletion || now - tracker.lastSavedWallMs >= 5000) {
        flushSurahTracker(false);
      }
    };

    const unsubscribe = progressStore.subscribe(handleProgressSample);
    return unsubscribe;
  }, [flushSurahTracker, progressStore]);

  // Flush tracker when switching stations, pausing, or backgrounding the tab
  useEffect(() => {
    const prevTracker = surahTrackerRef.current;
    if (prevTracker.stationId !== activeStation.id) {
      flushSurahTracker(false);
      const nextSurah = extractSurahNumberFromStationId(activeStation.id);
      const snap = progressStore?.getSnapshot();
      surahTrackerRef.current = {
        stationId: activeStation.id,
        surahNum: nextSurah,
        lastMediaTime: snap?.isSeekable ? snap.currentTime : 0,
        lastDuration: snap?.isSeekable ? snap.duration : 0,
        lastWallMs: Date.now(),
        pendingAddedSeconds: 0,
        lastSavedWallMs: Date.now(),
      };
    }
  }, [activeStation.id, flushSurahTracker, progressStore]);

  useEffect(() => {
    if (!isPlaying) {
      flushSurahTracker(false);
    }
  }, [flushSurahTracker, isPlaying]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSurahTracker(false);
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, [flushSurahTracker]);

  const handleSurahTrackEnded = useCallback(
    (endedStation: Station) => {
      const surahNum = extractSurahNumberFromStationId(endedStation.id);
      if (!surahNum) return;

      const tracker = surahTrackerRef.current;
      const added =
        tracker.stationId === endedStation.id ? tracker.pendingAddedSeconds : 0;
      const snap = progressStore?.getSnapshot();
      const dur =
        tracker.stationId === endedStation.id && tracker.lastDuration > 0
          ? tracker.lastDuration
          : snap?.duration ?? 0;

      if (tracker.stationId === endedStation.id) {
        tracker.pendingAddedSeconds = 0;
        tracker.lastMediaTime = 0;
        tracker.lastSavedWallMs = Date.now();
      }

      const prevSnap = stateRef.current;
      const alreadyDone = prevSnap.completedSurahs.includes(surahNum);
      const prevEntry = (prevSnap.surahProgress ?? {})[String(surahNum)];
      const preview = mergeSurahProgressSample(prevEntry, {
        stationId: endedStation.id,
        positionSeconds: dur,
        durationSeconds: dur,
        addedListenedSeconds: added,
      });

      const shortComplete = dur > 0 && dur <= 35 && added > 0;
      const markEndedCompleted =
        !alreadyDone && (preview.newlyCompleted || shortComplete);

      commitSurahProgress(surahNum, {
        stationId: endedStation.id,
        positionSeconds: 0,
        durationSeconds: dur,
        addedListenedSeconds: added,
        forceResetPosition: true,
        markEndedCompleted,
      });

      if (!alreadyDone && !markEndedCompleted && preview.next.durationSeconds > 0) {
        const pct = computeSurahProgressPercent(preview.next, false);
        const lang = languageRef.current;
        const surahLabel = getSurahDisplayName(surahNum, lang);
        onToastRef.current?.(
          lang === 'ar'
            ? `سمعت ${pct}% من سورة ${surahLabel} حتى الآن — أتمّ ما تبقى لتُسجّل في ختمتك.`
            : `Listened to ${pct}% of Surah ${surahLabel} so far — finish the remaining part to complete it.`
        );
      }
    },
    [commitSurahProgress, progressStore]
  );

  const getSurahResumeInfo = useCallback(
    (surahNumber: number, stationId: string): SurahResumeInfo | null => {
      const snap = stateRef.current;
      if (snap.completedSurahs.includes(surahNumber)) return null;
      const entry = (snap.surahProgress ?? {})[String(surahNumber)];
      if (!entry || entry.positionSeconds <= 3) return null;
      if (
        entry.durationSeconds > 0 &&
        entry.positionSeconds >= entry.durationSeconds - 4
      ) {
        return null;
      }

      const pct = computeSurahProgressPercent(entry, false);
      if (entry.stationId === stationId) {
        return {
          startAtSeconds: entry.positionSeconds,
          positionSeconds: entry.positionSeconds,
          pct,
        };
      }
      if (entry.durationSeconds > 0) {
        return {
          startAtRatio: entry.positionSeconds / entry.durationSeconds,
          positionSeconds: entry.positionSeconds,
          pct,
        };
      }
      return null;
    },
    []
  );

  const confirmStillListening = useCallback(() => {
    uninteractedSecondsRef.current = 0;
    lastActivityMarkRef.current = Date.now();
    setIsIdlePromptOpen(false);
  }, []);

  const updateProfile = useCallback(
    async (updates: {
      displayName?: string;
      isHiddenMode?: boolean;
      optedInGlobal?: boolean;
    }) => {
      const nextDisplayName =
        updates.displayName !== undefined
          ? sanitizeDisplayName(updates.displayName)
          : state.displayName;
      const nextHidden =
        updates.isHiddenMode !== undefined
          ? updates.isHiddenMode
          : state.isHiddenMode;
      const nextOptedIn =
        updates.optedInGlobal !== undefined
          ? updates.optedInGlobal
          : state.optedInGlobal;

      setRawState((prev) => ({
        ...ensureCurrentWeek(prev),
        displayName: nextDisplayName,
        isHiddenMode: nextHidden,
        optedInGlobal: nextOptedIn,
      }));

      await syncWithServer(0, 'quran', {
        displayName: nextDisplayName,
        isHiddenMode: nextHidden,
        optedInGlobal: nextOptedIn,
      });
    },
    [
      setRawState,
      state.displayName,
      state.isHiddenMode,
      state.optedInGlobal,
      syncWithServer,
    ]
  );

  const createHalaqah = useCallback(
    async (rawName: string): Promise<HalaqahJoinedRoom | null> => {
      const name = sanitizeDisplayName(rawName).slice(0, 40);
      if (name.length < 2) {
        setHalaqahError(
          language === 'ar'
            ? 'اكتب اسمًا مناسبًا للحلقة (حرفين على الأقل).'
            : 'Please enter a Halaqah name (at least 2 characters).'
        );
        return null;
      }

      setHalaqahError(null);
      setIsCloudLoading(true);
      try {
        const res = await fetch('/api/competition', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            action: 'create_halaqah',
            competitorId: state.competitorId,
            halaqahName: name,
            displayName: state.displayName,
            isHiddenMode: state.isHiddenMode,
            optedInGlobal: state.optedInGlobal,
            weeklyPoints,
            streakDays,
            tracksBalancedCount,
            badgesCount: badges.length,
            khatmahCount: state.khatmahCount,
          }),
        });
        const json = (await res.json()) as CompetitionCloudSnapshot & {
          ok?: boolean;
          error?: string;
        };
        if (!json.configured) {
          setHalaqahError(
            language === 'ar'
              ? 'ميزة الحلقات السحابية تتطلب اتصالاً بخادم Vercel/Upstash.'
              : 'Cloud Halaqahs require an active Vercel/Upstash connection.'
          );
          return null;
        }
        if (!res.ok || !json.halaqah) {
          setHalaqahError(
            language === 'ar'
              ? 'تعذّر إنشاء الحلقة الآن، حاول مرة أخرى.'
              : 'Could not create Halaqah right now. Please retry.'
          );
          return null;
        }

        const room: HalaqahJoinedRoom = {
          code: json.halaqah.code,
          name: json.halaqah.name,
          joinedAt: new Date().toISOString(),
        };

        setRawState((prev) => ({
          ...ensureCurrentWeek(prev),
          joinedHalaqahs: [
            room,
            ...prev.joinedHalaqahs.filter((h) => h.code !== room.code),
          ].slice(0, 10),
          activeHalaqahCode: room.code,
        }));
        setCloudSnapshot(json);
        return room;
      } catch {
        setHalaqahError(
          language === 'ar'
            ? 'تعذّر الاتصال بالخادم.'
            : 'Network error while creating Halaqah.'
        );
        return null;
      } finally {
        setIsCloudLoading(false);
      }
    },
    [
      badges.length,
      language,
      setRawState,
      state.competitorId,
      state.displayName,
      state.isHiddenMode,
      state.khatmahCount,
      state.optedInGlobal,
      streakDays,
      tracksBalancedCount,
      weeklyPoints,
    ]
  );

  const joinHalaqah = useCallback(
    async (rawCode: string): Promise<HalaqahJoinedRoom | null> => {
      const code = normalizeHalaqahCode(rawCode);
      if (!code) {
        setHalaqahError(
          language === 'ar'
            ? 'أدخل كود الحلقة المكون من 6 أحرف أو أرقام.'
            : 'Please enter a valid 6-character Halaqah code.'
        );
        return null;
      }

      setHalaqahError(null);
      setIsCloudLoading(true);
      try {
        const res = await fetch('/api/competition', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            action: 'join_halaqah',
            competitorId: state.competitorId,
            code,
            displayName: state.displayName,
            isHiddenMode: state.isHiddenMode,
            optedInGlobal: state.optedInGlobal,
            weeklyPoints,
            streakDays,
            tracksBalancedCount,
            badgesCount: badges.length,
            khatmahCount: state.khatmahCount,
          }),
        });
        const json = (await res.json()) as CompetitionCloudSnapshot & {
          ok?: boolean;
          error?: string;
        };
        if (res.status === 404 || json.error === 'not_found') {
          setHalaqahError(
            language === 'ar'
              ? `لم يتم العثور على حلقة بالكود (\u2066${code}\u2069). تأكد من الكود وحاول مجددًا.`
              : `No Halaqah found with code "${code}". Check the code and retry.`
          );
          return null;
        }
        if (!json.configured || !json.halaqah) {
          setHalaqahError(
            language === 'ar'
              ? 'تعذّر الانضمام للحلقة حاليًا.'
              : 'Could not join Halaqah right now.'
          );
          return null;
        }

        const room: HalaqahJoinedRoom = {
          code: json.halaqah.code,
          name: json.halaqah.name,
          joinedAt: new Date().toISOString(),
        };

        setRawState((prev) => ({
          ...ensureCurrentWeek(prev),
          joinedHalaqahs: [
            room,
            ...prev.joinedHalaqahs.filter((h) => h.code !== room.code),
          ].slice(0, 10),
          activeHalaqahCode: room.code,
        }));
        setCloudSnapshot(json);
        return room;
      } catch {
        setHalaqahError(
          language === 'ar'
            ? 'تعذّر الاتصال بالخادم.'
            : 'Network error while joining Halaqah.'
        );
        return null;
      } finally {
        setIsCloudLoading(false);
      }
    },
    [
      badges.length,
      language,
      setRawState,
      state.competitorId,
      state.displayName,
      state.isHiddenMode,
      state.khatmahCount,
      state.optedInGlobal,
      streakDays,
      tracksBalancedCount,
      weeklyPoints,
    ]
  );

  const leaveHalaqah = useCallback(
    (code: string) => {
      setRawState((prev) => {
        const remaining = prev.joinedHalaqahs.filter((h) => h.code !== code);
        const nextActive =
          prev.activeHalaqahCode === code
            ? remaining[0]?.code ?? null
            : prev.activeHalaqahCode;
        return {
          ...prev,
          joinedHalaqahs: remaining,
          activeHalaqahCode: nextActive,
        };
      });
    },
    [setRawState]
  );

  const setActiveHalaqahCode = useCallback(
    (code: string | null) => {
      setRawState((prev) => ({ ...prev, activeHalaqahCode: code }));
      void refreshCloud(code);
    },
    [refreshCloud, setRawState]
  );

  const applySurahUpdate = useCallback(
    (surahNumber: number, mode: 'mark' | 'toggle') => {
      if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
        return;
      }

      let finishedKhatmahCount: number | null = null;

      setRawState((prevRaw) => {
        const prev = ensureCurrentWeek(prevRaw);
        const alreadyDone = prev.completedSurahs.includes(surahNumber);

        if (mode === 'mark' && alreadyDone) {
          return prev;
        }

        if (mode === 'toggle' && alreadyDone) {
          const nextProgress = { ...(prev.surahProgress ?? {}) };
          delete nextProgress[String(surahNumber)];
          return {
            ...prev,
            completedSurahs: prev.completedSurahs.filter((n) => n !== surahNumber),
            surahProgress: nextProgress,
          };
        }

        const nextSurahs = [...prev.completedSurahs, surahNumber].sort((a, b) => a - b);
        const alreadyRewarded = prev.rewardedSurahsThisWeek.includes(surahNumber);
        const surahBonus = alreadyRewarded ? 0 : 15;
        const nextRewarded = alreadyRewarded
          ? prev.rewardedSurahsThisWeek
          : [...prev.rewardedSurahsThisWeek, surahNumber];

        if (nextSurahs.length >= 114) {
          finishedKhatmahCount = prev.khatmahCount + 1;
          return {
            ...prev,
            completedSurahs: [],
            surahProgress: {},
            khatmahCount: finishedKhatmahCount,
            weeklyBonusPoints: prev.weeklyBonusPoints + surahBonus + 500,
            rewardedSurahsThisWeek: nextRewarded,
          };
        }

        return {
          ...prev,
          completedSurahs: nextSurahs,
          weeklyBonusPoints: prev.weeklyBonusPoints + surahBonus,
          rewardedSurahsThisWeek: nextRewarded,
        };
      });

      if (finishedKhatmahCount !== null) {
        onToastRef.current?.(
          language === 'ar'
            ? `ما شاء الله! أتممت الختمة رقم ${finishedKhatmahCount} للمصحف كاملًا (114 سورة) +500 نقطة!`
            : `MashaAllah! Completed full 114-Surah Khatmah #${finishedKhatmahCount} (+500 pts)!`
        );
      }
    },
    [language, setRawState]
  );

  const markSurahCompleted = useCallback(
    (surahNumber: number) => applySurahUpdate(surahNumber, 'mark'),
    [applySurahUpdate]
  );

  const toggleSurahCompleted = useCallback(
    (surahNumber: number) => applySurahUpdate(surahNumber, 'toggle'),
    [applySurahUpdate]
  );

  const resetCurrentKhatmah = useCallback(() => {
    setRawState((prev) => ({
      ...ensureCurrentWeek(prev),
      completedSurahs: [],
      surahProgress: {},
    }));
  }, [setRawState]);

  const recordQuizCompletion = useCallback(
    (correctCount: number): number => {
      const cleanCorrect = Math.max(0, Math.min(3, Math.round(correctCount)));
      const todayKey = getCairoDayKey();
      let pointsAwarded = 0;

      setRawState((prevRaw) => {
        const prev = ensureCurrentWeek(prevRaw);
        const canRewardToday = prev.lastQuizRewardedDate !== todayKey;
        pointsAwarded = canRewardToday ? cleanCorrect * 20 : 0;

        return {
          ...prev,
          totalQuizzesCompleted: prev.totalQuizzesCompleted + 1,
          lastQuizRewardedDate: canRewardToday ? todayKey : prev.lastQuizRewardedDate,
          weeklyBonusPoints: prev.weeklyBonusPoints + pointsAwarded,
        };
      });

      void syncWithServer(0, 'quran');
      return pointsAwarded;
    },
    [setRawState, syncWithServer]
  );

  const weeklyTrackMinutes = useMemo(() => {
    const out: Record<KnowledgeTrackId, number> = {
      quran: 0,
      tafsir: 0,
      hadith: 0,
      seerah_fiqh: 0,
    };
    for (const id of KNOWLEDGE_TRACK_IDS) {
      out[id] = Math.floor((state.weeklyTrackSeconds[id] ?? 0) / 60);
    }
    return out;
  }, [state.weeklyTrackSeconds]);

  const allTimeTrackMinutes = useMemo(() => {
    const out: Record<KnowledgeTrackId, number> = {
      quran: 0,
      tafsir: 0,
      hadith: 0,
      seerah_fiqh: 0,
    };
    for (const id of KNOWLEDGE_TRACK_IDS) {
      out[id] = Math.floor((state.allTimeTrackSeconds[id] ?? 0) / 60);
    }
    return out;
  }, [state.allTimeTrackSeconds]);

  const exportPayload: CompetitionBackupData = useMemo(
    () => ({
      displayName: state.displayName,
      isHiddenMode: state.isHiddenMode,
      optedInGlobal: state.optedInGlobal,
      allTimeTrackSeconds: state.allTimeTrackSeconds,
      completedSurahs: state.completedSurahs,
      surahProgress,
      khatmahCount: state.khatmahCount,
      listenedQiraatIds: state.listenedQiraatIds,
      totalQuizzesCompleted: state.totalQuizzesCompleted,
      joinedHalaqahs: state.joinedHalaqahs,
    }),
    [state, surahProgress]
  );

  const mergeImportedCompetition = useCallback(
    (incoming?: CompetitionBackupData) => {
      if (!incoming) return;
      setRawState((prevRaw) => {
        const prev = ensureCurrentWeek(prevRaw);
        const mergedSurahs = Array.from(
          new Set([
            ...prev.completedSurahs,
            ...sanitizeCompletedSurahs(incoming.completedSurahs),
          ])
        ).sort((a, b) => a - b);

        const nextSurahProgress = { ...(prev.surahProgress ?? {}) };
        const cleanIncomingProgress = sanitizeSurahProgressMap(
          incoming.surahProgress
        );
        for (const [key, incEntry] of Object.entries(cleanIncomingProgress)) {
          const cur = nextSurahProgress[key];
          if (!cur || incEntry.listenedSeconds > cur.listenedSeconds) {
            nextSurahProgress[key] = incEntry;
          }
        }

        const mergedTrackSeconds = { ...prev.allTimeTrackSeconds };
        for (const id of KNOWLEDGE_TRACK_IDS) {
          mergedTrackSeconds[id] = Math.max(
            mergedTrackSeconds[id] ?? 0,
            incoming.allTimeTrackSeconds?.[id] ?? 0
          );
        }

        const mergedRooms = [...prev.joinedHalaqahs];
        const seenCodes = new Set(mergedRooms.map((r) => r.code));
        for (const room of incoming.joinedHalaqahs ?? []) {
          if (!seenCodes.has(room.code)) {
            mergedRooms.push(room);
            seenCodes.add(room.code);
          }
        }

        return {
          ...prev,
          displayName: prev.displayName || incoming.displayName || '',
          completedSurahs: mergedSurahs.length >= 114 ? [] : mergedSurahs,
          surahProgress: mergedSurahs.length >= 114 ? {} : nextSurahProgress,
          khatmahCount: Math.max(prev.khatmahCount, incoming.khatmahCount ?? 0),
          allTimeTrackSeconds: mergedTrackSeconds,
          totalQuizzesCompleted: Math.max(
            prev.totalQuizzesCompleted,
            incoming.totalQuizzesCompleted ?? 0
          ),
          joinedHalaqahs: mergedRooms.slice(0, 10),
        };
      });
    },
    [setRawState]
  );

  const multiplierInfo = useMemo(
    () => getListeningMultiplier({ currentPeriod, isFriday }),
    [currentPeriod, isFriday]
  );

  return {
    competitorId: state.competitorId,
    memberTag,
    displayName: state.displayName,
    isHiddenMode: state.isHiddenMode,
    optedInGlobal: state.optedInGlobal,
    weekKey: state.weekKey,
    weeklyPoints,
    tracksBalancedCount,
    weeklyTrackSeconds: state.weeklyTrackSeconds,
    weeklyTrackMinutes,
    allTimeTrackMinutes,
    badges,
    completedSurahs: state.completedSurahs,
    surahProgress,
    khatmahCount: state.khatmahCount,
    totalQuizzesCompleted: state.totalQuizzesCompleted,
    hasEarnedQuizRewardToday: state.lastQuizRewardedDate === getCairoDayKey(),
    multiplierInfo,
    joinedHalaqahs: state.joinedHalaqahs,
    activeHalaqahCode: state.activeHalaqahCode,
    cloudSnapshot,
    isCloudLoading,
    halaqahError,
    isIdlePromptOpen,
    pendingInviteCode,
    clearPendingInviteCode: () => setPendingInviteCode(null),
    clearHalaqahError: () => setHalaqahError(null),
    confirmStillListening,
    refreshCloud,
    updateProfile,
    createHalaqah,
    joinHalaqah,
    leaveHalaqah,
    setActiveHalaqahCode,
    markSurahCompleted,
    toggleSurahCompleted,
    resetCurrentKhatmah,
    handleSurahTrackEnded,
    getSurahResumeInfo,
    recordQuizCompletion,
    exportPayload,
    mergeImportedCompetition,
  };
}
