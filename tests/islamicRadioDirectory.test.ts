import { describe, expect, it } from 'vitest';
import {
  classifyIslamicCategory,
  isVerifiedIslamicRadioBrowserEntry,
  normalizeStreamUrl,
} from '../src/services/islamicRadioDirectory';

describe('SurahQuran station discovery categories', () => {
  it('places Quran, English Quran, regional Coran, reciters, and Baqarah in Quran', () => {
    for (const [nameAr, nameEn] of [
      ['إذاعة القرآن الكريم', 'Quran Radio English'],
      ['إذاعة الجزائرية القرآن الكريم', 'Radio Coran Algeria'],
      ['إذاعة الشيخ عبد الباسط', 'Abdulbasit'],
      ['إذاعة الشيخ السديس', 'Sudais'],
      ['إذاعة الشيخ السديس', ''],
      ['إذاعة الشيخ ياسر الدوسري', ''],
      ['إذاعة الشيخ مشاري العفاسي', ''],
      ['إذاعة الشيخ عبدالباسط', ''],
      ['إذاعة سورة البقرة', 'Surah Baqarah'],
    ]) {
      expect(classifyIslamicCategory(nameAr, nameEn)).toBe('quran');
    }
  });

  it('places Sunnah, Ruqyah, and Tafsir stations in their matching categories', () => {
    expect(classifyIslamicCategory('إذاعة السنة النبوية', 'Sunnah Radio')).toBe(
      'islamic'
    );
    expect(classifyIslamicCategory('إذاعة الرقية الشرعية', 'Ruqyah Radio')).toBe(
      'adhkar'
    );
    expect(
      classifyIslamicCategory('تفسير القرآن الكريم', 'Quran Tafsir')
    ).toBe('tafsir');
  });

  it('keeps Quran recitation & Qiraat stations in Quran even when RadioBrowser tags include sunnah/hadith', () => {
    const noisyTags = 'arabic,hadith,islam,islamic,quran,religion,sunnah';

    expect(
      classifyIslamicCategory(
        'قِرَاءَةُ قَالُونَ عَنْ نَافِعٍ بِصَوْتِ أحمد خضر الطرابلسي',
        'Reading of Qalun from Nafi by Ahmad Khidr Al-Tarabulsi',
        noisyTags
      )
    ).toBe('quran');

    expect(
      classifyIslamicCategory(
        'تِلَاوَاتُ الْقُرْآنِ الْكَرِيمِ بِصَوْتِ الشَّيْخِ أحمد بن علي العجمي',
        "Quran Recitation by Sheikh Ahmad al-'Ajmi",
        noisyTags
      )
    ).toBe('quran');

    expect(
      classifyIslamicCategory(
        'تِلَاوَاتُ الْقُرْآنِ الْكَرِيمِ بِصَوْتِ الشَّيْخِ عبد العزيز الأحمد',
        'Quran Recitation by Sheikh Abdul-Aziz Al-Ahmad',
        noisyTags
      )
    ).toBe('quran');

    // Genuine Hadith book stations still stay in Islamic
    expect(
      classifyIslamicCategory('صَحِيحُ الْبُخَارِيِّ 1 - 30', 'Sahih al-Bukhari 1 - 30', noisyTags)
    ).toBe('islamic');
    expect(
      classifyIslamicCategory('سُنَنُ أَبِي دَاوُدَ 1 - 9', 'Sunan Abu Dawud 1 - 9', noisyTags)
    ).toBe('islamic');
  });

  it('accepts the source station names during RadioBrowser filtering', () => {
    expect(
      isVerifiedIslamicRadioBrowserEntry(
        'Sunnah Radio Madinah',
        'sunnah',
        '',
        'https://streams.example/sunnah'
      )
    ).toBe(true);
    expect(
      isVerifiedIslamicRadioBrowserEntry(
        'Surah Baqarah',
        'quran',
        '',
        'https://streams.example/baqarah'
      )
    ).toBe(true);
    expect(
      isVerifiedIslamicRadioBrowserEntry(
        'إذاعة الشيخ ياسر الدوسري',
        '',
        '',
        'https://streams.example/dosari'
      )
    ).toBe(true);
    for (const reciterStation of [
      'إذاعة الشيخ عبدالرحمن السديس',
      'إذاعة الشيخ مشاري العفاسي',
      'إذاعة الشيخ عبدالباسط',
    ]) {
      expect(
        isVerifiedIslamicRadioBrowserEntry(
          reciterStation,
          '',
          '',
          'https://streams.example/reciter'
        )
      ).toBe(true);
    }
    expect(
      isVerifiedIslamicRadioBrowserEntry(
        'Top 40 Music',
        'pop',
        '',
        'https://streams.example/music'
      )
    ).toBe(false);
  });

  it('normalizes tokenized stream URLs to avoid adding the same stream twice', () => {
    expect(
      normalizeStreamUrl('https://stream.example/quran/?token=temporary')
    ).toBe(normalizeStreamUrl('http://stream.example/quran'));
  });
});
