import { describe, expect, it } from 'vitest';
import {
  buildProfileBackup,
  parseAndValidateProfileBackup,
} from '../src/utils/profileBackup';

describe('profileBackup', () => {
  it('builds and parses a valid backup cleanly while deduplicating and clamping', () => {
    const backup = buildProfileBackup({
      favorites: ['maspero-7', 'eg-hussary', 'maspero-7', ' '],
      customStations: [
        {
          id: 'custom-1',
          nameAr: 'محطة خاصة',
          nameEn: 'Custom Station',
          descriptionAr: '',
          descriptionEn: '',
          category: 'custom',
          streamType: 'audio',
          streamUrl: 'https://stream.example.com/live',
          isCustom: true,
        },
      ],
      stats: {
        dailyGoalMinutes: 500,
        dailySeconds: { '2026-12-09': 1800, bad: -10 },
        stationSeconds: { 'maspero-7': 900 },
      },
      preferences: {
        selectedCityId: 'cairo',
        dataSaverMode: true,
        autoFailover: false,
      },
    });

    expect(backup.version).toBe(1);
    expect(backup.favorites).toEqual(['maspero-7', 'eg-hussary']);
    expect(backup.stats.dailyGoalMinutes).toBe(240);
    expect(backup.stats.dailySeconds).toEqual({ '2026-12-09': 1800 });

    const parsed = parseAndValidateProfileBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.favorites).toEqual(['maspero-7', 'eg-hussary']);
      expect(parsed.data.customStations).toHaveLength(1);
      expect(parsed.data.preferences.dataSaverMode).toBe(true);
      expect(parsed.data.preferences.autoFailover).toBe(false);
    }
  });

  it('rejects malformed JSON and unsupported versions', () => {
    expect(parseAndValidateProfileBackup('{bad json')).toEqual({
      ok: false,
      error: 'invalid_json',
    });
    expect(parseAndValidateProfileBackup(JSON.stringify({ version: 99 }))).toEqual({
      ok: false,
      error: 'unsupported_version',
    });
  });

  it('strips invalid or unsafe custom stations during import', () => {
    const payload = JSON.stringify({
      version: 1,
      favorites: ['maspero-7'],
      customStations: [
        {
          id: 'bad-proto',
          nameAr: 'Bad',
          streamType: 'audio',
          streamUrl: 'javascript:alert(1)',
        },
        {
          id: 'good-station',
          nameAr: 'إذاعة طيبة',
          streamType: 'hls',
          streamUrl: 'https://cdn.example.com/stream.m3u8',
        },
      ],
    });

    const parsed = parseAndValidateProfileBackup(payload);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.customStations).toHaveLength(1);
      expect(parsed.data.customStations[0].id).toBe('good-station');
    }
  });
});
