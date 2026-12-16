import { AnimatedColorConfig, AnimatedColorPattern } from '../types/animation';

export type StrokeGradientMode = 'along-stroke' | 'linear' | 'radial';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HsvColor {
  h: number; // 0..360
  s: number; // 0..100
  v: number; // 0..100
}

export interface SmartColorMemoryState {
  recent: string[];
  pinned: string[];
}

export interface GradientPreset {
  id: string;
  name: string;
  stops: string[];
  mode: StrokeGradientMode;
  angle: number;
}

export interface WheelGeometry {
  size: number;
  center: number;
  outerRadius: number;
  innerRadius: number;
  svLeft: number;
  svTop: number;
  svSize: number;
}

export const COLOR_MEMORY_STORAGE_KEY = 'anistudio_smart_color_memory_v1';
export const CUSTOM_GRADIENTS_STORAGE_KEY = 'anistudio_smart_gradients_v1';
export const CUSTOM_ANIMATED_COLORS_STORAGE_KEY = 'anistudio_smart_animated_colors_v1';

export interface AnimatedColorPreset {
  id: string;
  name: string;
  config: AnimatedColorConfig;
}

export const BUILTIN_ANIMATED_COLOR_PRESETS: AnimatedColorPreset[] = [
  {
    id: 'anim-cyber-flow',
    name: 'Flujo Cyber',
    config: {
      stops: ['#ec4899', '#8b5cf6', '#22d3ee'],
      pattern: 'flow',
      speed: 1.4,
      frequency: 2,
      direction: 1,
      blend: 'smooth',
      dynamicPulse: false,
    },
  },
  {
    id: 'anim-electric-ki',
    name: 'Ki Eléctrico',
    config: {
      stops: ['#0ea5e9', '#38bdf8', '#fef08a'],
      pattern: 'pulse-wave',
      speed: 2.2,
      frequency: 3,
      direction: 1,
      blend: 'smooth',
      dynamicPulse: true,
    },
  },
  {
    id: 'anim-living-fire',
    name: 'Fuego Vivo',
    config: {
      stops: ['#7f1d1d', '#ef4444', '#f59e0b', '#fef08a'],
      pattern: 'ping-pong',
      speed: 1.8,
      frequency: 2.5,
      direction: 1,
      blend: 'smooth',
      dynamicPulse: true,
    },
  },
  {
    id: 'anim-prism-rainbow',
    name: 'Prisma Arcoíris',
    config: {
      stops: ['#f43f5e', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7'],
      pattern: 'rainbow-cycle',
      speed: 1.2,
      frequency: 2,
      direction: 1,
      blend: 'smooth',
      dynamicPulse: false,
    },
  },
  {
    id: 'anim-mystic-bands',
    name: 'Bandas Energía',
    config: {
      stops: ['#1e1b4b', '#6366f1', '#2dd4bf', '#ffffff'],
      pattern: 'chase-bands',
      speed: 1.6,
      frequency: 4,
      direction: 1,
      blend: 'crisp',
      dynamicPulse: false,
    },
  },
  {
    id: 'anim-neon-strobe',
    name: 'Pulso Láser',
    config: {
      stops: ['#be185d', '#f43f5e', '#fde047'],
      pattern: 'neon-strobe',
      speed: 2.4,
      frequency: 3,
      direction: -1,
      blend: 'smooth',
      dynamicPulse: true,
    },
  },
];

export const BUILTIN_GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'grad-anime-sunset',
    name: 'Atardecer Anime',
    stops: ['#ff6b6b', '#f59e0b', '#fde047'],
    mode: 'along-stroke',
    angle: 35,
  },
  {
    id: 'grad-plasma-cyber',
    name: 'Neón Cyber',
    stops: ['#ec4899', '#8b5cf6', '#22d3ee'],
    mode: 'along-stroke',
    angle: 45,
  },
  {
    id: 'grad-ocean-wash',
    name: 'Acuarela Mar',
    stops: ['#1d4ed8', '#06b6d4', '#a7f3d0'],
    mode: 'along-stroke',
    angle: 90,
  },
  {
    id: 'grad-fire-aura',
    name: 'Flama Energía',
    stops: ['#7f1d1d', '#ef4444', '#fde047'],
    mode: 'along-stroke',
    angle: 0,
  },
  {
    id: 'grad-emerald-forest',
    name: 'Bosque Vivo',
    stops: ['#064e3b', '#10b981', '#bef264'],
    mode: 'linear',
    angle: 120,
  },
  {
    id: 'grad-lofi-dusk',
    name: 'Crepúsculo Lofi',
    stops: ['#312e81', '#c026d3', '#fb923c'],
    mode: 'linear',
    angle: 45,
  },
  {
    id: 'grad-chrome-gold',
    name: 'Oro Metálico',
    stops: ['#78350f', '#f59e0b', '#fef08a'],
    mode: 'linear',
    angle: 25,
  },
  {
    id: 'grad-sakura-mist',
    name: 'Bruma Sakura',
    stops: ['#be185d', '#f472b6', '#fdf2f8'],
    mode: 'radial',
    angle: 0,
  },
];

