export const config = {
  runtime: 'edge',
};

interface UpstashPipelineItem {
  result?: unknown;
  error?: string;
}

interface TrendingEntry {
  stationId: string;
  plays: number;
}

const VALID_STATION_ID_RE = /^[a-zA-Z0-9._:-]{1,120}$/;
const BROKEN_THRESHOLD = 3;

function getCairoDayKey(now = new Date()): string {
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
  return `${year}-${month}-${day}`;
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

function parseZRevRangeWithScores(raw: unknown): TrendingEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: TrendingEntry[] = [];
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const stationId = String(raw[i] ?? '').trim();
    const plays = Number(raw[i + 1]) || 0;
    if (stationId && plays > 0) {
      entries.push({ stationId, plays });
    }
  }
  return entries;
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

  const dayKey = getCairoDayKey();

  if (req.method === 'POST') {
    let body: { action?: unknown; stationId?: unknown } = {};
    try {
      body = (await req.json()) as { action?: unknown; stationId?: unknown };
    } catch {
      return new Response(
        JSON.stringify({ configured: true, ok: false, error: 'invalid_json' }),
        { status: 400, headers }
      );
    }

    const action = body.action;
    const stationId =
      typeof body.stationId === 'string' ? body.stationId.trim() : '';

    if (
      (action !== 'play' && action !== 'report') ||
      !VALID_STATION_ID_RE.test(stationId)
    ) {
      return new Response(
        JSON.stringify({ configured: true, ok: false, error: 'invalid_input' }),
        { status: 400, headers }
      );
    }

    const clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'anon';
    const hourBucket = new Date().toISOString().slice(0, 13);
    const ipHash = await sha256Hex(clientIp);

    if (action === 'play') {
      const dedupeKey = `stations:playdedupe:${hourBucket}:${ipHash}:${stationId}`;
      const dedupeRes = await upstashPipeline(redisUrl, redisToken, [
        ['SET', dedupeKey, '1', 'EX', 1800, 'NX'],
      ]);

      const counted = dedupeRes?.[0]?.result === 'OK';
      if (counted) {
        const dayZKey = `stations:plays:day:${dayKey}`;
        await upstashPipeline(redisUrl, redisToken, [
          ['ZINCRBY', dayZKey, 1, stationId],
          ['EXPIRE', dayZKey, 604800],
          ['ZINCRBY', 'stations:plays:all', 1, stationId],
        ]);
      }

      return new Response(
        JSON.stringify({ configured: true, ok: true, counted }),
        { status: 200, headers }
      );
    }

    const brokenSetKey = `stations:broken:${dayKey}:${stationId}`;
    const reportedSetKey = `stations:reported:${dayKey}`;
    const reportRes = await upstashPipeline(redisUrl, redisToken, [
      ['SADD', brokenSetKey, ipHash],
      ['EXPIRE', brokenSetKey, 86400],
      ['SADD', reportedSetKey, stationId],
      ['EXPIRE', reportedSetKey, 86400],
      ['SCARD', brokenSetKey],
    ]);

    const added = Number(reportRes?.[0]?.result) || 0;
    const reportCount = Number(reportRes?.[4]?.result) || 0;

    return new Response(
      JSON.stringify({
        configured: true,
        ok: true,
        alreadyReported: added === 0,
        reportCount,
        isFlaggedBroken: reportCount >= BROKEN_THRESHOLD,
      }),
      { status: 200, headers }
    );
  }

  // GET /api/station-pulse
  const dayZKey = `stations:plays:day:${dayKey}`;
  const reportedSetKey = `stations:reported:${dayKey}`;

  const pulseRes = await upstashPipeline(redisUrl, redisToken, [
    ['ZREVRANGE', dayZKey, 0, 9, 'WITHSCORES'],
    ['ZREVRANGE', 'stations:plays:all', 0, 9, 'WITHSCORES'],
    ['SMEMBERS', reportedSetKey],
  ]);

  if (!pulseRes) {
    return new Response(JSON.stringify({ configured: false }), {
      status: 200,
      headers,
    });
  }

  const trendingToday = parseZRevRangeWithScores(pulseRes[0]?.result);
  const trendingAllTime = parseZRevRangeWithScores(pulseRes[1]?.result);
  const rawReportedIds = Array.isArray(pulseRes[2]?.result)
    ? pulseRes[2].result
        .map((id) => String(id).trim())
        .filter((id) => VALID_STATION_ID_RE.test(id))
        .slice(0, 100)
    : [];

  const reportCounts: Record<string, number> = {};
  const reportedBrokenIds: string[] = [];

  if (rawReportedIds.length > 0) {
    const countRes = await upstashPipeline(
      redisUrl,
      redisToken,
      rawReportedIds.map((id) => ['SCARD', `stations:broken:${dayKey}:${id}`])
    );

    rawReportedIds.forEach((id, idx) => {
      const count = Number(countRes?.[idx]?.result) || 0;
      if (count > 0) {
        reportCounts[id] = count;
        if (count >= BROKEN_THRESHOLD) {
          reportedBrokenIds.push(id);
        }
      }
    });
  }

  return new Response(
    JSON.stringify({
      configured: true,
      dayKey,
      trendingToday,
      trendingAllTime,
      reportCounts,
      reportedBrokenIds,
    }),
    { status: 200, headers }
  );
}
