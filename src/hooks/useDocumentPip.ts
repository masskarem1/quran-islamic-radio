import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language, Theme } from '../types/radio';

interface DocumentPictureInPictureApi {
  requestWindow: (options?: { width?: number; height?: number }) => Promise<Window>;
  window: Window | null;
}

declare global {
  interface Window {
    documentPictureInPicture?: DocumentPictureInPictureApi;
  }
}

interface UseDocumentPipOptions {
  language: Language;
  theme: Theme;
  title: string;
}

export function useDocumentPip({ language, theme, title }: UseDocumentPipOptions) {
  const pipWindowRef = useRef<Window | null>(null);
  const [pipContainer, setPipContainer] = useState<HTMLElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const isSupported =
    typeof window !== 'undefined' && 'documentPictureInPicture' in window;

  const syncDocumentAttributes = useCallback(
    (win: Window) => {
      const root = win.document.documentElement;
      root.lang = language;
      root.dir = language === 'ar' ? 'rtl' : 'ltr';
      if (theme === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      win.document.title = title;
    },
    [language, theme, title]
  );

  const closePip = useCallback(() => {
    try {
      pipWindowRef.current?.close();
    } catch {
      // ignore
    }
    pipWindowRef.current = null;
    setPipContainer(null);
    setIsOpen(false);
  }, []);

  const openPip = useCallback(async () => {
    if (!isSupported || !window.documentPictureInPicture) return false;

    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      pipWindowRef.current.focus();
      return true;
    }

    try {
      const pipWin = await window.documentPictureInPicture.requestWindow({
        width: 390,
        height: 185,
      });

      // Copy stylesheets and style tags from main document
      const styleNodes = document.querySelectorAll('link[rel="stylesheet"], style');
      styleNodes.forEach((node) => {
        pipWin.document.head.appendChild(node.cloneNode(true));
      });

      syncDocumentAttributes(pipWin);
      pipWin.document.body.style.margin = '0';

      const rootDiv = pipWin.document.createElement('div');
      rootDiv.id = 'pip-root';
      rootDiv.style.height = '100vh';
      pipWin.document.body.appendChild(rootDiv);

      pipWindowRef.current = pipWin;
      setPipContainer(rootDiv);
      setIsOpen(true);

      pipWin.addEventListener(
        'pagehide',
        () => {
          pipWindowRef.current = null;
          setPipContainer(null);
          setIsOpen(false);
        },
        { once: true }
      );

      return true;
    } catch {
      return false;
    }
  }, [isSupported, syncDocumentAttributes]);

  const togglePip = useCallback(() => {
    if (isOpen) {
      closePip();
    } else {
      void openPip();
    }
  }, [closePip, isOpen, openPip]);

  // Keep PiP window synced when language, theme, or title changes
  useEffect(() => {
    const win = pipWindowRef.current;
    if (!win || win.closed) return;
    syncDocumentAttributes(win);
  }, [syncDocumentAttributes]);

  // Close PiP window if main app unmounts
  useEffect(() => {
    return () => {
      try {
        pipWindowRef.current?.close();
      } catch {
        // ignore
      }
    };
  }, []);

  return {
    isSupported,
    isOpen,
    pipContainer,
    openPip,
    closePip,
    togglePip,
  };
}
