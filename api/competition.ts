export const config = {
  runtime: 'edge',
};

interface UpstashPipelineItem {
  result?: unknown;
  error?: string;
}

type TrackId = 'quran' | 'tafsir' | 'hadith' | 'seerah_fiqh';

interface StoredProfile {
  name?: string;
  hidden?: boolean;
  tag?: string;
  streak?: number;
  tracksCount?: number;
  badgesCount?: number;
  khatmahCount?: number;
}

interface LeaderboardEntry {
  rank: number;
  memberTag: string;
  displayName: string;
  isHidden: boolean;
  isSelf: boolean;
  weeklyPoints: number;
  streakDays: number;
  tracksBalancedCount: number;
  badgesCount: number;
  khatmahCount: number;
}

const VALID_TRACKS = new Set<TrackId>([
  'quran',
  'tafsir',
  'hadith',
  'seerah_fiqh',
]);
const RATE_LIMIT_MAX_PER_HOUR = 120;
const HALAQAH_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const HALAQAH_CODE_RE = /^[A-Z0-9]{6}$/;
const DAILY_TTL_SECONDS = 14 * 24 * 3600;
const WEEKLY_TTL_SECONDS = 35 * 24 * 3600;
const HALAQAH_TTL_SECONDS = 90 * 24 * 3600;

const OFFSET_FROM_FRIDAY: Record<string, number> = {
  Fri: 0,
  Sat: 1,
  Sun: 2,
  Mon: 3,
  Tue: 4,
  Wed: 5,
  Thu: 6,
};

function getCairoDayAndWeekKeys(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(now);

  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }

  const year = Number.parseInt(map.year || String(now.getUTCFullYear()), 10);
  const month = Number.parseInt(map.month || String(now.getUTCMonth() + 1), 10);
  const day = Number.parseInt(map.day || String(now.getUTCDate()), 10);
  const weekday = map.weekday || 'Fri';

  const dayKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const offset = OFFSET_FROM_FRIDAY[weekday] ?? 0;
  const fridayUtc = new Date(Date.UTC(year, month - 1, day - offset));
  const weekKey = `${fridayUtc.getUTCFullYear()}-${String(
    fridayUtc.getUTCMonth() + 1
  ).padStart(2, '0')}-${String(fridayUtc.getUTCDate()).padStart(2, '0')}`;

  return { dayKey, weekKey };
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

async function deriveMemberIdentity(competitorId: string) {
  const hash = (await sha256Hex(`comp-v1:${competitorId}`)).slice(0, 16);
  const tag = String((Number.parseInt(hash.slice(0, 4), 16) % 900) + 100);
  return { memberHash: hash, memberTag: tag };
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
}

function generateHalaqahCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += HALAQAH_CODE_ALPHABET[bytes[i] % HALAQAH_CODE_ALPHABET.length];
  }
  return out;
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

function toCount(raw: unknown): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
}

function parseHgetAllTracks(raw: unknown): Record<TrackId, number> {
  const out: Record<TrackId, number> = {
    quran: 0,
    tafsir: 0,
    hadith: 0,
    seerah_fiqh: 0,
  };
  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) {
      const k = String(raw[i]) as TrackId;
      if (VALID_TRACKS.has(k)) {
        out[k] = toCount(raw[i + 1]);
      }
    }
  } else if (raw && typeof raw === 'object') {
    for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
      if (VALID_TRACKS.has(key as TrackId)) {
        out[key as TrackId] = toCount(val);
      }
    }
  }
  return out;
}

function parseZsetPairs(raw: unknown): Array<{ hash: string; score: number }> {
  if (!Array.isArray(raw)) return [];
  const pairs: Array<{ hash: string; score: number }> = [];
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const hash = String(raw[i] ?? '').trim();
    const score = Number(raw[i + 1]);
    if (hash && Number.isFinite(score) && score >= 0) {
      pairs.push({ hash, score: Math.round(score) });
    }
  }
  return pairs;
}

