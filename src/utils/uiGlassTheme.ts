import React, { useEffect, useState } from 'react';

export type UiGlassMode = 'matte' | 'frosted' | 'liquid' | 'flat';

export const UI_GLASS_STORAGE_KEY = 'jdstudio_ui_glass_mode_v1';
export const UI_GLASS_COLOR_STORAGE_KEY = 'jdstudio_ui_glass_color_v1';
export const UI_GLASS_BLUR_STORAGE_KEY = 'jdstudio_ui_glass_blur_v1';
export const DEFAULT_UI_GLASS_COLOR = '#18181c';
export const DEFAULT_UI_GLASS_BLUR = 24;

const GLASS_CHANGE_EVENT = 'jdstudio-glass-change';
const GLASS_COLOR_CHANGE_EVENT = 'jdstudio-glass-color-change';
const GLASS_BLUR_CHANGE_EVENT = 'jdstudio-glass-blur-change';

export interface UiGlassModeMeta {
  id: UiGlassMode;
  label: string;
  shortLabel: string;
  description: string;
}

export interface UiGlassColorPreset {
  label: string;
  hex: string;
}

export const UI_GLASS_COLOR_PRESETS: UiGlassColorPreset[] = [
  { label: 'Gris Neutro', hex: '#18181c' },
  { label: 'Grafito', hex: '#374151' },
  { label: 'Plata', hex: '#94a3b8' },
  { label: 'Azul Zafiro', hex: '#1d4ed8' },
  { label: 'Cian Hielo', hex: '#0891b2' },
  { label: 'Esmeralda', hex: '#059669' },
  { label: 'Violeta', hex: '#6d28d9' },
  { label: 'Magenta', hex: '#be185d' },
  { label: 'Ámbar', hex: '#d97706' },
  { label: 'Carmesí', hex: '#dc2626' },
];

export const UI_GLASS_MODES: UiGlassModeMeta[] = [
  {
    id: 'matte',
    label: 'Esmerilado Mate',
    shortLabel: 'Mate',
    description: 'Vidrio satinado con micro-grano y difuminado regulable',
  },
  {
    id: 'frosted',
    label: 'Cristal Translúcido',
    shortLabel: 'Translúcido',
    description: 'Vidrio transparente con difuminado regulable y halo luminoso en bordes',
  },
  {
    id: 'liquid',
    label: 'Cristal Líquido',
    shortLabel: 'Líquido',
    description: 'Reflejo especular brillante en ángulo y bisel de cristal pulido',
  },
  {
    id: 'flat',
    label: 'Clásico Plano',
    shortLabel: 'Plano',
    description: 'Interfaz tradicional de estudio: gris sólido plano sin desenfoque ni efectos',
  },
];

function normalizeHex(hex: unknown): string {
  if (typeof hex !== 'string') return DEFAULT_UI_GLASS_COLOR;
  const clean = hex.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(clean)) return clean;
  if (/^#[0-9a-f]{3}$/.test(clean)) {
    return (
      '#' +
      clean[1] +
      clean[1] +
      clean[2] +
      clean[2] +
      clean[3] +
      clean[3]
    );
  }
  return DEFAULT_UI_GLASS_COLOR;
}

function normalizeBlur(blur: unknown): number {
  const num = Number(blur);
  if (!Number.isFinite(num)) return DEFAULT_UI_GLASS_BLUR;
  return Math.max(0, Math.min(48, Math.round(num)));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex);
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function getStoredUiGlassMode(): UiGlassMode {
  if (typeof window === 'undefined') return 'matte';
  try {
    const val = window.localStorage.getItem(UI_GLASS_STORAGE_KEY);
    if (val === 'matte' || val === 'frosted' || val === 'liquid' || val === 'flat') {
      return val;
    }
  } catch {
    // ignore storage access issues
  }
  return 'matte';
}

export function getStoredUiGlassColor(): string {
  if (typeof window === 'undefined') return DEFAULT_UI_GLASS_COLOR;
  try {
    const val = window.localStorage.getItem(UI_GLASS_COLOR_STORAGE_KEY);
    if (val) return normalizeHex(val);
  } catch {
    // ignore
  }
  return DEFAULT_UI_GLASS_COLOR;
}

