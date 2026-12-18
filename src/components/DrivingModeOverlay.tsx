import { useEffect, useState } from 'react';
import {
  Loader2,
  Moon,
  Pause,
  Play,
  Radio,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language, PlaybackStatus, Station } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import { SeekBar } from './SeekBar';
import type { PlaybackProgressStore, RepeatTarget } from '../utils/playbackProgress';

interface DrivingModeOverlayProps {
  t: TranslationDictionary;
  language: Language;
  station: Station;
  status: PlaybackStatus;
  muted: boolean;
  sleepSelectedMinutes: number | null;
  sleepIsActive: boolean;
  sleepFormattedRemaining: string;
  nextPrayerLabel: string | null;
  nextPrayerTime: string | null;
  prayerCountdown: string;
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleMute: () => void;
  onCycleSleepTimer: () => void;
  onClose: () => void;
  progressStore: PlaybackProgressStore;
  onSeekTo: (seconds: number) => void;
  onSeekBy: (deltaSeconds: number) => void;
  repeatTarget?: RepeatTarget;
  repeatPlayNumber?: number;
  onCycleRepeat?: () => void;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

function formatClockTime(language: Language): string {
  try {
    return new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes()
    ).padStart(2, '0')}`;
  }
}

export function DrivingModeOverlay({
  t,
  language,
  station,
  status,
  muted,
  sleepSelectedMinutes,
  sleepIsActive,
  sleepFormattedRemaining,
  nextPrayerLabel,
  nextPrayerTime,
  prayerCountdown,
  onTogglePlay,
  onPrevious,
  onNext,
  onToggleMute,
  onCycleSleepTimer,
  onClose,
  progressStore,
  onSeekTo,
  onSeekBy,
  repeatTarget = null,
  repeatPlayNumber = 1,
  onCycleRepeat,
}: DrivingModeOverlayProps) {
  const [clock, setClock] = useState(() => formatClockTime(language));
  const [wakeLockActive, setWakeLockActive] = useState(false);

  useEffect(() => {
    setClock(formatClockTime(language));
    const interval = window.setInterval(() => {
      setClock(formatClockTime(language));
    }, 15000);
    return () => window.clearInterval(interval);
  }, [language]);

  useEffect(() => {
    let cancelled = false;
    let sentinel: WakeLockSentinelLike | null = null;

    const acquire = async () => {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      if (!nav.wakeLock) return;
      try {
        const s = await nav.wakeLock.request('screen');
        if (cancelled) {
          void s.release();
          return;
        }
        sentinel = s;
        setWakeLockActive(true);
      } catch {
        setWakeLockActive(false);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !sentinel) {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (sentinel) {
        void sentinel.release().catch(() => {});
        sentinel = null;
      }
      setWakeLockActive(false);
    };
  }, []);

  const isPlaying = status === 'playing' || status === 'ad';
  const isLoading = status === 'loading';
  const primaryName = language === 'ar' ? station.nameAr : station.nameEn;
  const PrevIcon = language === 'ar' ? SkipForward : SkipBack;
  const NextIcon = language === 'ar' ? SkipBack : SkipForward;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.companion.drivingModeTitle}
      className="fixed inset-0 z-50 bg-black text-white flex flex-col justify-between p-5 sm:p-8 select-none"
    >
      {/* Top Bar: Time + Next Prayer + Exit */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-2xl sm:text-3xl font-mono-tech font-extrabold text-amber-400">
            {clock}
          </span>
          {nextPrayerLabel && nextPrayerTime && (
            <span className="text-xs sm:text-sm font-semibold px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300">
              {nextPrayerLabel} {nextPrayerTime} ({prayerCountdown})
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-sm font-bold text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>{t.companion.drivingExit}</span>
        </button>
      </div>

      {/* Center: Active Station + Oversized Transport Controls */}
      <div className="flex flex-col items-center text-center gap-7 my-auto max-w-2xl mx-auto w-full">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-bold text-amber-400">
          <Radio className="w-3.5 h-3.5" />
          <span>{t.status[status]}</span>
        </div>

        <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight px-2">
          {primaryName}
        </h2>

        <div className="flex items-center justify-center gap-5 sm:gap-8">
          <button
            type="button"
            onClick={onPrevious}
            aria-label={t.previous}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <PrevIcon className="w-7 h-7 sm:w-8 sm:h-8" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? t.pause : t.play}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-amber-400 hover:bg-amber-300 text-black flex items-center justify-center shadow-2xl active:scale-95 transition-transform cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="w-10 h-10 sm:w-12 sm:h-12 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-10 h-10 sm:w-12 sm:h-12 fill-current" />
            ) : (
              <Play className="w-10 h-10 sm:w-12 sm:h-12 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label={t.next}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <NextIcon className="w-7 h-7 sm:w-8 sm:h-8" />
          </button>
        </div>

        <div className="w-full">
          <SeekBar
            t={t}
            store={progressStore}
            onSeekTo={onSeekTo}
            onSeekBy={onSeekBy}
            repeatTarget={repeatTarget}
            repeatPlayNumber={repeatPlayNumber}
            onCycleRepeat={onCycleRepeat}
          />
        </div>
      </div>

      {/* Bottom Controls: Mute + Sleep Cycle + Wake Lock status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl border text-sm font-bold cursor-pointer ${
              muted
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-white'
            }`}
          >
            {muted ? (
              <VolumeX className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5 text-amber-400" />
            )}
            <span>{muted ? t.unmute : t.mute}</span>
          </button>

          <button
            type="button"
            onClick={onCycleSleepTimer}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl border text-sm font-bold cursor-pointer ${
              sleepIsActive
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
            }`}
          >
            <Moon className="w-5 h-5" />
            <span className={sleepIsActive ? 'font-mono-tech' : ''}>
              {sleepIsActive
                ? t.sleepRemaining(sleepFormattedRemaining)
                : sleepSelectedMinutes
                ? t.sleepMinutes(sleepSelectedMinutes)
                : t.sleepTimer}
            </span>
          </button>
        </div>

        {wakeLockActive && (
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>{t.companion.wakeLockActive}</span>
          </span>
        )}
      </div>
    </div>
  );
}
