import { useState } from 'react';
import {
  BellOff,
  ChevronDown,
  Clock,
  Flame,
  MapPin,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  Trophy,
} from 'lucide-react';
import type { Language } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import {
  PRESET_PRAYER_CITIES,
  type DayPeriod,
  type PrayerCityOption,
  type PrayerName,
  type PrayerTimingsMap,
} from '../hooks/usePrayerTimes';

interface SmartCompanionBarProps {
  t: TranslationDictionary;
  language: Language;
  selectedCity: PrayerCityOption;
  selectedCityId: string;
  onChangeCity: (cityId: string) => void;
  timings: PrayerTimingsMap | null;
  hijriDate: string | null;
  nextPrayer: PrayerName | null;
  nextPrayerTime: string | null;
  countdown: string;
  currentPeriod: DayPeriod;
  isFriday: boolean;
  isRamadan: boolean;
  autoPauseAtAdhan: boolean;
  onToggleAutoPauseAtAdhan: () => void;
  autoFailover: boolean;
  onToggleAutoFailover: () => void;
  todayMinutes: number;
  dailyGoalMinutes: number;
  goalProgressPct: number;
  streakDays: number;
  onPlayPeriodSuggestion: () => void;
  onOpenStats: () => void;
  onOpenCompetition?: () => void;
  weeklyPoints?: number;
}