export function getStoredUiGlassBlur(): number {
  if (typeof window === 'undefined') return DEFAULT_UI_GLASS_BLUR;
  try {
    const val = window.localStorage.getItem(UI_GLASS_BLUR_STORAGE_KEY);
    if (val !== null) return normalizeBlur(val);
  } catch {
    // ignore
  }
  return DEFAULT_UI_GLASS_BLUR;
}

function computeGlassTokens(mode: UiGlassMode, colorHex: string) {
  const norm = normalizeHex(colorHex);
  const { r: rawR, g: rawG, b: rawB } = hexToRgb(norm);
  // Keep bright user picks readable underneath crisp light UI typography
  const lum = (0.299 * rawR + 0.587 * rawG + 0.114 * rawB) / 255;
  const scale = lum > 0.68 ? 0.56 : lum > 0.5 ? 0.74 : 1;
  const r = clampByte(rawR * scale);
  const g = clampByte(rawG * scale);
  const b = clampByte(rawB * scale);

  const borderR = clampByte(rawR * 0.45 + 145);
  const borderG = clampByte(rawG * 0.45 + 145);
  const borderB = clampByte(rawB * 0.45 + 145);

  if (mode === 'flat') {
    return {
      bg: `rgb(${r}, ${g}, ${b})`,
      subtleBg: `rgb(${clampByte(r * 0.78)}, ${clampByte(g * 0.78)}, ${clampByte(b * 0.78)})`,
      chipBg: `rgb(${clampByte(r + 18)}, ${clampByte(g + 18)}, ${clampByte(b + 18)})`,
      activeBg: `rgb(${clampByte(r + 38)}, ${clampByte(g + 38)}, ${clampByte(b + 38)})`,
      border: `rgb(${clampByte(r + 28)}, ${clampByte(g + 28)}, ${clampByte(b + 28)})`,
    };
  }
  if (mode === 'frosted') {
    const fScale = lum > 0.48 ? 0.42 : 0.78;
    const fr = clampByte(rawR * fScale);
    const fg = clampByte(rawG * fScale);
    const fb = clampByte(rawB * fScale);
    return {
      bg: `rgba(${fr}, ${fg}, ${fb}, 0.62)`,
      subtleBg: `rgba(${clampByte(fr * 0.8)}, ${clampByte(fg * 0.8)}, ${clampByte(fb * 0.8)}, 0.54)`,
      chipBg: `rgba(${clampByte(fr + 20)}, ${clampByte(fg + 20)}, ${clampByte(fb + 20)}, 0.72)`,
      activeBg: `rgba(${clampByte(fr + 48)}, ${clampByte(fg + 48)}, ${clampByte(fb + 48)}, 0.84)`,
      border: `rgba(${borderR}, ${borderG}, ${borderB}, 0.34)`,
    };
  }
  if (mode === 'liquid') {
    return {
      bg: `rgba(${r}, ${g}, ${b}, 0.56)`,
      subtleBg: `rgba(${clampByte(r * 0.72)}, ${clampByte(g * 0.72)}, ${clampByte(b * 0.72)}, 0.46)`,
      chipBg: `rgba(${clampByte(r + 22)}, ${clampByte(g + 22)}, ${clampByte(b + 22)}, 0.64)`,
      activeBg: `rgba(${clampByte(r + 58)}, ${clampByte(g + 58)}, ${clampByte(b + 58)}, 0.76)`,
      border: `rgba(${borderR}, ${borderG}, ${borderB}, 0.34)`,
    };
  }
  return {
    bg: `rgba(${r}, ${g}, ${b}, 0.68)`,
    subtleBg: `rgba(${clampByte(r * 0.74)}, ${clampByte(g * 0.74)}, ${clampByte(b * 0.74)}, 0.60)`,
    chipBg: `rgba(${clampByte(r + 24)}, ${clampByte(g + 24)}, ${clampByte(b + 24)}, 0.66)`,
    activeBg: `rgba(${clampByte(r + 54)}, ${clampByte(g + 54)}, ${clampByte(b + 54)}, 0.78)`,
    border: `rgba(${borderR}, ${borderG}, ${borderB}, 0.26)`,
  };
}

