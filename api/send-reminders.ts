import { handleSchedule } from '@vercel/schedules';
import {
  sendNotification,
  setVapidDetails,
  type PushSubscription,
} from 'web-push';

type ReminderSlot = 'morning' | 'evening' | 'night' | 'friday';

interface StoredSubscriber {
  subscription: PushSubscription;
  preferences?: {
    language?: 'ar' | 'en';
    morning?: boolean;
    evening?: boolean;
    night?: boolean;
    friday?: boolean;
  };
}

interface UpstashPipelineItem {
  result?: unknown;
  error?: string;
}

const SCHEDULE_TO_SLOT: Record<string, ReminderSlot> = {
  'quran-morning-reminder': 'morning',
  'quran-evening-reminder': 'evening',
  'quran-night-reminder': 'night',
  'quran-friday-kahf': 'friday',
};

const SLOT_MESSAGES: Record<
  ReminderSlot,
  Array<{
    ar: { title: string; body: string; url: string };
    en: { title: string; body: string; url: string };
  }>
> = {
  morning: [
    {
      ar: {
        title: 'صباح الخير والقرآن ☀️',
        body: 'ابدأ يومك ببركة تلاوة عطرة وأذكار الصباح عبر إذاعة القرآن الكريم.',
        url: '/?station=maspero-7',
      },
      en: {
        title: 'Blessed Morning with Quran ☀️',
        body: 'Start your day with peaceful Quran recitation and Morning Adhkar.',
        url: '/?station=maspero-7',
      },
    },
    {
      ar: {
        title: 'نور يومك بذكر الله 🌿',
        body: 'بضع دقائق مع القرآن في الصباح تملأ قلبك سكينة وبركة طوال اليوم.',
        url: '/?station=eg-hussary',
      },
      en: {
        title: 'Brighten Your Morning 🌿',
        body: 'A few minutes of Holy Quran fills your heart with tranquility all day.',
        url: '/?station=eg-hussary',
      },
    },
  ],
  evening: [
    {
      ar: {
        title: 'مساء السكينة والطمأنينة 🕌',
        body: '﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾ — استمع للقرآن وأذكار المساء الآن.',
        url: '/?station=maspero-7',
      },
      en: {
        title: 'Peaceful Evening Reminder 🕌',
        body: '"Verily, in the remembrance of Allah do hearts find rest." Tune in live.',
        url: '/?station=maspero-7',
      },
    },
  ],
  night: [
    {
      ar: {
        title: 'تلاوة هادئة قبل النوم 🌙',
        body: 'اختم يومك بسكينة مع القرآن الكريم وأذكار النوم — يمكنك تفعيل مؤقت النوم.',
        url: '/?station=eg-hussary',
      },
      en: {
        title: 'Serene Night Recitation 🌙',
        body: 'Unwind with calm Quran recitation & set the gentle sleep timer.',
        url: '/?station=eg-hussary',
      },
    },
  ],
  friday: [
    {
      ar: {
        title: 'جمعة مباركة — نور ما بين الجمعتين 🕌',
        body: 'لا تنسَ سورة الكهف والإكثار من الصلاة على النبي ﷺ — استمع لتلاوات الجمعة الآن.',
        url: '/?station=maspero-7',
      },
      en: {
        title: 'Jumu’ah Mubarak 🕌',
        body: 'Remember Surah Al-Kahf and Salawat on the Prophet ﷺ — listen live now.',
        url: '/?station=maspero-7',
      },
    },
  ],
};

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

export const POST = handleSchedule(async (metadata) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || 'mailto:noreply@quran-islamic-radio.vercel.app';
  const redisUrl =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const redisToken =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (!publicKey || !privateKey || !redisUrl || !redisToken) {
    return;
  }

  // Idempotency guard per schedule execution
  const dedupe = await upstashPipeline(redisUrl, redisToken, [
    ['SET', `push:exec:${metadata.executionId}`, '1', 'EX', 86400, 'NX'],
  ]);
  if (dedupe?.[0]?.result !== 'OK') {
    return;
  }

  const slot: ReminderSlot = SCHEDULE_TO_SLOT[metadata.name] ?? 'morning';
  const variants = SLOT_MESSAGES[slot];
  const dayOfYear = Math.floor(Date.now() / 86400000);
  const chosenVariant = variants[dayOfYear % variants.length];

  const allRes = await upstashPipeline(redisUrl, redisToken, [['HGETALL', 'push:subs']]);
  const raw = allRes?.[0]?.result;
  if (!raw) return;

  const entries: Array<{ subId: string; record: StoredSubscriber }> = [];
  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) {
      const subId = String(raw[i]);
      try {
        const record = JSON.parse(String(raw[i + 1])) as StoredSubscriber;
        if (record?.subscription?.endpoint) {
          entries.push({ subId, record });
        }
      } catch {
        // Ignore malformed subscriber entry
      }
    }
  } else if (typeof raw === 'object') {
    for (const [subId, val] of Object.entries(raw as Record<string, unknown>)) {
      try {
        const record = JSON.parse(String(val)) as StoredSubscriber;
        if (record?.subscription?.endpoint) {
          entries.push({ subId, record });
        }
      } catch {
        // Ignore malformed subscriber entry
      }
    }
  }

  const eligible = entries.filter(({ record }) => {
    const prefs = record.preferences;
    if (!prefs) return true;
    return prefs[slot] !== false;
  });

  if (eligible.length === 0) return;

  setVapidDetails(subject, publicKey, privateKey);
  const expiredSubIds: string[] = [];

  for (let i = 0; i < eligible.length; i += 25) {
    const batch = eligible.slice(i, i + 25);
    await Promise.all(
      batch.map(async ({ subId, record }) => {
        const lang = record.preferences?.language === 'en' ? 'en' : 'ar';
        const msg = chosenVariant[lang];
        try {
          await sendNotification(
            record.subscription,
            JSON.stringify({
              title: msg.title,
              body: msg.body,
              url: msg.url,
              tag: `quran-${slot}`,
            }),
            { TTL: 3600 }
          );
        } catch (err) {
          const statusCode = (err as { statusCode?: number }).statusCode;
          if (statusCode === 404 || statusCode === 410) {
            expiredSubIds.push(subId);
          }
        }
      })
    );
  }

  if (expiredSubIds.length > 0) {
    await upstashPipeline(redisUrl, redisToken, [
      ['HDEL', 'push:subs', ...expiredSubIds],
    ]);
  }
});
