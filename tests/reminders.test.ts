import { describe, expect, it } from 'vitest';
import {
  buildQuranReminderIcs,
  pickEncouragingMessage,
  urlBase64ToUint8Array,
} from '../src/utils/reminders';

describe('reminders utilities', () => {
  it('builds a valid daily RFC 5545 .ics calendar reminder in Arabic and English', () => {
    const arIcs = buildQuranReminderIcs({
      language: 'ar',
      hour: 7,
      minute: 30,
      appUrl: 'https://quran-islamic-radio.vercel.app/?station=maspero-7',
    });

    expect(arIcs).toContain('BEGIN:VCALENDAR');
    expect(arIcs).toContain('RRULE:FREQ=DAILY');
    expect(arIcs).toContain('T073000');
    expect(arIcs).toContain('BEGIN:VALARM');
    expect(arIcs).toContain('TRIGGER:-PT0M');
    expect(arIcs).toContain('https://quran-islamic-radio.vercel.app/?station=maspero-7');
    expect(arIcs).toContain('END:VCALENDAR');

    const enIcs = buildQuranReminderIcs({
      language: 'en',
      hour: 21,
      minute: 5,
      appUrl: 'https://quran-islamic-radio.vercel.app/',
    });
    expect(enIcs).toContain('T210500');
    expect(enIcs).toContain('Daily Quran Listening Reminder');
  });

  it('decodes base64url VAPID public keys into Uint8Array cleanly', () => {
    // 4-byte sample: [1, 2, 3, 4] -> AQIDBA
    const bytes = urlBase64ToUint8Array('AQIDBA');
    expect(Array.from(bytes)).toEqual([1, 2, 3, 4]);
  });

  it('picks localized encouraging Quran messages', () => {
    const ar = pickEncouragingMessage('ar', 0);
    const en = pickEncouragingMessage('en', 1);
    expect(ar.length).toBeGreaterThan(10);
    expect(en.length).toBeGreaterThan(10);
  });
});