function computeBlurFilterStrings(mode: UiGlassMode, blurPx: number): { main: string; subtle: string } {
  const b = normalizeBlur(blurPx);
  const sub = Math.max(0, Math.round(b * 0.72));
  if (mode === 'flat') {
    return { main: 'none', subtle: 'none' };
  }
  if (mode === 'frosted') {
    return {
      main: `blur(${b}px) saturate(132%) brightness(1.02)`,
      subtle: `blur(${sub}px) saturate(125%)`,
    };
  }
  if (mode === 'liquid') {
    const lb = Math.max(0, Math.round(b * 0.7));
    const lsub = Math.max(0, Math.round(b * 0.5));
    return {
      main: `blur(${lb}px) saturate(118%) contrast(1.08)`,
      subtle: `blur(${lsub}px) contrast(1.05)`,
    };
  }
  return {
    main: `blur(${b}px) saturate(112%) contrast(1.03)`,
    subtle: `blur(${sub}px) saturate(108%)`,
  };
}

export function getGlassModePreviewStyle(
  mode: UiGlassMode,
  colorHex: string,
  blurPx: number = DEFAULT_UI_GLASS_BLUR
): React.CSSProperties {
  const norm = normalizeHex(colorHex);
  const isDefault = norm === DEFAULT_UI_GLASS_COLOR;
  const tokens = isDefault ? null : computeGlassTokens(mode, norm);
  const blurFilters = computeBlurFilterStrings(mode, blurPx);

  if (mode === 'flat') {
    return {
      backgroundColor: tokens ? tokens.bg : '#27272c',
      backgroundImage: 'none',
      boxShadow: 'none',
      borderColor: tokens ? tokens.border : '#3f3f46',
      backdropFilter: 'none',
    };
  }
  if (mode === 'matte') {
    return {
      backgroundColor: tokens ? tokens.bg : 'rgba(28, 28, 32, 0.78)',
      backgroundImage:
        'linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(0,0,0,0.28) 100%)',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)',
      borderColor: tokens ? tokens.border : 'rgba(255,255,255,0.16)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'frosted') {
    return {
      backgroundColor: tokens ? tokens.bg : 'rgba(18, 20, 26, 0.62)',
      backgroundImage:
        'linear-gradient(145deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.04) 100%)',
      boxShadow:
        'inset 0 0 14px rgba(255,255,255,0.12), inset 0 1px 0 rgba(255,255,255,0.42)',
      borderColor: tokens ? tokens.border : 'rgba(255,255,255,0.32)',
      backdropFilter: blurFilters.main,
    };
  }
  return {
    backgroundColor: tokens ? tokens.bg : 'rgba(14, 14, 18, 0.56)',
    backgroundImage:
      'linear-gradient(164deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.08) 40%, rgba(0,0,0,0.28) 42%, rgba(255,255,255,0.04) 100%)',
    boxShadow:
      'inset 0 1.5px 1px rgba(255,255,255,0.55), inset 0 -1px 1px rgba(255,255,255,0.22)',
    borderColor: tokens ? tokens.border : 'rgba(255,255,255,0.32)',
    backdropFilter: blurFilters.main,
  };
}

export function applyUiGlassModeToDom(
  mode: UiGlassMode,
  colorHex?: string,
  blurPx?: number
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.uiGlass = mode;
  document.body.classList.add('studio-matte-ui');

  const normColor = normalizeHex(colorHex ?? getStoredUiGlassColor());
  if (normColor === DEFAULT_UI_GLASS_COLOR) {
    root.style.removeProperty('--glass-bg');
    root.style.removeProperty('--glass-subtle-bg');
    root.style.removeProperty('--glass-chip-bg');
    root.style.removeProperty('--glass-active-bg');
    root.style.removeProperty('--glass-border');
  } else {
    const tokens = computeGlassTokens(mode, normColor);
    root.style.setProperty('--glass-bg', tokens.bg);
    root.style.setProperty('--glass-subtle-bg', tokens.subtleBg);
    root.style.setProperty('--glass-chip-bg', tokens.chipBg);
    root.style.setProperty('--glass-active-bg', tokens.activeBg);
    root.style.setProperty('--glass-border', tokens.border);
  }

  const resolvedBlur = normalizeBlur(blurPx ?? getStoredUiGlassBlur());
  if (mode === 'flat') {
    root.style.setProperty('--glass-blur', 'none');
    root.style.setProperty('--glass-subtle-blur', 'none');
  } else {
    const filters = computeBlurFilterStrings(mode, resolvedBlur);
    root.style.setProperty('--glass-blur', filters.main);
    root.style.setProperty('--glass-subtle-blur', filters.subtle);
  }
}

