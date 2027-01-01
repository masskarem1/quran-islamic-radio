import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  ArrowDownToLine,
  Car,
  ChevronDown,
  ExternalLink,
  Flag,
  Globe,
  HardDrive,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  Radio,
  Repeat,
  Repeat1,
  Share2,
  SkipBack,
  SkipForward,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language, PlaybackStatus, Station } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import { SLEEP_PRESETS_MINUTES } from '../hooks/useSleepTimer';
import {
  DailymotionPlayerBridge,
  type DailymotionBridgeHandle,
} from './DailymotionPlayerBridge';
import {
  SoundCloudPlayerBridge,
  type SoundCloudBridgeHandle,
} from './SoundCloudPlayerBridge';
import { EqualizerBars } from './EqualizerBars';
import { SeekBar, useIsSeekable } from './SeekBar';
import { StationLogo } from './StationLogo';
import { isOfflineDownloadable } from '../utils/offlineAudioStore';
import {
  formatRepeatBadge,
  isNonLiveCard,
  parseCustomRepeatInput,
  REPEAT_PRESET_COUNTS,
  type PlaybackProgressStore,
  type RepeatTarget,
} from '../utils/playbackProgress';

interface NowPlayingDeckProps {
  t: TranslationDictionary;
  language: Language;
  station: Station;
  status: PlaybackStatus;
  hasStartedDailymotion: boolean;
  hasStartedSoundCloud?: boolean;
  isFavorite: boolean;
  volume: number;
  muted: boolean;
  sleepSelectedMinutes: number | null;
  sleepIsActive: boolean;
  sleepFormattedRemaining: string;
  dmBridgeRef: RefObject<DailymotionBridgeHandle | null>;
  scBridgeRef?: RefObject<SoundCloudBridgeHandle | null>;
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleFavorite: () => void;
  onShareStation: () => void;
  isReportedByUser: boolean;
  isFlaggedBroken: boolean;
  onReportBroken: () => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onSetSleepTimer: (minutes: number | null) => void;
  onDmStatusChange: (status: PlaybackStatus) => void;
  onDmVolumeSync: (volume: number, muted: boolean) => void;
  onOpenAddModal: () => void;
  isMasperoPopupOpen: boolean;
  masperoPopupBlocked: boolean;
  onOpenMasperoPopup: () => void;
  onCloseMasperoPopup: () => void;
  isPipSupported: boolean;
  isPipOpen: boolean;
  onTogglePip: () => void;
  onOpenDrivingMode: () => void;
  progressStore: PlaybackProgressStore;
  onSeekTo: (seconds: number) => void;
  onSeekBy: (deltaSeconds: number) => void;
  repeatTarget?: RepeatTarget;
  repeatPlayNumber?: number;
  onSetRepeatTarget?: (target: RepeatTarget) => void;
  onShouldRepeatOnEnd?: () => boolean;
  isSavedOffline?: boolean;
  downloadProgressPct?: number | null;
  onToggleOfflineSave?: () => void;
}

