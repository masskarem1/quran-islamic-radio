import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ArrowDownToLine,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  HardDrive,
  Layers,
  LoaderCircle,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Sparkles,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { QURAN_SURAHS, type QuranSurah } from '../data/recordedQuran';
import type { TranslationDictionary } from '../i18n/translations';
import type { Language, PlaybackStatus, Station } from '../types/radio';
import { matchesFuzzy } from '../utils/arabicNormalize';
import {
  computeSurahProgressPercent,
  type SurahListeningProgress,
} from '../utils/competitionEngine';
import {
  formatPlaybackTime,
  formatRepeatBadge,
  INITIAL_PLAYBACK_PROGRESS,
  type PlaybackProgressStore,
  type RepeatTarget,
} from '../utils/playbackProgress';
import {
  createRecordedQuranStation,
  FALLBACK_QURAN_VOICE,
  fetchQuranVoices,
  getAllReciters,
  getAvailableRecitationsForSelection,
  getAvailableRecitersForSurah,
  type QuranReciterOption,
  type QuranVoice,
} from '../services/recordedQuran';
import { EqualizerBars } from './EqualizerBars';
import { SurahPerimeterProgress } from './SurahPerimeterProgress';

const RECITERS_PAGE_URL = 'https://surahquran.com/qura.html';

export type RecordedSelectionOrder = 'reciter-first' | 'surah-first';

interface RecordedQuranSectionProps {
  t: TranslationDictionary;
  language: Language;
  activeStationId: string;
  status: PlaybackStatus;
  onSelectRecording: (recording: Station, playlist: Station[]) => void;
  completedSurahs?: number[];
  surahProgress?: Record<string, SurahListeningProgress>;
  progressStore?: PlaybackProgressStore;
  khatmahCount?: number;
  repeatTarget?: RepeatTarget;
  repeatPlayNumber?: number;
  savedOfflineIds?: Set<string>;
  downloadingMap?: Record<string, { pct: number }>;
  onToggleSurahCompleted?: (surahNumber: number) => void;
  onToggleRepeatSurah?: (recording: Station, playlist: Station[]) => void;
  onToggleOfflineSave?: (recording: Station) => void;
  onOpenOfflineLibrary?: () => void;
  onOpenCompetition?: () => void;
}

const NOOP_SUBSCRIBE = () => () => {};
const EMPTY_LIVE_SNAPSHOT = INITIAL_PLAYBACK_PROGRESS;

interface SurahCardProps {
  t: TranslationDictionary;
  language: Language;
  surah: QuranSurah;
  surahTitle: string;
  reciterName?: string;
  isCardPlayingStation: boolean;
  isCardPlaying: boolean;
  isCardLoading: boolean;
  isHighlighted: boolean;
  isSurahDone: boolean;
  repeatBadge?: string | null;
  isSavedOffline?: boolean;
  downloadPct?: number | null;
  storedProgress?: SurahListeningProgress;
  progressStore?: PlaybackProgressStore;
  hasToggleCompletion: boolean;
  onSelect: () => void;
  onPlayClick: () => void;
  onToggleCompleted?: () => void;
  onToggleRepeat?: () => void;
  onToggleOfflineSave?: () => void;
}

