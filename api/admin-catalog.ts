export const config = {
  runtime: 'edge',
};

interface UpstashPipelineItem {
  result?: unknown;
  error?: string;
}

type StationCategory =
  | 'quran'
  | 'tafsir'
  | 'adhkar'
  | 'islamic'
  | 'translations'
  | 'custom';

type StreamType =
  | 'audio'
  | 'hls'
  | 'dailymotion'
  | 'soundcloud'
  | 'maspero-portal';

interface AdminStation {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  category: StationCategory;
  streamType: StreamType;
  streamUrl?: string;
  dailymotionId?: string;
  masperoUrl?: string;
  logoUrl?: string;
  bitrate?: number;
  country?: string;
  isCustom: false;
}

interface AdminStationOverride {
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

interface AdminCatalogConfig {
  version: 1;
  updatedAt: string | null;
  addedStations: AdminStation[];
  editedStations: Record<string, AdminStationOverride>;
  hiddenIds: string[];
  pinnedOrder: string[];
}

const CATALOG_KEY = 'radio:admin_catalog_v1';
const PREV_CATALOG_KEY = 'radio:admin_catalog_prev_v1';
const COOKIE_NAME = 'quran_radio_admin';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const LOGIN_RL_WINDOW_SECONDS = 900; // 15 min
const LOGIN_RL_MAX_FAILURES = 8;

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

function emptyCatalog(): AdminCatalogConfig {
  return {
    version: 1,
    updatedAt: null,
    addedStations: [],
    editedStations: {},
    hiddenIds: [],
    pinnedOrder: [],
  };
}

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

function sanitizeAddedStation(raw: unknown): AdminStation | null {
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
    const dm =
      typeof obj.dailymotionId === 'string' ? obj.dailymotionId.trim() : '';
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
      const dm =
        typeof obj.dailymotionId === 'string' ? obj.dailymotionId.trim() : '';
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
    const dm =
      typeof obj.dailymotionId === 'string' ? obj.dailymotionId.trim() : '';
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

function sanitizeCatalog(raw: unknown): AdminCatalogConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return emptyCatalog();
  }

  const obj = raw as Record<string, unknown>;
  const addedStations: AdminStation[] = [];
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
    updatedAt:
      typeof obj.updatedAt === 'string' && obj.updatedAt.trim().length <= 64
        ? obj.updatedAt.trim()
        : null,
    addedStations,
    editedStations,
    hiddenIds: sanitizeIdList(obj.hiddenIds, 1000),
    pinnedOrder: sanitizeIdList(obj.pinnedOrder, 500),
  };
}

