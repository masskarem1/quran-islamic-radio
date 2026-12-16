import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  loadDailymotionSdk,
  type DailymotionPlayerInstance,
  type DailymotionPlayerState,
} from '../utils/dailymotionLoader';
import type { PlaybackStatus } from '../types/radio';

export interface DailymotionBridgeHandle {
  play: () => void;
  pause: () => void;
  setVolume: (volume: number) => void;
  setMute: (muted: boolean) => void;
}

interface DailymotionPlayerBridgeProps {
  videoId: string;
  shouldPlay: boolean;
  volume: number;
  muted: boolean;
  onStatusChange: (status: PlaybackStatus) => void;
  onVolumeSync: (volume: number, muted: boolean) => void;
  fallbackHint: string;
}

export const DailymotionPlayerBridge = forwardRef<
  DailymotionBridgeHandle,
  DailymotionPlayerBridgeProps
>(function DailymotionPlayerBridge(
  {
    videoId,
    shouldPlay,
    volume,
    muted,
    onStatusChange,
    onVolumeSync,
    fallbackHint,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<DailymotionPlayerInstance | null>(null);
  const loadedVideoRef = useRef<string | null>(null);

  // Keep latest callbacks/props in refs so SDK event handlers stay fresh
  const onStatusChangeRef = useRef(onStatusChange);
  const onVolumeSyncRef = useRef(onVolumeSync);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const shouldPlayRef = useRef(shouldPlay);

  onStatusChangeRef.current = onStatusChange;
  onVolumeSyncRef.current = onVolumeSync;
  volumeRef.current = volume;
  mutedRef.current = muted;
  shouldPlayRef.current = shouldPlay;

  const [useIframeFallback, setUseIframeFallback] = useState(false);

  useImperativeHandle(ref, () => ({
    play: () => {
      try {
        playerRef.current?.play();
      } catch {
        // Ignore transient player state errors
      }
    },
    pause: () => {
      try {
        playerRef.current?.pause();
      } catch {
        // Ignore transient player state errors
      }
    },
    setVolume: (v: number) => {
      try {
        playerRef.current?.setVolume(Math.max(0, Math.min(1, v)));
      } catch {
        // Ignore transient player state errors
      }
    },
    setMute: (m: boolean) => {
      try {
        playerRef.current?.setMute(m);
      } catch {
        // Ignore transient player state errors
      }
    },
  }));

  // Initialize Dailymotion player once when mounted
  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;

    // Reset container content before mounting
    container.innerHTML = '';
    const mountTarget = document.createElement('div');
    mountTarget.style.width = '100%';
    mountTarget.style.height = '100%';
    container.appendChild(mountTarget);

    onStatusChangeRef.current('loading');

    loadDailymotionSdk()
      .then((dm) => {
        if (cancelled) return null;
        return dm.createPlayer(mountTarget, {
          video: videoId,
          player: 'xi5eg',
          params: {
            mute: mutedRef.current,
            autostart: shouldPlayRef.current,
          },
        });
      })
      .then((player) => {
        if (!player) return;
        if (cancelled) {
          try {
            player.destroy();
          } catch {
            // ignore
          }
          return;
        }

        playerRef.current = player;
        loadedVideoRef.current = videoId;
        setUseIframeFallback(false);

        try {
          player.setVolume(volumeRef.current);
          player.setMute(mutedRef.current);
        } catch {
          // ignore
        }

        const events = window.dailymotion?.events ?? {};
        const ev = (key: string, fallback: string) => events[key] ?? fallback;

        player.on(ev('VIDEO_PLAYING', 'video_playing'), () => {
          onStatusChangeRef.current('playing');
        });

        player.on(ev('VIDEO_PAUSE', 'video_pause'), () => {
          onStatusChangeRef.current('paused');
        });

        player.on(ev('VIDEO_BUFFERING', 'video_buffering'), () => {
          onStatusChangeRef.current('loading');
        });

        player.on(ev('AD_START', 'ad_start'), () => {
          onStatusChangeRef.current('ad');
        });

        player.on(ev('AD_END', 'ad_end'), () => {
          onStatusChangeRef.current('loading');
        });

        player.on(ev('PLAYER_VOLUMECHANGE', 'player_volumechange'), (state?: DailymotionPlayerState) => {
          if (state && typeof state.volume === 'number' && typeof state.muted === 'boolean') {
            onVolumeSyncRef.current(state.volume, state.muted);
          }
        });

        player.on(ev('PLAYER_ERROR', 'player_error'), () => {
          onStatusChangeRef.current('error');
        });

        if (shouldPlayRef.current) {
          try {
            player.play();
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        if (cancelled) return;
        setUseIframeFallback(true);
        onStatusChangeRef.current('idle');
      });

    return () => {
      cancelled = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
      loadedVideoRef.current = null;
    };
    // Intentionally initialize once per mount; videoId switches go through loadContent below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch station smoothly via loadContent without destroying player instance
  useEffect(() => {
    if (useIframeFallback) {
      onStatusChangeRef.current('idle');
      return;
    }

    const player = playerRef.current;
    if (!player) return;

    if (loadedVideoRef.current !== videoId) {
      loadedVideoRef.current = videoId;
      onStatusChangeRef.current('loading');
      try {
        player.loadContent({ video: videoId });
        player.setVolume(volumeRef.current);
        player.setMute(mutedRef.current);
        if (shouldPlayRef.current) {
          player.play();
        }
      } catch {
        setUseIframeFallback(true);
      }
    }
  }, [videoId, useIframeFallback]);

  // Keep mute & volume synced
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      player.setVolume(Math.max(0, Math.min(1, volume)));
      player.setMute(muted);
    } catch {
      // ignore
    }
  }, [volume, muted]);

  if (useIframeFallback) {
    return (
      <div className="relative w-full h-full flex flex-col">
        <iframe
          key={videoId}
          src={`https://geo.dailymotion.com/player/xi5eg.html?video=${encodeURIComponent(videoId)}&autoplay=${shouldPlay ? 1 : 0}&mute=${muted ? 1 : 0}`}
          title={`Dailymotion live radio ${videoId}`}
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          className="w-full h-full border-0 rounded-xl bg-black"
        />
        <span className="mt-1.5 text-[11px] text-[var(--text-muted)] text-center">
          {fallbackHint}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full rounded-xl overflow-hidden bg-black"
    />
  );
});