const PRAYER_LIST: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export function SmartCompanionBar({
  t,
  language,
  selectedCityId,
  onChangeCity,
  timings,
  hijriDate,
  nextPrayer,
  nextPrayerTime,
  countdown,
  currentPeriod,
  isFriday,
  isRamadan,
  autoPauseAtAdhan,
  onToggleAutoPauseAtAdhan,
  autoFailover,
  onToggleAutoFailover,
  todayMinutes,
  dailyGoalMinutes,
  goalProgressPct,
  streakDays,
  onPlayPeriodSuggestion,
  onOpenStats,
  onOpenCompetition,
  weeklyPoints = 0,
}: SmartCompanionBarProps) {
  const [expandedPrayers, setExpandedPrayers] = useState(false);

  const periodSuggestionLabel = (() => {
    if (isFriday && currentPeriod === 'midday') {
      return t.smart.periodSuggestions.fridayTitle;
    }
    switch (currentPeriod) {
      case 'fajr_morning':
        return t.smart.periodSuggestions.morningTitle;
      case 'asr_evening':
        return t.smart.periodSuggestions.eveningTitle;
      case 'night':
        return t.smart.periodSuggestions.nightTitle;
      default:
        return t.smart.periodSuggestions.fridayTitle;
    }
  })();

  const PeriodIcon =
    currentPeriod === 'fajr_morning'
      ? Sunrise
      : currentPeriod === 'asr_evening'
      ? Sunset
      : currentPeriod === 'night'
      ? Moon
      : Sun;

  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 sm:px-4 py-2.5 sm:py-3 flex flex-col gap-2.5 sm:gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-2.5">
        {/* Next Prayer & City Selector (+ Desktop Adhan Mute) */}
        <div className="flex items-center justify-between sm:justify-start gap-2 w-full md:w-auto flex-wrap">
          <button
            type="button"
            onClick={() => setExpandedPrayers((prev) => !prev)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-between sm:justify-start gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Clock className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" />
              <span className="truncate">
                {nextPrayer
                  ? `${t.smart.nextPrayerLabel}: ${t.smart.prayers[nextPrayer]} (${nextPrayerTime})`
                  : t.smart.nextPrayerLabel}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 shrink-0">
              <span className="font-mono-tech text-[var(--accent-gold)]" dir="ltr">
                {countdown}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[var(--text-muted)] transition-transform ${
                  expandedPrayers ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          <div className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-xs">
            <MapPin className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" />
            <label htmlFor="prayer-city-select" className="sr-only">
              City
            </label>
            <select
              id="prayer-city-select"
              name="prayerCity"
              value={selectedCityId}
              onChange={(e) => onChangeCity(e.target.value)}
              className="bg-transparent text-xs font-bold text-[var(--text-primary)] focus:outline-none cursor-pointer"
            >
              {PRESET_PRAYER_CITIES.map((c) => (
                <option
                  key={c.id}
                  value={c.id}
                  className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                >
                  {language === 'ar' ? c.nameAr : c.nameEn}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleAutoPauseAtAdhan}
            title={t.smart.autoPauseAdhan}
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              autoPauseAtAdhan
                ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/40 text-[var(--accent-gold)]'
                : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            <BellOff className="w-3.5 h-3.5" />
            <span>{t.smart.autoPauseAdhan}</span>
          </button>
        </div>

        {/* Desktop Time-of-Day Suggestion + Daily Goal + Failover */}
        <div className="hidden md:flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onPlayPeriodSuggestion}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-gold-soft)] hover:bg-[var(--accent-gold)]/25 border border-[var(--accent-gold)]/35 text-xs font-bold text-[var(--accent-gold)] transition-colors cursor-pointer"
          >
            <PeriodIcon className="w-3.5 h-3.5" />
            <span className="truncate max-w-[210px]">{periodSuggestionLabel}</span>
            <Sparkles className="w-3 h-3 opacity-80" />
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            <span className="font-mono-tech">
              {todayMinutes}/{dailyGoalMinutes}m ({goalProgressPct}%)
            </span>
            {streakDays > 0 && (
              <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                {streakDays}d
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleAutoFailover}
            title={t.smart.autoFailoverLabel}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer ${
              autoFailover
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t.smart.autoFailoverLabel}</span>
          </button>

          {onOpenCompetition && (
            <button
              type="button"
              onClick={onOpenCompetition}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] hover:bg-[var(--accent-gold)]/25 text-xs font-bold text-[var(--accent-gold)] transition-colors cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>{t.competition.buttonLabel}</span>
              {weeklyPoints > 0 && (
                <span className="font-mono-tech text-[11px]">{weeklyPoints}</span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Seasonal Friday & Ramadan Companion Strip */}
      {(isRamadan || isFriday) && (
        <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
          {isRamadan && timings && (
            <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-xl bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/35 text-[var(--accent-gold)] font-bold">
              <Moon className="w-3.5 h-3.5" />
              <span>{t.seasonal.ramadanBanner}</span>
              <span className="font-mono-tech text-[var(--text-primary)]">
                • {t.seasonal.suhoorLabel} {timings.Fajr} • {t.seasonal.iftarLabel}{' '}
                {timings.Maghrib}
              </span>
            </div>
          )}
          {isFriday && (
            <button
              type="button"
              onClick={onPlayPeriodSuggestion}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-bold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.seasonal.fridayReminder}</span>
            </button>
          )}
        </div>
      )}

      {/* Expandable 5-Prayer Timetable & Mobile Secondary Companion Controls */}
      {expandedPrayers && (
        <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-col gap-2.5">
          {timings && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {PRAYER_LIST.map((p) => {
                  const isNext = nextPrayer === p;
                  return (
                    <div
                      key={p}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                        isNext
                          ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/40 text-[var(--accent-gold)] font-extrabold'
                          : 'bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] font-semibold'
                      }`}
                    >
                      <span>{t.smart.prayers[p]}</span>
                      <span className="font-mono-tech" dir="ltr">
                        {timings[p]}
                      </span>
                    </div>
                  );
                })}
              </div>
              {hijriDate && (
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  {hijriDate}
                </span>
              )}
            </div>
          )}

          <div className="md:hidden flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onPlayPeriodSuggestion}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-gold-soft)] hover:bg-[var(--accent-gold)]/25 border border-[var(--accent-gold)]/35 text-xs font-bold text-[var(--accent-gold)] transition-colors cursor-pointer"
            >
              <PeriodIcon className="w-3.5 h-3.5" />
              <span>{periodSuggestionLabel}</span>
              <Sparkles className="w-3 h-3 opacity-80" />
            </button>

            <button
              type="button"
              onClick={onOpenStats}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              <span className="font-mono-tech">
                {todayMinutes}/{dailyGoalMinutes}m ({goalProgressPct}%)
              </span>
              {streakDays > 0 && (
                <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                  {streakDays}d
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleAutoPauseAtAdhan}
              title={t.smart.autoPauseAdhan}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                autoPauseAtAdhan
                  ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/40 text-[var(--accent-gold)]'
                  : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
            >
              <BellOff className="w-3.5 h-3.5" />
              <span>{t.smart.autoPauseAdhan}</span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoFailover}
              title={t.smart.autoFailoverLabel}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer ${
                autoFailover
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.smart.autoFailoverLabel}</span>
            </button>

            {onOpenCompetition && (
              <button
                type="button"
                onClick={onOpenCompetition}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] text-xs font-bold text-[var(--accent-gold)] cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{t.competition.buttonLabel}</span>
                {weeklyPoints > 0 && (
                  <span className="font-mono-tech text-[11px]">{weeklyPoints}</span>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
