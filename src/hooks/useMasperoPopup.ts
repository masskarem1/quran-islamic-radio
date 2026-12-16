import { useCallback, useEffect, useRef, useState } from 'react';
import type { Station } from '../types/radio';

const POPUP_WINDOW_NAME = 'maspero_mini_player';

export function useMasperoPopup() {
  const popupRef = useRef<Window | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [popupStationId, setPopupStationId] = useState<string | null>(null);
  const [wasBlocked, setWasBlocked] = useState(false);

  const closePopup = useCallback(() => {
    try {
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close();
      }
    } catch {
      // Ignore cross-origin window close errors
    }
    popupRef.current = null;
    setIsPopupOpen(false);
    setPopupStationId(null);
  }, []);

  const openPopup = useCallback((station: Station): boolean => {
    if (!station.masperoUrl) return false;

    const width = 460;
    const height = 420;
    const availW = window.screen?.availWidth || 1280;
    const availH = window.screen?.availHeight || 720;
    const left = Math.max(0, availW - width - 30);
    const top = Math.max(0, availH - height - 60);

    const features = [
      'popup=yes',
      `width=${width}`,
      `height=${height}`,
      `left=${left}`,
      `top=${top}`,
      'resizable=yes',
      'scrollbars=yes',
    ].join(',');

    const win = window.open(station.masperoUrl, POPUP_WINDOW_NAME, features);
    if (!win) {
      setWasBlocked(true);
      setIsPopupOpen(false);
      return false;
    }

    popupRef.current = win;
    setWasBlocked(false);
    setIsPopupOpen(true);
    setPopupStationId(station.id);

    try {
      win.focus();
    } catch {
      // Ignore focus errors
    }

    return true;
  }, []);

  // Poll to detect when user closes the popup manually
  useEffect(() => {
    if (!isPopupOpen) return;

    const timerId = window.setInterval(() => {
      if (!popupRef.current || popupRef.current.closed) {
        popupRef.current = null;
        setIsPopupOpen(false);
        setPopupStationId(null);
      }
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isPopupOpen]);

  return {
    isPopupOpen,
    popupStationId,
    wasBlocked,
    openPopup,
    closePopup,
    clearBlockedNotice: useCallback(() => setWasBlocked(false), []),
  };
}
