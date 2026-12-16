import type { Station, StationCategory, StreamType } from '../types/radio';
import { normalizeArabic } from '../utils/arabicNormalize';
import { localizeStationPair } from '../utils/stationLocalization';

const OLD_CACHE_KEYS = [
  'maspero_web_islamic_dir_v1',
  'maspero_web_islamic_dir_v2',
  'maspero_web_islamic_dir_v3',
  'maspero_web_islamic_dir_v4',
  'maspero_web_islamic_dir_v5',
  'maspero_web_islamic_dir_v6',
  'maspero_web_islamic_dir_v7',
  'maspero_web_islamic_dir_v8',
  'maspero_web_islamic_dir_v9',
  'maspero_web_islamic_dir_v10',
  'maspero_web_islamic_dir_v11',
  'maspero_web_islamic_dir_v12',
];
const CACHE_KEY = 'maspero_web_islamic_dir_v13';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const FETCH_TIMEOUT_MS = 10000;

interface DirectoryCache {
  fetchedAt: number;
  stations: Station[];
}

interface Mp3QuranRadioItem {
  id: number;
  name: string;
  url: string;
}

interface RadioBrowserStationItem {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved?: string;
  homepage?: string;
  tags?: string;
  countrycode?: string;
  bitrate?: number;
  lastcheckok?: number;
}

const RADIO_BROWSER_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
];

const TRANSLATIONS_RE = /ترجمه معاني|ترجمه|translation|meal/i;
const TAFSIR_RE = /تفسير|غريب القران|علوم القران|tafsir|tafseer|ulum al-quran/i;
const ADHKAR_RE =
  /اذكار|رقيه|الرقيه|سيره|السيره|الرحيق المختوم|اللولو المكنون|الشمايل المحمديه|adhkar|azkar|ruqyah|seerah|seera|sirat|biography|raheeq|makhtum/i;
