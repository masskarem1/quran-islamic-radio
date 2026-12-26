import { useCallback, useEffect, useRef } from 'react';
import type HlsType from 'hls.js';
import type { PlaybackStatus, Station } from '../types/radio';
import { clampSeekTime, createPlaybackProgressStore } from '../utils/playbackProgress';

export interface LoadAndPlayOptions {
  startAtSeconds?: number;
  startAtRatio?: number;
}

interface UseNativeAudioPlayerOptions {
  station: Station;
  volume: number;
  muted: boolean;
  shouldRepeatOnEnd?: () => boolean;
  hasOfflineCopy?: (stationId: string) => boolean;
  resolveOfflineUrl?: (stationId: string) => Promise<string | null>;
  onStatusChange: (status: PlaybackStatus) => void;
  onStreamFailed?: (failedStation: Station) => void;
  onTrackEnded?: (endedStation: Station, willRepeat: boolean) => void;
}

const INITIAL_STALL_TIMEOUT_MS = 25000;
const RETRY_STALL_TIMEOUT_MS = 20000;
const RETRY_DELAY_MS = 4000;
const FAILOVER_GRACE_DELAY_MS = 5000;

function getFallbackMirrorUrl(url: string): string | undefined {
  if (url.startsWith('https://qurango.net/radio/')) {
    return url.replace('https://qurango.net/radio/', 'https://backup.qurango.net/radio/');
  }
  if (url.startsWith('https://backup.qurango.net/radio/')) {
    return url.replace('https://backup.qurango.net/radio/', 'https://qurango.net/radio/');
  }
  return undefined;
}

