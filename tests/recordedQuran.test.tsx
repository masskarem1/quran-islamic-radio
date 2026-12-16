import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QURAN_SURAHS } from '../src/data/recordedQuran';
import { RecordedQuranSection } from '../src/components/RecordedQuranSection';
import { TRANSLATIONS } from '../src/i18n/translations';
import {
  createRecordedQuranStation,
  getAvailableRecitationsForSelection,
  getAvailableRecitersForSurah,
  getQuranAudioUrl,
  parseQuranRecitation,
  parseMp3QuranReciters,
} from '../src/services/recordedQuran';

describe('recorded Quran recitations', () => {
  it('contains the 114 surahs in mushaf order', () => {
    expect(QURAN_SURAHS).toHaveLength(114);
    expect(QURAN_SURAHS.map((surah) => surah.number)).toEqual(
      Array.from({ length: 114 }, (_, index) => index + 1)
    );
    expect(new Set(QURAN_SURAHS.map((surah) => surah.nameEn)).size).toBe(114);
  });

  it('parses reciters and only exposes secure recordings with available surahs', () => {
    const voices = parseMp3QuranReciters(
      {
        reciters: [
          {
            id: 14,
            name: 'قارئ تجريبي',
            moshaf: [
              {
                id: 37,
                name: 'حفص عن عاصم - المصحف المرتل',
                server: 'https://server13.mp3quran.net/husr',
                surah_list: '1,18,114,0,999',
              },
              {
                id: 38,
                name: 'رابط غير آمن',
                server: 'http://example.test/audio/',
                surah_list: '1,2',
              },
            ],
          },
        ],
      },
      {
        reciters: [
          {
            id: 14,
            name: 'Test Reciter',
            moshaf: [{ id: 37, name: "Hafs A'n Assem - Murattal" }],
          },
        ],
      }
    );

    expect(voices).toHaveLength(1);
    expect(voices[0].nameEn).toBe('Test Reciter');
    expect(voices[0].reciterId).toBe('14');
    expect(voices[0].qiraahId).toBe('asim');
    expect(voices[0].riwayahNameEn).toBe('Hafs an Asim');
    expect(voices[0].styleId).toBe('murattal');
    expect(voices[0].server).toBe('https://server13.mp3quran.net/husr/');
    expect(voices[0].surahNumbers).toEqual([1, 18, 114]);

    const kahf = createRecordedQuranStation(QURAN_SURAHS[17], voices[0]);
    expect(kahf.streamUrl).toBe('https://server13.mp3quran.net/husr/018.mp3');
    expect(kahf.id).toContain('recorded-quran-');
    expect(kahf.descriptionEn).toContain('Asim reading');
    expect(kahf.descriptionEn).toContain('Murattal');
    expect(getQuranAudioUrl(voices[0].server, 1)).toBe(
      'https://server13.mp3quran.net/husr/001.mp3'
    );
    expect(() => getQuranAudioUrl(voices[0].server, 115)).toThrow(RangeError);
  });

  it('normalizes moshaf styles into the ten canonical qiraat', () => {
    const cases = [
      ['قالون عن نافع - مرتل', "Qalun an Nafi' - Murattal", 'nafi', 'murattal'],
      ['قنبل عن ابن كثير', 'Qunbul an Ibn Kathir', 'ibn-kathir', 'other'],
      ['السوسي عن أبي عمرو', 'Al-Susi an Abu Amr', 'abu-amr', 'other'],
      ['هشام عن ابن عامر', 'Hisham an Ibn Amir', 'ibn-amir', 'other'],
      ['حفص عن عاصم - مجود', 'Hafs an Asim - Mujawwad', 'asim', 'mujawwad'],
      ['خلاد عن حمزة', 'Khallad an Hamzah', 'hamzah', 'other'],
      ['الدوري عن الكسائي', 'Al-Duri an Al-Kisai', 'al-kisai', 'other'],
      ['ابن وردان عن أبي جعفر', 'Ibn Wardan an Abu Jafar', 'abu-jafar', 'other'],
      ['روح عن يعقوب', 'Rawh an Yaqoub', 'yaqub', 'other'],
      ['إدريس عن خلف العاشر', 'Idris an Khalaf al-Ashir', 'khalaf-al-ashir', 'other'],
    ] as const;

    for (const [nameAr, nameEn, qiraahId, styleId] of cases) {
      const parsed = parseQuranRecitation(nameAr, nameEn);
      expect(parsed?.qiraahId).toBe(qiraahId);
      expect(parsed?.styleId).toBe(styleId);
    }
    expect(new Set(cases.map(([, , qiraahId]) => qiraahId)).size).toBe(10);
    expect(
      parseQuranRecitation('حفص عن عاصم - معلم', 'Hafs an Asim - Muallim')?.styleId
    ).toBe('muallim');
    expect(parseQuranRecitation('رواية قالون', 'Qalun')?.qiraahId).toBe('nafi');
    expect(parseQuranRecitation('رواية إسحاق', 'Ishaq')?.qiraahId).toBe(
      'khalaf-al-ashir'
    );

    expect(parseQuranRecitation('المصحف المجود', 'Mujawwad')).toBeNull();
  });

  it('filters reciters by surah and exposes all distinct recitations or defaults single ones', () => {
    const voices = parseMp3QuranReciters(
      {
        reciters: [
          {
            id: 14,
            name: 'قارئ أول',
            moshaf: [
              {
                id: 37,
                name: 'حفص عن عاصم - المصحف المجود',
                server: 'https://audio.example/first-mujawwad',
                surah_list: '1,2',
              },
              {
                id: 38,
                name: 'حفص عن عاصم - المصحف المرتل',
                server: 'https://audio.example/first-murattal',
                surah_list: '1',
              },
              {
                id: 39,
                name: 'ورش عن نافع - مرتل',
                server: 'https://audio.example/first-warsh',
                surah_list: '2',
              },
            ],
          },
          {
            id: 15,
            name: 'قارئ ثان',
            moshaf: [
              {
                id: 40,
                name: 'قالون عن نافع - مرتل',
                server: 'https://audio.example/second-qalun',
                surah_list: '1',
              },
            ],
          },
        ],
      },
      null
    );

    expect(getAvailableRecitersForSurah(voices, 1).map(({ id }) => id)).toEqual([
      '14',
      '15',
    ]);
    expect(getAvailableRecitersForSurah(voices, 2).map(({ id }) => id)).toEqual([
      '14',
    ]);

    // Reciter 14 has TWO recitations for Surah 1 (Hafs Murattal + Hafs Mujawwad), ordered Murattal first
    const surah1Recitations = getAvailableRecitationsForSelection(voices, '14', 1);
    expect(surah1Recitations).toHaveLength(2);
    expect(surah1Recitations.map((r) => r.voice.styleId)).toEqual([
      'murattal',
      'mujawwad',
    ]);

    // Reciter 14 across all Surahs (Reciter First) has THREE distinct recitations
    const allRecitations14 = getAvailableRecitationsForSelection(voices, '14');
    expect(allRecitations14).toHaveLength(3);

    // Reciter 15 has only ONE recitation -> default auto-selected
    const recitations15 = getAvailableRecitationsForSelection(voices, '15', 1);
    expect(recitations15).toHaveLength(1);
    expect(recitations15[0].qiraahId).toBe('nafi');
  });

  it('renders dual selection order controls, Surah cards, and single-recitation default note', () => {
    const markup = renderToStaticMarkup(
      <RecordedQuranSection
        t={TRANSLATIONS.en}
        language="en"
        activeStationId=""
        status="idle"
        onSelectRecording={() => {}}
      />
    );

    expect(markup).toContain('Recorded Quran Recitations');
    expect(markup).toContain('Reciter First');
    expect(markup).toContain('Surah First');
    expect(markup).toContain('Single recitation available');
    expect(markup).toContain('Al-Fatihah');
    expect(markup).toContain('An-Nas');
    expect(markup).toContain('https://surahquran.com/qura.html');
    expect(markup).toContain('Mishary Rashid Alafasy');

    const arabicMarkup = renderToStaticMarkup(
      <RecordedQuranSection
        t={TRANSLATIONS.ar}
        language="ar"
        activeStationId=""
        status="idle"
        onSelectRecording={() => {}}
      />
    );
    expect(arabicMarkup).toContain('dir=\"rtl\"');
    expect(arabicMarkup).toContain('القارئ أولاً');
    expect(arabicMarkup).toContain('السورة أولاً');
    expect(arabicMarkup).toContain('سورة الفاتحة');
    expect(arabicMarkup).toContain('سورة الناس');
  });
});
