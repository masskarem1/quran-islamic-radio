import { describe, expect, it } from 'vitest';
import { MASPERO_STATIONS } from '../src/data/masperoStations';
import { parseStreamInput } from '../src/utils/streamParser';

describe('parseStreamInput', () => {
  it('rejects empty or invalid URLs', () => {
    expect(parseStreamInput('')).toEqual({
      valid: false,
      errorKey: 'urlRequired',
    });
    expect(parseStreamInput('not a valid url')).toEqual({
      valid: false,
      errorKey: 'invalidUrl',
    });
    expect(parseStreamInput('ftp://example.com/stream.mp3')).toEqual({
      valid: false,
      errorKey: 'invalidUrl',
    });
  });

  it('detects direct audio streams (MP3/Icecast)', () => {
    expect(parseStreamInput('https://qurango.net/radio/mahmoud_khalil_alhussary')).toEqual({
      valid: true,
      streamType: 'audio',
      streamUrl: 'https://qurango.net/radio/mahmoud_khalil_alhussary',
    });
  });

  it('detects HLS (.m3u8) streams including with query params', () => {
    expect(parseStreamInput('https://cdn.example.com/live/playlist.m3u8?token=abc')).toEqual({
      valid: true,
      streamType: 'hls',
      streamUrl: 'https://cdn.example.com/live/playlist.m3u8?token=abc',
    });
  });

  it('extracts Dailymotion video IDs across formats', () => {
    expect(parseStreamInput('https://dai.ly/x8abc12')).toEqual({
      valid: true,
      streamType: 'dailymotion',
      dailymotionId: 'x8abc12',
    });
    expect(
      parseStreamInput('https://www.dailymotion.com/video/x8xyz99_title')
    ).toEqual({
      valid: true,
      streamType: 'dailymotion',
      dailymotionId: 'x8xyz99',
    });
    expect(
      parseStreamInput('https://geo.dailymotion.com/player/xi5eg.html?video=x7qwert')
    ).toEqual({
      valid: true,
      streamType: 'dailymotion',
      dailymotionId: 'x7qwert',
    });
  });

  it('detects SoundCloud track, short, and player URLs', () => {
    expect(
      parseStreamInput('https://soundcloud.com/tamer-hamowda/100-by-khattab-mp3-193743887')
    ).toEqual({
      valid: true,
      streamType: 'soundcloud',
      streamUrl: 'https://soundcloud.com/tamer-hamowda/100-by-khattab-mp3-193743887',
    });
    expect(parseStreamInput('https://on.soundcloud.com/abcXYZ')).toEqual({
      valid: true,
      streamType: 'soundcloud',
      streamUrl: 'https://on.soundcloud.com/abcXYZ',
    });
    expect(
      parseStreamInput(
        'https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F1988525499'
      )
    ).toEqual({
      valid: true,
      streamType: 'soundcloud',
      streamUrl: 'https://api.soundcloud.com/tracks/1988525499',
    });
    expect(parseStreamInput('https://soundcloud.com/')).toEqual({
      valid: false,
      errorKey: 'invalidUrl',
    });
  });

  it('includes the SoundCloud Salawat 100x track in curated adhkar stations', () => {
    expect(MASPERO_STATIONS[0]?.id).toBe('maspero-7');
    const salawat = MASPERO_STATIONS.find((s) => s.id === 'adhkar-salawat-100');
    expect(salawat).toMatchObject({
      category: 'adhkar',
      streamType: 'soundcloud',
      streamUrl: 'https://soundcloud.com/tamer-hamowda/100-by-khattab-mp3-193743887',
    });
  });
});