function parseCatalogJson(raw: unknown): AdminCatalogConfig | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    return sanitizeCatalog(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function upstashPipeline(
  redisUrl: string,
  redisToken: string,
  commands: Array<Array<string | number>>
): Promise<UpstashPipelineItem[] | null> {
  try {
    const res = await fetch(`${redisUrl.replace(/\/+$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${redisToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(commands),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as UpstashPipelineItem[];
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Bytes(input: string): Promise<Uint8Array> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return new Uint8Array(digest);
}

async function constantTimePasswordMatch(
  candidate: string,
  expected: string
): Promise<boolean> {
  const [a, b] = await Promise.all([
    sha256Bytes(candidate),
    sha256Bytes(expected),
  ]);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function createSessionToken(secret: string): Promise<string> {
  const expiresMs = Date.now() + SESSION_TTL_SECONDS * 1000;
  const payload = `v1.${expiresMs}`;
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(payload)
  );
  return `${payload}.${bytesToHex(new Uint8Array(sig))}`;
}

async function verifySessionToken(
  token: string | null,
  secret: string
): Promise<boolean> {
  if (!token || !secret) return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;

  const expiresMs = Number(parts[1]);
  const sigHex = parts[2];
  if (
    !Number.isFinite(expiresMs) ||
    expiresMs <= Date.now() ||
    !/^[0-9a-f]{64}$/i.test(sigHex)
  ) {
    return false;
  }

  const sigBytes = new Uint8Array(32);
  for (let i = 0; i < 32; i += 1) {
    sigBytes[i] = Number.parseInt(sigHex.slice(i * 2, i * 2 + 2), 16);
  }

  const key = await importHmacKey(secret);
  const payload = `v1.${parts[1]}`;
  return crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    new TextEncoder().encode(payload)
  );
}

function getCookieValue(req: Request, name: string): string | null {
  const header = req.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function buildCookieHeader(req: Request, value: string, maxAge: number): string {
  const isHttps =
    req.url.startsWith('https://') ||
    req.headers.get('x-forwarded-proto') === 'https';
  return `${COOKIE_NAME}=${encodeURIComponent(value)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${
    isHttps ? '; Secure' : ''
  }`;
}

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
  });
}

export default async function handler(req: Request): Promise<Response> {
  const redisUrl =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const redisToken =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const signingSecret =
    (process.env.ADMIN_SESSION_SECRET || '').trim() || adminPassword;

  const url = new URL(req.url);
  const action = url.searchParams.get('action') || '';
  const redisConfigured = Boolean(redisUrl && redisToken);
  const authConfigured = Boolean(adminPassword && signingSecret);

  // Public GET catalog (CDN-cached for low Redis usage unless ?fresh=1)
  if (req.method === 'GET' && !action) {
    if (!redisUrl || !redisToken) {
      return jsonResponse({ configured: false, catalog: emptyCatalog() }, 200);
    }

    const res = await upstashPipeline(redisUrl, redisToken, [
      ['GET', CATALOG_KEY],
    ]);
    if (!res) {
      return jsonResponse({ configured: false, catalog: emptyCatalog() }, 200);
    }

    const catalog = parseCatalogJson(res[0]?.result) ?? emptyCatalog();
    const fresh = url.searchParams.get('fresh') === '1';

    return jsonResponse(
      { configured: true, catalog },
      200,
      fresh
        ? { 'cache-control': 'no-store' }
        : {
            'cache-control':
              'public, s-maxage=60, stale-while-revalidate=300',
          }
    );
  }

  // Session inspection (always uncached)
  if (req.method === 'GET' && action === 'session') {
    const token = getCookieValue(req, COOKIE_NAME);
    const authenticated =
      authConfigured && (await verifySessionToken(token, signingSecret));

    let hasPreviousBackup = false;
    if (authenticated && redisUrl && redisToken) {
      const checkRes = await upstashPipeline(redisUrl, redisToken, [
        ['EXISTS', PREV_CATALOG_KEY],
      ]);
      hasPreviousBackup = Number(checkRes?.[0]?.result) === 1;
    }

    return jsonResponse({
      configured: redisConfigured,
      authConfigured,
      authenticated,
      hasPreviousBackup,
    });
  }

  // Login with server password + Redis brute-force protection
  if (req.method === 'POST' && action === 'login') {
    if (!authConfigured) {
      return jsonResponse(
        { ok: false, error: 'ADMIN_PASSWORD_NOT_CONFIGURED' },
        503
      );
    }

    if (!redisUrl || !redisToken) {
      return jsonResponse({ ok: false, error: 'REDIS_NOT_CONFIGURED' }, 503);
    }

    const clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'anon';
    const ipHashBytes = await sha256Bytes(clientIp);
    const ipHash = bytesToHex(ipHashBytes).slice(0, 24);
    const bucket = Math.floor(Date.now() / (LOGIN_RL_WINDOW_SECONDS * 1000));
    const rlKey = `radio:admin_login_rl:${bucket}:${ipHash}`;

    const preCheck = await upstashPipeline(redisUrl, redisToken, [['GET', rlKey]]);
    const currentFailures = Number(preCheck?.[0]?.result) || 0;
    if (currentFailures >= LOGIN_RL_MAX_FAILURES) {
      return jsonResponse(
        { ok: false, error: 'RATE_LIMITED' },
        429,
        { 'retry-after': String(LOGIN_RL_WINDOW_SECONDS) }
      );
    }

    let passwordCandidate = '';
    try {
      const body = (await req.json()) as { password?: string };
      if (typeof body?.password === 'string') {
        passwordCandidate = body.password.trim();
      }
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID_BODY' }, 400);
    }

    const matched =
      passwordCandidate.length > 0 &&
      (await constantTimePasswordMatch(passwordCandidate, adminPassword));

    if (!matched) {
      await upstashPipeline(redisUrl, redisToken, [
        ['INCR', rlKey],
        ['EXPIRE', rlKey, LOGIN_RL_WINDOW_SECONDS],
      ]);
      return jsonResponse({ ok: false, error: 'INVALID_PASSWORD' }, 401);
    }

    const sessionToken = await createSessionToken(signingSecret);
    return jsonResponse(
      { ok: true, authenticated: true },
      200,
      { 'set-cookie': buildCookieHeader(req, sessionToken, SESSION_TTL_SECONDS) }
    );
  }

  // Logout
  if (req.method === 'POST' && action === 'logout') {
    return jsonResponse(
      { ok: true, authenticated: false },
      200,
      { 'set-cookie': buildCookieHeader(req, '', 0) }
    );
  }

  // Protected write endpoints require valid signed session cookie + Redis
  const sessionToken = getCookieValue(req, COOKIE_NAME);
  const authenticated =
    authConfigured && (await verifySessionToken(sessionToken, signingSecret));

  if (!authenticated) {
    return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401);
  }

  if (!redisUrl || !redisToken) {
    return jsonResponse({ ok: false, error: 'REDIS_NOT_CONFIGURED' }, 503);
  }

  if (req.method === 'PUT' && !action) {
    let rawPayload: unknown;
    try {
      rawPayload = await req.json();
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400);
    }

    const sanitized = sanitizeCatalog(rawPayload);
    sanitized.updatedAt = new Date().toISOString();

    const currentRes = await upstashPipeline(redisUrl, redisToken, [
      ['GET', CATALOG_KEY],
    ]);
    if (!currentRes) {
      return jsonResponse({ ok: false, error: 'REDIS_ERROR' }, 502);
    }

    const existingRaw = currentRes[0]?.result;
    const writeCmds: Array<Array<string | number>> = [];
    if (typeof existingRaw === 'string' && existingRaw.trim()) {
      writeCmds.push(['SET', PREV_CATALOG_KEY, existingRaw]);
    }
    writeCmds.push(['SET', CATALOG_KEY, JSON.stringify(sanitized)]);

    const saveRes = await upstashPipeline(redisUrl, redisToken, writeCmds);
    if (!saveRes) {
      return jsonResponse({ ok: false, error: 'REDIS_ERROR' }, 502);
    }

    return jsonResponse({
      ok: true,
      catalog: sanitized,
      hasPreviousBackup: typeof existingRaw === 'string' && existingRaw.trim().length > 0,
    });
  }

  if (req.method === 'POST' && action === 'restore-previous') {
    const readPrev = await upstashPipeline(redisUrl, redisToken, [
      ['GET', PREV_CATALOG_KEY],
      ['GET', CATALOG_KEY],
    ]);
    const prevCatalog = parseCatalogJson(readPrev?.[0]?.result);
    if (!prevCatalog) {
      return jsonResponse({ ok: false, error: 'NO_PREVIOUS_BACKUP' }, 404);
    }

    prevCatalog.updatedAt = new Date().toISOString();
    const currentRaw =
      typeof readPrev?.[1]?.result === 'string' ? readPrev[1].result : null;

    const cmds: Array<Array<string | number>> = [
      ['SET', CATALOG_KEY, JSON.stringify(prevCatalog)],
    ];
    if (currentRaw && currentRaw.trim()) {
      cmds.push(['SET', PREV_CATALOG_KEY, currentRaw]);
    }

    const writeRes = await upstashPipeline(redisUrl, redisToken, cmds);
    if (!writeRes) {
      return jsonResponse({ ok: false, error: 'REDIS_ERROR' }, 502);
    }

    return jsonResponse({ ok: true, catalog: prevCatalog, hasPreviousBackup: true });
  }

  return jsonResponse({ ok: false, error: 'METHOD_NOT_ALLOWED' }, 405);
}
