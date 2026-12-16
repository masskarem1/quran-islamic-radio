import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import { useLocalStorage } from './useLocalStorage';
import {
  buildQuranReminderIcs,
  DEFAULT_REMINDER_PREFERENCES,
  pickEncouragingMessage,
  urlBase64ToUint8Array,
  type ReminderPreferencesState,
} from '../utils/reminders';

interface UseQuranRemindersOptions {
  t: TranslationDictionary;
  language: Language;
  todayMinutes: number;
  dailyGoalMinutes: number;
  isPlaying: boolean;
  onInAppReminder: (message: string) => void;
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function useQuranReminders({
  t,
  language,
  todayMinutes,
  dailyGoalMinutes,
  isPlaying,
  onInAppReminder,
}: UseQuranRemindersOptions) {
  const [preferences, setPreferences] = useLocalStorage<ReminderPreferencesState>(
    'quran_radio_reminders_v1',
    DEFAULT_REMINDER_PREFERENCES
  );
  const [serverPushConfigured, setServerPushConfigured] = useState(false);
  const [vapidPublicKey, setVapidPublicKey] = useState<string | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'default'
  );

  const lastAutoNudgeDayRef = useRef<string>('');
  const lastTimedLocalDayRef = useRef<string>('');

  const supportsNotifications =
    typeof window !== 'undefined' && 'Notification' in window;
  const supportsPush =
    supportsNotifications &&
    'serviceWorker' in navigator &&
    'PushManager' in window;

