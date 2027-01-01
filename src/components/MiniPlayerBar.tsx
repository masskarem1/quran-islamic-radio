import {
  Loader2,
  Moon,
  Pause,
  PictureInPicture2,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Language, PlaybackStatus, Station } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import { EqualizerBars } from './EqualizerBars';
import { SeekProgressLine, useIsSeekable } from './SeekBar';
import { StationLogo } from './StationLogo';
import type { PlaybackProgressStore } from '../utils/playbackProgress';

interface MiniPlayerBarProps {
  t: TranslationDictionary;
  language: Language;
  station: Station;
  status: PlaybackStatus;
  muted: boolean;
  sleepIsActive: boolean;
  sleepFormattedRemaining: string;
  visible: boolean;
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleMute: () => void;
  onOpenMasperoPopup: () => void;
  isPipSupported: boolean;
  isPipOpen: boolean;
  onTogglePip: () => void;
  progressStore: PlaybackProgressStore;
}

export function MiniPlayerBar({
  t,
  language,
  station,
  status,
  muted,
  sleepIsActive,
  sleepFormattedRemaining,
  visible,
  onTogglePlay,
  onPrevious,
  onNext,
  onToggleMute,
  onOpenMasperoPopup,
  isPipSupported,
  isPipOpen,
  onTogglePip,
  progressStore,
}: MiniPlayerBarProps) {
  const isRecordedMedia = useIsSeekable(progressStore);
  if (!visible) return null;

  const isPortalOnly = station.streamType === 'maspero-portal';
  const isPlaying = !isPortalOnly && (status === 'playing' || status === 'ad');
  const isLoading = !isPortalOnly && status === 'loading';
  const primaryName = language === 'ar' ? station.nameAr : station.nameEn;

  const PrevIcon = language === 'ar' ? SkipForward : SkipBack;
  const NextIcon = language === 'ar' ? SkipBack : SkipForward;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-strong)] bg-[var(--bg-surface)]/92 backdrop-blur-xl shadow-2xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent-gold)]/45 to-transparent"
      />
      <SeekProgressLine store={progressStore} />
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <StationLogo
            station={station}
            language={language}
            sizeClass="w-9 h-9 sm:w-10 sm:h-10"
            isLive={status === 'playing'}
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] leading-snug line-clamp-2 break-words">
              {primaryName}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              {!isPortalOnly && (
                <EqualizerBars active={status === 'playing'} size="sm" />
              )}
              <p className="text-[11px] sm:text-xs text-[var(--text-muted)] truncate">
                {isPortalOnly
                  ? t.masperoPortalStatus
                  : status === 'playing' && isRecordedMedia
                  ? t.seek.recordedStatus
                  : t.status[status]}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {sleepIsActive && (
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono-tech px-2.5 py-1 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
              <Moon className="w-3 h-3" />
              {sleepFormattedRemaining}
            </span>
          )}

          {!isPortalOnly && isPipSupported && (
            <button
              type="button"
              onClick={onTogglePip}
              aria-label={isPipOpen ? t.closePip : t.openPip}
              title={isPipOpen ? t.closePip : t.openPip}
              className={`hidden sm:inline-flex p-2 rounded-xl border transition-colors cursor-pointer ${
                isPipOpen
                  ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/40 text-[var(--accent-gold)]'
                  : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.unmute : t.mute}
            className="hidden sm:inline-flex p-2 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-[var(--accent-gold)]" />
            )}
          </button>

          <button
            type="button"
            onClick={onPrevious}
            aria-label={t.previous}
            className="hidden sm:inline-flex p-2 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] cursor-pointer"
          >
            <PrevIcon className="w-4 h-4" />
          </button>

          {isPortalOnly && station.masperoUrl ? (
            <button
              type="button"
              onClick={onOpenMasperoPopup}
              aria-label={t.openMiniWindow}
              title={t.openMiniWindow}
              className="w-10 h-10 rounded-full bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] flex items-center justify-center shadow cursor-pointer"
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? t.pause : t.play}
              className="w-10 h-10 rounded-full bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] flex items-center justify-center shadow cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onNext}
            aria-label={t.next}
            className="p-2 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] cursor-pointer"
          >
            <NextIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
