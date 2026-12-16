export const config = {
  runtime: 'edge',
};

type TrackId = 'quran' | 'tafsir' | 'hadith' | 'seerah_fiqh';

interface QuizRequestBody {
  language?: 'ar' | 'en';
  track?: TrackId;
  stationName?: string;
  surahNumber?: number;
}

interface QuizQuestionOutput {
  id: string;
  track: TrackId;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

interface UpstashPipelineItem {
  result?: unknown;
  error?: string;
}

const VALID_TRACKS = new Set<TrackId>([
  'quran',
  'tafsir',
  'hadith',
  'seerah_fiqh',
]);
const RATE_LIMIT_MAX_PER_HOUR = 15;
const CACHE_TTL_SECONDS = 12 * 3600;

function getCairoDayKey(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return `${map.year || now.getUTCFullYear()}-${map.month || '01'}-${map.day || '01'}`;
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

function parseQuizQuestions(raw: string, track: TrackId): QuizQuestionOutput[] | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as { questions?: unknown };
    const list = Array.isArray(parsed?.questions) ? parsed.questions : null;
    if (!list || list.length === 0) return null;

    const valid: QuizQuestionOutput[] = [];
    for (let idx = 0; idx < list.length && valid.length < 3; idx += 1) {
      const item = list[idx] as Record<string, unknown>;
      const question =
        typeof item?.question === 'string' ? item.question.trim() : '';
      const explanation =
        typeof item?.explanation === 'string' ? item.explanation.trim() : '';
      const optionsRaw = Array.isArray(item?.options) ? item.options : [];
      const correctRaw = Number(item?.correctIndex);

      if (
        !question ||
        !explanation ||
        optionsRaw.length !== 4 ||
        !Number.isInteger(correctRaw) ||
        correctRaw < 0 ||
        correctRaw > 3
      ) {
        continue;
      }

      const opts = optionsRaw.map((o) =>
        typeof o === 'string' ? o.trim() : ''
      );
      if (opts.some((o) => !o)) continue;

      valid.push({
        id: `ai-${track}-${idx + 1}`,
        track,
        question,
        options: [opts[0], opts[1], opts[2], opts[3]],
        correctIndex: correctRaw,
        explanation,
      });
    }

    return valid.length === 3 ? valid : null;
  } catch {
    return null;
  }
}

