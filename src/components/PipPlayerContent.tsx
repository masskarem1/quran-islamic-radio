import {
  ExternalLink,
  Loader2,
  Moon,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language, PlaybackStatus, Station } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import { EqualizerBars } from './EqualizerBars';
import { StationLogo } from './StationLogo';

interface PipPlayerContentProps {
  t: TranslationDictionary;
  language: Language;
  station: Station;
  status: PlaybackStatus;
  volume: number;
  muted: boolean;
  sleepIsActive: boolean;
  sleepFormattedRemaining: string;
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onOpenMasperoPopup: () => void;
  onClosePip: () => void;
}

export function PipPlayerContent({
  t,
  language,
  station,
  status,
  volume,
  muted,
  sleepIsActive,
  sleepFormattedRemaining,
  onTogglePlay,
  onPrevious,
  onNext,
  onVolumeChange,
  onToggleMute,
  onOpenMasperoPopup,
  onClosePip,
}: PipPlayerContentProps) {
  const isPortalOnly = station.streamType === 'maspero-portal';
  const isPlaying = !isPortalOnly && (status === 'playing' || status === 'ad');
  const isLoading = !isPortalOnly && status === 'loading';
  const primaryName = language === 'ar' ? station.nameAr : station.nameEn;

  const PrevIcon = language === 'ar' ? SkipForward : SkipBack;
  const NextIcon = language === 'ar' ? SkipBack : SkipForward;

  return (
    <div className="h-screen w-full bg-[var(--bg-app)] text-[var(--text-primary)] p-3.5 flex flex-col justify-between gap-2.5 select-none">
      {/* Top Row: Station Logo, Name, Status, Close PiP */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <StationLogo
            station={station}
            language={language}
            sizeClass="w-11 h-11"
            isLive={!isPortalOnly && status === 'playing'}
          />
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-[var(--text-primary)] truncate">
              {primaryName}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] font-bold text-[var(--accent-gold)] truncate">
                {isPortalOnly ? t.masperoPortalStatus : t.status[status]}
              </span>
              {!isPortalOnly && (
                <EqualizerBars active={status === 'playing'} size="sm" />
              )}
              {sleepIsActive && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono-tech px-1.5 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                  <Moon className="w-2.5 h-2.5" />
                  {sleepFormattedRemaining}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClosePip}
          aria-label={t.closePip}
          title={t.closePip}
          className="p-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom Row: Transport + Volume */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevious}
            aria-label={t.previous}
            title={t.previous}
            className="p-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] cursor-pointer"
          >
            <PrevIcon className="w-4 h-4" />
          </button>

          {isPortalOnly ? (
            <button
              type="button"
              onClick={onOpenMasperoPopup}
              aria-label={t.openMiniWindow}
              title={t.openMiniWindow}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs font-extrabold cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t.openMiniWindow}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? t.pause : t.play}
              className="w-9 h-9 rounded-full bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] flex items-center justify-center shadow cursor-pointer"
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
            title={t.next}
            className="p-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] cursor-pointer"
          >
            <NextIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.unmute : t.mute}
            className="text-[var(--text-secondary)] hover:text-[var(--accent-gold)] cursor-pointer"
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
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
            className="w-20 studio-slider cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
