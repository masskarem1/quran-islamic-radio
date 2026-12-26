import { useEffect } from 'react';
import type { Language, PlaybackStatus, Station } from '../types/radio';

interface UseMediaSessionOptions {
  station: Station;
  status: PlaybackStatus;
  language: Language;
  appName: string;
  onPlay: () => void;
  onPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function useMediaSession({
  station,
  status,
  language,
  appName,
  onPlay,
  onPause,
  onPrevious,
  onNext,
}: UseMediaSessionOptions) {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const title = language === 'ar' ? station.nameAr : station.nameEn;
    const artist = language === 'ar' ? station.descriptionAr : station.descriptionEn;
    const artwork: MediaImage[] = station.logoUrl
      ? [
          { src: station.logoUrl },
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ]
      : [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ];

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist,
        album: appName,
        artwork,
      });

      navigator.mediaSession.playbackState =
        status === 'playing' || status === 'loading'
          ? 'playing'
          : status === 'paused'
          ? 'paused'
          : 'none';
    } catch {
      // Ignore MediaMetadata errors in unsupported browsers
    }
  }, [appName, language, station, status]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const ms = navigator.mediaSession;
    const safeSet = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Ignore unsupported action handlers
      }
    };

    safeSet('play', onPlay);
    safeSet('pause', onPause);
    safeSet('stop', onPause);
    safeSet('previoustrack', onPrevious);
    safeSet('nexttrack', onNext);

    return () => {
      safeSet('play', null);
      safeSet('pause', null);
      safeSet('stop', null);
      safeSet('previoustrack', null);
      safeSet('nexttrack', null);
    };
  }, [onNext, onPause, onPlay, onPrevious]);
}
