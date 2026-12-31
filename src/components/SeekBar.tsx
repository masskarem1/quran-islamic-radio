import { useState, useSyncExternalStore } from 'react';
import { Repeat, Repeat1, RotateCcw, RotateCw } from 'lucide-react';
import type { TranslationDictionary } from '../i18n/translations';
import {
  formatPlaybackTime,
  formatRepeatBadge,
  type PlaybackProgressStore,
  type RepeatTarget,
} from '../utils/playbackProgress';

const SKIP_SECONDS = 10;

function usePlaybackProgress(store: PlaybackProgressStore) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

/** Re-renders only when seekability flips (not on every time update). */
export function useIsSeekable(store: PlaybackProgressStore): boolean {
  const getIsSeekable = () => store.getSnapshot().isSeekable;
  return useSyncExternalStore(store.subscribe, getIsSeekable, getIsSeekable);
}

interface SeekBarProps {
  t: TranslationDictionary;
  store: PlaybackProgressStore;
  onSeekTo: (seconds: number) => void;
  onSeekBy: (deltaSeconds: number) => void;
  repeatTarget?: RepeatTarget;
  repeatPlayNumber?: number;
  onCycleRepeat?: () => void;
  darkSurface?: boolean;
}

/**
 * Seek (scrub) bar shown only for recorded / on-demand audio.
 * Live streams have no finite duration, so this renders nothing for them.
 */
export function SeekBar({
  t,
  store,
  onSeekTo,
  onSeekBy,
  repeatTarget = null,
  repeatPlayNumber = 1,
  onCycleRepeat,
  darkSurface = false,
}: SeekBarProps) {
  const { isSeekable, currentTime, duration } = usePlaybackProgress(store);
  const [dragValue, setDragValue] = useState<number | null>(null);

  if (!isSeekable || duration <= 0) return null;

  const repeatBadge = formatRepeatBadge(repeatTarget, repeatPlayNumber);
  const isRepeatActive = repeatTarget !== null;

  const shownTime = dragValue ?? currentTime;
  const pct = Math.max(0, Math.min(100, (shownTime / duration) * 100));

  const commitDrag = () => {
    if (dragValue === null) return;
    onSeekTo(dragValue);
    setDragValue(null);
  };

  return (
    <div dir="ltr" className="flex flex-col gap-1.5">
      <input
        type="range"
        min={0}
        max={duration}
        step={1}
        value={shownTime}
        aria-label={t.seek.sliderLabel}
        aria-valuetext={`${formatPlaybackTime(shownTime)} / ${formatPlaybackTime(duration)}`}
        onChange={(e) => setDragValue(parseFloat(e.target.value))}
        onPointerUp={commitDrag}
        onKeyUp={commitDrag}
        onBlur={commitDrag}
        className="seek-slider w-full cursor-pointer"
        style={{
          background: darkSurface
            ? `linear-gradient(to right, #fbbf24 0%, #fbbf24 ${pct}%, #27272a ${pct}%, #27272a 100%)`
            : `linear-gradient(to right, var(--accent-gold) 0%, var(--accent-gold) ${pct}%, var(--bg-surface-elevated) ${pct}%, var(--bg-surface-elevated) 100%)`,
        }}
      />

      <div className="flex items-center justify-between gap-2">
        <span
          className={`min-w-[52px] text-[11px] font-mono-tech tabular-nums ${
            darkSurface ? 'text-zinc-300' : 'text-[var(--text-secondary)]'
          }`}
        >
          {formatPlaybackTime(shownTime)}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSeekBy(-SKIP_SECONDS)}
            aria-label={t.seek.back(SKIP_SECONDS)}
            title={t.seek.back(SKIP_SECONDS)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-mono-tech font-bold transition-colors cursor-pointer ${
              darkSurface
                ? 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200 hover:text-amber-400'
                : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{SKIP_SECONDS}</span>
          </button>
          <button
            type="button"
            onClick={() => onSeekBy(SKIP_SECONDS)}
            aria-label={t.seek.forward(SKIP_SECONDS)}
            title={t.seek.forward(SKIP_SECONDS)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-mono-tech font-bold transition-colors cursor-pointer ${
              darkSurface
                ? 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200 hover:text-amber-400'
                : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]'
            }`}
          >
            <span>{SKIP_SECONDS}</span>
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          {onCycleRepeat && (
            <button
              type="button"
              onClick={onCycleRepeat}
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
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                isRepeatActive
                  ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/50 text-[var(--accent-gold)]'
                  : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]'
              }`}
            >
              {isRepeatActive ? (
                <Repeat1 className="w-3.5 h-3.5" />
              ) : (
                <Repeat className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {repeatBadge ?? t.seek.repeatOff}
              </span>
            </button>
          )}
        </div>

        <span
          className={`min-w-[52px] text-end text-[11px] font-mono-tech tabular-nums ${
            darkSurface ? 'text-zinc-400' : 'text-[var(--text-muted)]'
          }`}
        >
          {formatPlaybackTime(duration)}
        </span>
      </div>
    </div>
  );
}

/** Thin, non-interactive progress line for the sticky mini player. */
export function SeekProgressLine({ store }: { store: PlaybackProgressStore }) {
  const { isSeekable, currentTime, duration } = usePlaybackProgress(store);
  if (!isSeekable || duration <= 0) return null;
  const pct = Math.max(0, Math.min(100, (currentTime / duration) * 100));

  return (
    <div
      aria-hidden="true"
      className="absolute top-0 left-0 right-0 h-0.5 bg-[var(--bg-surface-elevated)] overflow-hidden"
    >
      <div
        className="absolute top-0 left-0 h-full bg-[var(--accent-gold)] transition-[width] duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