const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

export function normalizeHex(input: string): string | null {
  if (typeof input !== 'string') return null;
  let cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    cleaned = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
  } else if (/^[0-9a-fA-F]{8}$/.test(cleaned)) {
    cleaned = cleaned.slice(0, 6);
  }
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return `#${cleaned.toLowerCase()}`;
}

export function hexToRgb(hex: string): RgbColor {
  const norm = normalizeHex(hex) ?? '#000000';
  const raw = norm.slice(1);
  return {
    r: parseInt(raw.slice(0, 2), 16),
    g: parseInt(raw.slice(2, 4), 16),
    b: parseInt(raw.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsv(r: number, g: number, b: number): HsvColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta > 1e-6) {
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2);
    } else {
      h = 60 * ((rn - gn) / delta + 4);
    }
  }
  if (h < 0) h += 360;
  const s = max <= 1e-6 ? 0 : (delta / max) * 100;
  const v = max * 100;
  return {
    h: Math.round(h * 10) / 10,
    s: Math.round(s * 10) / 10,
    v: Math.round(v * 10) / 10,
  };
}

export function hsvToRgb(h: number, s: number, v: number): RgbColor {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const val = clamp(v, 0, 100) / 100;

  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hue < 60) {
    rp = c;
    gp = x;
  } else if (hue < 120) {
    rp = x;
    gp = c;
  } else if (hue < 180) {
    gp = c;
    bp = x;
  } else if (hue < 240) {
    gp = x;
    bp = c;
  } else if (hue < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

export function hexToHsv(hex: string): HsvColor {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsv(r, g, b);
}

export function hsvToHex(h: number, s: number, v: number): string {
  const { r, g, b } = hsvToRgb(h, s, v);
  return rgbToHex(r, g, b);
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const chan = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const bright = Math.max(lumA, lumB);
  const dark = Math.min(lumA, lumB);
  return Math.round(((bright + 0.05) / (dark + 0.05)) * 100) / 100;
}

export function describeColorTemperature(hsv: HsvColor): 'Cálido' | 'Frío' | 'Neutro' {
  if (hsv.s < 10 || hsv.v < 12) return 'Neutro';
  const h = ((hsv.h % 360) + 360) % 360;
  if (h < 75 || h >= 285) return 'Cálido';
  return 'Frío';
}

export function createWheelGeometry(size = 224, ringThickness = 24): WheelGeometry {
  const center = size / 2;
  const outerRadius = center - 4;
  const innerRadius = Math.max(36, outerRadius - ringThickness);
  const gap = 8;
  const inscribedRadius = Math.max(24, innerRadius - gap);
  const svSize = Math.floor(inscribedRadius * Math.SQRT2);
  const svLeft = Math.round(center - svSize / 2);
  const svTop = Math.round(center - svSize / 2);
  return {
    size,
    center,
    outerRadius,
    innerRadius,
    svLeft,
    svTop,
    svSize,
  };
}

export function hitTestColorWheel(
  px: number,
  py: number,
  geom: WheelGeometry
): 'hue' | 'sv' | null {
  if (
    px >= geom.svLeft &&
    px <= geom.svLeft + geom.svSize &&
    py >= geom.svTop &&
    py <= geom.svTop + geom.svSize
  ) {
    return 'sv';
  }
  const dist = Math.hypot(px - geom.center, py - geom.center);
  if (dist >= geom.innerRadius - 3 && dist <= geom.outerRadius + 4) {
    return 'hue';
  }
  return null;
}

export function wheelPointToHue(px: number, py: number, geom: WheelGeometry): number {
  const deg = (Math.atan2(py - geom.center, px - geom.center) * 180) / Math.PI;
  return Math.round((((deg % 360) + 360) % 360) * 10) / 10;
}

export function svPointToSV(
  px: number,
  py: number,
  geom: WheelGeometry
): { s: number; v: number } {
  const rx = clamp((px - geom.svLeft) / Math.max(1, geom.svSize), 0, 1);
  const ry = clamp((py - geom.svTop) / Math.max(1, geom.svSize), 0, 1);
  return {
    s: Math.round(rx * 1000) / 10,
    v: Math.round((1 - ry) * 1000) / 10,
  };
}

export function hsvToWheelPoints(
  hsv: HsvColor,
  geom: WheelGeometry
): { hueThumb: { x: number; y: number }; svThumb: { x: number; y: number } } {
  const rad = ((hsv.h % 360) * Math.PI) / 180;
  const ringMid = (geom.innerRadius + geom.outerRadius) * 0.5;
  return {
    hueThumb: {
      x: geom.center + Math.cos(rad) * ringMid,
      y: geom.center + Math.sin(rad) * ringMid,
    },
    svThumb: {
      x: geom.svLeft + (clamp(hsv.s, 0, 100) / 100) * geom.svSize,
      y: geom.svTop + (1 - clamp(hsv.v, 0, 100) / 100) * geom.svSize,
    },
  };
}

export function pushColorMemory(recent: string[], hex: string, maxItems = 24): string[] {
  const norm = normalizeHex(hex);
  if (!norm) return recent;
  const filtered = recent.filter((c) => normalizeHex(c) !== norm);
  return [norm, ...filtered].slice(0, Math.max(1, maxItems));
}

export function togglePinnedColor(pinned: string[], hex: string, maxItems = 24): string[] {
  const norm = normalizeHex(hex);
  if (!norm) return pinned;
  const exists = pinned.some((c) => normalizeHex(c) === norm);
  if (exists) {
    return pinned.filter((c) => normalizeHex(c) !== norm);
  }
  return [norm, ...pinned].slice(0, Math.max(1, maxItems));
}

export function loadColorMemory(): SmartColorMemoryState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { recent: [], pinned: [] };
  }
  try {
    const raw = window.localStorage.getItem(COLOR_MEMORY_STORAGE_KEY);
    if (!raw) return { recent: [], pinned: [] };
    const parsed = JSON.parse(raw);
    const recent = Array.isArray(parsed?.recent)
      ? parsed.recent
          .map((c: unknown) => (typeof c === 'string' ? normalizeHex(c) : null))
          .filter((c: string | null): c is string => Boolean(c))
      : [];
    const pinned = Array.isArray(parsed?.pinned)
      ? parsed.pinned
          .map((c: unknown) => (typeof c === 'string' ? normalizeHex(c) : null))
          .filter((c: string | null): c is string => Boolean(c))
      : [];
    return { recent: recent.slice(0, 24), pinned: pinned.slice(0, 24) };
  } catch {
    return { recent: [], pinned: [] };
  }
}

