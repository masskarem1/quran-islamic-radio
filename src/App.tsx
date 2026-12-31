import {
  lazy,
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  BookMarked,
  CheckCircle2,
  Gauge,
  Home,
  Radio,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_STATION_ID,
  MASPERO_STATIONS,
} from './data/masperoStations';
import { TRANSLATIONS } from './i18n/translations';
import type {
  FilterCategory,
  Language,
  PlaybackStatus,
  Station,
  Theme,
} from './types/radio';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useNativeAudioPlayer } from './hooks/useNativeAudioPlayer';
import { useSleepTimer } from './hooks/useSleepTimer';
import { useMasperoPopup } from './hooks/useMasperoPopup';
import { useDocumentPip } from './hooks/useDocumentPip';
import { usePrayerTimes } from './hooks/usePrayerTimes';
import { useListeningStats } from './hooks/useListeningStats';
import { useMediaSession } from './hooks/useMediaSession';
import { useVisitorStats } from './hooks/useVisitorStats';
import { useStationPulse } from './hooks/useStationPulse';
import { useQuranReminders } from './hooks/useQuranReminders';
import { useCompetition } from './hooks/useCompetition';
import { useMobileBackNavigation } from './hooks/useMobileBackNavigation';
import { useOfflineLibrary } from './hooks/useOfflineLibrary';
import { useAdminCatalog } from './hooks/useAdminCatalog';
import {
  applyAdminCatalog,
  isAdminEntryUrl,
} from './utils/adminCatalog';
import { QURAN_SURAHS } from './data/recordedQuran';
import {
  createRecordedQuranStation,
  FALLBACK_QURAN_VOICE,
} from './services/recordedQuran';
import {
  classifyStationTrack,
  extractSurahNumberFromStationId,
  type KnowledgeTrackId,
} from './utils/competitionEngine';
import {
  clampSeekTime,
  formatPlaybackTime,
  getNextCycledRepeatTarget,
  sanitizeRepeatTarget,
  type RepeatTarget,
} from './utils/playbackProgress';
import {
  fetchWebIslamicStations,
  getCachedWebStations,
} from './services/islamicRadioDirectory';
import {
  matchesFuzzy,
  matchesMood,
  type SmartMoodId,
} from './utils/arabicNormalize';
import type { ConciergeAction } from './utils/aiConcierge';
import {
  buildProfileBackup,
  parseAndValidateProfileBackup,
} from './utils/profileBackup';
import { type DailymotionBridgeHandle } from './components/DailymotionPlayerBridge';
import { type SoundCloudBridgeHandle } from './components/SoundCloudPlayerBridge';
import { Header, type AppSection } from './components/Header';
import { WelcomeHub } from './components/WelcomeHub';
import { SmartCompanionBar } from './components/SmartCompanionBar';
import { NowPlayingDeck } from './components/NowPlayingDeck';
import { RecentlyPlayedStrip } from './components/RecentlyPlayedStrip';
import { TrendingStationsStrip } from './components/TrendingStationsStrip';
import { MoodPickerStrip } from './components/MoodPickerStrip';
import { CategoryFilterBar } from './components/CategoryFilterBar';
import { StationCard } from './components/StationCard';
import { MiniPlayerBar } from './components/MiniPlayerBar';
import { PipPlayerContent } from './components/PipPlayerContent';
import { RecordedQuranSection } from './components/RecordedQuranSection';
import { OfflineLibraryModal } from './components/OfflineLibraryModal';
import { useIsSeekable } from './components/SeekBar';

