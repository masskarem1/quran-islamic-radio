import type { Language } from '../types/radio';
import {
  formatCompetitorPublicName,
  KNOWLEDGE_TRACK_IDS,
  type KnowledgeTrackId,
} from './competitionEngine';

export interface ChallengeCardInput {
  language: Language;
  displayName: string;
  isHiddenMode: boolean;
  memberTag: string;
  weeklyPoints: number;
  streakDays: number;
  completedSurahsCount: number;
  khatmahCount: number;
  trackMinutes: Record<KnowledgeTrackId, number>;
  badgesCount: number;
  halaqah?: { code: string; name: string } | null;
  appOrigin: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function generateChallengeCardBlob(
  input: ChallengeCardInput
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isAr = input.language === 'ar';
  const fontFamily = isAr
    ? '"Cairo", "Tajawal", "Segoe UI", system-ui, sans-serif'
    : '"Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, '#0b101b');
  bg.addColorStop(0.55, '#11192a');
  bg.addColorStop(1, '#0b101b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Subtle gold radial glow
  const glow = ctx.createRadialGradient(540, 260, 40, 540, 260, 440);
  glow.addColorStop(0, 'rgba(229, 169, 59, 0.22)');
  glow.addColorStop(1, 'rgba(229, 169, 59, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1350);

  // Outer ornamental borders
  ctx.strokeStyle = 'rgba(229, 169, 59, 0.45)';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 36, 36, 1008, 1278, 36);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 169, 59, 0.16)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 56, 56, 968, 1238, 26);
  ctx.stroke();

