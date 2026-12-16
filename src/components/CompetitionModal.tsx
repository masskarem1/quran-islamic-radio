import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  EyeOff,
  Flame,
  Globe,
  HelpCircle,
  Loader2,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  ScrollText,
  Share2,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { QURAN_SURAHS } from '../data/recordedQuran';
import {
  getFallbackQuizQuestions,
  type KnowledgeQuizQuestion,
} from '../data/knowledgeQuizBank';
import type { CompetitionCloudSnapshot } from '../hooks/useCompetition';
import type { TranslationDictionary } from '../i18n/translations';
import type { Language, Station } from '../types/radio';
import { shareOrDownloadChallengeCard } from '../utils/challengeCardImage';
import {
  BALANCED_TRACK_MIN_MINUTES,
  classifyStationTrack,
  COMPETITION_BADGE_IDS,
  computeSurahProgressPercent,
  extractSurahNumberFromStationId,
  formatCompetitorPublicName,
  KNOWLEDGE_TRACK_IDS,
  type CompetitionBadgeId,
  type HalaqahJoinedRoom,
  type KnowledgeTrackId,
  type LeaderboardEntry,
  type SurahListeningProgress,
} from '../utils/competitionEngine';
import { formatPlaybackTime } from '../utils/playbackProgress';
import { SurahPerimeterProgress } from './SurahPerimeterProgress';

export type CompetitionModalTab = 'tracks' | 'leaderboard' | 'khatmah' | 'quiz';

interface CompetitionModalProps {
  t: TranslationDictionary;
  language: Language;
  isOpen: boolean;
  initialTab?: CompetitionModalTab;
  initialInviteCode?: string | null;
  activeStation: Station;
  weeklyPoints: number;
  streakDays: number;
  tracksBalancedCount: number;
  weeklyTrackMinutes: Record<KnowledgeTrackId, number>;
  allTimeTrackMinutes: Record<KnowledgeTrackId, number>;
  badges: CompetitionBadgeId[];
  completedSurahs: number[];
  surahProgress?: Record<string, SurahListeningProgress>;
  khatmahCount: number;
  hasEarnedQuizRewardToday: boolean;
  multiplierInfo: {
    multiplier: number;
    isBakoor: boolean;
    isFridayBoost: boolean;
  };
  displayName: string;
  isHiddenMode: boolean;
  optedInGlobal: boolean;
  memberTag: string;
  joinedHalaqahs: HalaqahJoinedRoom[];
  activeHalaqahCode: string | null;
  cloudSnapshot: CompetitionCloudSnapshot | null;
  isCloudLoading: boolean;
  halaqahError: string | null;
  onClearHalaqahError: () => void;
  onClearPendingInvite: () => void;
  onRefreshCloud: () => void;
  onUpdateProfile: (updates: {
    displayName?: string;
    isHiddenMode?: boolean;
    optedInGlobal?: boolean;
  }) => Promise<void>;
  onCreateHalaqah: (name: string) => Promise<HalaqahJoinedRoom | null>;
  onJoinHalaqah: (code: string) => Promise<HalaqahJoinedRoom | null>;
  onLeaveHalaqah: (code: string) => void;
  onSelectHalaqah: (code: string | null) => void;
  onToggleSurahCompleted: (surahNumber: number) => void;
  onPlaySurahInRecorded: (surahNumber: number) => void;
  onPlayTrack: (track: KnowledgeTrackId) => void;
  onRecordQuizCompletion: (correctCount: number) => number;
  onToast: (msg: string) => void;
  onClose: () => void;
}

const TRACK_COLORS: Record<
  KnowledgeTrackId,
  { badge: string; bar: string; border: string }
> = {
  quran: {
    badge: 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border-[var(--accent-gold)]/35',
    bar: 'bg-[var(--accent-gold)]',
    border: 'border-[var(--accent-gold)]/30',
  },
  tafsir: {
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
    bar: 'bg-emerald-400',
    border: 'border-emerald-500/30',
  },
  hadith: {
    badge: 'bg-sky-500/15 text-sky-400 border-sky-500/35',
    bar: 'bg-sky-400',
    border: 'border-sky-500/30',
  },
  seerah_fiqh: {
    badge: 'bg-purple-500/15 text-purple-400 border-purple-500/35',
    bar: 'bg-purple-400',
    border: 'border-purple-500/30',
  },
};

