import { useCallback, useEffect, useRef } from 'react';
import type { AppSection } from '../components/Header';

export const EXIT_DOUBLE_BACK_WINDOW_MS = 2500;

export type MobileBackResolution =
  | { type: 'close_modal' }
  | {
      type: 'navigate_section';
      targetSection: AppSection;
      nextHistory: AppSection[];
    }
  | { type: 'prompt_exit'; nextLastExitAttemptMs: number }
  | { type: 'allow_exit' };

export function resolveMobileBackAction(input: {
  hasOpenModal: boolean;
  activeSection: AppSection;
  previousSections: AppSection[];
  nowMs: number;
  lastExitAttemptMs: number;
  exitWindowMs?: number;
}): MobileBackResolution {
  if (input.hasOpenModal) {
    return { type: 'close_modal' };
  }

  if (input.activeSection !== 'welcome') {
    const nextHistory = [...input.previousSections];
    let targetSection: AppSection = 'welcome';
    while (nextHistory.length > 0) {
      const candidate = nextHistory.pop()!;
      if (candidate !== input.activeSection) {
        targetSection = candidate;
        break;
      }
    }
    return {
      type: 'navigate_section',
      targetSection,
      nextHistory,
    };
  }

  const windowMs = input.exitWindowMs ?? EXIT_DOUBLE_BACK_WINDOW_MS;
  if (
    input.lastExitAttemptMs > 0 &&
    input.nowMs - input.lastExitAttemptMs <= windowMs
  ) {
    return { type: 'allow_exit' };
  }

  return {
    type: 'prompt_exit',
    nextLastExitAttemptMs: input.nowMs,
  };
}

interface UseMobileBackNavigationOptions {
  activeSection: AppSection;
  hasOpenModal: boolean;
  onCloseTopModal: () => void;
  onSetSectionFromBack: (section: AppSection) => void;
  onPromptExitToast: () => void;
}

export function useMobileBackNavigation({
  activeSection,
  hasOpenModal,
  onCloseTopModal,
  onSetSectionFromBack,
  onPromptExitToast,
}: UseMobileBackNavigationOptions) {
  const previousSectionsRef = useRef<AppSection[]>([]);
  const lastExitAttemptMsRef = useRef(0);
  const exitWindowTimerRef = useRef<number | null>(null);

  const activeSectionRef = useRef(activeSection);
  activeSectionRef.current = activeSection;

  const hasOpenModalRef = useRef(hasOpenModal);
  hasOpenModalRef.current = hasOpenModal;

  const onCloseTopModalRef = useRef(onCloseTopModal);
  onCloseTopModalRef.current = onCloseTopModal;

  const onSetSectionFromBackRef = useRef(onSetSectionFromBack);
  onSetSectionFromBackRef.current = onSetSectionFromBack;

  const onPromptExitToastRef = useRef(onPromptExitToast);
  onPromptExitToastRef.current = onPromptExitToast;

  const clearExitWindowTimer = useCallback(() => {
    if (exitWindowTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(exitWindowTimerRef.current);
      exitWindowTimerRef.current = null;
    }
  }, []);

  const ensureHistoryGuard = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const state = window.history.state as
        | { quranRadioGuard?: boolean }
        | null
        | undefined;
      if (state?.quranRadioGuard !== true) {
        window.history.pushState({ quranRadioGuard: true }, '');
      }
    } catch {
      // Ignore history restrictions in sandboxed environments
    }
  }, []);

  // Re-arm guard whenever user enters a sub-section or opens a modal
  useEffect(() => {
    if (hasOpenModal || activeSection !== 'welcome') {
      clearExitWindowTimer();
      lastExitAttemptMsRef.current = 0;
      ensureHistoryGuard();
    }
  }, [activeSection, clearExitWindowTimer, ensureHistoryGuard, hasOpenModal]);

  // Arm guard on first user interaction (required for Android Chrome back interception)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    ensureHistoryGuard();

    const onGesture = () => {
      if (exitWindowTimerRef.current === null) {
        ensureHistoryGuard();
      }
    };

    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('touchstart', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('touchstart', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }, [ensureHistoryGuard]);

  // Intercept browser / Android Back button via popstate
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onPopState = () => {
      const resolution = resolveMobileBackAction({
        hasOpenModal: hasOpenModalRef.current,
        activeSection: activeSectionRef.current,
        previousSections: previousSectionsRef.current,
        nowMs: Date.now(),
        lastExitAttemptMs: lastExitAttemptMsRef.current,
      });

      if (resolution.type === 'close_modal') {
        clearExitWindowTimer();
        lastExitAttemptMsRef.current = 0;
        onCloseTopModalRef.current();
        ensureHistoryGuard();
        return;
      }

      if (resolution.type === 'navigate_section') {
        clearExitWindowTimer();
        lastExitAttemptMsRef.current = 0;
        previousSectionsRef.current = resolution.nextHistory;
        onSetSectionFromBackRef.current(resolution.targetSection);
        ensureHistoryGuard();
        return;
      }

      if (resolution.type === 'prompt_exit') {
        lastExitAttemptMsRef.current = resolution.nextLastExitAttemptMs;
        onPromptExitToastRef.current();
        clearExitWindowTimer();
        // Leave guard un-pushed for 2.5s so a second Back press exits natively
        exitWindowTimerRef.current = window.setTimeout(() => {
          exitWindowTimerRef.current = null;
          lastExitAttemptMsRef.current = 0;
          ensureHistoryGuard();
        }, EXIT_DOUBLE_BACK_WINDOW_MS);
        return;
      }

      // allow_exit: clear timer so browser exits cleanly without re-pushing
      clearExitWindowTimer();
      lastExitAttemptMsRef.current = 0;
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      clearExitWindowTimer();
    };
  }, [clearExitWindowTimer, ensureHistoryGuard]);

  const recordSectionChange = useCallback(
    (from: AppSection, to: AppSection) => {
      clearExitWindowTimer();
      lastExitAttemptMsRef.current = 0;
      if (to === 'welcome') {
        previousSectionsRef.current = [];
        return;
      }
      if (from === to) return;
      const prev = previousSectionsRef.current;
      if (prev[prev.length - 1] !== from) {
        previousSectionsRef.current = [...prev, from].slice(-6);
      }
    },
    [clearExitWindowTimer]
  );

  return { recordSectionChange };
}
