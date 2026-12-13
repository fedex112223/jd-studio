import React, { useEffect, useState } from 'react';

export type UnlockableThemeId =
  | 'zelda-hyrule'
  | 'cyberpunk-edgerunners'
  | 'jjk-infinity'
  | 'stranger-upside'
  | 'solo-monarch'
  | 'onepiece-sun'
  | 'elden-erdtree'
  | 'arcane-hextech'
  | 'kimetsu-sun'
  | 'persona-phantom';

export type UiGlassMode =
  | 'matte'
  | 'frosted'
  | 'liquid'
  | 'flat'
  | 'gold'
  | 'silver'
  | 'diamond'
  | 'nocturnal'
  | 'christmas'
  | 'newyear2027'
  | UnlockableThemeId;

export const UI_GLASS_STORAGE_KEY = 'jdstudio_ui_glass_mode_v1';
export const UI_GLASS_COLOR_STORAGE_KEY = 'jdstudio_ui_glass_color_v1';
export const UI_GLASS_BLUR_STORAGE_KEY = 'jdstudio_ui_glass_blur_v1';
export const DEFAULT_UI_GLASS_COLOR = '#18181c';
export const DEFAULT_UI_GLASS_BLUR = 24;

const GLASS_CHANGE_EVENT = 'jdstudio-glass-change';
const GLASS_COLOR_CHANGE_EVENT = 'jdstudio-glass-color-change';
const GLASS_BLUR_CHANGE_EVENT = 'jdstudio-glass-blur-change';

export const UNLOCKABLE_THEME_IDS: readonly UnlockableThemeId[] = [
  'zelda-hyrule',
  'cyberpunk-edgerunners',
  'jjk-infinity',
  'stranger-upside',
  'solo-monarch',
  'onepiece-sun',
  'elden-erdtree',
  'arcane-hextech',
  'kimetsu-sun',
  'persona-phantom',
];

const VALID_MODES: readonly UiGlassMode[] = [
  'matte',
  'frosted',
  'liquid',
  'flat',
  'gold',
  'silver',
  'diamond',
  'nocturnal',
  'christmas',
  'newyear2027',
  ...UNLOCKABLE_THEME_IDS,
];

export function isValidUiGlassMode(val: unknown): val is UiGlassMode {
  return typeof val === 'string' && (VALID_MODES as readonly string[]).includes(val);
}

export function isUnlockableThemeId(val: unknown): val is UnlockableThemeId {
  return typeof val === 'string' && (UNLOCKABLE_THEME_IDS as readonly string[]).includes(val);
}

export function isFlatUiGlassMode(mode: UiGlassMode): boolean {
  return mode === 'flat' || mode === 'nocturnal';
}

export function isSignatureUiTheme(mode: UiGlassMode): boolean {
  return (
    mode === 'gold' ||
    mode === 'silver' ||
    mode === 'diamond' ||
    mode === 'nocturnal' ||
    mode === 'christmas' ||
    mode === 'newyear2027' ||
    isUnlockableThemeId(mode)
  );
}

export interface UiGlassModeMeta {
  id: UiGlassMode;
  label: string;
  shortLabel: string;
  description: string;
  unlockable?: boolean;
  franchise?: string;
  category?: 'Videojuego' | 'Serie' | 'Videojuego / Serie';
  accentHex?: string;
  secondaryHex?: string;
}

