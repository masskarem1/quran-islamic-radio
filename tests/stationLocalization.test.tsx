import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { WelcomeHub } from '../src/components/WelcomeHub';
import { TRANSLATIONS } from '../src/i18n/translations';
import {
  localizeStationPair,
  toArabicStationName,
  toEnglishStationName,
} from '../src/utils/stationLocalization';

describe('bilingual station localization', () => {
  it('corrects the Minshawi name typo without changing the station title', () => {
    const variants = [
      'تِلَاوَاتُ الْقُرْآنِ الْكَرِيمِ بِصَوْتِ الشَّيْخِ محمد سيدديق أل-محمد صديق المنشاوي',
      'تِلَاوَاتُ الْقُرْآنِ الْكَرِيمِ بِصَوْتِ الشَّيْخِ محمد سيدديق محمد صديق المنشاوي',
      'تِلَاوَاتُ الْقُرْآنِ الْكَرِيمِ بِصَوْتِ الشَّيْخِ محمد سديق المنشاوي',
    ];
    for (const variant of variants) {
      expect(localizeStationPair(variant, 'Quran recitation').nameAr).toBe(
        'تِلَاوَاتُ الْقُرْآنِ الْكَرِيمِ بِصَوْتِ الشَّيْخِ محمد صديق المنشاوي'
      );
    }
  });

  it('converts English-only station names cleanly into Arabic', () => {
    const res = localizeStationPair('Holy Quran Radio', 'Holy Quran Radio');
    expect(res.nameAr).not.toMatch(/[A-Za-z]/);
    expect(res.nameAr).toBe('إِذَاعَةُ الْقُرْآنِ الْكَرِيمِ');
    expect(res.nameEn).toBe('Holy Quran Radio');

    const dosariAr = toArabicStationName('Sheikh Yasser Al-Dosari Radio');
    expect(dosariAr).not.toMatch(/[A-Za-z]/);
    expect(dosariAr).toContain('ياسر الدوسري');
  });

  it('uses authentic classical Arabic titles with tashkeel for Hadith & Islamic books', () => {
    const cases: Array<[string, string]> = [
      ['Sahih al-Bukhari 1 - 30', 'صَحِيحُ الْبُخَارِيِّ 1 - 30'],
      ['Sahih Muslim 16 - 34', 'صَحِيحُ مُسْلِمٍ 16 - 34'],
      ['Sunan Abu Dawud 1 - 9', 'سُنَنُ أَبِي دَاوُدَ 1 - 9'],
      ['Sunan an-Nasa`i 1-17', 'سُنَنُ النَّسَائِيِّ 1-17'],
      ['Sunan Ibn Majah 1-18', 'سُنَنُ ابْنِ مَاجَهْ 1-18'],
      ["Jami' at-Tirmidhi 1 - 31", 'جَامِعُ التِّرْمِذِيِّ 1 - 31'],
      ['Riyad as-Salihin', 'رِيَاضُ الصَّالِحِينَ'],
      ['40 Hadith Of An Nawawi', 'الأَرْبَعُونَ النَّوَوِيَّةُ'],
      ['Muwatta Imam Malik', 'مُوَطَّأُ الإِمَامِ مَالِكٍ'],
    ];

    for (const [input, expectedAr] of cases) {
      const localized = localizeStationPair(input, input);
      expect(localized.nameAr).toBe(expectedAr);
      expect(localized.nameAr).not.toMatch(/[A-Za-z]/);
      expect(localized.nameEn).not.toMatch(/[\u0600-\u06FF]/);
    }
  });

  it('extracts parenthesized and mixed inline bilingual station names cleanly', () => {
    const omni = localizeStationPair(
      'OmniRadio - Sheikh Abdulbasit Abdulsamad (الشيخ عبد الباسط عبد الصمد)',
      'OmniRadio - Sheikh Abdulbasit Abdulsamad (الشيخ عبد الباسط عبد الصمد)'
    );
    expect(omni.nameAr).toBe('الشيخ عبد الباسط عبد الصمد');
    expect(omni.nameEn).toBe('Sheikh Abdulbasit Abdulsamad');

    const dual = localizeStationPair(
      'Quran Radio راديو القرآن - Saud Al-Shuraim سعود الشريم',
      'Quran Radio راديو القرآن - Saud Al-Shuraim سعود الشريم'
    );
    expect(dual.nameAr).not.toMatch(/[A-Za-z]/);
    expect(dual.nameAr).toContain('سعود الشريم');
    expect(dual.nameEn).not.toMatch(/[\u0600-\u06FF]/);
    expect(dual.nameEn).toContain('Saud Al-Shuraim');
  });

  it('converts Arabic-only station names cleanly into English', () => {
    const res = localizeStationPair(
      'إذاعة الشيخ عبد الرحمن السديس',
      'إذاعة الشيخ عبد الرحمن السديس'
    );
    expect(res.nameAr).toBe('إذاعة الشيخ عبد الرحمن السديس');
    expect(res.nameEn).not.toMatch(/[\u0600-\u06FF]/);
    expect(res.nameEn).toContain('Al-Sudais');

    const baqarahEn = toEnglishStationName('إذاعة سورة البقرة');
    expect(baqarahEn).not.toMatch(/[\u0600-\u06FF]/);
    expect(baqarahEn).toContain('Al-Baqarah');

    expect(toEnglishStationName('رياض الصالحين')).toBe('Riyad As-Salihin');
    expect(toEnglishStationName('الشمائل المحمدية')).toBe("Al-Shama'il Al-Muhammadiyyah");
  });

  it('strips decorative asterisks, repeated hyphens, and ornaments from station names', () => {
    const prophets = localizeStationPair('***قصص الأنبياء***', 'Stories of the Prophets');
    expect(prophets.nameAr).toBe('قصص الأنبياء');
    expect(prophets.nameEn).toBe('Stories of the Prophets');

    const amazing = localizeStationPair(
      'تراتيل قصيرة متميزة-',
      '---Amazing short Recitations---'
    );
    expect(amazing.nameAr).toBe('تراتيل قصيرة متميزة');
    expect(amazing.nameEn).toBe('Amazing short Recitations');

    const ornamented = localizeStationPair('۞ إذاعة القرآن ۞', '۞ إذاعة القرآن ۞');
    expect(ornamented.nameAr).toBe('إذاعة القرآن');
    expect(ornamented.nameEn).toBe('Quran Radio');
  });

  it('renders WelcomeHub with both prominent gateway cards in Arabic and English', () => {
    const arHtml = renderToStaticMarkup(
      <WelcomeHub
        t={TRANSLATIONS.ar}
        language="ar"
        stationCount={437}
        onEnterRadio={() => {}}
        onEnterRecorded={() => {}}
        onOpenAdhkar={() => {}}
        onOpenReminders={() => {}}
        onOpenAi={() => {}}
      />
    );
    expect(arHtml).toContain('المحطات الإذاعية');
    expect(arHtml).toContain('تلاوات قرآنية مسجلة');
    expect(arHtml).toContain('أكثر من 437 إذاعة مباشرة');

    const enHtml = renderToStaticMarkup(
      <WelcomeHub
        t={TRANSLATIONS.en}
        language="en"
        stationCount={437}
        onEnterRadio={() => {}}
        onEnterRecorded={() => {}}
        onOpenAdhkar={() => {}}
        onOpenReminders={() => {}}
        onOpenAi={() => {}}
      />
    );
    expect(enHtml).toContain('Live Radio Stations');
    expect(enHtml).toContain('Recorded Quran Recitations');
    expect(enHtml).toContain('437+ Live Stations');
  });
});
