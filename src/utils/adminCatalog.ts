import type { Station, StationCategory, StreamType } from '../types/radio';

export interface AdminStationOverride {
  nameAr?: string;
  nameEn?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  category?: StationCategory;
  streamType?: StreamType;
  streamUrl?: string;
  dailymotionId?: string;
  logoUrl?: string;
  bitrate?: number;
  country?: string;
}

export interface AdminCatalogConfig {
  version: 1;
  updatedAt: string | null;
  addedStations: Station[];
  editedStations: Record<string, AdminStationOverride>;
  hiddenIds: string[];
  pinnedOrder: string[];
}

export const EMPTY_ADMIN_CATALOG: AdminCatalogConfig = {
  version: 1,
  updatedAt: null,
  addedStations: [],
  editedStations: {},
  hiddenIds: [],
  pinnedOrder: [],
};

export const ADMIN_CATALOG_CACHE_KEY = 'quran_radio_admin_catalog_cache_v1';

const VALID_ID_RE = /^[a-zA-Z0-9._:-]{1,120}$/;
const VALID_DM_ID_RE = /^[a-zA-Z0-9]{4,32}$/;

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

function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1024) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function cleanText(raw: unknown, maxLen: number): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function sanitizeIdList(raw: unknown, maxItems: number): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const id = item.trim();
    if (!VALID_ID_RE.test(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= maxItems) break;
  }
  return out;
}

function sanitizeAddedStation(raw: unknown): Station | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  const id = typeof obj.id === 'string' ? obj.id.trim() : '';
  if (!VALID_ID_RE.test(id)) return null;

  const nameAr = cleanText(obj.nameAr, 160);
  const nameEn = cleanText(obj.nameEn, 160);
  if (!nameAr && !nameEn) return null;

  const category = VALID_CATEGORIES.has(obj.category as StationCategory)
    ? (obj.category as StationCategory)
    : 'islamic';

  if (!VALID_STREAM_TYPES.has(obj.streamType as StreamType)) return null;
  const streamType = obj.streamType as StreamType;

  let streamUrl: string | undefined;
  let dailymotionId: string | undefined;
  let masperoUrl: string | undefined;

  if (streamType === 'dailymotion') {
    const dm = typeof obj.dailymotionId === 'string' ? obj.dailymotionId.trim() : '';
    if (!VALID_DM_ID_RE.test(dm)) return null;
    dailymotionId = dm;
  } else if (streamType === 'maspero-portal') {
    if (isSafeHttpUrl(obj.masperoUrl)) {
      masperoUrl = obj.masperoUrl.trim();
    } else if (isSafeHttpUrl(obj.streamUrl)) {
      masperoUrl = obj.streamUrl.trim();
    } else {
      return null;
    }
  } else {
    if (!isSafeHttpUrl(obj.streamUrl)) return null;
    streamUrl = obj.streamUrl.trim();
  }

  const logoUrl = isSafeHttpUrl(obj.logoUrl) ? obj.logoUrl.trim() : undefined;
  const bitrate =
    typeof obj.bitrate === 'number' &&
    Number.isFinite(obj.bitrate) &&
    obj.bitrate > 0 &&
    obj.bitrate <= 1024
      ? Math.round(obj.bitrate)
      : undefined;
  const country = cleanText(obj.country, 8);

  return {
    id,
    nameAr: nameAr || nameEn!,
    nameEn: nameEn || nameAr!,
    descriptionAr:
      cleanText(obj.descriptionAr, 400) ||
      streamUrl ||
      dailymotionId ||
      '',
    descriptionEn:
      cleanText(obj.descriptionEn, 400) ||
      streamUrl ||
      dailymotionId ||
      '',
    category,
    streamType,
    ...(streamUrl ? { streamUrl } : {}),
    ...(dailymotionId ? { dailymotionId } : {}),
    ...(masperoUrl ? { masperoUrl } : {}),
    ...(logoUrl ? { logoUrl } : {}),
    ...(bitrate !== undefined ? { bitrate } : {}),
    ...(country ? { country } : {}),
    isCustom: false,
  };
}

function sanitizeOverride(raw: unknown): AdminStationOverride | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const out: AdminStationOverride = {};

  const nameAr = cleanText(obj.nameAr, 160);
  const nameEn = cleanText(obj.nameEn, 160);
  const descriptionAr = cleanText(obj.descriptionAr, 400);
  const descriptionEn = cleanText(obj.descriptionEn, 400);

  if (nameAr) out.nameAr = nameAr;
  if (nameEn) out.nameEn = nameEn;
  if (descriptionAr) out.descriptionAr = descriptionAr;
  if (descriptionEn) out.descriptionEn = descriptionEn;

  if (VALID_CATEGORIES.has(obj.category as StationCategory)) {
    out.category = obj.category as StationCategory;
  }

  if (VALID_STREAM_TYPES.has(obj.streamType as StreamType)) {
    const st = obj.streamType as StreamType;
    if (st === 'dailymotion') {
      const dm = typeof obj.dailymotionId === 'string' ? obj.dailymotionId.trim() : '';
      if (VALID_DM_ID_RE.test(dm)) {
        out.streamType = st;
        out.dailymotionId = dm;
      }
    } else if (isSafeHttpUrl(obj.streamUrl)) {
      out.streamType = st;
      out.streamUrl = obj.streamUrl.trim();
    }
  } else {
    if (isSafeHttpUrl(obj.streamUrl)) {
      out.streamUrl = obj.streamUrl.trim();
    }
    const dm = typeof obj.dailymotionId === 'string' ? obj.dailymotionId.trim() : '';
    if (VALID_DM_ID_RE.test(dm)) {
      out.dailymotionId = dm;
    }
  }

  if (isSafeHttpUrl(obj.logoUrl)) {
    out.logoUrl = obj.logoUrl.trim();
  }

  if (
    typeof obj.bitrate === 'number' &&
    Number.isFinite(obj.bitrate) &&
    obj.bitrate > 0 &&
    obj.bitrate <= 1024
  ) {
    out.bitrate = Math.round(obj.bitrate);
  }

  const country = cleanText(obj.country, 8);
  if (country) out.country = country;

  return Object.keys(out).length > 0 ? out : null;
}

