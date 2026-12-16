import type { Station } from '../types/radio';

export type SmartMoodId =
  | 'calm'
  | 'egyptian'
  | 'haramain'
  | 'memorization'
  | 'mujawwad'
  | 'tafsir';

export function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // diacritics & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesFuzzy(haystack: string, query: string): boolean {
  const normQuery = normalizeArabic(query);
  if (!normQuery) return true;

  const normHaystack = normalizeArabic(haystack);
  const tokens = normQuery.split(' ').filter(Boolean);
  return tokens.every((token) => normHaystack.includes(token));
}

const MOOD_PATTERNS: Record<SmartMoodId, RegExp> = {
  calm: /حصري|hussary|منشاوي|minshawi|بنا|banna|تلاوات خاشع|خاشع|calm|هاد|hudhaifi|حذيفي|أيوب|ayyub|جبريل|jibreel/i,
  egyptian: /القاهره|cairo|مصر|egypt|عبدالباسط|عبد الباسط|abdulbasit|حصري|hussary|منشاوي|minshawi|مصطفي اسماعيل|mustafa ismail|طبلاوي|tablawi|بنا|banna|نعينع|nauina|رفعت|refaat|شعراوي|sha'rawi/i,
  haramain: /مكه|makkah|حرم|haram|سديس|sudais|شريم|shuraim|ماهر المعيقلي|maher|حذيفي|hudhaifi|huthaifi|دوسري|dosari|جهني|juhany|عجمي|ajmy|غامدي|ghamdi|سعود|saudi/i,
  memorization: /مرتل|murattal|حفظ|تعليم|تحفيظ|حصري|hussary|معلم|muallim|مصحف معلم|قصر المنفصل/i,
  mujawwad: /مجود|mujawwad|mojawwad|تجويد|عبدالباسط|عبد الباسط|مصطفي اسماعيل|منشاوي|طبلاوي|بنا/i,
  tafsir: /تفسير|tafsir|tafseer|سيره|seerah|أذكار|اذكار|adhkar|azkar|رقيه|ruqyah|حديث|hadith|بخاري|مسلم|فتاو|fatwa/i,
};

export function matchesMood(station: Station, mood: SmartMoodId): boolean {
  if (mood === 'tafsir') {
    if (
      station.category === 'tafsir' ||
      station.category === 'adhkar' ||
      station.category === 'islamic'
    ) {
      return true;
    }
  }
  const combined = normalizeArabic(
    `${station.nameAr} ${station.nameEn} ${station.descriptionAr} ${station.descriptionEn} ${station.country ?? ''}`
  );
  return MOOD_PATTERNS[mood].test(combined);
}
