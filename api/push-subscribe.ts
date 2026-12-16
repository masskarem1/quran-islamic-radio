import { createHash } from 'node:crypto';
import {
  sendNotification,
  setVapidDetails,
  type PushSubscription,
} from 'web-push';

interface ReminderPreferences {
  language?: 'ar' | 'en';
  morning?: boolean;
  evening?: boolean;
  night?: boolean;
  friday?: boolean;
}

interface UpstashPipelineItem {
  result?: unknown;
  error?: string;
}

function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex').slice(0, 32);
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

function getPushConfig() {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim() || '';
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() || '';
  const subject =
    process.env.VAPID_SUBJECT?.trim() || 'mailto:noreply@quran-islamic-radio.vercel.app';
  const redisUrl =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const redisToken =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';

  return {
    publicKey,
    privateKey,
    subject,
    redisUrl,
    redisToken,
    configured: Boolean(publicKey && privateKey && redisUrl && redisToken),
  };
}

function isValidSubscription(sub: unknown): sub is PushSubscription {
  if (!sub || typeof sub !== 'object') return false;
  const s = sub as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  return (
    typeof s.endpoint === 'string' &&
    s.endpoint.startsWith('https://') &&
    s.endpoint.length <= 2000 &&
    typeof s.keys?.p256dh === 'string' &&
    s.keys.p256dh.length > 10 &&
    typeof s.keys?.auth === 'string' &&
    s.keys.auth.length > 5
  );
}

const JSON_HEADERS = {
  'content-type': 'application/json',
  'cache-control': 'no-store',
};

export async function GET(): Promise<Response> {
  const cfg = getPushConfig();
  return new Response(
    JSON.stringify({
      configured: cfg.configured,
      publicKey: cfg.configured ? cfg.publicKey : null,
    }),
    { status: 200, headers: JSON_HEADERS }
  );
}

export async function POST(req: Request): Promise<Response> {
  const cfg = getPushConfig();
  if (!cfg.configured) {
    return new Response(JSON.stringify({ configured: false }), {
      status: 200,
      headers: JSON_HEADERS,
    });
  }

  let body: {
    action?: 'subscribe' | 'test';
    subscription?: unknown;
    preferences?: ReminderPreferences;
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return new Response(
      JSON.stringify({ configured: true, ok: false, error: 'invalid_json' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  if (!isValidSubscription(body.subscription)) {
    return new Response(
      JSON.stringify({ configured: true, ok: false, error: 'invalid_subscription' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const subId = sha256Hex(body.subscription.endpoint);
  const prefs: Required<ReminderPreferences> = {
    language: body.preferences?.language === 'en' ? 'en' : 'ar',
    morning: body.preferences?.morning !== false,
    evening: body.preferences?.evening !== false,
    night: body.preferences?.night !== false,
    friday: body.preferences?.friday !== false,
  };

  if (body.action === 'test') {
    const clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'anon';
    const hourBucket = new Date().toISOString().slice(0, 13);
    const rlKey = `push:testrl:${hourBucket}:${sha256Hex(clientIp)}`;
    const rlRes = await upstashPipeline(cfg.redisUrl, cfg.redisToken, [
      ['INCR', rlKey],
      ['EXPIRE', rlKey, 3600],
    ]);
    if (Number(rlRes?.[0]?.result) > 5) {
      return new Response(
        JSON.stringify({ configured: true, ok: false, error: 'rate_limited' }),
        { status: 429, headers: JSON_HEADERS }
      );
    }

    setVapidDetails(cfg.subject, cfg.publicKey, cfg.privateKey);
    const payload =
      prefs.language === 'en'
        ? {
            title: 'Quran & Islamic Radio',
            body: '"Verily, in the remembrance of Allah do hearts find rest." — Tap to listen live.',
            url: '/?station=maspero-7',
            tag: 'quran-test',
          }
        : {
            title: 'إذاعات القرآن والإسلام',
            body: '﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾ — تم تفعيل تذكيرات القرآن بنجاح.',
            url: '/?station=maspero-7',
            tag: 'quran-test',
          };

    try {
      await sendNotification(
        body.subscription,
        JSON.stringify(payload),
        { TTL: 300 }
      );
      return new Response(
        JSON.stringify({ configured: true, ok: true, sent: true }),
        { status: 200, headers: JSON_HEADERS }
      );
    } catch (err) {
      const statusCode = (err as { statusCode?: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        await upstashPipeline(cfg.redisUrl, cfg.redisToken, [
          ['HDEL', 'push:subs', subId],
        ]);
        return new Response(
          JSON.stringify({ configured: true, ok: false, error: 'expired' }),
          { status: 410, headers: JSON_HEADERS }
        );
      }
      return new Response(
        JSON.stringify({ configured: true, ok: false, error: 'push_failed' }),
        { status: 502, headers: JSON_HEADERS }
      );
    }
  }

  const record = {
    subscription: body.subscription,
    preferences: prefs,
    updatedAt: Date.now(),
  };

  const saveRes = await upstashPipeline(cfg.redisUrl, cfg.redisToken, [
    ['HSET', 'push:subs', subId, JSON.stringify(record)],
  ]);

  if (!saveRes) {
    return new Response(
      JSON.stringify({ configured: true, ok: false, error: 'storage_error' }),
      { status: 500, headers: JSON_HEADERS }
    );
  }

  return new Response(
    JSON.stringify({ configured: true, ok: true, subscribed: true }),
    { status: 200, headers: JSON_HEADERS }
  );
}

export async function DELETE(req: Request): Promise<Response> {
  const cfg = getPushConfig();
  if (!cfg.configured) {
    return new Response(JSON.stringify({ configured: false }), {
      status: 200,
      headers: JSON_HEADERS,
    });
  }

  let body: { endpoint?: unknown } = {};
  try {
    body = (await req.json()) as { endpoint?: unknown };
  } catch {
    return new Response(
      JSON.stringify({ configured: true, ok: false, error: 'invalid_json' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const endpoint =
    typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
  if (!endpoint.startsWith('https://')) {
    return new Response(
      JSON.stringify({ configured: true, ok: false, error: 'invalid_endpoint' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const subId = sha256Hex(endpoint);
  await upstashPipeline(cfg.redisUrl, cfg.redisToken, [
    ['HDEL', 'push:subs', subId],
  ]);

  return new Response(
    JSON.stringify({ configured: true, ok: true, unsubscribed: true }),
    { status: 200, headers: JSON_HEADERS }
  );
}