  const isIosNonStandalone = (() => {
    if (typeof window === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/i.test(ua);
    const nav = navigator as Navigator & { standalone?: boolean };
    const isStandalone =
      Boolean(nav.standalone) ||
      window.matchMedia?.('(display-mode: standalone)').matches;
    return isIos && !isStandalone;
  })();

  // Fetch server push readiness & check existing browser subscription
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch('/api/push-subscribe', { cache: 'no-store' });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as {
            configured?: boolean;
            publicKey?: string | null;
          };
          setServerPushConfigured(Boolean(data.configured));
          setVapidPublicKey(data.publicKey ?? null);
        }
      } catch {
        // Ignore offline/network errors
      }

      if (!supportsPush || cancelled) return;
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const existingSub = reg ? await reg.pushManager.getSubscription() : null;
        if (!cancelled) {
          setIsSubscribed(Boolean(existingSub));
        }
      } catch {
        // Ignore service worker probe errors
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [supportsPush]);

  const showSystemOrToast = useCallback(
    async (title: string, body: string) => {
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          if ('serviceWorker' in navigator) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) {
              await reg.showNotification(title, {
                body,
                icon: '/icon.svg',
                badge: '/icon.svg',
                dir: 'auto',
                tag: 'quran-local-reminder',
                data: { url: '/?station=maspero-7' },
              });
              return true;
            }
          }
          new Notification(title, { body, icon: '/icon.svg' });
          return true;
        } catch {
          // Fall back to in-app toast
        }
      }
      onInAppReminder(body);
      return false;
    },
    [onInAppReminder]
  );

  const syncSubscriptionToServer = useCallback(
    async (
      subscription: PushSubscription,
      nextPrefs: ReminderPreferencesState
    ) => {
      await fetch('/api/push-subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'subscribe',
          subscription: subscription.toJSON(),
          preferences: {
            language,
            morning: nextPrefs.morning,
            evening: nextPrefs.evening,
            night: nextPrefs.night,
            friday: nextPrefs.friday,
          },
        }),
      });
    },
    [language]
  );

  const enableWebPush = useCallback(async () => {
    if (!supportsNotifications) return;
    setIsBusy(true);
    try {
      const nextPermission = await Notification.requestPermission();
      setPermission(nextPermission);
      if (nextPermission !== 'granted') {
        return;
      }

      setPreferences((prev) => ({ ...prev, localEnabled: true }));

      if (supportsPush && serverPushConfigured && vapidPublicKey) {
        let reg = await navigator.serviceWorker.getRegistration();
        if (!reg) {
          reg = await navigator.serviceWorker.register('/sw.js');
        }
        await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
          });
        }
        await syncSubscriptionToServer(sub, preferences);
        setIsSubscribed(true);
      }

      onInAppReminder(t.reminders.testSentToast);
    } catch {
      onInAppReminder(t.reminders.testFailedToast);
    } finally {
      setIsBusy(false);
    }
  }, [
    onInAppReminder,
    preferences,
    serverPushConfigured,
    setPreferences,
    supportsNotifications,
    supportsPush,
    syncSubscriptionToServer,
    t.reminders.testFailedToast,
    t.reminders.testSentToast,
    vapidPublicKey,
  ]);

  const disableWebPush = useCallback(async () => {
    setIsBusy(true);
    try {
      setPreferences((prev) => ({ ...prev, localEnabled: false }));
      if (supportsPush) {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (sub) {
          const endpoint = sub.endpoint;
          await sub.unsubscribe().catch(() => false);
          await fetch('/api/push-subscribe', {
            method: 'DELETE',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ endpoint }),
          }).catch(() => undefined);
        }
      }
      setIsSubscribed(false);
    } finally {
      setIsBusy(false);
    }
  }, [setPreferences, supportsPush]);

  const updatePreferences = useCallback(
    async (patch: Partial<ReminderPreferencesState>) => {
      const next: ReminderPreferencesState = { ...preferences, ...patch };
      setPreferences(next);

      if (supportsPush && isSubscribed) {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          const sub = reg ? await reg.pushManager.getSubscription() : null;
          if (sub) {
            await syncSubscriptionToServer(sub, next);
          }
        } catch {
          // Ignore silent sync error
        }
      }
    },
    [isSubscribed, preferences, setPreferences, supportsPush, syncSubscriptionToServer]
  );

  const sendTestNotification = useCallback(async () => {
    setIsBusy(true);
    try {
      if (supportsPush && isSubscribed) {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (sub) {
          const res = await fetch('/api/push-subscribe', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              action: 'test',
              subscription: sub.toJSON(),
              preferences: {
                language,
                morning: preferences.morning,
                evening: preferences.evening,
                night: preferences.night,
                friday: preferences.friday,
              },
            }),
          });
          if (res.ok) {
            onInAppReminder(t.reminders.testSentToast);
            return;
          }
        }
      }

      const body = pickEncouragingMessage(language);
      await showSystemOrToast(t.appName, body);
    } catch {
      onInAppReminder(t.reminders.testFailedToast);
    } finally {
      setIsBusy(false);
    }
  }, [
    isSubscribed,
    language,
    onInAppReminder,
    preferences.evening,
    preferences.friday,
    preferences.morning,
    preferences.night,
    showSystemOrToast,
    supportsPush,
    t.appName,
    t.reminders.testFailedToast,
    t.reminders.testSentToast,
  ]);

  const downloadCalendarReminder = useCallback(() => {
    const ics = buildQuranReminderIcs({
      language,
      hour: preferences.calendarHour,
      minute: preferences.calendarMinute,
      appUrl: `${window.location.origin}/?station=maspero-7`,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'quran-radio-daily-reminder.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onInAppReminder(t.reminders.icsDownloadedToast);
  }, [
    language,
    onInAppReminder,
    preferences.calendarHour,
    preferences.calendarMinute,
    t.reminders.icsDownloadedToast,
  ]);

  // Local gentle reminders while the app is open
  useEffect(() => {
    if (!preferences.localEnabled) return;

    const checkLocalReminders = () => {
      const now = new Date();
      const today = getLocalDateKey(now);

      // Scheduled local reminder at calendarHour:calendarMinute
      if (
        lastTimedLocalDayRef.current !== today &&
        now.getHours() === preferences.calendarHour &&
        now.getMinutes() === preferences.calendarMinute
      ) {
        lastTimedLocalDayRef.current = today;
        void showSystemOrToast(t.appName, pickEncouragingMessage(language, now.getDate()));
        return;
      }

      // Goal nudge if user opened app, isn't playing, and still under daily goal
      if (
        preferences.goalNudge &&
        !isPlaying &&
        todayMinutes < dailyGoalMinutes &&
        lastAutoNudgeDayRef.current !== today
      ) {
        lastAutoNudgeDayRef.current = today;
        const msg =
          language === 'ar'
            ? `متبقي لك ${dailyGoalMinutes - todayMinutes} دقيقة لتحقيق هدفك اليومي مع القرآن الكريم.`
            : `${dailyGoalMinutes - todayMinutes} minutes left toward your daily Quran listening goal today.`;
        onInAppReminder(msg);
      }
    };

    const timeoutId = window.setTimeout(checkLocalReminders, 45000);
    const intervalId = window.setInterval(checkLocalReminders, 60000);
    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [
    dailyGoalMinutes,
    isPlaying,
    language,
    onInAppReminder,
    preferences.calendarHour,
    preferences.calendarMinute,
    preferences.goalNudge,
    preferences.localEnabled,
    showSystemOrToast,
    t.appName,
    todayMinutes,
  ]);

  return {
    preferences,
    supportsNotifications,
    supportsPush,
    serverPushConfigured,
    permission,
    isSubscribed,
    isBusy,
    isIosNonStandalone,
    isAnyReminderActive: isSubscribed || preferences.localEnabled,
    enableWebPush,
    disableWebPush,
    updatePreferences,
    sendTestNotification,
    downloadCalendarReminder,
  };
}
