import type { DayPeriod } from '../hooks/usePrayerTimes';
import type { Language, Station } from '../types/radio';

export type KnowledgeTrackId = 'quran' | 'tafsir' | 'hadith' | 'seerah_fiqh';

export const KNOWLEDGE_TRACK_IDS: readonly KnowledgeTrackId[] = [
  'quran',
  'tafsir',
  'hadith',
  'seerah_fiqh',
] as const;

export type CompetitionBadgeId =
  | 'bakoor'
  | 'friday_kahf'
  | 'quran_lover'
  | 'mufassir'
  | 'muhaddith'
  | 'faqih_seerah'
  | 'jami_uloom'
  | 'streak_7'
  | 'khatmah_star';

export const COMPETITION_BADGE_IDS: readonly CompetitionBadgeId[] = [
  'bakoor',
  'friday_kahf',
  'quran_lover',
  'mufassir',
  'muhaddith',
  'faqih_seerah',
  'jami_uloom',
  'streak_7',
  'khatmah_star',
] as const;

export interface LeaderboardEntry {
  rank: number;
  memberTag: string;
  displayName: string;
  isHidden: boolean;
  isSelf: boolean;
  weeklyPoints: number;
  streakDays: number;
  tracksBalancedCount: number;
  badgesCount: number;
  khatmahCount: number;
}

export interface HalaqahJoinedRoom {
  code: string;
  name: string;
  joinedAt: string;
}

export interface CommunityPulseSummary {
  todayMinutes: number;
  todayCompetitors: number;
  weekMinutes: number;
  trackMinutes: Record<KnowledgeTrackId, number>;
}

export const JAMI_ULOOM_BONUS_POINTS = 200;
export const BALANCED_TRACK_MIN_MINUTES = 15;

export function createEmptyTrackSeconds(): Record<KnowledgeTrackId, number> {
  return {
    quran: 0,
    tafsir: 0,
    hadith: 0,
    seerah_fiqh: 0,
  };
}

const TAFSIR_TRACK_RE =
  /تفسير|تدبر|أسباب النزول|اسباب النزول|إعراب القرآن|اعراب القران|علوم القرآن|علوم القران|معاني القرآن|tafsir|tafseer/i;

const HADITH_TRACK_RE =
  /حديث|أحاديث|احاديث|بخاري|مسلم|أبو داود|ابو داود|أبي داود|ابي داود|ترمذي|نسائي|ابن ماجه|رياض الصالحين|الأربعين|الاربعين|موطأ|مسند|السنة النبوية|سنة نبوية|hadith|bukhari|muslim|sunan|tirmidhi|riyad/i;

const SEERAH_FIQH_TRACK_RE =
  /سيرة|سيره|قصص الأنبياء|قصص الانبياء|الصحابة|الصحابه|الشمائل|فقه|فتاو|فتوى|عقيدة|عقيده|أذكار|اذكار|رقية|رقيه|درس|دروس|محاضرات|علماء|خطب|seerah|fiqh|fatwa|aqeedah|adhkar|ruqyah|prophets/i;

export function classifyStationTrack(
  station: Pick<
    Station,
    'id' | 'category' | 'nameAr' | 'nameEn' | 'descriptionAr' | 'descriptionEn'
  >
): KnowledgeTrackId {
  if (station.id.startsWith('recorded-quran-')) {
    return 'quran';
  }

  const text = `${station.nameAr} ${station.nameEn} ${station.descriptionAr} ${station.descriptionEn}`;

  if (station.category === 'tafsir' || TAFSIR_TRACK_RE.test(text)) {
    return 'tafsir';
  }

  if (HADITH_TRACK_RE.test(text)) {
    return 'hadith';
  }

  if (
    station.category === 'adhkar' ||
    station.category === 'islamic' ||
    SEERAH_FIQH_TRACK_RE.test(text)
  ) {
    return 'seerah_fiqh';
  }

  return 'quran';
}

export function extractSurahNumberFromStationId(stationId: string): number | null {
  const match = stationId.match(/^recorded-quran-.+-surah-(\d+)$/);
  if (!match) return null;
  const num = Number.parseInt(match[1], 10);
  return Number.isInteger(num) && num >= 1 && num <= 114 ? num : null;
}

function getCairoDateAndWeekday(now = new Date()): {
  year: number;
  month: number;
  day: number;
  weekday: string;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
    }).formatToParts(now);

    const map: Record<string, string> = {};
    for (const part of parts) {
      if (part.type !== 'literal') {
        map[part.type] = part.value;
      }
    }

    return {
      year: Number.parseInt(map.year || String(now.getUTCFullYear()), 10),
      month: Number.parseInt(map.month || String(now.getUTCMonth() + 1), 10),
      day: Number.parseInt(map.day || String(now.getUTCDate()), 10),
      weekday: map.weekday || 'Fri',
    };
  } catch {
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return {
      year: now.getUTCFullYear(),
      month: now.getUTCMonth() + 1,
      day: now.getUTCDate(),
      weekday: weekdays[now.getUTCDay()],
    };
  }
}

