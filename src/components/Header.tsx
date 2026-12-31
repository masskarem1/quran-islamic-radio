import type { RefObject } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Download,
  HardDrive,
  Keyboard,
  Languages,
  Moon,
  Plus,
  Radio,
  Search,
  Sparkles,
  Sun,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { Language, Theme } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';

export type AppSection = 'welcome' | 'radio' | 'recorded';

interface HeaderProps {
  t: TranslationDictionary;
  language: Language;
  theme: Theme;
  activeSection: AppSection;
  onGoHome: () => void;
  searchQuery: string;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenAddModal: () => void;
  onOpenShortcuts: () => void;
  onOpenAi: () => void;
  onOpenAdhkar: () => void;
  onOpenReminders: () => void;
  remindersActive: boolean;
  onOpenStats: () => void;
  onOpenCompetition?: () => void;
  weeklyPoints?: number;
  offlineCount?: number;
  onOpenOffline?: () => void;
  onOpenVisitors: () => void;
  foreverVisitorsCount: number | null;
  todayVisitorsCount?: number | null;
  foreverVisitsCount?: number | null;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

export function Header({
  t,
  theme,
  activeSection,
  onGoHome,
  searchQuery,
  searchInputRef,
  onSearchChange,
  onToggleLanguage,
  onToggleTheme,
  onOpenAddModal,
  onOpenShortcuts,
  onOpenAi,
  onOpenAdhkar,
  onOpenReminders,
  remindersActive,
  onOpenStats,
  onOpenCompetition,
  weeklyPoints = 0,
  offlineCount = 0,
  onOpenOffline,
  onOpenVisitors,
  foreverVisitorsCount,
  todayVisitorsCount = null,
  foreverVisitsCount = null,
  canInstallPwa,
  onInstallPwa,
}: HeaderProps) {
  return (
    <header className="sm:sticky sm:top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/90 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
        {/* Brand (click returns to Welcome Hub) */}
        <button
          type="button"
          onClick={onGoHome}
          className="order-1 shrink-0 flex items-center gap-2.5 sm:gap-3 text-start cursor-pointer group"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/40 group-hover:border-[var(--accent-gold)] flex items-center justify-center text-[var(--accent-gold)] shrink-0 transition-colors">
            <Radio className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
                {t.appName}
              </h1>
              <span className="hidden sm:inline-flex shrink-0 whitespace-nowrap items-center gap-1 text-[10px] font-mono-tech uppercase px-2 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/25">
                FM / LIVE
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] truncate hidden xl:block max-w-[270px] 2xl:max-w-[340px]">
              {t.appSubtitle}
            </p>
          </div>
        </button>

        {/* Search (only inside Live Radio directory view) */}
        {activeSection === 'radio' && (
          <div className="order-2 w-full lg:w-auto lg:flex-1 lg:min-w-[190px] lg:max-w-md relative">
            <label htmlFor="station-search-input" className="sr-only">
              {t.searchPlaceholder}
            </label>
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              id="station-search-input"
              name="stationSearch"
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none ps-10 pe-9 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={t.clearSearch}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden md:inline-block absolute top-1/2 -translate-y-1/2 end-2.5 text-[11px] font-mono-tech px-1.5 py-0.5 rounded border border-[var(--border-subtle)] text-[var(--text-muted)] pointer-events-none">
                /
              </kbd>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="order-3 w-full lg:w-auto lg:ms-auto flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar lg:overflow-visible pb-0.5 lg:pb-0">
          <button
            type="button"
            onClick={onOpenAi}
            title={t.smart.aiAssistant}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--accent-gold-soft)] hover:bg-[var(--accent-gold)]/25 border border-[var(--accent-gold)]/40 text-[var(--accent-gold)] font-bold text-xs sm:text-sm transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span className="inline lg:hidden xl:inline">{t.smart.aiAssistant}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdhkar}
            title={t.companion.adhkarTitle}
            aria-label={t.companion.adhkarTitle}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[var(--accent-gold)]" />
            <span className="inline lg:hidden 2xl:inline">{t.companion.adhkarButton}</span>
          </button>