export interface CreatorTopThemeMeta extends UiGlassModeMeta {
  id: UnlockableThemeId;
  unlockable: true;
  franchise: string;
  category: 'Videojuego' | 'Serie' | 'Videojuego / Serie';
  accentHex: string;
  secondaryHex: string;
  suggestedCode: string;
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

export const CREATOR_TOP_THEMES: CreatorTopThemeMeta[] = [
  {
    id: 'zelda-hyrule',
    label: 'Hyrule Triforce',
    shortLabel: 'Hyrule',
    franchise: 'The Legend of Zelda',
    category: 'Videojuego',
    description: 'Esmeralda real del bosque de Hyrule con biseles dorados de la Trifuerza y runas sagradas',
    unlockable: true,
    accentHex: '#eab308',
    secondaryHex: '#10b981',
    suggestedCode: 'HYRULE2026',
  },
  {
    id: 'cyberpunk-edgerunners',
    label: 'Night City Edgerunners',
    shortLabel: 'Cyber 77',
    franchise: 'Cyberpunk 2077 / Edgerunners',
    category: 'Videojuego / Serie',
    description: 'Neón amarillo de Night City, cian holográfico y retícula oscura de cromo cibernético',
    unlockable: true,
    accentHex: '#facc15',
    secondaryHex: '#06b6d4',
    suggestedCode: 'NIGHTCITY77',
  },
  {
    id: 'jjk-infinity',
    label: 'Vacío Infinito',
    shortLabel: 'Infinito',
    franchise: 'Jujutsu Kaisen',
    category: 'Serie',
    description: 'Índigo abisal con energía Púrpura Vacío y destellos celestes de los Seis Ojos',
    unlockable: true,
    accentHex: '#a855f7',
    secondaryHex: '#38bdf8',
    suggestedCode: 'GOJO_INFINITO',
  },
  {
    id: 'stranger-upside',
    label: 'Upside Down 84',
    shortLabel: 'Hawkins 84',
    franchise: 'Stranger Things',
    category: 'Serie',
    description: 'Obsidiana del Mundo del Revés con neón carmesí retro de los 80 y esporas flotantes',
    unlockable: true,
    accentHex: '#ef4444',
    secondaryHex: '#991b1b',
    suggestedCode: 'HAWKINS84',
  },
  {
    id: 'solo-monarch',
    label: 'Monarca de Sombras',
    shortLabel: 'Monarca',
    franchise: 'Solo Leveling',
    category: 'Serie',
    description: 'Aura abisal de las sombras en violeta oscuro eléctrico y azul espectral "Arise"',
    unlockable: true,
    accentHex: '#8b5cf6',
    secondaryHex: '#60a5fa',
    suggestedCode: 'ARISE_SOMBRA',
  },
  {
    id: 'onepiece-sun',
    label: 'Sol Nika & Grand Line',
    shortLabel: 'Grand Line',
    franchise: 'One Piece',
    category: 'Serie',
    description: 'Nubes nacaradas Gear 5 con azul océano Grand Line, oro pirata y fuego solar',
    unlockable: true,
    accentHex: '#fbbf24',
    secondaryHex: '#0ea5e9',
    suggestedCode: 'GEAR5_SOL',
  },
  {
    id: 'elden-erdtree',
    label: 'Gracia del Árbol Áureo',
    shortLabel: 'Erdtree',
    franchise: 'Elden Ring',
    category: 'Videojuego',
    description: 'Bronce oscuro medieval de las Tierras Intermedias con luz dorada de la Gracia',
    unlockable: true,
    accentHex: '#f59e0b',
    secondaryHex: '#fde047',
    suggestedCode: 'ELDEN_GRACIA',
  },
  {
    id: 'arcane-hextech',
    label: 'Hextech & Shimmer',
    shortLabel: 'Hextech',
    franchise: 'Arcane (League of Legends)',
    category: 'Serie',
    description: 'Cristal azul-turquesa Hextech de Piltover fusionado con energía magenta Shimmer de Zaun',
    unlockable: true,
    accentHex: '#2dd4bf',
    secondaryHex: '#ec4899',
    suggestedCode: 'HEXTECH_ZAUN',
  },
  {
    id: 'kimetsu-sun',
    label: 'Respiración Solar',
    shortLabel: 'Nichirin',
    franchise: 'Kimetsu no Yaiba',
    category: 'Serie',
    description: 'Acero oscuro Nichirin con patrón verde-esmeralda y ascuas carmesí de la Danza del Sol',
    unlockable: true,
    accentHex: '#f43f5e',
    secondaryHex: '#14b8a6',
    suggestedCode: 'NICHIRIN_SOL',
  },
  {
    id: 'persona-phantom',
    label: 'Velvet Phantom',
    shortLabel: 'Phantom 5',
    franchise: 'Persona 5',
    category: 'Videojuego',
    description: 'Contraste audaz Phantom Thieves en escarlata intenso, negro carbón y filos blanco puro',
    unlockable: true,
    accentHex: '#dc2626',
    secondaryHex: '#f8fafc',
    suggestedCode: 'PHANTOM_HEART',
  },
];

export const BASE_UI_GLASS_MODES: UiGlassModeMeta[] = [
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
  {
    id: 'gold',
    label: 'Dorado Dinámico',
    shortLabel: 'Dorado',
    description: 'UI completa en oro metálico 24k con brillos y efectos dinámicos de reflejo',
  },
  {
    id: 'silver',
    label: 'Silver Dinámico',
    shortLabel: 'Silver',
    description: 'Gris metal pulido tipo plata y cromo con reflejos metálicos dinámicos',
  },
  {
    id: 'diamond',
    label: 'Diamante Fisurado',
    shortLabel: 'Diamante',
    description: 'Blanquecino difuminado con fisura triangular, facetas y reflejos adiamantados',
  },
  {
    id: 'nocturnal',
    label: 'Nocturno Pastel',
    shortLabel: 'Nocturno',
    description: 'UI plana y oscura con estrellitas, lunitas y resplandores azul pastel',
  },
  {
    id: 'christmas',
    label: 'Navidad Nevada',
    shortLabel: 'Navidad',
    description: 'Rojo, verde y blanco nieve con esferitas texturizadas de colores y nieve animada',
  },
  {
    id: 'newyear2027',
    label: 'Año Nuevo 2027',
    shortLabel: '2027',
    description: 'Noche festiva 2027 con luces de bengala, guirnaldas y destellos nocturnos',
  },
];

export const UI_GLASS_MODES: UiGlassModeMeta[] = [
  ...BASE_UI_GLASS_MODES,
  ...CREATOR_TOP_THEMES,
];

export function getCreatorThemeMeta(id: string): CreatorTopThemeMeta | undefined {
  return CREATOR_TOP_THEMES.find((t) => t.id === id);
}

// Seamless SVG data URIs for Diamond, Nocturnal, Christmas & New Year 2027 previews
const DIAMOND_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="0,0 32,0 18,28" fill="#ffffff" fill-opacity="0.45"/><polygon points="32,0 64,0 44,24" fill="#cbd5e1" fill-opacity="0.32"/><polygon points="64,0 96,0 78,30" fill="#ffffff" fill-opacity="0.5"/><polygon points="0,0 18,28 0,42" fill="#e2e8f0" fill-opacity="0.38"/><polygon points="18,28 44,24 34,54" fill="#ffffff" fill-opacity="0.28"/><polygon points="44,24 78,30 58,64" fill="#bae6fd" fill-opacity="0.25"/><polygon points="0,42 18,28 34,54 0,64" fill="#f8fafc" fill-opacity="0.42"/><polygon points="78,30 96,0 96,64 58,64" fill="#e2e8f0" fill-opacity="0.35"/><path d="M0,0 L18,28 L0,42 M32,0 L18,28 L44,24 L64,0 M44,24 L34,54 L58,64 L78,30 L96,0 M18,28 L34,54 L0,64 M78,30 L96,64" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="0.9"/><path d="M56,0 L46,20 L58,28 L42,46 L52,64" fill="none" stroke="rgba(100,116,139,0.55)" stroke-width="2.2" stroke-linejoin="miter"/><path d="M55,0 L45,20 L57,28 L41,46 L51,64" fill="none" stroke="#ffffff" stroke-width="1.1" stroke-linejoin="miter"/></svg>`
);

const NOCTURNAL_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M22 14a7 7 0 1 0 7 9.5 5.4 5.4 0 1 1-7-9.5z" fill="#bae6fd" fill-opacity="0.72"/><path d="M74 36a6 6 0 1 0 6 8.2 4.6 4.6 0 1 1-6-8.2z" fill="#93c5fd" fill-opacity="0.65"/><path d="M48 12l1.2 3.2L52.4 16l-3.2 1.2L48 20.4l-1.2-3.2L43.6 16l3.2-1.2z" fill="#e0f2fe" fill-opacity="0.85"/><path d="M76 11l0.8 2.2L79 14l-2.2 0.8L76 17l-0.8-2.2L73 14l2.2-0.8z" fill="#93c5fd" fill-opacity="0.8"/><path d="M19 46l0.9 2.4L22.3 49.3l-2.4 0.9L19 52.6l-0.9-2.4L15.7 49.3l2.4-0.9z" fill="#bae6fd" fill-opacity="0.78"/><circle cx="35" cy="40" r="1" fill="#e0f2fe" fill-opacity="0.7"/><circle cx="62" cy="26" r="1.1" fill="#93c5fd" fill-opacity="0.75"/></svg>`
);

