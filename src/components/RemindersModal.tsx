import {
  Bell,
  BellOff,
  CalendarPlus,
  CheckCircle2,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import type { TranslationDictionary } from '../i18n/translations';
import type { ReminderPreferencesState } from '../utils/reminders';

interface RemindersModalProps {
  t: TranslationDictionary;
  isOpen: boolean;
  preferences: ReminderPreferencesState;
  supportsNotifications: boolean;
  supportsPush: boolean;
  serverPushConfigured: boolean;
  permission: NotificationPermission;
  isSubscribed: boolean;
  isBusy: boolean;
  isIosNonStandalone: boolean;
  onEnablePush: () => void;
  onDisablePush: () => void;
  onUpdatePreferences: (patch: Partial<ReminderPreferencesState>) => void;
  onSendTest: () => void;
  onDownloadCalendar: () => void;
  onClose: () => void;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function RemindersModal({
  t,
  isOpen,
  preferences,
  supportsNotifications,
  supportsPush,
  serverPushConfigured,
  permission,
  isSubscribed,
  isBusy,
  isIosNonStandalone,
  onEnablePush,
  onDisablePush,
  onUpdatePreferences,
  onSendTest,
  onDownloadCalendar,
  onClose,
}: RemindersModalProps) {
  if (!isOpen) return null;

  const isEnabled = isSubscribed || (preferences.localEnabled && permission === 'granted');
  const timeValue = `${pad2(preferences.calendarHour)}:${pad2(
    preferences.calendarMinute
  )}`;

  const statusBadge = (() => {
    if (!supportsNotifications) {
      return {
        label: t.reminders.statusOff,
        cls: 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]',
      };
    }
    if (permission === 'denied') {
      return {
        label: t.reminders.statusBlocked,
        cls: 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
      };
    }
    if (isSubscribed) {
      return {
        label: t.reminders.statusActive,
        cls: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
      };
    }
    if (preferences.localEnabled) {
      return {
        label: t.reminders.statusLocalOnly,
        cls: 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/30',
      };
    }
    return {
      label: t.reminders.statusOff,
      cls: 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]',
    };
  })();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reminders-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[86vh] overflow-y-auto studio-scroll rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-5 sm:p-6 flex flex-col gap-4"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="reminders-modal-title"
                  className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]"
                >
                  {t.reminders.modalTitle}
                </h2>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${statusBadge.cls}`}
                >
                  {statusBadge.label}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {t.reminders.modalSubtitle}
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

        {/* Web Push / Browser Notifications Card */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                {t.reminders.pushCardTitle}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                {!supportsNotifications
                  ? t.reminders.pushUnsupportedDesc
                  : permission === 'denied'
                  ? t.reminders.pushBlockedDesc
                  : isSubscribed && serverPushConfigured
                  ? t.reminders.pushActiveDesc
                  : t.reminders.pushOffDesc}
              </p>
            </div>

            {supportsNotifications && permission !== 'denied' && (
              <div className="flex items-center gap-2 shrink-0">
                {isEnabled ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={onDisablePush}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-bold text-rose-400 disabled:opacity-50 cursor-pointer"
                  >
                    <BellOff className="w-3.5 h-3.5" />
                    <span>{t.reminders.disablePushBtn}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={onEnablePush}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>{t.reminders.enablePushBtn}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {isIosNonStandalone && (
            <div className="flex items-start gap-2 rounded-xl bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/30 px-3 py-2 text-xs text-[var(--accent-gold)] font-semibold">
              <Smartphone className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{t.reminders.iosInstallHint}</span>
            </div>
          )}

          {supportsPush && permission !== 'denied' && (
            <div className="flex items-center justify-end">
              <button
                type="button"
                disabled={isBusy}
                onClick={onSendTest}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-app)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--accent-gold)] disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{t.reminders.testBtn}</span>
              </button>
            </div>
          )}
        </div>

        {/* Reminder Schedule Options */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-[var(--text-muted)]">
            {t.reminders.schedulesTitle}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(
              [
                ['morning', t.reminders.slotMorning],
                ['evening', t.reminders.slotEvening],
                ['night', t.reminders.slotNight],
                ['friday', t.reminders.slotFriday],
                ['goalNudge', t.reminders.localGoalLabel],
              ] as const
            ).map(([key, label]) => {
              const checked = preferences[key];
              return (
                <button
                  key={key}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => onUpdatePreferences({ [key]: !checked })}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-bold text-start transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/40 text-[var(--text-primary)]'
                      : 'bg-[var(--bg-app)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  <span>{label}</span>
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      checked
                        ? 'text-[var(--accent-gold)]'
                        : 'text-[var(--border-strong)]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Native Phone Calendar (.ics) Export */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
              {t.reminders.calendarTitle}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
              {t.reminders.calendarSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)]">
              <span>{t.reminders.calendarTimeLabel}</span>
              <input
                type="time"
                value={timeValue}
                onChange={(e) => {
                  const [hStr, mStr] = e.target.value.split(':');
                  const hour = Number.parseInt(hStr || '7', 10);
                  const minute = Number.parseInt(mStr || '0', 10);
                  if (Number.isFinite(hour) && Number.isFinite(minute)) {
                    onUpdatePreferences({
                      calendarHour: Math.max(0, Math.min(23, hour)),
                      calendarMinute: Math.max(0, Math.min(59, minute)),
                    });
                  }
                }}
                className="rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-mono-tech text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
              />
            </label>

            <button
              type="button"
              onClick={onDownloadCalendar}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-xs font-extrabold cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>{t.reminders.downloadIcsBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
