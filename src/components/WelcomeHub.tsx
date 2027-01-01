import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookMarked,
  BookOpen,
  HardDrive,
  Headphones,
  Radio,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { Language } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';

interface WelcomeHubProps {
  t: TranslationDictionary;
  language: Language;
  stationCount: number;
  onEnterRadio: () => void;
  onEnterRecorded: () => void;
  onOpenAdhkar: () => void;
  onOpenReminders: () => void;
  onOpenAi: () => void;
  onOpenCompetition?: () => void;
  offlineCount?: number;
  onOpenOffline?: () => void;
  weeklyPoints?: number;
  completedSurahsCount?: number;
  communityTodayMinutes?: number;
}

export function WelcomeHub({
  t,
  language,
  stationCount,
  onEnterRadio,
  onEnterRecorded,
  onOpenAdhkar,
  onOpenReminders,
  onOpenAi,
  onOpenCompetition,
  offlineCount = 0,
  onOpenOffline,
  weeklyPoints = 0,
  completedSurahsCount = 0,
  communityTodayMinutes = 0,
}: WelcomeHubProps) {
  const EnterArrow = language === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section
      aria-labelledby="welcome-hub-title"
      className="flex flex-col items-center justify-center gap-4 sm:gap-7 py-1 sm:py-5"
    >
      {/* Welcoming Hero Banner */}
      <div className="w-full relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-deck)] px-5 py-6 sm:px-10 sm:py-10 text-center">
        {/* Subtle top golden hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent-gold)]/55 to-transparent"
        />
        {/* Delicate Islamic geometric pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 islamic-pattern opacity-80"
        />
        {/* Warm ambient radial glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 start-1/2 -translate-x-1/2 w-[440px] h-[240px] rounded-full bg-[var(--accent-gold)]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 end-10 w-[260px] h-[160px] rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center gap-3.5 sm:gap-4">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/40 text-xs sm:text-sm font-extrabold text-[var(--accent-gold)] shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.welcome.greeting}</span>
          </span>

          <h2
            id="welcome-hub-title"
            className="text-2xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight text-[var(--text-primary)] leading-snug"
          >
            {t.welcome.title}
          </h2>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
            {t.welcome.subtitle}
          </p>

          {/* Subtle ornamental Islamic divider */}
          <div aria-hidden="true" className="flex items-center gap-3 pt-1 opacity-70">
            <span className="h-px w-12 sm:w-16 bg-gradient-to-r from-transparent to-[var(--accent-gold)]/70" />
            <span className="w-2 h-2 rotate-45 rounded-[2px] bg-[var(--accent-gold)]" />
            <span className="h-px w-12 sm:w-16 bg-gradient-to-l from-transparent to-[var(--accent-gold)]/70" />
          </div>
        </div>
      </div>

      {/* Two Prominent Gateway Cards */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Card 1: Live Radio Stations */}
        <button
          type="button"
          onClick={onEnterRadio}
          className="group relative overflow-hidden text-start rounded-3xl border border-[var(--border-subtle)] hover:border-[var(--accent-gold)]/70 bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] shadow-[var(--shadow-deck)] hover:shadow-[var(--shadow-card-hover)] p-5 sm:p-7 flex flex-col justify-between gap-5 transition-all duration-200 hover:-translate-y-1 cursor-pointer active:scale-[0.99]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[var(--accent-gold)]/60 to-transparent opacity-60 group-hover:opacity-100 transition-opacity"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -end-14 w-48 h-48 rounded-full bg-[var(--accent-gold)]/12 blur-3xl group-hover:bg-[var(--accent-gold)]/22 transition-colors"
          />

          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[var(--accent-gold-soft)] to-[var(--accent-gold)]/5 border border-[var(--accent-gold)]/40 flex items-center justify-center text-[var(--accent-gold)] shadow-sm group-hover:scale-105 transition-transform">
                <Radio className="w-7 h-7" />
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/12 border border-red-500/30 text-xs font-bold text-red-400">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span>{t.welcome.radioCardBadge}</span>
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] leading-snug">
                {t.welcome.radioCardTitle}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.welcome.radioCardDesc}
              </p>
            </div>
          </div>

          <div className="relative z-10 pt-4 border-t border-[var(--border-subtle)]/80 flex items-center justify-between gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              <span>{t.welcome.radioCardStats(stationCount)}</span>
            </span>

            <span className="btn-gold-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold">
              <span>{t.welcome.radioCardCta}</span>
              <EnterArrow className="w-4 h-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </span>
          </div>
        </button>

        {/* Card 2: Recorded Quran Recitations */}
        <button
          type="button"
          onClick={onEnterRecorded}
          className="group relative overflow-hidden text-start rounded-3xl border border-[var(--border-subtle)] hover:border-emerald-500/70 bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] shadow-[var(--shadow-deck)] hover:shadow-[var(--shadow-card-hover)] p-5 sm:p-7 flex flex-col justify-between gap-5 transition-all duration-200 hover:-translate-y-1 cursor-pointer active:scale-[0.99]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent opacity-60 group-hover:opacity-100 transition-opacity"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -end-14 w-48 h-48 rounded-full bg-emerald-500/12 blur-3xl group-hover:bg-emerald-500/22 transition-colors"
          />

          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-sm group-hover:scale-105 transition-transform">
                <BookMarked className="w-7 h-7" />
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/30 text-xs font-bold text-[var(--accent-gold)]">
                <Headphones className="w-3.5 h-3.5" />
                <span>{t.welcome.recordedCardBadge}</span>
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] leading-snug">
                {t.welcome.recordedCardTitle}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.welcome.recordedCardDesc}
              </p>
            </div>
          </div>

          <div className="relative z-10 pt-4 border-t border-[var(--border-subtle)]/80 flex items-center justify-between gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t.welcome.recordedCardStats}</span>
            </span>

            <span className="btn-emerald-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold">
              <span>{t.welcome.recordedCardCta}</span>
              <EnterArrow className="w-4 h-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </span>
          </div>
        </button>
      </div>

      {/* Competition Arena Entry Callout */}
      {onOpenCompetition && (
        <button
          type="button"
          onClick={onOpenCompetition}
          className="w-full group relative overflow-hidden text-start rounded-2xl border border-[var(--accent-gold)]/35 hover:border-[var(--accent-gold)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] px-4 sm:px-6 py-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 islamic-pattern opacity-45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-l rtl:bg-gradient-to-l ltr:bg-gradient-to-r from-[var(--accent-gold-soft)]/55 via-transparent to-transparent"
          />
          <div className="relative z-10 flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl btn-gold-primary flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <span className="block text-[11px] font-extrabold text-[var(--accent-gold)]">
                {t.competition.verseBanner}
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] leading-snug">
                {t.competition.modalTitle}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t.competition.subtitle}
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 flex-wrap shrink-0">
            {communityTodayMinutes > 0 && (
              <span className="text-[11px] font-mono-tech font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                {communityTodayMinutes.toLocaleString()}m
              </span>
            )}
            <span className="text-[11px] font-mono-tech font-bold px-2.5 py-1 rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              {t.competition.welcomeSurahsChip(completedSurahsCount)}
            </span>
            {weeklyPoints > 0 && (
              <span className="text-[11px] font-mono-tech font-extrabold px-2.5 py-1 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/35">
                {t.competition.welcomePointsChip(weeklyPoints)}
              </span>
            )}
            <span className="btn-gold-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold">
              <span>{t.competition.welcomeCardCta}</span>
              <EnterArrow className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </span>
          </div>
        </button>
      )}

      {/* Quick Islamic Companion Shortcuts */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onOpenAdhkar}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--accent-gold)]/50 shadow-[var(--shadow-card)] hover:-translate-y-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] transition-all cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>{t.companion.adhkarButton}</span>
        </button>

        <button
          type="button"
          onClick={onOpenReminders}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--accent-gold)]/50 shadow-[var(--shadow-card)] hover:-translate-y-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] transition-all cursor-pointer"
        >
          <Bell className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>{t.reminders.buttonLabel}</span>
        </button>

        <button
          type="button"
          onClick={onOpenAi}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] hover:bg-[var(--accent-gold)]/20 shadow-[var(--shadow-card)] hover:-translate-y-0.5 text-xs sm:text-sm font-bold text-[var(--accent-gold)] transition-all cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{t.smart.aiAssistant}</span>
        </button>

        {onOpenOffline && offlineCount > 0 && (
          <button
            type="button"
            onClick={onOpenOffline}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 shadow-[var(--shadow-card)] hover:-translate-y-0.5 text-xs sm:text-sm font-bold text-emerald-400 transition-all cursor-pointer"
          >
            <HardDrive className="w-4 h-4" />
            <span>{t.offline.buttonLabel}</span>
            <span dir="ltr" className="font-mono-tech text-[11px]">
              ({offlineCount})
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
