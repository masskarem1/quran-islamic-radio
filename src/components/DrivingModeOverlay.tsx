import { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Moon,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language, PlaybackStatus, Station } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import { SeekBar, useIsSeekable } from './SeekBar';
import {
  formatRepeatBadge,
  isNonLiveCard,
  parseCustomRepeatInput,
  REPEAT_PRESET_COUNTS,
  type PlaybackProgressStore,
  type RepeatTarget,
} from '../utils/playbackProgress';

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
  onSetRepeatTarget?: (target: RepeatTarget) => void;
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
  onSetRepeatTarget,
}: DrivingModeOverlayProps) {
  const [clock, setClock] = useState(() => formatClockTime(language));
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [repeatMenuOpen, setRepeatMenuOpen] = useState(false);
  const [customRepeatInput, setCustomRepeatInput] = useState('');
  const repeatMenuRef = useRef<HTMLDivElement | null>(null);
  const isRecordedMedia = useIsSeekable(progressStore);

  useEffect(() => {
    if (!repeatMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const targetNode = event.target as Node;
      if (repeatMenuRef.current && !repeatMenuRef.current.contains(targetNode)) {
        setRepeatMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRepeatMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [repeatMenuOpen]);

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
  const isRepeatable =
    station.streamType !== 'maspero-portal' &&
    (isNonLiveCard(station) || isRecordedMedia);
  const repeatBadge = formatRepeatBadge(repeatTarget, repeatPlayNumber);
  const isRepeatActive = repeatTarget !== null;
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
          <span>
            {isRepeatable && status === 'playing'
              ? t.seek.recordedStatus
              : t.status[status]}
          </span>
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
            darkSurface
            repeatTarget={repeatTarget}
            repeatPlayNumber={repeatPlayNumber}
            onCycleRepeat={onSetRepeatTarget ? undefined : onCycleRepeat}
          />
        </div>
      </div>

      {/* Bottom Controls: Mute + Sleep Cycle + Repeat Count + Wake Lock status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-2xl border text-sm font-bold cursor-pointer ${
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
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-2xl border text-sm font-bold cursor-pointer ${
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

          {isRepeatable && onSetRepeatTarget && (
            <div ref={repeatMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={repeatMenuOpen}
                aria-haspopup="menu"
                aria-pressed={isRepeatActive}
                aria-label={
                  repeatBadge
                    ? `${t.seek.repeatOn} (${repeatBadge})`
                    : t.seek.repeatOff
                }
                onClick={() => setRepeatMenuOpen((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-2xl border text-sm font-bold cursor-pointer ${
                  isRepeatActive
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                }`}
              >
                {isRepeatActive ? (
                  <Repeat1 className="w-5 h-5" />
                ) : (
                  <Repeat className="w-5 h-5" />
                )}
                <span>
                  {repeatBadge ? (
                    <bdi dir="ltr" className="font-mono-tech tabular-nums">
                      {repeatBadge}
                    </bdi>
                  ) : (
                    t.seek.repeatMenuTitle
                  )}
                </span>
              </button>

              {repeatMenuOpen && (
                <div
                  role="menu"
                  className="fixed inset-x-4 bottom-24 sm:absolute sm:inset-x-auto sm:start-0 sm:bottom-full sm:mb-2 sm:w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl p-3 z-50 space-y-2.5"
                >
                  <div className="px-1 text-xs font-bold text-zinc-400">
                    {t.seek.repeatMenuTitle}
                  </div>

                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSetRepeatTarget(null);
                        setRepeatMenuOpen(false);
                      }}
                      className={`w-full text-start px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                        repeatTarget === null
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'hover:bg-zinc-900 text-zinc-300'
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
                      className={`w-full text-start px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                        repeatTarget === 'infinite'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'hover:bg-zinc-900 text-white'
                      }`}
                    >
                      {t.seek.repeatInfiniteOption}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {REPEAT_PRESET_COUNTS.map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => {
                          onSetRepeatTarget(count);
                          setRepeatMenuOpen(false);
                        }}
                        className={`px-2 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          repeatTarget === count
                            ? 'bg-amber-400 border-amber-400 text-black'
                            : 'bg-zinc-900 border-zinc-700 text-white hover:border-amber-400/60'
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
                    className="flex items-center gap-1.5 pt-2 border-t border-zinc-800"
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
                      className="w-full min-w-0 px-3 py-2 rounded-xl bg-black border border-zinc-700 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      disabled={!parseCustomRepeatInput(customRepeatInput).valid}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 disabled:opacity-45 text-black text-xs font-extrabold shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {t.seek.repeatApplyBtn}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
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
