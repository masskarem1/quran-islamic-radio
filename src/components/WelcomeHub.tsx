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
      <div className="w-full relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-deck)] px-4 py-5 sm:px-10 sm:py-9 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 start-1/2 -translate-x-1/2 w-[380px] h-[220px] rounded-full bg-[var(--accent-gold)]/12 blur-3xl"
        />

        <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center gap-3.5 sm:gap-4">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/35 text-xs sm:text-sm font-extrabold text-[var(--accent-gold)]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.welcome.greeting}</span>
          </span>

          <h2
            id="welcome-hub-title"
            className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] leading-snug"
          >
            {t.welcome.title}
          </h2>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
            {t.welcome.subtitle}
          </p>
        </div>
      </div>

      {/* Two Prominent Gateway Cards */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Card 1: Live Radio Stations */}
        <button
          type="button"
          onClick={onEnterRadio}
          className="group relative overflow-hidden text-start rounded-3xl border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] shadow-[var(--shadow-deck)] p-5 sm:p-7 flex flex-col justify-between gap-5 transition-all cursor-pointer active:scale-[0.99]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -end-12 w-40 h-40 rounded-full bg-[var(--accent-gold)]/10 blur-2xl group-hover:bg-[var(--accent-gold)]/20 transition-colors"
          />

          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/35 flex items-center justify-center text-[var(--accent-gold)] shadow-sm">
                <Radio className="w-7 h-7" />
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/12 border border-red-500/25 text-xs font-bold text-red-500">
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
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              <span>{t.welcome.radioCardStats(stationCount)}</span>
            </span>

            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent-gold)] group-hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs sm:text-sm font-extrabold shadow-sm transition-colors">
              <span>{t.welcome.radioCardCta}</span>
              <EnterArrow className="w-4 h-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </span>
          </div>
        </button>

        {/* Card 2: Recorded Quran Recitations */}
        <button
          type="button"
          onClick={onEnterRecorded}
          className="group relative overflow-hidden text-start rounded-3xl border border-[var(--border-subtle)] hover:border-emerald-500/70 bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] shadow-[var(--shadow-deck)] p-5 sm:p-7 flex flex-col justify-between gap-5 transition-all cursor-pointer active:scale-[0.99]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -end-12 w-40 h-40 rounded-full bg-emerald-500/10 blur-2xl group-hover:bg-emerald-500/20 transition-colors"
          />

          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-500 shadow-sm">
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
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
              <span>{t.welcome.recordedCardStats}</span>
            </span>

            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent-gold)] group-hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs sm:text-sm font-extrabold shadow-sm transition-colors">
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
          className="w-full group relative overflow-hidden text-start rounded-2xl border border-[var(--accent-gold)]/35 hover:border-[var(--accent-gold)] bg-gradient-to-r from-[var(--accent-gold-soft)]/70 via-[var(--bg-surface)] to-[var(--bg-surface)] px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all cursor-pointer"
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[var(--accent-gold)] text-[#0b101b] flex items-center justify-center shrink-0 shadow-sm">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-extrabold text-[var(--accent-gold)]">
                {t.competition.verseBanner}
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] leading-snug">
                {t.competition.modalTitle}
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {t.competition.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {communityTodayMinutes > 0 && (
              <span className="text-[11px] font-mono-tech font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                {communityTodayMinutes.toLocaleString()}m
              </span>
            )}
            <span className="text-[11px] font-mono-tech font-bold px-2.5 py-1 rounded-full bg-[var(--bg-app)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              {t.competition.welcomeSurahsChip(completedSurahsCount)}
            </span>
            {weeklyPoints > 0 && (
              <span className="text-[11px] font-mono-tech font-extrabold px-2.5 py-1 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/35">
                {t.competition.welcomePointsChip(weeklyPoints)}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-gold)] group-hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs font-extrabold transition-colors">
              <span>{t.competition.welcomeCardCta}</span>
              <EnterArrow className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>
      )}

      {/* Quick Islamic Companion Shortcuts */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onOpenAdhkar}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--accent-gold)]/50 text-xs sm:text-sm font-bold text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>{t.companion.adhkarButton}</span>
        </button>

        <button
          type="button"
          onClick={onOpenReminders}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--accent-gold)]/50 text-xs sm:text-sm font-bold text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>{t.reminders.buttonLabel}</span>
        </button>

        <button
          type="button"
          onClick={onOpenAi}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] hover:bg-[var(--accent-gold)]/20 text-xs sm:text-sm font-bold text-[var(--accent-gold)] transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{t.smart.aiAssistant}</span>
        </button>

        {onOpenOffline && offlineCount > 0 && (
          <button
            type="button"
            onClick={onOpenOffline}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 text-xs sm:text-sm font-bold text-emerald-400 transition-colors cursor-pointer"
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
