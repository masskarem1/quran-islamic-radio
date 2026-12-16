export const config = {
  runtime: 'edge',
};

interface ConciergeHistoryItem {
  role?: unknown;
  text?: unknown;
}

interface ConciergeRequestBody {
  prompt?: string;
  language?: 'ar' | 'en';
  history?: ConciergeHistoryItem[];
  candidates?: Array<{
    id: string;
    nameAr: string;
    nameEn: string;
    category: string;
  }>;
  nextPrayer?: string | null;
  nextPrayerTime?: string | null;
  todayMinutes?: number;
}

interface ConciergeModelOutput {
  reply: string;
  showStations: boolean;
  playStationId: string | null;
  sleepMinutes: number | null;
}

interface UpstashPipelineItem {
  result?: unknown;
  error?: string;
}

const RATE_LIMIT_MAX_PER_HOUR = 25;
const CACHE_TTL_SECONDS = 6 * 60 * 60;
const DYNAMIC_PROMPT_RE =
  /(صلا|اذان|أذان|فجر|ظهر|عصر|مغرب|عشاء|prayer|adhan|fajr|dhuhr|asr|maghrib|isha|احصائ|سمعت|هدفي|سلسله|دقيق|stats|goal|streak|minutes|progress)/i;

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

function parseConciergeJson(raw: string): ConciergeModelOutput {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as {
      reply?: unknown;
      showStations?: unknown;
      playStationId?: unknown;
      sleepMinutes?: unknown;
    };
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.reply === 'string' &&
      parsed.reply.trim()
    ) {
      const playStationId =
        typeof parsed.playStationId === 'string' && parsed.playStationId.trim()
          ? parsed.playStationId.trim()
          : null;
      const sleepRaw = Number(parsed.sleepMinutes);
      const sleepMinutes =
        Number.isFinite(sleepRaw) && sleepRaw >= 1 && sleepRaw <= 240
          ? Math.round(sleepRaw)
          : null;

      return {
        reply: parsed.reply.trim(),
        showStations: parsed.showStations !== false,
        playStationId,
        sleepMinutes,
      };
    }
  } catch {
    // Fall back to raw text when response is not structured JSON
  }

  return {
    reply: raw.trim(),
    showStations: true,
    playStationId: null,
    sleepMinutes: null,
  };
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ configured: false }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;

  if (!geminiKey && !openAiKey) {
    return new Response(JSON.stringify({ configured: false }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  try {
    const body = (await req.json()) as ConciergeRequestBody;
    const prompt = (body.prompt || '').slice(0, 400);
    const lang = body.language === 'en' ? 'English' : 'Arabic';
    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is { role: 'user' | 'assistant'; text: string } =>
              Boolean(item) &&
              (item.role === 'user' || item.role === 'assistant') &&
              typeof item.text === 'string' &&
              item.text.trim().length > 0
          )
          .slice(-4)
          .map((item) => ({
            role: item.role,
            text: item.text.trim().slice(0, 240),
          }))
      : [];
    const candidates = (body.candidates || []).slice(0, 6);
    const candidateList = candidates
      .map((c) => `- [id=${c.id}] ${c.nameAr} (${c.nameEn}) [${c.category}]`)
      .join('\n');

    const redisUrl =
      process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const redisToken =
      process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
    const canCache =
      history.length === 0 &&
      prompt.trim().length > 0 &&
      !DYNAMIC_PROMPT_RE.test(prompt);
    let cacheKey: string | null = null;

    if (redisUrl && redisToken) {
      const clientIp =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        req.headers.get('x-real-ip') ||
        'anon';
      const hourBucket = new Date().toISOString().slice(0, 13);
      const ipHash = await sha256Hex(clientIp);
      const rlKey = `ai:rl:${hourBucket}:${ipHash}`;

      if (canCache) {
        const candidateSig = candidates.map((c) => c.id).join(',');
        const queryHash = await sha256Hex(
          `${lang}|${prompt.trim().toLowerCase()}|${candidateSig}`
        );
        cacheKey = `ai:cache:v1:${queryHash}`;
      }

      const pipelineCommands: Array<Array<string | number>> = [
        ['INCR', rlKey],
        ['EXPIRE', rlKey, 3600],
      ];
      if (cacheKey) {
        pipelineCommands.push(['GET', cacheKey]);
      }

      const redisRes = await upstashPipeline(redisUrl, redisToken, pipelineCommands);
      if (redisRes) {
        const hits = Number(redisRes[0]?.result) || 0;
        if (hits > RATE_LIMIT_MAX_PER_HOUR) {
          return new Response(
            JSON.stringify({ configured: false, rateLimited: true }),
            {
              status: 429,
              headers: {
                'content-type': 'application/json',
                'retry-after': '3600',
              },
            }
          );
        }

        const cachedRaw = cacheKey ? redisRes[2]?.result : null;
        if (typeof cachedRaw === 'string' && cachedRaw.trim()) {
          try {
            const cachedParsed = JSON.parse(cachedRaw) as Partial<ConciergeModelOutput>;
            if (typeof cachedParsed.reply === 'string' && cachedParsed.reply.trim()) {
              return new Response(
                JSON.stringify({
                  configured: true,
                  reply: cachedParsed.reply.trim(),
                  showStations: cachedParsed.showStations !== false,
                  playStationId:
                    typeof cachedParsed.playStationId === 'string'
                      ? cachedParsed.playStationId
                      : null,
                  sleepMinutes:
                    typeof cachedParsed.sleepMinutes === 'number'
                      ? cachedParsed.sleepMinutes
                      : null,
                  cached: true,
                }),
                { status: 200, headers: { 'content-type': 'application/json' } }
              );
            }
          } catch {
            // Ignore malformed cache entry and regenerate cleanly
          }
        }
      }
    }

    const writeCacheAndRespond = async (
      parsed: ConciergeModelOutput,
      model?: string
    ): Promise<Response> => {
      if (redisUrl && redisToken && canCache && cacheKey) {
        await upstashPipeline(redisUrl, redisToken, [
          ['SET', cacheKey, JSON.stringify(parsed), 'EX', CACHE_TTL_SECONDS],
        ]);
      }
      return new Response(
        JSON.stringify({
          configured: true,
          reply: parsed.reply,
          showStations: parsed.showStations,
          playStationId: parsed.playStationId,
          sleepMinutes: parsed.sleepMinutes,
          cached: false,
          ...(model ? { model } : {}),
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    };

    const systemInstruction = [
      `You are a concise, respectful assistant for Quran & Islamic Radio (إذاعات القرآن الكريم والإذاعات الإسلامية) responding in ${lang}.`,
      `This app contains ONLY Holy Quran and verified Islamic radio stations (recitations, tafsir, adhkar, translations, Islamic lessons) — it has NO music, entertainment, news, or non-Islamic stations.`,
      `Next prayer: ${body.nextPrayer ?? 'unknown'} at ${body.nextPrayerTime ?? 'unknown'}.`,
      `Today's listening time: ${body.todayMinutes ?? 0} minutes.`,
      `Available matching stations:\n${candidateList || '(none)'}`,
      `Answer the user's question directly and accurately in 1-3 concise sentences in ${lang}.`,
      `Return ONLY valid JSON with this exact shape: {"reply": "...", "showStations": true|false, "playStationId": null|"<id>", "sleepMinutes": null|<1..240>}.`,
      `Set "showStations": true ONLY when recommending or playing matching stations; set "showStations": false for general Q&A, negations (like asking if there are non-Islamic or music stations), sleep timer changes, or when none of the candidates fit.`,
      `Set "playStationId" to a matching candidate id ONLY when the user explicitly asks to play or switch to a station (including follow-ups like "play it"). Otherwise null.`,
      `Set "sleepMinutes" to an integer between 1 and 240 ONLY when the user asks to set a sleep timer (e.g. half an hour -> 30). Otherwise null.`,
    ].join('\n');

    if (geminiKey) {
      const geminiContents = [
        ...history.map((h) => ({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: h.text }],
        })),
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ];

      const geminiAttempts: Array<{
        model: string;
        thinkingConfig?: Record<string, unknown>;
      }> = [
        {
          model: 'gemini-3.5-flash-lite',
          thinkingConfig: { thinkingLevel: 'minimal' },
        },
        {
          model: 'gemini-2.5-flash-lite',
        },
      ];

      for (const attempt of geminiAttempts) {
        const generationConfig: Record<string, unknown> = {
          maxOutputTokens: 300,
          temperature: 0.2,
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
              system_instruction: {
                parts: [{ text: systemInstruction }],
              },
              contents: geminiContents,
              generationConfig,
            }),
          }
        );

        if (!gemRes.ok) {
          console.error('[ai-concierge] Gemini non-OK:', attempt.model, gemRes.status);
          continue;
        }

        const gemJson = (await gemRes.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText =
          gemJson.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (rawText) {
          const parsed = parseConciergeJson(rawText);
          if (parsed.reply) {
            return await writeCacheAndRespond(parsed, attempt.model);
          }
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
          max_tokens: 300,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemInstruction },
            ...history.map((h) => ({ role: h.role, content: h.text })),
            { role: 'user', content: prompt },
          ],
        }),
      });

      if (oaiRes.ok) {
        const oaiJson = (await oaiRes.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = oaiJson.choices?.[0]?.message?.content?.trim();
        if (rawText) {
          const parsed = parseConciergeJson(rawText);
          if (parsed.reply) {
            return await writeCacheAndRespond(parsed, 'gpt-4o-mini');
          }
        }
      }
    }
  } catch {
    // Fall back silently to local concierge
  }

  return new Response(JSON.stringify({ configured: false }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}
