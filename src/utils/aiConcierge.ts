import type { Language, Station } from '../types/radio';
import type { DayPeriod, PrayerName, PrayerTimingsMap } from '../hooks/usePrayerTimes';
import { matchesMood, normalizeArabic, type SmartMoodId } from './arabicNormalize';

export type ConciergeAction =
  | { type: 'play_station'; station: Station }
  | { type: 'set_sleep_timer'; minutes: number | null }
  | { type: 'select_mood'; mood: SmartMoodId };

export interface ConciergeReply {
  text: string;
  stations: Station[];
  action?: ConciergeAction;
  usedCloudLlm?: boolean;
}

export interface ConciergeContext {
  stations: Station[];
  language: Language;
  activeStation: Station;
  favorites: string[];
  recentlyPlayedIds: string[];
  prayer: {
    cityName: string;
    timings: PrayerTimingsMap | null;
    nextPrayer: PrayerName | null;
    nextPrayerTime: string | null;
    countdown: string;
    currentPeriod: DayPeriod;
    isFriday: boolean;
  };
  stats: {
    todayMinutes: number;
    dailyGoalMinutes: number;
    streakDays: number;
    totalMinutes: number;
  };
}

const PLAY_INTENT_RE =
  /^(?:شغل|اسمع|افتح|ابدا|ابدأ)(?:\s|$)|(?:^|\s)(?:شغل لي|شغلي|شغلني|عايز اسمع|عاوز اسمع|اريد ان اسمع)(?:\s|$)|\b(?:play|start|listen|open|put on|tune|play me|turn on)\b/i;

const PRAYER_QUERY_RE =
  /(صلا|اذان|أذان|فجر|ظهر|عصر|مغرب|عشاء|prayer|adhan|fajr|dhuhr|asr|maghrib|isha)/i;

const STATS_QUERY_RE =
  /(احصا[ئي]|سمعت|هدفي|سلسله|وقت|stats|goal|streak|minutes|progress)/i;

const OFF_SCOPE_RE =
  /(غير اسلام|مش اسلام|ليست اسلام|بدون دين|اغاني|موسيقي|موسيقى|افلام|اخبار|رياض|non[- ]?islamic|not islamic|music|songs|secular|news|sports)/i;

const PRAYER_NAMES_AR: Record<PrayerName, string> = {
  Fajr: 'الفجر',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
};

const STOPWORDS = new Set([
  'play',
  'start',
  'listen',
  'to',
  'me',
  'some',
  'station',
  'stations',
  'channel',
  'channels',
  'radio',
  'quran',
  'the',
  'a',
  'an',
  'for',
  'please',
  'are',
  'there',
  'any',
  'non',
  'not',
  'no',
  'is',
  'do',
  'you',
  'have',
  'what',
  'can',
  'islamic',
  'about',
  'شغل',
  'اسمع',
  'افتح',
  'ابدا',
  'عايز',
  'عاوز',
  'اريد',
  'محتاج',
  'اذاعه',
  'اذاعات',
  'راديو',
  'محطه',
  'محطات',
  'من',
  'فضلك',
  'لي',
  'القران',
  'قران',
  'الكريم',
  'تلاوه',
  'تلاوة',
  'بصوت',
  'الشيخ',
  'شيخ',
  'sheikh',
  'هل',
  'يوجد',
  'في',
  'فيه',
  'غير',
  'لا',
  'ما',
  'ماذا',
  'ايه',
  'هو',
  'هي',
  'عن',
  'علي',
  'اسلاميه',
  'اسلامي',
  'دينيه',
  'ديني',
  'ممكن',
  'تقدر',
  'هنا',
]);

