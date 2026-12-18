import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { PlaybackStatus } from '../types/radio';
import type { PlaybackProgressStore } from '../utils/playbackProgress';

interface SCWidgetProgressData {
  currentPosition?: number;
  relativePosition?: number;
  loadedProgress?: number;
}

interface SCWidgetInstance {
  play: () => void;
  pause: () => void;
  seekTo: (milliseconds: number) => void;
  setVolume: (volumePercent: number) => void;
  getDuration: (callback: (milliseconds: number) => void) => void;
  bind: (
    eventName: string,
    listener: (data?: SCWidgetProgressData) => void
  ) => void;
  unbind: (eventName: string) => void;
}

interface SCWidgetStatic {
  (iframeOrId: HTMLIFrameElement | string): SCWidgetInstance;
  Events: {
    READY: string;
    PLAY: string;
    PAUSE: string;
    FINISH: string;
    PLAY_PROGRESS: string;
    ERROR: string;
  };
}

declare global {
  interface Window {
    SC?: {
      Widget?: SCWidgetStatic;
    };
  }
}

export interface SoundCloudBridgeHandle {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (volume: number) => void;
  setMute: (muted: boolean) => void;
}

interface SoundCloudPlayerBridgeProps {
  trackUrl: string;
  title: string;
  shouldPlay: boolean;
  shouldRepeatOnEnd?: () => boolean;
  volume: number;
  muted: boolean;
  progressStore: PlaybackProgressStore;
  onStatusChange: (status: PlaybackStatus) => void;
  fallbackHint: string;
}

const SC_WIDGET_API_URL = 'https://w.soundcloud.com/player/api.js';
let scApiPromise: Promise<SCWidgetStatic> | null = null;