const CHRISTMAS_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="18" cy="18" r="8" fill="#dc2626" stroke="#fde047" stroke-width="1"/><path d="M12 18l3-3 3 3 3-3 3 3" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.8"/><circle cx="78" cy="16" r="7.5" fill="#16a34a" stroke="#ffffff" stroke-width="1"/><circle cx="76" cy="14" r="1.4" fill="#fef08a"/><circle cx="80" cy="18" r="1.4" fill="#ffffff"/><circle cx="24" cy="48" r="6.5" fill="#2563eb" stroke="#e2e8f0" stroke-width="0.9"/><path d="M19 48h10" stroke="#ffffff" stroke-width="1.2" stroke-dasharray="2 2"/><circle cx="72" cy="48" r="7" fill="#eab308" stroke="#ffffff" stroke-width="0.9"/><circle cx="48" cy="12" r="1.6" fill="#ffffff" fill-opacity="0.9"/><circle cx="40" cy="52" r="1.4" fill="#ffffff" fill-opacity="0.85"/><circle cx="58" cy="30" r="1.3" fill="#ffffff" fill-opacity="0.8"/><circle cx="8" cy="36" r="1.2" fill="#ffffff" fill-opacity="0.75"/><circle cx="88" cy="34" r="1.5" fill="#ffffff" fill-opacity="0.85"/></svg>`
);

const NEWYEAR_2027_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="14" cy="12" r="2.2" fill="#fde047" fill-opacity="0.9"/><circle cx="32" cy="9" r="1.8" fill="#38bdf8" fill-opacity="0.85"/><circle cx="64" cy="10" r="2" fill="#f472b6" fill-opacity="0.85"/><circle cx="82" cy="13" r="2.2" fill="#fde047" fill-opacity="0.9"/><path d="M18 46l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#fef08a" fill-opacity="0.85"/><path d="M78 44l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2z" fill="#38bdf8" fill-opacity="0.85"/><circle cx="48" cy="52" r="1.4" fill="#f472b6" fill-opacity="0.8"/></svg>`
);

const ZELDA_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="48,8 60,28 36,28" fill="#facc15" fill-opacity="0.78"/><polygon points="36,28 48,48 24,48" fill="#eab308" fill-opacity="0.78"/><polygon points="60,28 72,48 48,48" fill="#eab308" fill-opacity="0.78"/><path d="M12 56h72" stroke="#10b981" stroke-opacity="0.55" stroke-width="1.5"/></svg>`
);

