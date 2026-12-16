import type { Language } from '../types/radio';

export interface ReminderPreferencesState {
  localEnabled: boolean;
  morning: boolean;
  evening: boolean;
  night: boolean;
  friday: boolean;
  goalNudge: boolean;
  calendarHour: number;
  calendarMinute: number;
}

export const DEFAULT_REMINDER_PREFERENCES: ReminderPreferencesState = {
  localEnabled: false,
  morning: true,
  evening: true,
  night: false,
  friday: true,
  goalNudge: true,
  calendarHour: 7,
  calendarMinute: 0,
};

export const ENCOURAGING_MESSAGES = {
  ar: [
    '﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾ — خُذ بضع دقائق الآن للاستماع للقرآن الكريم.',
    'قال النبي ﷺ: «اقرؤوا القرآن فإنه يأتي يوم القيامة شفيعاً لأصحابه» — استمع لتلاوة خاشعة الآن.',
    'جدّد قلبك بسماع آيات الله المباركة — إذاعة القرآن الكريم تبث الآن على مدار الساعة.',
  ],
  en: [
    '"Verily, in the remembrance of Allah do hearts find rest." — Take a few minutes to listen to the Holy Quran.',
    'Refresh your heart with serene Holy Quran recitations — live now anytime you wish.',
    'Even 10 minutes of daily Quran listening keeps your streak alive and brings peace.',
  ],
} as const;

export function pickEncouragingMessage(language: Language, seed = Date.now()): string {
  const list = ENCOURAGING_MESSAGES[language];
  return list[Math.abs(Math.floor(seed)) % list.length];
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = globalThis.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function formatIcsUtcStamp(date = new Date()): string {
  return (
    date.getUTCFullYear().toString() +
    pad2(date.getUTCMonth() + 1) +
    pad2(date.getUTCDate()) +
    'T' +
    pad2(date.getUTCHours()) +
    pad2(date.getUTCMinutes()) +
    pad2(date.getUTCSeconds()) +
    'Z'
  );
}

function formatIcsLocalStart(hour: number, minute: number, now = new Date()): string {
  const y = now.getFullYear();
  const m = pad2(now.getMonth() + 1);
  const d = pad2(now.getDate());
  const h = pad2(Math.max(0, Math.min(23, hour)));
  const min = pad2(Math.max(0, Math.min(59, minute)));
  return `${y}${m}${d}T${h}${min}00`;
}

export function buildQuranReminderIcs(options: {
  language: Language;
  hour: number;
  minute: number;
  appUrl: string;
}): string {
  const { language, hour, minute, appUrl } = options;
  const now = new Date();
  const dtStamp = formatIcsUtcStamp(now);
  const dtStart = formatIcsLocalStart(hour, minute, now);

  const summary =
    language === 'ar'
      ? 'وقت الاستماع للقرآن الكريم — إذاعات القرآن والإسلام'
      : 'Daily Quran Listening Reminder — Quran & Islamic Radio';

  const description =
    language === 'ar'
      ? `ألا بذكر الله تطمئن القلوب — افتح إذاعة القرآن الكريم للاستماع المباشر: ${appUrl}`
      : `In the remembrance of Allah do hearts find rest — Listen live: ${appUrl}`;

  const alarmSummary =
    language === 'ar'
      ? 'حان موعد وردك اليومي من القرآن الكريم'
      : 'Time for your daily Quran listening';

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Quran Islamic Radio//Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:quran-radio-daily-${pad2(hour)}${pad2(minute)}@quran-islamic-radio.vercel.app`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    'DURATION:PT15M',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `URL:${appUrl}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${alarmSummary}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