  // Crescent emblem at top center
  ctx.save();
  ctx.fillStyle = '#e5a93b';
  ctx.beginPath();
  ctx.arc(540, 132, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#11192a';
  ctx.beginPath();
  ctx.arc(556, 124, 31, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // App header & Quranic verse
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e5a93b';
  ctx.font = `700 28px ${fontFamily}`;
  ctx.fillText(
    isAr
      ? '﴿وَفِي ذَٰلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ﴾'
      : '"So for this let the competitors compete" (83:26)',
    540,
    220
  );

  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 46px ${fontFamily}`;
  ctx.fillText(
    isAr ? 'ميدان التنافس في العلم والقرآن' : 'Quran & Islamic Knowledge Arena',
    540,
    284
  );

  // Competitor Name Pill
  const publicName = formatCompetitorPublicName(
    input.displayName,
    input.isHiddenMode,
    input.memberTag,
    input.language
  );
  ctx.fillStyle = 'rgba(229, 169, 59, 0.14)';
  drawRoundedRect(ctx, 240, 326, 600, 66, 33);
  ctx.fill();
  ctx.strokeStyle = 'rgba(229, 169, 59, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f5d078';
  ctx.font = `800 30px ${fontFamily}`;
  ctx.fillText(publicName, 540, 369);

  // 3 Core Metric Cards: Weekly Points, Streak, Khatmah
  const metrics = [
    {
      label: isAr ? 'نقاط الأسبوع' : 'Weekly Points',
      value: input.weeklyPoints.toLocaleString('en-US'),
      accent: '#e5a93b',
    },
    {
      label: isAr ? 'أيام الالتزام' : 'Day Streak',
      value: `${input.streakDays}`,
      accent: '#34d399',
    },
    {
      label: isAr ? 'ختمة السماع' : 'Khatmah Progress',
      value: `${input.completedSurahsCount}/114`,
      accent: '#60a5fa',
    },
  ];

  const cardWidth = 286;
  const startX = 93;
  for (let i = 0; i < metrics.length; i += 1) {
    const x = startX + i * (cardWidth + 18);
    const y = 432;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    drawRoundedRect(ctx, x, y, cardWidth, 162, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = metrics[i].accent;
    ctx.font = `800 54px ${fontFamily}`;
    ctx.fillText(metrics[i].value, x + cardWidth / 2, y + 86);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.fillText(metrics[i].label, x + cardWidth / 2, y + 132);
  }

  // Knowledge Tracks Breakdown Box
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  drawRoundedRect(ctx, 93, 634, 894, 396, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 30px ${fontFamily}`;
  ctx.fillText(
    isAr
      ? `مسارات طالب العلم (${input.badgesCount} أوسمة • ${input.khatmahCount} ختمات)`
      : `Knowledge Tracks (${input.badgesCount} Badges • ${input.khatmahCount} Khatmahs)`,
    540,
    690
  );

  const trackMeta: Record<
    KnowledgeTrackId,
    { ar: string; en: string; color: string }
  > = {
    quran: { ar: 'القرآن الكريم والقراءات', en: 'Holy Quran & Recitations', color: '#e5a93b' },
    tafsir: { ar: 'التفسير والتدبر وعلوم القرآن', en: 'Tafsir & Quran Reflection', color: '#34d399' },
    hadith: { ar: 'السُّنة والحديث الشريف', en: 'Authentic Hadith & Sunnah', color: '#60a5fa' },
    seerah_fiqh: { ar: 'السيرة النبوية والفقه والرقائق', en: 'Prophetic Seerah & Fiqh', color: '#c084fc' },
  };

  const maxTrackMins = Math.max(
    15,
    ...KNOWLEDGE_TRACK_IDS.map((id) => input.trackMinutes[id] ?? 0)
  );

  for (let i = 0; i < KNOWLEDGE_TRACK_IDS.length; i += 1) {
    const id = KNOWLEDGE_TRACK_IDS[i];
    const mins = input.trackMinutes[id] ?? 0;
    const rowY = 746 + i * 68;
    const barX = 140;
    const barW = 800;

    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.fillText(isAr ? trackMeta[id].ar : trackMeta[id].en, isAr ? 940 : 140, rowY);

    ctx.textAlign = isAr ? 'left' : 'right';
    ctx.fillStyle = trackMeta[id].color;
    ctx.font = `800 24px ${fontFamily}`;
    ctx.fillText(
      isAr ? `${mins} د` : `${mins}m`,
      isAr ? 140 : 940,
      rowY
    );

    // Progress track
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    drawRoundedRect(ctx, barX, rowY + 14, barW, 14, 7);
    ctx.fill();

    const fillW = Math.max(18, Math.round((mins / maxTrackMins) * barW));
    ctx.fillStyle = trackMeta[id].color;
    drawRoundedRect(
      ctx,
      isAr ? barX + (barW - fillW) : barX,
      rowY + 14,
      fillW,
      14,
      7
    );
    ctx.fill();
  }

  // Footer Invite Box
  ctx.fillStyle = 'rgba(229, 169, 59, 0.11)';
  drawRoundedRect(ctx, 93, 1068, 894, 178, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(229, 169, 59, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  if (input.halaqah) {
    ctx.fillStyle = '#f5d078';
    ctx.font = `800 32px ${fontFamily}`;
    ctx.fillText(
      isAr
        ? `حلقة التنافس: ${input.halaqah.name} • كود الانضمام: \u2066${input.halaqah.code}\u2069`
        : `Halaqah: ${input.halaqah.name} • Join Code: ${input.halaqah.code}`,
      540,
      1130
    );
  } else {
    ctx.fillStyle = '#f5d078';
    ctx.font = `800 32px ${fontFamily}`;
    ctx.fillText(
      isAr
        ? 'انضم إلينا الآن — إذاعات القرآن والسنة والتفسير والسيرة'
        : 'Join Us Now — Quran, Hadith, Tafsir & Seerah Live',
      540,
      1130
    );
  }

  const cleanHost = input.appOrigin.replace(/^https?:\/\//i, '');
  const inviteDisplay = input.halaqah
    ? `${cleanHost}/?halaqah=${input.halaqah.code}`
    : cleanHost;
  ctx.fillStyle = '#e2e8f0';
  ctx.font = `700 26px ${fontFamily}`;
  ctx.fillText(inviteDisplay, 540, 1188);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function shareOrDownloadChallengeCard(
  input: ChallengeCardInput
): Promise<'shared' | 'downloaded' | 'copied'> {
  const isAr = input.language === 'ar';
  const inviteUrl = input.halaqah
    ? `${input.appOrigin}/?halaqah=${encodeURIComponent(input.halaqah.code)}`
    : input.appOrigin;

  const shareText = isAr
    ? input.halaqah
      ? `﴿وَفِي ذَٰلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ﴾\nحققت ${input.weeklyPoints} نقطة في ميدان القرآن والعلوم الشرعية (${input.completedSurahsCount}/114 سورة).\nانضم إليّ في حلقة «${input.halaqah.name}» بالكود \u2066${input.halaqah.code}\u2069:\n${inviteUrl}`
      : `﴿وَفِي ذَٰلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ﴾\nحققت ${input.weeklyPoints} نقطة في الاستماع للقرآن والتفسير والحديث والسيرة (${input.completedSurahsCount}/114 سورة).\nنافسني هنا:\n${inviteUrl}`
    : input.halaqah
    ? `"So for this let the competitors compete" — I earned ${input.weeklyPoints} pts this week in Quran & Islamic Knowledge (${input.completedSurahsCount}/114 Surahs). Join my Halaqah "${input.halaqah.name}" with code ${input.halaqah.code}:\n${inviteUrl}`
    : `Earned ${input.weeklyPoints} pts this week listening to Quran, Tafsir, Hadith & Seerah (${input.completedSurahsCount}/114 Surahs). Compete with me:\n${inviteUrl}`;

  const blob = await generateChallengeCardBlob(input);

  if (blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], 'quran-radio-challenge.png', {
        type: 'image/png',
      });
      const canShareWithFiles =
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] });

      if (canShareWithFiles) {
        await navigator.share({
          title: isAr ? 'بطاقة التنافس في القرآن والعلم' : 'Quran Knowledge Challenge',
          text: shareText,
          files: [file],
        });
        return 'shared';
      }
    } catch {
      // Fall back to download + clipboard copy below
    }
  }

  if (blob && typeof document !== 'undefined') {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'quran-radio-challenge.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  try {
    await navigator.clipboard?.writeText(shareText);
  } catch {
    // Ignore clipboard rejection
  }

  return blob ? 'downloaded' : 'copied';
}
