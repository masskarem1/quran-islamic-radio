import { describe, expect, it } from 'vitest';
import {
  matchesFuzzy,
  matchesMood,
  normalizeArabic,
} from '../src/utils/arabicNormalize';
import type { Station } from '../src/types/radio';

const makeStation = (overrides: Partial<Station>): Station => ({
  id: 'test-1',
  nameAr: 'إذاعة تجريبية',
  nameEn: 'Test Radio',
  descriptionAr: '',
  descriptionEn: '',
  category: 'quran',
  streamType: 'audio',
  streamUrl: 'https://example.com/live.mp3',
  ...overrides,
});

describe('arabicNormalize', () => {
  it('normalizes hamza variants, ta marbuta, alif maqsura, and diacritics', () => {
    expect(normalizeArabic('إِذَاعَةُ الْقُرْآنِ الْكَرِيمِ')).toBe(
      'اذاعه القران الكريم'
    );
    expect(normalizeArabic('  مصطفى   إسماعيل  ')).toBe('مصطفي اسماعيل');
  });

  it('matches fuzzy multi-token queries across Arabic normalization', () => {
    const title = 'إذاعة الشيخ محمود خليل الحصري — القرآن الكريم';
    expect(matchesFuzzy(title, 'محمود الحصرى')).toBe(true);
    expect(matchesFuzzy(title, 'الشيخ قرآن')).toBe(true);
    expect(matchesFuzzy(title, 'المنشاوي')).toBe(false);
  });

  it('identifies mood categories accurately', () => {
    const hussary = makeStation({
      nameAr: 'إذاعة الشيخ محمود خليل الحصري',
      nameEn: 'Sheikh Al-Hussary',
    });
    const tafsir = makeStation({
      category: 'tafsir',
      nameAr: 'تفسير القرآن',
    });

    expect(matchesMood(hussary, 'calm')).toBe(true);
    expect(matchesMood(hussary, 'egyptian')).toBe(true);
    expect(matchesMood(hussary, 'memorization')).toBe(true);
    expect(matchesMood(tafsir, 'tafsir')).toBe(true);
  });
});