const SUNNAH_RE = /\b(?:sunnah|sunna)\b|السنه النبويه|سنه نبو/i;
const ISLAMIC_TOPICS_RE =
  /فتاوي|حديث|صحيح|بخاري|مسلم|سنن|داود|داوود|ترمذي|نسائي|ابن ماجه|دارمي|موطا|مسند|ادب مفرد|رياض الصالحين|اربعون|نوويه|فقه|عقيده|قصص|خطب|دروس|مواعظ|صحابه|فضل شهر رمضان|اسلام|\b(fatwa|hadith|hadees|bukhari|muslim|dawud|dawood|tirmidhi|nasa'?i|majah|darimi|muwatta|musnad|nawawi|riyad|salihin|fiqh|stories|prophets|nasheed|islam|islamic|islami)\b/i;
const QURAN_HINT_RE =
  /quran|coran|koran|kuran|قران|البقره|سوره|قارئ|قراءه|تلاو|مصحف|روايه|ترتيل|تجويد|مرتل|مجود|معلم|حفص|ورش|قالون|دوري|سوسي|بزي|قنبل|هشام|ذكوان|شعبه|خلف|خلاد|كسائي|جعفر|يعقوب|رويس|روح|حرمين|السديس|الشريم|الدوسري|العفاسي|عبد\s?الباسط|الحصري|المنشاوي|العجمي|المعيقلي|الشاطري|البنا|الطبلاوي|الجهني|القطامي|جبريل|اللحيدان|بصفر|الاخضر|ايوب|الرفاعي|عباد|ابكر|بليله|الطرابلسي|الاحمد|القزابري|الكوشي|مزامير|الداوود|surah|baqarah|recit|reading of|mushaf|tajweed|tartil|qalun|warsh|hafs|shubah|duri|susi|bizzi|dhakwan|khalaf|khallad|kisai|jummaz|ruways|rawh|hussary|husary|minshawi|abdul\s*basit|abdulbasit|afasy|ifasy|sudais|shuraim|dosari|dusari|muaiqly|mueaqly|banna|shatri|ajmi|ajmy|hudhaify|huthaifi|ghamdi|tablawi|juhani|juhany|qatami|jibreel|ayyub|abkar|balilah|alkouchi|qazabri|jazairi|al-ahmad|tarabulsi|al-usi|suweilih/i;

const SHIA_EXCLUDE_RE =
  /\b(shia|shiite|shi'a|yaqoubi|karbala|najaf|qom|kafeel|alkafeel|ahlulbayt|fadak|ghadir|wilayah|kawthar|irib|iranradio|albilad|alseraj|al-seraj|alserajradio|trangkil|trangkilfm|latmiya|noha)\b|شيع|الشيعة|كربلاء|النجف|العتبة|آل البيت|الولاية|الغدير|لطميات|عاشوراء|فدك|السراج/i;

const NON_ISLAMIC_EXCLUDE_RE =
  /\b(music|bollywood|lollywood|gospel|pop|rock|jazz|hiphop|hip-hop|classical|ilahi|christian|church|bible|christmas|dance|edm|techno|trance|reggae|metal|blues|hits|top40|radio orient|khuzama|radio one fm|diyanet radyo|diyanetradyo|nusa fm|nusafm|pendopo nusantara|radio khadim|israfm|konya\s+[iİı]sra)\b|موسيقى|أغاني|اغاني|طرب|مهرجانات|شعبي/i;

const PLAYLIST_EXT_RE = /\.(pls|m3u|asx|xspf)(?:$|\?)/i;

export function normalizeStreamUrl(url: string): string {
  return url
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^backup\.qurango\.net\//, 'qurango.net/')
    .split('?')[0]
    .replace(/[;/]+$/, '');
}

function cleanRadioName(name: string): string {
  return name
    .replace(/[*۞•·~_]+/g, ' ')
    .replace(/^[\s\-–—|/:.'’`]+|[\s\-–—|/:.'’`]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectStreamType(url: string): StreamType {
  try {
    const parsed = new URL(url);
    if (parsed.pathname.toLowerCase().endsWith('.m3u8')) {
      return 'hls';
    }
  } catch {
    // ignore URL parse failure
  }
  return 'audio';
}

export function classifyIslamicCategory(
  nameAr: string,
  nameEn: string,
  tags = ''
): StationCategory {
  const titleText = `${normalizeArabic(nameAr)} ${normalizeArabic(nameEn)}`;
  if (TRANSLATIONS_RE.test(titleText)) return 'translations';
  if (TAFSIR_RE.test(titleText)) return 'tafsir';
  if (ADHKAR_RE.test(titleText)) return 'adhkar';
  if (QURAN_HINT_RE.test(titleText)) return 'quran';
  if (SUNNAH_RE.test(titleText) || ISLAMIC_TOPICS_RE.test(titleText)) {
    return 'islamic';
  }

  // Only consult noisy directory tags when the station title itself gives no clear category
  const tagText = normalizeArabic(tags);
  if (TRANSLATIONS_RE.test(tagText)) return 'translations';
  if (TAFSIR_RE.test(tagText)) return 'tafsir';
  if (ADHKAR_RE.test(tagText)) return 'adhkar';
  if (QURAN_HINT_RE.test(tagText)) return 'quran';
  if (SUNNAH_RE.test(tagText) || ISLAMIC_TOPICS_RE.test(tagText)) {
    return 'islamic';
  }
  return 'quran';
}

export function isVerifiedIslamicRadioBrowserEntry(
  name: string,
  tags: string,
  homepage: string,
  streamUrl: string,
  country?: string
): boolean {
  if (country === 'IR') return false;

  const fullMetadata = `${name} ${tags} ${homepage} ${streamUrl}`;
  if (SHIA_EXCLUDE_RE.test(fullMetadata) || NON_ISLAMIC_EXCLUDE_RE.test(fullMetadata)) {
    return false;
  }

  const combined = `${normalizeArabic(name)} ${normalizeArabic(tags)}`;
  return (
    QURAN_HINT_RE.test(combined) ||
    TRANSLATIONS_RE.test(combined) ||
    TAFSIR_RE.test(combined) ||
    ADHKAR_RE.test(combined) ||
    SUNNAH_RE.test(combined) ||
    ISLAMIC_TOPICS_RE.test(combined)
  );
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function getCachedWebStations(): {
  stations: Station[];
  isFresh: boolean;
} {
  try {
    for (const oldKey of OLD_CACHE_KEYS) {
      window.localStorage.removeItem(oldKey);
    }
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return { stations: [], isFresh: false };
    const parsed = JSON.parse(raw) as DirectoryCache;
    if (!Array.isArray(parsed.stations) || typeof parsed.fetchedAt !== 'number') {
      return { stations: [], isFresh: false };
    }
    const isFresh = Date.now() - parsed.fetchedAt < CACHE_TTL_MS;
    const localizedStations = parsed.stations.map((station) => ({
      ...station,
      ...localizeStationPair(station.nameAr, station.nameEn),
    }));
    return { stations: localizedStations, isFresh };
  } catch {
    return { stations: [], isFresh: false };
  }
}

function saveWebStationsCache(stations: Station[]) {
  try {
    const payload: DirectoryCache = {
      fetchedAt: Date.now(),
      stations,
    };
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore localStorage quota errors
  }
}

async function fetchMp3QuranStations(): Promise<Station[]> {
  const [arRes, enRes] = await Promise.all([
    fetchJsonWithTimeout<{ radios?: Mp3QuranRadioItem[] }>(
      'https://mp3quran.net/api/v3/radios?language=ar'
    ),
    fetchJsonWithTimeout<{ radios?: Mp3QuranRadioItem[] }>(
      'https://mp3quran.net/api/v3/radios?language=eng'
    ),
  ]);

  const enById = new Map<number, Mp3QuranRadioItem>();
  for (const item of enRes.radios ?? []) {
    enById.set(item.id, item);
  }

  const stations: Station[] = [];
  for (const arItem of arRes.radios ?? []) {
    const rawUrl = (arItem.url || '').trim();
    if (!rawUrl.startsWith('https://')) continue;
    const url = rawUrl.replace(
      /^https:\/\/backup\.qurango\.net\/radio\//i,
      'https://qurango.net/radio/'
    );

    const enItem = enById.get(arItem.id);
    const rawAr = cleanRadioName(arItem.name || '');
    const rawEn = cleanRadioName(enItem?.name || rawAr);
    if (!rawAr) continue;
    const { nameAr, nameEn } = localizeStationPair(rawAr, rawEn);

    stations.push({
      id: `mp3quran-${arItem.id}`,
      nameAr,
      nameEn,
      descriptionAr: 'بث قرآني وإسلامي مباشر — دليل MP3Quran',
      descriptionEn: 'Live Quran & Islamic radio broadcast — MP3Quran Directory',
      category: classifyIslamicCategory(nameAr, nameEn),
      streamType: detectStreamType(url),
      streamUrl: url,
      bitrate: 128,
      source: 'mp3quran',
    });
  }

  return stations;
}

async function fetchRadioBrowserStations(): Promise<Station[]> {
  const sourceNameSearchTerms = [
    'quran',
    'coran',
    'sunnah',
    'ruqyah',
    'tafsir',
    'baqarah',
    'sudais',
    'dosari',
    'afasy',
    'abdulbasit',
    'السديس',
    'ياسر الدوسري',
    'مشاري العفاسي',
    'عبدالباسط',
  ];
  const endpoints = [
    '/json/stations/bytag/quran?hidebroken=true&order=votes&reverse=true&limit=300',
    '/json/stations/bytag/islamic?hidebroken=true&order=votes&reverse=true&limit=300',
    '/json/stations/bytag/islam?hidebroken=true&order=votes&reverse=true&limit=300',
    '/json/stations/search?name=%D9%82%D8%B1%D8%A2%D9%86&hidebroken=true&order=votes&reverse=true&limit=100',
    ...sourceNameSearchTerms.map(
      (term) =>
        '/json/stations/search?name=' +
        encodeURIComponent(term) +
        '&hidebroken=true&order=votes&reverse=true&limit=100'
    ),
  ];

  for (const mirror of RADIO_BROWSER_MIRRORS) {
    try {
      const batches = await Promise.all(
        endpoints.map((ep) =>
          fetchJsonWithTimeout<RadioBrowserStationItem[]>(`${mirror}${ep}`)
        )
      );

      const stations: Station[] = [];
      for (const batch of batches) {
        for (const item of batch) {
          if (item.lastcheckok !== 1) continue;
          const streamUrl = (item.url_resolved || item.url || '').trim();
          if (!streamUrl.startsWith('https://')) continue;
          if (PLAYLIST_EXT_RE.test(streamUrl)) continue;

          const name = cleanRadioName(item.name || '');
          if (!name) continue;

          const tags = item.tags || '';
          const homepage = item.homepage || '';
          const country = item.countrycode?.trim().toUpperCase() || undefined;
          if (
            !isVerifiedIslamicRadioBrowserEntry(
              name,
              tags,
              homepage,
              streamUrl,
              country
            )
          ) {
            continue;
          }
          const bitrate =
            typeof item.bitrate === 'number' && item.bitrate > 0
              ? item.bitrate
              : undefined;

          const localized = localizeStationPair(name, name);

          stations.push({
            id: `rb-${item.stationuuid}`,
            nameAr: localized.nameAr,
            nameEn: localized.nameEn,
            descriptionAr: country
              ? `محطة قرآنية وإسلامية عالمية (${country}) — Radio Browser`
              : 'محطة قرآنية وإسلامية عالمية — Radio Browser',
            descriptionEn: country
              ? `Global Quran & Islamic radio (${country}) — Radio Browser`
              : 'Global Quran & Islamic radio — Radio Browser',
            category: classifyIslamicCategory(localized.nameAr, localized.nameEn, tags),
            streamType: detectStreamType(streamUrl),
            streamUrl,
            country,
            bitrate,
            source: 'radiobrowser',
          });
        }
      }

      if (stations.length > 0) {
        return stations;
      }
    } catch {
      // Try next Radio Browser mirror
    }
  }

  throw new Error('All Radio Browser mirrors failed');
}

export async function fetchWebIslamicStations(
  existingStations: Station[],
  forceRefresh = false
): Promise<{ stations: Station[]; fromCache: boolean; partialError: boolean }> {
  if (!forceRefresh) {
    const cached = getCachedWebStations();
    if (cached.isFresh && cached.stations.length > 0) {
      return { stations: cached.stations, fromCache: true, partialError: false };
    }
  }

  const seenUrls = new Set<string>();
  for (const st of existingStations) {
    if (st.streamUrl) {
      seenUrls.add(normalizeStreamUrl(st.streamUrl));
    }
  }

  const [mp3Res, rbRes] = await Promise.allSettled([
    fetchMp3QuranStations(),
    fetchRadioBrowserStations(),
  ]);

  const combined: Station[] = [];
  let failedCount = 0;

  // Add MP3Quran first (clean paired AR/EN names)
  if (mp3Res.status === 'fulfilled') {
    for (const st of mp3Res.value) {
      if (!st.streamUrl) continue;
      const norm = normalizeStreamUrl(st.streamUrl);
      if (seenUrls.has(norm)) continue;
      seenUrls.add(norm);
      combined.push(st);
    }
  } else {
    failedCount += 1;
  }

  // Add Radio Browser unique HTTPS stations second
  if (rbRes.status === 'fulfilled') {
    for (const st of rbRes.value) {
      if (!st.streamUrl) continue;
      const norm = normalizeStreamUrl(st.streamUrl);
      if (seenUrls.has(norm)) continue;
      seenUrls.add(norm);
      combined.push(st);
    }
  } else {
    failedCount += 1;
  }

  if (combined.length > 0) {
    saveWebStationsCache(combined);
    return {
      stations: combined,
      fromCache: false,
      partialError: failedCount > 0,
    };
  }

  const stale = getCachedWebStations();
  if (stale.stations.length > 0) {
    return { stations: stale.stations, fromCache: true, partialError: true };
  }

  throw new Error('Could not load web Quran & Islamic directory');
}
