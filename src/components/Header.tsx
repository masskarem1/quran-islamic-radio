import { useEffect, type RefObject } from 'react';
import {
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Download,
  HardDrive,
  Home,
  Keyboard,
  Languages,
  Menu,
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
  onNavigateSection?: (section: AppSection) => void;
  isMenuOpen?: boolean;
  onOpenMenu?: () => void;
  onCloseMenu?: () => void;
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
  language,
  theme,
  activeSection,
  onGoHome,
  onNavigateSection,
  isMenuOpen = false,
  onOpenMenu,
  onCloseMenu,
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
  useEffect(() => {
    if (!isMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMenu?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen, onCloseMenu]);

  const runAndClose = (action: () => void) => {
    onCloseMenu?.();
    action();
  };

  const drawerLabels =
    language === 'ar'
      ? {
          openMenu: 'فتح القائمة',
          closeMenu: 'إغلاق القائمة',
          sections: 'الأقسام',
          companion: 'الرفيق الإسلامي',
          library: 'المكتبة والإحصائيات',
          settings: 'التطبيق والإعدادات',
        }
      : {
          openMenu: 'Open menu',
          closeMenu: 'Close menu',
          sections: 'Sections',
          companion: 'Islamic Companion',
          library: 'Library & Stats',
          settings: 'App & Settings',
        };

  return (
    <>
    <header className="sm:sticky sm:top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/90 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap 2xl:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
        {/* Start: Mobile Menu Button + Brand (click brand returns to Welcome Hub) */}
        <div className="order-1 shrink-0 flex items-center gap-2 sm:gap-2.5 min-w-0">
          {onOpenMenu && (
            <button
              type="button"
              onClick={() => (isMenuOpen ? onCloseMenu?.() : onOpenMenu())}
              aria-label={isMenuOpen ? drawerLabels.closeMenu : drawerLabels.openMenu}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="lg:hidden relative shrink-0 p-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5 text-[var(--accent-gold)]" />
              {(remindersActive || offlineCount > 0) && (
                <span className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-emerald-400" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            className="shrink-0 flex items-center gap-2 sm:gap-3 text-start cursor-pointer group min-w-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[var(--accent-gold-soft)] to-[var(--accent-gold)]/5 border border-[var(--accent-gold)]/45 group-hover:border-[var(--accent-gold)] flex items-center justify-center text-[var(--accent-gold)] shrink-0 shadow-xs transition-all group-hover:scale-105">
              <Radio className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-[var(--text-primary)] truncate">
                  {t.appName}
                </h1>
                <span className="hidden 2xl:inline-flex shrink-0 whitespace-nowrap items-center gap-1 text-[10px] font-mono-tech uppercase px-2 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/25">
                  FM / LIVE
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] hidden xl:block whitespace-nowrap">
                {t.appSubtitle}
              </p>
            </div>
          </button>
        </div>

        {/* Mobile Quick Actions (calm single row; all full tools live in the side drawer) */}
        <div className="order-2 lg:hidden flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAi}
            title={t.smart.aiAssistant}
            aria-label={t.smart.aiAssistant}
            className="p-2 rounded-xl bg-[var(--accent-gold-soft)] hover:bg-[var(--accent-gold)]/25 border border-[var(--accent-gold)]/40 text-[var(--accent-gold)] transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? t.toggleThemeLight : t.toggleThemeDark}
            aria-label={theme === 'dark' ? t.toggleThemeLight : t.toggleThemeDark}
            className="p-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[var(--accent-gold)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--accent-gold)]" />
            )}
          </button>
        </div>

        {/* Search (only inside Live Radio directory view) */}
        {activeSection === 'radio' && (
          <div className="order-3 2xl:order-2 w-full 2xl:w-auto 2xl:flex-1 2xl:min-w-[200px] 2xl:max-w-md relative">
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

        {/* Desktop Actions (hidden on mobile/tablet — accessed via side drawer) */}
        <div className="hidden lg:flex order-2 2xl:order-3 lg:w-auto lg:ms-auto items-center gap-1.5 sm:gap-2">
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
              <span className="hidden 2xl:inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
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

    {/* Mobile & Tablet Collapsible Side Drawer */}
    {isMenuOpen && (
      <div
        id="mobile-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={t.appName}
        className="fixed inset-0 z-50 lg:hidden flex"
      >
        {/* Backdrop */}
        <button
          type="button"
          aria-label={drawerLabels.closeMenu}
          onClick={onCloseMenu}
          className="backdrop-fade-in fixed inset-0 bg-black/60 backdrop-blur-[3px] cursor-pointer"
        />

        {/* Drawer Panel (anchored to start: right in Arabic RTL, left in English LTR) */}
        <aside className="drawer-panel-in relative z-10 h-full w-[min(86vw,320px)] bg-[var(--bg-surface)] border-e border-[var(--border-strong)] shadow-2xl flex flex-col overflow-hidden">
          {/* Drawer Header — Menu button stays in the same spot to toggle closed (no X button) */}
          <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onCloseMenu}
              aria-label={drawerLabels.closeMenu}
              aria-expanded={true}
              className="shrink-0 p-2 rounded-xl bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/50 text-[var(--accent-gold)] hover:bg-[var(--accent-gold)]/20 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[var(--accent-gold-soft)] to-[var(--accent-gold)]/5 border border-[var(--accent-gold)]/45 flex items-center justify-center text-[var(--accent-gold)] shrink-0">
                <Radio className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[var(--text-primary)] truncate">
                  {t.appName}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] leading-snug line-clamp-2">
                  {t.appSubtitle}
                </div>
              </div>
            </div>
          </div>

          {/* Drawer Content */}
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {/* Group 1: Main Sections */}
            <div className="space-y-1">
              <div className="px-2.5 text-[11px] font-bold text-[var(--text-muted)]">
                {drawerLabels.sections}
              </div>
              <button
                type="button"
                onClick={() =>
                  runAndClose(() =>
                    onNavigateSection ? onNavigateSection('welcome') : onGoHome()
                  )
                }
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                  activeSection === 'welcome'
                    ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                }`}
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>{t.welcome.navHome}</span>
              </button>

              {onNavigateSection && (
                <>
                  <button
                    type="button"
                    onClick={() => runAndClose(() => onNavigateSection('radio'))}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                      activeSection === 'radio'
                        ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                    }`}
                  >
                    <Radio className="w-4 h-4 shrink-0" />
                    <span>{t.welcome.navRadio}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => runAndClose(() => onNavigateSection('recorded'))}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                      activeSection === 'recorded'
                        ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                    }`}
                  >
                    <BookMarked className="w-4 h-4 shrink-0" />
                    <span>{t.welcome.navRecorded}</span>
                  </button>
                </>
              )}
            </div>

            {/* Group 2: Islamic Companion */}
            <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)]">
              <div className="px-2.5 text-[11px] font-bold text-[var(--text-muted)]">
                {drawerLabels.companion}
              </div>

              <button
                type="button"
                onClick={() => runAndClose(onOpenAi)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[var(--accent-gold)] bg-[var(--accent-gold-soft)]/70 hover:bg-[var(--accent-gold-soft)] transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{t.smart.aiAssistant}</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onOpenAdhkar)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                <span>{t.companion.adhkarButton}</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onOpenReminders)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Bell
                    className={`w-4 h-4 shrink-0 ${
                      remindersActive ? 'text-emerald-400' : 'text-[var(--accent-gold)]'
                    }`}
                  />
                  <span>{t.reminders.buttonLabel}</span>
                </span>
                {remindersActive && (
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </button>

              {onOpenCompetition && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenCompetition)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Trophy className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                    <span>{t.competition.buttonLabel}</span>
                  </span>
                  {weeklyPoints > 0 && (
                    <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded-full bg-[var(--accent-gold)] text-[#0b101b]">
                      {weeklyPoints}
                    </span>
                  )}
                </button>
              )}
            </div>

            {/* Group 3: Library & Stats */}
            <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)]">
              <div className="px-2.5 text-[11px] font-bold text-[var(--text-muted)]">
                {drawerLabels.library}
              </div>

              {onOpenOffline && offlineCount > 0 && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenOffline)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/15 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <HardDrive className="w-4 h-4 shrink-0" />
                    <span>{t.offline.buttonLabel}</span>
                  </span>
                  <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                    {offlineCount}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => runAndClose(onOpenStats)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <BarChart3 className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                <span>{t.smart.listeningStats}</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onOpenVisitors)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Users className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                  <span>{t.smart.visitors.visitorsButton}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  {foreverVisitorsCount !== null && (
                    <span className="font-mono-tech text-[11px] px-1.5 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                      {foreverVisitorsCount.toLocaleString()}
                    </span>
                  )}
                  {todayVisitorsCount !== null && (
                    <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                      <span>{t.smart.visitors.today}</span>
                      <span className="font-mono-tech tabular-nums">
                        {todayVisitorsCount.toLocaleString()}
                      </span>
                    </span>
                  )}
                </span>
              </button>

              {activeSection === 'radio' && (
                <button
                  type="button"
                  onClick={() => runAndClose(onOpenAddModal)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                  <span>{t.addStation}</span>
                </button>
              )}
            </div>

            {/* Group 4: Settings & App */}
            <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)]">
              <div className="px-2.5 text-[11px] font-bold text-[var(--text-muted)]">
                {drawerLabels.settings}
              </div>

              <button
                type="button"
                onClick={() => runAndClose(onToggleLanguage)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Languages className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                  <span>{t.languageSwitch}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onToggleTheme)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                )}
                <span>
                  {theme === 'dark' ? t.toggleThemeLight : t.toggleThemeDark}
                </span>
              </button>

              {canInstallPwa && (
                <button
                  type="button"
                  onClick={() => runAndClose(onInstallPwa)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-emerald-400 bg-emerald-500/12 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{t.smart.installApp}</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    )}
    </>
  );
}