export function saveColorMemory(state: SmartColorMemoryState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      COLOR_MEMORY_STORAGE_KEY,
      JSON.stringify({
        recent: state.recent.slice(0, 24),
        pinned: state.pinned.slice(0, 24),
      })
    );
  } catch {
    // ignore quota errors
  }
}

export function loadCustomGradients(): GradientPreset[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_GRADIENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (g): g is GradientPreset =>
        g &&
        typeof g.id === 'string' &&
        typeof g.name === 'string' &&
        Array.isArray(g.stops) &&
        g.stops.length >= 2
    );
  } catch {
    return [];
  }
}

export function saveCustomGradients(gradients: GradientPreset[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      CUSTOM_GRADIENTS_STORAGE_KEY,
      JSON.stringify(gradients.slice(0, 24))
    );
  } catch {
    // ignore quota errors
  }
}

export function interpolateGradientStops(stops: string[], t: number): string {
  if (!stops || stops.length === 0) return '#000000';
  if (stops.length === 1) return normalizeHex(stops[0]) ?? stops[0];
  const clamped = clamp(t, 0, 1);
  const segCount = stops.length - 1;
  const scaled = clamped * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const a = hexToRgb(stops[idx]);
  const b = hexToRgb(stops[idx + 1]);
  return rgbToHex(
    a.r + (b.r - a.r) * localT,
    a.g + (b.g - a.g) * localT,
    a.b + (b.b - a.b) * localT
  );
}

