import { describe, expect, it } from 'vitest';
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
});