export function CompetitionModal({
  t,
  language,
  isOpen,
  initialTab = 'tracks',
  initialInviteCode,
  activeStation,
  weeklyPoints,
  streakDays,
  tracksBalancedCount,
  weeklyTrackMinutes,
  allTimeTrackMinutes,
  badges,
  completedSurahs,
  surahProgress = {},
  khatmahCount,
  hasEarnedQuizRewardToday,
  multiplierInfo,
  displayName,
  isHiddenMode,
  optedInGlobal,
  memberTag,
  joinedHalaqahs,
  activeHalaqahCode,
  cloudSnapshot,
  isCloudLoading,
  halaqahError,
  onClearHalaqahError,
  onClearPendingInvite,
  onRefreshCloud,
  onUpdateProfile,
  onCreateHalaqah,
  onJoinHalaqah,
  onLeaveHalaqah,
  onSelectHalaqah,
  onToggleSurahCompleted,
  onPlaySurahInRecorded,
  onPlayTrack,
  onRecordQuizCompletion,
  onToast,
  onClose,
}: CompetitionModalProps) {
  const [activeTab, setActiveTab] = useState<CompetitionModalTab>(initialTab);
  const [nicknameDraft, setNicknameDraft] = useState(displayName);
  const [newHalaqahName, setNewHalaqahName] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [khatmahFilter, setKhatmahFilter] = useState<
    'all' | 'in_progress' | 'remaining' | 'done'
  >('all');
  const [isSharingCard, setIsSharingCard] = useState(false);
  const [profileJustSaved, setProfileJustSaved] = useState(false);
  const [copiedHalaqahCode, setCopiedHalaqahCode] = useState<string | null>(null);
  const profileSavedTimerRef = useRef<number | null>(null);
  const copiedCodeTimerRef = useRef<number | null>(null);

  // Daily Quiz State
  const [quizTrack, setQuizTrack] = useState<KnowledgeTrackId>(() =>
    classifyStationTrack(activeStation)
  );
  const [quizQuestions, setQuizQuestions] = useState<KnowledgeQuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [quizPhase, setQuizPhase] = useState<'idle' | 'loading' | 'active' | 'finished'>('idle');
  const [lastQuizPointsAwarded, setLastQuizPointsAwarded] = useState(0);

  const handledInviteRef = useRef<string | null>(null);
  const onRefreshCloudRef = useRef(onRefreshCloud);
  onRefreshCloudRef.current = onRefreshCloud;

  useEffect(() => {
    return () => {
      if (profileSavedTimerRef.current !== null) {
        window.clearTimeout(profileSavedTimerRef.current);
      }
      if (copiedCodeTimerRef.current !== null) {
        window.clearTimeout(copiedCodeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setNicknameDraft(displayName);
  }, [displayName]);

  useEffect(() => {
    if (!isOpen) return;
    onRefreshCloudRef.current();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !initialInviteCode) return;
    if (handledInviteRef.current === initialInviteCode) return;
    handledInviteRef.current = initialInviteCode;
    setActiveTab('leaderboard');
    setJoinCodeInput(initialInviteCode);
    void onJoinHalaqah(initialInviteCode).finally(() => {
      onClearPendingInvite();
    });
  }, [initialInviteCode, isOpen, onClearPendingInvite, onJoinHalaqah]);

  const completedSet = useMemo(() => new Set(completedSurahs), [completedSurahs]);

  const filteredKhatmahSurahs = useMemo(() => {
    if (khatmahFilter === 'done') {
      return QURAN_SURAHS.filter((s) => completedSet.has(s.number));
    }
    if (khatmahFilter === 'in_progress') {
      return QURAN_SURAHS.filter(
        (s) =>
          !completedSet.has(s.number) &&
          (surahProgress[String(s.number)]?.listenedSeconds ?? 0) > 0
      );
    }
    if (khatmahFilter === 'remaining') {
      return QURAN_SURAHS.filter((s) => !completedSet.has(s.number));
    }
    return QURAN_SURAHS;
  }, [completedSet, khatmahFilter, surahProgress]);

  if (!isOpen) return null;

  const currentRank = cloudSnapshot?.selfRank ?? null;
  const community = cloudSnapshot?.community;
  const activeHalaqahRoom =
    joinedHalaqahs.find((h) => h.code === activeHalaqahCode) ??
    (cloudSnapshot?.halaqah
      ? { code: cloudSnapshot.halaqah.code, name: cloudSnapshot.halaqah.name, joinedAt: '' }
      : null);

  const multiplierLabel =
    multiplierInfo.isBakoor && multiplierInfo.isFridayBoost
      ? t.competition.multiplierDouble
      : multiplierInfo.isBakoor
      ? t.competition.multiplierBakoor
      : multiplierInfo.isFridayBoost
      ? t.competition.multiplierFriday
      : null;

  const handleShareChallengeCard = async () => {
    if (isSharingCard) return;
    setIsSharingCard(true);
    try {
      const origin =
        typeof window !== 'undefined'
          ? window.location.origin
          : 'https://quran-islamic-radio.vercel.app';
      const outcome = await shareOrDownloadChallengeCard({
        language,
        displayName,
        isHiddenMode,
        memberTag,
        weeklyPoints,
        streakDays,
        completedSurahsCount: completedSurahs.length,
        khatmahCount,
        trackMinutes: weeklyTrackMinutes,
        badgesCount: badges.length,
        halaqah: activeHalaqahRoom
          ? { code: activeHalaqahRoom.code, name: activeHalaqahRoom.name }
          : null,
        appOrigin: origin,
      });
      onToast(
        outcome === 'shared'
          ? t.competition.shareSuccessToast
          : t.competition.shareDownloadToast
      );
    } finally {
      setIsSharingCard(false);
    }
  };

  const handleCopyHalaqahInvite = async (code: string) => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://quran-islamic-radio.vercel.app';
    const url = `${origin}/?halaqah=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard?.writeText(url);
      onToast(t.competition.inviteCopiedToast);
    } catch {
      onToast(url);
    }
    setCopiedHalaqahCode(code);
    if (copiedCodeTimerRef.current !== null) {
      window.clearTimeout(copiedCodeTimerRef.current);
    }
    copiedCodeTimerRef.current = window.setTimeout(() => {
      setCopiedHalaqahCode(null);
      copiedCodeTimerRef.current = null;
    }, 2000);
  };

  const startKnowledgeQuiz = async () => {
    setQuizPhase('loading');
    setQuizIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setLastQuizPointsAwarded(0);

    const surahNum = extractSurahNumberFromStationId(activeStation.id) ?? undefined;
    const stationName = language === 'ar' ? activeStation.nameAr : activeStation.nameEn;

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 7000);
      const res = await fetch('/api/knowledge-quiz', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          language,
          track: quizTrack,
          stationName,
          surahNumber: surahNum,
        }),
      });
      window.clearTimeout(timeoutId);

      if (res.ok) {
        const json = (await res.json()) as {
          configured?: boolean;
          questions?: KnowledgeQuizQuestion[];
        };
        if (json.configured && Array.isArray(json.questions) && json.questions.length === 3) {
          setQuizQuestions(json.questions);
          setQuizPhase('active');
          return;
        }
      }
    } catch {
      // Fall back seamlessly to authentic offline bank
    }

    setQuizQuestions(getFallbackQuizQuestions(quizTrack, language, 3));
    setQuizPhase('active');
  };

  const handleAnswerSelect = (optionIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIdx);
    const q = quizQuestions[quizIndex];
    if (q && optionIdx === q.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleAdvanceQuiz = () => {
    if (quizIndex + 1 < quizQuestions.length) {
      setQuizIndex((idx) => idx + 1);
      setSelectedOption(null);
      return;
    }
    const pts = onRecordQuizCompletion(correctCount);
    setLastQuizPointsAwarded(pts);
    setQuizPhase('finished');
  };

  const renderTrackIcon = (track: KnowledgeTrackId) => {
    switch (track) {
      case 'quran':
        return <BookOpen className="w-4 h-4" />;
      case 'tafsir':
        return <Sparkles className="w-4 h-4" />;
      case 'hadith':
        return <ScrollText className="w-4 h-4" />;
      case 'seerah_fiqh':
        return <Award className="w-4 h-4" />;
    }
  };

  const renderLeaderboardRows = (entries: LeaderboardEntry[]) => (
    <ul className="flex flex-col gap-2">
      {entries.map((entry) => {
        const publicName = formatCompetitorPublicName(
          entry.displayName,
          entry.isHidden,
          entry.memberTag,
          language
        );
        const rankStyle =
          entry.rank === 1
            ? 'bg-[var(--accent-gold)] text-[#0b101b]'
            : entry.rank === 2
            ? 'bg-slate-300 text-slate-900'
            : entry.rank === 3
            ? 'bg-amber-700 text-white'
            : 'bg-[var(--bg-app)] text-[var(--text-secondary)] border border-[var(--border-subtle)]';

        return (
          <li
            key={`${entry.rank}-${entry.memberTag}-${publicName}`}
            className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 ${
              entry.isSelf
                ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)]/60'
                : 'border-[var(--border-subtle)] bg-[var(--bg-app)]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                dir="ltr"
                className={`w-7 h-7 rounded-lg text-xs font-mono-tech font-extrabold flex items-center justify-center shrink-0 ${rankStyle}`}
              >
                {entry.rank}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-bold text-[var(--text-primary)] truncate inline-flex items-center gap-1">
                    {entry.isHidden ? (
                      <>
                        <span>
                          {language === 'ar' ? 'طالب علم خفي' : 'Hidden Seeker'}
                        </span>
                        <bdi dir="ltr" className="font-mono-tech">
                          #{entry.memberTag}
                        </bdi>
                      </>
                    ) : (
                      publicName
                    )}
                  </span>
                  {entry.isSelf && (
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[var(--accent-gold)] text-[#0b101b]">
                      {t.competition.youBadge}
                    </span>
                  )}
                  {entry.tracksBalancedCount === 4 && (
                    <Crown
                      aria-label={t.competition.badges.jami_uloom.title}
                      className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0"
                    />
                  )}
                </div>
                <div className="flex items-center gap-2.5 text-[11px] text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-0.5">
                    <Flame className="w-3 h-3 text-[var(--accent-gold)]" />
                    {t.competition.streakShort(entry.streakDays)}
                  </span>
                  <span>{t.competition.tracksBalancedChip(entry.tracksBalancedCount)}</span>
                  {entry.khatmahCount > 0 && (
                    <span>
                      {entry.khatmahCount}x 114
                    </span>
                  )}
                </div>
              </div>
            </div>

            <span
              dir="ltr"
              className="shrink-0 text-sm font-mono-tech font-extrabold text-[var(--accent-gold)]"
            >
              {entry.weeklyPoints.toLocaleString('en-US')}
            </span>
          </li>
        );
      })}
    </ul>
  );

  const currentQuestion = quizQuestions[quizIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="competition-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Arena Header */}
        <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] bg-gradient-to-b from-[var(--accent-gold-soft)]/50 to-transparent flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-gold)] text-[#0b101b] flex items-center justify-center shrink-0 shadow-sm">
                <Trophy className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="inline-block text-[11px] font-extrabold text-[var(--accent-gold)]">
                  {t.competition.verseBanner}
                </span>
                <h2
                  id="competition-modal-title"
                  className="text-base sm:text-xl font-extrabold text-[var(--text-primary)] leading-snug"
                >
                  {t.competition.modalTitle}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {t.competition.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleShareChallengeCard()}
                disabled={isSharingCard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.competition.shareCardBtn}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Personal Summary Strip */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 flex flex-col">
              <span className="text-[11px] text-[var(--text-muted)] font-semibold">
                {t.competition.weeklyPointsLabel}
              </span>
              <span
                dir="ltr"
                className="text-base sm:text-lg font-mono-tech font-extrabold text-[var(--accent-gold)] text-start"
              >
                {weeklyPoints.toLocaleString('en-US')}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 flex flex-col">
              <span className="text-[11px] text-[var(--text-muted)] font-semibold">
                {t.competition.rankLabel}
              </span>
              <span className="text-base sm:text-lg font-mono-tech font-extrabold text-[var(--text-primary)] truncate">
                {currentRank ? (
                  <bdi dir="ltr">#{currentRank}</bdi>
                ) : (
                  t.competition.unrankedLabel
                )}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] text-[var(--text-muted)] font-semibold">
                  <Flame className="w-3 h-3 inline text-[var(--accent-gold)] me-1" />
                  {t.competition.streakShort(streakDays)}
                </span>
                {multiplierLabel && (
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                    {multiplierLabel}
                  </span>
                )}
              </div>
              <span
                dir="ltr"
                className="text-xs sm:text-sm font-mono-tech font-bold text-emerald-400 text-start"
              >
                {completedSurahs.length}/114 • {badges.length}/9
              </span>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
            {(
              [
                ['tracks', t.competition.tabs.tracks, Crown],
                ['leaderboard', t.competition.tabs.leaderboard, Users],
                ['khatmah', t.competition.tabs.khatmah, BookOpen],
                ['quiz', t.competition.tabs.quiz, HelpCircle],
              ] as const
            ).map(([tabId, label, Icon]) => {
              const active = activeTab === tabId;
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveTab(tabId)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-gold)] text-[#0b101b] shadow-sm'
                      : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
          {/* Global Community Pulse Banner */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-bold text-[var(--text-primary)]">
                {cloudSnapshot?.configured && community
                  ? t.competition.communityTodayMinutes(
                      community.todayMinutes,
                      community.todayCompetitors
                    )
                  : t.competition.communityOfflineHint}
              </span>
            </div>
            {cloudSnapshot?.configured && community && (
              <span className="font-mono-tech font-bold text-emerald-400">
                {t.competition.communityWeekMinutes(community.weekMinutes)}
              </span>
            )}
          </div>

          {/* TAB 1: TRACKS & BADGES */}
          {activeTab === 'tracks' && (
            <>
              {/* Crown of Balanced Knowledge Banner */}
              <div
                className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  tracksBalancedCount === 4
                    ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)]/70'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Crown className="w-6 h-6 text-[var(--accent-gold)] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                      {t.competition.crownBannerTitle}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t.competition.crownBannerDesc(tracksBalancedCount)}
                    </p>
                  </div>
                </div>
                {tracksBalancedCount === 4 && (
                  <span className="px-3 py-1 rounded-full bg-[var(--accent-gold)] text-[#0b101b] text-xs font-extrabold">
                    {t.competition.crownEarnedBadge}
                  </span>
                )}
              </div>

              {/* 4 Knowledge Track Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {KNOWLEDGE_TRACK_IDS.map((trackId) => {
                  const style = TRACK_COLORS[trackId];
                  const weekMins = weeklyTrackMinutes[trackId] ?? 0;
                  const totalMins = allTimeTrackMinutes[trackId] ?? 0;
                  const pct = Math.min(
                    100,
                    Math.round((weekMins / BALANCED_TRACK_MIN_MINUTES) * 100)
                  );
                  return (
                    <div
                      key={trackId}
                      className={`rounded-2xl border ${style.border} bg-[var(--bg-surface-elevated)] p-4 flex flex-col justify-between gap-3`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold mb-2 ${style.badge}`}
                          >
                            {renderTrackIcon(trackId)}
                            <span>{t.competition.tracks[trackId].title}</span>
                          </span>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {t.competition.tracks[trackId].desc}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-[var(--text-primary)]">
                            {t.competition.weeklyMinsLabel(weekMins)} /{' '}
                            {BALANCED_TRACK_MIN_MINUTES}
                            {language === 'ar' ? ' د' : 'm'}
                          </span>
                          <span className="text-[var(--text-muted)]">
                            {t.competition.allTimeMinsLabel(totalMins)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--bg-app)] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${style.bar} transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onPlayTrack(trackId);
                            onClose();
                          }}
                          className="mt-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-app)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] text-xs font-bold text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                          <span>{t.competition.listenTrackBtn}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 9 Badges Grid */}
              <div className="flex flex-col gap-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-[var(--text-muted)]">
                  {t.competition.badgesHeading} ({badges.length}/{COMPETITION_BADGE_IDS.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {COMPETITION_BADGE_IDS.map((badgeId) => {
                    const earned = badges.includes(badgeId);
                    return (
                      <div
                        key={badgeId}
                        className={`rounded-xl border p-3 flex items-start gap-2.5 transition-colors ${
                          earned
                            ? 'border-[var(--accent-gold)]/55 bg-[var(--accent-gold-soft)]/45'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-app)] opacity-65'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            earned
                              ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                              : 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]'
                          }`}
                        >
                          <Award className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[var(--text-primary)]">
                            {t.competition.badges[badgeId].title}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                            {t.competition.badges[badgeId].hint}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: HALAQAHS & WEEKLY KNIGHTS */}
          {activeTab === 'leaderboard' && (
            <>
              {/* Competitor Identity & Sincerity Controls */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-3">
                <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                  {t.competition.profileTitle}
                </h3>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void onUpdateProfile({ displayName: nicknameDraft }).then(() => {
                      setProfileJustSaved(true);
                      if (profileSavedTimerRef.current !== null) {
                        window.clearTimeout(profileSavedTimerRef.current);
                      }
                      profileSavedTimerRef.current = window.setTimeout(() => {
                        setProfileJustSaved(false);
                        profileSavedTimerRef.current = null;
                      }, 2000);
                      onToast(t.competition.profileSavedToast);
                    });
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={nicknameDraft}
                    maxLength={28}
                    onChange={(e) => setNicknameDraft(e.target.value)}
                    placeholder={t.competition.nicknamePlaceholder}
                    className="flex-1 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none px-3 py-2 text-xs sm:text-sm text-[var(--text-primary)]"
                  />
                  <button
                    type="submit"
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                      profileJustSaved
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b]'
                    }`}
                  >
                    {profileJustSaved && <Check className="w-3.5 h-3.5" />}
                    <span>
                      {profileJustSaved
                        ? t.competition.savedProfileBtn
                        : t.competition.saveProfileBtn}
                    </span>
                  </button>
                </form>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isHiddenMode}
                      onChange={(e) =>
                        void onUpdateProfile({ isHiddenMode: e.target.checked }).then(
                          () => onToast(t.competition.profileSavedToast)
                        )
                      }
                      className="mt-1 accent-[var(--accent-gold)]"
                    />
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                        <EyeOff className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                        {t.competition.hiddenModeLabel}
                      </span>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {t.competition.hiddenModeDesc}
                      </p>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={optedInGlobal}
                      onChange={(e) =>
                        void onUpdateProfile({ optedInGlobal: e.target.checked }).then(
                          () => onToast(t.competition.profileSavedToast)
                        )
                      }
                      className="accent-[var(--accent-gold)]"
                    />
                    <span>{t.competition.optInGlobalLabel}</span>
                  </label>
                </div>
              </div>

              {/* Private Halaqahs Card */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                      <Users className="w-4 h-4 text-[var(--accent-gold)]" />
                      <span>{t.competition.halaqahTitle}</span>
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {t.competition.halaqahSubtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRefreshCloud()}
                    disabled={isCloudLoading}
                    aria-label={t.refreshDirectory}
                    className="p-2 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isCloudLoading ? 'animate-spin' : ''}`}
                    />
                  </button>
                </div>

                {/* Create or Join forms */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onClearHalaqahError();
                      void onCreateHalaqah(newHalaqahName).then((room) => {
                        if (room) setNewHalaqahName('');
                      });
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={newHalaqahName}
                      maxLength={40}
                      onChange={(e) => setNewHalaqahName(e.target.value)}
                      placeholder={t.competition.createHalaqahPlaceholder}
                      className="flex-1 min-w-0 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                    <button
                      type="submit"
                      disabled={isCloudLoading}
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.competition.createHalaqahBtn}</span>
                    </button>
                  </form>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onClearHalaqahError();
                      void onJoinHalaqah(joinCodeInput).then((room) => {
                        if (room) setJoinCodeInput('');
                      });
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={joinCodeInput}
                      maxLength={6}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      placeholder={t.competition.joinHalaqahPlaceholder}
                      dir={joinCodeInput ? 'ltr' : undefined}
                      className={`flex-1 min-w-0 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none px-3 py-2 text-xs text-center tracking-wider uppercase text-[var(--text-primary)] ${
                        joinCodeInput ? 'font-mono-tech' : ''
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={isCloudLoading}
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{t.competition.joinHalaqahBtn}</span>
                    </button>
                  </form>
                </div>

                {halaqahError && (
                  <p className="text-xs font-semibold text-amber-400">{halaqahError}</p>
                )}

                {joinedHalaqahs.length > 0 ? (
                  <>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-[var(--text-muted)]">
                        {t.competition.yourHalaqahsLabel}
                      </span>
                      {joinedHalaqahs.map((room) => (
                        <button
                          key={room.code}
                          type="button"
                          onClick={() => onSelectHalaqah(room.code)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                            activeHalaqahCode === room.code
                              ? 'bg-[var(--accent-gold)] text-[#0b101b] border-[var(--accent-gold)]'
                              : 'bg-[var(--bg-app)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--accent-gold)]'
                          }`}
                        >
                          <span>{room.name}</span>
                          <bdi
                            dir="ltr"
                            className="font-mono-tech tracking-wider text-[10px] opacity-85"
                          >
                            {room.code}
                          </bdi>
                        </button>
                      ))}
                    </div>

                    {activeHalaqahRoom && (
                      <div className="rounded-xl border border-[var(--accent-gold)]/30 bg-[var(--bg-app)]/70 p-3 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-extrabold text-[var(--text-primary)]">
                              {activeHalaqahRoom.name}
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/30 text-[var(--accent-gold)] text-xs font-extrabold">
                              <span>{t.competition.halaqahCodeLabel}:</span>
                              <bdi
                                dir="ltr"
                                className="font-mono-tech tracking-wider px-1.5 py-0.2 rounded bg-black/15 text-[var(--text-primary)]"
                              >
                                {activeHalaqahRoom.code}
                              </bdi>
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyHalaqahInvite(activeHalaqahRoom.code)
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                copiedHalaqahCode === activeHalaqahRoom.code
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/35'
                                  : 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                              }`}
                            >
                              {copiedHalaqahCode === activeHalaqahRoom.code ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              <span>
                                {copiedHalaqahCode === activeHalaqahRoom.code
                                  ? t.competition.copiedInviteBtn
                                  : t.competition.copyInviteBtn}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onLeaveHalaqah(activeHalaqahRoom.code)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/10 text-red-400 text-[11px] font-bold cursor-pointer"
                            >
                              <LogOut className="w-3 h-3" />
                              <span>{t.competition.leaveHalaqahBtn}</span>
                            </button>
                          </div>
                        </div>

                        {cloudSnapshot?.halaqah &&
                        cloudSnapshot.halaqah.leaderboard.length > 0 ? (
                          renderLeaderboardRows(cloudSnapshot.halaqah.leaderboard)
                        ) : (
                          <p className="text-xs text-[var(--text-muted)] text-center py-3">
                            {t.competition.globalEmpty}
                          </p>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] text-center py-3 rounded-xl border border-dashed border-[var(--border-subtle)]">
                    {t.competition.halaqahEmpty}
                  </p>
                )}
              </div>

              {/* Global Weekly Knights Board */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                    <Crown className="w-4 h-4 text-[var(--accent-gold)]" />
                    <span>{t.competition.globalKnightsTitle}</span>
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {t.competition.globalKnightsSubtitle}
                  </p>
                </div>

                {cloudSnapshot?.globalLeaderboard &&
                cloudSnapshot.globalLeaderboard.length > 0 ? (
                  renderLeaderboardRows(cloudSnapshot.globalLeaderboard)
                ) : (
                  <p className="text-xs text-[var(--text-muted)] text-center py-4 rounded-xl border border-dashed border-[var(--border-subtle)]">
                    {t.competition.globalEmpty}
                  </p>
                )}
              </div>
            </>
          )}

          {/* TAB 3: 114-SURAH KHATMAH */}
          {activeTab === 'khatmah' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                      {t.competition.khatmahTitle}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t.competition.khatmahProgress(completedSurahs.length)}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-xs font-extrabold">
                    {t.competition.khatmahCompletedBadge(khatmahCount)}
                  </span>
                </div>

                <div className="h-2.5 rounded-full bg-[var(--bg-app)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[var(--accent-gold)] to-emerald-400 transition-all duration-500"
                    style={{
                      width: `${Math.round((completedSurahs.length / 114) * 100)}%`,
                    }}
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      ['all', t.competition.khatmahFilters.all],
                      ['in_progress', t.competition.khatmahFilters.inProgress],
                      ['remaining', t.competition.khatmahFilters.remaining],
                      ['done', t.competition.khatmahFilters.done],
                    ] as const
                  ).map(([filterId, label]) => (
                    <button
                      key={filterId}
                      type="button"
                      onClick={() => setKhatmahFilter(filterId)}
                      className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                        khatmahFilter === filterId
                          ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                          : 'bg-[var(--bg-app)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {filteredKhatmahSurahs.map((surah) => {
                  const done = completedSet.has(surah.number);
                  const entry = surahProgress[String(surah.number)];
                  const pct = computeSurahProgressPercent(entry, done);
                  return (
                    <div
                      key={surah.number}
                      className={`relative overflow-hidden rounded-xl border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                        done
                          ? 'border-emerald-500/45 bg-emerald-500/10'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-app)]'
                      }`}
                    >
                      <SurahPerimeterProgress
                        percent={pct}
                        isCompleted={done}
                        radiusPx={12}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onPlaySurahInRecorded(surah.number);
                          onClose();
                        }}
                        title={t.competition.khatmahPlaySurah}
                        className="relative z-10 flex items-center gap-2 min-w-0 text-start cursor-pointer group"
                      >
                        <span
                          dir="ltr"
                          className={`w-6 h-6 rounded-md text-[11px] font-mono-tech font-extrabold flex items-center justify-center shrink-0 ${
                            done
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] group-hover:text-[var(--accent-gold)]'
                          }`}
                        >
                          {surah.number}
                        </span>
                        <div className="min-w-0">
                          <span className="block text-xs font-bold text-[var(--text-primary)] truncate group-hover:text-[var(--accent-gold)]">
                            {language === 'ar' ? surah.nameAr : surah.nameEn}
                          </span>
                          {!done && pct > 0 && entry && entry.durationSeconds > 0 && (
                            <span
                              dir="ltr"
                              className="block text-[10px] font-mono-tech text-[var(--accent-gold)] truncate"
                            >
                              {formatPlaybackTime(entry.listenedSeconds)} /{' '}
                              {formatPlaybackTime(entry.durationSeconds)} ({pct}%)
                            </span>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleSurahCompleted(surah.number)}
                        title={
                          done
                            ? t.competition.khatmahUnmarkTooltip
                            : t.competition.khatmahMarkTooltip
                        }
                        aria-label={
                          done
                            ? t.competition.khatmahUnmarkTooltip
                            : t.competition.khatmahMarkTooltip
                        }
                        className={`relative z-10 p-1 rounded-lg shrink-0 cursor-pointer transition-colors ${
                          done
                            ? 'text-emerald-400 hover:bg-emerald-500/20'
                            : 'text-[var(--text-muted)] hover:text-[var(--accent-gold)] hover:bg-[var(--bg-surface-hover)]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: DAILY KNOWLEDGE QUIZ */}
          {activeTab === 'quiz' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 sm:p-5 flex flex-col gap-4">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                  <Brain className="w-5 h-5 text-[var(--accent-gold)]" />
                  <span>{t.competition.quizTitle}</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {t.competition.quizSubtitle}
                </p>
              </div>

              {/* Track Picker */}
              <div className="flex flex-wrap items-center gap-2">
                {KNOWLEDGE_TRACK_IDS.map((trackId) => (
                  <button
                    key={trackId}
                    type="button"
                    disabled={quizPhase === 'loading'}
                    onClick={() => setQuizTrack(trackId)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                      quizTrack === trackId
                        ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)] text-[#0b101b]'
                        : 'bg-[var(--bg-app)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-gold)]'
                    }`}
                  >
                    {renderTrackIcon(trackId)}
                    <span>{t.competition.tracks[trackId].title}</span>
                  </button>
                ))}
              </div>

              {quizPhase === 'idle' && (
                <div className="py-4 flex flex-col items-center gap-3 text-center">
                  {hasEarnedQuizRewardToday && (
                    <p className="text-xs text-emerald-400 font-semibold">
                      {t.competition.quizPracticeNote}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void startKnowledgeQuiz()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-sm font-extrabold cursor-pointer shadow-sm"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{t.competition.quizStartBtn}</span>
                  </button>
                </div>
              )}

              {quizPhase === 'loading' && (
                <div className="py-8 flex flex-col items-center gap-2 text-xs font-bold text-[var(--accent-gold)]">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>{t.competition.quizLoading}</span>
                </div>
              )}

              {quizPhase === 'active' && currentQuestion && (
                <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4">
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--accent-gold)]">
                    <span>
                      {t.competition.quizQuestionCounter(
                        quizIndex + 1,
                        quizQuestions.length
                      )}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] leading-relaxed">
                    {currentQuestion.question}
                  </p>

                  <div className="flex flex-col gap-2">
                    {currentQuestion.options.map((opt, idx) => {
                      const answered = selectedOption !== null;
                      const isCorrect = idx === currentQuestion.correctIndex;
                      const isPicked = idx === selectedOption;

                      let btnStyle =
                        'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-gold)]';
                      if (answered) {
                        if (isCorrect) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-500/15 text-emerald-300';
                        } else if (isPicked) {
                          btnStyle = 'border-red-500 bg-red-500/15 text-red-300';
                        } else {
                          btnStyle =
                            'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] opacity-60';
                        }
                      }

                      return (
                        <button
                          key={`${currentQuestion.id}-${idx}`}
                          type="button"
                          disabled={answered}
                          onClick={() => handleAnswerSelect(idx)}
                          className={`w-full text-start px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-colors ${btnStyle} ${
                            answered ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <span>{opt}</span>
                          {answered && isCorrect && (
                            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption !== null && (
                    <div className="rounded-xl border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)]/50 p-3 flex flex-col gap-2">
                      <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                        {currentQuestion.explanation}
                      </p>
                      <button
                        type="button"
                        onClick={handleAdvanceQuiz}
                        className="self-end px-4 py-1.5 rounded-lg bg-[var(--accent-gold)] text-[#0b101b] text-xs font-extrabold cursor-pointer"
                      >
                        {quizIndex + 1 < quizQuestions.length
                          ? t.competition.quizNextBtn
                          : t.competition.quizFinishBtn}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {quizPhase === 'finished' && (
                <div className="py-5 px-4 rounded-xl border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)]/45 flex flex-col items-center text-center gap-2.5">
                  <Trophy className="w-9 h-9 text-[var(--accent-gold)]" />
                  <h4 className="text-base font-extrabold text-[var(--text-primary)]">
                    {t.competition.quizResultTitle(correctCount, quizQuestions.length)}
                  </h4>
                  <p className="text-xs font-bold text-emerald-400">
                    {lastQuizPointsAwarded > 0
                      ? t.competition.quizPointsEarned(lastQuizPointsAwarded)
                      : t.competition.quizPracticeNote}
                  </p>
                  <button
                    type="button"
                    onClick={() => void startKnowledgeQuiz()}
                    className="mt-1 px-4 py-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                  >
                    {t.competition.quizRetryBtn}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
