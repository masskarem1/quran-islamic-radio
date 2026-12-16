import { useState } from 'react';
import { Calendar, Globe, RefreshCw, Users, X } from 'lucide-react';
import type { Language } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import type { VisitorStatsData } from '../hooks/useVisitorStats';

interface VisitorStatsModalProps {
  t: TranslationDictionary;
  language: Language;
  isOpen: boolean;
  data: VisitorStatsData | null;
  isLoading: boolean;
  onRefresh: () => void;
  onClose: () => void;
}

type HistoryTab = 'daily' | 'monthly' | 'yearly';

export function VisitorStatsModal({
  t,
  language,
  isOpen,
  data,
  isLoading,
  onRefresh,
  onClose,
}: VisitorStatsModalProps) {
  const [activeTab, setActiveTab] = useState<HistoryTab>('daily');

  if (!isOpen) return null;

  const v = t.smart.visitors;
  const locale = language === 'ar' ? 'ar-EG' : 'en-US';
  const fmt = (n: number) => n.toLocaleString(locale);

  const historyList =
    activeTab === 'daily'
      ? data?.history?.daily ?? []
      : activeTab === 'monthly'
      ? data?.history?.monthly ?? []
      : data?.history?.yearly ?? [];

  const maxVisits = Math.max(1, ...historyList.map((item) => item.visits));

  const cards = [
    {
      label: v.today,
      unique: data?.unique?.today ?? 0,
      visits: data?.visits?.today ?? 0,
      subKey: data?.keys?.day,
    },
    {
      label: v.thisMonth,
      unique: data?.unique?.month ?? 0,
      visits: data?.visits?.month ?? 0,
      subKey: data?.keys?.month,
    },
    {
      label: v.thisYear,
      unique: data?.unique?.year ?? 0,
      visits: data?.visits?.year ?? 0,
      subKey: data?.keys?.year,
    },
    {
      label: v.forever,
      unique: data?.unique?.forever ?? 0,
      visits: data?.visits?.forever ?? 0,
      subKey: '∞',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="visitor-stats-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto studio-scroll rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-6 flex flex-col gap-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="visitor-stats-title"
                className="text-lg font-extrabold text-[var(--text-primary)]"
              >
                {v.modalTitle}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {v.modalSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label={v.refresh}
              title={v.refresh}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[var(--accent-gold)]' : ''}`} />
              <span>{v.refresh}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!data?.configured ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] p-6 text-center flex flex-col items-center gap-2">
            <Globe className="w-6 h-6 text-[var(--accent-gold)]" />
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {v.notConfigured}
            </p>
          </div>
        ) : (
          <>
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {cards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-bold text-[var(--text-secondary)]">
                    <span>{card.label}</span>
                    {card.subKey && (
                      <span className="text-[10px] font-mono-tech text-[var(--text-muted)]">
                        {card.subKey}
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-extrabold font-mono-tech text-[var(--accent-gold)]">
                    {fmt(card.unique)}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {v.uniqueVisitors} • {fmt(card.visits)} {v.totalVisits}
                  </div>
                </div>
              ))}
            </div>

            {/* History Tabs */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                  <Calendar className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                  <span>{v.historyHeading}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {(['daily', 'monthly', 'yearly'] as HistoryTab[]).map((tab) => {
                    const label =
                      tab === 'daily'
                        ? v.tabDaily
                        : tab === 'monthly'
                        ? v.tabMonthly
                        : v.tabYearly;
                    const active = activeTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)] text-[#0b101b]'
                            : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {historyList.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] text-center py-6 rounded-xl border border-dashed border-[var(--border-subtle)]">
                  {v.noHistoryYet}
                </p>
              ) : (
                <ul className="flex flex-col gap-2 max-h-60 overflow-y-auto studio-scroll pe-1">
                  {historyList.map((entry) => {
                    const widthPct = Math.max(
                      4,
                      Math.round((entry.visits / maxVisits) * 100)
                    );
                    return (
                      <li
                        key={entry.key}
                        className="flex items-center gap-3 text-xs"
                      >
                        <span
                          className="w-24 shrink-0 font-mono-tech font-semibold text-[var(--text-secondary)]"
                          dir="ltr"
                        >
                          {entry.key}
                        </span>
                        <div className="flex-1 h-2.5 rounded-full bg-[var(--bg-surface-elevated)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--accent-gold)] transition-all duration-300"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        <span className="w-20 shrink-0 text-end font-mono-tech font-bold text-[var(--text-primary)]">
                          {fmt(entry.visits)} {v.totalVisits}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <p className="text-[11px] text-[var(--text-muted)] text-center">
              {v.timezoneNote}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
