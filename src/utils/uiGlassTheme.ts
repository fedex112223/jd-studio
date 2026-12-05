import React, { useEffect, useState } from 'react';

export type UiGlassMode = 'matte' | 'frosted' | 'liquid';

export const UI_GLASS_STORAGE_KEY = 'jdstudio_ui_glass_mode_v1';
export const UI_GLASS_COLOR_STORAGE_KEY = 'jdstudio_ui_glass_color_v1';
export const DEFAULT_UI_GLASS_COLOR = '#18181c';

const GLASS_CHANGE_EVENT = 'jdstudio-glass-change';
const GLASS_COLOR_CHANGE_EVENT = 'jdstudio-glass-color-change';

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
    description: 'Vidrio satinado con micro-grano y difusión suave',
  },
  {
    id: 'frosted',
    label: 'Cristal Translúcido',
    shortLabel: 'Translúcido',
    description: 'Vidrio transparente con desenfoque profundo y halo luminoso en bordes',
  },
  {
    id: 'liquid',
    label: 'Cristal Líquido',
    shortLabel: 'Líquido',
    description: 'Reflejo especular brillante en ángulo y bisel de cristal pulido',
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
    if (val === 'matte' || val === 'frosted' || val === 'liquid') {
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

  if (mode === 'frosted') {
    return {
      bg: `rgba(${rawR}, ${rawG}, ${rawB}, ${lum > 0.65 ? 0.14 : 0.24})`,
      subtleBg: `rgba(${rawR}, ${rawG}, ${rawB}, ${lum > 0.65 ? 0.09 : 0.16})`,
      chipBg: `rgba(${clampByte(rawR + 24)}, ${clampByte(rawG + 24)}, ${clampByte(rawB + 24)}, 0.24)`,
      activeBg: `rgba(${clampByte(rawR + 50)}, ${clampByte(rawG + 50)}, ${clampByte(rawB + 50)}, 0.42)`,
      border: `rgba(${borderR}, ${borderG}, ${borderB}, 0.42)`,
    };
  }
  if (mode === 'liquid') {
    return {
      bg: `rgba(${r}, ${g}, ${b}, 0.46)`,
      subtleBg: `rgba(${clampByte(r * 0.72)}, ${clampByte(g * 0.72)}, ${clampByte(b * 0.72)}, 0.38)`,
      chipBg: `rgba(${clampByte(r + 22)}, ${clampByte(g + 22)}, ${clampByte(b + 22)}, 0.52)`,
      activeBg: `rgba(${clampByte(r + 58)}, ${clampByte(g + 58)}, ${clampByte(b + 58)}, 0.66)`,
      border: `rgba(${borderR}, ${borderG}, ${borderB}, 0.36)`,
    };
  }
  return {
    bg: `rgba(${r}, ${g}, ${b}, 0.64)`,
    subtleBg: `rgba(${clampByte(r * 0.74)}, ${clampByte(g * 0.74)}, ${clampByte(b * 0.74)}, 0.56)`,
    chipBg: `rgba(${clampByte(r + 24)}, ${clampByte(g + 24)}, ${clampByte(b + 24)}, 0.58)`,
    activeBg: `rgba(${clampByte(r + 54)}, ${clampByte(g + 54)}, ${clampByte(b + 54)}, 0.72)`,
    border: `rgba(${borderR}, ${borderG}, ${borderB}, 0.26)`,
  };
}

export function getGlassModePreviewStyle(
  mode: UiGlassMode,
  colorHex: string
): React.CSSProperties {
  const norm = normalizeHex(colorHex);
  const isDefault = norm === DEFAULT_UI_GLASS_COLOR;
  const tokens = isDefault ? null : computeGlassTokens(mode, norm);

  if (mode === 'matte') {
    return {
      backgroundColor: tokens ? tokens.bg : 'rgba(28, 28, 32, 0.78)',
      backgroundImage:
        'linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(0,0,0,0.28) 100%)',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)',
      borderColor: tokens ? tokens.border : 'rgba(255,255,255,0.16)',
    };
  }
  if (mode === 'frosted') {
    return {
      backgroundColor: tokens ? tokens.bg : 'rgba(255, 255, 255, 0.14)',
      backgroundImage:
        'linear-gradient(145deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.06) 100%)',
      boxShadow:
        'inset 0 0 14px rgba(255,255,255,0.22), inset 0 1px 0 rgba(255,255,255,0.55)',
      borderColor: tokens ? tokens.border : 'rgba(255,255,255,0.36)',
    };
  }
  return {
    backgroundColor: tokens ? tokens.bg : 'rgba(14, 14, 18, 0.56)',
    backgroundImage:
      'linear-gradient(164deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.08) 40%, rgba(0,0,0,0.28) 42%, rgba(255,255,255,0.04) 100%)',
    boxShadow:
      'inset 0 1.5px 1px rgba(255,255,255,0.55), inset 0 -1px 1px rgba(255,255,255,0.22)',
    borderColor: tokens ? tokens.border : 'rgba(255,255,255,0.32)',
  };
}

export function applyUiGlassModeToDom(mode: UiGlassMode, colorHex?: string): void {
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
    return;
  }

  const tokens = computeGlassTokens(mode, normColor);
  root.style.setProperty('--glass-bg', tokens.bg);
  root.style.setProperty('--glass-subtle-bg', tokens.subtleBg);
  root.style.setProperty('--glass-chip-bg', tokens.chipBg);
  root.style.setProperty('--glass-active-bg', tokens.activeBg);
  root.style.setProperty('--glass-border', tokens.border);
}

export function setStoredUiGlassMode(mode: UiGlassMode): void {
  applyUiGlassModeToDom(mode, getStoredUiGlassColor());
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
  applyUiGlassModeToDom(getStoredUiGlassMode(), norm);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_GLASS_COLOR_STORAGE_KEY, norm);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent<string>(GLASS_COLOR_CHANGE_EVENT, { detail: norm }));
}

export function useUiGlassMode(): [UiGlassMode, (mode: UiGlassMode) => void] {
  const [mode, setMode] = useState<UiGlassMode>(() => {
    const initial = getStoredUiGlassMode();
    applyUiGlassModeToDom(initial, getStoredUiGlassColor());
    return initial;
  });

  useEffect(() => {
    applyUiGlassModeToDom(mode, getStoredUiGlassColor());
    const onCustom = (ev: Event) => {
      const next = (ev as CustomEvent<UiGlassMode>).detail;
      if (next === 'matte' || next === 'frosted' || next === 'liquid') {
        setMode(next);
      }
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === UI_GLASS_STORAGE_KEY || ev.key === UI_GLASS_COLOR_STORAGE_KEY) {
        const nextMode = getStoredUiGlassMode();
        applyUiGlassModeToDom(nextMode, getStoredUiGlassColor());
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
    applyUiGlassModeToDom(getStoredUiGlassMode(), initial);
    return initial;
  });

  useEffect(() => {
    applyUiGlassModeToDom(getStoredUiGlassMode(), color);
    const onCustom = (ev: Event) => {
      const next = normalizeHex((ev as CustomEvent<string>).detail);
      setColor(next);
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === UI_GLASS_COLOR_STORAGE_KEY) {
        const next = getStoredUiGlassColor();
        applyUiGlassModeToDom(getStoredUiGlassMode(), next);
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