export function useNativeAudioPlayer({
  station,
  volume,
  muted,
  shouldRepeatOnEnd,
  hasOfflineCopy,
  resolveOfflineUrl,
  onStatusChange,
  onStreamFailed,
  onTrackEnded,
}: UseNativeAudioPlayerOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const detachListenersRef = useRef<(() => void) | null>(null);
  const hlsRef = useRef<HlsType | null>(null);
  const stallTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const loadSeqRef = useRef(0);
  const currentStationIdRef = useRef<string | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  // null = unknown (rely on audio.duration), true = live HLS, false = VOD HLS
  const hlsLiveRef = useRef<boolean | null>(null);
  const progressStoreRef = useRef(createPlaybackProgressStore());

  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;
  const onStreamFailedRef = useRef(onStreamFailed);
  onStreamFailedRef.current = onStreamFailed;
  const onTrackEndedRef = useRef(onTrackEnded);
  onTrackEndedRef.current = onTrackEnded;

  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const shouldRepeatOnEndRef = useRef(shouldRepeatOnEnd);
  const hasOfflineCopyRef = useRef(hasOfflineCopy);
  const resolveOfflineUrlRef = useRef(resolveOfflineUrl);
  volumeRef.current = volume;
  mutedRef.current = muted;
  shouldRepeatOnEndRef.current = shouldRepeatOnEnd;
  hasOfflineCopyRef.current = hasOfflineCopy;
  resolveOfflineUrlRef.current = resolveOfflineUrl;

  const isNativeStation =
    station.streamType === 'audio' || station.streamType === 'hls';

  const clearStallTimer = useCallback(() => {
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
  }, []);

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    clearStallTimer();
    clearRetryTimer();
  }, [clearRetryTimer, clearStallTimer]);

  /** Finite-duration (recorded / on-demand) media can be seeked; live streams cannot. */
  const isAudioSeekable = useCallback((audio: HTMLAudioElement | null) => {
    if (!audio) return false;
    if (hlsLiveRef.current === true) return false;
    return Number.isFinite(audio.duration) && audio.duration > 0;
  }, []);

  const publishProgress = useCallback(
    (audio: HTMLAudioElement) => {
      const seekable = isAudioSeekable(audio);
      progressStoreRef.current.set({
        isSeekable: seekable,
        currentTime: seekable ? audio.currentTime : 0,
        duration: seekable ? audio.duration : 0,
      });
    },
    [isAudioSeekable]
  );

  const teardownCurrentAudio = useCallback(() => {
    clearAllTimers();

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (detachListenersRef.current) {
      detachListenersRef.current();
      detachListenersRef.current = null;
    }

    hlsLiveRef.current = null;
    currentStationIdRef.current = null;
    progressStoreRef.current.reset();

    if (activeObjectUrlRef.current) {
      try {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      } catch {
        // Ignore cleanup errors
      }
      activeObjectUrlRef.current = null;
    }

    const oldAudio = audioRef.current;
    if (oldAudio) {
      audioRef.current = null;
      try {
        oldAudio.pause();
        oldAudio.removeAttribute('src');
        oldAudio.load();
      } catch {
        // Ignore cleanup errors on detached audio element
      }
    }
  }, [clearAllTimers]);

  // Tear down native audio immediately when switching away from native streams
  useEffect(() => {
    if (!isNativeStation) {
      loadSeqRef.current += 1;
      teardownCurrentAudio();
    }
  }, [isNativeStation, teardownCurrentAudio]);

  // Sync volume & mute to active audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.muted = muted;
  }, [volume, muted]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      loadSeqRef.current += 1;
      teardownCurrentAudio();
    };
  }, [teardownCurrentAudio]);

  const startStreamAttempt = useCallback(
    (
      targetStation: Station,
      url: string,
      seq: number,
      retryUrl: string | undefined,
      stallTimeoutMs: number,
      options?: LoadAndPlayOptions
    ) => {
      if (loadSeqRef.current !== seq) return;

      teardownCurrentAudio();

      const audio = new Audio();
      audio.preload = 'auto';
      audio.volume = Math.max(0, Math.min(1, volumeRef.current));
      audio.muted = mutedRef.current;

      let settled = false;
      let isBuffering = true;
      let lastCurrentTime = 0;
      let initialSeekApplied = false;

      const applyInitialResumeIfReady = () => {
        if (
          initialSeekApplied ||
          !options ||
          !Number.isFinite(audio.duration) ||
          audio.duration <= 0
        ) {
          return;
        }
        const desired =
          typeof options.startAtSeconds === 'number' && options.startAtSeconds > 1
            ? options.startAtSeconds
            : typeof options.startAtRatio === 'number' &&
              options.startAtRatio > 0.01 &&
              options.startAtRatio < 0.98
            ? options.startAtRatio * audio.duration
            : 0;
        initialSeekApplied = true;
        if (desired > 1 && desired < audio.duration - 3) {
          try {
            const clamped = clampSeekTime(desired, audio.duration);
            audio.currentTime = clamped;
            lastCurrentTime = clamped;
            publishProgress(audio);
          } catch {
            // Allow retry on later event if element was not yet seekable
            initialSeekApplied = false;
          }
        }
      };

      const handlePlayRejection = (err: unknown) => {
        if (loadSeqRef.current !== seq) return;
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          clearAllTimers();
          onStatusChangeRef.current('paused');
          return;
        }
        triggerFallbackOrError();
      };

      const triggerFallbackOrError = () => {
        if (settled || loadSeqRef.current !== seq) return;
        settled = true;

        if (retryUrl) {
          teardownCurrentAudio();
          onStatusChangeRef.current('loading');
          retryTimerRef.current = window.setTimeout(() => {
            if (loadSeqRef.current !== seq) return;
            retryTimerRef.current = null;
            startStreamAttempt(
              targetStation,
              retryUrl,
              seq,
              undefined,
              RETRY_STALL_TIMEOUT_MS,
              options
            );
          }, RETRY_DELAY_MS);
          return;
        }

        teardownCurrentAudio();
        onStatusChangeRef.current('error');
        retryTimerRef.current = window.setTimeout(() => {
          if (loadSeqRef.current !== seq) return;
          retryTimerRef.current = null;
          onStreamFailedRef.current?.(targetStation);
        }, FAILOVER_GRACE_DELAY_MS);
      };

      const armStallWatchdog = (ms = stallTimeoutMs) => {
        clearStallTimer();
        stallTimerRef.current = window.setTimeout(() => {
          if (loadSeqRef.current !== seq || audioRef.current !== audio) return;
          // Mobile browsers throttle timeupdate events while the screen is locked;
          // verify audio actually stopped advancing before tearing down playback.
          if (
            !audio.paused &&
            audio.readyState >= 3 &&
            audio.currentTime > lastCurrentTime
          ) {
            lastCurrentTime = audio.currentTime;
            isBuffering = false;
            onStatusChangeRef.current('playing');
            return;
          }
          triggerFallbackOrError();
        }, ms);
      };

      const handlePlaying = () => {
        if (loadSeqRef.current !== seq || audioRef.current !== audio) return;
        applyInitialResumeIfReady();
        isBuffering = false;
        clearStallTimer();
        onStatusChangeRef.current('playing');
      };

      const handleTimeUpdate = () => {
        if (loadSeqRef.current !== seq || audioRef.current !== audio) return;
        publishProgress(audio);
        if (
          !audio.paused &&
          audio.readyState >= 3 &&
          audio.currentTime > lastCurrentTime
        ) {
          lastCurrentTime = audio.currentTime;
          const wasWaiting = isBuffering || stallTimerRef.current !== null;
          isBuffering = false;
          clearStallTimer();
          if (wasWaiting) {
            onStatusChangeRef.current('playing');
          }
        }
      };

      const handleWaiting = () => {
        if (loadSeqRef.current !== seq || audioRef.current !== audio) return;
        isBuffering = true;
        onStatusChangeRef.current('loading');
        armStallWatchdog(INITIAL_STALL_TIMEOUT_MS);
      };

      const handlePause = () => {
        if (loadSeqRef.current !== seq || audioRef.current !== audio) return;
        if (!audio.ended && !audio.error) {
          clearStallTimer();
          onStatusChangeRef.current('paused');
        }
      };

      const handleMetadata = () => {
        if (loadSeqRef.current !== seq || audioRef.current !== audio) return;
        applyInitialResumeIfReady();
        publishProgress(audio);
      };

      const handleEnded = () => {
        if (loadSeqRef.current !== seq || audioRef.current !== audio) return;
        clearAllTimers();
        publishProgress(audio);
        const willRepeat =
          isAudioSeekable(audio) && Boolean(shouldRepeatOnEndRef.current?.());
        onTrackEndedRef.current?.(targetStation, willRepeat);
        if (willRepeat) {
          try {
            audio.currentTime = 0;
          } catch {
            // Ignore seek failure before replay
          }
          publishProgress(audio);
          const playPromise = audio.play();
          if (playPromise) {
            playPromise
              .then(() => {
                if (loadSeqRef.current === seq && audioRef.current === audio) {
                  onStatusChangeRef.current('playing');
                }
              })
              .catch(() => {
                if (loadSeqRef.current === seq && audioRef.current === audio) {
                  onStatusChangeRef.current('paused');
                }
              });
          } else {
            onStatusChangeRef.current('playing');
          }
          return;
        }
        // Recorded media finished: keep element for replay/seek unless parent advances playlist
        onStatusChangeRef.current('paused');
      };

      const handleError = () => {
        if (loadSeqRef.current !== seq || audioRef.current !== audio) return;
        triggerFallbackOrError();
      };

      audio.addEventListener('playing', handlePlaying);
      audio.addEventListener('timeupdate', handleTimeUpdate);
      audio.addEventListener('waiting', handleWaiting);
      audio.addEventListener('pause', handlePause);
      audio.addEventListener('error', handleError);
      audio.addEventListener('loadedmetadata', handleMetadata);
      audio.addEventListener('durationchange', handleMetadata);
      audio.addEventListener('seeked', handleMetadata);
      audio.addEventListener('ended', handleEnded);

      audioRef.current = audio;
      currentStationIdRef.current = targetStation.id;
      detachListenersRef.current = () => {
        audio.removeEventListener('playing', handlePlaying);
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('waiting', handleWaiting);
        audio.removeEventListener('pause', handlePause);
        audio.removeEventListener('error', handleError);
        audio.removeEventListener('loadedmetadata', handleMetadata);
        audio.removeEventListener('durationchange', handleMetadata);
        audio.removeEventListener('seeked', handleMetadata);
        audio.removeEventListener('ended', handleEnded);
      };

      armStallWatchdog(stallTimeoutMs);

      if (targetStation.streamType === 'hls') {
        if (audio.canPlayType('application/vnd.apple.mpegurl')) {
          audio.src = url;
          audio.load();
          const playPromise = audio.play();
          if (playPromise) {
            playPromise.catch(handlePlayRejection);
          }
          return;
        }

        void import('hls.js')
          .then(({ default: Hls }) => {
            if (loadSeqRef.current !== seq || audioRef.current !== audio) return;
            if (!Hls.isSupported()) {
              onStatusChangeRef.current('error');
              return;
            }
            const hls = new Hls({
              enableWorker: true,
              lowLatencyMode: false,
              maxBufferLength: 60,
              maxMaxBufferLength: 120,
              backBufferLength: 30,
            });
            hlsRef.current = hls;
            let networkRecoveries = 0;
            let mediaRecoveries = 0;
            // Treat as live until the playlist proves it is on-demand (VOD)
            hlsLiveRef.current = true;
            hls.on(Hls.Events.LEVEL_LOADED, (_event, data) => {
              if (loadSeqRef.current !== seq || audioRef.current !== audio) return;
              hlsLiveRef.current = Boolean(data.details.live);
              publishProgress(audio);
            });
            hls.loadSource(url);
            hls.attachMedia(audio);
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              if (loadSeqRef.current !== seq) return;
              const playPromise = audio.play();
              if (playPromise) {
                playPromise.catch(handlePlayRejection);
              }
            });
            hls.on(Hls.Events.ERROR, (_event, data) => {
              if (loadSeqRef.current !== seq || hlsRef.current !== hls) return;
              if (!data.fatal) return;
              if (
                data.type === Hls.ErrorTypes.NETWORK_ERROR &&
                networkRecoveries < 3
              ) {
                networkRecoveries += 1;
                hls.startLoad();
                return;
              }
              if (
                data.type === Hls.ErrorTypes.MEDIA_ERROR &&
                mediaRecoveries < 3
              ) {
                mediaRecoveries += 1;
                hls.recoverMediaError();
                return;
              }
              triggerFallbackOrError();
            });
          })
          .catch(() => {
            if (loadSeqRef.current !== seq) return;
            triggerFallbackOrError();
          });
        return;
      }

      // Synchronous src + play() in the user-gesture call stack
      audio.src = url;
      audio.load();
      const playPromise = audio.play();
      if (playPromise) {
        playPromise.catch(handlePlayRejection);
      }
    },
    [clearAllTimers, clearStallTimer, publishProgress, teardownCurrentAudio]
  );

  const loadFresh = useCallback(
    (targetStation: Station, options?: LoadAndPlayOptions) => {
      if (!targetStation.streamUrl) return;
      const seq = ++loadSeqRef.current;
      onStatusChangeRef.current('loading');
      const primaryUrl = targetStation.streamUrl;
      const retryUrl = getFallbackMirrorUrl(primaryUrl) ?? primaryUrl;

      if (
        targetStation.streamType === 'audio' &&
        hasOfflineCopyRef.current?.(targetStation.id) &&
        resolveOfflineUrlRef.current
      ) {
        void resolveOfflineUrlRef
          .current(targetStation.id)
          .then((blobUrl) => {
            if (loadSeqRef.current !== seq) {
              if (blobUrl) {
                try {
                  URL.revokeObjectURL(blobUrl);
                } catch {
                  // Ignore revoke error
                }
              }
              return;
            }
            if (blobUrl) {
              activeObjectUrlRef.current = blobUrl;
              startStreamAttempt(
                targetStation,
                blobUrl,
                seq,
                primaryUrl,
                INITIAL_STALL_TIMEOUT_MS,
                options
              );
              return;
            }
            startStreamAttempt(
              targetStation,
              primaryUrl,
              seq,
              retryUrl,
              INITIAL_STALL_TIMEOUT_MS,
              options
            );
          })
          .catch(() => {
            if (loadSeqRef.current !== seq) return;
            startStreamAttempt(
              targetStation,
              primaryUrl,
              seq,
              retryUrl,
              INITIAL_STALL_TIMEOUT_MS,
              options
            );
          });
        return;
      }

      startStreamAttempt(
        targetStation,
        primaryUrl,
        seq,
        retryUrl,
        INITIAL_STALL_TIMEOUT_MS,
        options
      );
    },
    [startStreamAttempt]
  );

  const loadAndPlay = useCallback(
    (targetStation: Station, options?: LoadAndPlayOptions) => {
      if (!targetStation.streamUrl) return;

      // Resume paused recorded media from its current position instead of reloading
      const existing = audioRef.current;
      const isSameSeekable =
        Boolean(existing) &&
        currentStationIdRef.current === targetStation.id &&
        isAudioSeekable(existing);

      if (existing && isSameSeekable && !existing.paused) {
        // Tapped while buffering recorded media: pause in place (never restart from 0)
        clearAllTimers();
        existing.pause();
        onStatusChangeRef.current('paused');
        return;
      }

      if (existing && isSameSeekable) {
        const seq = loadSeqRef.current;
        clearRetryTimer();
        const playPromise = existing.play();
        if (playPromise) {
          playPromise.catch((err: unknown) => {
            if (loadSeqRef.current !== seq || audioRef.current !== existing) return;
            if (err instanceof DOMException && err.name === 'AbortError') return;
            if (err instanceof DOMException && err.name === 'NotAllowedError') {
              onStatusChangeRef.current('paused');
              return;
            }
            // Element is unusable: reload from scratch
            loadFresh(targetStation, options);
          });
        }
        return;
      }

      loadFresh(targetStation, options);
    },
    [clearAllTimers, clearRetryTimer, isAudioSeekable, loadFresh]
  );

  const play = useCallback(() => {
    if (!isNativeStation) return;
    loadAndPlay(station);
  }, [isNativeStation, loadAndPlay, station]);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (audio && isAudioSeekable(audio)) {
      // Recorded media: keep position so playback resumes where it stopped
      clearAllTimers();
      audio.pause();
      onStatusChangeRef.current('paused');
      return;
    }
    loadSeqRef.current += 1;
    teardownCurrentAudio();
    onStatusChangeRef.current('paused');
  }, [clearAllTimers, isAudioSeekable, teardownCurrentAudio]);

  const seekTo = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      if (!audio || !isAudioSeekable(audio)) return;
      const target = clampSeekTime(seconds, audio.duration);
      try {
        audio.currentTime = target;
      } catch {
        return;
      }
      publishProgress(audio);
    },
    [isAudioSeekable, publishProgress]
  );

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      seekTo(audio.currentTime + deltaSeconds);
    },
    [seekTo]
  );

  const stop = useCallback(() => {
    loadSeqRef.current += 1;
    teardownCurrentAudio();
  }, [teardownCurrentAudio]);

  return {
    play,
    pause,
    stop,
    loadAndPlay,
    seekTo,
    seekBy,
    progressStore: progressStoreRef.current,
  };
}