          <button
            type="button"
            onClick={onOpenReminders}
            title={t.reminders.modalTitle}
            aria-label={t.reminders.modalTitle}
            className={`shrink-0 whitespace-nowrap relative inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              remindersActive
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span className="inline lg:hidden 2xl:inline">{t.reminders.buttonLabel}</span>
            {remindersActive && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </button>

          {activeSection === 'radio' && (
            <button
              type="button"
              onClick={onOpenAddModal}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] font-bold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="inline">{t.addStation}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenStats}
            title={t.smart.listeningStats}
            aria-label={t.smart.listeningStats}
            className="shrink-0 whitespace-nowrap p-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          {onOpenOffline && offlineCount > 0 && (
            <button
              type="button"
              onClick={onOpenOffline}
              title={t.offline.modalTitle}
              aria-label={t.offline.modalTitle}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-bold text-emerald-400 transition-colors cursor-pointer"
            >
              <HardDrive className="w-4 h-4" />
              <span className="inline lg:hidden 2xl:inline">{t.offline.buttonLabel}</span>
              <span className="font-mono-tech text-[11px] px-1.5 py-0.2 rounded-full bg-emerald-500 text-slate-950">
                {offlineCount}
              </span>
            </button>
          )}

          {onOpenCompetition && (
            <button
              type="button"
              onClick={onOpenCompetition}
              title={t.competition.modalTitle}
              aria-label={t.competition.modalTitle}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[var(--accent-gold-soft)] hover:bg-[var(--accent-gold)]/25 border border-[var(--accent-gold)]/35 text-xs font-bold text-[var(--accent-gold)] transition-colors cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span className="inline lg:hidden xl:inline">{t.competition.buttonLabel}</span>
              {weeklyPoints > 0 && (
                <span className="font-mono-tech text-[11px] px-1.5 py-0.2 rounded-full bg-[var(--accent-gold)] text-[#0b101b]">
                  {weeklyPoints}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenVisitors}
            title={
              foreverVisitorsCount !== null
                ? `${t.smart.visitors.modalTitle} — ${foreverVisitorsCount.toLocaleString()} ${t.smart.visitors.uniqueVisitors}${
                    todayVisitorsCount !== null
                      ? ` • ${t.smart.visitors.today}: ${todayVisitorsCount.toLocaleString()}`
                      : ''
                  }${
                    foreverVisitsCount !== null
                      ? ` • ${foreverVisitsCount.toLocaleString()} ${t.smart.visitors.totalVisits}`
                      : ''
                  }`
                : t.smart.visitors.modalTitle
            }
            aria-label={t.smart.visitors.modalTitle}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4 text-[var(--accent-gold)]" />
            <span className="hidden 2xl:inline">{t.smart.visitors.visitorsButton}</span>
            {foreverVisitorsCount !== null && (
              <span className="font-mono-tech text-[11px] px-1.5 py-0.2 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                {foreverVisitorsCount.toLocaleString()}
              </span>
            )}
            {todayVisitorsCount !== null && (
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-400">
                <span>{t.smart.visitors.today}</span>
                <span className="font-mono-tech tabular-nums">
                  {todayVisitorsCount.toLocaleString()}
                </span>
              </span>
            )}
            {foreverVisitsCount !== null && (
              <span className="hidden xl:inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <span className="font-mono-tech tabular-nums">
                  {foreverVisitsCount.toLocaleString()}
                </span>
                <span>{t.smart.visitors.totalVisits}</span>
              </span>
            )}
          </button>

          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              title={t.smart.installApp}
              aria-label={t.smart.installApp}
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 text-xs font-bold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden lg:inline">{t.smart.installApp}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleLanguage}
            title={t.languageSwitch}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Languages className="w-4 h-4 text-[var(--accent-gold)]" />
            <span>{t.languageSwitch}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? t.toggleThemeLight : t.toggleThemeDark}
            aria-label={theme === 'dark' ? t.toggleThemeLight : t.toggleThemeDark}
            className="shrink-0 whitespace-nowrap p-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[var(--accent-gold)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--accent-gold)]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenShortcuts}
            title={t.shortcutsTitle}
            aria-label={t.shortcutsTitle}
            className="hidden sm:inline-flex shrink-0 whitespace-nowrap p-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Keyboard className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