function SurahCard({
  t,
  surah,
  surahTitle,
  reciterName,
  isCardPlayingStation,
  isCardPlaying,
  isCardLoading,
  isHighlighted,
  isSurahDone,
  repeatBadge = null,
  isSavedOffline = false,
  downloadPct = null,
  storedProgress,
  progressStore,
  hasToggleCompletion,
  onSelect,
  onPlayClick,
  onToggleCompleted,
  onToggleRepeat,
  onToggleOfflineSave,
}: SurahCardProps) {
  const subscribe = useCallback(
    (listener: () => void) =>
      isCardPlayingStation && progressStore
        ? progressStore.subscribe(listener)
        : NOOP_SUBSCRIBE(),
    [isCardPlayingStation, progressStore]
  );
  const getSnapshot = useCallback(
    () =>
      isCardPlayingStation && progressStore
        ? progressStore.getSnapshot()
        : EMPTY_LIVE_SNAPSHOT,
    [isCardPlayingStation, progressStore]
  );
  const liveSnap = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => EMPTY_LIVE_SNAPSHOT
  );

  const savedListened = storedProgress?.listenedSeconds ?? 0;
  const savedPos = storedProgress?.positionSeconds ?? 0;
  const liveActive =
    isCardPlayingStation && liveSnap.isSeekable && liveSnap.duration > 0;
  const rawDelta = liveActive ? liveSnap.currentTime - savedPos : 0;
  const effectiveDuration = liveActive
    ? liveSnap.duration
    : storedProgress?.durationSeconds ?? 0;
  const effectiveListened = liveActive
    ? Math.min(
        effectiveDuration,
        savedListened + (rawDelta > 0 && rawDelta <= 10 ? rawDelta : 0)
      )
    : savedListened;

  const pct = computeSurahProgressPercent(
    effectiveDuration > 0 && effectiveListened > 0
      ? {
          listenedSeconds: effectiveListened,
          durationSeconds: effectiveDuration,
          positionSeconds: savedPos,
        }
      : storedProgress,
    isSurahDone
  );
  const remainingSec = Math.max(0, effectiveDuration - effectiveListened);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group relative overflow-hidden rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition-all duration-200 cursor-pointer select-none ${
        isHighlighted
          ? 'bg-gradient-to-br from-[var(--accent-gold-soft)]/40 via-[var(--bg-surface)] to-[var(--bg-surface)] border-[var(--accent-gold)] ring-1 ring-[var(--accent-gold)]/45 shadow-[var(--shadow-card-hover)]'
          : 'bg-[var(--bg-app)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] hover:border-[var(--accent-gold)]/60 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5'
      }`}
    >
      <SurahPerimeterProgress
        percent={pct}
        isCompleted={isSurahDone}
        radiusPx={16}
      />

      {/* Top Visual Content: Full-Width Surah Title, Reciter & Progress */}
      <div className="relative z-10 flex flex-col gap-2.5 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          {/* Ornamental Islamic Number Badge */}
          <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
            <span
              aria-hidden="true"
              className={`absolute inset-1 rounded-lg rotate-45 border transition-colors ${
                isSurahDone
                  ? 'bg-emerald-500/20 border-emerald-500'
                  : isHighlighted
                  ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]'
                  : 'bg-[var(--bg-surface-elevated)] border-[var(--border-strong)] group-hover:border-[var(--accent-gold)]/60'
              }`}
            />
            <span
              dir="ltr"
              className={`relative z-10 text-xs font-mono-tech font-extrabold tabular-nums ${
                isSurahDone
                  ? 'text-emerald-400'
                  : isHighlighted
                  ? 'text-[var(--accent-gold)]'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {surah.number}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] sm:text-base font-extrabold text-[var(--text-primary)] leading-snug break-words">
                {surahTitle}
              </h3>

              {isCardPlaying && (
                <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/35">
                  <EqualizerBars active size="sm" />
                  <span className="text-[10px] font-extrabold text-[var(--accent-gold)] whitespace-nowrap">
                    {t.seek.recordedStatus}
                  </span>
                </span>
              )}
            </div>

            {reciterName && (
              <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate">
                {reciterName}
              </p>
            )}
          </div>
        </div>

        {(isSurahDone || (pct > 0 && effectiveDuration > 0)) && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface-elevated)]/75 border border-[var(--border-subtle)]/70">
            {isSurahDone ? (
              <>
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-400 whitespace-nowrap">
                  <Check className="w-3.5 h-3.5" />
                  <span>{t.competition.surahCompletedShort}</span>
                </span>
                {effectiveDuration > 0 && (
                  <bdi
                    dir="ltr"
                    className="text-[11px] font-mono-tech text-[var(--text-muted)] whitespace-nowrap"
                  >
                    {formatPlaybackTime(effectiveDuration)}
                  </bdi>
                )}
              </>
            ) : (
              <>
                <bdi
                  dir="ltr"
                  className="text-[11px] font-mono-tech font-bold text-[var(--accent-gold)] whitespace-nowrap"
                >
                  {formatPlaybackTime(effectiveListened)} /{' '}
                  {formatPlaybackTime(effectiveDuration)}
                </bdi>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] whitespace-nowrap">
                  {t.competition.surahRemainingBadge(
                    formatPlaybackTime(remainingSec),
                    pct
                  )}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="relative z-10 flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-subtle)]/80">
        <div className="flex items-center gap-1.5 flex-wrap">
          {hasToggleCompletion && onToggleCompleted && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompleted();
              }}
              title={
                isSurahDone
                  ? t.competition.khatmahUnmarkTooltip
                  : t.competition.khatmahMarkTooltip
              }
              aria-label={
                isSurahDone
                  ? t.competition.khatmahUnmarkTooltip
                  : t.competition.khatmahMarkTooltip
              }
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isSurahDone
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  : 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)] hover:text-emerald-400'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
            </button>
          )}

          {onToggleRepeat && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleRepeat();
              }}
              aria-pressed={Boolean(repeatBadge)}
              title={
                repeatBadge
                  ? `${t.seek.repeatOn} (${repeatBadge})`
                  : t.seek.repeatOff
              }
              aria-label={
                repeatBadge
                  ? `${t.seek.repeatOn} (${repeatBadge})`
                  : t.seek.repeatOff
              }
              className={`h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                repeatBadge
                  ? 'px-2.5 gap-1 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/45'
                  : 'w-8 bg-[var(--bg-surface-elevated)] text-[var(--text-muted)] hover:text-[var(--accent-gold)]'
              }`}
            >
              {repeatBadge ? (
                <>
                  <Repeat1 className="w-3.5 h-3.5 shrink-0" />
                  <bdi
                    dir="ltr"
                    className="text-[10px] font-mono-tech font-extrabold tabular-nums"
                  >
                    {repeatBadge}
                  </bdi>
                </>
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          )}

          {onToggleOfflineSave && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleOfflineSave();
              }}
              title={
                downloadPct !== null
                  ? t.offline.cancelDownload
                  : isSavedOffline
                  ? t.offline.savedOffline
                  : t.offline.saveOffline
              }
              aria-label={
                downloadPct !== null
                  ? `${t.offline.downloadingPct(downloadPct)} — ${t.offline.cancelDownload}`
                  : isSavedOffline
                  ? t.offline.savedOffline
                  : t.offline.saveOffline
              }
              aria-pressed={isSavedOffline}
              className={`h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                downloadPct !== null
                  ? 'px-2.5 gap-1 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/45'
                  : isSavedOffline
                  ? 'w-8 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  : 'w-8 bg-[var(--bg-surface-elevated)] text-[var(--text-muted)] hover:text-emerald-400'
              }`}
            >
              {downloadPct !== null ? (
                <>
                  <LoaderCircle className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <bdi
                    dir="ltr"
                    className="text-[10px] font-mono-tech font-extrabold tabular-nums"
                  >
                    {downloadPct}%
                  </bdi>
                </>
              ) : isSavedOffline ? (
                <HardDrive className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownToLine className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlayClick();
          }}
          aria-label={`${isCardPlaying ? t.pause : t.play} ${surahTitle}`}
          className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            isCardPlaying || isCardLoading
              ? 'bg-[var(--accent-gold)] text-[#0b101b] shadow-sm'
              : 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] group-hover:bg-[var(--accent-gold)] group-hover:text-[#0b101b]'
          }`}
        >
          {isCardLoading ? (
            <LoaderCircle className="w-4 h-4 animate-spin" />
          ) : isCardPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
        </button>
      </div>
    </div>
  );
}

const FEATURED_RECITER_PATTERNS: RegExp[] = [
  /العفاسي|alafasy/i,
  /الحصري|hus?sary/i,
  /المنشاوي|minshawi/i,
  /عبد\s*الباسط|abdul\s*basit/i,
  /السديس|sudais/i,
  /ياسر\s+الدوسري|yasser.*dosari/i,
  /المعيقلي|muaiqly/i,
  /سعود\s+الشريم|saud.*shuraim/i,
  /القطامي|qatami/i,
];

interface SearchableReciterPickerProps {
  id: string;
  label: string;
  searchPlaceholder: string;
  emptyText: string;
  value: string;
  reciters: QuranReciterOption[];
  language: Language;
  direction: 'rtl' | 'ltr';
  onChange: (reciterId: string) => void;
}

function SearchableReciterPicker({
  id,
  label,
  searchPlaceholder,
  emptyText,
  value,
  reciters,
  language,
  direction,
  onChange,
}: SearchableReciterPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = reciters.find((r) => r.id === value) ?? reciters[0];
  const labelId = `${id}-label`;
  const listId = `${id}-listbox`;
  const textAlign = direction === 'rtl' ? 'text-right' : 'text-left';

  const filtered = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return reciters;
    return reciters.filter((r) =>
      matchesFuzzy(`${r.nameAr} ${r.nameEn}`, trimmed)
    );
  }, [query, reciters]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const formatReciterDetail = (r: QuranReciterOption) =>
    language === 'ar'
      ? r.recitationCount >= 2
        ? `${r.recitationCount} تلاوات متاحة`
        : 'تلاوة واحدة متاحة'
      : r.recitationCount >= 2
      ? `${r.recitationCount} recitations`
      : '1 recitation';

  return (
    <div className="min-w-0">
      <span
        id={labelId}
        className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-secondary)]"
      >
        <UserCheck className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
        <span>{label}</span>
      </span>

      <button
        type="button"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-expanded={isOpen}
        disabled={reciters.length === 0}
        dir={direction}
        onClick={() => setIsOpen((open) => !open)}
        className={
          'flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3.5 py-2.5 transition-colors hover:border-[var(--accent-gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] disabled:opacity-50 cursor-pointer ' +
          textAlign
        }
      >
        <span className="min-w-0">
          <span className="block text-sm font-bold text-[var(--text-primary)] leading-snug break-words">
            {selected
              ? language === 'ar'
                ? selected.nameAr
                : selected.nameEn
              : label}
          </span>
          {selected && (
            <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
              {formatReciterDetail(selected)}
            </span>
          )}
        </span>

        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-[var(--accent-gold)] transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          dir={direction}
          className="mt-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 shadow-xl flex flex-col gap-2"
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none ps-9 pe-8 py-2 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 -translate-y-1/2 end-2 p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <p className="py-4 text-center text-xs text-[var(--text-muted)]">
              {emptyText}
            </p>
          ) : (
            <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto studio-scroll sm:grid-cols-2">
              {filtered.map((reciter) => {
                const isSelected = reciter.id === value;
                return (
                  <button
                    key={reciter.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    dir={direction}
                    onClick={() => {
                      onChange(reciter.id);
                      setIsOpen(false);
                      setQuery('');
                    }}
                    className={
                      'flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-start transition-colors cursor-pointer ' +
                      textAlign +
                      (isSelected
                        ? ' border-[var(--accent-gold)] bg-[var(--accent-gold-soft)]'
                        : ' border-[var(--border-subtle)] bg-[var(--bg-app)] hover:border-[var(--accent-gold)]')
                    }
                  >
                    <span className="min-w-0">
                      <span className="block text-xs sm:text-sm font-bold text-[var(--text-primary)] leading-snug break-words">
                        {language === 'ar' ? reciter.nameAr : reciter.nameEn}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[var(--text-muted)]">
                        {formatReciterDetail(reciter)}
                      </span>
                    </span>
                    {isSelected && (
                      <Check
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function chooseDefaultVoice(voices: QuranVoice[]): QuranVoice {
  const voicesWithSurah = voices.filter((voice) => voice.surahNumbers.includes(1));
  return (
    voicesWithSurah.find((voice) =>
      /alafasy|afasy|مشاري/i.test(voice.nameEn + ' ' + voice.nameAr)
    ) ??
    voicesWithSurah[0] ??
    voices[0]
  );
}

export function RecordedQuranSection({
  t,
  language,
  activeStationId,
  status,
  onSelectRecording,
  completedSurahs = [],
  surahProgress = {},
  progressStore,
  khatmahCount = 0,
  repeatTarget = null,
  repeatPlayNumber = 1,
  savedOfflineIds,
  downloadingMap,
  onToggleSurahCompleted,
  onToggleRepeatSurah,
  onToggleOfflineSave,
  onOpenOfflineLibrary,
  onOpenCompetition,
}: RecordedQuranSectionProps) {
  const [selectionOrder, setSelectionOrder] =
    useState<RecordedSelectionOrder>('reciter-first');
  const [voices, setVoices] = useState<QuranVoice[]>([FALLBACK_QURAN_VOICE]);
  const [selectedReciterId, setSelectedReciterId] = useState(
    FALLBACK_QURAN_VOICE.reciterId
  );
  const [selectedRecitationId, setSelectedRecitationId] = useState<string>(
    FALLBACK_QURAN_VOICE.id
  );
  const [selectedSurahNumber, setSelectedSurahNumber] = useState(1);
  const [surahSearch, setSurahSearch] = useState('');
  const [khatmahFilter, setKhatmahFilter] = useState<
    'all' | 'in_progress' | 'remaining' | 'done' | 'saved'
  >('all');
  const [isLoadingVoices, setIsLoadingVoices] = useState(true);
  const [catalogLoadFailed, setCatalogLoadFailed] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const direction = language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    let isCancelled = false;
    void fetchQuranVoices()
      .then((loadedVoices) => {
        if (isCancelled) return;
        const hasFallback = loadedVoices.some((voice) =>
          /alafasy|afasy|مشاري/i.test(voice.nameEn + ' ' + voice.nameAr)
        );
        const availableVoices = hasFallback
          ? loadedVoices
          : [...loadedVoices, FALLBACK_QURAN_VOICE];
        const defaultVoice = chooseDefaultVoice(availableVoices);
        setVoices(availableVoices);
        setSelectedReciterId(defaultVoice.reciterId);
        setSelectedRecitationId(defaultVoice.id);
        setCatalogLoadFailed(false);
      })
      .catch(() => {
        if (!isCancelled) setCatalogLoadFailed(true);
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingVoices(false);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const allReciters = useMemo(() => getAllReciters(voices), [voices]);
  const surahFilteredReciters = useMemo(
    () => getAvailableRecitersForSurah(voices, selectedSurahNumber),
    [selectedSurahNumber, voices]
  );

  const activeReciterPool =
    selectionOrder === 'reciter-first' ? allReciters : surahFilteredReciters;

  const selectedReciter =
    activeReciterPool.find((r) => r.id === selectedReciterId) ??
    activeReciterPool[0] ??
    null;

  const featuredReciters = useMemo(() => {
    const picks: QuranReciterOption[] = [];
    const seen = new Set<string>();
    for (const pattern of FEATURED_RECITER_PATTERNS) {
      const match = activeReciterPool.find(
        (r) => !seen.has(r.id) && pattern.test(`${r.nameAr} ${r.nameEn}`)
      );
      if (match) {
        picks.push(match);
        seen.add(match.id);
      }
    }
    return picks;
  }, [activeReciterPool]);

  const availableRecitations = useMemo(() => {
    if (!selectedReciter) return [];
    return getAvailableRecitationsForSelection(
      voices,
      selectedReciter.id,
      selectionOrder === 'surah-first' ? selectedSurahNumber : undefined
    );
  }, [selectedReciter, selectedSurahNumber, selectionOrder, voices]);

  // If only 1 recitation exists, it is automatically selected by default.
  // If >= 2 recitations exist, preserve the chosen recitation if valid, else default to first.
  const selectedRecitation =
    availableRecitations.find((item) => item.id === selectedRecitationId) ??
    availableRecitations[0] ??
    null;
  const selectedVoice = selectedRecitation?.voice ?? null;

  const availableSurahs = useMemo(() => {
    if (selectionOrder === 'surah-first') {
      return QURAN_SURAHS;
    }
    if (!selectedVoice) return QURAN_SURAHS;
    const allowed = new Set(selectedVoice.surahNumbers);
    return QURAN_SURAHS.filter((surah) => allowed.has(surah.number));
  }, [selectionOrder, selectedVoice]);

  const completedSurahsSet = useMemo(
    () => new Set(completedSurahs),
    [completedSurahs]
  );

  const inProgressCount = useMemo(
    () =>
      availableSurahs.filter(
        (s) =>
          !completedSurahsSet.has(s.number) &&
          (surahProgress[String(s.number)]?.listenedSeconds ?? 0) > 0
      ).length,
    [availableSurahs, completedSurahsSet, surahProgress]
  );

  const savedForVoiceCount = useMemo(() => {
    if (!selectedVoice || !savedOfflineIds || savedOfflineIds.size === 0) {
      return 0;
    }
    return availableSurahs.filter((s) =>
      savedOfflineIds.has(createRecordedQuranStation(s, selectedVoice).id)
    ).length;
  }, [availableSurahs, savedOfflineIds, selectedVoice]);

  const filteredSurahs = useMemo(() => {
    const byKhatmah =
      khatmahFilter === 'done'
        ? availableSurahs.filter((s) => completedSurahsSet.has(s.number))
        : khatmahFilter === 'in_progress'
        ? availableSurahs.filter(
            (s) =>
              !completedSurahsSet.has(s.number) &&
              (surahProgress[String(s.number)]?.listenedSeconds ?? 0) > 0
          )
        : khatmahFilter === 'remaining'
        ? availableSurahs.filter((s) => !completedSurahsSet.has(s.number))
        : khatmahFilter === 'saved'
        ? availableSurahs.filter((s) =>
            Boolean(
              selectedVoice &&
                savedOfflineIds?.has(createRecordedQuranStation(s, selectedVoice).id)
            )
          )
        : availableSurahs;

    const trimmed = surahSearch.trim();
    if (!trimmed) return byKhatmah;
    const normalizedDigits = trimmed.replace(/^0+/, '');
    return byKhatmah.filter((surah) => {
      if (/^\d+$/.test(trimmed) && String(surah.number) === normalizedDigits) {
        return true;
      }
      return matchesFuzzy(
        `${surah.number} ${surah.nameAr} سورة ${surah.nameAr} ${surah.nameEn}`,
        trimmed
      );
    });
  }, [
    availableSurahs,
    completedSurahsSet,
    khatmahFilter,
    savedOfflineIds,
    selectedVoice,
    surahProgress,
    surahSearch,
  ]);

  const playlist = useMemo(
    () =>
      selectedVoice
        ? QURAN_SURAHS.filter((surah) =>
            selectedVoice.surahNumbers.includes(surah.number)
          ).map((surah) => createRecordedQuranStation(surah, selectedVoice))
        : [],
    [selectedVoice]
  );

  const selectedSurah =
    QURAN_SURAHS.find((surah) => surah.number === selectedSurahNumber) ??
    QURAN_SURAHS[0];
  const selectedRecording =
    selectedVoice && selectedSurah
      ? createRecordedQuranStation(selectedSurah, selectedVoice)
      : null;
  const isStageActive = selectedRecording?.id === activeStationId;
  const isStagePlaying =
    isStageActive && (status === 'playing' || status === 'ad');
  const isStageLoading = isStageActive && status === 'loading';
  const uniqueReciterCount = allReciters.length;

  function chooseOrder(order: RecordedSelectionOrder) {
    setSelectionOrder(order);
    if (order === 'surah-first') {
      const nextReciters = getAvailableRecitersForSurah(voices, selectedSurahNumber);
      const keepReciter =
        nextReciters.find((r) => r.id === selectedReciterId) ?? nextReciters[0];
      if (keepReciter) {
        setSelectedReciterId(keepReciter.id);
        const nextRecitations = getAvailableRecitationsForSelection(
          voices,
          keepReciter.id,
          selectedSurahNumber
        );
        if (!nextRecitations.some((item) => item.id === selectedRecitationId)) {
          setSelectedRecitationId(nextRecitations[0]?.id ?? '');
        }
      }
    }
  }

  function chooseReciter(reciterId: string) {
    const nextRecitations = getAvailableRecitationsForSelection(
      voices,
      reciterId,
      selectionOrder === 'surah-first' ? selectedSurahNumber : undefined
    );
    if (nextRecitations.length === 0) return;

    setSelectedReciterId(reciterId);
    const matchingStyle = availableRecitations.find(
      (item) => item.id === selectedRecitationId
    );
    const nextChoice =
      nextRecitations.find(
        (item) =>
          matchingStyle &&
          item.qiraahId === matchingStyle.qiraahId &&
          item.styleId === matchingStyle.styleId
      ) ?? nextRecitations[0];
    setSelectedRecitationId(nextChoice.id);

    if (
      selectionOrder === 'reciter-first' &&
      !nextChoice.voice.surahNumbers.includes(selectedSurahNumber)
    ) {
      setSelectedSurahNumber(nextChoice.voice.surahNumbers[0] ?? 1);
    }
  }

  function chooseRecitation(recitationId: string) {
    const target = availableRecitations.find((item) => item.id === recitationId);
    if (!target) return;
    setSelectedRecitationId(target.id);
    if (
      selectionOrder === 'reciter-first' &&
      !target.voice.surahNumbers.includes(selectedSurahNumber)
    ) {
      setSelectedSurahNumber(target.voice.surahNumbers[0] ?? 1);
    }
  }

  function handleSurahCardSelect(surahNumber: number, autoPlay: boolean) {
    setSelectedSurahNumber(surahNumber);

    if (selectionOrder === 'reciter-first') {
      if (!selectedVoice) return;
      const surah = QURAN_SURAHS.find((s) => s.number === surahNumber);
      if (!surah) return;
      const recording = createRecordedQuranStation(surah, selectedVoice);
      onSelectRecording(recording, playlist);
      return;
    }

    // Surah First: resolve available reciters & recitations for this Surah
    const nextReciters = getAvailableRecitersForSurah(voices, surahNumber);
    const nextReciter =
      nextReciters.find((r) => r.id === selectedReciterId) ?? nextReciters[0];
    if (!nextReciter) return;

    setSelectedReciterId(nextReciter.id);
    const nextRecitations = getAvailableRecitationsForSelection(
      voices,
      nextReciter.id,
      surahNumber
    );
    const nextRecitation =
      nextRecitations.find((item) => item.id === selectedRecitationId) ??
      nextRecitations[0];
    if (!nextRecitation) return;

    setSelectedRecitationId(nextRecitation.id);

    if (autoPlay) {
      const surah = QURAN_SURAHS.find((s) => s.number === surahNumber);
      if (!surah) return;
      const nextPlaylist = QURAN_SURAHS.filter((s) =>
        nextRecitation.voice.surahNumbers.includes(s.number)
      ).map((s) => createRecordedQuranStation(s, nextRecitation.voice));
      onSelectRecording(
        createRecordedQuranStation(surah, nextRecitation.voice),
        nextPlaylist
      );
    } else {
      stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function handleSurahRepeatClick(surahNumber: number) {
    if (!onToggleRepeatSurah) return;
    setSelectedSurahNumber(surahNumber);

    if (selectionOrder === 'reciter-first') {
      if (!selectedVoice) return;
      const surah = QURAN_SURAHS.find((s) => s.number === surahNumber);
      if (!surah) return;
      onToggleRepeatSurah(
        createRecordedQuranStation(surah, selectedVoice),
        playlist
      );
      return;
    }

    const nextReciters = getAvailableRecitersForSurah(voices, surahNumber);
    const nextReciter =
      nextReciters.find((r) => r.id === selectedReciterId) ?? nextReciters[0];
    if (!nextReciter) return;

    setSelectedReciterId(nextReciter.id);
    const nextRecitations = getAvailableRecitationsForSelection(
      voices,
      nextReciter.id,
      surahNumber
    );
    const nextRecitation =
      nextRecitations.find((item) => item.id === selectedRecitationId) ??
      nextRecitations[0];
    if (!nextRecitation) return;

    setSelectedRecitationId(nextRecitation.id);
    const surah = QURAN_SURAHS.find((s) => s.number === surahNumber);
    if (!surah) return;
    const nextPlaylist = QURAN_SURAHS.filter((s) =>
      nextRecitation.voice.surahNumbers.includes(s.number)
    ).map((s) => createRecordedQuranStation(s, nextRecitation.voice));
    onToggleRepeatSurah(
      createRecordedQuranStation(surah, nextRecitation.voice),
      nextPlaylist
    );
  }

  return (
    <section
      aria-labelledby="recorded-quran-heading"
      dir={direction}
      className="flex flex-col gap-4 sm:gap-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6"
    >
      {/* Top Heading + Selection Order Segmented Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="recorded-quran-heading"
              className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]"
            >
              {t.recordedQuranHeading}
            </h2>
            <span className="rounded-full bg-[var(--accent-gold-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-gold)]">
              {t.recordedQuranCount(uniqueReciterCount)}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {t.recordedQuranSubtitle}
          </p>
          <a
            href={RECITERS_PAGE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-gold)] hover:underline"
          >
            {t.recordedQuranSource}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>

        {/* Order Toggle: Reciter First vs Surah First */}
        <div className="flex flex-col gap-1 shrink-0">
          <span className="text-[11px] font-bold text-[var(--text-muted)]">
            {t.recordedQuranOrderLabel}
          </span>
          <div
            role="tablist"
            aria-label={t.recordedQuranOrderLabel}
            className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[var(--bg-app)] border border-[var(--border-subtle)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectionOrder === 'reciter-first'}
              onClick={() => chooseOrder('reciter-first')}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                selectionOrder === 'reciter-first'
                  ? 'bg-[var(--accent-gold)] text-[#0b101b] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.recordedQuranOrderReciterFirst}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectionOrder === 'surah-first'}
              onClick={() => chooseOrder('surah-first')}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                selectionOrder === 'surah-first'
                  ? 'bg-[var(--accent-gold)] text-[#0b101b] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.recordedQuranOrderSurahFirst}
            </button>
          </div>
        </div>
      </div>

      {/* Stage Card: Selected Surah banner (in Surah First) + Reciter + Conditional Recitation */}
      <div
        ref={stageRef}
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/65 p-3.5 sm:p-4 flex flex-col gap-3.5"
      >
        {selectionOrder === 'surah-first' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/35 flex items-center justify-center font-mono-tech text-sm font-extrabold text-[var(--accent-gold)] shrink-0">
                {String(selectedSurah.number).padStart(3, '0')}
              </div>
              <div>
                <span className="block text-[11px] font-bold text-[var(--text-muted)]">
                  {t.recordedQuranSelectedSurahTitle}
                </span>
                <span className="block text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                  {language === 'ar'
                    ? `${t.recordedQuranSurahPrefix} ${selectedSurah.nameAr}`
                    : selectedSurah.nameEn}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!selectedRecording}
              onClick={() => {
                if (selectedRecording) onSelectRecording(selectedRecording, playlist);
              }}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent-gold)] px-4 py-2 text-xs sm:text-sm font-extrabold text-[#0b101b] transition-colors hover:bg-[var(--accent-gold-hover)] disabled:opacity-50 cursor-pointer"
            >
              {isStageLoading ? (
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : isStagePlaying ? (
                <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              )}
              <span>{isStagePlaying ? t.pause : t.recordedQuranPlaySelected}</span>
            </button>
          </div>
        )}

        {/* Featured Quick-Pick Reciters Strip */}
        {featuredReciters.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-[var(--text-muted)]">
              {t.recordedQuranQuickRecitersLabel}
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {featuredReciters.map((reciter) => {
                const isSelected = reciter.id === selectedReciter?.id;
                return (
                  <button
                    key={reciter.id}
                    type="button"
                    onClick={() => chooseReciter(reciter.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)] text-[#0b101b]'
                        : 'bg-[var(--bg-app)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>
                      {language === 'ar' ? reciter.nameAr : reciter.nameEn}
                    </span>
                    {reciter.recitationCount >= 2 && (
                      <span
                        className={`text-[10px] font-mono-tech px-1.5 rounded-full ${
                          isSelected
                            ? 'bg-[#0b101b]/15 text-[#0b101b]'
                            : 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                        }`}
                      >
                        {reciter.recitationCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Full Searchable Reciter Selector */}
        <SearchableReciterPicker
          id="recorded-quran-reciter"
          label={t.recordedQuranReciterLabel}
          searchPlaceholder={t.recordedQuranSearchReciterPlaceholder}
          emptyText={t.recordedQuranNoReciterMatch}
          value={selectedReciter?.id ?? ''}
          reciters={activeReciterPool}
          language={language}
          direction={direction}
          onChange={chooseReciter}
        />

        {/* Conditional Recitation Selector: Interactive if >= 2, Auto-selected if 1 */}
        {availableRecitations.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-secondary)]">
                <Layers className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                <span>{t.recordedQuranRecitationLabel}</span>
              </span>
              <span className="text-[11px] font-semibold text-[var(--accent-gold)]">
                {availableRecitations.length >= 2
                  ? t.recordedQuranPickRecitationHint(availableRecitations.length)
                  : t.recordedQuranAutoRecitationNote}
              </span>
            </div>

            {availableRecitations.length >= 2 ? (
              <div className="flex flex-wrap items-center gap-2">
                {availableRecitations.map((recitation) => {
                  const isSelected = recitation.id === selectedRecitation?.id;
                  return (
                    <button
                      key={recitation.id}
                      type="button"
                      onClick={() => chooseRecitation(recitation.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)] text-[#0b101b] shadow-sm'
                          : 'bg-[var(--bg-app)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)]'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                      <span>
                        {language === 'ar' ? recitation.labelAr : recitation.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 self-start px-3.5 py-2 rounded-xl border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] text-xs font-bold text-[var(--accent-gold)]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {language === 'ar'
                    ? availableRecitations[0].labelAr
                    : availableRecitations[0].labelEn}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {isLoadingVoices && (
        <p className="text-xs text-[var(--text-muted)]" role="status">
          {t.recordedQuranLoading}
        </p>
      )}
      {catalogLoadFailed && (
        <p className="text-xs text-amber-500" role="status">
          {t.recordedQuranCatalogFallback}
        </p>
      )}

      {/* 114-Surah Khatmah Progress Card */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3.5 sm:p-4 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
              {t.competition.khatmahProgress(completedSurahs.length)}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {khatmahCount > 0 && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/35">
                {t.competition.khatmahCompletedBadge(khatmahCount)}
              </span>
            )}
            {onOpenOfflineLibrary && (
              <button
                type="button"
                onClick={onOpenOfflineLibrary}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-extrabold text-emerald-400 cursor-pointer"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>{t.offline.buttonLabel}</span>
                {savedOfflineIds && savedOfflineIds.size > 0 && (
                  <span dir="ltr" className="font-mono-tech">
                    ({savedOfflineIds.size})
                  </span>
                )}
              </button>
            )}
            {onOpenCompetition && (
              <button
                type="button"
                onClick={onOpenCompetition}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/35 text-[11px] font-extrabold text-[var(--accent-gold)] cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{t.competition.khatmahOpenArenaBtn}</span>
              </button>
            )}
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-[var(--bg-surface-elevated)] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[var(--accent-gold)] to-emerald-400 transition-all duration-500"
            style={{ width: `${Math.round((completedSurahs.length / 114) * 100)}%` }}
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              ['all', t.competition.khatmahFilters.all],
              [
                'in_progress',
                inProgressCount > 0
                  ? `${t.competition.khatmahFilters.inProgress} (${inProgressCount})`
                  : t.competition.khatmahFilters.inProgress,
              ],
              ['remaining', t.competition.khatmahFilters.remaining],
              ['done', t.competition.khatmahFilters.done],
              ...(savedOfflineIds && savedOfflineIds.size > 0
                ? ([
                    [
                      'saved',
                      savedForVoiceCount > 0
                        ? `${t.offline.filterSaved} (${savedForVoiceCount})`
                        : t.offline.filterSaved,
                    ],
                  ] as const)
                : []),
            ] as const
          ).map(([filterId, label]) => (
            <button
              key={filterId}
              type="button"
              onClick={() => setKhatmahFilter(filterId)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                khatmahFilter === filterId
                  ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                  : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Surah Search Bar & Count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="recorded-surah-search" className="sr-only">
            {t.recordedQuranSearchSurahPlaceholder}
          </label>
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            id="recorded-surah-search"
            type="text"
            value={surahSearch}
            onChange={(e) => setSurahSearch(e.target.value)}
            placeholder={t.recordedQuranSearchSurahPlaceholder}
            aria-label={t.recordedQuranSearchSurahPlaceholder}
            className="w-full rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none ps-10 pe-9 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          {surahSearch && (
            <button
              type="button"
              onClick={() => setSurahSearch('')}
              aria-label={t.clearSearch}
              className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <span className="text-xs font-mono-tech font-bold text-[var(--text-muted)]">
          {t.recordedQuranSurahsCount(filteredSurahs.length)}
        </span>
      </div>

      {/* Attractive Grid of Surah Cards */}
      {filteredSurahs.length === 0 ? (
        <p className="py-10 text-center text-sm text-[var(--text-muted)]">
          {t.recordedQuranNoSurahMatch}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredSurahs.map((surah) => {
            const candidateStation =
              selectedVoice
                ? createRecordedQuranStation(surah, selectedVoice)
                : null;
            const isCardPlayingStation =
              Boolean(candidateStation) && candidateStation?.id === activeStationId;
            const isCardPlaying =
              isCardPlayingStation &&
              (status === 'playing' || status === 'ad');
            const isCardLoading =
              isCardPlayingStation && status === 'loading';
            const isSelectedInSurahMode =
              selectionOrder === 'surah-first' &&
              surah.number === selectedSurahNumber;
            const isHighlighted = isCardPlayingStation || isSelectedInSurahMode;
            const isSurahDone = completedSurahsSet.has(surah.number);
            const surahTitle =
              language === 'ar'
                ? `${t.recordedQuranSurahPrefix} ${surah.nameAr}`
                : surah.nameEn;

            return (
              <SurahCard
                key={surah.number}
                t={t}
                language={language}
                surah={surah}
                surahTitle={surahTitle}
                reciterName={
                  selectedReciter
                    ? language === 'ar'
                      ? selectedReciter.nameAr
                      : selectedReciter.nameEn
                    : undefined
                }
                isCardPlayingStation={isCardPlayingStation}
                isCardPlaying={isCardPlaying}
                isCardLoading={isCardLoading}
                isHighlighted={isHighlighted}
                isSurahDone={isSurahDone}
                repeatBadge={
                  isCardPlayingStation
                    ? formatRepeatBadge(repeatTarget, repeatPlayNumber)
                    : null
                }
                isSavedOffline={Boolean(
                  candidateStation && savedOfflineIds?.has(candidateStation.id)
                )}
                downloadPct={
                  candidateStation && downloadingMap?.[candidateStation.id]
                    ? downloadingMap[candidateStation.id].pct
                    : null
                }
                storedProgress={surahProgress[String(surah.number)]}
                progressStore={progressStore}
                hasToggleCompletion={Boolean(onToggleSurahCompleted)}
                onSelect={() =>
                  handleSurahCardSelect(
                    surah.number,
                    selectionOrder === 'reciter-first'
                  )
                }
                onPlayClick={() => handleSurahCardSelect(surah.number, true)}
                onToggleCompleted={
                  onToggleSurahCompleted
                    ? () => onToggleSurahCompleted(surah.number)
                    : undefined
                }
                onToggleRepeat={
                  onToggleRepeatSurah
                    ? () => handleSurahRepeatClick(surah.number)
                    : undefined
                }
                onToggleOfflineSave={
                  onToggleOfflineSave && candidateStation
                    ? () => onToggleOfflineSave(candidateStation)
                    : undefined
                }
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