const CYBERPUNK_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M0 14h26l8-6h62M0 52h58l8-8h30" fill="none" stroke="#06b6d4" stroke-opacity="0.75" stroke-width="1.5"/><rect x="10" y="22" width="22" height="5" fill="#facc15" fill-opacity="0.88"/><circle cx="80" cy="24" r="5" fill="none" stroke="#ec4899" stroke-width="1.6"/></svg>`
);

const JJK_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="38" cy="32" r="14" fill="#a855f7" fill-opacity="0.45" stroke="#c084fc" stroke-width="1.4"/><circle cx="58" cy="32" r="14" fill="#38bdf8" fill-opacity="0.38" stroke="#7dd3fc" stroke-width="1.4"/><circle cx="48" cy="32" r="4" fill="#ffffff" fill-opacity="0.85"/></svg>`
);

const STRANGER_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M8 16h80M14 48h68" stroke="#ef4444" stroke-opacity="0.78" stroke-width="1.8"/><circle cx="24" cy="28" r="1.4" fill="#fca5a5"/><circle cx="70" cy="22" r="1.8" fill="#ef4444"/><circle cx="52" cy="40" r="1.2" fill="#fca5a5"/><circle cx="80" cy="38" r="1.3" fill="#fecaca"/></svg>`
);

const SOLO_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M48 8 L58 28 L48 56 L38 28 Z" fill="#8b5cf6" fill-opacity="0.65" stroke="#60a5fa" stroke-width="1.4"/><circle cx="20" cy="20" r="2" fill="#a78bfa"/><circle cx="76" cy="44" r="2.2" fill="#60a5fa"/></svg>`
);

const ONEPIECE_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="28" r="13" fill="#fbbf24" fill-opacity="0.78"/><path d="M4 48 Q26 38 48 48 T92 48" fill="none" stroke="#38bdf8" stroke-width="2.4"/><path d="M12 18 Q24 10 34 18" fill="none" stroke="#ffffff" stroke-opacity="0.75" stroke-width="2"/></svg>`
);

const ELDEN_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="30" r="14" fill="none" stroke="#f59e0b" stroke-width="2"/><circle cx="40" cy="36" r="10" fill="none" stroke="#fde047" stroke-opacity="0.75" stroke-width="1.4"/><circle cx="56" cy="36" r="10" fill="none" stroke="#fde047" stroke-opacity="0.75" stroke-width="1.4"/><path d="M48 8v48" stroke="#fde047" stroke-opacity="0.75" stroke-width="1.5"/></svg>`
);

const ARCANE_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="48,10 62,32 48,54 34,32" fill="#2dd4bf" fill-opacity="0.52" stroke="#5eead4" stroke-width="1.4"/><path d="M10 46 Q30 22 48 32 T86 18" fill="none" stroke="#ec4899" stroke-opacity="0.78" stroke-width="2"/></svg>`
);

const KIMETSU_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><rect x="8" y="10" width="12" height="12" fill="#14b8a6" fill-opacity="0.58"/><rect x="20" y="22" width="12" height="12" fill="#14b8a6" fill-opacity="0.58"/><path d="M26 52 Q52 24 84 18" fill="none" stroke="#f43f5e" stroke-width="2.8" stroke-linecap="round"/><path d="M36 54 Q62 34 86 30" fill="none" stroke="#fb923c" stroke-width="1.8" stroke-linecap="round"/></svg>`
);

