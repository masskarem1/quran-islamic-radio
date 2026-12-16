import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  askSmartConcierge,
  runLocalAiConcierge,
  type ConciergeContext,
} from '../src/utils/aiConcierge';
import { MASPERO_STATIONS } from '../src/data/masperoStations';

const baseCtx: ConciergeContext = {
  stations: [
    ...MASPERO_STATIONS,
    {
      id: 'sahl',
      nameAr: 'سهل ياسين',
      nameEn: 'Sahl Yassin',
      descriptionAr: 'إذاعة إسلامية للقرآن الكريم',
      descriptionEn: 'Islamic Holy Quran station',
      category: 'quran',
      streamType: 'audio',
      streamUrl: 'https://qurango.net/radio/sahl_yassin',
      source: 'mp3quran',
    },
  ],
  language: 'ar',
  activeStation: MASPERO_STATIONS[0],
  favorites: [],
  recentlyPlayedIds: [],
  prayer: {
    cityName: 'القاهرة',
    timings: null,
    nextPrayer: null,
    nextPrayerTime: null,
    countdown: '',
    currentPeriod: 'asr_evening',
    isFriday: false,
  },
  stats: {
    todayMinutes: 15,
    dailyGoalMinutes: 30,
    streakDays: 3,
    totalMinutes: 120,
  },
};

describe('runLocalAiConcierge', () => {
  it('refuses non-Islamic and music queries without returning bogus station cards', () => {
    const res = runLocalAiConcierge('هل يوجد محطات غير إسلامية', baseCtx);
    expect(res.stations).toEqual([]);
    expect(res.action).toBeUndefined();
    expect(res.text).toContain('لا، هذا الموقع مخصص بالكامل');
  });

  it('uses whole-word matching so "هل" does not falsely match "سهل ياسين"', () => {
    const res = runLocalAiConcierge('هل هذا التطبيق مجاني؟', baseCtx);
    expect(res.stations.some((s) => s.id === 'sahl')).toBe(false);
    expect(res.text).toContain('لم أجد تطابقاً مباشراً');
  });

  it('triggers play_station action on Arabic play commands', () => {
    const res = runLocalAiConcierge('شغل الحصري', baseCtx);
    expect(res.stations).toHaveLength(1);
    expect(res.stations[0].id).toBe('eg-hussary');
    expect(res.action).toEqual({
      type: 'play_station',
      station: expect.objectContaining({ id: 'eg-hussary' }),
    });
    expect(res.text.startsWith('جاري تشغيل')).toBe(true);
  });

  it('handles sleep timer set and cancel commands in Arabic and English', () => {
    const setMins = runLocalAiConcierge('وقف البث بعد 45 دقيقة', baseCtx);
    expect(setMins.action).toEqual({ type: 'set_sleep_timer', minutes: 45 });

    const setHours = runLocalAiConcierge('sleep timer 2 hours', {
      ...baseCtx,
      language: 'en',
    });
    expect(setHours.action).toEqual({ type: 'set_sleep_timer', minutes: 120 });

    const cancel = runLocalAiConcierge('الغاء مؤقت النوم', baseCtx);
    expect(cancel.action).toEqual({ type: 'set_sleep_timer', minutes: null });
  });
});

describe('askSmartConcierge instant local bypass', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('executes deterministic local intents without waiting on /api/ai-concierge', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const timerReply = await askSmartConcierge('وقف بعد 30 دقيقة', baseCtx);
    expect(timerReply.action).toEqual({ type: 'set_sleep_timer', minutes: 30 });

    const playReply = await askSmartConcierge('شغل الحصري', baseCtx);
    expect(playReply.action).toEqual({
      type: 'play_station',
      station: expect.objectContaining({ id: 'eg-hussary' }),
    });

    const statsReply = await askSmartConcierge('إحصائيات الاستماع اليوم', baseCtx);
    expect(statsReply.text).toContain('15');

    const offScopeReply = await askSmartConcierge('عاوز اغاني', baseCtx);
    expect(offScopeReply.stations).toEqual([]);

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
