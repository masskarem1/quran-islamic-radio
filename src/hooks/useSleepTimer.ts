import { useCallback, useEffect, useRef, useState } from 'react';

export const SLEEP_PRESETS_MINUTES = [15, 30, 45, 60, 90] as const;

export function formatRemainingTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function useSleepTimer(onExpire: () => void) {
  const [selectedMinutes, setSelectedMinutes] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const setTimer = useCallback((minutes: number | null) => {
    if (minutes === null || minutes <= 0) {
      setSelectedMinutes(null);
      setRemainingSeconds(0);
      return;
    }
    const rounded = Math.round(minutes);
    setSelectedMinutes(rounded);
    setRemainingSeconds(rounded * 60);
  }, []);

  useEffect(() => {
    if (selectedMinutes === null || remainingSeconds <= 0) return;

    const timerId = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          setSelectedMinutes(null);
          onExpireRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [selectedMinutes, remainingSeconds > 0]);

  const isActive = selectedMinutes !== null && remainingSeconds > 0;
  // Smooth 30-second fade-out before pausing
  const fadeMultiplier =
    isActive && remainingSeconds <= 30
      ? Math.max(0.05, remainingSeconds / 30)
      : 1;

  return {
    selectedMinutes,
    remainingSeconds,
    isActive,
    fadeMultiplier,
    formattedRemaining: formatRemainingTime(remainingSeconds),
    setTimer,
  };
}
