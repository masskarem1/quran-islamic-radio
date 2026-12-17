import type { StreamType } from '../types/radio';

export interface ParsedStreamResult {
  valid: boolean;
  streamType?: StreamType;
  dailymotionId?: string;
  streamUrl?: string;
  errorKey?: 'urlRequired' | 'invalidUrl';
}

export function parseStreamInput(rawUrl: string): ParsedStreamResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, errorKey: 'urlRequired' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, errorKey: 'invalidUrl' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, errorKey: 'invalidUrl' };
  }

  const host = parsed.hostname.toLowerCase();

  // Check Dailymotion links (dailymotion.com/video/<id>, dai.ly/<id>, geo.dailymotion.com/...?video=<id>)
  if (host.includes('dailymotion.com') || host === 'dai.ly') {
    const queryVideo = parsed.searchParams.get('video');
    if (queryVideo && /^[a-zA-Z0-9]+$/.test(queryVideo)) {
      return {
        valid: true,
        streamType: 'dailymotion',
        dailymotionId: queryVideo,
      };
    }

    const videoMatch = parsed.pathname.match(/\/(?:video\/)?([a-zA-Z0-9]+)(?:_|$|\/)/);
    if (host === 'dai.ly') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^[a-zA-Z0-9]+$/.test(id)) {
        return { valid: true, streamType: 'dailymotion', dailymotionId: id };
      }
    } else if (videoMatch?.[1]) {
      return {
        valid: true,
        streamType: 'dailymotion',
        dailymotionId: videoMatch[1],
      };
    }
  }

  // Check SoundCloud links (soundcloud.com/..., on.soundcloud.com/..., w.soundcloud.com/player/?url=...)
  if (host === 'soundcloud.com' || host.endsWith('.soundcloud.com')) {
    if (host === 'w.soundcloud.com') {
      const innerUrl = parsed.searchParams.get('url')?.trim();
      if (innerUrl && /^https?:\/\//i.test(innerUrl)) {
        return {
          valid: true,
          streamType: 'soundcloud',
          streamUrl: innerUrl,
        };
      }
      return { valid: false, errorKey: 'invalidUrl' };
    }

    const cleanPath = parsed.pathname.replace(/^\/+|\/+$/g, '');
    if (cleanPath.length > 0) {
      return {
        valid: true,
        streamType: 'soundcloud',
        streamUrl: parsed.toString(),
      };
    }
    return { valid: false, errorKey: 'invalidUrl' };
  }

  // Check HLS (.m3u8) ignoring query parameters
  if (parsed.pathname.toLowerCase().endsWith('.m3u8')) {
    return {
      valid: true,
      streamType: 'hls',
      streamUrl: parsed.toString(),
    };
  }

  // Standard direct audio stream (MP3, AAC, OGG, Icecast, Shoutcast, etc.)
  return {
    valid: true,
    streamType: 'audio',
    streamUrl: parsed.toString(),
  };
}