export function buildCssGradient(
  stops: string[],
  mode: StrokeGradientMode,
  angle = 90
): string {
  const safeStops = stops.length >= 2 ? stops : ['#0f172a', '#38bdf8'];
  if (mode === 'radial') {
    return `radial-gradient(circle, ${safeStops.join(', ')})`;
  }
  const cssAngle = mode === 'along-stroke' ? 90 : angle;
  return `linear-gradient(${cssAngle}deg, ${safeStops.join(', ')})`;
}

/**
 * Builds an artist-grade cel-shading tonal ramp (shadows -> base -> highlights)
 * using subtle hue & saturation shifts so shadows feel rich rather than muddy.
 */
export function buildTonalRamp(hex: string, steps = 9): string[] {
  const count = Math.max(3, steps % 2 === 0 ? steps + 1 : steps);
  const half = Math.floor(count / 2);
  const base = hexToHsv(hex);
  const ramp: string[] = [];

  for (let i = -half; i <= half; i++) {
    if (i === 0) {
      ramp.push(normalizeHex(hex) ?? hsvToHex(base.h, base.s, base.v));
      continue;
    }
    const factor = i / half; // -1 (darkest shadow) .. +1 (brightest highlight)
    if (factor < 0) {
      const k = -factor;
      // Cool/purple shift in shadows + slightly higher saturation
      const targetCool = 245;
      const dh = (((targetCool - base.h + 540) % 360) - 180) * 0.24 * k;
      const h = (base.h + dh + 360) % 360;
      const s = base.s < 4 ? base.s : clamp(base.s + 14 * k, 0, 100);
      const v = clamp(base.v * (1 - 0.68 * k), 6, 100);
      ramp.push(hsvToHex(h, s, v));
    } else {
      const k = factor;
      // Warm/luminous shift in highlights + lower saturation
      const targetWarm = 52;
      const dh = (((targetWarm - base.h + 540) % 360) - 180) * 0.22 * k;
      const h = (base.h + dh + 360) % 360;
      const s = base.s < 4 ? base.s : clamp(base.s * (1 - 0.58 * k), 0, 100);
      const v = clamp(base.v + (99 - base.v) * (0.82 * k), 0, 99);
      ramp.push(hsvToHex(h, s, v));
    }
  }
  return ramp;
}

export function shiftColorTemperature(hex: string, delta: number): string {
  const hsv = hexToHsv(hex);
  const targetHue = delta >= 0 ? 32 : 210; // warm amber vs cool cyan-blue
  const amount = clamp(Math.abs(delta), 0, 1);
  const shortestDiff = ((targetHue - hsv.h + 540) % 360) - 180;
  const nextHue = (hsv.h + shortestDiff * amount * 0.35 + 360) % 360;
  const nextSat = hsv.s < 5 ? amount * 28 : hsv.s;
  return hsvToHex(nextHue, nextSat, hsv.v);
}

