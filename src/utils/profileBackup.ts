import type { Station, StationCategory, StreamType } from '../types/radio';
import {
  KNOWLEDGE_TRACK_IDS,
  normalizeHalaqahCode,
  sanitizeCompletedSurahs,
  sanitizeDisplayName,
  sanitizeSurahProgressMap,
  type HalaqahJoinedRoom,
  type KnowledgeTrackId,
  type SurahListeningProgress,
} from './competitionEngine';

export interface CompetitionBackupData {
  displayName: string;
  isHiddenMode: boolean;
  optedInGlobal: boolean;
  allTimeTrackSeconds: Record<KnowledgeTrackId, number>;
  completedSurahs: number[];
  surahProgress?: Record<string, SurahListeningProgress>;
  khatmahCount: number;
  listenedQiraatIds: string[];
  totalQuizzesCompleted: number;
  joinedHalaqahs: HalaqahJoinedRoom[];
}

export interface RadioProfileBackup {
  version: 1;
  exportedAt: string;
  favorites: string[];
  customStations: Station[];
  stats: {
    dailyGoalMinutes: number;
    dailySeconds: Record<string, number>;
    stationSeconds: Record<string, number>;
  };
  preferences: {
    selectedCityId?: string;
    dataSaverMode?: boolean;
    autoFailover?: boolean;
  };
  competition?: CompetitionBackupData;
}

const VALID_CATEGORIES = new Set<StationCategory>([
  'quran',
  'tafsir',
  'adhkar',
  'islamic',
  'translations',
  'custom',
]);

const VALID_STREAM_TYPES = new Set<StreamType>([
  'audio',
  'hls',
  'dailymotion',
  'soundcloud',
  'maspero-portal',
]);

function sanitizeSecondsMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const cleanKey = key.trim();
    if (!cleanKey || cleanKey.length > 120) continue;
    const n = Number(val);
    if (Number.isFinite(n) && n >= 0) {
      result[cleanKey] = Math.round(n);
    }
  }
  return result;
}

function sanitizeCustomStation(raw: unknown): Station | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  const id = typeof item.id === 'string' ? item.id.trim() : '';
  const nameAr = typeof item.nameAr === 'string' ? item.nameAr.trim() : '';
  const nameEn =
    typeof item.nameEn === 'string' && item.nameEn.trim()
      ? item.nameEn.trim()
      : nameAr;
  const streamType = item.streamType as StreamType;

  if (!id || !nameAr || !VALID_STREAM_TYPES.has(streamType)) {
    return null;
  }

  const streamUrl =
    typeof item.streamUrl === 'string' ? item.streamUrl.trim() : '';
  const dailymotionId =
    typeof item.dailymotionId === 'string' ? item.dailymotionId.trim() : '';

  if (streamType === 'dailymotion') {
    if (!/^[a-zA-Z0-9]+$/.test(dailymotionId)) return null;
  } else {
    if (
      !streamUrl ||
      (!streamUrl.startsWith('https://') && !streamUrl.startsWith('http://'))
    ) {
      return null;
    }
  }

  const category = VALID_CATEGORIES.has(item.category as StationCategory)
    ? (item.category as StationCategory)
    : 'custom';

  return {
    id: id.slice(0, 120),
    nameAr: nameAr.slice(0, 160),
    nameEn: nameEn.slice(0, 160),
    descriptionAr:
      typeof item.descriptionAr === 'string' ? item.descriptionAr.slice(0, 400) : '',
    descriptionEn:
      typeof item.descriptionEn === 'string' ? item.descriptionEn.slice(0, 400) : '',
    category,
    streamType,
    ...(streamUrl ? { streamUrl } : {}),
    ...(dailymotionId ? { dailymotionId } : {}),
    ...(typeof item.logoUrl === 'string' && item.logoUrl.trim()
      ? { logoUrl: item.logoUrl.trim() }
      : {}),
    isCustom: true,
    source: 'custom',
  };
}

function sanitizeTrackSeconds(raw: unknown): Record<KnowledgeTrackId, number> {
  const out: Record<KnowledgeTrackId, number> = {
    quran: 0,
    tafsir: 0,
    hadith: 0,
    seerah_fiqh: 0,
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const obj = raw as Record<string, unknown>;
  for (const id of KNOWLEDGE_TRACK_IDS) {
    const n = Number(obj[id]);
    if (Number.isFinite(n) && n >= 0) {
      out[id] = Math.round(n);
    }
  }
  return out;
}

function sanitizeHalaqahs(raw: unknown): HalaqahJoinedRoom[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const rooms: HalaqahJoinedRoom[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const obj = item as Record<string, unknown>;
    const code =
      typeof obj.code === 'string' ? normalizeHalaqahCode(obj.code) : '';
    const name =
      typeof obj.name === 'string'
        ? sanitizeDisplayName(obj.name).slice(0, 40)
        : '';
    if (!code || !name || seen.has(code)) continue;
    seen.add(code);
    rooms.push({
      code,
      name,
      joinedAt:
        typeof obj.joinedAt === 'string' && obj.joinedAt
          ? obj.joinedAt
          : new Date().toISOString(),
    });
    if (rooms.length >= 10) break;
  }
  return rooms;
}

function sanitizeCompetitionBackup(raw: unknown): CompetitionBackupData | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const qiraatRaw = Array.isArray(obj.listenedQiraatIds)
    ? Array.from(
        new Set(
          obj.listenedQiraatIds
            .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
            .map((q) => q.trim().slice(0, 40))
        )
      ).slice(0, 20)
    : [];

  const surahProgress = sanitizeSurahProgressMap(obj.surahProgress);

  return {
    displayName:
      typeof obj.displayName === 'string'
        ? sanitizeDisplayName(obj.displayName)
        : '',
    isHiddenMode: Boolean(obj.isHiddenMode),
    optedInGlobal: obj.optedInGlobal !== false,
    allTimeTrackSeconds: sanitizeTrackSeconds(obj.allTimeTrackSeconds),
    completedSurahs: sanitizeCompletedSurahs(obj.completedSurahs),
    ...(Object.keys(surahProgress).length > 0 ? { surahProgress } : {}),
    khatmahCount: Math.min(
      100,
      Math.max(0, Math.round(Number(obj.khatmahCount) || 0))
    ),
    listenedQiraatIds: qiraatRaw,
    totalQuizzesCompleted: Math.max(
      0,
      Math.round(Number(obj.totalQuizzesCompleted) || 0)
    ),
    joinedHalaqahs: sanitizeHalaqahs(obj.joinedHalaqahs),
  };
}