export function sanitizeAdminCatalog(raw: unknown): AdminCatalogConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...EMPTY_ADMIN_CATALOG };
  }

  const obj = raw as Record<string, unknown>;

  const updatedAt =
    typeof obj.updatedAt === 'string' &&
    obj.updatedAt.trim().length > 0 &&
    obj.updatedAt.length <= 64
      ? obj.updatedAt.trim()
      : null;

  const addedStations: Station[] = [];
  const seenAddedIds = new Set<string>();
  if (Array.isArray(obj.addedStations)) {
    for (const entry of obj.addedStations) {
      const clean = sanitizeAddedStation(entry);
      if (!clean || seenAddedIds.has(clean.id)) continue;
      seenAddedIds.add(clean.id);
      addedStations.push(clean);
      if (addedStations.length >= 300) break;
    }
  }

  const editedStations: Record<string, AdminStationOverride> = {};
  if (
    obj.editedStations &&
    typeof obj.editedStations === 'object' &&
    !Array.isArray(obj.editedStations)
  ) {
    let count = 0;
    for (const [id, patch] of Object.entries(
      obj.editedStations as Record<string, unknown>
    )) {
      const cleanId = id.trim();
      if (!VALID_ID_RE.test(cleanId)) continue;
      const cleanPatch = sanitizeOverride(patch);
      if (!cleanPatch) continue;
      editedStations[cleanId] = cleanPatch;
      count += 1;
      if (count >= 500) break;
    }
  }

  return {
    version: 1,
    updatedAt,
    addedStations,
    editedStations,
    hiddenIds: sanitizeIdList(obj.hiddenIds, 1000),
    pinnedOrder: sanitizeIdList(obj.pinnedOrder, 500),
  };
}

export function applyAdminCatalog(
  baseStations: Station[],
  config: AdminCatalogConfig
): Station[] {
  const hiddenSet = new Set(config.hiddenIds);
  const byId = new Map<string, Station>();
  const addedOrder: string[] = [];
  const baseOrder: string[] = [];

  const applyPatch = (station: Station): Station => {
    const patch = config.editedStations[station.id];
    if (!patch) return station;
    return {
      ...station,
      ...patch,
      id: station.id,
      isCustom: false,
    };
  };

  for (const station of baseStations) {
    if (hiddenSet.has(station.id)) continue;
    if (!byId.has(station.id)) {
      byId.set(station.id, applyPatch(station));
      baseOrder.push(station.id);
    }
  }

  for (const station of config.addedStations) {
    if (hiddenSet.has(station.id)) continue;
    if (!byId.has(station.id)) {
      byId.set(station.id, applyPatch({ ...station, isCustom: false }));
      addedOrder.push(station.id);
    }
  }

  const placed = new Set<string>();
  const result: Station[] = [];

  // 1. Pinned stations in exact pinnedOrder
  for (const id of config.pinnedOrder) {
    if (placed.has(id)) continue;
    const station = byId.get(id);
    if (station) {
      placed.add(id);
      result.push(station);
    }
  }

  // 2. Remaining unpinned admin-added global stations
  for (const id of addedOrder) {
    if (placed.has(id)) continue;
    const station = byId.get(id);
    if (station) {
      placed.add(id);
      result.push(station);
    }
  }

  // 3. Remaining unpinned base directory stations in original order
  for (const id of baseOrder) {
    if (placed.has(id)) continue;
    const station = byId.get(id);
    if (station) {
      placed.add(id);
      result.push(station);
    }
  }

  return result;
}

export function moveItemInOrder(
  order: string[],
  id: string,
  direction: 'top' | 'up' | 'down'
): string[] {
  const idx = order.indexOf(id);
  if (idx === -1) return order;

  const next = [...order];
  if (direction === 'top') {
    if (idx === 0) return next;
    next.splice(idx, 1);
    next.unshift(id);
    return next;
  }

  if (direction === 'up') {
    if (idx === 0) return next;
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    return next;
  }

  if (idx >= next.length - 1) return next;
  [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
  return next;
}

export function reorderListByDrag(
  order: string[],
  draggedId: string,
  targetId: string
): string[] {
  if (!draggedId || !targetId || draggedId === targetId) return order;
  const fromIdx = order.indexOf(draggedId);
  const toIdx = order.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1) return order;

  const next = [...order];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return next;
}

export function isAdminEntryUrl(loc: {
  pathname: string;
  search: string;
  hash: string;
}): boolean {
  const cleanPath = loc.pathname.replace(/\/+$/, '') || '/';
  if (cleanPath === '/admin') return true;
  if (loc.hash === '#admin') return true;
  try {
    const params = new URLSearchParams(loc.search);
    return params.get('admin') === '1';
  } catch {
    return false;
  }
}
