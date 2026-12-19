import { useEffect, useState } from 'react';

export type ScreenDeviceClass = 'xs-phone' | 'phone' | 'tablet' | 'desktop' | 'wide';
export type ScreenOrientation = 'portrait' | 'landscape';

export interface ScreenMetrics {
  width: number;
  height: number;
  visualHeight: number;
  offsetTop: number;
  dpr: number;
  orientation: ScreenOrientation;
  deviceClass: ScreenDeviceClass;
  isCompactWidth: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isShortHeight: boolean;
  isLandscapeMobile: boolean;
  isTouch: boolean;
  isStandalone: boolean;
  canvasPadding: number;
  headerHeight: number;
  footerHeight: number;
  maxDockHeightPx: number;
}

function measureScreen(): ScreenMetrics {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 800,
      visualHeight: 800,
      offsetTop: 0,
      dpr: 1,
      orientation: 'landscape',
      deviceClass: 'desktop',
      isCompactWidth: false,
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isShortHeight: false,
      isLandscapeMobile: false,
      isTouch: false,
      isStandalone: false,
      canvasPadding: 56,
      headerHeight: 48,
      footerHeight: 68,
      maxDockHeightPx: 480,
    };
  }

  const vv = window.visualViewport;
  const width = Math.max(280, Math.round(vv ? vv.width : window.innerWidth));
  const height = Math.max(320, Math.round(window.innerHeight));
  const visualHeight = Math.max(280, Math.round(vv ? vv.height : window.innerHeight));
  const offsetTop = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
  const dpr = Math.min(4, Math.max(1, window.devicePixelRatio || 1));

  const orientation: ScreenOrientation = width >= height ? 'landscape' : 'portrait';
  const isTouch =
    window.matchMedia?.('(pointer: coarse)').matches ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  const isStandalone =
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

  let deviceClass: ScreenDeviceClass = 'desktop';
  if (width < 390) deviceClass = 'xs-phone';
  else if (width < 640) deviceClass = 'phone';
  else if (width < 1024) deviceClass = 'tablet';
  else if (width >= 1536) deviceClass = 'wide';

  const isCompactWidth = width < 400;
  const isMobile = width < 640;
  const isTablet = width >= 640 && width < 1024;
  const isDesktop = width >= 1024;
  const isShortHeight = visualHeight < 540;
  const isLandscapeMobile = orientation === 'landscape' && visualHeight < 520;

  const headerHeight = isLandscapeMobile ? 42 : isCompactWidth ? 46 : 48;
  const footerHeight = isLandscapeMobile ? 56 : isCompactWidth ? 62 : 68;
  const canvasPadding = isCompactWidth ? 16 : isMobile ? 24 : isTablet ? 40 : 56;
  const maxDockHeightPx = Math.max(160, visualHeight - headerHeight - footerHeight - 36);

  return {
    width,
    height,
    visualHeight,
    offsetTop,
    dpr,
    orientation,
    deviceClass,
    isCompactWidth,
    isMobile,
    isTablet,
    isDesktop,
    isShortHeight,
    isLandscapeMobile,
    isTouch,
    isStandalone,
    canvasPadding,
    headerHeight,
    footerHeight,
    maxDockHeightPx,
  };
}

export function applyScreenMetricsToDom(m: ScreenMetrics): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.screenClass = m.deviceClass;
  root.dataset.screenOrientation = m.orientation;
  root.dataset.touchDevice = m.isTouch ? 'true' : 'false';
  root.dataset.compactHeight = m.isShortHeight ? 'true' : 'false';
  root.style.setProperty('--app-vw', `${m.width}px`);
  root.style.setProperty('--app-vh', `${m.visualHeight}px`);
  root.style.setProperty('--app-offset-top', `${m.offsetTop}px`);
  root.style.setProperty('--studio-header-h', `${m.headerHeight}px`);
  root.style.setProperty('--studio-footer-h', `${m.footerHeight}px`);
  root.style.setProperty('--studio-dock-max-h', `${m.maxDockHeightPx}px`);
}

let cachedMetrics: ScreenMetrics | null = null;
const listeners = new Set<(m: ScreenMetrics) => void>();
let globalListenersAttached = false;
let rafScheduleId = 0;

function notifyAll() {
  rafScheduleId = 0;
  const next = measureScreen();
  const prev = cachedMetrics;
  if (
    prev &&
    prev.width === next.width &&
    prev.height === next.height &&
    prev.visualHeight === next.visualHeight &&
    prev.offsetTop === next.offsetTop &&
    prev.orientation === next.orientation &&
    prev.isTouch === next.isTouch &&
    prev.isStandalone === next.isStandalone
  ) {
    return;
  }
  cachedMetrics = next;
  applyScreenMetricsToDom(next);
  listeners.forEach((cb) => cb(next));
}

function scheduleMeasure() {
  if (typeof window === 'undefined') return;
  if (rafScheduleId) cancelAnimationFrame(rafScheduleId);
  rafScheduleId = requestAnimationFrame(notifyAll);
}

function ensureGlobalScreenListeners() {
  if (typeof window === 'undefined' || globalListenersAttached) return;
  globalListenersAttached = true;

  const initial = measureScreen();
  cachedMetrics = initial;
  applyScreenMetricsToDom(initial);

  window.addEventListener('resize', scheduleMeasure, { passive: true });
  window.addEventListener('orientationchange', scheduleMeasure, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleMeasure, { passive: true });
  window.visualViewport?.addEventListener('scroll', scheduleMeasure, { passive: true });

  const pointerMq = window.matchMedia?.('(pointer: coarse)');
  pointerMq?.addEventListener?.('change', scheduleMeasure);
  const displayMq = window.matchMedia?.('(display-mode: standalone)');
  displayMq?.addEventListener?.('change', scheduleMeasure);
  const fullscreenMq = window.matchMedia?.('(display-mode: fullscreen)');
  fullscreenMq?.addEventListener?.('change', scheduleMeasure);
}

export function useScreenAdapter(): ScreenMetrics {
  const [metrics, setMetrics] = useState<ScreenMetrics>(() => {
    ensureGlobalScreenListeners();
    return cachedMetrics || measureScreen();
  });

  useEffect(() => {
    ensureGlobalScreenListeners();
    const sync = () => {
      const fresh = measureScreen();
      cachedMetrics = fresh;
      applyScreenMetricsToDom(fresh);
      setMetrics(fresh);
    };
    sync();
    listeners.add(setMetrics);
    return () => {
      listeners.delete(setMetrics);
    };
  }, []);

  return metrics;
}