function scoreStationForQuery(station: Station, normQuery: string): number {
  const haystack = normalizeArabic(
    `${station.nameAr} ${station.nameEn} ${station.descriptionAr} ${station.descriptionEn} ${station.country ?? ''}`
  );
  const words = haystack.split(' ').filter(Boolean);
  let score = 0;

  const tokens = normQuery
    .split(' ')
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));

  if (tokens.length > 0 && normQuery.length >= 3 && haystack.includes(normQuery)) {
    score += 50;
  }

  for (const token of tokens) {
    if (
      words.some(
        (w) => w === token || (token.length >= 3 && w.startsWith(token))
      )
    ) {
      score += 18;
    }
  }

  // Semantic boosts
  if (/(نوم|sleep|هاد|calm|سكون|راح|relax)/.test(normQuery) && matchesMood(station, 'calm')) {
    score += 14;
  }
  if (/(مصر|egypt|قاهر|cairo|ارض الكنانه)/.test(normQuery) && matchesMood(station, 'egyptian')) {
    score += 14;
  }
  if (/(حرم|مكه|makkah|madinah|مدينه|haram|سعود)/.test(normQuery) && matchesMood(station, 'haramain')) {
    score += 14;
  }
  if (/(حفظ|مرتل|murattal|memoriz|معلم)/.test(normQuery) && matchesMood(station, 'memorization')) {
    score += 14;
  }
  if (/(مجود|تجويد|mujawwad|mojawwad)/.test(normQuery) && matchesMood(station, 'mujawwad')) {
    score += 14;
  }
  if (/(تفسير|tafsir|tafseer)/.test(normQuery) && station.category === 'tafsir') {
    score += 20;
  }
  if (/(اذكار|رقيه|سيره|adhkar|azkar|ruqyah|seerah)/.test(normQuery) && station.category === 'adhkar') {
    score += 20;
  }
  if (/(ترجم|english|french|spanish|german|urdu|indonesia|turkish|translat)/.test(normQuery) && station.category === 'translations') {
    score += 16;
  }
  if (/(حديث|فتاو|فقه|صحابه|hadith|fatwa|fiqh)/.test(normQuery) && station.category === 'islamic') {
    score += 18;
  }

  if (score > 0 && (station.source === 'maspero' || station.source === 'egypt')) {
    score += 3;
  }

  return score;
}