export function NowPlayingDeck({
  t,
  language,
  station,
  status,
  hasStartedDailymotion,
  hasStartedSoundCloud = false,
  isFavorite,
  volume,
  muted,
  sleepSelectedMinutes,
  sleepIsActive,
  sleepFormattedRemaining,
  dmBridgeRef,
  scBridgeRef,
  onTogglePlay,
  onPrevious,
  onNext,
  onToggleFavorite,
  onShareStation,
  isReportedByUser,
  isFlaggedBroken,
  onReportBroken,
  onVolumeChange,
  onToggleMute,
  onSetSleepTimer,
  onDmStatusChange,
  onDmVolumeSync,
  onOpenAddModal,
  isMasperoPopupOpen,
  masperoPopupBlocked,
  onOpenMasperoPopup,
  onCloseMasperoPopup,
  isPipSupported,
  isPipOpen,
  onTogglePip,
  onOpenDrivingMode,
  progressStore,
  onSeekTo,
  onSeekBy,
  repeatTarget = null,
  repeatPlayNumber = 1,
  onSetRepeatTarget,
  onShouldRepeatOnEnd,
  isSavedOffline = false,
  downloadProgressPct = null,
  onToggleOfflineSave,
}: NowPlayingDeckProps) {
  const [monitorExpanded, setMonitorExpanded] = useState(false);
  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);
  const [repeatMenuOpen, setRepeatMenuOpen] = useState(false);
  const [customRepeatInput, setCustomRepeatInput] = useState('');
  const sleepMenuRef = useRef<HTMLDivElement | null>(null);
  const repeatMenuRef = useRef<HTMLDivElement | null>(null);
  const isRecordedMedia = useIsSeekable(progressStore);

  useEffect(() => {
    if (!sleepMenuOpen && !repeatMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const targetNode = event.target as Node;
      if (
        sleepMenuOpen &&
        sleepMenuRef.current &&
        !sleepMenuRef.current.contains(targetNode)
      ) {
        setSleepMenuOpen(false);
      }
      if (
        repeatMenuOpen &&
        repeatMenuRef.current &&
        !repeatMenuRef.current.contains(targetNode)
      ) {
        setRepeatMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSleepMenuOpen(false);
        setRepeatMenuOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [repeatMenuOpen, sleepMenuOpen]);

  const isPortalOnly = station.streamType === 'maspero-portal';
  const isRecordedQuranSurah = station.id.startsWith('recorded-quran-');
  const isRepeatable = !isPortalOnly && (isNonLiveCard(station) || isRecordedMedia);
  const repeatBadge = formatRepeatBadge(repeatTarget, repeatPlayNumber);
  const isRepeatActive = repeatTarget !== null;
  const isPlaying = !isPortalOnly && (status === 'playing' || status === 'ad');
  const isLoading = !isPortalOnly && status === 'loading';
  const isDecorativeWaveformOnly =
    !isPortalOnly &&
    !(station.streamType === 'dailymotion' && station.dailymotionId) &&
    !(station.streamType === 'soundcloud' && station.streamUrl);
  const primaryName = language === 'ar' ? station.nameAr : station.nameEn;
  const description = language === 'ar' ? station.descriptionAr : station.descriptionEn;
  const estimatedMbPerHour = station.bitrate
    ? Math.max(1, Math.round((station.bitrate * 3600) / 8192))
    : null;

  const statusBadgeClass = (() => {
    if (isPortalOnly) {
      return 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]';
    }
    switch (status) {
      case 'playing':
        return isRecordedMedia
          ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border-[var(--accent-gold)]/30'
          : 'bg-red-500/15 text-red-500 border-red-500/30';
      case 'ad':
        return 'bg-amber-500/15 text-amber-500 border-amber-500/30';
      case 'loading':
        return 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border-[var(--accent-gold)]/30';
      case 'error':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      default:
        return 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]';
    }
  })();

  const PrevIcon = language === 'ar' ? SkipForward : SkipBack;
  const NextIcon = language === 'ar' ? SkipBack : SkipForward;

  return (
    <section
      aria-label={primaryName}
      className="relative rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-deck)] p-4 sm:p-6 transition-colors"
    >
      {/* Decorative wrapper keeps sheen clipped inside rounded corners without clipping dropdown menus */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
      >
        <div
          className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${
            isPlaying ? 'via-[var(--accent-gold)]/75' : 'via-[var(--accent-gold)]/30'
          } to-transparent transition-opacity`}
        />
      </div>
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Left/Start: Station identity & controls */}
        <div className="lg:col-span-8 flex flex-col gap-3.5 sm:gap-5">
          {/* Station Identity */}
          <div className="flex flex-col gap-3">
            {/* Row 1: Logo + Status + Quick Actions */}
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-wrap">
                <StationLogo
                  station={station}
                  language={language}
                  sizeClass="w-12 h-12 sm:w-16 sm:h-16"
                  isLive={!isPortalOnly && status === 'playing'}
                />

                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full border ${statusBadgeClass}`}
                >
                  {isPortalOnly ? (
                    <Globe className="w-3 h-3 text-[var(--accent-gold)]" />
                  ) : (
                    <>
                      {status === 'playing' && !isRecordedMedia && (
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      )}
                      {status === 'loading' && (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      )}
                    </>
                  )}
                  <span>
                    {isPortalOnly
                      ? t.masperoPortalStatus
                      : status === 'playing' && isRecordedMedia
                      ? t.seek.recordedStatus
                      : t.status[status]}
                  </span>
                </span>

                {!isPortalOnly && <EqualizerBars active={status === 'playing'} size="sm" />}

                {isFlaggedBroken && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    {t.pulse.reportedOfflineBadge}
                  </span>
                )}

                <span className="hidden sm:inline-flex text-xs px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                  {t.categories[station.category]}
                </span>

                <span className="hidden sm:inline-flex text-[11px] font-mono-tech px-2 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                  {t.streamTypes[station.streamType]}
                </span>

                {station.bitrate && estimatedMbPerHour !== null && (
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] whitespace-nowrap">
                    <span dir="ltr" className="font-mono-tech">
                      {station.bitrate} kbps
                    </span>
                    <span aria-hidden="true" className="opacity-45">
                      •
                    </span>
                    <span>{t.pulse.estimatedUsage(estimatedMbPerHour)}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!isRecordedQuranSurah && (
                  <button
                    type="button"
                    onClick={onToggleFavorite}
                    aria-label={isFavorite ? t.favoriteRemove : t.favoriteAdd}
                    title={isFavorite ? t.favoriteRemove : t.favoriteAdd}
                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                      isFavorite
                        ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/40 text-[var(--accent-gold)]'
                        : 'bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onShareStation}
                  aria-label={t.shareStation}
                  title={t.shareStation}
                  className="p-2 rounded-xl border bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                </button>

                {!isPortalOnly && !isRecordedQuranSurah && (
                  <button
                    type="button"
                    onClick={onReportBroken}
                    aria-label={
                      isReportedByUser ? t.pulse.reportedAlready : t.pulse.reportBroken
                    }
                    title={
                      isReportedByUser ? t.pulse.reportedAlready : t.pulse.reportBroken
                    }
                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                      isReportedByUser
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                        : status === 'error'
                        ? 'bg-rose-500/15 border-rose-500/40 text-rose-400 hover:bg-rose-500/25'
                        : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-amber-400'
                    }`}
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                )}

                {station.masperoUrl && (
                  <a
                    href={station.masperoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={t.openOnMaspero}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t.openOnMaspero}</span>
                  </a>
                )}
              </div>
            </div>

            {/* Row 2: Unobstructed Full Station Name + Subtle Mobile Metadata */}
            <div className="min-w-0">
              <h2 className="text-lg sm:text-2xl font-extrabold text-[var(--text-primary)] leading-snug break-words">
                {primaryName}
              </h2>

              <div className="sm:hidden text-xs text-[var(--text-muted)] mt-1 flex flex-wrap items-center gap-1.5">
                <span>{t.categories[station.category]}</span>
                {station.bitrate && estimatedMbPerHour !== null && (
                  <>
                    <span aria-hidden="true" className="opacity-45">
                      •
                    </span>
                    <span dir="ltr" className="font-mono-tech">
                      {station.bitrate} kbps
                    </span>
                    <span aria-hidden="true" className="opacity-45">
                      •
                    </span>
                    <span>{t.pulse.estimatedUsage(estimatedMbPerHour)}</span>
                  </>
                )}
              </div>

              {description && (
                <p className="hidden sm:block mt-1.5 text-sm text-[var(--text-secondary)] line-clamp-2">
                  {description}
                </p>
              )}
            </div>
          </div>

          {/* Seek bar (recorded / on-demand audio only) */}
          {!isPortalOnly && (
            <SeekBar
              t={t}
              store={progressStore}
              onSeekTo={onSeekTo}
              onSeekBy={onSeekBy}
            />
          )}

          {/* Controls Row */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 sm:gap-4 pt-3.5 sm:pt-4 border-t border-[var(--border-subtle)]">
            {/* Transport Buttons */}
            <div className="w-full sm:w-auto flex items-center justify-center sm:justify-start gap-2.5">
              <button
                type="button"
                onClick={onPrevious}
                aria-label={t.previous}
                title={t.previous}
                className="p-2.5 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <PrevIcon className="w-5 h-5" />
              </button>

              {isPortalOnly && station.masperoUrl ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenMasperoPopup}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] font-extrabold text-sm shadow-md transition-transform active:scale-[0.98] cursor-pointer"
                  >
                    <PictureInPicture2 className="w-4 h-4" />
                    <span>{t.openMiniWindow}</span>
                  </button>

                  {isMasperoPopupOpen && (
                    <button
                      type="button"
                      onClick={onCloseMasperoPopup}
                      className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-xs font-bold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{t.closeMiniWindow}</span>
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? t.pause : t.play}
                  className="btn-gold-primary inline-flex items-center justify-center gap-2 flex-1 sm:flex-initial max-w-[220px] sm:min-w-[136px] px-5 py-3 rounded-xl font-extrabold text-sm cursor-pointer"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current" />
                  )}
                  <span>{isPlaying ? t.pause : t.play}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onNext}
                aria-label={t.next}
                title={t.next}
                className="p-2.5 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <NextIcon className="w-5 h-5" />
              </button>

              {isRepeatable && onSetRepeatTarget && (
                <div ref={repeatMenuRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={repeatMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setRepeatMenuOpen((prev) => !prev)}
                    aria-pressed={isRepeatActive}
                    aria-label={
                      repeatBadge
                        ? `${t.seek.repeatOn} (${repeatBadge})`
                        : t.seek.repeatOff
                    }
                    title={
                      repeatBadge
                        ? `${t.seek.repeatOn} (${repeatBadge})`
                        : t.seek.repeatOff
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                      isRepeatActive
                        ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/50 text-[var(--accent-gold)]'
                        : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]'
                    }`}
                  >
                    {isRepeatActive ? (
                      <Repeat1 className="w-5 h-5" />
                    ) : (
                      <Repeat className="w-5 h-5" />
                    )}
                    {repeatBadge && (
                      <bdi
                        dir="ltr"
                        className="text-xs font-mono-tech font-extrabold tabular-nums"
                      >
                        {repeatBadge}
                      </bdi>
                    )}
                  </button>

                  {repeatMenuOpen && (
                    <div
                      role="menu"
                      className="absolute end-0 mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl p-2.5 z-30 space-y-2"
                    >
                      <div className="px-1.5 text-[11px] font-bold text-[var(--text-muted)]">
                        {t.seek.repeatMenuTitle}
                      </div>

                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSetRepeatTarget(null);
                            setRepeatMenuOpen(false);
                          }}
                          className={`w-full text-start px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                            repeatTarget === null
                              ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                              : 'hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {t.seek.repeatOffOption}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSetRepeatTarget('infinite');
                            setRepeatMenuOpen(false);
                          }}
                          className={`w-full text-start px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                            repeatTarget === 'infinite'
                              ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                              : 'hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)]'
                          }`}
                        >
                          {t.seek.repeatInfiniteOption}
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-1">
                        {REPEAT_PRESET_COUNTS.map((count) => (
                          <button
                            key={count}
                            type="button"
                            onClick={() => {
                              onSetRepeatTarget(count);
                              setRepeatMenuOpen(false);
                            }}
                            className={`px-2 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                              repeatTarget === count
                                ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)] text-[#090d16]'
                                : 'bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-gold)]/50'
                            }`}
                          >
                            {t.seek.repeatTimes(count)}
                          </button>
                        ))}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const result = parseCustomRepeatInput(customRepeatInput);
                          if (result.valid) {
                            onSetRepeatTarget(result.target);
                            setCustomRepeatInput('');
                            setRepeatMenuOpen(false);
                          }
                        }}
                        className="flex items-center gap-1.5 pt-1.5 border-t border-[var(--border-subtle)]"
                      >
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9\u0660-\u0669\u06F0-\u06F9]*"
                          dir="ltr"
                          maxLength={3}
                          value={customRepeatInput}
                          onChange={(e) => {
                            const cleaned = e.target.value
                              .replace(/[\u0660-\u0669]/g, (d) =>
                                String(d.charCodeAt(0) - 0x0660)
                              )
                              .replace(/[\u06F0-\u06F9]/g, (d) =>
                                String(d.charCodeAt(0) - 0x06f0)
                              )
                              .replace(/[^\d]/g, '')
                              .slice(0, 3);
                            setCustomRepeatInput(cleaned);
                          }}
                          placeholder={t.seek.repeatCustomPlaceholder}
                          aria-label={t.seek.repeatCustomPlaceholder}
                          className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-base sm:text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
                        />
                        <button
                          type="submit"
                          disabled={!parseCustomRepeatInput(customRepeatInput).valid}
                          className="px-3 py-1.5 rounded-lg bg-[var(--accent-gold)] disabled:opacity-45 text-[#090d16] text-xs font-extrabold shrink-0 cursor-pointer disabled:cursor-not-allowed"
                        >
                          {t.seek.repeatApplyBtn}
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Volume + Sleep Timer + PiP + Driving Mode */}
            <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end flex-wrap gap-2">
              <div className="flex items-center gap-2 p-2 sm:px-3 sm:py-1.5 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? t.unmute : t.mute}
                  title={muted ? t.unmute : t.mute}
                  className="text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[var(--accent-gold)]" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={muted ? 0 : volume}
                  aria-label={t.volume}
                  onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                  className="hidden sm:block w-24 sm:w-28 studio-slider cursor-pointer"
                />
                <span className="hidden sm:inline text-[11px] font-mono-tech text-[var(--text-muted)] w-8 text-end">
                  {Math.round((muted ? 0 : volume) * 100)}%
                </span>
              </div>

              {/* Sleep Timer Dropdown */}
              <div ref={sleepMenuRef} className="relative">
                <button
                  type="button"
                  aria-expanded={sleepMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setSleepMenuOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    sleepIsActive
                      ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/40 text-[var(--accent-gold)]'
                      : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span className={sleepIsActive ? 'font-mono-tech' : ''}>
                    {sleepIsActive
                      ? t.sleepRemaining(sleepFormattedRemaining)
                      : t.sleepTimer}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {sleepMenuOpen && (
                  <div className="absolute end-0 mt-2 w-44 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl p-1.5 z-30">
                    <button
                      type="button"
                      onClick={() => {
                        onSetSleepTimer(null);
                        setSleepMenuOpen(false);
                      }}
                      className={`w-full text-start px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        sleepSelectedMinutes === null
                          ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
                      }`}
                    >
                      {t.sleepOff}
                    </button>
                    {SLEEP_PRESETS_MINUTES.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          onSetSleepTimer(mins);
                          setSleepMenuOpen(false);
                        }}
                        className={`w-full text-start px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          sleepSelectedMinutes === mins
                            ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
                        }`}
                      >
                        {t.sleepMinutes(mins)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!isPortalOnly && isPipSupported && (
                <button
                  type="button"
                  onClick={onTogglePip}
                  aria-label={isPipOpen ? t.closePip : t.openPip}
                  title={isPipOpen ? t.closePip : t.openPip}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    isPipOpen
                      ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/40 text-[var(--accent-gold)]'
                      : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <PictureInPicture2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {isPipOpen ? t.closePip : t.openPip}
                  </span>
                </button>
              )}

              {(isOfflineDownloadable(station) ||
                (station.streamType === 'audio' && isRecordedMedia)) &&
                onToggleOfflineSave && (
                  <button
                    type="button"
                    onClick={onToggleOfflineSave}
                    aria-pressed={isSavedOffline}
                    aria-label={
                      downloadProgressPct !== null
                        ? `${t.offline.downloadingPct(downloadProgressPct)} — ${t.offline.cancelDownload}`
                        : isSavedOffline
                        ? t.offline.savedOffline
                        : t.offline.saveOffline
                    }
                    title={
                      downloadProgressPct !== null
                        ? t.offline.cancelDownload
                        : isSavedOffline
                        ? t.offline.savedOffline
                        : t.offline.saveOffline
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                      downloadProgressPct !== null
                        ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/45 text-[var(--accent-gold)]'
                        : isSavedOffline
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                        : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-emerald-400'
                    }`}
                  >
                    {downloadProgressPct !== null ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span className="font-mono-tech">
                          {t.offline.downloadingPct(downloadProgressPct)}
                        </span>
                      </>
                    ) : isSavedOffline ? (
                      <>
                        <HardDrive className="w-3.5 h-3.5" />
                        <span>{t.offline.savedOffline}</span>
                      </>
                    ) : (
                      <>
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t.offline.saveOffline}</span>
                      </>
                    )}
                  </button>
                )}

              {!isPortalOnly && (
                <button
                  type="button"
                  onClick={onOpenDrivingMode}
                  aria-label={t.companion.drivingModeTitle}
                  title={t.companion.drivingModeTitle}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
                >
                  <Car className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {t.companion.drivingModeButton}
                  </span>
                </button>
              )}
            </div>
          </div>

          {isPortalOnly && masperoPopupBlocked && (
            <p className="text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2">
              {t.popupBlockedNotice}
            </p>
          )}
        </div>

        {/* Right/End: Live Stream Monitor / Portal Card / Waveform */}
        <div
          className={`${
            monitorExpanded
              ? 'lg:col-span-12 flex'
              : `lg:col-span-4 ${isDecorativeWaveformOnly ? 'hidden lg:flex' : 'flex'}`
          } flex-col gap-2`}
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="font-semibold flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              {station.streamType === 'dailymotion'
                ? t.liveMonitor
                : station.streamType === 'soundcloud'
                ? 'SoundCloud'
                : isPortalOnly
                ? t.masperoPortalStatus
                : t.audioWaveformLabel}
            </span>
            {station.streamType === 'dailymotion' && (
              <button
                type="button"
                onClick={() => setMonitorExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] cursor-pointer"
              >
                {monitorExpanded ? (
                  <>
                    <Minimize2 className="w-3 h-3" />
                    <span>{t.compactMonitor}</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3 h-3" />
                    <span>{t.expandMonitor}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {isPortalOnly ? (
            <div className="w-full min-h-[168px] rounded-xl border border-[var(--border-subtle)] bg-gradient-to-br from-[var(--bg-surface-elevated)] to-[var(--bg-app)] p-4 flex flex-col items-center justify-center text-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <p className="text-xs font-extrabold text-[var(--text-primary)]">
                {t.masperoPortalNoticeTitle}
              </p>
              <p className="text-[11px] leading-relaxed text-[var(--text-muted)] max-w-[260px]">
                {t.masperoPortalNoticeBody}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {station.masperoUrl && (
                  <>
                    <button
                      type="button"
                      onClick={onOpenMasperoPopup}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs font-extrabold cursor-pointer"
                    >
                      <PictureInPicture2 className="w-3.5 h-3.5" />
                      <span>{t.openMiniWindow}</span>
                    </button>
                    <a
                      href={station.masperoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{t.openInNewTab}</span>
                    </a>
                  </>
                )}
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{t.addCustomLinkHint}</span>
                </button>
              </div>
              {isMasperoPopupOpen && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  {t.miniWindowOpenBadge}
                </span>
              )}
            </div>
          ) : station.streamType === 'dailymotion' && station.dailymotionId ? (
            <div
              className={`w-full min-w-[220px] ${
                monitorExpanded ? 'aspect-video max-h-[420px]' : 'aspect-video'
              } rounded-xl border border-[var(--border-subtle)] bg-black overflow-hidden relative`}
            >
              {hasStartedDailymotion ? (
                <DailymotionPlayerBridge
                  ref={dmBridgeRef}
                  videoId={station.dailymotionId}
                  shouldPlay={status !== 'paused'}
                  volume={volume}
                  muted={muted}
                  onStatusChange={onDmStatusChange}
                  onVolumeSync={onDmVolumeSync}
                  fallbackHint={t.monitorFallbackHint}
                />
              ) : (
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="w-full h-full flex flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-[#131a29] to-[#080c14] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors p-4 text-center cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-full bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/40 flex items-center justify-center text-[var(--accent-gold)]">
                    <Play className="w-5 h-5 fill-current" />
                  </span>
                  <span className="text-xs font-medium max-w-[220px]">
                    {t.monitorIdleHint}
                  </span>
                </button>
              )}
            </div>
          ) : station.streamType === 'soundcloud' && station.streamUrl ? (
            <div className="w-full min-w-[220px] h-[166px] rounded-xl border border-[var(--border-subtle)] bg-[#111622] overflow-hidden relative">
              {hasStartedSoundCloud ? (
                <SoundCloudPlayerBridge
                  key={station.id}
                  ref={scBridgeRef}
                  trackUrl={station.streamUrl}
                  title={primaryName}
                  shouldPlay={status !== 'paused'}
                  shouldRepeatOnEnd={onShouldRepeatOnEnd}
                  volume={volume}
                  muted={muted}
                  progressStore={progressStore}
                  onStatusChange={onDmStatusChange}
                  fallbackHint={t.monitorFallbackHint}
                />
              ) : (
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="w-full h-full flex flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-[#131a29] to-[#080c14] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors p-4 text-center cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-full bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/40 flex items-center justify-center text-[var(--accent-gold)]">
                    <Play className="w-5 h-5 fill-current" />
                  </span>
                  <span className="text-xs font-medium max-w-[220px]">
                    {t.monitorIdleHint}
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div className="relative overflow-hidden w-full aspect-video rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[var(--bg-surface-elevated)] to-[var(--bg-app)] flex flex-col items-center justify-center gap-3.5 p-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 islamic-pattern opacity-60"
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute w-40 h-40 rounded-full bg-[var(--accent-gold)]/15 blur-3xl transition-opacity duration-500 ${
                  status === 'playing' ? 'opacity-100' : 'opacity-35'
                }`}
              />
              <div className="relative z-10 flex items-end gap-1.5 h-14">
                {Array.from({ length: 14 }).map((_, idx) => (
                  <span
                    key={idx}
                    style={{ animationDelay: `${idx * 85}ms` }}
                    className={`w-1.5 h-full rounded-full bg-gradient-to-t from-[var(--accent-gold)]/45 to-[var(--accent-gold)] eq-bar ${
                      status === 'playing'
                        ? idx % 3 === 0
                          ? 'eq-bar-1'
                          : idx % 3 === 1
                          ? 'eq-bar-2'
                          : 'eq-bar-3'
                        : 'scale-y-25 opacity-35'
                    }`}
                  />
                ))}
              </div>
              <div className="relative z-10 flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-surface)]/80 backdrop-blur-xs border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)] max-w-full">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    status === 'playing'
                      ? isRecordedMedia
                        ? 'bg-emerald-400'
                        : 'bg-red-500 animate-pulse'
                      : 'bg-[var(--text-muted)]/50'
                  }`}
                />
                <span className="inline-flex items-center gap-1.5 truncate">
                  <span className="truncate">{t.categories[station.category]}</span>
                  {station.bitrate && (
                    <>
                      <span aria-hidden="true" className="opacity-45">·</span>
                      <span dir="ltr" className="font-mono-tech shrink-0">
                        {station.bitrate} kbps
                      </span>
                    </>
                  )}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
