import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { TRANSLATIONS } from '../src/i18n/translations';
import { SeekBar } from '../src/components/SeekBar';
import { DrivingModeOverlay } from '../src/components/DrivingModeOverlay';
import { StationCard } from '../src/components/StationCard';
import { MASPERO_STATIONS } from '../src/data/masperoStations';
import {
  clampSeekTime,
  createPlaybackProgressStore,
  formatPlaybackTime,
  formatRepeatBadge,
  getNextCycledRepeatTarget,
  INITIAL_PLAYBACK_PROGRESS,
  isNonLiveCard,
  parseCustomRepeatInput,
  sanitizeRepeatTarget,
} from '../src/utils/playbackProgress';

describe('clampSeekTime', () => {
  it('keeps a target within the playable range', () => {
    expect(clampSeekTime(24.5, 120)).toBe(24.5);
    expect(clampSeekTime(-4, 120)).toBe(0);
    expect(clampSeekTime(120, 120)).toBe(119.75);
  });

  it('handles invalid and very short media durations', () => {
    expect(clampSeekTime(Number.NaN, 120)).toBe(0);
    expect(clampSeekTime(1, Number.POSITIVE_INFINITY)).toBe(0);
    expect(clampSeekTime(1, 0.1)).toBe(0);
  });
});

