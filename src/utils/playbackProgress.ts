import type { Station } from '../types/radio';

export interface PlaybackProgress {
  /** True only for finite (non-live) media where seeking makes sense. */
  isSeekable: boolean;
  currentTime: number;
  duration: number;
}

export interface PlaybackProgressStore {
  getSnapshot: () => PlaybackProgress;
  subscribe: (listener: () => void) => () => void;
  set: (next: PlaybackProgress) => void;
  reset: () => void;
}

export const INITIAL_PLAYBACK_PROGRESS: PlaybackProgress = {
  isSeekable: false,
  currentTime: 0,
  duration: 0,
};

export function clampSeekTime(seconds: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0 || Number.isNaN(seconds)) return 0;
  return Math.max(0, Math.min(Math.max(0, duration - 0.25), seconds));
}

/**
 * Tiny external store so only the components that render the seek bar
 * re-render on every `timeupdate`, instead of the whole App tree.
 */
export function createPlaybackProgressStore(): PlaybackProgressStore {
  let state: PlaybackProgress = INITIAL_PLAYBACK_PROGRESS;
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const listener of listeners) listener();
  };

  return {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set: (next) => {
      const currentTime = Math.max(0, next.currentTime || 0);
      const duration = Math.max(0, next.duration || 0);
      if (
        state.isSeekable === next.isSeekable &&
        Math.abs(state.currentTime - currentTime) < 0.2 &&
        state.duration === duration
      ) {
        return;
      }
      state = { isSeekable: next.isSeekable, currentTime, duration };
      emit();
    },
    reset: () => {
      if (state === INITIAL_PLAYBACK_PROGRESS) return;
      state = INITIAL_PLAYBACK_PROGRESS;
      emit();
    },
  };
}

/** Formats seconds as m:ss or h:mm:ss (always Latin digits, LTR). */
export function formatPlaybackTime(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${ss}`;
  }
  return `${minutes}:${ss}`;
}

/**
 * Returns true for cards representing non-live / on-demand recordings
 * (SoundCloud tracks, Recorded Quran Surahs) rather than live broadcast stations.
 */
export function isNonLiveCard(station: Station): boolean {
  return (
    station.streamType === 'soundcloud' ||
    station.id.startsWith('recorded-quran-')
  );
}

export type RepeatTarget = null | 'infinite' | number;

export const REPEAT_PRESET_COUNTS = [2, 3, 5, 7, 10] as const;
export const REPEAT_CYCLE_ORDER: RepeatTarget[] = [null, 'infinite', 3, 5, 10];
export const MAX_REPEAT_COUNT = 99;

export function sanitizeRepeatTarget(raw: unknown): RepeatTarget {
  if (raw === 'infinite' || raw === true) return 'infinite';
  if (typeof raw === 'number' && Number.isInteger(raw)) {
    if (raw >= 2 && raw <= MAX_REPEAT_COUNT) return raw;
  }
  return null;
}

/**
 * Normalizes Arabic-Indic (٠-٩) and Persian (۰-۹) digits to ASCII 0-9
 * and parses a custom repeat count string.
 * Returns:
 *  - `null` if the user entered `1` (play once / disable repeat) or invalid empty input
 *  - `{ valid: true, target }` for valid input (`1` -> `null`, `2..99` -> number, `>99` -> 99)
 *  - `{ valid: false }` if empty or `0` / non-numeric
 */
export function parseCustomRepeatInput(
  raw: string
): { valid: true; target: RepeatTarget } | { valid: false } {
  const normalized = raw
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[^\d]/g, '');

  if (!normalized) return { valid: false };
  const parsed = Number.parseInt(normalized, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return { valid: false };
  if (parsed === 1) return { valid: true, target: null };
  return {
    valid: true,
    target: Math.min(MAX_REPEAT_COUNT, parsed),
  };
}

export function getNextCycledRepeatTarget(current: RepeatTarget): RepeatTarget {
  const idx = REPEAT_CYCLE_ORDER.indexOf(current);
  if (idx === -1) return null;
  return REPEAT_CYCLE_ORDER[(idx + 1) % REPEAT_CYCLE_ORDER.length];
}

export function formatRepeatBadge(
  target: RepeatTarget,
  currentPlayNumber: number
): string | null {
  if (target === null) return null;
  if (target === 'infinite') return '∞';
  const clamped = Math.max(1, Math.min(target, Math.floor(currentPlayNumber) || 1));
  return `${clamped}/${target}`;
}