function buildLeaderboard(
  pairs: Array<{ hash: string; score: number }>,
  rawProfiles: unknown,
  selfHash: string
): LeaderboardEntry[] {
  const profilesArr = Array.isArray(rawProfiles) ? rawProfiles : [];
  return pairs.map((pair, idx) => {
    let parsed: StoredProfile = {};
    const rawJson = profilesArr[idx];
    if (typeof rawJson === 'string' && rawJson.trim()) {
      try {
        parsed = JSON.parse(rawJson) as StoredProfile;
      } catch {
        parsed = {};
      }
    }
    const fallbackTag = String(
      (Number.parseInt(pair.hash.slice(0, 4) || '64', 16) % 900) + 100
    );
    const isHidden = Boolean(parsed.hidden) || !parsed.name?.trim();
    return {
      rank: idx + 1,
      memberTag: typeof parsed.tag === 'string' && parsed.tag ? parsed.tag : fallbackTag,
      displayName: isHidden ? '' : sanitizeName(parsed.name),
      isHidden,
      isSelf: Boolean(selfHash) && pair.hash === selfHash,
      weeklyPoints: pair.score,
      streakDays: Math.min(365, Math.max(0, Number(parsed.streak) || 0)),
      tracksBalancedCount: Math.min(4, Math.max(0, Number(parsed.tracksCount) || 0)),
      badgesCount: Math.min(9, Math.max(0, Number(parsed.badgesCount) || 0)),
      khatmahCount: Math.min(100, Math.max(0, Number(parsed.khatmahCount) || 0)),
    };
  });
}

async function fetchCompetitionSnapshot(
  redisUrl: string,
  redisToken: string,
  opts: {
    dayKey: string;
    weekKey: string;
    selfHash: string;
    halaqahCode: string;
  }
) {
  const { dayKey, weekKey, selfHash, halaqahCode } = opts;

  const baseCmds: Array<Array<string | number>> = [
    ['GET', `comp:community:day:${dayKey}:minutes`],
    ['PFCOUNT', `comp:community:day:${dayKey}:users`],
    ['GET', `comp:community:week:${weekKey}:minutes`],
    ['HGETALL', `comp:community:week:${weekKey}:tracks`],
    ['ZREVRANGE', `comp:lb:week:${weekKey}`, 0, 19, 'WITHSCORES'],
  ];

  const selfOffset = baseCmds.length;
  if (selfHash) {
    baseCmds.push(['ZREVRANK', `comp:lb:week:${weekKey}`, selfHash]);
    baseCmds.push(['ZSCORE', `comp:lb:week:${weekKey}`, selfHash]);
  }

  const halaqahOffset = baseCmds.length;
  const hasHalaqah = HALAQAH_CODE_RE.test(halaqahCode);
  if (hasHalaqah) {
    baseCmds.push(['GET', `comp:halaqah:meta:${halaqahCode}`]);
    baseCmds.push([
      'ZREVRANGE',
      `comp:halaqah:lb:${halaqahCode}:${weekKey}`,
      0,
      49,
      'WITHSCORES',
    ]);
  }

  const firstRes = await upstashPipeline(redisUrl, redisToken, baseCmds);
  if (!firstRes) return null;

  const globalPairs = parseZsetPairs(firstRes[4]?.result);
  const selfRankRaw = selfHash ? firstRes[selfOffset]?.result : null;
  const selfScoreRaw = selfHash ? firstRes[selfOffset + 1]?.result : null;
  const selfRank =
    typeof selfRankRaw === 'number' && selfRankRaw >= 0 ? selfRankRaw + 1 : null;
  const selfPoints =
    selfScoreRaw !== null && selfScoreRaw !== undefined
      ? toCount(selfScoreRaw)
      : null;

  let halaqahMeta: { code: string; name: string } | null = null;
  let halaqahPairs: Array<{ hash: string; score: number }> = [];
  if (hasHalaqah) {
    const rawMeta = firstRes[halaqahOffset]?.result;
    if (typeof rawMeta === 'string' && rawMeta.trim()) {
      try {
        const parsed = JSON.parse(rawMeta) as { code?: string; name?: string };
        if (parsed.code && parsed.name) {
          halaqahMeta = { code: parsed.code, name: parsed.name };
        }
      } catch {
        halaqahMeta = null;
      }
    }
    if (halaqahMeta) {
      halaqahPairs = parseZsetPairs(firstRes[halaqahOffset + 1]?.result);
    }
  }

  // Fetch profile metadata for Global & Halaqah entries
  const profileCmds: Array<Array<string>> = [];
  const globalProfilesIdx = globalPairs.length > 0 ? profileCmds.length : -1;
  if (globalPairs.length > 0) {
    profileCmds.push([
      'HMGET',
      `comp:profiles:${weekKey}`,
      ...globalPairs.map((p) => p.hash),
    ]);
  }
  const halaqahProfilesIdx =
    halaqahMeta && halaqahPairs.length > 0 ? profileCmds.length : -1;
  if (halaqahMeta && halaqahPairs.length > 0) {
    profileCmds.push([
      'HMGET',
      `comp:halaqah:profiles:${halaqahMeta.code}`,
      ...halaqahPairs.map((p) => p.hash),
    ]);
  }

  const profileRes =
    profileCmds.length > 0
      ? await upstashPipeline(redisUrl, redisToken, profileCmds)
      : [];

  const globalLeaderboard = buildLeaderboard(
    globalPairs,
    globalProfilesIdx >= 0 ? profileRes?.[globalProfilesIdx]?.result : [],
    selfHash
  );

  const halaqahLeaderboard = halaqahMeta
    ? buildLeaderboard(
        halaqahPairs,
        halaqahProfilesIdx >= 0 ? profileRes?.[halaqahProfilesIdx]?.result : [],
        selfHash
      )
    : [];

  return {
    configured: true,
    weekKey,
    dayKey,
    community: {
      todayMinutes: toCount(firstRes[0]?.result),
      todayCompetitors: toCount(firstRes[1]?.result),
      weekMinutes: toCount(firstRes[2]?.result),
      trackMinutes: parseHgetAllTracks(firstRes[3]?.result),
    },
    globalLeaderboard,
    selfRank,
    selfPoints,
    halaqah: halaqahMeta
      ? {
          code: halaqahMeta.code,
          name: halaqahMeta.name,
          leaderboard: halaqahLeaderboard,
        }
      : null,
  };
}

