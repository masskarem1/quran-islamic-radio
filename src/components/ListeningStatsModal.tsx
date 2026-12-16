import { useRef } from 'react';
import { BarChart3, Download, Flame, Play, Trophy, Upload, X } from 'lucide-react';
import type { Language, Station } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import { StationLogo } from './StationLogo';

interface ListeningStatsModalProps {
  t: TranslationDictionary;
  language: Language;
  isOpen: boolean;
  todayMinutes: number;
  dailyGoalMinutes: number;
  goalProgressPct: number;
  streakDays: number;
  totalMinutes: number;
  topStations: Array<{ station: Station; minutes: number }>;
  onChangeGoal: (minutes: number) => void;
  onSelectStation: (station: Station) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onClose: () => void;
}

const GOAL_OPTIONS = [15, 30, 45, 60] as const;

export function ListeningStatsModal({
  t,
  language,
  isOpen,
  todayMinutes,
  dailyGoalMinutes,
  goalProgressPct,
  streakDays,
  totalMinutes,
  topStations,
  onChangeGoal,
  onSelectStation,
  onExportBackup,
  onImportBackup,
  onClose,
}: ListeningStatsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stats-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-6 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h2
              id="stats-modal-title"
              className="text-lg font-extrabold text-[var(--text-primary)]"
            >
              {t.smart.statsTitle}
            </h2>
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

        {/* Progress & Streak Cards */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[var(--text-primary)]">
              {t.smart.todayProgress(todayMinutes, dailyGoalMinutes)}
            </span>
            <span className="font-mono-tech text-[var(--accent-gold)]">
              {goalProgressPct}%
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-[var(--bg-app)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-gold)] transition-all duration-500"
              style={{ width: `${goalProgressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-3 text-xs font-semibold text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1 text-[var(--accent-gold)]">
                <Flame className="w-4 h-4" />
                {t.smart.streakLabel(streakDays)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                {t.smart.totalListenedLabel(totalMinutes)}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[11px] text-[var(--text-muted)] me-1">
                {t.smart.dailyGoalLabel}:
              </span>
              {GOAL_OPTIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onChangeGoal(mins)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-mono-tech font-bold cursor-pointer ${
                    dailyGoalMinutes === mins
                      ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Top Reciters */}
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-[var(--text-muted)]">
            {t.smart.topRecitersLabel}
          </h3>

          {topStations.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4 text-center rounded-xl border border-dashed border-[var(--border-subtle)]">
              {t.smart.noStatsYet}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {topStations.map(({ station, minutes }) => {
                const name = language === 'ar' ? station.nameAr : station.nameEn;
                return (
                  <li key={station.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectStation(station);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <StationLogo
                          station={station}
                          language={language}
                          sizeClass="w-9 h-9"
                        />
                        <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono-tech text-[var(--accent-gold)]">
                          {minutes}m
                        </span>
                        <Play className="w-4 h-4 text-[var(--text-secondary)]" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Profile Backup & Restore */}
        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-xs font-extrabold text-[var(--text-primary)]">
              {t.backup.title}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {t.backup.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportBackup(file);
                }
                e.currentTarget.value = '';
              }}
            />
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-gold-soft)] hover:bg-[var(--accent-gold)]/25 border border-[var(--accent-gold)]/35 text-xs font-bold text-[var(--accent-gold)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.backup.exportBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t.backup.importBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
