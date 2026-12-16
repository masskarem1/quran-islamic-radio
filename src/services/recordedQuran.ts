import type { QuranSurah } from '../data/recordedQuran';
import type { Station } from '../types/radio';
import { localizeStationPair } from '../utils/stationLocalization';

const RECITERS_API = 'https://mp3quran.net/api/v3/reciters';
const OLD_CACHE_KEYS = [
  'quran_recorded_reciters_v2',
  'quran_recorded_reciters_v3',
];
const CACHE_KEY = 'quran_recorded_reciters_v4';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 10000;

export const QURAN_QIRAAT = [
  { id: 'nafi', nameAr: 'نافع', nameEn: "Nafi'" },
  { id: 'ibn-kathir', nameAr: 'ابن كثير', nameEn: 'Ibn Kathir' },
  { id: 'abu-amr', nameAr: 'أبو عمرو', nameEn: 'Abu Amr' },
  { id: 'ibn-amir', nameAr: 'ابن عامر', nameEn: 'Ibn Amir' },
  { id: 'asim', nameAr: 'عاصم', nameEn: 'Asim' },
  { id: 'hamzah', nameAr: 'حمزة', nameEn: 'Hamzah' },
  { id: 'al-kisai', nameAr: 'الكسائي', nameEn: "Al-Kisa'i" },
  { id: 'abu-jafar', nameAr: 'أبو جعفر', nameEn: "Abu Ja'far" },
  { id: 'yaqub', nameAr: 'يعقوب', nameEn: "Ya'qub" },
  { id: 'khalaf-al-ashir', nameAr: 'خلف العاشر', nameEn: 'Khalaf al-Ashir' },
] as const;

export type QuranQiraahId = (typeof QURAN_QIRAAT)[number]['id'];
export type QuranRecordingStyle =
  | 'murattal'
  | 'mujawwad'
  | 'muallim'
  | 'featured'
  | 'archival'
  | 'other';

export interface QuranVoice {
  id: string;
  reciterId: string;
  nameAr: string;
  nameEn: string;
  qiraahId: QuranQiraahId;
  qiraahNameAr: string;
  qiraahNameEn: string;
  riwayahNameAr: string;
  riwayahNameEn: string;
  styleId: QuranRecordingStyle;
  styleNameAr: string;
  styleNameEn: string;
  server: string;
  surahNumbers: number[];
}

interface ApiMoshaf {
  id: number;
  name?: string;
  server?: string;
  surah_list?: string | number[];
}

interface ApiReciter {
  id: number;
  name?: string;
  moshaf?: ApiMoshaf[];
}

interface ReciterCache {
  fetchedAt: number;
  voices: QuranVoice[];
}

export const FALLBACK_QURAN_VOICE: QuranVoice = {
  id: 'alafasy-fallback',
  reciterId: 'alafasy-fallback',
  nameAr: 'مشاري راشد العفاسي',
  nameEn: 'Mishary Rashid Alafasy',
  qiraahId: 'asim',
  qiraahNameAr: 'عاصم',
  qiraahNameEn: 'Asim',
  riwayahNameAr: 'حفص عن عاصم',
  riwayahNameEn: 'Hafs an Asim',
  styleId: 'murattal',
  styleNameAr: 'مرتل',
  styleNameEn: 'Murattal',
  server: 'https://server8.mp3quran.net/afs/',
  surahNumbers: Array.from({ length: 114 }, (_, index) => index + 1),
};

export interface ParsedQuranRecitation {
  qiraahId: QuranQiraahId;
  qiraahNameAr: string;
  qiraahNameEn: string;
  riwayahNameAr: string;
  riwayahNameEn: string;
  styleId: QuranRecordingStyle;
  styleNameAr: string;
  styleNameEn: string;
}

export interface QuranReciterOption {
  id: string;
  nameAr: string;
  nameEn: string;
  qiraahCount: number;
  recitationCount: number;
  surahCount: number;
}

export interface QuranRecitationOption extends ParsedQuranRecitation {
  id: string;
  labelAr: string;
  labelEn: string;
  voice: QuranVoice;
}

function normalizeEditionName(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .toLocaleLowerCase();
}

