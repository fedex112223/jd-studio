import { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface SharedPWAState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (Capacitor.isNativePlatform()) return true;
  } catch {
    // ignore if Capacitor bridge is unavailable
  }
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (typeof window.matchMedia === 'function') {
    if (window.matchMedia('(display-mode: fullscreen)').matches) return true;
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
    if (window.matchMedia('(display-mode: window-controls-overlay)').matches) return true;
  }
  return false;
}

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return true;
  // iPadOS 13+ reports Macintosh in userAgent with touch points
  return ua.includes('macintosh') && window.navigator.maxTouchPoints > 1;
}

function detectAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  return /android/i.test(window.navigator.userAgent);
}

function detectInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

let sharedState: SharedPWAState = {
  deferredPrompt: null,
  isInstalled: detectStandalone(),
};

const listeners = new Set<() => void>();
let globalListenersBound = false;

function emitSharedState() {
  listeners.forEach((listener) => listener());
}

function bindGlobalPWAListeners() {
  if (globalListenersBound || typeof window === 'undefined') return;
  globalListenersBound = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    sharedState = {
      ...sharedState,
      deferredPrompt: e as BeforeInstallPromptEvent,
    };
    emitSharedState();
  });

  window.addEventListener('appinstalled', () => {
    sharedState = {
      deferredPrompt: null,
      isInstalled: true,
    };
    emitSharedState();
  });

  if (typeof window.matchMedia === 'function') {
    const modes = ['(display-mode: fullscreen)', '(display-mode: standalone)'];
    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches && !sharedState.isInstalled) {
        sharedState = {
          deferredPrompt: null,
          isInstalled: true,
        };
        emitSharedState();
      }
    };
    modes.forEach((query) => {
      const mq = window.matchMedia(query);
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', handleDisplayModeChange);
      }
    });
  }
}

// Capture beforeinstallprompt immediately on module load so it is never missed during onboarding steps 1-2
bindGlobalPWAListeners();

export function usePWAInstall() {
  const [snapshot, setSnapshot] = useState<SharedPWAState>(() => ({
    deferredPrompt: sharedState.deferredPrompt,
    isInstalled: sharedState.isInstalled || detectStandalone(),
  }));
  const [isIOS] = useState<boolean>(detectIOS);
  const [isAndroid] = useState<boolean>(detectAndroid);
  const [isInIframe] = useState<boolean>(detectInIframe);

  useEffect(() => {
    bindGlobalPWAListeners();
    const sync = () => {
      const nextInstalled = sharedState.isInstalled || detectStandalone();
      if (nextInstalled && !sharedState.isInstalled) {
        sharedState = { deferredPrompt: null, isInstalled: true };
      }
      setSnapshot({
        deferredPrompt: sharedState.deferredPrompt,
        isInstalled: nextInstalled,
      });
    };
    sync();
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const recheckInstalled = useCallback(() => {
    const installed = detectStandalone();
    if (installed && !sharedState.isInstalled) {
      sharedState = { deferredPrompt: null, isInstalled: true };
      emitSharedState();
    }
    return sharedState.isInstalled;
  }, []);

  const install = useCallback(async () => {
    const promptEvent = sharedState.deferredPrompt;
    if (!promptEvent) return false;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        sharedState = { deferredPrompt: null, isInstalled: true };
        emitSharedState();
        return true;
      }
      // Browser consumes the prompt event once userChoice resolves
      sharedState = { ...sharedState, deferredPrompt: null };
      emitSharedState();
      return false;
    } catch {
      return false;
    }
  }, []);

  return {
    isInstallable: Boolean(snapshot.deferredPrompt) && !snapshot.isInstalled,
    isInstalled: snapshot.isInstalled,
    isIOS,
    isAndroid,
    isInIframe,
    install,
    recheckInstalled,
  };
}

const PWA_AUTO_FULLSCREEN_KEY = 'jdstudio_pwa_auto_fullscreen';
const autoFsListeners = new Set<(enabled: boolean) => void>();

export function getStoredPwaAutoFullscreen(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(PWA_AUTO_FULLSCREEN_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function setStoredPwaAutoFullscreen(enabled: boolean): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PWA_AUTO_FULLSCREEN_KEY, enabled ? 'true' : 'false');
    } catch {
      // ignore storage quota errors
    }
    document.documentElement.dataset.pwaAutoFullscreen = enabled ? 'true' : 'false';
  }
  autoFsListeners.forEach((cb) => cb(enabled));
}

export function requestBrowserFullscreenSafe(): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  if (document.fullscreenElement) return Promise.resolve(true);
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  if (typeof el.requestFullscreen === 'function') {
    return el
      .requestFullscreen({ navigationUI: 'hide' })
      .then(() => true)
      .catch(() =>
        el
          .requestFullscreen()
          .then(() => true)
          .catch(() => false)
      );
  }
  if (typeof el.webkitRequestFullscreen === 'function') {
    try {
      const res = el.webkitRequestFullscreen();
      if (res && typeof (res as Promise<void>).then === 'function') {
        return (res as Promise<void>).then(() => true).catch(() => false);
      }
      return Promise.resolve(true);
    } catch {
      return Promise.resolve(false);
    }
  }
  return Promise.resolve(false);
}

export function exitBrowserFullscreenSafe(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
    return doc.exitFullscreen().catch(() => {});
  }
  if (typeof doc.webkitExitFullscreen === 'function') {
    try {
      const res = doc.webkitExitFullscreen();
      if (res && typeof (res as Promise<void>).catch === 'function') {
        return (res as Promise<void>).catch(() => {});
      }
    } catch {
      // ignore
    }
  }
  return Promise.resolve();
}

export function usePwaAutoFullscreen() {
  const [autoFullscreen, setAutoFullscreenState] = useState<boolean>(getStoredPwaAutoFullscreen);

  useEffect(() => {
    const sync = (next: boolean) => setAutoFullscreenState(next);
    autoFsListeners.add(sync);
    document.documentElement.dataset.pwaAutoFullscreen = getStoredPwaAutoFullscreen() ? 'true' : 'false';
    return () => {
      autoFsListeners.delete(sync);
    };
  }, []);

  const setAutoFullscreen = useCallback((enabled: boolean) => {
    setStoredPwaAutoFullscreen(enabled);
  }, []);

  return {
    autoFullscreen,
    setAutoFullscreen,
    enterFullscreenNow: requestBrowserFullscreenSafe,
    exitFullscreenNow: exitBrowserFullscreenSafe,
  };
}
