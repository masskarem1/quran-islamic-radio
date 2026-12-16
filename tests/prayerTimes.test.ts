import { describe, expect, it } from 'vitest';
import {
  PRESET_PRAYER_CITIES,
  computeNextPrayerState,
  getClockPartsInTimeZone,
  type PrayerTimingsMap,
} from '../src/hooks/usePrayerTimes';

const SAMPLE_TIMINGS: PrayerTimingsMap = {
  Fajr: '05:00',
  Dhuhr: '12:00',
  Asr: '15:15',
  Maghrib: '17:30',
  Isha: '18:50',
};

describe('prayer times timezone helpers', () => {
  it('defines a valid IANA timeZone for every preset city', () => {
    for (const city of PRESET_PRAYER_CITIES) {
      expect(city.timeZone).toBeTruthy();
      expect(() =>
        new Intl.DateTimeFormat('en-US', { timeZone: city.timeZone })
      ).not.toThrow();
    }
  });

  it('extracts clock parts in the city timezone rather than browser timezone', () => {
    // Friday 2026-12-11T01:30:00Z -> still Thursday 20:30 in New York, already Friday 04:30 in Makkah
    const utcInstant = new Date('2026-12-11T01:30:00Z');

    const newYork = getClockPartsInTimeZone(utcInstant, 'America/New_York');
    expect(newYork.dateKey).toBe('2026-12-10');
    expect(newYork.hour).toBe(20);
    expect(newYork.minute).toBe(30);
    expect(newYork.isFriday).toBe(false);

    const makkah = getClockPartsInTimeZone(utcInstant, 'Asia/Riyadh');
    expect(makkah.dateKey).toBe('2026-12-11');
    expect(makkah.hour).toBe(4);
    expect(makkah.minute).toBe(30);
    expect(makkah.isFriday).toBe(true);
  });

  it('computes accurate countdown, period, and rollover to next-day Fajr', () => {
    const afternoon = computeNextPrayerState(SAMPLE_TIMINGS, {
      dateKey: '2026-12-11',
      hour: 15,
      minute: 0,
      second: 0,
      isFriday: true,
    });
    expect(afternoon.nextPrayer).toBe('Asr');
    expect(afternoon.nextPrayerTime).toBe('15:15');
    expect(afternoon.countdown).toBe('00:15:00');
    expect(afternoon.currentPeriod).toBe('asr_evening');
    expect(afternoon.isFriday).toBe(true);

    const lateNight = computeNextPrayerState(SAMPLE_TIMINGS, {
      dateKey: '2026-12-11',
      hour: 23,
      minute: 0,
      second: 0,
      isFriday: false,
    });
    expect(lateNight.nextPrayer).toBe('Fajr');
    expect(lateNight.countdown).toBe('06:00:00');
    expect(lateNight.currentPeriod).toBe('night');
  });
});