const AddStationModal = lazy(() =>
  import('./components/AddStationModal').then((m) => ({
    default: m.AddStationModal,
  }))
);
const ShortcutsModal = lazy(() =>
  import('./components/ShortcutsModal').then((m) => ({
    default: m.ShortcutsModal,
  }))
);
const ListeningStatsModal = lazy(() =>
  import('./components/ListeningStatsModal').then((m) => ({
    default: m.ListeningStatsModal,
  }))
);
const AiConciergeModal = lazy(() =>
  import('./components/AiConciergeModal').then((m) => ({
    default: m.AiConciergeModal,
  }))
);
const VisitorStatsModal = lazy(() =>
  import('./components/VisitorStatsModal').then((m) => ({
    default: m.VisitorStatsModal,
  }))
);
const AdhkarModal = lazy(() =>
  import('./components/AdhkarModal').then((m) => ({
    default: m.AdhkarModal,
  }))
);
const DrivingModeOverlay = lazy(() =>
  import('./components/DrivingModeOverlay').then((m) => ({
    default: m.DrivingModeOverlay,
  }))
);
const RemindersModal = lazy(() =>
  import('./components/RemindersModal').then((m) => ({
    default: m.RemindersModal,
  }))
);
const CompetitionModal = lazy(() =>
  import('./components/CompetitionModal').then((m) => ({
    default: m.CompetitionModal,
  }))
);
const AdminManagerModal = lazy(() =>
  import('./components/AdminManagerModal').then((m) => ({
    default: m.AdminManagerModal,
  }))
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [language, setLanguage] = useLocalStorage<Language>('maspero_lang', 'ar');
  const [theme, setTheme] = useLocalStorage<Theme>('maspero_theme', 'dark');
  const [favorites, setFavorites] = useLocalStorage<string[]>('maspero_favorites', []);
  const [recentlyPlayedIds, setRecentlyPlayedIds] = useLocalStorage<string[]>(
    'maspero_recent',
    []
  );
  const [customStations, setCustomStations] = useLocalStorage<Station[]>(
    'maspero_custom_stations',
    []
  );
  const [lastStationId, setLastStationId] = useLocalStorage<string>(
    'maspero_last_station',
    DEFAULT_STATION_ID
  );
  const [volume, setVolume] = useLocalStorage<number>('maspero_volume', 0.85);
  const [muted, setMuted] = useState(false);
  const [selectedRecordedQuran, setSelectedRecordedQuran] =
    useState<Station | null>(null);
  const [recordedQuranPlaylist, setRecordedQuranPlaylist] = useState<Station[]>([]);
  const [activeSection, setActiveSection] = useState<AppSection>(() => {
    if (typeof window !== 'undefined') {
      const stationParam = new URLSearchParams(window.location.search).get('station');
      if (stationParam) return 'radio';
    }
    return 'welcome';
  });

  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('all');
  const [selectedMood, setSelectedMood] = useState<SmartMoodId | null>(null);
  const deferredSelectedMood = useDeferredValue(selectedMood);
  const [searchQuery, setSearchQuery] = useState('');
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [hasStartedDailymotion, setHasStartedDailymotion] = useState(false);
  const [hasStartedSoundCloud, setHasStartedSoundCloud] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isVisitorsOpen, setIsVisitorsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdhkarOpen, setIsAdhkarOpen] = useState(false);
  const [isDrivingModeOpen, setIsDrivingModeOpen] = useState(false);
  const [isRemindersOpen, setIsRemindersOpen] = useState(false);
  const [isCompetitionOpen, setIsCompetitionOpen] = useState(false);
  const [isOfflineOpen, setIsOfflineOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(() =>
    typeof window !== 'undefined' ? isAdminEntryUrl(window.location) : false
  );
  const [adminPreviewStation, setAdminPreviewStation] = useState<Station | null>(
    null
  );
  const [smartToast, setSmartToast] = useState<string | null>(null);
  const [showMiniBar, setShowMiniBar] = useState(false);
  const [autoFailover, setAutoFailover] = useLocalStorage<boolean>(
    'quran_radio_auto_failover',
    true
  );
  const [rawRepeatTarget, setRawRepeatTarget] = useLocalStorage<RepeatTarget>(
    'quran_radio_repeat_target_v2',
    null
  );
  const repeatTarget = useMemo(
    () => sanitizeRepeatTarget(rawRepeatTarget),
    [rawRepeatTarget]
  );
  const [repeatPlayNumber, setRepeatPlayNumber] = useState(1);
  const repeatTargetRef = useRef<RepeatTarget>(repeatTarget);
  const repeatPlayNumberRef = useRef(repeatPlayNumber);
  repeatTargetRef.current = repeatTarget;
  repeatPlayNumberRef.current = repeatPlayNumber;
  const [dataSaverMode, setDataSaverMode] = useLocalStorage<boolean>(
    'quran_radio_data_saver',
    false
  );
  const [installPromptEvent, setInstallPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  const [webStations, setWebStations] = useState<Station[]>(
    () => getCachedWebStations().stations
  );
  const [isDirectoryLoading, setIsDirectoryLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState(false);
  const [visibleCount, setVisibleCount] = useState(48);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const deckWrapperRef = useRef<HTMLDivElement | null>(null);
  const dmBridgeRef = useRef<DailymotionBridgeHandle | null>(null);
  const scBridgeRef = useRef<SoundCloudBridgeHandle | null>(null);
  const failoverCooldownRef = useRef<number>(0);
  const pendingDeepLinkIdRef = useRef<string | null>(
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('station')
      : null
  );

  const t = TRANSLATIONS[language];
  const adminCatalog = useAdminCatalog();
  const offlineLib = useOfflineLibrary();

  const baseDirectoryStations = useMemo(
    () => [...MASPERO_STATIONS, ...webStations],
    [webStations]
  );

  const allStations = useMemo(
    () => [
      ...applyAdminCatalog(baseDirectoryStations, adminCatalog.catalog),
      ...customStations,
    ],
    [adminCatalog.catalog, baseDirectoryStations, customStations]
  );

  useEffect(() => {
    const targetId = pendingDeepLinkIdRef.current;
    if (!targetId) return;
    const matched = allStations.find((s) => s.id === targetId);
    if (matched) {
      setLastStationId(matched.id);
      pendingDeepLinkIdRef.current = null;
    }
  }, [allStations, setLastStationId]);

  // Capture PWA install prompt when available
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleInstallPwa = useCallback(async () => {
    if (!installPromptEvent) return;
    await installPromptEvent.prompt();
    setInstallPromptEvent(null);
  }, [installPromptEvent]);

  const loadWebDirectory = useCallback(
    async (forceRefresh = false) => {
      setIsDirectoryLoading(true);
      setDirectoryError(false);
      try {
        const result = await fetchWebIslamicStations(
          MASPERO_STATIONS,
          forceRefresh
        );
        setWebStations(result.stations);
      } catch {
        setDirectoryError(true);
      } finally {
        setIsDirectoryLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadWebDirectory(false);
  }, [loadWebDirectory]);

  useEffect(() => {
    setVisibleCount(48);
  }, [selectedCategory, selectedMood, searchQuery]);

  const activeStation = useMemo(
    () =>
      adminPreviewStation ??
      selectedRecordedQuran ??
      allStations.find((s) => s.id === lastStationId) ??
      allStations[0] ??
      MASPERO_STATIONS[0],
    [adminPreviewStation, allStations, lastStationId, selectedRecordedQuran]
  );

  const handlePauseAllRef = useRef<() => void>(() => {});
  const sleepTimer = useSleepTimer(() => {
    handlePauseAllRef.current();
    setSmartToast(t.sleepExpiredToast);
  });

  const effectiveVolume = useMemo(
    () => Number((volume * sleepTimer.fadeMultiplier).toFixed(3)),
    [sleepTimer.fadeMultiplier, volume]
  );

  const handleStreamFailoverRef = useRef<(failed: Station) => void>(() => {});
  const handleTrackEndedRef = useRef<(ended: Station, willRepeat: boolean) => void>(
    () => {}
  );
  const handleShouldRepeatOnEndRef = useRef<() => boolean>(() => false);
  const handleShouldRepeatOnEnd = useCallback(
    () => handleShouldRepeatOnEndRef.current(),
    []
  );

  const nativePlayer = useNativeAudioPlayer({
    station: activeStation,
    volume: effectiveVolume,
    muted,
    shouldRepeatOnEnd: handleShouldRepeatOnEnd,
    hasOfflineCopy: offlineLib.hasOfflineCopy,
    resolveOfflineUrl: offlineLib.resolveOfflineBlobUrl,
    onStatusChange: setStatus,
    onStreamFailed: (failed) => handleStreamFailoverRef.current(failed),
    onTrackEnded: (ended, willRepeat) =>
      handleTrackEndedRef.current(ended, willRepeat),
  });
  const isActiveSeekable = useIsSeekable(nativePlayer.progressStore);

  useEffect(() => {
    repeatPlayNumberRef.current = 1;
    setRepeatPlayNumber(1);
  }, [activeStation.id]);

  const masperoPopup = useMasperoPopup();
  const pip = useDocumentPip({
    language,
    theme,
    title: `${t.appName} — ${language === 'ar' ? activeStation.nameAr : activeStation.nameEn}`,
  });

  // Sync HTML dir, lang, and theme class
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Observe main deck visibility for MiniPlayerBar
  useEffect(() => {
    const el = deckWrapperRef.current;
    if (!el) {
      setShowMiniBar(false);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setShowMiniBar(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeSection, selectedRecordedQuran]);

  const recordRecentlyPlayed = useCallback(
    (stationId: string) => {
      setRecentlyPlayedIds((prev) =>
        [stationId, ...prev.filter((id) => id !== stationId)].slice(0, 6)
      );
    },
    [setRecentlyPlayedIds]
  );

  const handlePauseAll = useCallback(() => {
    if (activeStation.streamType === 'dailymotion') {
      dmBridgeRef.current?.pause();
    } else if (activeStation.streamType === 'soundcloud') {
      scBridgeRef.current?.pause();
    } else {
      nativePlayer.pause();
    }
    setStatus('paused');
  }, [activeStation.streamType, nativePlayer]);

  handlePauseAllRef.current = handlePauseAll;

  const prayer = usePrayerTimes((prayerName) => {
    if (status === 'playing' || status === 'loading') {
      handlePauseAll();
      setSmartToast(t.smart.adhanPausedToast(t.smart.prayers[prayerName]));
    }
  });

  const stats = useListeningStats(
    activeStation,
    status === 'playing',
    allStations
  );

  const visitorStats = useVisitorStats();
  const stationPulse = useStationPulse();
  const reminders = useQuranReminders({
    t,
    language,
    todayMinutes: stats.todayMinutes,
    dailyGoalMinutes: stats.dailyGoalMinutes,
    isPlaying: status === 'playing',
    onInAppReminder: (msg) => setSmartToast(msg),
  });

  const competition = useCompetition({
    activeStation,
    isPlaying: status === 'playing',
    currentPeriod: prayer.currentPeriod,
    isFriday: prayer.isFriday,
    todayMinutes: stats.todayMinutes,
    dailyGoalMinutes: stats.dailyGoalMinutes,
    streakDays: stats.streakDays,
    language,
    progressStore: nativePlayer.progressStore,
    onToast: (msg) => setSmartToast(msg),
  });

  useEffect(() => {
    if (competition.pendingInviteCode) {
      setIsCompetitionOpen(true);
    }
  }, [competition.pendingInviteCode]);

  // Auto-dismiss floating toast after 3.5 seconds
  useEffect(() => {
    if (!smartToast) return;
    const timerId = window.setTimeout(() => {
      setSmartToast(null);
    }, 3500);
    return () => window.clearTimeout(timerId);
  }, [smartToast]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncAdminUrl = () => {
      if (isAdminEntryUrl(window.location)) {
        setIsAdminOpen(true);
      }
    };
    window.addEventListener('popstate', syncAdminUrl);
    window.addEventListener('hashchange', syncAdminUrl);
    return () => {
      window.removeEventListener('popstate', syncAdminUrl);
      window.removeEventListener('hashchange', syncAdminUrl);
    };
  }, []);

  const handleCloseAdmin = useCallback(() => {
    setIsAdminOpen(false);
    if (adminPreviewStation) {
      nativePlayer.stop();
      setHasStartedDailymotion(false);
      setHasStartedSoundCloud(false);
      setAdminPreviewStation(null);
      setStatus('idle');
    }
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.pathname.replace(/\/+$/, '') === '/admin') {
        url.pathname = '/';
      }
      url.searchParams.delete('admin');
      if (url.hash === '#admin') {
        url.hash = '';
      }
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history errors
    }
  }, [adminPreviewStation, nativePlayer]);

  const hasOpenModal =
    isMobileMenuOpen ||
    isAdminOpen ||
    isDrivingModeOpen ||
    isOfflineOpen ||
    isCompetitionOpen ||
    isAiOpen ||
    isAdhkarOpen ||
    isRemindersOpen ||
    isStatsOpen ||
    isVisitorsOpen ||
    isAddModalOpen ||
    isShortcutsOpen;

  const handleCloseTopModal = useCallback(() => {
    if (isMobileMenuOpen) setIsMobileMenuOpen(false);
    else if (isAdminOpen) handleCloseAdmin();
    else if (isDrivingModeOpen) setIsDrivingModeOpen(false);
    else if (isOfflineOpen) setIsOfflineOpen(false);
    else if (isCompetitionOpen) setIsCompetitionOpen(false);
    else if (isAiOpen) setIsAiOpen(false);
    else if (isAdhkarOpen) setIsAdhkarOpen(false);
    else if (isRemindersOpen) setIsRemindersOpen(false);
    else if (isStatsOpen) setIsStatsOpen(false);
    else if (isVisitorsOpen) setIsVisitorsOpen(false);
    else if (isAddModalOpen) setIsAddModalOpen(false);
    else if (isShortcutsOpen) setIsShortcutsOpen(false);
  }, [
    handleCloseAdmin,
    isAddModalOpen,
    isAdhkarOpen,
    isAdminOpen,
    isAiOpen,
    isCompetitionOpen,
    isDrivingModeOpen,
    isMobileMenuOpen,
    isOfflineOpen,
    isRemindersOpen,
    isShortcutsOpen,
    isStatsOpen,
    isVisitorsOpen,
  ]);

  const mobileBack = useMobileBackNavigation({
    activeSection,
    hasOpenModal,
    onCloseTopModal: handleCloseTopModal,
    onSetSectionFromBack: setActiveSection,
    onPromptExitToast: () => setSmartToast(t.backPressAgainToExit),
  });

  const navigateToSection = useCallback(
    (nextSection: AppSection) => {
      mobileBack.recordSectionChange(activeSection, nextSection);
      setActiveSection(nextSection);
    },
    [activeSection, mobileBack]
  );

  useEffect(() => {
    if (status !== 'playing' || selectedRecordedQuran) return;
    const playedId = activeStation.id;
    const timerId = window.setTimeout(() => {
      void stationPulse.recordPlay(playedId);
    }, 10000);
    return () => window.clearTimeout(timerId);
  }, [activeStation.id, selectedRecordedQuran, stationPulse.recordPlay, status]);

  const handleReportBroken = useCallback(async () => {
    const stationName =
      language === 'ar' ? activeStation.nameAr : activeStation.nameEn;
    const res = await stationPulse.reportBrokenStation(activeStation.id);
    if (res.alreadyReported) {
      setSmartToast(t.pulse.reportAlreadyToast(stationName));
    } else {
      setSmartToast(t.pulse.reportSuccessToast(stationName));
    }
  }, [
    activeStation.id,
    activeStation.nameAr,
    activeStation.nameEn,
    language,
    stationPulse.reportBrokenStation,
    t.pulse,
  ]);

  const handleSelectStation = useCallback(
    (station: Station) => {
      setAdminPreviewStation(null);
      setSelectedRecordedQuran(null);
      setRecordedQuranPlaylist([]);
      pendingDeepLinkIdRef.current = null;
      setLastStationId(station.id);
      recordRecentlyPlayed(station.id);
      masperoPopup.clearBlockedNotice();
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('station', station.id);
        window.history.replaceState({}, '', url.toString());
      } catch {
        // Ignore history errors in restricted contexts
      }

      if (station.streamType === 'maspero-portal') {
        nativePlayer.stop();
        setHasStartedDailymotion(false);
        setHasStartedSoundCloud(false);
        setStatus('idle');
        if (masperoPopup.isPopupOpen) {
          masperoPopup.openPopup(station);
        }
        return;
      }

      masperoPopup.closePopup();

      if (station.streamType === 'dailymotion') {
        nativePlayer.stop();
        setHasStartedSoundCloud(false);
        setHasStartedDailymotion(true);
        setStatus('loading');
        if (activeStation.id === station.id && hasStartedDailymotion) {
          if (status === 'playing' || status === 'ad') {
            dmBridgeRef.current?.pause();
            setStatus('paused');
          } else {
            dmBridgeRef.current?.play();
          }
        } else {
          // Switching to another Dailymotion station; DailymotionPlayerBridge updates via videoId prop
          dmBridgeRef.current?.play();
        }
      } else if (station.streamType === 'soundcloud') {
        nativePlayer.stop();
        setHasStartedDailymotion(false);
        setHasStartedSoundCloud(true);
        setStatus('loading');
        if (activeStation.id === station.id && hasStartedSoundCloud) {
          if (status === 'playing' || status === 'ad') {
            scBridgeRef.current?.pause();
            setStatus('paused');
          } else {
            scBridgeRef.current?.play();
          }
        } else {
          // Switching to another SoundCloud station; SoundCloudPlayerBridge updates via key/trackUrl
          scBridgeRef.current?.play();
        }
      } else {
        setHasStartedDailymotion(false);
        setHasStartedSoundCloud(false);
        if (activeStation.id === station.id && status === 'playing') {
          nativePlayer.pause();
        } else {
          nativePlayer.loadAndPlay(station);
        }
      }
    },
    [
      activeStation.id,
      hasStartedDailymotion,
      hasStartedSoundCloud,
      masperoPopup,
      nativePlayer,
      recordRecentlyPlayed,
      setLastStationId,
      status,
    ]
  );

  const handleSelectRecordedQuran = useCallback(
    (recording: Station, playlist: Station[]) => {
      if (
        selectedRecordedQuran?.id === recording.id &&
        (status === 'playing' || status === 'loading')
      ) {
        nativePlayer.pause();
        return;
      }
      pendingDeepLinkIdRef.current = null;
      setAdminPreviewStation(null);
      setSelectedRecordedQuran(recording);
      setRecordedQuranPlaylist(playlist);
      setHasStartedDailymotion(false);
      setHasStartedSoundCloud(false);
      masperoPopup.closePopup();
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('station');
        window.history.replaceState({}, '', url.toString());
      } catch {
        // Ignore history errors in restricted contexts
      }
      const surahNum = extractSurahNumberFromStationId(recording.id);
      const resumeInfo = surahNum
        ? competition.getSurahResumeInfo(surahNum, recording.id)
        : null;
      nativePlayer.loadAndPlay(recording, resumeInfo ?? undefined);
      if (resumeInfo && resumeInfo.positionSeconds > 5 && surahNum) {
        const surahMeta = QURAN_SURAHS.find((s) => s.number === surahNum);
        const surahLabel = surahMeta
          ? language === 'ar'
            ? surahMeta.nameAr
            : surahMeta.nameEn
          : String(surahNum);
        setSmartToast(
          t.competition.surahResumeToast(
            surahLabel,
            formatPlaybackTime(resumeInfo.positionSeconds),
            resumeInfo.pct
          )
        );
      }
    },
    [
      competition,
      language,
      masperoPopup,
      nativePlayer,
      selectedRecordedQuran?.id,
      status,
      t.competition,
    ]
  );

  const handleSetRepeatTarget = useCallback(
    (next: RepeatTarget) => {
      const clean = sanitizeRepeatTarget(next);
      repeatTargetRef.current = clean;
      repeatPlayNumberRef.current = 1;
      setRepeatPlayNumber(1);
      setRawRepeatTarget(clean);
    },
    [setRawRepeatTarget]
  );

  const handleCycleRepeat = useCallback(() => {
    handleSetRepeatTarget(getNextCycledRepeatTarget(repeatTarget));
  }, [handleSetRepeatTarget, repeatTarget]);

  handleShouldRepeatOnEndRef.current = () => {
    const target = repeatTargetRef.current;
    if (target === null) return false;
    if (target === 'infinite') {
      const nextCount = repeatPlayNumberRef.current + 1;
      repeatPlayNumberRef.current = nextCount;
      setRepeatPlayNumber(nextCount);
      return true;
    }
    const current = repeatPlayNumberRef.current;
    if (current < target) {
      const nextCount = current + 1;
      repeatPlayNumberRef.current = nextCount;
      setRepeatPlayNumber(nextCount);
      return true;
    }
    repeatPlayNumberRef.current = 1;
    setRepeatPlayNumber(1);
    setSmartToast(t.seek.repeatFinishedToast(target));
    return false;
  };

  const handleToggleRepeatForStation = useCallback(
    (station: Station) => {
      if (station.id === activeStation.id && !selectedRecordedQuran) {
        handleCycleRepeat();
        return;
      }
      if (repeatTarget === null) {
        handleSetRepeatTarget('infinite');
      } else {
        repeatPlayNumberRef.current = 1;
        setRepeatPlayNumber(1);
      }
      handleSelectStation(station);
    },
    [
      activeStation.id,
      handleCycleRepeat,
      handleSelectStation,
      handleSetRepeatTarget,
      repeatTarget,
      selectedRecordedQuran,
    ]
  );

  const handleToggleRepeatForSurah = useCallback(
    (recording: Station, playlist: Station[]) => {
      if (selectedRecordedQuran?.id === recording.id) {
        handleCycleRepeat();
        return;
      }
      if (repeatTarget === null) {
        handleSetRepeatTarget('infinite');
      } else {
        repeatPlayNumberRef.current = 1;
        setRepeatPlayNumber(1);
      }
      handleSelectRecordedQuran(recording, playlist);
    },
    [
      handleCycleRepeat,
      handleSelectRecordedQuran,
      handleSetRepeatTarget,
      repeatTarget,
      selectedRecordedQuran?.id,
    ]
  );

  const handleToggleOfflineSave = useCallback(
    async (station: Station) => {
      if (offlineLib.downloadingMap[station.id]) {
        offlineLib.cancelDownload(station.id);
        return;
      }
      const label = language === 'ar' ? station.nameAr : station.nameEn;
      if (offlineLib.savedIds.has(station.id)) {
        await offlineLib.removeTrack(station.id);
        setSmartToast(t.offline.removedToast(label));
        return;
      }
      const res = await offlineLib.downloadTrack(station);
      if (res.ok) {
        setSmartToast(t.offline.savedToast(label));
      } else if (res.error === 'quota') {
        setSmartToast(t.offline.quotaToast);
      } else if (res.error !== 'aborted') {
        setSmartToast(t.offline.failedToast);
      }
    },
    [language, offlineLib, t.offline]
  );

  const handlePlayOfflineTrack = useCallback(
    (station: Station) => {
      if (
        station.id === activeStation.id &&
        (status === 'playing' || status === 'loading')
      ) {
        nativePlayer.pause();
        return;
      }
      if (station.id.startsWith('recorded-quran-')) {
        const savedPlaylist = offlineLib.savedTracks
          .map((item) => item.station)
          .filter((item) => item.id.startsWith('recorded-quran-'));
        handleSelectRecordedQuran(
          station,
          savedPlaylist.length > 0 ? savedPlaylist : [station]
        );
        navigateToSection('recorded');
        return;
      }
      navigateToSection('radio');
      handleSelectStation(station);
    },
    [
      activeStation.id,
      handleSelectRecordedQuran,
      handleSelectStation,
      nativePlayer,
      navigateToSection,
      offlineLib.savedTracks,
      status,
    ]
  );

  const handleStopAdminPreview = useCallback(() => {
    nativePlayer.stop();
    dmBridgeRef.current?.pause();
    scBridgeRef.current?.pause();
    setHasStartedDailymotion(false);
    setHasStartedSoundCloud(false);
    setAdminPreviewStation(null);
    setStatus('idle');
  }, [nativePlayer]);

  const handlePreviewAdminStation = useCallback(
    (station: Station) => {
      dmBridgeRef.current?.pause();
      scBridgeRef.current?.pause();
      setHasStartedDailymotion(false);
      setHasStartedSoundCloud(false);
      setSelectedRecordedQuran(null);

      if (station.streamType === 'maspero-portal') {
        nativePlayer.stop();
        setAdminPreviewStation(null);
        masperoPopup.openPopup(station);
        return;
      }

      masperoPopup.closePopup();
      setAdminPreviewStation(station);

      if (
        station.streamType === 'dailymotion' ||
        station.streamType === 'soundcloud'
      ) {
        nativePlayer.stop();
        setStatus('loading');
        return;
      }

      nativePlayer.loadAndPlay(station);
    },
    [masperoPopup, nativePlayer]
  );

  const handleShareStation = useCallback(async () => {
    const stationName =
      language === 'ar' ? activeStation.nameAr : activeStation.nameEn;
    const shareUrl = selectedRecordedQuran?.streamUrl
      ? selectedRecordedQuran.streamUrl
      : `${window.location.origin}/?station=${encodeURIComponent(
          activeStation.id
        )}`;

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        await navigator.share({
          title: `${stationName} — ${t.appName}`,
          text:
            language === 'ar'
              ? `استمع الآن إلى ${stationName} بث مباشر:`
              : `Listen to ${stationName}:`,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard?.writeText(shareUrl);
    } catch {
      // Ignore clipboard failures in restricted browsers
    }
    setSmartToast(t.shareCopiedToast(stationName));
  }, [
    activeStation.id,
    activeStation.nameAr,
    activeStation.nameEn,
    language,
    selectedRecordedQuran,
    t,
  ]);

  const handleTogglePlay = useCallback(() => {
    if (activeStation.streamType === 'maspero-portal') {
      masperoPopup.openPopup(activeStation);
      return;
    }

    const isCurrentlyPlaying = status === 'playing' || status === 'ad';

    if (activeStation.streamType === 'dailymotion') {
      nativePlayer.stop();
      if (!hasStartedDailymotion) {
        setHasStartedDailymotion(true);
        if (!selectedRecordedQuran) recordRecentlyPlayed(activeStation.id);
        setStatus('loading');
        return;
      }
      if (isCurrentlyPlaying) {
        dmBridgeRef.current?.pause();
        setStatus('paused');
      } else {
        if (!selectedRecordedQuran) recordRecentlyPlayed(activeStation.id);
        dmBridgeRef.current?.play();
      }
      return;
    }

    if (activeStation.streamType === 'soundcloud') {
      nativePlayer.stop();
      if (!hasStartedSoundCloud) {
        setHasStartedSoundCloud(true);
        if (!selectedRecordedQuran) recordRecentlyPlayed(activeStation.id);
        setStatus('loading');
        return;
      }
      if (isCurrentlyPlaying) {
        scBridgeRef.current?.pause();
        setStatus('paused');
      } else {
        if (!selectedRecordedQuran) recordRecentlyPlayed(activeStation.id);
        scBridgeRef.current?.play();
      }
      return;
    }

    if (isCurrentlyPlaying) {
      nativePlayer.pause();
    } else {
      if (!selectedRecordedQuran) recordRecentlyPlayed(activeStation.id);
      nativePlayer.play();
    }
  }, [
    activeStation,
    hasStartedDailymotion,
    hasStartedSoundCloud,
    masperoPopup,
    nativePlayer,
    recordRecentlyPlayed,
    selectedRecordedQuran,
    status,
  ]);

  const filteredStations = useMemo(() => {
    const query = searchQuery.trim();
    const list = allStations.filter((station) => {
      if (selectedCategory === 'favorites' && !favorites.includes(station.id)) {
        return false;
      }
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favorites' &&
        station.category !== selectedCategory
      ) {
        return false;
      }
      if (deferredSelectedMood && !matchesMood(station, deferredSelectedMood)) {
        return false;
      }
      if (
        dataSaverMode &&
        !(typeof station.bitrate === 'number' && station.bitrate <= 64)
      ) {
        return false;
      }
      if (!query) return true;
      const searchable = `${station.nameAr} ${station.nameEn} ${station.descriptionAr} ${station.descriptionEn} ${station.country ?? ''}`;
      return matchesFuzzy(searchable, query);
    });

    if (stationPulse.reportedBrokenIds.size === 0) {
      return list;
    }

    return [...list].sort((a, b) => {
      const aBroken = stationPulse.reportedBrokenIds.has(a.id) ? 1 : 0;
      const bBroken = stationPulse.reportedBrokenIds.has(b.id) ? 1 : 0;
      return aBroken - bBroken;
    });
  }, [
    allStations,
    dataSaverMode,
    favorites,
    searchQuery,
    selectedCategory,
    deferredSelectedMood,
    stationPulse.reportedBrokenIds,
  ]);

  const activeFavoriteIds = useMemo(() => {
    const validIds = new Set(allStations.map((s) => s.id));
    return favorites.filter((id) => validIds.has(id));
  }, [allStations, favorites]);

  const categoryCounts = useMemo<Partial<Record<FilterCategory, number>>>(() => {
    const counts: Partial<Record<FilterCategory, number>> = {
      favorites: activeFavoriteIds.length,
      quran: 0,
      tafsir: 0,
      adhkar: 0,
      islamic: 0,
      translations: 0,
      custom: customStations.length,
    };
    for (const s of allStations) {
      counts[s.category] = (counts[s.category] ?? 0) + 1;
    }
    return counts;
  }, [activeFavoriteIds.length, allStations, customStations.length]);

  const visibleStations = useMemo(
    () => filteredStations.slice(0, visibleCount),
    [filteredStations, visibleCount]
  );

  const stepStation = useCallback(
    (direction: 1 | -1) => {
      if (selectedRecordedQuran) {
        const currentRecordingIndex = recordedQuranPlaylist.findIndex(
          (recording) => recording.id === selectedRecordedQuran.id
        );
        if (currentRecordingIndex >= 0 && recordedQuranPlaylist.length > 0) {
          const nextRecordingIndex =
            (currentRecordingIndex + direction + recordedQuranPlaylist.length) %
            recordedQuranPlaylist.length;
          handleSelectRecordedQuran(
            recordedQuranPlaylist[nextRecordingIndex],
            recordedQuranPlaylist
          );
          return;
        }
      }
      const list = filteredStations.length > 0 ? filteredStations : allStations;
      if (list.length === 0) return;
      const idx = list.findIndex((s) => s.id === activeStation.id);
      const nextIdx =
        idx === -1
          ? 0
          : (idx + direction + list.length) % list.length;
      handleSelectStation(list[nextIdx]);
    },
    [
      activeStation.id,
      allStations,
      filteredStations,
      handleSelectRecordedQuran,
      handleSelectStation,
      recordedQuranPlaylist,
      selectedRecordedQuran,
    ]
  );

  // Record cumulative Surah completion & advance to the next recorded Quran Surah
  handleTrackEndedRef.current = (endedStation: Station, willRepeat: boolean) => {
    if (endedStation.id.startsWith('recorded-quran-')) {
      competition.handleSurahTrackEnded(endedStation);
    }
    if (willRepeat) {
      return;
    }
    if (
      !endedStation.id.startsWith('recorded-quran-') ||
      recordedQuranPlaylist.length <= 1
    ) {
      return;
    }
    const currentIndex = recordedQuranPlaylist.findIndex(
      (recording) => recording.id === endedStation.id
    );
    if (currentIndex >= 0 && currentIndex + 1 < recordedQuranPlaylist.length) {
      handleSelectRecordedQuran(
        recordedQuranPlaylist[currentIndex + 1],
        recordedQuranPlaylist
      );
    }
  };

  // Automatic stream failover if a live station fails/stalls
  handleStreamFailoverRef.current = (failed: Station) => {
    if (failed.id.startsWith('recorded-quran-')) return;
    if (!autoFailover) return;
    const nowMs = Date.now();
    if (nowMs - failoverCooldownRef.current < 20000) return;
    failoverCooldownRef.current = nowMs;

    const candidates = allStations.filter(
      (s) =>
        s.id !== failed.id &&
        !stationPulse.reportedBrokenIds.has(s.id) &&
        (s.streamType === 'audio' || s.streamType === 'hls') &&
        s.category === failed.category
    );
    const fallback = candidates[0] ?? MASPERO_STATIONS[0];
    if (!fallback || fallback.id === failed.id) return;

    const fromName = language === 'ar' ? failed.nameAr : failed.nameEn;
    const toName = language === 'ar' ? fallback.nameAr : fallback.nameEn;
    setSmartToast(t.smart.failoverToast(fromName, toName));
    handleSelectStation(fallback);
  };

  useMediaSession({
    station: activeStation,
    status,
    language,
    appName: t.appName,
    onPlay: () => {
      if (status !== 'playing') handleTogglePlay();
    },
    onPause: handlePauseAll,
    onPrevious: () => stepStation(-1),
    onNext: () => stepStation(1),
  });

  const handlePlayPeriodSuggestion = useCallback(() => {
    let candidates: Station[] = [];
    if (prayer.isFriday && prayer.currentPeriod === 'midday') {
      candidates = allStations.filter((s) => matchesMood(s, 'egyptian'));
    } else if (prayer.currentPeriod === 'fajr_morning') {
      candidates = allStations.filter(
        (s) => /اذكار الصباح|أذكار الصباح/i.test(s.nameAr) || matchesMood(s, 'calm')
      );
    } else if (prayer.currentPeriod === 'asr_evening') {
      candidates = allStations.filter(
        (s) => /اذكار المساء|أذكار المساء/i.test(s.nameAr) || s.category === 'tafsir'
      );
    } else {
      candidates = allStations.filter((s) => matchesMood(s, 'calm'));
    }

    const pick = candidates[0] ?? MASPERO_STATIONS[0];
    if (pick) handleSelectStation(pick);
  }, [allStations, handleSelectStation, prayer.currentPeriod, prayer.isFriday]);

  const handleSurpriseMe = useCallback(() => {
    const pool = (filteredStations.length > 1 ? filteredStations : allStations).filter(
      (s) => s.id !== activeStation.id
    );
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    handleSelectStation(pick);
  }, [activeStation.id, allStations, filteredStations, handleSelectStation]);

  const handleExecuteConciergeAction = useCallback(
    (action: ConciergeAction) => {
      if (action.type === 'play_station') {
        navigateToSection('radio');
        handleSelectStation(action.station);
      } else if (action.type === 'set_sleep_timer') {
        setSmartToast(null);
        sleepTimer.setTimer(action.minutes);
      } else if (action.type === 'select_mood') {
        navigateToSection('radio');
        setSelectedMood(action.mood);
      }
    },
    [handleSelectStation, navigateToSection, sleepTimer]
  );

  const handleCycleSleepTimer = useCallback(() => {
    const order: Array<number | null> = [null, 15, 30, 60];
    const idx = order.indexOf(sleepTimer.selectedMinutes);
    const next = order[(idx + 1) % order.length];
    setSmartToast(null);
    sleepTimer.setTimer(next);
  }, [sleepTimer]);

  const handlePlayCompetitionTrack = useCallback(
    (track: KnowledgeTrackId) => {
      const candidate =
        allStations.find(
          (s) =>
            classifyStationTrack(s) === track &&
            !stationPulse.reportedBrokenIds.has(s.id) &&
            (s.streamType === 'audio' || s.streamType === 'hls')
        ) ??
        allStations.find((s) => classifyStationTrack(s) === track) ??
        MASPERO_STATIONS[0];

      navigateToSection('radio');
      setSelectedMood(null);
      setSearchQuery('');
      setSelectedCategory(
        track === 'quran'
          ? 'quran'
          : track === 'tafsir'
          ? 'tafsir'
          : 'islamic'
      );
      if (candidate) {
        handleSelectStation(candidate);
      }
    },
    [allStations, handleSelectStation, navigateToSection, stationPulse.reportedBrokenIds]
  );

  const handlePlaySurahFromArena = useCallback(
    (surahNumber: number) => {
      navigateToSection('recorded');
      const existingFromPlaylist = recordedQuranPlaylist.find(
        (item) => extractSurahNumberFromStationId(item.id) === surahNumber
      );
      if (existingFromPlaylist) {
        handleSelectRecordedQuran(existingFromPlaylist, recordedQuranPlaylist);
        return;
      }
      const fallbackPlaylist = QURAN_SURAHS.map((surah) =>
        createRecordedQuranStation(surah, FALLBACK_QURAN_VOICE)
      );
      const target =
        fallbackPlaylist[surahNumber - 1] ?? fallbackPlaylist[0];
      if (target) {
        handleSelectRecordedQuran(target, fallbackPlaylist);
      }
    },
    [handleSelectRecordedQuran, navigateToSection, recordedQuranPlaylist]
  );

  const handleToggleFavorite = useCallback(
    (stationId: string) => {
      setFavorites((prev) =>
        prev.includes(stationId)
          ? prev.filter((id) => id !== stationId)
          : [...prev, stationId]
      );
    },
    [setFavorites]
  );

  const handleAddCustomStation = useCallback(
    (newStation: Station) => {
      setCustomStations((prev) => [newStation, ...prev]);
      handleSelectStation(newStation);
    },
    [handleSelectStation, setCustomStations]
  );

  const handleDeleteCustomStation = useCallback(
    (stationId: string) => {
      setCustomStations((prev) => prev.filter((s) => s.id !== stationId));
      setFavorites((prev) => prev.filter((id) => id !== stationId));
      setRecentlyPlayedIds((prev) => prev.filter((id) => id !== stationId));
      if (activeStation.id === stationId) {
        setLastStationId(DEFAULT_STATION_ID);
        nativePlayer.stop();
        setStatus('idle');
      }
    },
    [
      activeStation.id,
      nativePlayer,
      setCustomStations,
      setFavorites,
      setLastStationId,
      setRecentlyPlayedIds,
    ]
  );

  const handleExportBackup = useCallback(() => {
    const backup = buildProfileBackup({
      favorites,
      customStations,
      stats: stats.rawStats,
      preferences: {
        selectedCityId: prayer.selectedCityId,
        dataSaverMode,
        autoFailover,
      },
      competition: competition.exportPayload,
    });

    try {
      const json = JSON.stringify(backup, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = `quran-radio-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(blobUrl);
      setSmartToast(t.backup.exportSuccessToast);
    } catch {
      setSmartToast(t.backup.importErrorToast);
    }
  }, [
    autoFailover,
    competition.exportPayload,
    customStations,
    dataSaverMode,
    favorites,
    prayer.selectedCityId,
    stats.rawStats,
    t.backup.exportSuccessToast,
    t.backup.importErrorToast,
  ]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const result = parseAndValidateProfileBackup(text);
        if (!result.ok) {
          setSmartToast(t.backup.importErrorToast);
          return;
        }
        const { data } = result;
        setFavorites((prev) =>
          Array.from(new Set([...prev, ...data.favorites])).slice(0, 500)
        );
        if (data.customStations.length > 0) {
          setCustomStations((prev) => {
            const seen = new Set(prev.map((s) => s.id));
            const merged = [...prev];
            for (const station of data.customStations) {
              if (!seen.has(station.id)) {
                merged.push(station);
                seen.add(station.id);
              }
            }
            return merged.slice(0, 100);
          });
        }
        stats.mergeImportedStats(data.stats);
        competition.mergeImportedCompetition(data.competition);
        if (data.preferences.selectedCityId) {
          prayer.setSelectedCityId(data.preferences.selectedCityId);
        }
        if (typeof data.preferences.dataSaverMode === 'boolean') {
          setDataSaverMode(data.preferences.dataSaverMode);
        }
        if (typeof data.preferences.autoFailover === 'boolean') {
          setAutoFailover(data.preferences.autoFailover);
        }
        setSmartToast(t.backup.importSuccessToast);
      } catch {
        setSmartToast(t.backup.importErrorToast);
      }
    },
    [
      autoFailover,
      competition.mergeImportedCompetition,
      prayer.setSelectedCityId,
      setAutoFailover,
      setCustomStations,
      setDataSaverMode,
      setFavorites,
      stats.mergeImportedStats,
      t.backup.importErrorToast,
      t.backup.importSuccessToast,
    ]
  );

  const handleVolumeChange = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(1, Number(val.toFixed(2))));
      setVolume(clamped);
      if (clamped > 0 && muted) {
        setMuted(false);
      }
    },
    [muted, setVolume]
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => !prev);
  }, []);

  const handleDmVolumeSync = useCallback(
    (nextVolume: number, nextMuted: boolean) => {
      setVolume(Math.max(0, Math.min(1, Number(nextVolume.toFixed(2)))));
      setMuted(nextMuted);
    },
    [setVolume]
  );

  const handleSeekTo = useCallback(
    (seconds: number) => {
      if (activeStation.streamType === 'soundcloud') {
        const snap = nativePlayer.progressStore.getSnapshot();
        const target =
          snap.duration > 0
            ? clampSeekTime(seconds, snap.duration)
            : Math.max(0, seconds);
        scBridgeRef.current?.seekTo(target);
        nativePlayer.progressStore.set({
          isSeekable: snap.isSeekable,
          currentTime: target,
          duration: snap.duration,
        });
        return;
      }
      nativePlayer.seekTo(seconds);
    },
    [activeStation.streamType, nativePlayer]
  );

  const handleSeekBy = useCallback(
    (deltaSeconds: number) => {
      if (activeStation.streamType === 'soundcloud') {
        const snap = nativePlayer.progressStore.getSnapshot();
        handleSeekTo(snap.currentTime + deltaSeconds);
        return;
      }
      nativePlayer.seekBy(deltaSeconds);
    },
    [activeStation.streamType, handleSeekTo, nativePlayer]
  );

  const recentlyPlayedStations = useMemo(
    () =>
      recentlyPlayedIds
        .map((id) => allStations.find((s) => s.id === id))
        .filter((s): s is Station => Boolean(s)),
    [allStations, recentlyPlayedIds]
  );

  // Global keyboard shortcuts (never fire inside inputs/selects/textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        if (e.key === 'Escape') {
          target.blur();
        }
        return;
      }

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        setIsShortcutsOpen(false);
        setIsAddModalOpen(false);
        setIsStatsOpen(false);
        setIsAiOpen(false);
        setIsVisitorsOpen(false);
        setIsAdhkarOpen(false);
        setIsDrivingModeOpen(false);
        setIsRemindersOpen(false);
        setIsCompetitionOpen(false);
        return;
      }

      if (
        isAddModalOpen ||
        isShortcutsOpen ||
        isStatsOpen ||
        isAiOpen ||
        isVisitorsOpen ||
        isAdhkarOpen ||
        isRemindersOpen ||
        isCompetitionOpen
      )
        return;

      switch (e.key) {
        case ' ':
          e.preventDefault();
          handleTogglePlay();
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          handleToggleMute();
          break;
        case 'n':
        case 'N':
        case 'ArrowRight':
          e.preventDefault();
          stepStation(language === 'ar' && e.key === 'ArrowRight' ? -1 : 1);
          break;
        case 'p':
        case 'P':
        case 'ArrowLeft':
          e.preventDefault();
          stepStation(language === 'ar' && e.key === 'ArrowLeft' ? 1 : -1);
          break;
        case 'ArrowUp':
          e.preventDefault();
          handleVolumeChange(volume + 0.05);
          break;
        case 'ArrowDown':
          e.preventDefault();
          handleVolumeChange(volume - 0.05);
          break;
        case '/':
          e.preventDefault();
          searchInputRef.current?.focus();
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          handleToggleFavorite(activeStation.id);
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeStation.id,
    handleToggleFavorite,
    handleToggleMute,
    handleTogglePlay,
    handleVolumeChange,
    isAddModalOpen,
    isAdhkarOpen,
    isAiOpen,
    isCompetitionOpen,
    isRemindersOpen,
    isShortcutsOpen,
    isStatsOpen,
    isVisitorsOpen,
    language,
    stepStation,
    volume,
  ]);

  const isActivelyStreaming =
    status === 'playing' || status === 'loading' || status === 'ad';
  const shouldShowMiniBar =
    activeSection === 'welcome'
      ? isActivelyStreaming
      : activeSection === 'recorded' && !selectedRecordedQuran
      ? isActivelyStreaming
      : (isActivelyStreaming || status === 'paused') && showMiniBar;

  return (
    <div
      className={`min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)] ${
        shouldShowMiniBar ? 'pb-24' : 'pb-6'
      }`}
    >
      {smartToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-3 sm:top-4 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-[80] sm:min-w-[320px] sm:max-w-lg flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent-gold)]/55 bg-[var(--bg-surface)]/95 backdrop-blur-md shadow-2xl px-4 py-3 text-xs sm:text-sm font-bold text-[var(--accent-gold)]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span className="leading-snug">{smartToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setSmartToast(null)}
            aria-label={t.dismiss}
            className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <Header
        t={t}
        language={language}
        theme={theme}
        activeSection={activeSection}
        onGoHome={() => navigateToSection('welcome')}
        onNavigateSection={navigateToSection}
        isMenuOpen={isMobileMenuOpen}
        onOpenMenu={() => setIsMobileMenuOpen(true)}
        onCloseMenu={() => setIsMobileMenuOpen(false)}
        searchQuery={searchQuery}
        searchInputRef={searchInputRef}
        onSearchChange={setSearchQuery}
        onToggleLanguage={() =>
          setLanguage((prev) => (prev === 'ar' ? 'en' : 'ar'))
        }
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenAi={() => setIsAiOpen(true)}
        onOpenAdhkar={() => setIsAdhkarOpen(true)}
        onOpenReminders={() => setIsRemindersOpen(true)}
        remindersActive={reminders.isAnyReminderActive}
        onOpenStats={() => setIsStatsOpen(true)}
        onOpenCompetition={() => setIsCompetitionOpen(true)}
        weeklyPoints={competition.weeklyPoints}
        offlineCount={offlineLib.savedTracks.length}
        onOpenOffline={() => setIsOfflineOpen(true)}
        onOpenVisitors={() => {
          setIsVisitorsOpen(true);
          void visitorStats.refresh();
        }}
        foreverVisitorsCount={
          visitorStats.data?.configured ? (visitorStats.data.unique?.forever ?? 0) : null
        }
        todayVisitorsCount={
          visitorStats.data?.configured ? (visitorStats.data.unique?.today ?? 0) : null
        }
        foreverVisitsCount={
          visitorStats.data?.configured ? (visitorStats.data.visits?.forever ?? 0) : null
        }
        canInstallPwa={Boolean(installPromptEvent)}
        onInstallPwa={() => void handleInstallPwa()}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col gap-4 sm:gap-5">
        {competition.isIdlePromptOpen && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-300">
            <span>{t.competition.idlePromptText}</span>
            <button
              type="button"
              onClick={competition.confirmStillListening}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              {t.competition.idlePromptConfirm}
            </button>
          </div>
        )}

        {activeSection !== 'welcome' && (
          <nav
            aria-label={t.appName}
            className="flex items-center justify-between gap-2 flex-wrap"
          >
            <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] max-w-full overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => navigateToSection('welcome')}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                <span>{t.welcome.navHome}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateToSection('radio')}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                  activeSection === 'radio'
                    ? 'bg-[var(--accent-gold)] text-[#0b101b] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{t.welcome.navRadio}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateToSection('recorded')}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                  activeSection === 'recorded'
                    ? 'bg-[var(--accent-gold)] text-[#0b101b] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                }`}
              >
                <BookMarked className="w-3.5 h-3.5" />
                <span>{t.welcome.navRecorded}</span>
              </button>
            </div>
          </nav>
        )}

        {activeSection === 'welcome' && (
          <WelcomeHub
            t={t}
            language={language}
            stationCount={allStations.length}
            onEnterRadio={() => navigateToSection('radio')}
            onEnterRecorded={() => navigateToSection('recorded')}
            onOpenAdhkar={() => setIsAdhkarOpen(true)}
            onOpenReminders={() => setIsRemindersOpen(true)}
            onOpenAi={() => setIsAiOpen(true)}
            onOpenCompetition={() => setIsCompetitionOpen(true)}
            offlineCount={offlineLib.savedTracks.length}
            onOpenOffline={() => setIsOfflineOpen(true)}
            weeklyPoints={competition.weeklyPoints}
            completedSurahsCount={competition.completedSurahs.length}
            communityTodayMinutes={
              competition.cloudSnapshot?.community?.todayMinutes ?? 0
            }
          />
        )}

        {activeSection === 'recorded' && (
          <>
            {selectedRecordedQuran && (
              <div ref={deckWrapperRef}>
                <NowPlayingDeck
                  t={t}
                  language={language}
                  station={selectedRecordedQuran}
                  status={status}
                  hasStartedDailymotion={false}
                  hasStartedSoundCloud={false}
                  isFavorite={false}
                  volume={volume}
                  muted={muted}
                  sleepSelectedMinutes={sleepTimer.selectedMinutes}
                  sleepIsActive={sleepTimer.isActive}
                  sleepFormattedRemaining={sleepTimer.formattedRemaining}
                  dmBridgeRef={dmBridgeRef}
                  scBridgeRef={scBridgeRef}
                  onTogglePlay={handleTogglePlay}
                  onPrevious={() => stepStation(-1)}
                  onNext={() => stepStation(1)}
                  onToggleFavorite={() => {}}
                  onShareStation={() => void handleShareStation()}
                  isReportedByUser={false}
                  isFlaggedBroken={false}
                  onReportBroken={() => {}}
                  onVolumeChange={handleVolumeChange}
                  onToggleMute={handleToggleMute}
                  onSetSleepTimer={(mins) => {
                    setSmartToast(null);
                    sleepTimer.setTimer(mins);
                  }}
                  onDmStatusChange={setStatus}
                  onDmVolumeSync={handleDmVolumeSync}
                  onOpenAddModal={() => setIsAddModalOpen(true)}
                  isMasperoPopupOpen={false}
                  masperoPopupBlocked={false}
                  onOpenMasperoPopup={() => {}}
                  onCloseMasperoPopup={() => {}}
                  isPipSupported={pip.isSupported}
                  isPipOpen={pip.isOpen}
                  onTogglePip={pip.togglePip}
                  onOpenDrivingMode={() => setIsDrivingModeOpen(true)}
                  progressStore={nativePlayer.progressStore}
                  onSeekTo={handleSeekTo}
                  onSeekBy={handleSeekBy}
                  repeatTarget={repeatTarget}
                  repeatPlayNumber={repeatPlayNumber}
                  onSetRepeatTarget={handleSetRepeatTarget}
                  onShouldRepeatOnEnd={handleShouldRepeatOnEnd}
                  isSavedOffline={offlineLib.savedIds.has(selectedRecordedQuran.id)}
                  downloadProgressPct={
                    offlineLib.downloadingMap[selectedRecordedQuran.id]?.pct ?? null
                  }
                  onToggleOfflineSave={() =>
                    void handleToggleOfflineSave(selectedRecordedQuran)
                  }
                />
              </div>
            )}

            <RecordedQuranSection
              t={t}
              language={language}
              activeStationId={selectedRecordedQuran?.id ?? ''}
              status={status}
              onSelectRecording={handleSelectRecordedQuran}
              completedSurahs={competition.completedSurahs}
              surahProgress={competition.surahProgress}
              progressStore={nativePlayer.progressStore}
              khatmahCount={competition.khatmahCount}
              repeatTarget={repeatTarget}
              repeatPlayNumber={repeatPlayNumber}
              savedOfflineIds={offlineLib.savedIds}
              downloadingMap={offlineLib.downloadingMap}
              onToggleSurahCompleted={competition.toggleSurahCompleted}
              onToggleRepeatSurah={handleToggleRepeatForSurah}
              onToggleOfflineSave={(st) => void handleToggleOfflineSave(st)}
              onOpenOfflineLibrary={() => setIsOfflineOpen(true)}
              onOpenCompetition={() => setIsCompetitionOpen(true)}
            />
          </>
        )}

        {activeSection === 'radio' && (
          <>
            <SmartCompanionBar
              t={t}
              language={language}
              selectedCity={prayer.selectedCity}
              selectedCityId={prayer.selectedCityId}
              onChangeCity={prayer.setSelectedCityId}
              timings={prayer.timings}
              hijriDate={prayer.hijriDate}
              nextPrayer={prayer.nextPrayer}
              nextPrayerTime={prayer.nextPrayerTime}
              countdown={prayer.countdown}
              currentPeriod={prayer.currentPeriod}
              isFriday={prayer.isFriday}
              isRamadan={prayer.isRamadan}
              autoPauseAtAdhan={prayer.autoPauseAtAdhan}
              onToggleAutoPauseAtAdhan={prayer.toggleAutoPauseAtAdhan}
              autoFailover={autoFailover}
              onToggleAutoFailover={() => setAutoFailover((prev) => !prev)}
              todayMinutes={stats.todayMinutes}
              dailyGoalMinutes={stats.dailyGoalMinutes}
              goalProgressPct={stats.goalProgressPct}
              streakDays={stats.streakDays}
              onPlayPeriodSuggestion={handlePlayPeriodSuggestion}
              onOpenStats={() => setIsStatsOpen(true)}
              onOpenCompetition={() => setIsCompetitionOpen(true)}
              weeklyPoints={competition.weeklyPoints}
            />

            <div ref={deckWrapperRef}>
              <NowPlayingDeck
                t={t}
                language={language}
                station={activeStation}
                status={status}
                hasStartedDailymotion={hasStartedDailymotion}
                hasStartedSoundCloud={hasStartedSoundCloud}
                isFavorite={favorites.includes(activeStation.id)}
                volume={volume}
                muted={muted}
                sleepSelectedMinutes={sleepTimer.selectedMinutes}
                sleepIsActive={sleepTimer.isActive}
                sleepFormattedRemaining={sleepTimer.formattedRemaining}
                dmBridgeRef={dmBridgeRef}
                scBridgeRef={scBridgeRef}
                onTogglePlay={handleTogglePlay}
                onPrevious={() => stepStation(-1)}
                onNext={() => stepStation(1)}
                onToggleFavorite={() => handleToggleFavorite(activeStation.id)}
                onShareStation={() => void handleShareStation()}
                isReportedByUser={stationPulse.userReportedIds.has(activeStation.id)}
                isFlaggedBroken={stationPulse.reportedBrokenIds.has(activeStation.id)}
                onReportBroken={() => void handleReportBroken()}
                onVolumeChange={handleVolumeChange}
                onToggleMute={handleToggleMute}
                onSetSleepTimer={(mins) => {
                  setSmartToast(null);
                  sleepTimer.setTimer(mins);
                }}
                onDmStatusChange={setStatus}
                onDmVolumeSync={handleDmVolumeSync}
                onOpenAddModal={() => setIsAddModalOpen(true)}
                isMasperoPopupOpen={masperoPopup.isPopupOpen}
                masperoPopupBlocked={masperoPopup.wasBlocked}
                onOpenMasperoPopup={() => masperoPopup.openPopup(activeStation)}
                onCloseMasperoPopup={masperoPopup.closePopup}
                isPipSupported={pip.isSupported}
                isPipOpen={pip.isOpen}
                onTogglePip={pip.togglePip}
                onOpenDrivingMode={() => setIsDrivingModeOpen(true)}
                progressStore={nativePlayer.progressStore}
                onSeekTo={handleSeekTo}
                onSeekBy={handleSeekBy}
                repeatTarget={repeatTarget}
                repeatPlayNumber={repeatPlayNumber}
                onSetRepeatTarget={handleSetRepeatTarget}
                onShouldRepeatOnEnd={handleShouldRepeatOnEnd}
                isSavedOffline={offlineLib.savedIds.has(activeStation.id)}
                downloadProgressPct={
                  offlineLib.downloadingMap[activeStation.id]?.pct ?? null
                }
                onToggleOfflineSave={() =>
                  void handleToggleOfflineSave(activeStation)
                }
              />
            </div>

            <RecentlyPlayedStrip
              t={t}
              language={language}
              stations={recentlyPlayedStations}
              activeStationId={activeStation.id}
              onSelectStation={handleSelectStation}
            />

            <TrendingStationsStrip
              t={t}
              language={language}
              stations={allStations}
              trendingToday={stationPulse.trendingToday}
              trendingAllTime={stationPulse.trendingAllTime}
              activeStationId={activeStation.id}
              onSelectStation={handleSelectStation}
            />

            <section
              aria-labelledby="all-stations-heading"
              className="flex flex-col gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2
                    id="all-stations-heading"
                    className="text-lg font-extrabold text-[var(--text-primary)]"
                  >
                    {t.allStationsHeading}
                  </h2>
                  {isDirectoryLoading && (
                    <span className="text-xs text-[var(--accent-gold)] font-semibold">
                      {t.loadingDirectory}
                    </span>
                  )}
                  {!isDirectoryLoading && webStations.length > 0 && (
                    <span className="hidden sm:inline-flex text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] font-semibold">
                      {t.directoryLoadedHint(webStations.length)}
                    </span>
                  )}
                  {!isDirectoryLoading && directoryError && (
                    <span className="text-[11px] text-amber-400 font-semibold">
                      {t.directoryErrorHint}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDataSaverMode((prev) => !prev)}
                    title={t.pulse.dataSaverTooltip}
                    aria-pressed={dataSaverMode}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      dataSaverMode
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                        : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Gauge className="w-3.5 h-3.5" />
                    <span>{t.pulse.dataSaverLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadWebDirectory(true)}
                    disabled={isDirectoryLoading}
                    aria-label={t.refreshDirectory}
                    title={t.refreshDirectory}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        isDirectoryLoading ? 'animate-spin text-[var(--accent-gold)]' : ''
                      }`}
                    />
                    <span className="hidden sm:inline">{t.refreshDirectory}</span>
                  </button>
                  <span className="text-xs font-mono-tech text-[var(--text-muted)]">
                    {t.stationsCount(filteredStations.length)}
                  </span>
                </div>
              </div>

              <CategoryFilterBar
                t={t}
                selectedCategory={selectedCategory}
                categoryCounts={categoryCounts}
                onSelectCategory={setSelectedCategory}
              />

              <MoodPickerStrip
                t={t}
                selectedMood={selectedMood}
                onSelectMood={setSelectedMood}
                onSurpriseMe={handleSurpriseMe}
              />

              {filteredStations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] py-14 px-6 flex flex-col items-center justify-center text-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center">
                    <Radio className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {t.emptyTitle}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)] max-w-md">
                    {t.emptySubtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                      setSelectedMood(null);
                      setDataSaverMode(false);
                    }}
                    className="mt-1 px-4 py-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs font-extrabold cursor-pointer"
                  >
                    {t.resetFilters}
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                    {visibleStations.map((station) => (
                      <StationCard
                        key={station.id}
                        t={t}
                        language={language}
                        station={station}
                        isSelected={station.id === activeStation.id}
                        status={status}
                        isFavorite={favorites.includes(station.id)}
                        isReportedBroken={stationPulse.reportedBrokenIds.has(station.id)}
                        repeatTarget={repeatTarget}
                        repeatPlayNumber={repeatPlayNumber}
                        isActiveSeekable={isActiveSeekable}
                        onSelect={handleSelectStation}
                        onToggleFavorite={handleToggleFavorite}
                        onToggleRepeat={handleToggleRepeatForStation}
                        onDeleteCustom={
                          station.isCustom ? handleDeleteCustomStation : undefined
                        }
                      />
                    ))}
                  </div>

                  {visibleCount < filteredStations.length && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <span className="text-xs font-mono-tech text-[var(--text-muted)]">
                        {t.showingOf(visibleStations.length, filteredStations.length)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setVisibleCount((prev) => prev + 48)}
                          className="px-4 py-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs font-extrabold cursor-pointer"
                        >
                          {t.loadMore(
                            Math.min(48, filteredStations.length - visibleCount)
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setVisibleCount(filteredStations.length)}
                          className="px-4 py-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
                        >
                          {t.showAllStations}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-4 pb-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span>{t.footerNote}</span>
        {visitorStats.data?.configured && visitorStats.data.unique && (
          <button
            type="button"
            onClick={() => setIsVisitorsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            <span>
              {t.smart.visitors.footerLiveCount(
                visitorStats.data.unique.today.toLocaleString(
                  language === 'ar' ? 'ar-EG' : 'en-US'
                ),
                visitorStats.data.unique.forever.toLocaleString(
                  language === 'ar' ? 'ar-EG' : 'en-US'
                )
              )}
            </span>
          </button>
        )}
      </footer>

      <MiniPlayerBar
        t={t}
        language={language}
        station={activeStation}
        status={status}
        muted={muted}
        sleepIsActive={sleepTimer.isActive}
        sleepFormattedRemaining={sleepTimer.formattedRemaining}
        visible={shouldShowMiniBar}
        onTogglePlay={handleTogglePlay}
        onPrevious={() => stepStation(-1)}
        onNext={() => stepStation(1)}
        onToggleMute={handleToggleMute}
        onOpenMasperoPopup={() => masperoPopup.openPopup(activeStation)}
        isPipSupported={pip.isSupported}
        isPipOpen={pip.isOpen}
        onTogglePip={pip.togglePip}
        progressStore={nativePlayer.progressStore}
      />

      {pip.pipContainer &&
        createPortal(
          <PipPlayerContent
            t={t}
            language={language}
            station={activeStation}
            status={status}
            volume={volume}
            muted={muted}
            sleepIsActive={sleepTimer.isActive}
            sleepFormattedRemaining={sleepTimer.formattedRemaining}
            onTogglePlay={handleTogglePlay}
            onPrevious={() => stepStation(-1)}
            onNext={() => stepStation(1)}
            onVolumeChange={handleVolumeChange}
            onToggleMute={handleToggleMute}
            onOpenMasperoPopup={() => masperoPopup.openPopup(activeStation)}
            onClosePip={pip.closePip}
          />,
          pip.pipContainer
        )}

      <Suspense fallback={null}>
        {isAddModalOpen && (
          <AddStationModal
            t={t}
            isOpen={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
            onSaveAndPlay={handleAddCustomStation}
          />
        )}

        {isShortcutsOpen && (
          <ShortcutsModal
            t={t}
            isOpen={isShortcutsOpen}
            onClose={() => setIsShortcutsOpen(false)}
          />
        )}

        {isStatsOpen && (
          <ListeningStatsModal
            t={t}
            language={language}
            isOpen={isStatsOpen}
            todayMinutes={stats.todayMinutes}
            dailyGoalMinutes={stats.dailyGoalMinutes}
            goalProgressPct={stats.goalProgressPct}
            streakDays={stats.streakDays}
            totalMinutes={stats.totalMinutes}
            topStations={stats.topStations}
            onChangeGoal={stats.setDailyGoalMinutes}
            onSelectStation={(st) => {
              navigateToSection('radio');
              handleSelectStation(st);
            }}
            onExportBackup={handleExportBackup}
            onImportBackup={(file) => void handleImportBackup(file)}
            onClose={() => setIsStatsOpen(false)}
          />
        )}

        {isAiOpen && (
          <AiConciergeModal
            t={t}
            language={language}
            isOpen={isAiOpen}
            context={{
              stations: allStations,
              language,
              activeStation,
              favorites,
              recentlyPlayedIds,
              prayer: {
                cityName:
                  language === 'ar'
                    ? prayer.selectedCity.nameAr
                    : prayer.selectedCity.nameEn,
                timings: prayer.timings,
                nextPrayer: prayer.nextPrayer,
                nextPrayerTime: prayer.nextPrayerTime,
                countdown: prayer.countdown,
                currentPeriod: prayer.currentPeriod,
                isFriday: prayer.isFriday,
              },
              stats: {
                todayMinutes: stats.todayMinutes,
                dailyGoalMinutes: stats.dailyGoalMinutes,
                streakDays: stats.streakDays,
                totalMinutes: stats.totalMinutes,
              },
            }}
            onExecuteAction={handleExecuteConciergeAction}
            onPlayStation={(st) => {
              navigateToSection('radio');
              handleSelectStation(st);
            }}
            onClose={() => setIsAiOpen(false)}
          />
        )}

        {isVisitorsOpen && (
          <VisitorStatsModal
            t={t}
            language={language}
            isOpen={isVisitorsOpen}
            data={visitorStats.data}
            isLoading={visitorStats.isLoading}
            onRefresh={() => void visitorStats.refresh()}
            onClose={() => setIsVisitorsOpen(false)}
          />
        )}

        {isAdhkarOpen && (
          <AdhkarModal
            t={t}
            language={language}
            isOpen={isAdhkarOpen}
            currentPeriod={prayer.currentPeriod}
            onClose={() => setIsAdhkarOpen(false)}
          />
        )}

        {isDrivingModeOpen && (
          <DrivingModeOverlay
            t={t}
            language={language}
            station={activeStation}
            status={status}
            muted={muted}
            sleepSelectedMinutes={sleepTimer.selectedMinutes}
            sleepIsActive={sleepTimer.isActive}
            sleepFormattedRemaining={sleepTimer.formattedRemaining}
            nextPrayerLabel={
              prayer.nextPrayer ? t.smart.prayers[prayer.nextPrayer] : null
            }
            nextPrayerTime={prayer.nextPrayerTime}
            prayerCountdown={prayer.countdown}
            onTogglePlay={handleTogglePlay}
            onPrevious={() => stepStation(-1)}
            onNext={() => stepStation(1)}
            onToggleMute={handleToggleMute}
            onCycleSleepTimer={handleCycleSleepTimer}
            onClose={() => setIsDrivingModeOpen(false)}
            progressStore={nativePlayer.progressStore}
            onSeekTo={handleSeekTo}
            onSeekBy={handleSeekBy}
            repeatTarget={repeatTarget}
            repeatPlayNumber={repeatPlayNumber}
            onCycleRepeat={handleCycleRepeat}
            onSetRepeatTarget={handleSetRepeatTarget}
          />
        )}

        {isRemindersOpen && (
          <RemindersModal
            t={t}
            isOpen={isRemindersOpen}
            preferences={reminders.preferences}
            supportsNotifications={reminders.supportsNotifications}
            supportsPush={reminders.supportsPush}
            serverPushConfigured={reminders.serverPushConfigured}
            permission={reminders.permission}
            isSubscribed={reminders.isSubscribed}
            isBusy={reminders.isBusy}
            isIosNonStandalone={reminders.isIosNonStandalone}
            onEnablePush={() => void reminders.enableWebPush()}
            onDisablePush={() => void reminders.disableWebPush()}
            onUpdatePreferences={(patch) => void reminders.updatePreferences(patch)}
            onSendTest={() => void reminders.sendTestNotification()}
            onDownloadCalendar={reminders.downloadCalendarReminder}
            onClose={() => setIsRemindersOpen(false)}
          />
        )}

        {isCompetitionOpen && (
          <CompetitionModal
            t={t}
            language={language}
            isOpen={isCompetitionOpen}
            initialInviteCode={competition.pendingInviteCode}
            activeStation={activeStation}
            weeklyPoints={competition.weeklyPoints}
            streakDays={stats.streakDays}
            tracksBalancedCount={competition.tracksBalancedCount}
            weeklyTrackMinutes={competition.weeklyTrackMinutes}
            allTimeTrackMinutes={competition.allTimeTrackMinutes}
            badges={competition.badges}
            completedSurahs={competition.completedSurahs}
            surahProgress={competition.surahProgress}
            khatmahCount={competition.khatmahCount}
            hasEarnedQuizRewardToday={competition.hasEarnedQuizRewardToday}
            multiplierInfo={competition.multiplierInfo}
            displayName={competition.displayName}
            isHiddenMode={competition.isHiddenMode}
            optedInGlobal={competition.optedInGlobal}
            memberTag={competition.memberTag}
            joinedHalaqahs={competition.joinedHalaqahs}
            activeHalaqahCode={competition.activeHalaqahCode}
            cloudSnapshot={competition.cloudSnapshot}
            isCloudLoading={competition.isCloudLoading}
            halaqahError={competition.halaqahError}
            onClearHalaqahError={competition.clearHalaqahError}
            onClearPendingInvite={competition.clearPendingInviteCode}
            onRefreshCloud={competition.refreshCloud}
            onUpdateProfile={competition.updateProfile}
            onCreateHalaqah={competition.createHalaqah}
            onJoinHalaqah={competition.joinHalaqah}
            onLeaveHalaqah={competition.leaveHalaqah}
            onSelectHalaqah={competition.setActiveHalaqahCode}
            onToggleSurahCompleted={competition.toggleSurahCompleted}
            onPlaySurahInRecorded={handlePlaySurahFromArena}
            onPlayTrack={handlePlayCompetitionTrack}
            onRecordQuizCompletion={competition.recordQuizCompletion}
            onToast={(msg) => setSmartToast(msg)}
            onClose={() => setIsCompetitionOpen(false)}
          />
        )}

        {isAdminOpen && (
          <AdminManagerModal
            t={t}
            language={language}
            isOpen={isAdminOpen}
            baseStations={baseDirectoryStations}
            catalog={adminCatalog.catalog}
            reportedBrokenIds={stationPulse.reportedBrokenIds}
            previewStation={adminPreviewStation}
            previewStatus={status}
            volume={volume}
            muted={muted}
            progressStore={nativePlayer.progressStore}
            onPreviewStation={handlePreviewAdminStation}
            onPreviewStatusChange={setStatus}
            onStopPreview={handleStopAdminPreview}
            onCheckSession={adminCatalog.checkSession}
            onLogin={adminCatalog.login}
            onLogout={adminCatalog.logout}
            onSaveCatalog={adminCatalog.saveCatalog}
            onRestorePrevious={adminCatalog.restorePreviousCatalog}
            onToast={(msg) => setSmartToast(msg)}
            onClose={handleCloseAdmin}
          />
        )}
        {isOfflineOpen && (
          <OfflineLibraryModal
            t={t}
            language={language}
            isOpen={isOfflineOpen}
            isOnline={offlineLib.isOnline}
            savedTracks={offlineLib.savedTracks}
            totalSizeBytes={offlineLib.totalSizeBytes}
            activeStationId={activeStation.id}
            status={status}
            onPlayTrack={handlePlayOfflineTrack}
            onRemoveTrack={(id) => {
              const target = offlineLib.savedTracks.find((m) => m.id === id);
              void offlineLib.removeTrack(id).then(() => {
                if (target) {
                  const name =
                    language === 'ar'
                      ? target.station.nameAr
                      : target.station.nameEn;
                  setSmartToast(t.offline.removedToast(name));
                }
              });
            }}
            onClearAll={() => {
              void offlineLib.clearAll().then(() => {
                setSmartToast(t.offline.clearedToast);
              });
            }}
            onClose={() => setIsOfflineOpen(false)}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
