export const config = {
  runtime: 'edge',
};

interface HistoryEntry {
  key: string;
  visits: number;
}

interface UpstashPipelineItem {
  result?: unknown;
  error?: string;
}

const POST_RATE_LIMIT_MAX_PER_HOUR = 30;
const VISIT_DEDUPE_SECONDS = 600; // 10 minutes per visitor hash

function getCairoDateKeys(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }

  const year = map.year || String(now.getUTCFullYear());
  const month = map.month || String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = map.day || String(now.getUTCDate()).padStart(2, '0');

  return {
    dayKey: `${year}-${month}-${day}`,
    monthKey: `${year}-${month}`,
    yearKey: year,
  };
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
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

function parseHgetAll(raw: unknown, limit: number): HistoryEntry[] {
  const entries: HistoryEntry[] = [];

  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) {
      const key = String(raw[i]);
      const visits = Number(raw[i + 1]) || 0;
      entries.push({ key, visits });
    }
  } else if (raw && typeof raw === 'object') {
    for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
      entries.push({ key, visits: Number(val) || 0 });
    }
  }

  return entries
    .sort((a, b) => b.key.localeCompare(a.key))
    .slice(0, limit);
}

function toCount(raw: unknown): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 0;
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

  const { dayKey, monthKey, yearKey } = getCairoDateKeys();
  const isPost = req.method === 'POST';

  let visitorHash = '';
  let shouldWrite = false;

  if (isPost) {
    let clientVisitorId = '';
    try {
      const body = (await req.json()) as { visitorId?: string };
      if (typeof body?.visitorId === 'string') {
        clientVisitorId = body.visitorId.trim().slice(0, 128);
      }
    } catch {
      // Ignore missing/invalid JSON body
    }

    const clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'anon';
    const fallbackIdentity = `${clientIp}|${req.headers.get('user-agent') ?? 'ua'}`;
    visitorHash = await sha256Hex(clientVisitorId || fallbackIdentity);

    const hourBucket = new Date().toISOString().slice(0, 13);
    const ipHash = await sha256Hex(clientIp);
    const rlKey = `visitors:rl:${hourBucket}:${ipHash}`;
    const dedupeKey = `visitors:dedupe:${dayKey}:${visitorHash}`;

    const guardRes = await upstashPipeline(redisUrl, redisToken, [
      ['INCR', rlKey],
      ['EXPIRE', rlKey, 3600],
      ['SET', dedupeKey, '1', 'EX', VISIT_DEDUPE_SECONDS, 'NX'],
    ]);

    if (!guardRes) {
      return new Response(JSON.stringify({ configured: false }), {
        status: 200,
        headers,
      });
    }

    const hits = Number(guardRes[0]?.result) || 0;
    if (hits > POST_RATE_LIMIT_MAX_PER_HOUR) {
      return new Response(
        JSON.stringify({ configured: true, rateLimited: true }),
        {
          status: 429,
          headers: {
            ...headers,
            'retry-after': '3600',
          },
        }
      );
    }

    shouldWrite = guardRes[2]?.result === 'OK';
  }

  const readCommands: Array<Array<string>> = [
    ['PFCOUNT', `visitors:u:day:${dayKey}`],
    ['PFCOUNT', `visitors:u:month:${monthKey}`],
    ['PFCOUNT', `visitors:u:year:${yearKey}`],
    ['PFCOUNT', 'visitors:u:forever'],
    ['HGETALL', 'visitors:v:daily'],
    ['HGETALL', 'visitors:v:monthly'],
    ['HGETALL', 'visitors:v:yearly'],
    ['GET', 'visitors:v:forever'],
  ];

  const writeCommands: Array<Array<string | number>> = shouldWrite
    ? [
        ['PFADD', `visitors:u:day:${dayKey}`, visitorHash],
        ['PFADD', `visitors:u:month:${monthKey}`, visitorHash],
        ['PFADD', `visitors:u:year:${yearKey}`, visitorHash],
        ['PFADD', 'visitors:u:forever', visitorHash],
        ['HINCRBY', 'visitors:v:daily', dayKey, 1],
        ['HINCRBY', 'visitors:v:monthly', monthKey, 1],
        ['HINCRBY', 'visitors:v:yearly', yearKey, 1],
        ['INCR', 'visitors:v:forever'],
      ]
    : [];

  const commands = [...writeCommands, ...readCommands];
  const results = await upstashPipeline(redisUrl, redisToken, commands);

  if (!results) {
    return new Response(JSON.stringify({ configured: false }), {
      status: 200,
      headers,
    });
  }

  const offset = writeCommands.length;

  const dailyHistory = parseHgetAll(results[offset + 4]?.result, 30);
  const monthlyHistory = parseHgetAll(results[offset + 5]?.result, 24);
  const yearlyHistory = parseHgetAll(results[offset + 6]?.result, 50);

  const todayVisits =
    dailyHistory.find((entry) => entry.key === dayKey)?.visits ?? 0;
  const monthVisits =
    monthlyHistory.find((entry) => entry.key === monthKey)?.visits ?? 0;
  const yearVisits =
    yearlyHistory.find((entry) => entry.key === yearKey)?.visits ?? 0;
  const foreverVisits = toCount(results[offset + 7]?.result);

  return new Response(
    JSON.stringify({
      configured: true,
      timezone: 'Africa/Cairo',
      keys: { day: dayKey, month: monthKey, year: yearKey },
      unique: {
        today: toCount(results[offset + 0]?.result),
        month: toCount(results[offset + 1]?.result),
        year: toCount(results[offset + 2]?.result),
        forever: toCount(results[offset + 3]?.result),
      },
      visits: {
        today: todayVisits,
        month: monthVisits,
        year: yearVisits,
        forever: foreverVisits,
      },
      history: {
        daily: dailyHistory,
        monthly: monthlyHistory,
        yearly: yearlyHistory,
      },
    }),
    { status: 200, headers }
  );
}