export function buildProfileBackup(input: {
  favorites: string[];
  customStations: Station[];
  stats: {
    dailyGoalMinutes: number;
    dailySeconds: Record<string, number>;
    stationSeconds: Record<string, number>;
  };
  preferences: {
    selectedCityId?: string;
    dataSaverMode?: boolean;
    autoFailover?: boolean;
  };
  competition?: CompetitionBackupData;
}): RadioProfileBackup {
  const sanitizedCompetition = input.competition
    ? sanitizeCompetitionBackup(input.competition)
    : undefined;
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    favorites: Array.from(
      new Set(
        input.favorites
          .filter((id) => typeof id === 'string' && id.trim().length > 0)
          .map((id) => id.trim())
      )
    ).slice(0, 500),
    customStations: input.customStations.slice(0, 100),
    stats: {
      dailyGoalMinutes: Math.max(
        5,
        Math.min(240, Math.round(Number(input.stats.dailyGoalMinutes) || 30))
      ),
      dailySeconds: sanitizeSecondsMap(input.stats.dailySeconds),
      stationSeconds: sanitizeSecondsMap(input.stats.stationSeconds),
    },
    preferences: {
      ...(input.preferences.selectedCityId
        ? { selectedCityId: input.preferences.selectedCityId }
        : {}),
      ...(typeof input.preferences.dataSaverMode === 'boolean'
        ? { dataSaverMode: input.preferences.dataSaverMode }
        : {}),
      ...(typeof input.preferences.autoFailover === 'boolean'
        ? { autoFailover: input.preferences.autoFailover }
        : {}),
    },
    ...(sanitizedCompetition ? { competition: sanitizedCompetition } : {}),
  };
}

export function parseAndValidateProfileBackup(
  rawJson: string
): { ok: true; data: RadioProfileBackup } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'invalid_json' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'invalid_root' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.version !== 1) {
    return { ok: false, error: 'unsupported_version' };
  }

  const favorites = Array.isArray(obj.favorites)
    ? Array.from(
        new Set(
          obj.favorites
            .filter((x): x is string => typeof x === 'string')
            .map((x) => x.trim())
            .filter(Boolean)
        )
      ).slice(0, 500)
    : [];

  const customStations = Array.isArray(obj.customStations)
    ? obj.customStations
        .map(sanitizeCustomStation)
        .filter((s): s is Station => Boolean(s))
        .slice(0, 100)
    : [];

  const rawStats =
    obj.stats && typeof obj.stats === 'object' && !Array.isArray(obj.stats)
      ? (obj.stats as Record<string, unknown>)
      : {};
  const goalRaw = Number(rawStats.dailyGoalMinutes);
  const dailyGoalMinutes =
    Number.isFinite(goalRaw) && goalRaw > 0
      ? Math.max(5, Math.min(240, Math.round(goalRaw)))
      : 30;

  const rawPrefs =
    obj.preferences &&
    typeof obj.preferences === 'object' &&
    !Array.isArray(obj.preferences)
      ? (obj.preferences as Record<string, unknown>)
      : {};

  const competition = sanitizeCompetitionBackup(obj.competition);

  return {
    ok: true,
    data: {
      version: 1,
      exportedAt:
        typeof obj.exportedAt === 'string'
          ? obj.exportedAt
          : new Date().toISOString(),
      favorites,
      customStations,
      stats: {
        dailyGoalMinutes,
        dailySeconds: sanitizeSecondsMap(rawStats.dailySeconds),
        stationSeconds: sanitizeSecondsMap(rawStats.stationSeconds),
      },
      preferences: {
        ...(typeof rawPrefs.selectedCityId === 'string' &&
        rawPrefs.selectedCityId.trim()
          ? { selectedCityId: rawPrefs.selectedCityId.trim() }
          : {}),
        ...(typeof rawPrefs.dataSaverMode === 'boolean'
          ? { dataSaverMode: rawPrefs.dataSaverMode }
          : {}),
        ...(typeof rawPrefs.autoFailover === 'boolean'
          ? { autoFailover: rawPrefs.autoFailover }
          : {}),
      },
      ...(competition ? { competition } : {}),
    },
  };
}