export function runLocalAiConcierge(
  rawPrompt: string,
  ctx: ConciergeContext
): ConciergeReply {
  const isAr = ctx.language === 'ar';
  const norm = normalizeArabic(rawPrompt);

  // 1. Sleep timer commands
  const cancelTimerRe = /(الغ|الغي|ايقاف|وقف|cancel|off|stop).*(موقت|مؤقت|timer|sleep)|(موقت|مؤقت|sleep).*(off|الغ)/i;
  if (cancelTimerRe.test(norm)) {
    return {
      text: isAr
        ? 'تم إيقاف مؤقت النوم.'
        : 'Sleep timer has been turned off.',
      stations: [],
      action: { type: 'set_sleep_timer', minutes: null },
    };
  }

  const sleepMatch = norm.match(
    /(?:موقت|مؤقت|نوم|وقف|اقفل|sleep|timer|stop|pause).*?(\d+)\s*(?:دقيق|دقائق|min|minutes|m\b|ساع|hour|h\b)?/i
  );
  if (sleepMatch) {
    let mins = Number.parseInt(sleepMatch[1], 10);
    if (/(ساع|hour|h\b)/i.test(sleepMatch[0])) {
      mins *= 60;
    }
    mins = Math.max(1, Math.min(240, mins));
    return {
      text: isAr
        ? `تم ضبط مؤقت النوم على ${mins} دقيقة مع خفض تدريجي ناعم للصوت قبل الإيقاف.`
        : `Sleep timer set for ${mins} minutes with a gentle fade-out before pausing.`,
      stations: [],
      action: { type: 'set_sleep_timer', minutes: mins },
    };
  }

  // 2. Prayer-time questions
  if (PRAYER_QUERY_RE.test(norm)) {
    const { timings, nextPrayer, nextPrayerTime, countdown, cityName } = ctx.prayer;
    if (timings && nextPrayer && nextPrayerTime) {
      const prayerLabel = isAr ? PRAYER_NAMES_AR[nextPrayer] : nextPrayer;
      const summary = isAr
        ? `مواقيت اليوم في ${cityName}: الفجر ${timings.Fajr} • الظهر ${timings.Dhuhr} • العصر ${timings.Asr} • المغرب ${timings.Maghrib} • العشاء ${timings.Isha}.\nالصلاة القادمة: ${prayerLabel} الساعة ${nextPrayerTime} (متبقي ${countdown}).`
        : `Today's prayer times in ${cityName}: Fajr ${timings.Fajr} • Dhuhr ${timings.Dhuhr} • Asr ${timings.Asr} • Maghrib ${timings.Maghrib} • Isha ${timings.Isha}.\nNext prayer: ${prayerLabel} at ${nextPrayerTime} (in ${countdown}).`;
      return {
        text: summary,
        stations: ctx.stations.slice(0, 2),
      };
    }
    return {
      text: isAr
        ? 'جاري تحميل مواقيت الصلاة لمدينتك حالياً — يمكنك التحقق من شريط المواقيت في الأعلى.'
        : 'Prayer times are still loading for your city — check the Prayer Companion bar above.',
      stations: [],
    };
  }

  // 3. Listening habit / stats questions
  if (STATS_QUERY_RE.test(norm)) {
    const { todayMinutes, dailyGoalMinutes, streakDays, totalMinutes } = ctx.stats;
    return {
      text: isAr
        ? `استمعت اليوم لمدة ${todayMinutes} دقيقة من هدفك اليومي (${dailyGoalMinutes} دقيقة). سلسلتك الحالية: ${streakDays} يوم، وإجمالي استماعك المسجل: ${totalMinutes} دقيقة.`
        : `You've listened for ${todayMinutes} minutes today toward your ${dailyGoalMinutes}-minute daily goal. Current streak: ${streakDays} days (${totalMinutes} total minutes logged).`,
      stations: [],
    };
  }

  // 4. Time-of-day / Contextual recommendation
  if (/(اقترح|توصي|مناسب|الوقت|صباح|مساء|الجمعه|recommend|suggest|now|today|friday|morning|evening|night)/i.test(norm)) {
    const { currentPeriod, isFriday } = ctx.prayer;
    let picked: Station[] = [];
    let reasonAr = '';
    let reasonEn = '';

    if (isFriday && currentPeriod === 'midday') {
      picked = ctx.stations.filter((s) => matchesMood(s, 'egyptian')).slice(0, 4);
      reasonAr = 'بمناسبة يوم الجمعة، إليك تلاوات خاشعة لكبار قراء مصر:';
      reasonEn = 'For Friday midday, here are classic Egyptian recitations:';
    } else if (currentPeriod === 'fajr_morning') {
      picked = ctx.stations
        .filter((s) => /اذكار الصباح|أذكار الصباح/i.test(s.nameAr) || matchesMood(s, 'calm'))
        .slice(0, 4);
      reasonAr = 'صباح مبارك! أنصحك بأذكار الصباح أو تلاوة هادئة لبداية يومك:';
      reasonEn = 'Blessed morning! Try Morning Adhkar or calm recitations to start your day:';
    } else if (currentPeriod === 'asr_evening') {
      picked = ctx.stations
        .filter((s) => /اذكار المساء|أذكار المساء/i.test(s.nameAr) || s.category === 'tafsir')
        .slice(0, 4);
      reasonAr = 'في هذا المساء، أنصحك بأذكار المساء أو الاستماع للتفسير:';
      reasonEn = 'For this evening, consider Evening Adhkar or Tafsir channels:';
    } else {
      picked = ctx.stations.filter((s) => matchesMood(s, 'calm')).slice(0, 4);
      reasonAr = 'في هذا الوقت الهادئ من الليل، إليك أنسب التلاوات الهادئة والسكينة:';
      reasonEn = 'For this quiet night hour, here are serene recitations:';
    }

    const shouldPlay = PLAY_INTENT_RE.test(norm) && picked.length > 0;
    return {
      text: isAr ? reasonAr : reasonEn,
      stations: picked,
      action: shouldPlay ? { type: 'play_station', station: picked[0] } : undefined,
    };
  }

  // 4.5. Off-scope / non-Islamic / music queries
  if (OFF_SCOPE_RE.test(norm)) {
    return {
      text: isAr
        ? 'لا، هذا الموقع مخصص بالكامل لإذاعات القرآن الكريم والإذاعات الإسلامية الموثوقة فقط (تلاوات، تفسير، أذكار، وترجمات معاني القرآن)، ولا يضم أي محطات موسيقية أو غير إسلامية.'
        : 'No — this app is dedicated exclusively to Holy Quran and verified Islamic radio stations (recitations, tafsir, adhkar, and translations), with no music or non-Islamic stations.',
      stations: [],
    };
  }

  // 5. Smart search & play across all 436+ stations
  const scored = ctx.stations
    .map((station) => ({
      station,
      score: scoreStationForQuery(station, norm),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((item) => item.station);

  if (scored.length > 0) {
    const shouldPlay = PLAY_INTENT_RE.test(norm);
    const first = scored[0];
    const firstName = isAr ? first.nameAr : first.nameEn;

    return {
      text: shouldPlay
        ? isAr
          ? `جاري تشغيل «${firstName}» الآن. إليك أيضاً خيارات مشابهة:`
          : `Playing "${firstName}" now. Here are related stations too:`
        : isAr
        ? `وجدت لك هذه الإذاعات المناسبة لطلبك:`
        : `Here are the best matching stations I found:`,
      stations: scored,
      action: shouldPlay ? { type: 'play_station', station: first } : undefined,
    };
  }

  // Fallback friendly guidance
  const topDefaults = ctx.stations.slice(0, 3);
  return {
    text: isAr
      ? 'لم أجد تطابقاً مباشراً، لكن يمكنك البحث باسم أي قارئ (مثل: الحصري، المنشاوي، السديس)، أو طلب «تلاوة هادئة للنوم»، أو «مواقيت الصلاة»، أو «وقف بعد 20 دقيقة».'
      : 'I didn’t find an exact match, but you can ask for any reciter (e.g., Hussary, Minshawi, Sudais), "calm for sleep", "prayer times", or "stop in 20 minutes".',
    stations: topDefaults,
  };
}

export interface ConciergeHistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

export async function askSmartConcierge(
  prompt: string,
  ctx: ConciergeContext,
  history: ConciergeHistoryMessage[] = []
): Promise<ConciergeReply> {
  const localReply = runLocalAiConcierge(prompt, ctx);
  const norm = normalizeArabic(prompt);

  // Execute deterministic local commands & live local data queries immediately without waiting for cloud LLM
  const isInstantLocalIntent =
    localReply.action?.type === 'set_sleep_timer' ||
    localReply.action?.type === 'play_station' ||
    PRAYER_QUERY_RE.test(norm) ||
    STATS_QUERY_RE.test(norm) ||
    OFF_SCOPE_RE.test(norm);

  if (isInstantLocalIntent) {
    return localReply;
  }

  // Optional /api/ai-concierge on Vercel for conversational guidance & follow-ups
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    const res = await fetch('/api/ai-concierge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        prompt,
        language: ctx.language,
        history: history.slice(-4),
        candidates: (localReply.stations.length > 0
          ? localReply.stations
          : ctx.stations.slice(0, 6)
        ).map((s) => ({
          id: s.id,
          nameAr: s.nameAr,
          nameEn: s.nameEn,
          category: s.category,
        })),
        nextPrayer: ctx.prayer.nextPrayer,
        nextPrayerTime: ctx.prayer.nextPrayerTime,
        todayMinutes: ctx.stats.todayMinutes,
      }),
    });
    window.clearTimeout(timeoutId);

    if (res.ok) {
      const data = (await res.json()) as {
        configured?: boolean;
        reply?: string;
        showStations?: boolean;
        playStationId?: string | null;
        sleepMinutes?: number | null;
      };
      if (data.configured && data.reply) {
        let resolvedAction =
          data.showStations === false && localReply.action?.type === 'play_station'
            ? undefined
            : localReply.action;

        if (!resolvedAction && data.playStationId) {
          const matchedStation = ctx.stations.find(
            (s) => s.id === data.playStationId
          );
          if (matchedStation) {
            resolvedAction = { type: 'play_station', station: matchedStation };
          }
        } else if (
          !resolvedAction &&
          typeof data.sleepMinutes === 'number' &&
          data.sleepMinutes >= 1 &&
          data.sleepMinutes <= 240
        ) {
          resolvedAction = {
            type: 'set_sleep_timer',
            minutes: Math.round(data.sleepMinutes),
          };
        }

        const resolvedStations =
          data.showStations === false
            ? resolvedAction?.type === 'play_station'
              ? [resolvedAction.station]
              : []
            : resolvedAction?.type === 'play_station' &&
              !localReply.stations.some((s) => s.id === resolvedAction.station.id)
            ? [resolvedAction.station, ...localReply.stations].slice(0, 4)
            : localReply.stations;

        return {
          ...localReply,
          text: data.reply,
          stations: resolvedStations,
          action: resolvedAction,
          usedCloudLlm: true,
        };
      }
    }
  } catch {
    // Silent fallback to instant local AI engine
  }

  return localReply;
}
