import { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, RotateCcw, Sparkles, X } from 'lucide-react';
import type { Language } from '../types/radio';
import type { DayPeriod } from '../hooks/usePrayerTimes';
import type { TranslationDictionary } from '../i18n/translations';
import {
  ADHKAR_ITEMS,
  TASBIH_PRESETS,
  type AdhkarCategory,
} from '../data/adhkarData';

interface AdhkarModalProps {
  t: TranslationDictionary;
  language: Language;
  isOpen: boolean;
  currentPeriod: DayPeriod;
  onClose: () => void;
}

type CompanionTab = AdhkarCategory | 'tasbih';

interface DailyAdhkarStorage {
  dateKey: string;
  counts: Record<string, number>;
  tasbihTodayTotal: number;
  tasbihRound: number;
  tasbihTarget: number;
  tasbihPresetId: string;
}

const STORAGE_KEY = 'quran_radio_adhkar_v1';

function getCairoDateKey(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const map: Record<string, string> = {};
    for (const part of parts) {
      if (part.type !== 'literal') map[part.type] = part.value;
    }
    if (map.year && map.month && map.day) {
      return `${map.year}-${map.month}-${map.day}`;
    }
  } catch {
    // Fallback to local ISO date
  }
  return new Date().toISOString().slice(0, 10);
}

function defaultState(): DailyAdhkarStorage {
  return {
    dateKey: getCairoDateKey(),
    counts: {},
    tasbihTodayTotal: 0,
    tasbihRound: 0,
    tasbihTarget: 33,
    tasbihPresetId: TASBIH_PRESETS[0].id,
  };
}

function loadDailyState(): DailyAdhkarStorage {
  const today = getCairoDateKey();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<DailyAdhkarStorage>;
    if (parsed.dateKey !== today) {
      return {
        dateKey: today,
        counts: {},
        tasbihTodayTotal: 0,
        tasbihRound: 0,
        tasbihTarget:
          typeof parsed.tasbihTarget === 'number' ? parsed.tasbihTarget : 33,
        tasbihPresetId:
          typeof parsed.tasbihPresetId === 'string'
            ? parsed.tasbihPresetId
            : TASBIH_PRESETS[0].id,
      };
    }
    return {
      dateKey: today,
      counts:
        parsed.counts && typeof parsed.counts === 'object' ? parsed.counts : {},
      tasbihTodayTotal: Number(parsed.tasbihTodayTotal) || 0,
      tasbihRound: Number(parsed.tasbihRound) || 0,
      tasbihTarget:
        typeof parsed.tasbihTarget === 'number' ? parsed.tasbihTarget : 33,
      tasbihPresetId:
        typeof parsed.tasbihPresetId === 'string'
          ? parsed.tasbihPresetId
          : TASBIH_PRESETS[0].id,
    };
  } catch {
    return defaultState();
  }
}

function getDefaultTab(period: DayPeriod): CompanionTab {
  if (period === 'asr_evening') return 'evening';
  if (period === 'night') return 'sleep';
  return 'morning';
}