export default async function handler(req: Request): Promise<Response> {
  const headers = { 'content-type': 'application/json' };

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ configured: false }), {
      status: 200,
      headers,
    });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!geminiKey && !openAiKey) {
    return new Response(JSON.stringify({ configured: false }), {
      status: 200,
      headers,
    });
  }

  try {
    const body = (await req.json()) as QuizRequestBody;
    const langCode = body.language === 'en' ? 'en' : 'ar';
    const langName = langCode === 'en' ? 'English' : 'Arabic';
    const track: TrackId = VALID_TRACKS.has(body.track as TrackId)
      ? (body.track as TrackId)
      : 'quran';
    const stationName =
      typeof body.stationName === 'string' ? body.stationName.trim().slice(0, 100) : '';
    const surahNumber =
      typeof body.surahNumber === 'number' &&
      Number.isInteger(body.surahNumber) &&
      body.surahNumber >= 1 &&
      body.surahNumber <= 114
        ? body.surahNumber
        : null;

    const redisUrl =
      process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const redisToken =
      process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
    const dayKey = getCairoDayKey();
    const cacheKey = `quiz:cache:v1:${langCode}:${track}:${
      surahNumber ?? 'general'
    }:${dayKey}`;

    if (redisUrl && redisToken) {
      const clientIp =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        req.headers.get('x-real-ip') ||
        'anon';
      const hourBucket = new Date().toISOString().slice(0, 13);
      const ipHash = await sha256Hex(clientIp);
      const rlKey = `quiz:rl:${hourBucket}:${ipHash}`;

      const redisRes = await upstashPipeline(redisUrl, redisToken, [
        ['INCR', rlKey],
        ['EXPIRE', rlKey, 3600],
        ['GET', cacheKey],
      ]);

      if (redisRes) {
        if ((Number(redisRes[0]?.result) || 0) > RATE_LIMIT_MAX_PER_HOUR) {
          return new Response(
            JSON.stringify({ configured: false, rateLimited: true }),
            {
              status: 429,
              headers: { ...headers, 'retry-after': '3600' },
            }
          );
        }
        const cachedRaw = redisRes[2]?.result;
        if (typeof cachedRaw === 'string' && cachedRaw.trim()) {
          try {
            const cachedQuestions = JSON.parse(cachedRaw) as QuizQuestionOutput[];
            if (Array.isArray(cachedQuestions) && cachedQuestions.length === 3) {
              return new Response(
                JSON.stringify({
                  configured: true,
                  questions: cachedQuestions,
                  cached: true,
                }),
                { status: 200, headers }
              );
            }
          } catch {
            // Fall through to regenerate
          }
        }
      }
    }

    const trackLabelMap: Record<TrackId, string> = {
      quran: 'Holy Quran, Surahs, virtues, and Qiraat sciences',
      tafsir: 'Tafsir of the Holy Quran and authentic scholarly meanings (Ibn Kathir / Al-Sadi / Tabari)',
      hadith: 'Authentic Prophetic Hadith & Sunnah (Sahih Al-Bukhari, Sahih Muslim, Sunan)',
      seerah_fiqh: 'Prophetic Seerah, fundamental Fiqh of worship, and Islamic etiquette',
    };

    const focusHint = surahNumber
      ? `The listener recently engaged with Surah number ${surahNumber}. Include at least 1 question connected to that Surah or Quranic theme if possible.`
      : stationName
      ? `The listener is tuned into "${stationName}". Keep questions inspiring, clear, and well-known across orthodox Sunni scholarship.`
      : '';

    const systemInstruction = [
      `You are an Islamic knowledge educator creating a 3-question beneficial quiz in ${langName}.`,
      `Topic: ${trackLabelMap[track]}.`,
      focusHint,
      `STRICT ACCURACY RULES: Every question and explanation must rely exclusively on verified, consensus Sunni Islamic knowledge (Quran, Sahihayn, authentic Sunan, well-established Seerah/Fiqh). Never cite weak/fabricated hadiths or controversial sectarian disputes.`,
      `Return ONLY valid JSON with exact structure: {"questions":[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"..."}]}.`,
      `Provide exactly 3 questions, each with exactly 4 distinct options and a concise 1-2 sentence explanation.`,
    ]
      .filter(Boolean)
      .join('\n');

    const saveCacheAndRespond = async (questions: QuizQuestionOutput[]) => {
      if (redisUrl && redisToken) {
        await upstashPipeline(redisUrl, redisToken, [
          ['SET', cacheKey, JSON.stringify(questions), 'EX', CACHE_TTL_SECONDS],
        ]);
      }
      return new Response(
        JSON.stringify({ configured: true, questions, cached: false }),
        { status: 200, headers }
      );
    };

    if (geminiKey) {
      const attempts: Array<{
        model: string;
        thinkingConfig?: Record<string, unknown>;
      }> = [
        { model: 'gemini-3.5-flash-lite', thinkingConfig: { thinkingLevel: 'minimal' } },
        { model: 'gemini-2.5-flash-lite' },
      ];

      for (const attempt of attempts) {
        const generationConfig: Record<string, unknown> = {
          maxOutputTokens: 900,
          temperature: 0.3,
          responseMimeType: 'application/json',
        };
        if (attempt.thinkingConfig) {
          generationConfig.thinkingConfig = attempt.thinkingConfig;
        }

        const gemRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${attempt.model}:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: systemInstruction }] },
              contents: [
                {
                  role: 'user',
                  parts: [{ text: `Generate 3 questions for track: ${track}.` }],
                },
              ],
              generationConfig,
            }),
          }
        );

        if (!gemRes.ok) continue;
        const gemJson = (await gemRes.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText = gemJson.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (rawText) {
          const parsed = parseQuizQuestions(rawText, track);
          if (parsed) return await saveCacheAndRespond(parsed);
        }
      }
    }

    if (openAiKey) {
      const oaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          max_tokens: 900,
          temperature: 0.3,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: `Generate 3 questions for track: ${track}.` },
          ],
        }),
      });
      if (oaiRes.ok) {
        const oaiJson = (await oaiRes.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = oaiJson.choices?.[0]?.message?.content?.trim();
        if (rawText) {
          const parsed = parseQuizQuestions(rawText, track);
          if (parsed) return await saveCacheAndRespond(parsed);
        }
      }
    }
  } catch {
    // Fall back silently to offline curated bank
  }

  return new Response(JSON.stringify({ configured: false }), {
    status: 200,
    headers,
  });
}