export function extractPaletteFromImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  maxColors = 8,
  ignoreColorHex?: string
): string[] {
  if (!data || width <= 0 || height <= 0) return [];
  const ignoreRgb = ignoreColorHex ? hexToRgb(ignoreColorHex) : null;
  const bins = new Map<number, { count: number; rSum: number; gSum: number; bSum: number }>();

  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 9000)));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const a = data[idx + 3];
      if (a < 96) continue;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (
        ignoreRgb &&
        Math.abs(r - ignoreRgb.r) <= 10 &&
        Math.abs(g - ignoreRgb.g) <= 10 &&
        Math.abs(b - ignoreRgb.b) <= 10
      ) {
        continue;
      }
      // 4-bit quantized RGB bucket (4096 possible bins)
      const qr = r >> 4;
      const qg = g >> 4;
      const qb = b >> 4;
      const key = (qr << 8) | (qg << 4) | qb;
      const existing = bins.get(key);
      if (existing) {
        existing.count++;
        existing.rSum += r;
        existing.gSum += g;
        existing.bSum += b;
      } else {
        bins.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
      }
    }
  }

  const sorted = Array.from(bins.values()).sort((a, b) => b.count - a.count);
  const picked: { hex: string; r: number; g: number; b: number }[] = [];
  for (const bin of sorted) {
    const r = Math.round(bin.rSum / bin.count);
    const g = Math.round(bin.gSum / bin.count);
    const b = Math.round(bin.bSum / bin.count);
    const tooClose = picked.some(
      (p) => Math.hypot(p.r - r, p.g - g, p.b - b) < 34
    );
    if (!tooClose) {
      picked.push({ hex: rgbToHex(r, g, b), r, g, b });
      if (picked.length >= maxColors) break;
    }
  }
  return picked.map((p) => p.hex);
}

const VALID_ANIMATED_PATTERNS = new Set<AnimatedColorPattern>([
  'flow',
  'pulse-wave',
  'chase-bands',
  'ping-pong',
  'rainbow-cycle',
  'neon-strobe',
]);

export function normalizeAnimatedColorConfig(
  cfg: Partial<AnimatedColorConfig> | null | undefined
): AnimatedColorConfig {
  const rawStops = Array.isArray(cfg?.stops)
    ? cfg.stops
        .map((c) => normalizeHex(c))
        .filter((c): c is string => Boolean(c))
    : [];
  const stops =
    rawStops.length >= 2
      ? rawStops.slice(0, 5)
      : rawStops.length === 1
      ? [rawStops[0], '#22d3ee']
      : ['#ec4899', '#8b5cf6', '#22d3ee'];

  const pattern: AnimatedColorPattern =
    cfg?.pattern && VALID_ANIMATED_PATTERNS.has(cfg.pattern) ? cfg.pattern : 'flow';

  return {
    stops,
    pattern,
    speed: clamp(Number.isFinite(cfg?.speed) ? Number(cfg?.speed) : 1.4, 0.2, 5.0),
    frequency: clamp(Number.isFinite(cfg?.frequency) ? Number(cfg?.frequency) : 2.0, 1.0, 8.0),
    direction: cfg?.direction === -1 ? -1 : 1,
    blend: cfg?.blend === 'crisp' ? 'crisp' : 'smooth',
    dynamicPulse: Boolean(cfg?.dynamicPulse),
  };
}

function interpolateCyclicStops(
  stops: string[],
  t: number,
  blend: 'smooth' | 'crisp'
): string {
  if (!stops || stops.length === 0) return '#ffffff';
  if (stops.length === 1) return normalizeHex(stops[0]) ?? '#ffffff';
  const frac = ((t % 1) + 1) % 1;
  const n = stops.length;
  if (blend === 'crisp') {
    const idx = Math.floor(frac * n) % n;
    return normalizeHex(stops[idx]) ?? stops[idx];
  }
  const scaled = frac * n;
  const idx0 = Math.floor(scaled) % n;
  const idx1 = (idx0 + 1) % n;
  const localT = scaled - Math.floor(scaled);
  const a = hexToRgb(stops[idx0]);
  const b = hexToRgb(stops[idx1]);
  return rgbToHex(
    a.r + (b.r - a.r) * localT,
    a.g + (b.g - a.g) * localT,
    a.b + (b.b - a.b) * localT
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const k = clamp(weightB, 0, 1);
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * k,
    a.g + (b.g - a.g) * k,
    a.b + (b.b - a.b) * k
  );
}