function loadSoundCloudWidgetApi(): Promise<SCWidgetStatic> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is not available'));
  }

  const existing = window.SC?.Widget;
  if (existing) {
    return Promise.resolve(existing);
  }

  if (scApiPromise) {
    return scApiPromise;
  }

  scApiPromise = new Promise<SCWidgetStatic>((resolve, reject) => {
    const resolveIfReady = () => {
      const widgetFactory = window.SC?.Widget;
      if (widgetFactory) {
        resolve(widgetFactory);
      } else {
        scApiPromise = null;
        reject(new Error('SoundCloud Widget API loaded without SC.Widget'));
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${SC_WIDGET_API_URL}"]`
    );

    if (existingScript) {
      if (window.SC?.Widget) {
        resolveIfReady();
        return;
      }
      existingScript.addEventListener('load', resolveIfReady, { once: true });
      existingScript.addEventListener(
        'error',
        () => {
          scApiPromise = null;
          reject(new Error('Failed to load SoundCloud Widget API'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = SC_WIDGET_API_URL;
    script.async = true;
    script.onload = resolveIfReady;
    script.onerror = () => {
      scApiPromise = null;
      reject(new Error('Failed to load SoundCloud Widget API'));
    };
    document.head.appendChild(script);
  });

  return scApiPromise;
}

export function buildSoundCloudEmbedUrl(
  trackUrl: string,
  autoPlay: boolean
): string {
  const url = new URL('https://w.soundcloud.com/player/');
  url.searchParams.set('url', trackUrl);
  url.searchParams.set('auto_play', autoPlay ? 'true' : 'false');
  url.searchParams.set('color', '#d4a64a');
  url.searchParams.set('hide_related', 'true');
  url.searchParams.set('show_comments', 'false');
  url.searchParams.set('show_user', 'true');
  url.searchParams.set('show_reposts', 'false');
  url.searchParams.set('show_teaser', 'false');
  url.searchParams.set('visual', 'false');
  return url.toString();
}

export const SoundCloudPlayerBridge = forwardRef<
  SoundCloudBridgeHandle,
  SoundCloudPlayerBridgeProps
>(function SoundCloudPlayerBridge(
  {
    trackUrl,
    title,
    shouldPlay,
    shouldRepeatOnEnd,
    volume,
    muted,
    progressStore,
    onStatusChange,
    fallbackHint,
  },
  ref
) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const widgetRef = useRef<SCWidgetInstance | null>(null);
  const isReadyRef = useRef(false);
  const durationSecRef = useRef(0);
  const [apiFailed, setApiFailed] = useState(false);

  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const shouldPlayRef = useRef(shouldPlay);
  const shouldRepeatOnEndRef = useRef(shouldRepeatOnEnd);
  const onStatusChangeRef = useRef(onStatusChange);
  const progressStoreRef = useRef(progressStore);

  volumeRef.current = volume;
  mutedRef.current = muted;
  shouldPlayRef.current = shouldPlay;
  shouldRepeatOnEndRef.current = shouldRepeatOnEnd;
  onStatusChangeRef.current = onStatusChange;
  progressStoreRef.current = progressStore;

  // Keep iframe src stable across play/pause toggles; only update when trackUrl changes
  const initialAutoPlayRef = useRef(shouldPlay);
  const embedUrl = useMemo(
    () => buildSoundCloudEmbedUrl(trackUrl, initialAutoPlayRef.current),
    [trackUrl]
  );

  useImperativeHandle(ref, () => ({
    play: () => {
      shouldPlayRef.current = true;
      try {
        widgetRef.current?.play();
      } catch {
        // Ignore bridge call before widget readiness
      }
    },
    pause: () => {
      shouldPlayRef.current = false;
      try {
        widgetRef.current?.pause();
      } catch {
        // Ignore bridge call before widget readiness
      }
    },
    seekTo: (seconds: number) => {
      const targetMs = Math.max(0, Math.round(seconds * 1000));
      try {
        widgetRef.current?.seekTo(targetMs);
      } catch {
        // Ignore seek before widget readiness
      }
    },
    setVolume: (nextVol: number) => {
      const pct = Math.max(0, Math.min(100, Math.round(nextVol * 100)));
      try {
        widgetRef.current?.setVolume(mutedRef.current ? 0 : pct);
      } catch {
        // Ignore volume call before widget readiness
      }
    },
    setMute: (nextMuted: boolean) => {
      try {
        const pct = nextMuted
          ? 0
          : Math.max(0, Math.min(100, Math.round(volumeRef.current * 100)));
        widgetRef.current?.setVolume(pct);
      } catch {
        // Ignore mute call before widget readiness
      }
    },
  }));

  useEffect(() => {
    let cancelled = false;
    let boundWidget: SCWidgetInstance | null = null;
    let boundEvents: SCWidgetStatic['Events'] | null = null;

    setApiFailed(false);
    isReadyRef.current = false;
    durationSecRef.current = 0;

    loadSoundCloudWidgetApi()
      .then((Widget) => {
        if (cancelled || !iframeRef.current) return;

        const widget = Widget(iframeRef.current);
        widgetRef.current = widget;
        boundWidget = widget;
        boundEvents = Widget.Events;

        const syncDuration = () => {
          try {
            widget.getDuration((durationMs) => {
              if (cancelled) return;
              const sec =
                typeof durationMs === 'number' && Number.isFinite(durationMs)
                  ? Math.max(0, durationMs / 1000)
                  : 0;
              if (sec > 0) {
                durationSecRef.current = sec;
                const snap = progressStoreRef.current.getSnapshot();
                progressStoreRef.current.set({
                  isSeekable: true,
                  currentTime: snap.currentTime,
                  duration: sec,
                });
              }
            });
          } catch {
            // Ignore duration lookup failures
          }
        };

        widget.bind(Widget.Events.READY, () => {
          if (cancelled) return;
          isReadyRef.current = true;

          const targetVol = mutedRef.current
            ? 0
            : Math.max(0, Math.min(100, Math.round(volumeRef.current * 100)));
          try {
            widget.setVolume(targetVol);
          } catch {
            // Ignore initial volume sync failures
          }

          syncDuration();

          if (shouldPlayRef.current) {
            try {
              widget.play();
            } catch {
              // Ignore blocked autoplay
            }
          }
        });

        widget.bind(Widget.Events.PLAY, () => {
          if (cancelled) return;
          onStatusChangeRef.current('playing');
          if (durationSecRef.current <= 0) {
            syncDuration();
          }
        });

        widget.bind(Widget.Events.PAUSE, () => {
          if (cancelled) return;
          onStatusChangeRef.current('paused');
        });

        widget.bind(Widget.Events.FINISH, () => {
          if (cancelled) return;
          const willRepeat = Boolean(shouldRepeatOnEndRef.current?.());
          if (willRepeat) {
            progressStoreRef.current.set({
              isSeekable: durationSecRef.current > 0,
              currentTime: 0,
              duration: durationSecRef.current,
            });
            try {
              widget.seekTo(0);
              widget.play();
              onStatusChangeRef.current('playing');
            } catch {
              onStatusChangeRef.current('paused');
            }
            return;
          }
          onStatusChangeRef.current('paused');
          progressStoreRef.current.set({
            isSeekable: durationSecRef.current > 0,
            currentTime: 0,
            duration: durationSecRef.current,
          });
        });

        widget.bind(Widget.Events.PLAY_PROGRESS, (data) => {
          if (cancelled) return;
          const posMs = data?.currentPosition;
          if (typeof posMs === 'number' && Number.isFinite(posMs)) {
            const currentSec = Math.max(0, posMs / 1000);
            progressStoreRef.current.set({
              isSeekable: durationSecRef.current > 0,
              currentTime: currentSec,
              duration: durationSecRef.current,
            });
          }
        });

        widget.bind(Widget.Events.ERROR, () => {
          if (cancelled) return;
          onStatusChangeRef.current('error');
        });
      })
      .catch(() => {
        if (cancelled) return;
        setApiFailed(true);
        onStatusChangeRef.current('paused');
      });

    return () => {
      cancelled = true;
      isReadyRef.current = false;
      if (boundWidget && boundEvents) {
        try {
          boundWidget.unbind(boundEvents.READY);
          boundWidget.unbind(boundEvents.PLAY);
          boundWidget.unbind(boundEvents.PAUSE);
          boundWidget.unbind(boundEvents.FINISH);
          boundWidget.unbind(boundEvents.PLAY_PROGRESS);
          boundWidget.unbind(boundEvents.ERROR);
          boundWidget.pause();
        } catch {
          // Ignore teardown errors
        }
      }
      widgetRef.current = null;
      progressStoreRef.current.reset();
    };
  }, [trackUrl]);

  // Sync volume & mute state from app deck into SoundCloud widget
  useEffect(() => {
    if (!isReadyRef.current || !widgetRef.current) return;
    const pct = muted
      ? 0
      : Math.max(0, Math.min(100, Math.round(volume * 100)));
    try {
      widgetRef.current.setVolume(pct);
    } catch {
      // Ignore transient errors
    }
  }, [volume, muted]);

  return (
    <div className="relative w-full h-full bg-[#111622] rounded-xl overflow-hidden">
      <iframe
        ref={iframeRef}
        src={embedUrl}
        title={title}
        allow="autoplay; encrypted-media"
        className="w-full h-full border-0"
      />
      {apiFailed && (
        <div className="pointer-events-none absolute inset-x-2 bottom-2 rounded-lg bg-black/75 px-2.5 py-1 text-[11px] text-[var(--text-secondary)] text-center">
          {fallbackHint}
        </div>
      )}
    </div>
  );
});