const PERSONA_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="0,0 56,0 38,64 0,64" fill="#dc2626" fill-opacity="0.88"/><polygon points="48,8 84,22 72,54 36,42" fill="#09090b" stroke="#ffffff" stroke-width="1.8"/><polygon points="64,18 68,26 76,26 70,31 72,39 64,34 56,39 58,31 52,26 60,26" fill="#ffffff" fill-opacity="0.9"/></svg>`
);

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
    if (isValidUiGlassMode(val)) {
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
  if (mode === 'nocturnal') {
    return {
      bg: `rgb(${clampByte(r * 0.55 + 6)}, ${clampByte(g * 0.62 + 10)}, ${clampByte(b * 0.75 + 22)})`,
      subtleBg: `rgb(${clampByte(r * 0.42 + 4)}, ${clampByte(g * 0.48 + 7)}, ${clampByte(b * 0.62 + 16)})`,
      chipBg: `rgb(${clampByte(r * 0.65 + 12)}, ${clampByte(g * 0.72 + 18)}, ${clampByte(b * 0.85 + 34)})`,
      activeBg: `rgb(${clampByte(r * 0.72 + 22)}, ${clampByte(g * 0.8 + 34)}, ${clampByte(b * 0.92 + 56)})`,
      border: 'rgba(147, 197, 253, 0.38)',
    };
  }
  if (mode === 'diamond') {
    return {
      bg: `rgba(${clampByte(218 + rawR * 0.14)}, ${clampByte(228 + rawG * 0.1)}, ${clampByte(242 + rawB * 0.05)}, 0.72)`,
      subtleBg: `rgba(${clampByte(202 + rawR * 0.14)}, ${clampByte(214 + rawG * 0.1)}, ${clampByte(230 + rawB * 0.06)}, 0.64)`,
      chipBg: `rgba(${clampByte(236 + rawR * 0.07)}, ${clampByte(242 + rawG * 0.05)}, 252, 0.74)`,
      activeBg: `rgba(${clampByte(174 + rawR * 0.14)}, ${clampByte(200 + rawG * 0.12)}, 238, 0.88)`,
      border: 'rgba(255, 255, 255, 0.88)',
    };
  }
  if (mode === 'gold') {
    return {
      bg: `rgba(${clampByte(88 + rawR * 0.25)}, ${clampByte(62 + rawG * 0.18)}, ${clampByte(14 + rawB * 0.08)}, 0.82)`,
      subtleBg: `rgba(${clampByte(64 + rawR * 0.2)}, ${clampByte(44 + rawG * 0.14)}, ${clampByte(10 + rawB * 0.06)}, 0.76)`,
      chipBg: `rgba(${clampByte(126 + rawR * 0.2)}, ${clampByte(88 + rawG * 0.16)}, ${clampByte(20 + rawB * 0.08)}, 0.76)`,
      activeBg: `rgba(${clampByte(176 + rawR * 0.18)}, ${clampByte(126 + rawG * 0.14)}, 26, 0.9)`,
      border: 'rgba(253, 224, 107, 0.58)',
    };
  }
  if (mode === 'silver') {
    return {
      bg: `rgba(${clampByte(72 + rawR * 0.22)}, ${clampByte(80 + rawG * 0.22)}, ${clampByte(92 + rawB * 0.22)}, 0.82)`,
      subtleBg: `rgba(${clampByte(52 + rawR * 0.18)}, ${clampByte(58 + rawG * 0.18)}, ${clampByte(68 + rawB * 0.18)}, 0.76)`,
      chipBg: `rgba(${clampByte(102 + rawR * 0.18)}, ${clampByte(112 + rawG * 0.18)}, ${clampByte(128 + rawB * 0.18)}, 0.76)`,
      activeBg: `rgba(${clampByte(142 + rawR * 0.16)}, ${clampByte(154 + rawG * 0.16)}, ${clampByte(172 + rawB * 0.16)}, 0.88)`,
      border: 'rgba(241, 245, 249, 0.56)',
    };
  }
  if (mode === 'christmas') {
    return {
      bg: `rgba(${clampByte(16 + rawR * 0.22)}, ${clampByte(54 + rawG * 0.16)}, ${clampByte(34 + rawB * 0.12)}, 0.82)`,
      subtleBg: `rgba(${clampByte(98 + rawR * 0.16)}, ${clampByte(18 + rawG * 0.1)}, ${clampByte(28 + rawB * 0.1)}, 0.78)`,
      chipBg: `rgba(${clampByte(24 + rawR * 0.18)}, ${clampByte(78 + rawG * 0.16)}, ${clampByte(48 + rawB * 0.12)}, 0.82)`,
      activeBg: `rgba(${clampByte(185 + rawR * 0.12)}, 28, 44, 0.92)`,
      border: 'rgba(255, 255, 255, 0.62)',
    };
  }
  if (mode === 'newyear2027') {
    return {
      bg: `rgba(${clampByte(11 + rawR * 0.18)}, ${clampByte(15 + rawG * 0.18)}, ${clampByte(36 + rawB * 0.2)}, 0.82)`,
      subtleBg: `rgba(${clampByte(8 + rawR * 0.14)}, ${clampByte(11 + rawG * 0.14)}, ${clampByte(26 + rawB * 0.18)}, 0.78)`,
      chipBg: `rgba(${clampByte(22 + rawR * 0.18)}, ${clampByte(28 + rawG * 0.18)}, ${clampByte(62 + rawB * 0.2)}, 0.82)`,
      activeBg: 'rgba(217, 152, 18, 0.9)',
      border: 'rgba(251, 191, 36, 0.48)',
    };
  }
  if (mode === 'zelda-hyrule') {
    return {
      bg: 'rgba(10, 44, 30, 0.84)',
      subtleBg: 'rgba(7, 30, 21, 0.78)',
      chipBg: 'rgba(16, 68, 46, 0.82)',
      activeBg: 'rgba(202, 138, 4, 0.9)',
      border: 'rgba(250, 204, 21, 0.56)',
    };
  }
  if (mode === 'cyberpunk-edgerunners') {
    return {
      bg: 'rgba(16, 17, 30, 0.84)',
      subtleBg: 'rgba(10, 11, 22, 0.78)',
      chipBg: 'rgba(28, 32, 54, 0.84)',
      activeBg: 'rgba(234, 179, 8, 0.92)',
      border: 'rgba(250, 204, 21, 0.64)',
    };
  }
  if (mode === 'jjk-infinity') {
    return {
      bg: 'rgba(18, 12, 42, 0.84)',
      subtleBg: 'rgba(12, 8, 30, 0.78)',
      chipBg: 'rgba(38, 22, 78, 0.82)',
      activeBg: 'rgba(147, 51, 234, 0.9)',
      border: 'rgba(168, 85, 247, 0.58)',
    };
  }
  if (mode === 'stranger-upside') {
    return {
      bg: 'rgba(28, 8, 13, 0.86)',
      subtleBg: 'rgba(18, 5, 9, 0.8)',
      chipBg: 'rgba(54, 14, 22, 0.84)',
      activeBg: 'rgba(220, 38, 38, 0.92)',
      border: 'rgba(239, 68, 68, 0.62)',
    };
  }
  if (mode === 'solo-monarch') {
    return {
      bg: 'rgba(14, 10, 32, 0.86)',
      subtleBg: 'rgba(9, 6, 22, 0.8)',
      chipBg: 'rgba(30, 22, 66, 0.84)',
      activeBg: 'rgba(124, 58, 237, 0.92)',
      border: 'rgba(139, 92, 246, 0.62)',
    };
  }
  if (mode === 'onepiece-sun') {
    return {
      bg: 'rgba(14, 34, 62, 0.84)',
      subtleBg: 'rgba(10, 24, 46, 0.78)',
      chipBg: 'rgba(24, 56, 98, 0.82)',
      activeBg: 'rgba(245, 158, 11, 0.92)',
      border: 'rgba(251, 191, 36, 0.6)',
    };
  }
  if (mode === 'elden-erdtree') {
    return {
      bg: 'rgba(28, 20, 10, 0.86)',
      subtleBg: 'rgba(18, 13, 6, 0.8)',
      chipBg: 'rgba(52, 37, 16, 0.84)',
      activeBg: 'rgba(217, 119, 6, 0.92)',
      border: 'rgba(245, 158, 11, 0.58)',
    };
  }
  if (mode === 'arcane-hextech') {
    return {
      bg: 'rgba(10, 28, 38, 0.84)',
      subtleBg: 'rgba(8, 20, 28, 0.78)',
      chipBg: 'rgba(18, 52, 68, 0.82)',
      activeBg: 'rgba(20, 184, 166, 0.9)',
      border: 'rgba(45, 212, 191, 0.56)',
    };
  }
  if (mode === 'kimetsu-sun') {
    return {
      bg: 'rgba(14, 36, 34, 0.84)',
      subtleBg: 'rgba(26, 12, 18, 0.78)',
      chipBg: 'rgba(22, 58, 54, 0.82)',
      activeBg: 'rgba(225, 29, 72, 0.9)',
      border: 'rgba(244, 63, 94, 0.58)',
    };
  }
  if (mode === 'persona-phantom') {
    return {
      bg: 'rgba(38, 8, 12, 0.88)',
      subtleBg: 'rgba(14, 14, 18, 0.84)',
      chipBg: 'rgba(72, 14, 20, 0.86)',
      activeBg: 'rgba(220, 38, 38, 0.95)',
      border: 'rgba(248, 250, 252, 0.78)',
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
  if (mode === 'flat' || mode === 'nocturnal') {
    return { main: 'none', subtle: 'none' };
  }
  if (mode === 'diamond') {
    return {
      main: `blur(${b}px) saturate(142%) brightness(1.06)`,
      subtle: `blur(${sub}px) saturate(132%) brightness(1.04)`,
    };
  }
  if (mode === 'gold') {
    const gb = Math.max(0, Math.round(b * 0.6));
    const gsub = Math.max(0, Math.round(b * 0.4));
    return {
      main: `blur(${gb}px) saturate(135%) contrast(1.06)`,
      subtle: `blur(${gsub}px) saturate(125%)`,
    };
  }
  if (mode === 'silver') {
    const sb = Math.max(0, Math.round(b * 0.6));
    const ssub = Math.max(0, Math.round(b * 0.4));
    return {
      main: `blur(${sb}px) saturate(110%) contrast(1.08)`,
      subtle: `blur(${ssub}px) contrast(1.05)`,
    };
  }
  if (mode === 'christmas') {
    const cb = Math.max(0, Math.round(b * 0.75));
    const csub = Math.max(0, Math.round(b * 0.52));
    return {
      main: `blur(${cb}px) saturate(132%) brightness(1.03)`,
      subtle: `blur(${csub}px) saturate(124%)`,
    };
  }
  if (mode === 'newyear2027' || isUnlockableThemeId(mode)) {
    const nb = Math.max(0, Math.round(b * 0.72));
    const nsub = Math.max(0, Math.round(b * 0.5));
    return {
      main: `blur(${nb}px) saturate(136%) contrast(1.06)`,
      subtle: `blur(${nsub}px) saturate(124%)`,
    };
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
  if (mode === 'gold') {
    return {
      backgroundColor: '#7a5610',
      backgroundImage:
        'linear-gradient(125deg, #9a6e14 0%, #f7dc7a 28%, #704d0c 52%, #fef0aa 70%, #b7861e 100%)',
      boxShadow:
        'inset 0 1.5px 1px rgba(255, 248, 198, 0.8), inset 0 -1px 1px rgba(90, 56, 4, 0.7), 0 4px 14px rgba(234, 179, 8, 0.35)',
      borderColor: 'rgba(253, 224, 107, 0.85)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'silver') {
    return {
      backgroundColor: '#646d7a',
      backgroundImage:
        'linear-gradient(125deg, #64748b 0%, #f1f5f9 28%, #475569 52%, #ffffff 70%, #94a3b8 100%)',
      boxShadow:
        'inset 0 1.5px 1px rgba(255, 255, 255, 0.88), inset 0 -1px 1px rgba(30, 41, 59, 0.65), 0 4px 14px rgba(203, 213, 225, 0.28)',
      borderColor: 'rgba(241, 245, 249, 0.82)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'diamond') {
    return {
      backgroundColor: '#e8f0fa',
      backgroundImage: `url("data:image/svg+xml,${DIAMOND_PREVIEW_SVG}"), linear-gradient(135deg, rgba(255,255,255,0.88) 0%, rgba(219,234,254,0.68) 55%, rgba(255,255,255,0.9) 100%)`,
      backgroundSize: 'cover',
      boxShadow:
        'inset 0 1.5px 1px rgba(255, 255, 255, 0.98), inset 0 -1px 1px rgba(148, 163, 184, 0.4), 0 4px 14px rgba(186, 230, 253, 0.45)',
      borderColor: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'nocturnal') {
    return {
      backgroundColor: '#0c1120',
      backgroundImage: `url("data:image/svg+xml,${NOCTURNAL_PREVIEW_SVG}")`,
      backgroundSize: 'cover',
      boxShadow:
        '0 0 14px rgba(147, 197, 253, 0.35), inset 0 0 10px rgba(186, 230, 253, 0.16)',
      borderColor: 'rgba(147, 197, 253, 0.58)',
      backdropFilter: 'none',
    };
  }
  if (mode === 'christmas') {
    return {
      backgroundColor: '#14422a',
      backgroundImage: `url("data:image/svg+xml,${CHRISTMAS_PREVIEW_SVG}"), linear-gradient(135deg, rgba(185, 28, 44, 0.85) 0%, rgba(20, 83, 45, 0.88) 52%, rgba(255, 255, 255, 0.25) 100%)`,
      backgroundSize: 'cover',
      boxShadow:
        'inset 0 2px 2px rgba(255, 255, 255, 0.82), inset 0 -1px 1px rgba(153, 27, 27, 0.7), 0 4px 14px rgba(220, 38, 38, 0.3)',
      borderColor: 'rgba(255, 255, 255, 0.85)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'newyear2027') {
    return {
      backgroundColor: '#080b1c',
      backgroundImage: `url("data:image/svg+xml,${NEWYEAR_2027_PREVIEW_SVG}"), radial-gradient(circle at 25% 25%, rgba(251, 191, 36, 0.32) 0%, rgba(56, 189, 248, 0.18) 45%, rgba(8, 11, 28, 0.95) 100%)`,
      backgroundSize: 'cover',
      boxShadow:
        '0 0 16px rgba(251, 191, 36, 0.38), inset 0 1px 1px rgba(254, 240, 138, 0.55)',
      borderColor: 'rgba(251, 191, 36, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'zelda-hyrule') {
    return {
      backgroundColor: '#0b3222',
      backgroundImage: `url("data:image/svg+xml,${ZELDA_PREVIEW_SVG}"), linear-gradient(135deg, rgba(16,185,129,0.28) 0%, rgba(10,44,30,0.92) 60%, rgba(234,179,8,0.24) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(234, 179, 8, 0.35), inset 0 1px 1px rgba(254, 240, 138, 0.45)',
      borderColor: 'rgba(250, 204, 21, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'cyberpunk-edgerunners') {
    return {
      backgroundColor: '#101222',
      backgroundImage: `url("data:image/svg+xml,${CYBERPUNK_PREVIEW_SVG}"), linear-gradient(135deg, rgba(250,204,21,0.24) 0%, rgba(16,17,30,0.94) 55%, rgba(6,182,212,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(250, 204, 21, 0.36), inset 0 1px 1px rgba(6, 182, 212, 0.5)',
      borderColor: 'rgba(250, 204, 21, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'jjk-infinity') {
    return {
      backgroundColor: '#120c2c',
      backgroundImage: `url("data:image/svg+xml,${JJK_PREVIEW_SVG}"), radial-gradient(circle at 30% 30%, rgba(168,85,247,0.34), rgba(18,12,42,0.94) 65%, rgba(56,189,248,0.24))`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(168, 85, 247, 0.42), inset 0 1px 1px rgba(125, 211, 252, 0.45)',
      borderColor: 'rgba(168, 85, 247, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'stranger-upside') {
    return {
      backgroundColor: '#1a060a',
      backgroundImage: `url("data:image/svg+xml,${STRANGER_PREVIEW_SVG}"), linear-gradient(150deg, rgba(239,68,68,0.32) 0%, rgba(20,5,8,0.95) 60%, rgba(153,27,27,0.4) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(239, 68, 68, 0.4), inset 0 1px 1px rgba(252, 165, 165, 0.4)',
      borderColor: 'rgba(239, 68, 68, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'solo-monarch') {
    return {
      backgroundColor: '#0e0a20',
      backgroundImage: `url("data:image/svg+xml,${SOLO_PREVIEW_SVG}"), radial-gradient(circle at 50% 45%, rgba(139,92,246,0.35), rgba(9,6,22,0.96) 72%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(139, 92, 246, 0.42), inset 0 1px 1px rgba(96, 165, 250, 0.45)',
      borderColor: 'rgba(139, 92, 246, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'onepiece-sun') {
    return {
      backgroundColor: '#0e223e',
      backgroundImage: `url("data:image/svg+xml,${ONEPIECE_PREVIEW_SVG}"), linear-gradient(135deg, rgba(249,115,22,0.3) 0%, rgba(14,34,62,0.9) 55%, rgba(14,165,233,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(251, 191, 36, 0.35), inset 0 1px 1px rgba(254, 240, 138, 0.5)',
      borderColor: 'rgba(251, 191, 36, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'elden-erdtree') {
    return {
      backgroundColor: '#1a1308',
      backgroundImage: `url("data:image/svg+xml,${ELDEN_PREVIEW_SVG}"), linear-gradient(145deg, rgba(245,158,11,0.32) 0%, rgba(24,17,7,0.94) 58%, rgba(253,224,71,0.22) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(245, 158, 11, 0.38), inset 0 1px 1px rgba(254, 240, 138, 0.48)',
      borderColor: 'rgba(245, 158, 11, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'arcane-hextech') {
    return {
      backgroundColor: '#0a1c26',
      backgroundImage: `url("data:image/svg+xml,${ARCANE_PREVIEW_SVG}"), linear-gradient(135deg, rgba(45,212,191,0.3) 0%, rgba(10,28,38,0.94) 55%, rgba(236,72,153,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(45, 212, 191, 0.36), inset 0 1px 1px rgba(244, 114, 182, 0.45)',
      borderColor: 'rgba(45, 212, 191, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'kimetsu-sun') {
    return {
      backgroundColor: '#0e2422',
      backgroundImage: `url("data:image/svg+xml,${KIMETSU_PREVIEW_SVG}"), linear-gradient(135deg, rgba(20,184,166,0.32) 0%, rgba(18,16,22,0.94) 55%, rgba(244,63,94,0.34) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(244, 63, 94, 0.35), inset 0 1px 1px rgba(94, 234, 212, 0.45)',
      borderColor: 'rgba(244, 63, 94, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'persona-phantom') {
    return {
      backgroundColor: '#26080c',
      backgroundImage: `url("data:image/svg+xml,${PERSONA_PREVIEW_SVG}"), linear-gradient(135deg, rgba(220,38,38,0.65) 0%, rgba(14,14,18,0.96) 68%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(220, 38, 38, 0.45), inset 0 1px 1px rgba(248, 250, 252, 0.68)',
      borderColor: 'rgba(248, 250, 252, 0.85)',
      backdropFilter: blurFilters.main,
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
  if (normColor === DEFAULT_UI_GLASS_COLOR || isSignatureUiTheme(mode)) {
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
  if (isFlatUiGlassMode(mode)) {
    root.style.setProperty('--glass-blur', 'none');
    root.style.setProperty('--glass-subtle-blur', 'none');
  } else {
    const filters = computeBlurFilterStrings(mode, resolvedBlur);
    root.style.setProperty('--glass-blur', filters.main);
    root.style.setProperty('--glass-subtle-blur', filters.subtle);
  }
}

export function setStoredUiGlassMode(mode: UiGlassMode): void {
  if (isSignatureUiTheme(mode) && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(UI_GLASS_COLOR_STORAGE_KEY, DEFAULT_UI_GLASS_COLOR);
    } catch {
      // ignore
    }
    window.dispatchEvent(
      new CustomEvent<string>(GLASS_COLOR_CHANGE_EVENT, { detail: DEFAULT_UI_GLASS_COLOR })
    );
  }
  applyUiGlassModeToDom(
    mode,
    isSignatureUiTheme(mode) ? DEFAULT_UI_GLASS_COLOR : getStoredUiGlassColor(),
    getStoredUiGlassBlur()
  );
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
      if (isValidUiGlassMode(next)) {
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