export function setStoredUiGlassMode(mode: UiGlassMode): void {
  applyUiGlassModeToDom(mode, getStoredUiGlassColor(), getStoredUiGlassBlur());
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_GLASS_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent<UiGlassMode>(GLASS_CHANGE_EVENT, { detail: mode }));
}

export function setStoredUiGlassColor(colorHex: string): void {
  const norm = normalizeHex(colorHex);
  applyUiGlassModeToDom(getStoredUiGlassMode(), norm, getStoredUiGlassBlur());
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_GLASS_COLOR_STORAGE_KEY, norm);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent<string>(GLASS_COLOR_CHANGE_EVENT, { detail: norm }));
}

export function setStoredUiGlassBlur(blurPx: number): void {
  const norm = normalizeBlur(blurPx);
  applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), norm);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_GLASS_BLUR_STORAGE_KEY, String(norm));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent<number>(GLASS_BLUR_CHANGE_EVENT, { detail: norm }));
}

export function useUiGlassMode(): [UiGlassMode, (mode: UiGlassMode) => void] {
  const [mode, setMode] = useState<UiGlassMode>(() => {
    const initial = getStoredUiGlassMode();
    applyUiGlassModeToDom(initial, getStoredUiGlassColor(), getStoredUiGlassBlur());
    return initial;
  });

  useEffect(() => {
    applyUiGlassModeToDom(mode, getStoredUiGlassColor(), getStoredUiGlassBlur());
    const onCustom = (ev: Event) => {
      const next = (ev as CustomEvent<UiGlassMode>).detail;
      if (next === 'matte' || next === 'frosted' || next === 'liquid' || next === 'flat') {
        setMode(next);
      }
    };
    const onStorage = (ev: StorageEvent) => {
      if (
        ev.key === UI_GLASS_STORAGE_KEY ||
        ev.key === UI_GLASS_COLOR_STORAGE_KEY ||
        ev.key === UI_GLASS_BLUR_STORAGE_KEY
      ) {
        const nextMode = getStoredUiGlassMode();
        applyUiGlassModeToDom(nextMode, getStoredUiGlassColor(), getStoredUiGlassBlur());
        setMode(nextMode);
      }
    };
    window.addEventListener(GLASS_CHANGE_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(GLASS_CHANGE_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, [mode]);

  return [
    mode,
    (nextMode: UiGlassMode) => {
      setMode(nextMode);
      setStoredUiGlassMode(nextMode);
    },
  ];
}

export function useUiGlassColor(): [string, (colorHex: string) => void] {
  const [color, setColor] = useState<string>(() => {
    const initial = getStoredUiGlassColor();
    applyUiGlassModeToDom(getStoredUiGlassMode(), initial, getStoredUiGlassBlur());
    return initial;
  });

  useEffect(() => {
    applyUiGlassModeToDom(getStoredUiGlassMode(), color, getStoredUiGlassBlur());
    const onCustom = (ev: Event) => {
      const next = normalizeHex((ev as CustomEvent<string>).detail);
      setColor(next);
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === UI_GLASS_COLOR_STORAGE_KEY) {
        const next = getStoredUiGlassColor();
        applyUiGlassModeToDom(getStoredUiGlassMode(), next, getStoredUiGlassBlur());
        setColor(next);
      }
    };
    window.addEventListener(GLASS_COLOR_CHANGE_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(GLASS_COLOR_CHANGE_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, [color]);

  return [
    color,
    (nextColor: string) => {
      const norm = normalizeHex(nextColor);
      setColor(norm);
      setStoredUiGlassColor(norm);
    },
  ];
}

export function useUiGlassBlur(): [number, (blurPx: number) => void] {
  const [blur, setBlur] = useState<number>(() => {
    const initial = getStoredUiGlassBlur();
    applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), initial);
    return initial;
  });

  useEffect(() => {
    applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), blur);
    const onCustom = (ev: Event) => {
      const next = normalizeBlur((ev as CustomEvent<number>).detail);
      setBlur(next);
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === UI_GLASS_BLUR_STORAGE_KEY) {
        const next = getStoredUiGlassBlur();
        applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), next);
        setBlur(next);
      }
    };
    window.addEventListener(GLASS_BLUR_CHANGE_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(GLASS_BLUR_CHANGE_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, [blur]);

  return [
    blur,
    (nextBlur: number) => {
      const norm = normalizeBlur(nextBlur);
      setBlur(norm);
      setStoredUiGlassBlur(norm);
    },
  ];
}