export default async function handler(req: Request): Promise<Response> {
  const headers = {
    'content-type': 'application/json',
    'cache-control': 'no-store',
  };

  const redisUrl =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const redisToken =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (!redisUrl || !redisToken) {
    return new Response(JSON.stringify({ configured: false }), {
      status: 200,
      headers,
    });
  }

  const { dayKey, weekKey } = getCairoDayAndWeekKeys();

  if (req.method === 'GET') {
    const url = new URL(req.url);
    const competitorId = (url.searchParams.get('competitorId') || '').trim().slice(0, 128);
    const halaqahParam = (url.searchParams.get('halaqah') || '')
      .trim()
      .toUpperCase();
    const halaqahCode = HALAQAH_CODE_RE.test(halaqahParam) ? halaqahParam : '';
    const selfIdentity = competitorId
      ? await deriveMemberIdentity(competitorId)
      : { memberHash: '', memberTag: '' };

    const snapshot = await fetchCompetitionSnapshot(redisUrl, redisToken, {
      dayKey,
      weekKey,
      selfHash: selfIdentity.memberHash,
      halaqahCode,
    });

    if (!snapshot) {
      return new Response(JSON.stringify({ configured: false }), {
        status: 200,
        headers,
      });
    }

    return new Response(JSON.stringify(snapshot), { status: 200, headers });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ configured: true, ok: false }), {
      status: 405,
      headers,
    });
  }

  // Per-IP hourly rate limiting
  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'anon';
  const hourBucket = new Date().toISOString().slice(0, 13);
  const ipHash = await sha256Hex(clientIp);
  const rlKey = `comp:rl:${hourBucket}:${ipHash}`;

  const rlRes = await upstashPipeline(redisUrl, redisToken, [
    ['INCR', rlKey],
    ['EXPIRE', rlKey, 3600],
  ]);

  if (!rlRes) {
    return new Response(JSON.stringify({ configured: false }), {
      status: 200,
      headers,
    });
  }

  if ((Number(rlRes[0]?.result) || 0) > RATE_LIMIT_MAX_PER_HOUR) {
    return new Response(JSON.stringify({ configured: true, rateLimited: true }), {
      status: 429,
      headers: { ...headers, 'retry-after': '3600' },
    });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return new Response(
      JSON.stringify({ configured: true, ok: false, error: 'invalid_json' }),
      { status: 400, headers }
    );
  }

  const action = typeof body.action === 'string' ? body.action : '';
  const rawCompetitorId =
    typeof body.competitorId === 'string' ? body.competitorId.trim().slice(0, 128) : '';

  if (!rawCompetitorId) {
    return new Response(
      JSON.stringify({ configured: true, ok: false, error: 'missing_competitor_id' }),
      { status: 400, headers }
    );
  }

  const { memberHash, memberTag } = await deriveMemberIdentity(rawCompetitorId);

  const weeklyPoints = Math.min(
    25000,
    Math.max(0, Math.round(Number(body.weeklyPoints) || 0))
  );
  const streakDays = Math.min(365, Math.max(0, Math.round(Number(body.streakDays) || 0)));
  const tracksBalancedCount = Math.min(
    4,
    Math.max(0, Math.round(Number(body.tracksBalancedCount) || 0))
  );
  const badgesCount = Math.min(
    9,
    Math.max(0, Math.round(Number(body.badgesCount) || 0))
  );
  const khatmahCount = Math.min(
    100,
    Math.max(0, Math.round(Number(body.khatmahCount) || 0))
  );
  const displayName = sanitizeName(body.displayName);
  const isHiddenMode = Boolean(body.isHiddenMode) || !displayName;
  const optedInGlobal = body.optedInGlobal !== false;

  const profileJson = JSON.stringify({
    name: isHiddenMode ? '' : displayName,
    hidden: isHiddenMode,
    tag: memberTag,
    streak: streakDays,
    tracksCount: tracksBalancedCount,
    badgesCount,
    khatmahCount,
  } satisfies StoredProfile);

  if (action === 'create_halaqah') {
    const halaqahName =
      typeof body.halaqahName === 'string'
        ? sanitizeName(body.halaqahName).slice(0, 40)
        : '';
    if (halaqahName.length < 2) {
      return new Response(
        JSON.stringify({ configured: true, ok: false, error: 'invalid_name' }),
        { status: 400, headers }
      );
    }

    let createdCode = '';
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const candidate = generateHalaqahCode();
      const metaJson = JSON.stringify({
        code: candidate,
        name: halaqahName,
        createdAt: new Date().toISOString(),
      });
      const createRes = await upstashPipeline(redisUrl, redisToken, [
        ['SET', `comp:halaqah:meta:${candidate}`, metaJson, 'EX', HALAQAH_TTL_SECONDS, 'NX'],
      ]);
      if (createRes?.[0]?.result === 'OK') {
        createdCode = candidate;
        break;
      }
    }

    if (!createdCode) {
      return new Response(
        JSON.stringify({ configured: true, ok: false, error: 'create_failed' }),
        { status: 500, headers }
      );
    }

    await upstashPipeline(redisUrl, redisToken, [
      ['ZADD', `comp:halaqah:lb:${createdCode}:${weekKey}`, weeklyPoints, memberHash],
      ['EXPIRE', `comp:halaqah:lb:${createdCode}:${weekKey}`, WEEKLY_TTL_SECONDS],
      ['HSET', `comp:halaqah:profiles:${createdCode}`, memberHash, profileJson],
      ['EXPIRE', `comp:halaqah:profiles:${createdCode}`, HALAQAH_TTL_SECONDS],
    ]);

    const snapshot = await fetchCompetitionSnapshot(redisUrl, redisToken, {
      dayKey,
      weekKey,
      selfHash: memberHash,
      halaqahCode: createdCode,
    });

    return new Response(
      JSON.stringify({
        ok: true,
        ...(snapshot ?? { configured: false }),
      }),
      { status: 200, headers }
    );
  }

  if (action === 'join_halaqah') {
    const rawCode = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (!HALAQAH_CODE_RE.test(rawCode)) {
      return new Response(
        JSON.stringify({ configured: true, ok: false, error: 'invalid_code' }),
        { status: 400, headers }
      );
    }

    const metaRes = await upstashPipeline(redisUrl, redisToken, [
      ['GET', `comp:halaqah:meta:${rawCode}`],
    ]);
    const rawMeta = metaRes?.[0]?.result;
    if (typeof rawMeta !== 'string' || !rawMeta.trim()) {
      return new Response(
        JSON.stringify({ configured: true, ok: false, error: 'not_found' }),
        { status: 404, headers }
      );
    }

    await upstashPipeline(redisUrl, redisToken, [
      ['ZADD', `comp:halaqah:lb:${rawCode}:${weekKey}`, weeklyPoints, memberHash],
      ['EXPIRE', `comp:halaqah:lb:${rawCode}:${weekKey}`, WEEKLY_TTL_SECONDS],
      ['HSET', `comp:halaqah:profiles:${rawCode}`, memberHash, profileJson],
      ['EXPIRE', `comp:halaqah:profiles:${rawCode}`, HALAQAH_TTL_SECONDS],
    ]);

    const snapshot = await fetchCompetitionSnapshot(redisUrl, redisToken, {
      dayKey,
      weekKey,
      selfHash: memberHash,
      halaqahCode: rawCode,
    });

    return new Response(
      JSON.stringify({
        ok: true,
        ...(snapshot ?? { configured: false }),
      }),
      { status: 200, headers }
    );
  }

  if (action === 'sync') {
    const deltaMinutes = Math.min(
      5,
      Math.max(0, Math.round(Number(body.deltaMinutes) || 0))
    );
    const trackId =
      typeof body.trackId === 'string' && VALID_TRACKS.has(body.trackId as TrackId)
        ? (body.trackId as TrackId)
        : 'quran';
    const halaqahCodes = Array.isArray(body.halaqahCodes)
      ? body.halaqahCodes
          .filter(
            (c): c is string =>
              typeof c === 'string' && HALAQAH_CODE_RE.test(c.trim().toUpperCase())
          )
          .map((c) => c.trim().toUpperCase())
          .slice(0, 10)
      : [];
    const activeHalaqahRaw =
      typeof body.activeHalaqahCode === 'string'
        ? body.activeHalaqahCode.trim().toUpperCase()
        : '';
    const activeHalaqahCode = HALAQAH_CODE_RE.test(activeHalaqahRaw)
      ? activeHalaqahRaw
      : '';

    let allowCommunityIncrement = false;
    if (deltaMinutes > 0) {
      const dedupeRes = await upstashPipeline(redisUrl, redisToken, [
        ['SET', `comp:min-dedupe:${memberHash}`, '1', 'EX', 45, 'NX'],
      ]);
      allowCommunityIncrement = dedupeRes?.[0]?.result === 'OK';
    }

    const writeCmds: Array<Array<string | number>> = [];
    if (allowCommunityIncrement && deltaMinutes > 0) {
      const dayMinutesKey = `comp:community:day:${dayKey}:minutes`;
      const dayUsersKey = `comp:community:day:${dayKey}:users`;
      const weekMinutesKey = `comp:community:week:${weekKey}:minutes`;
      const weekTracksKey = `comp:community:week:${weekKey}:tracks`;
      writeCmds.push(
        ['INCRBY', dayMinutesKey, deltaMinutes],
        ['EXPIRE', dayMinutesKey, DAILY_TTL_SECONDS],
        ['PFADD', dayUsersKey, memberHash],
        ['EXPIRE', dayUsersKey, DAILY_TTL_SECONDS],
        ['INCRBY', weekMinutesKey, deltaMinutes],
        ['EXPIRE', weekMinutesKey, WEEKLY_TTL_SECONDS],
        ['HINCRBY', weekTracksKey, trackId, deltaMinutes],
        ['EXPIRE', weekTracksKey, WEEKLY_TTL_SECONDS]
      );
    }

    if (optedInGlobal && weeklyPoints > 0) {
      writeCmds.push(
        ['ZADD', `comp:lb:week:${weekKey}`, weeklyPoints, memberHash],
        ['EXPIRE', `comp:lb:week:${weekKey}`, WEEKLY_TTL_SECONDS],
        ['HSET', `comp:profiles:${weekKey}`, memberHash, profileJson],
        ['EXPIRE', `comp:profiles:${weekKey}`, WEEKLY_TTL_SECONDS]
      );
    } else if (!optedInGlobal) {
      writeCmds.push(['ZREM', `comp:lb:week:${weekKey}`, memberHash]);
    }

    for (const code of halaqahCodes) {
      writeCmds.push(
        ['ZADD', `comp:halaqah:lb:${code}:${weekKey}`, weeklyPoints, memberHash],
        ['EXPIRE', `comp:halaqah:lb:${code}:${weekKey}`, WEEKLY_TTL_SECONDS],
        ['HSET', `comp:halaqah:profiles:${code}`, memberHash, profileJson],
        ['EXPIRE', `comp:halaqah:profiles:${code}`, HALAQAH_TTL_SECONDS]
      );
    }

    if (writeCmds.length > 0) {
      await upstashPipeline(redisUrl, redisToken, writeCmds);
    }

    const snapshot = await fetchCompetitionSnapshot(redisUrl, redisToken, {
      dayKey,
      weekKey,
      selfHash: memberHash,
      halaqahCode: activeHalaqahCode,
    });

    return new Response(
      JSON.stringify({
        ok: true,
        ...(snapshot ?? { configured: false }),
      }),
      { status: 200, headers }
    );
  }

  return new Response(
    JSON.stringify({ configured: true, ok: false, error: 'unsupported_action' }),
    { status: 400, headers }
  );
}