export function getCairoDayKey(now = new Date()): string {
  const { year, month, day } = getCairoDateAndWeekday(now);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

const OFFSET_FROM_FRIDAY: Record<string, number> = {
  Fri: 0,
  Sat: 1,
  Sun: 2,
  Mon: 3,
  Tue: 4,
  Wed: 5,
  Thu: 6,
};

/**
 * Competition week runs Friday 00:00 Cairo time through Thursday 23:59 Cairo time.
 * Returns the most recent Friday's YYYY-MM-DD key in Africa/Cairo.
 */
export function getCompetitionWeekKey(now = new Date()): string {
  const { year, month, day, weekday } = getCairoDateAndWeekday(now);
  const offset = OFFSET_FROM_FRIDAY[weekday] ?? 0;
  const fridayUtc = new Date(Date.UTC(year, month - 1, day - offset));
  const y = fridayUtc.getUTCFullYear();
  const m = String(fridayUtc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(fridayUtc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getListeningMultiplier(opts: {
  currentPeriod: DayPeriod;
  isFriday: boolean;
}): {
  multiplier: number;
  isBakoor: boolean;
  isFridayBoost: boolean;
} {
  const isBakoor = opts.currentPeriod === 'fajr_morning';
  const isFridayBoost = opts.isFriday;
  const multiplier = isBakoor && isFridayBoost ? 2.0 : isBakoor || isFridayBoost ? 1.5 : 1.0;

  return {
    multiplier,
    isBakoor,
    isFridayBoost,
  };
}

export function computeBalancedTracksCount(
  weeklyTrackSeconds: Record<KnowledgeTrackId, number>,
  minMinutesPerTrack = BALANCED_TRACK_MIN_MINUTES
): number {
  const threshold = minMinutesPerTrack * 60;
  let count = 0;
  for (const id of KNOWLEDGE_TRACK_IDS) {
    if ((weeklyTrackSeconds[id] ?? 0) >= threshold) {
      count += 1;
    }
  }
  return count;
}

export function computeTotalWeeklyPoints(input: {
  weeklyListeningPoints: number;
  weeklyBonusPoints: number;
  weeklyTrackSeconds: Record<KnowledgeTrackId, number>;
}): number {
  const balancedBonus =
    computeBalancedTracksCount(input.weeklyTrackSeconds) === KNOWLEDGE_TRACK_IDS.length
      ? JAMI_ULOOM_BONUS_POINTS
      : 0;
  return Math.max(
    0,
    Math.round(input.weeklyListeningPoints + input.weeklyBonusPoints + balancedBonus)
  );
}

export function computeEarnedBadges(input: {
  weeklyTrackSeconds: Record<KnowledgeTrackId, number>;
  allTimeTrackSeconds: Record<KnowledgeTrackId, number>;
  bakoorSecondsThisWeek: number;
  fridayKahfRewarded: boolean;
  streakDays: number;
  completedSurahsCount: number;
  khatmahCount: number;
}): CompetitionBadgeId[] {
  const badges: CompetitionBadgeId[] = [];

  if (input.bakoorSecondsThisWeek >= 15 * 60) {
    badges.push('bakoor');
  }
  if (input.fridayKahfRewarded) {
    badges.push('friday_kahf');
  }
  if (
    (input.allTimeTrackSeconds.quran ?? 0) >= 60 * 60 ||
    (input.weeklyTrackSeconds.quran ?? 0) >= 60 * 60
  ) {
    badges.push('quran_lover');
  }
  if (
    (input.allTimeTrackSeconds.tafsir ?? 0) >= 30 * 60 ||
    (input.weeklyTrackSeconds.tafsir ?? 0) >= 30 * 60
  ) {
    badges.push('mufassir');
  }
  if (
    (input.allTimeTrackSeconds.hadith ?? 0) >= 30 * 60 ||
    (input.weeklyTrackSeconds.hadith ?? 0) >= 30 * 60
  ) {
    badges.push('muhaddith');
  }
  if (
    (input.allTimeTrackSeconds.seerah_fiqh ?? 0) >= 30 * 60 ||
    (input.weeklyTrackSeconds.seerah_fiqh ?? 0) >= 30 * 60
  ) {
    badges.push('faqih_seerah');
  }
  if (computeBalancedTracksCount(input.weeklyTrackSeconds, BALANCED_TRACK_MIN_MINUTES) === 4) {
    badges.push('jami_uloom');
  }
  if (input.streakDays >= 7) {
    badges.push('streak_7');
  }
  if (input.khatmahCount >= 1 || input.completedSurahsCount >= 10) {
    badges.push('khatmah_star');
  }

  return badges;
}

export function sanitizeDisplayName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
}

export function formatCompetitorPublicName(
  displayName: string,
  isHidden: boolean,
  tag: string,
  language: Language
): string {
  const cleanTag = tag || '100';
  const cleanName = sanitizeDisplayName(displayName);
  if (isHidden || !cleanName) {
    return language === 'ar'
      ? `طالب علم خفي #${cleanTag}`
      : `Hidden Seeker #${cleanTag}`;
  }
  return cleanName;
}

export function normalizeHalaqahCode(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return /^[A-Z0-9]{6}$/.test(clean) ? clean : '';
}

export function sanitizeCompletedSurahs(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<number>();
  for (const item of raw) {
    const num = Number(item);
    if (Number.isInteger(num) && num >= 1 && num <= 114) {
      valid.add(num);
    }
  }
  return Array.from(valid).sort((a, b) => a - b);
}

export interface SurahListeningProgress {
  listenedSeconds: number;
  durationSeconds: number;
  positionSeconds: number;
  stationId?: string;
}

export const SURAH_COMPLETION_RATIO = 0.97;

export function isSurahFullyListened(
  listenedSeconds: number,
  durationSeconds: number
): boolean {
  if (
    !Number.isFinite(durationSeconds) ||
    durationSeconds < 5 ||
    !Number.isFinite(listenedSeconds) ||
    listenedSeconds <= 0
  ) {
    return false;
  }
  if (durationSeconds <= 35) {
    return listenedSeconds >= durationSeconds - 2.5;
  }
  return (
    listenedSeconds >= durationSeconds * SURAH_COMPLETION_RATIO ||
    durationSeconds - listenedSeconds <= 4
  );
}

export function computeSurahProgressPercent(
  entry: SurahListeningProgress | undefined,
  isCompleted: boolean
): number {
  if (isCompleted) return 100;
  if (!entry || entry.durationSeconds <= 0 || entry.listenedSeconds <= 0) {
    return 0;
  }
  return Math.min(
    99,
    Math.max(1, Math.round((entry.listenedSeconds / entry.durationSeconds) * 100))
  );
}

export function mergeSurahProgressSample(
  prev: SurahListeningProgress | undefined,
  sample: {
    stationId: string;
    positionSeconds: number;
    durationSeconds: number;
    addedListenedSeconds: number;
  }
): { next: SurahListeningProgress; newlyCompleted: boolean } {
  const duration = Math.max(
    0,
    sample.durationSeconds > 0
      ? sample.durationSeconds
      : prev?.durationSeconds ?? 0
  );
  const rawPos = Math.max(0, sample.positionSeconds || 0);
  const pos = duration > 0 ? Math.min(duration, rawPos) : rawPos;
  const added = Math.max(0, sample.addedListenedSeconds || 0);

  let baseListened = prev?.listenedSeconds ?? 0;
  if (
    prev &&
    prev.stationId &&
    prev.stationId !== sample.stationId &&
    prev.durationSeconds > 0 &&
    duration > 0
  ) {
    baseListened = (prev.listenedSeconds / prev.durationSeconds) * duration;
  }

  const nextListened =
    duration > 0
      ? Math.min(duration, baseListened + added)
      : baseListened + added;
  const newlyCompleted =
    duration >= 5 && isSurahFullyListened(nextListened, duration);

  return {
    newlyCompleted,
    next: {
      listenedSeconds: Math.round(nextListened * 10) / 10,
      durationSeconds: Math.round(duration * 10) / 10,
      positionSeconds: newlyCompleted ? 0 : Math.round(pos * 10) / 10,
      stationId: sample.stationId,
    },
  };
}

export function sanitizeSurahProgressMap(
  raw: unknown
): Record<string, SurahListeningProgress> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, SurahListeningProgress> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const surahNum = Number(key);
    if (!Number.isInteger(surahNum) || surahNum < 1 || surahNum > 114) {
      continue;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const obj = value as Record<string, unknown>;
    const listenedSeconds = Number(obj.listenedSeconds);
    const durationSeconds = Number(obj.durationSeconds);
    const positionSeconds = Number(obj.positionSeconds);
    if (
      !Number.isFinite(listenedSeconds) ||
      !Number.isFinite(durationSeconds) ||
      !Number.isFinite(positionSeconds) ||
      listenedSeconds < 0 ||
      durationSeconds < 0 ||
      positionSeconds < 0
    ) {
      continue;
    }
    const stationId =
      typeof obj.stationId === 'string' && obj.stationId.trim()
        ? obj.stationId.trim().slice(0, 120)
        : undefined;
    result[String(surahNum)] = {
      listenedSeconds: Math.round(listenedSeconds * 10) / 10,
      durationSeconds: Math.round(durationSeconds * 10) / 10,
      positionSeconds: Math.round(positionSeconds * 10) / 10,
      ...(stationId ? { stationId } : {}),
    };
  }
  return result;
}