function getQiraah(
  nameAr: string,
  nameEn: string
): (typeof QURAN_QIRAAT)[number] | undefined {
  const text = normalizeEditionName(`${nameAr} ${nameEn}`);
  const has = (pattern: RegExp) => pattern.test(text);

  // Khalaf is a narrator of Hamzah unless the edition explicitly says
  // Khalaf al-Ashir, which is the tenth canonical qira'ah.
  if (
    has(/khalaf[\s'-]*(?:al[\s'-]*)?ashir|خلف\s*العاشر|ishaq|اسحاق|idris|ادريس/)
  ) {
    return QURAN_QIRAAT[9];
  }
  if (
    has(/(?:al[\s'-]*)?kisa.?i|الكسائي|ابو\s*الحارث|abu[\s'-]*(?:al[\s'-]*)?harith/)
  ) {
    return QURAN_QIRAAT[6];
  }
  if (
    has(/(?:abu|abi)[\s'-]*(?:al[\s'-]*)?jaf(?:a|aa)r|ابو\s*جعفر|ابن\s*وردان|ابن\s*جماز|ibn[\s'-]*(?:wardan|jammaz)/)
  ) {
    return QURAN_QIRAAT[7];
  }
  if (
    has(/ya.?qub|يعقوب|ruways|رُ?ويس|rawh|رَوْح/)
  ) {
    return QURAN_QIRAAT[8];
  }
  if (
    has(/ibn[\s'-]*kathir|ابن\s*كثير|al[\s'-]*bazzi|bazzi|البزي|qunbul|قنبل/)
  ) {
    return QURAN_QIRAAT[1];
  }
  if (
    has(/ibn[\s'-]*amir|ابن\s*عامر|hisham|هشام|ibn[\s'-]*dhakwan|ابن\s*ذكوان/)
  ) {
    return QURAN_QIRAAT[3];
  }
  if (
    has(/nafi|نافع|warsh|ورش|qal(?:un|oon|oun)|قالون/)
  ) {
    return QURAN_QIRAAT[0];
  }
  if (
    has(/abu[\s'-]*amr|abi[\s'-]*amr|ابو\s*عمرو|ابو\s*عمر|al[\s'-]*susi|susi|السوسي|al[\s'-]*duri|duri|الدوري/)
  ) {
    return QURAN_QIRAAT[2];
  }
  if (
    has(/hamzah|hamza|حمزة|khallad|خلاد|khalaf|خلف/)
  ) {
    return QURAN_QIRAAT[5];
  }
  if (
    has(/asim|aasim|عاصم|hafs|حفص|shu.?bah|شعبة/)
  ) {
    return QURAN_QIRAAT[4];
  }
  return undefined;
}

function getRiwayahName(
  qiraahId: QuranQiraahId,
  nameAr: string,
  nameEn: string
): { nameAr: string; nameEn: string } {
  const text = normalizeEditionName(`${nameAr} ${nameEn}`);
  const has = (pattern: RegExp) => pattern.test(text);
  const names: Record<string, { nameAr: string; nameEn: string }> = {
    hafs: { nameAr: 'حفص عن عاصم', nameEn: 'Hafs an Asim' },
    shubah: { nameAr: 'شعبة عن عاصم', nameEn: "Shu'bah an Asim" },
    warsh: { nameAr: 'ورش عن نافع', nameEn: "Warsh an Nafi'" },
    qalun: { nameAr: 'قالون عن نافع', nameEn: "Qalun an Nafi'" },
    bazzi: { nameAr: 'البزي عن ابن كثير', nameEn: 'Al-Bazzi an Ibn Kathir' },
    qunbul: { nameAr: 'قنبل عن ابن كثير', nameEn: 'Qunbul an Ibn Kathir' },
    duriAmr: { nameAr: 'الدوري عن أبي عمرو', nameEn: 'Al-Duri an Abu Amr' },
    susi: { nameAr: 'السوسي عن أبي عمرو', nameEn: 'Al-Susi an Abu Amr' },
    hisham: { nameAr: 'هشام عن ابن عامر', nameEn: 'Hisham an Ibn Amir' },
    dhakwan: { nameAr: 'ابن ذكوان عن ابن عامر', nameEn: 'Ibn Dhakwan an Ibn Amir' },
    khalaf: { nameAr: 'خلف عن حمزة', nameEn: 'Khalaf an Hamzah' },
    khallad: { nameAr: 'خلاد عن حمزة', nameEn: 'Khallad an Hamzah' },
    harith: { nameAr: 'أبو الحارث عن الكسائي', nameEn: 'Abu al-Harith an Al-Kisai' },
    duriKisai: { nameAr: 'الدوري عن الكسائي', nameEn: 'Al-Duri an Al-Kisai' },
    warden: { nameAr: 'ابن وردان عن أبي جعفر', nameEn: 'Ibn Wardan an Abu Jafar' },
    jammaz: { nameAr: 'ابن جماز عن أبي جعفر', nameEn: 'Ibn Jammaz an Abu Jafar' },
    ruways: { nameAr: 'رويس عن يعقوب', nameEn: 'Ruways an Yaqoub' },
    rawh: { nameAr: 'روح عن يعقوب', nameEn: 'Rawh an Yaqoub' },
    ishaq: { nameAr: 'إسحاق عن خلف العاشر', nameEn: 'Ishaq an Khalaf al-Ashir' },
    idris: { nameAr: 'إدريس عن خلف العاشر', nameEn: 'Idris an Khalaf al-Ashir' },
  };

  if (has(/hafs|حفص/)) return names.hafs;
  if (has(/shu.?bah|شعبة/)) return names.shubah;
  if (has(/warsh|ورش/)) return names.warsh;
  if (has(/qal(?:un|oon|oun)|قالون/)) return names.qalun;
  if (has(/bazzi|البزي/)) return names.bazzi;
  if (has(/qunbul|قنبل/)) return names.qunbul;
  if (qiraahId === 'al-kisai' && has(/duri|الدوري/)) return names.duriKisai;
  if (has(/duri|الدوري/)) return names.duriAmr;
  if (has(/susi|السوسي/)) return names.susi;
  if (has(/hisham|هشام/)) return names.hisham;
  if (has(/dhakwan|ذكوان/)) return names.dhakwan;
  if (qiraahId === 'hamzah' && has(/khalaf|خلف/)) return names.khalaf;
  if (has(/khallad|خلاد/)) return names.khallad;
  if (has(/harith|الحارث/)) return names.harith;
  if (has(/wardan|وردان/)) return names.warden;
  if (has(/jammaz|جماز/)) return names.jammaz;
  if (has(/ruways|رويس/)) return names.ruways;
  if (has(/rawh|روح/)) return names.rawh;
  if (has(/ishaq|اسحاق|إسحاق/)) return names.ishaq;
  if (has(/idris|ادريس|إدريس/)) return names.idris;

  const qiraah = QURAN_QIRAAT.find((item) => item.id === qiraahId)!;
  return { nameAr: qiraah.nameAr, nameEn: qiraah.nameEn };
}

function getStyle(nameAr: string, nameEn: string): {
  id: QuranRecordingStyle;
  nameAr: string;
  nameEn: string;
} {
  const text = normalizeEditionName(`${nameAr} ${nameEn}`);
  if (/murattal|مرتل/.test(text)) {
    return { id: 'murattal', nameAr: 'مرتل', nameEn: 'Murattal' };
  }
  if (/mujawwad|mojawwad|مجود/.test(text)) {
    return { id: 'mujawwad', nameAr: 'مجود', nameEn: 'Mujawwad' };
  }
  if (/muallim|moallim|معلم/.test(text)) {
    return { id: 'muallim', nameAr: 'معلم', nameEn: 'Muallim' };
  }
  if (/featured|مميز/.test(text)) {
    return { id: 'featured', nameAr: 'مميز', nameEn: 'Featured' };
  }
  if (/archival|تراثي|تسجيل\s+عام|1387|1967/.test(text)) {
    const yearMatch = nameAr.match(/(\d{3,4})\s*هـ/);
    return yearMatch
      ? {
          id: 'archival',
          nameAr: `تسجيل ${yearMatch[1]} هـ`,
          nameEn: 'Archival',
        }
      : { id: 'archival', nameAr: 'تراثي', nameEn: 'Archival' };
  }
  return { id: 'other', nameAr: '', nameEn: '' };
}

export function parseQuranRecitation(
  nameAr: string,
  nameEn: string
): ParsedQuranRecitation | null {
  const qiraah = getQiraah(nameAr, nameEn);
  if (!qiraah) return null;
  const riwayah = getRiwayahName(qiraah.id, nameAr, nameEn);
  const style = getStyle(nameAr, nameEn);
  return {
    qiraahId: qiraah.id,
    qiraahNameAr: qiraah.nameAr,
    qiraahNameEn: qiraah.nameEn,
    riwayahNameAr: riwayah.nameAr,
    riwayahNameEn: riwayah.nameEn,
    styleId: style.id,
    styleNameAr: style.nameAr,
    styleNameEn: style.nameEn,
  };
}

const STYLE_PREFERENCE: Record<QuranRecordingStyle, number> = {
  murattal: 0,
  mujawwad: 1,
  muallim: 2,
  featured: 3,
  archival: 4,
  other: 5,
};

const QIRAAH_ORDER = new Map<QuranQiraahId, number>(
  QURAN_QIRAAT.map((qiraah, index) => [qiraah.id, index])
);

function buildRecitationOption(voice: QuranVoice): QuranRecitationOption {
  const labelAr = [voice.riwayahNameAr, voice.styleNameAr].filter(Boolean).join(' · ');
  const labelEn = [voice.riwayahNameEn, voice.styleNameEn].filter(Boolean).join(' · ');
  return {
    id: voice.id,
    qiraahId: voice.qiraahId,
    qiraahNameAr: voice.qiraahNameAr,
    qiraahNameEn: voice.qiraahNameEn,
    riwayahNameAr: voice.riwayahNameAr,
    riwayahNameEn: voice.riwayahNameEn,
    styleId: voice.styleId,
    styleNameAr: voice.styleNameAr,
    styleNameEn: voice.styleNameEn,
    labelAr,
    labelEn,
    voice,
  };
}

function summarizeReciters(
  filteredVoices: QuranVoice[]
): QuranReciterOption[] {
  const reciters = new Map<
    string,
    {
      voice: QuranVoice;
      qiraat: Set<string>;
      editions: Set<string>;
      surahs: Set<number>;
    }
  >();
  for (const voice of filteredVoices) {
    const entry = reciters.get(voice.reciterId) ?? {
      voice,
      qiraat: new Set<string>(),
      editions: new Set<string>(),
      surahs: new Set<number>(),
    };
    entry.qiraat.add(voice.qiraahId);
    entry.editions.add(`${voice.qiraahId}:${voice.riwayahNameAr}:${voice.styleId}`);
    for (const s of voice.surahNumbers) entry.surahs.add(s);
    reciters.set(voice.reciterId, entry);
  }
  return [...reciters.entries()].map(([id, entry]) => ({
    id,
    nameAr: entry.voice.nameAr,
    nameEn: entry.voice.nameEn,
    qiraahCount: entry.qiraat.size,
    recitationCount: entry.editions.size,
    surahCount: entry.surahs.size,
  }));
}

export function getAllReciters(voices: QuranVoice[]): QuranReciterOption[] {
  return summarizeReciters(voices);
}

export function getAvailableRecitersForSurah(
  voices: QuranVoice[],
  surahNumber: number
): QuranReciterOption[] {
  return summarizeReciters(
    voices.filter((voice) => voice.surahNumbers.includes(surahNumber))
  );
}

export function getAvailableRecitationsForSelection(
  voices: QuranVoice[],
  reciterId: string,
  surahNumber?: number
): QuranRecitationOption[] {
  const matching = voices.filter(
    (voice) =>
      voice.reciterId === reciterId &&
      (surahNumber === undefined || voice.surahNumbers.includes(surahNumber))
  );

  // Deduplicate identical riwayah+style combinations while preserving every distinct
  // recitation (e.g., Murattal vs Mujawwad vs Muallim vs Warsh).
  const bySignature = new Map<string, QuranVoice>();
  const sorted = [...matching].sort((a, b) => {
    const qDiff =
      (QIRAAH_ORDER.get(a.qiraahId) ?? 99) - (QIRAAH_ORDER.get(b.qiraahId) ?? 99);
    if (qDiff !== 0) return qDiff;
    return STYLE_PREFERENCE[a.styleId] - STYLE_PREFERENCE[b.styleId];
  });

  for (const voice of sorted) {
    const sig = `${voice.qiraahId}:${voice.riwayahNameAr}:${voice.styleId}`;
    if (!bySignature.has(sig)) {
      bySignature.set(sig, voice);
    }
  }

  return [...bySignature.values()].map(buildRecitationOption);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getApiReciters(payload: unknown): ApiReciter[] {
  if (!isRecord(payload) || !Array.isArray(payload.reciters)) return [];
  return payload.reciters.filter(
    (reciter): reciter is ApiReciter =>
      isRecord(reciter) &&
      typeof reciter.id === 'number' &&
      Array.isArray(reciter.moshaf)
  );
}

function getSurahNumbers(value: string | number[] | undefined): number[] {
  const rawNumbers = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',').map(Number)
      : [];

  return [...new Set(rawNumbers)].filter(
    (number) => Number.isInteger(number) && number >= 1 && number <= 114
  );
}

export function parseMp3QuranReciters(
  arabicPayload: unknown,
  englishPayload: unknown
): QuranVoice[] {
  const englishReciters = new Map(
    getApiReciters(englishPayload).map((reciter) => [reciter.id, reciter])
  );
  const englishMoshafNames = new Map<string, string>();
  for (const reciter of englishReciters.values()) {
    for (const moshaf of reciter.moshaf ?? []) {
      englishMoshafNames.set(
        `${reciter.id}:${moshaf.id}`,
        (moshaf.name ?? '').trim()
      );
    }
  }

  const voices: QuranVoice[] = [];
  for (const reciter of getApiReciters(arabicPayload)) {
    for (const moshaf of reciter.moshaf ?? []) {
      const server = (moshaf.server ?? '').trim();
      const surahNumbers = getSurahNumbers(moshaf.surah_list);
      if (!server.startsWith('https://') || surahNumbers.length === 0) continue;

      const nameAr = (moshaf.name ?? '').trim();
      const nameEn =
        englishMoshafNames.get(`${reciter.id}:${moshaf.id}`) || nameAr;
      const recitation = parseQuranRecitation(nameAr, nameEn);
      if (!recitation) continue;

      const rawReciterAr = (reciter.name ?? '').trim() || `قارئ ${reciter.id}`;
      const rawReciterEn =
        englishReciters.get(reciter.id)?.name?.trim() ||
        rawReciterAr ||
        `Reciter ${reciter.id}`;
      const localizedReciter = localizeStationPair(rawReciterAr, rawReciterEn);

      voices.push({
        id: `${reciter.id}-${moshaf.id}`,
        reciterId: String(reciter.id),
        nameAr: localizedReciter.nameAr,
        nameEn: localizedReciter.nameEn,
        ...recitation,
        server: server.endsWith('/') ? server : `${server}/`,
        surahNumbers,
      });
    }
  }

  return voices;
}

function readCachedVoices(): { voices: QuranVoice[]; isFresh: boolean } {
  try {
    for (const oldKey of OLD_CACHE_KEYS) {
      window.localStorage.removeItem(oldKey);
    }
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return { voices: [], isFresh: false };
    const cached = JSON.parse(raw) as ReciterCache;
    if (!Array.isArray(cached.voices) || typeof cached.fetchedAt !== 'number') {
      return { voices: [], isFresh: false };
    }
    return {
      voices: cached.voices,
      isFresh: Date.now() - cached.fetchedAt < CACHE_TTL_MS,
    };
  } catch {
    return { voices: [], isFresh: false };
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function fetchQuranVoices(): Promise<QuranVoice[]> {
  const cached = readCachedVoices();
  if (cached.isFresh) return cached.voices;

  try {
    const [arabicPayload, englishPayload] = await Promise.all([
      fetchJson(`${RECITERS_API}?language=ar`),
      fetchJson(`${RECITERS_API}?language=eng`).catch(() => null),
    ]);
    const voices = parseMp3QuranReciters(arabicPayload, englishPayload);
    if (voices.length === 0) throw new Error('The reciter list was empty');

    try {
      window.localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ fetchedAt: Date.now(), voices } satisfies ReciterCache)
      );
    } catch {
      // Keep the fetched reciters for this session if storage is unavailable.
    }
    return voices;
  } catch (error) {
    if (cached.voices.length > 0) return cached.voices;
    throw error;
  }
}

export function getQuranAudioUrl(server: string, surahNumber: number): string {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw new RangeError('Surah number must be between 1 and 114');
  }
  return `${server.replace(/\/+$/, '')}/${String(surahNumber).padStart(3, '0')}.mp3`;
}

export function createRecordedQuranStation(
  surah: QuranSurah,
  voice: QuranVoice
): Station {
  const recitationAr = [voice.riwayahNameAr, voice.styleNameAr]
    .filter(Boolean)
    .join(' · ');
  const recitationEn = [voice.riwayahNameEn, voice.styleNameEn]
    .filter(Boolean)
    .join(' · ');
  return {
    id: `recorded-quran-${voice.id}-surah-${surah.number}`,
    nameAr: `سورة ${surah.nameAr} - ${voice.nameAr} (${recitationAr})`,
    nameEn: `${surah.nameEn} — ${voice.nameEn} (${recitationEn})`,
    descriptionAr: `قراءة ${voice.qiraahNameAr} بصوت ${voice.nameAr}، ${recitationAr}.`,
    descriptionEn: `${voice.qiraahNameEn} reading by ${voice.nameEn} — ${recitationEn}.`,
    category: 'quran',
    streamType: 'audio',
    streamUrl: getQuranAudioUrl(voice.server, surah.number),
    source: 'mp3quran',
  };
}