export function AdhkarModal({
  t,
  language,
  isOpen,
  currentPeriod,
  onClose,
}: AdhkarModalProps) {
  const [activeTab, setActiveTab] = useState<CompanionTab>(() =>
    getDefaultTab(currentPeriod)
  );
  const [state, setState] = useState<DailyAdhkarStorage>(() => loadDailyState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const categoryItems = useMemo(() => {
    if (activeTab === 'tasbih') return [];
    return ADHKAR_ITEMS.filter((item) => item.category === activeTab);
  }, [activeTab]);

  const completedInCategory = useMemo(
    () =>
      categoryItems.filter((item) => (state.counts[item.id] ?? 0) >= item.count)
        .length,
    [categoryItems, state.counts]
  );

  const selectedPreset = useMemo(
    () =>
      TASBIH_PRESETS.find((p) => p.id === state.tasbihPresetId) ??
      TASBIH_PRESETS[0],
    [state.tasbihPresetId]
  );

  if (!isOpen) return null;

  const triggerHaptic = () => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(12);
      }
    } catch {
      // Ignore vibrate restrictions
    }
  };

  const handleDhikrTap = (id: string, target: number) => {
    setState((prev) => {
      const current = prev.counts[id] ?? 0;
      if (current >= target) return prev;
      triggerHaptic();
      return {
        ...prev,
        counts: { ...prev.counts, [id]: current + 1 },
      };
    });
  };

  const handleResetCategory = () => {
    if (activeTab === 'tasbih') return;
    setState((prev) => {
      const nextCounts = { ...prev.counts };
      for (const item of categoryItems) {
        delete nextCounts[item.id];
      }
      return { ...prev, counts: nextCounts };
    });
  };

  const handleTasbihTap = () => {
    triggerHaptic();
    setState((prev) => {
      const nextRound =
        prev.tasbihTarget > 0 && prev.tasbihRound + 1 > prev.tasbihTarget
          ? 1
          : prev.tasbihRound + 1;
      return {
        ...prev,
        tasbihRound: nextRound,
        tasbihTodayTotal: prev.tasbihTodayTotal + 1,
      };
    });
  };

  const pct =
    categoryItems.length > 0
      ? Math.round((completedInCategory / categoryItems.length) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="adhkar-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-4 sm:p-6 flex flex-col gap-3 sm:gap-4 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="adhkar-modal-title"
                className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]"
              >
                {t.companion.adhkarTitle}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {t.companion.adhkarSubtitle}
              </p>
              <p className="text-[11px] font-semibold text-[var(--accent-gold)]/90 mt-0.5">
                {t.companion.sourceAttribution}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar shrink-0">
          {(
            [
              ['morning', t.companion.tabMorning],
              ['evening', t.companion.tabEvening],
              ['after_prayer', t.companion.tabAfterPrayer],
              ['sleep', t.companion.tabSleep],
              ['tasbih', t.companion.tabTasbih],
            ] as const
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                activeTab === tabId
                  ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)] text-[#0b101b]'
                  : 'bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        {activeTab !== 'tasbih' ? (
          <>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] shrink-0">
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-[var(--text-secondary)]">
                    {t.companion.completedProgress(
                      completedInCategory,
                      categoryItems.length
                    )}
                  </span>
                  <span
                    dir="ltr"
                    className="font-mono-tech tabular-nums text-[var(--accent-gold)]"
                  >
                    {pct}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-app)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-gold)] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetCategory}
                title={t.companion.resetProgress}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-app)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.companion.resetProgress}</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto studio-scroll flex flex-col gap-3 pe-1">
              {categoryItems.map((item) => {
                const doneCount = Math.min(item.count, state.counts[item.id] ?? 0);
                const isComplete = doneCount >= item.count;
                const progressRatio =
                  item.count > 0 ? Math.min(1, doneCount / item.count) : 1;
                const miniRadius = 6;
                const miniCircumference = 2 * Math.PI * miniRadius;
                const miniDashOffset = miniCircumference * (1 - progressRatio);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleDhikrTap(item.id, item.count)}
                    className={`w-full text-start rounded-2xl border p-4 flex flex-col gap-2.5 transition-all cursor-pointer select-none ${
                      isComplete
                        ? 'bg-emerald-500/10 border-emerald-500/35'
                        : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] active:scale-[0.99]'
                    }`}
                  >
                    <p
                      dir="rtl"
                      className="text-base sm:text-lg font-bold leading-loose text-[var(--text-primary)]"
                    >
                      {item.textAr}
                    </p>
                    {language === 'en' && (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {item.translationEn}
                      </p>
                    )}
                    {(language === 'ar' ? item.virtueAr : item.virtueEn) && (
                      <p className="text-xs font-medium text-[var(--accent-gold)]/90 bg-[var(--accent-gold-soft)]/50 rounded-lg px-2.5 py-1.5 leading-relaxed">
                        {language === 'ar' ? item.virtueAr : item.virtueEn}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[var(--border-subtle)]/70">
                      <span className="flex-1 min-w-0 text-[11px] font-semibold text-[var(--text-muted)] leading-snug">
                        {language === 'ar' ? item.referenceAr : item.referenceEn}
                      </span>

                      <span
                        className={`inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap min-w-[68px] px-3 py-1.5 rounded-full border text-xs font-bold transition-colors ${
                          isComplete
                            ? 'bg-emerald-500/20 border-emerald-500/35 text-emerald-400'
                            : 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/35 text-[var(--accent-gold)]'
                        }`}
                      >
                        {isComplete ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : (
                          <svg
                            viewBox="0 0 16 16"
                            aria-hidden="true"
                            className="w-4 h-4 shrink-0 -rotate-90"
                          >
                            <circle
                              cx="8"
                              cy="8"
                              r={miniRadius}
                              fill="none"
                              stroke="currentColor"
                              strokeOpacity="0.22"
                              strokeWidth="2"
                            />
                            <circle
                              cx="8"
                              cy="8"
                              r={miniRadius}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeDasharray={miniCircumference}
                              strokeDashoffset={miniDashOffset}
                            />
                          </svg>
                        )}
                        <span
                          dir="ltr"
                          className="font-mono-tech font-extrabold tabular-nums tracking-tight"
                        >
                          {doneCount}
                          <span className="opacity-55 mx-0.5">/</span>
                          {item.count}
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto studio-scroll flex flex-col items-center justify-between gap-4 py-1">
            {/* Presets */}
            <div className="w-full flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar shrink-0">
              {TASBIH_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      tasbihPresetId: preset.id,
                      tasbihRound: 0,
                    }))
                  }
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    selectedPreset.id === preset.id
                      ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)] text-[var(--accent-gold)]'
                      : 'bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {preset.textAr}
                </button>
              ))}
            </div>

            {/* Active Phrase + Target */}
            <div className="text-center px-3">
              <p
                dir="rtl"
                className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]"
              >
                {selectedPreset.textAr}
              </p>
              {language === 'en' && (
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  {selectedPreset.translationEn}
                </p>
              )}
            </div>

            {/* Big Interactive Tap Ring */}
            {(() => {
              const tasbihRadius = 88;
              const tasbihCircumference = 2 * Math.PI * tasbihRadius;
              const tasbihRatio =
                state.tasbihTarget > 0
                  ? Math.min(1, state.tasbihRound / state.tasbihTarget)
                  : 0;
              const tasbihDashOffset = tasbihCircumference * (1 - tasbihRatio);

              return (
                <div className="relative w-48 h-48 flex items-center justify-center shrink-0">
                  {state.tasbihTarget > 0 && (
                    <svg
                      viewBox="0 0 192 192"
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                    >
                      <circle
                        cx="96"
                        cy="96"
                        r={tasbihRadius}
                        fill="none"
                        stroke="currentColor"
                        className="text-[var(--accent-gold)]/20"
                        strokeWidth="6"
                      />
                      <circle
                        cx="96"
                        cy="96"
                        r={tasbihRadius}
                        fill="none"
                        stroke="currentColor"
                        className="text-[var(--accent-gold)] transition-all duration-200"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={tasbihCircumference}
                        strokeDashoffset={tasbihDashOffset}
                      />
                    </svg>
                  )}

                  <button
                    type="button"
                    onClick={handleTasbihTap}
                    aria-label={t.companion.tasbihTap}
                    className="w-40 h-40 rounded-full bg-gradient-to-br from-[var(--accent-gold)] to-amber-500 text-[#0b101b] shadow-2xl flex flex-col items-center justify-center gap-1 transition-transform active:scale-95 cursor-pointer select-none border-4 border-[var(--accent-gold)]/30"
                  >
                    <Sparkles className="w-5 h-5 opacity-75" />
                    <span className="text-5xl font-mono-tech font-extrabold tabular-nums leading-none">
                      {state.tasbihRound}
                    </span>
                    <span
                      dir="ltr"
                      className="text-xs font-mono-tech font-extrabold opacity-80 tabular-nums"
                    >
                      {state.tasbihTarget > 0
                        ? `/ ${state.tasbihTarget}`
                        : t.companion.tasbihTap}
                    </span>
                  </button>
                </div>
              );
            })()}

            {/* Target + Daily Total + Reset */}
            <div className="w-full flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)]">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  {t.companion.tasbihTarget}:
                </span>
                {[33, 100, 0].map((target) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        tasbihTarget: target,
                        tasbihRound: 0,
                      }))
                    }
                    className={`px-2 py-0.5 rounded-lg text-xs font-mono-tech font-bold cursor-pointer ${
                      state.tasbihTarget === target
                        ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                        : 'bg-[var(--bg-app)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {target === 0 ? t.companion.tasbihUnlimited : target}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--accent-gold)]">
                  {t.companion.tasbihTodayTotal(state.tasbihTodayTotal)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({ ...prev, tasbihRound: 0 }))
                  }
                  title={t.companion.resetProgress}
                  className="p-1.5 rounded-lg bg-[var(--bg-app)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