describe('createPlaybackProgressStore', () => {
  it('notifies subscribers when progress changes and ignores tiny time updates', () => {
    const store = createPlaybackProgressStore();
    const listener = vi.fn();
    store.subscribe(listener);

    store.set({ isSeekable: true, currentTime: 10, duration: 120 });
    store.set({ isSeekable: true, currentTime: 10.1, duration: 120 });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).toEqual({
      isSeekable: true,
      currentTime: 10,
      duration: 120,
    });
  });

  it('resets progress and notifies subscribers', () => {
    const store = createPlaybackProgressStore();
    const listener = vi.fn();
    store.subscribe(listener);
    store.set({ isSeekable: true, currentTime: 45, duration: 120 });

    store.reset();
    store.reset();

    expect(store.getSnapshot()).toEqual(INITIAL_PLAYBACK_PROGRESS);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('formatPlaybackTime', () => {
  it('formats minutes and hours with stable Latin digits', () => {
    expect(formatPlaybackTime(65)).toBe('1:05');
    expect(formatPlaybackTime(3661)).toBe('1:01:01');
    expect(formatPlaybackTime(Number.NaN)).toBe('0:00');
  });
});

describe('SeekBar', () => {
  it('renders accessible controls and time labels for recorded media', () => {
    const store = createPlaybackProgressStore();
    store.set({ isSeekable: true, currentTime: 65, duration: 180 });

    const markup = renderToStaticMarkup(
      createElement(SeekBar, {
        t: TRANSLATIONS.en,
        store,
        onSeekTo: vi.fn(),
        onSeekBy: vi.fn(),
      })
    );

    expect(markup).toContain('aria-label="Seek bar"');
    expect(markup).toContain('aria-valuetext="1:05 / 3:00"');
    expect(markup).toContain('aria-label="Back 10 seconds"');
    expect(markup).toContain('aria-label="Forward 10 seconds"');
    expect(markup).toContain('>3:00</span>');
  });

  it('does not render controls for live media', () => {
    const markup = renderToStaticMarkup(
      createElement(SeekBar, {
        t: TRANSLATIONS.en,
        store: createPlaybackProgressStore(),
        onSeekTo: vi.fn(),
        onSeekBy: vi.fn(),
      })
    );

    expect(markup).toBe('');
  });
});

describe('DrivingModeOverlay', () => {
  it('renders the seek bar for recorded media', () => {
    const store = createPlaybackProgressStore();
    store.set({ isSeekable: true, currentTime: 65, duration: 180 });

    const markup = renderToStaticMarkup(
      createElement(DrivingModeOverlay, {
        t: TRANSLATIONS.en,
        language: 'en',
        station: MASPERO_STATIONS[0],
        status: 'paused',
        muted: false,
        sleepSelectedMinutes: null,
        sleepIsActive: false,
        sleepFormattedRemaining: '',
        nextPrayerLabel: null,
        nextPrayerTime: null,
        prayerCountdown: '',
        onTogglePlay: vi.fn(),
        onPrevious: vi.fn(),
        onNext: vi.fn(),
        onToggleMute: vi.fn(),
        onCycleSleepTimer: vi.fn(),
        onClose: vi.fn(),
        progressStore: store,
        onSeekTo: vi.fn(),
        onSeekBy: vi.fn(),
        repeatTarget: 5,
        repeatPlayNumber: 2,
        onSetRepeatTarget: vi.fn(),
      })
    );

    expect(markup).toContain('aria-label="Seek bar"');
    expect(markup).toContain('aria-haspopup="menu"');
    expect(markup).toContain('aria-label="Repeat On (2/5)"');
    expect(markup).toContain('>2/5</bdi>');
  });
});

describe('Non-live Repeat option', () => {
  it('identifies SoundCloud and Recorded Quran cards as non-live while excluding live stations', () => {
    const salawat = MASPERO_STATIONS.find((s) => s.id === 'adhkar-salawat-100')!;
    expect(isNonLiveCard(salawat)).toBe(true);
    expect(
      isNonLiveCard({
        ...MASPERO_STATIONS[0],
        id: 'recorded-quran-v1-1',
      })
    ).toBe(true);
    expect(isNonLiveCard(MASPERO_STATIONS[0])).toBe(false);
  });

  it('renders the repeat button on non-live StationCards and omits it on live station cards', () => {
    const salawat = MASPERO_STATIONS.find((s) => s.id === 'adhkar-salawat-100')!;
    const liveMarkup = renderToStaticMarkup(
      createElement(StationCard, {
        t: TRANSLATIONS.en,
        language: 'en',
        station: MASPERO_STATIONS[0],
        isSelected: false,
        status: 'idle',
        isFavorite: false,
        onSelect: vi.fn(),
        onToggleFavorite: vi.fn(),
        onToggleRepeat: vi.fn(),
      })
    );
    expect(liveMarkup).not.toContain('aria-label="Repeat"');
    expect(liveMarkup).not.toContain('aria-label="Repeat On"');

    const nonLiveMarkup = renderToStaticMarkup(
      createElement(StationCard, {
        t: TRANSLATIONS.en,
        language: 'en',
        station: salawat,
        isSelected: true,
        status: 'playing',
        isFavorite: false,
        repeatTarget: 5,
        repeatPlayNumber: 2,
        onSelect: vi.fn(),
        onToggleFavorite: vi.fn(),
        onToggleRepeat: vi.fn(),
      })
    );
    expect(nonLiveMarkup).toContain('aria-label="Repeat On (2/5)"');
    expect(nonLiveMarkup).toContain('aria-pressed="true"');
    expect(nonLiveMarkup).toContain('>2/5</bdi>');
  });

  it('sanitizes, cycles, and formats finite and infinite repeat counts accurately', () => {
    expect(sanitizeRepeatTarget('infinite')).toBe('infinite');
    expect(sanitizeRepeatTarget(true)).toBe('infinite');
    expect(sanitizeRepeatTarget(7)).toBe(7);
    expect(sanitizeRepeatTarget(1)).toBeNull();
    expect(sanitizeRepeatTarget(150)).toBeNull();
    expect(sanitizeRepeatTarget('bad')).toBeNull();

    expect(getNextCycledRepeatTarget(null)).toBe('infinite');
    expect(getNextCycledRepeatTarget('infinite')).toBe(3);
    expect(getNextCycledRepeatTarget(3)).toBe(5);
    expect(getNextCycledRepeatTarget(5)).toBe(10);
    expect(getNextCycledRepeatTarget(10)).toBeNull();
    expect(getNextCycledRepeatTarget(7)).toBeNull();

    expect(formatRepeatBadge(null, 1)).toBeNull();
    expect(formatRepeatBadge('infinite', 4)).toBe('∞');
    expect(formatRepeatBadge(3, 1)).toBe('1/3');
    expect(formatRepeatBadge(3, 3)).toBe('3/3');
    expect(formatRepeatBadge(3, 8)).toBe('3/3');

    expect(parseCustomRepeatInput('12')).toEqual({ valid: true, target: 12 });
    expect(parseCustomRepeatInput('٥')).toEqual({ valid: true, target: 5 });
    expect(parseCustomRepeatInput('١٥')).toEqual({ valid: true, target: 15 });
    expect(parseCustomRepeatInput('۱۲')).toEqual({ valid: true, target: 12 });
    expect(parseCustomRepeatInput('1')).toEqual({ valid: true, target: null });
    expect(parseCustomRepeatInput('150')).toEqual({ valid: true, target: 99 });
    expect(parseCustomRepeatInput('0')).toEqual({ valid: false });
    expect(parseCustomRepeatInput('')).toEqual({ valid: false });
  });

  it('renders repeat progress badge inside SeekBar when onCycleRepeat is provided', () => {
    const store = createPlaybackProgressStore();
    store.set({ isSeekable: true, currentTime: 10, duration: 100 });

    const markup = renderToStaticMarkup(
      createElement(SeekBar, {
        t: TRANSLATIONS.en,
        store,
        onSeekTo: vi.fn(),
        onSeekBy: vi.fn(),
        repeatTarget: 3,
        repeatPlayNumber: 1,
        onCycleRepeat: vi.fn(),
      })
    );

    expect(markup).toContain('aria-label="Repeat On (1/3)"');
    expect(markup).toContain('>1/3</span>');
  });
});
