export interface DailymotionPlayerState {
  volume?: number;
  muted?: boolean;
  playerIsPlaying?: boolean;
  videoIsPlaying?: boolean;
  error?: {
    code?: string;
    title?: string;
    message?: string;
  };
}

export interface DailymotionPlayerInstance {
  play: () => void;
  pause: () => void;
  setVolume: (volume: number) => void;
  setMute: (muted: boolean) => void;
  loadContent: (options: { video: string; params?: Record<string, unknown> }) => void;
  destroy: () => void;
  on: (eventName: string, callback: (state?: DailymotionPlayerState) => void) => void;
  off?: (eventName: string, callback: (state?: DailymotionPlayerState) => void) => void;
}

export interface DailymotionGlobal {
  createPlayer: (
    container: string | HTMLElement,
    options: {
      video?: string;
      player?: string;
      params?: Record<string, unknown>;
    }
  ) => Promise<DailymotionPlayerInstance>;
  events?: Record<string, string>;
}

declare global {
  interface Window {
    dailymotion?: DailymotionGlobal;
  }
}

const DM_SDK_URL = 'https://geo.dailymotion.com/libs/player/xi5eg.js';
const LOAD_TIMEOUT_MS = 8000;

let sdkPromise: Promise<DailymotionGlobal> | null = null;

export function loadDailymotionSdk(): Promise<DailymotionGlobal> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is unavailable'));
  }

  if (window.dailymotion?.createPlayer) {
    return Promise.resolve(window.dailymotion);
  }

  if (sdkPromise) {
    return sdkPromise;
  }

  sdkPromise = new Promise<DailymotionGlobal>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${DM_SDK_URL}"]`
    );

    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        sdkPromise = null;
        reject(new Error('Dailymotion SDK load timeout'));
      }
    }, LOAD_TIMEOUT_MS);

    const finishSuccess = () => {
      if (settled) return;
      if (window.dailymotion?.createPlayer) {
        settled = true;
        window.clearTimeout(timeoutId);
        resolve(window.dailymotion);
      } else {
        // Give the script a microtask/short poll if onload fired just before global attachment
        let attempts = 0;
        const poll = window.setInterval(() => {
          attempts += 1;
          if (window.dailymotion?.createPlayer) {
            settled = true;
            window.clearInterval(poll);
            window.clearTimeout(timeoutId);
            resolve(window.dailymotion);
          } else if (attempts >= 20) {
            settled = true;
            window.clearInterval(poll);
            window.clearTimeout(timeoutId);
            sdkPromise = null;
            reject(new Error('Dailymotion global missing after script load'));
          }
        }, 100);
      }
    };

    const finishError = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      sdkPromise = null;
      reject(new Error('Failed to load Dailymotion SDK script'));
    };

    if (existingScript) {
      existingScript.addEventListener('load', finishSuccess, { once: true });
      existingScript.addEventListener('error', finishError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = DM_SDK_URL;
    script.async = true;
    script.addEventListener('load', finishSuccess, { once: true });
    script.addEventListener('error', finishError, { once: true });
    document.head.appendChild(script);
  });

  return sdkPromise;
}