export function evaluateAnimatedColorAt(
  rawConfig: AnimatedColorConfig,
  u: number,
  timeSec: number
): string {
  const cfg = normalizeAnimatedColorConfig(rawConfig);
  const pos = clamp(u, 0, 1);
  const phase = timeSec * cfg.speed * cfg.direction;
  const coord = pos * cfg.frequency - phase;

  if (cfg.pattern === 'flow') {
    return interpolateCyclicStops(cfg.stops, coord, cfg.blend);
  }

  if (cfg.pattern === 'chase-bands') {
    const bandCoord = ((coord % 1) + 1) % 1;
    if (cfg.blend === 'crisp') {
      const idx = Math.floor(bandCoord * cfg.stops.length) % cfg.stops.length;
      return cfg.stops[idx];
    }
    // High-contrast slightly softened marquee bands
    const seg = bandCoord * cfg.stops.length;
    const idx0 = Math.floor(seg) % cfg.stops.length;
    const idx1 = (idx0 + 1) % cfg.stops.length;
    const edgeT = clamp((seg - Math.floor(seg) - 0.65) / 0.35, 0, 1);
    return mixHex(cfg.stops[idx0], cfg.stops[idx1], edgeT);
  }

  if (cfg.pattern === 'ping-pong') {
    const tri = 1 - Math.abs((((coord % 2) + 2) % 2) - 1);
    if (cfg.blend === 'crisp') {
      const idx = Math.min(cfg.stops.length - 1, Math.floor(tri * cfg.stops.length));
      return cfg.stops[idx];
    }
    return interpolateGradientStops(cfg.stops, tri);
  }

  if (cfg.pattern === 'pulse-wave') {
    const base = interpolateCyclicStops(cfg.stops, coord, cfg.blend);
    const wave = Math.pow(0.5 + 0.5 * Math.cos(coord * Math.PI * 2), 2.4);
    const peak = cfg.stops[cfg.stops.length - 1];
    const highlight = mixHex(peak, '#ffffff', 0.45);
    return mixHex(base, highlight, wave * 0.65);
  }

  if (cfg.pattern === 'rainbow-cycle') {
    const hueBase = (((coord * 360) % 360) + 360) % 360;
    const sampled = interpolateCyclicStops(cfg.stops, pos + phase * 0.25, 'smooth');
    const sampledHsv = hexToHsv(sampled);
    const sat = clamp(Math.max(68, sampledHsv.s), 55, 100);
    const val = clamp(Math.max(82, sampledHsv.v), 70, 100);
    const finalHue =
      cfg.blend === 'crisp' ? Math.floor(hueBase / 45) * 45 : hueBase;
    return hsvToHex(finalHue, sat, val);
  }

  // 'neon-strobe'
  const base = interpolateCyclicStops(cfg.stops, coord * 0.5, cfg.blend);
  const pulse = 0.5 + 0.5 * Math.sin(coord * Math.PI * 2);
  const gated = cfg.blend === 'crisp' ? (pulse > 0.55 ? 1 : 0) : Math.pow(pulse, 1.8);
  return mixHex(mixHex(base, '#09090b', 0.35), mixHex(base, '#ffffff', 0.55), gated);
}

export function computeAnimatedDynamicScale(
  config: AnimatedColorConfig | null | undefined,
  u: number,
  timeSec: number
): number {
  if (!config || !config.dynamicPulse) return 1;
  const freq = clamp(config.frequency || 2, 1, 8);
  const spd = clamp(config.speed || 1.4, 0.2, 5);
  const dir = config.direction === -1 ? -1 : 1;
  const wave = 0.5 + 0.5 * Math.sin((clamp(u, 0, 1) * freq - timeSec * spd * dir) * Math.PI * 2);
  return 0.82 + 0.36 * wave;
}

export function buildAnimatedPreviewGradient(
  config: AnimatedColorConfig,
  timeSec: number,
  sampleCount = 12
): string {
  const count = Math.max(4, sampleCount);
  const colors: string[] = [];
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const pct = Math.round(u * 100);
    colors.push(`${evaluateAnimatedColorAt(config, u, timeSec)} ${pct}%`);
  }
  return `linear-gradient(90deg, ${colors.join(', ')})`;
}

export function loadCustomAnimatedColors(): AnimatedColorPreset[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_ANIMATED_COLORS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is AnimatedColorPreset =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          item.config &&
          Array.isArray(item.config.stops)
      )
      .map((item) => ({
        id: item.id,
        name: item.name,
        config: normalizeAnimatedColorConfig(item.config),
      }));
  } catch {
    return [];
  }
}

export function saveCustomAnimatedColors(presets: AnimatedColorPreset[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      CUSTOM_ANIMATED_COLORS_STORAGE_KEY,
      JSON.stringify(presets.slice(0, 24))
    );
  } catch {
    // ignore quota errors
  }
}

