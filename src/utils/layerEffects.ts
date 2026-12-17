import {
  AtmosphereFilterPresetId,
  CanvasElement,
  EffectLoopConfig,
  LayerEffectsConfig,
  LayerLiveTransform,
  Project,
  SelectionState,
} from '../types/animation';
import {
  getCachedBitmap,
  registerBitmapCanvas,
  renderOrderedLayerElements,
} from './canvasRenderer';
import {
  computeRequiredPaddingForPerspective,
  renderPerspectiveShadowToOutput,
} from './perspectiveShadow';
import { captureLayerArtwork } from './transformMesh';

export interface AtmosphereFilterPresetDef {
  id: AtmosphereFilterPresetId;
  label: string;
  description: string;
  shadowTint: [number, number, number];
  highlightTint: [number, number, number];
  brightnessMult: number;
  contrastMult: number;
  saturationMult: number;
  tintMix: number;
  swatchGradient: string;
}

export const ATMOSPHERE_FILTER_PRESETS: AtmosphereFilterPresetDef[] = [
  {
    id: 'nocturno',
    label: 'Nocturno',
    description: 'Azula la capa con tonos nocturnos, baja el brillo y satura un poco',
    shadowTint: [10, 32, 96],
    highlightTint: [78, 134, 248],
    brightnessMult: 0.62,
    contrastMult: 1.08,
    saturationMult: 1.18,
    tintMix: 0.56,
    swatchGradient: 'linear-gradient(135deg, #0b1d51 0%, #2563eb 100%)',
  },
  {
    id: 'diurno',
    label: 'Diurno',
    description: 'Luz diurna limpia, clara y nítida con colores equilibrados',
    shadowTint: [210, 232, 255],
    highlightTint: [255, 252, 238],
    brightnessMult: 1.12,
    contrastMult: 1.06,
    saturationMult: 1.12,
    tintMix: 0.22,
    swatchGradient: 'linear-gradient(135deg, #7dd3fc 0%, #fef9c3 100%)',
  },
  {
    id: 'amanecer',
    label: 'Amanecer',
    description: 'Sombras frescas lavanda y luces rosado-doradas de alba',
    shadowTint: [92, 82, 152],
    highlightTint: [255, 186, 146],
    brightnessMult: 1.04,
    contrastMult: 1.04,
    saturationMult: 1.14,
    tintMix: 0.36,
    swatchGradient: 'linear-gradient(135deg, #6d597a 0%, #ffb4a2 100%)',
  },
  {
    id: 'manana',
    label: 'Mañana',
    description: 'Brisa matinal fresca con tonos celestes y luz suave',
    shadowTint: [130, 195, 240],
    highlightTint: [255, 248, 214],
    brightnessMult: 1.09,
    contrastMult: 1.05,
    saturationMult: 1.1,
    tintMix: 0.28,
    swatchGradient: 'linear-gradient(135deg, #38bdf8 0%, #fef08a 100%)',
  },
  {
    id: 'mediodia',
    label: 'Mediodía',
    description: 'Sol alto, contraste firme y color vibrante de pleno día',
    shadowTint: [255, 236, 178],
    highlightTint: [255, 253, 240],
    brightnessMult: 1.18,
    contrastMult: 1.16,
    saturationMult: 1.18,
    tintMix: 0.24,
    swatchGradient: 'linear-gradient(135deg, #fde047 0%, #ffffff 100%)',
  },
  {
    id: 'tarde',
    label: 'Tarde',
    description: 'Luz cálida ambarina de media tarde con saturación rica',
    shadowTint: [148, 86, 44],
    highlightTint: [255, 210, 128],
    brightnessMult: 0.98,
    contrastMult: 1.07,
    saturationMult: 1.15,
    tintMix: 0.36,
    swatchGradient: 'linear-gradient(135deg, #b45309 0%, #fcd34d 100%)',
  },
  {
    id: 'atardecer',
    label: 'Atardecer',
    description: 'Hora dorada naranja y sombras púrpura de puesta de sol',
    shadowTint: [110, 38, 92],
    highlightTint: [255, 138, 66],
    brightnessMult: 0.88,
    contrastMult: 1.12,
    saturationMult: 1.28,
    tintMix: 0.48,
    swatchGradient: 'linear-gradient(135deg, #7e22ce 0%, #f97316 100%)',
  },
  {
    id: 'crepusculo',
    label: 'Crepúsculo',
    description: 'Hora azul-violeta justo antes de caer la noche',
    shadowTint: [34, 28, 98],
    highlightTint: [176, 114, 232],
    brightnessMult: 0.75,
    contrastMult: 1.1,
    saturationMult: 1.2,
    tintMix: 0.5,
    swatchGradient: 'linear-gradient(135deg, #1e1b4b 0%, #a855f7 100%)',
  },
  {
    id: 'medianoche',
    label: 'Medianoche',
    description: 'Oscuridad cobalto profunda con contraste lunar marcado',
    shadowTint: [6, 16, 56],
    highlightTint: [46, 88, 178],
    brightnessMult: 0.48,
    contrastMult: 1.18,
    saturationMult: 1.16,
    tintMix: 0.64,
    swatchGradient: 'linear-gradient(135deg, #020617 0%, #1d4ed8 100%)',
  },
  {
    id: 'nublado',
    label: 'Nublado',
    description: 'Luz difusa gris-azulada de tormenta suave y tonos contenidos',
    shadowTint: [78, 94, 118],
    highlightTint: [198, 212, 228],
    brightnessMult: 0.91,
    contrastMult: 0.92,
    saturationMult: 0.82,
    tintMix: 0.42,
    swatchGradient: 'linear-gradient(135deg, #475569 0%, #cbd5e1 100%)',
  },
];

export const EFFECT_PADDING = 84;

export interface ContourPt {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export interface EffectsSession {
  layerId: string;
  bounds: { x: number; y: number; width: number; height: number };
  paddedBounds: { x: number; y: number; width: number; height: number };
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  outputCtx: CanvasRenderingContext2D;
  hadSelection: boolean;
  selection: SelectionState | null;
  config: LayerEffectsConfig;
  cachedContour?: ContourPt[];
}

const defaultLoop = (): EffectLoopConfig => ({ enabled: false, speed: 1 });

export function createDefaultLayerLiveTransform(): LayerLiveTransform {
  return {
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    scale: 1,
    scaleX: 1,
    scaleY: 1,
    motionLoop: {
      enabled: false,
      mode: 'vertical',
      amplitudeX: 32,
      amplitudeY: 36,
      rotateAngle: 18,
      speed: 1,
    },
  };
}

export function createDefaultEffectsConfig(): LayerEffectsConfig {
  return {
    outerGlow: {
      enabled: true,
      color: '#38bdf8',
      radius: 22,
      intensity: 0.95,
      loop: defaultLoop(),
    },
    innerGlow: {
      enabled: false,
      color: '#f472b6',
      radius: 16,
      intensity: 0.85,
      loop: defaultLoop(),
    },
    dropShadow: {
      enabled: false,
      color: '#0f172a',
      blur: 14,
      offsetX: 10,
      offsetY: 14,
      opacity: 0.55,
      loop: defaultLoop(),
    },
    outline: {
      enabled: false,
      color: '#0f172a',
      width: 6,
      loop: defaultLoop(),
    },
    chromatic: {
      enabled: false,
      shift: 8,
      loop: defaultLoop(),
    },
    bloom: {
      enabled: false,
      radius: 14,
      intensity: 0.65,
      loop: defaultLoop(),
    },
    blur: {
      enabled: false,
      radius: 6,
      loop: defaultLoop(),
    },
    pixelate: {
      enabled: false,
      size: 8,
      loop: defaultLoop(),
    },
    electricAura: {
      enabled: false,
      color: '#38bdf8',
      magnitude: 26,
      distortion: 1.0,
      light: 1.15,
      density: 20,
      thickness: 2.2,
      seed: 1,
      loop: defaultLoop(),
    },
    fireAura: {
      enabled: false,
      color: '#f97316',
      innerColor: '#fde047',
      height: 32,
      turbulence: 1.0,
      intensity: 1.1,
      density: 24,
      seed: 1,
      loop: defaultLoop(),
    },
    halftone: {
      enabled: false,
      dotSize: 6,
      angle: 30,
      contrast: 1.2,
      color: '#0f172a',
      mix: 0.85,
      loop: defaultLoop(),
    },
    posterize: {
      enabled: false,
      levels: 4,
      saturation: 1.2,
      contrast: 1.15,
      loop: defaultLoop(),
    },
    duotone: {
      enabled: false,
      shadowColor: '#1e1b4b',
      highlightColor: '#38bdf8',
      intensity: 0.9,
      loop: defaultLoop(),
    },
    glitchScan: {
      enabled: false,
      intensity: 0.9,
      sliceHeight: 12,
      rgbSplit: 8,
      scanlines: 0.35,
      seed: 1,
      loop: defaultLoop(),
    },
    motionBlur: {
      enabled: false,
      angle: 0,
      distance: 22,
      samples: 10,
      loop: defaultLoop(),
    },
    radialSpeed: {
      enabled: false,
      intensity: 0.8,
      radius: 26,
      centerX: 0.5,
      centerY: 0.5,
      loop: defaultLoop(),
    },
    bevelEmboss: {
      enabled: false,
      depth: 6,
      angle: 135,
      highlightOpacity: 0.75,
      shadowOpacity: 0.65,
      loop: defaultLoop(),
    },
    sketchContour: {
      enabled: false,
      threshold: 45,
      edgeStrength: 1.2,
      inkColor: '#0f172a',
      paperBlend: 0.75,
      loop: defaultLoop(),
    },
    crtRetro: {
      enabled: false,
      scanlineOpacity: 0.45,
      phosphorGlow: 0.7,
      vhsNoise: 0.25,
      seed: 1,
      loop: defaultLoop(),
    },
    starSparkle: {
      enabled: false,
      count: 14,
      size: 18,
      brightness: 1.1,
      color: '#fef08a',
      seed: 1,
      loop: defaultLoop(),
    },
    vortexSwirl: {
      enabled: false,
      angle: 90,
      radius: 0.85,
      centerX: 0.5,
      centerY: 0.5,
      loop: defaultLoop(),
    },
    waveDistort: {
      enabled: false,
      amplitude: 10,
      frequency: 4,
      phase: 0,
      axis: 'horizontal',
      loop: defaultLoop(),
    },
    heatWave: {
      enabled: false,
      intensity: 12,
      frequency: 4,
      turbulence: 0.5,
      seed: 1,
      loop: defaultLoop(),
    },
    frostedGlass: {
      enabled: false,
      amount: 8,
      scale: 2,
      seed: 1,
      loop: defaultLoop(),
    },
    gradientOverlay: {
      enabled: false,
      startColor: '#f43f5e',
      endColor: '#38bdf8',
      angle: 45,
      opacity: 0.55,
      blendMode: 'overlay',
      loop: defaultLoop(),
    },
    kaiokenAura: {
      enabled: false,
      outerColor: '#ef0022',
      innerColor: '#8b5cf6',
      spread: 36,
      turbulence: 1.0,
      intensity: 1.15,
      particles: 40,
      seed: 1,
      loop: defaultLoop(),
    },
    roseFlameAura: {
      enabled: false,
      color: '#e879f9',
      haloColor: '#23162d',
      height: 44,
      detail: 1.1,
      intensity: 1.1,
      seed: 1,
      loop: defaultLoop(),
    },
    ultraInstinctAura: {
      enabled: false,
      coreColor: '#ffffff',
      energyColor: '#38bdf8',
      outerColor: '#9333ea',
      spread: 40,
      intensity: 1.2,
      particles: 48,
      darkSparks: true,
      seed: 1,
      loop: defaultLoop(),
    },
    glitchRgbBlocks: { enabled: false, intensity: 0.65, blockSize: 18, seed: 1, loop: defaultLoop() },
    prismRefraction: { enabled: false, spread: 14, angle: 25, opacity: 0.65, loop: defaultLoop() },
    mirrorEcho: { enabled: false, copies: 4, offsetX: -18, offsetY: 6, opacity: 0.55, tintColor: '#38bdf8', loop: defaultLoop() },
    neonEdgeTrace: { enabled: false, color: '#22d3ee', thickness: 1.4, glow: 0.85, loop: defaultLoop() },
    vignetteDramatic: { enabled: false, intensity: 0.65, radius: 0.62, color: '#020617', loop: defaultLoop() },
    filmGrainCinema: { enabled: false, amount: 0.35, warmth: 0.25, seed: 1, loop: defaultLoop() },
    sepiaVintage: { enabled: false, intensity: 0.85, fade: 0.2, loop: defaultLoop() },
    thermalVision: { enabled: false, intensity: 0.9, shift: 0, loop: defaultLoop() },
    negativeInvert: { enabled: false, intensity: 1.0, solarize: 0.15, loop: defaultLoop() },
    rainStreaks: { enabled: false, count: 48, angle: -18, opacity: 0.65, color: '#bae6fd', seed: 1, loop: defaultLoop() },
    snowfallSoft: { enabled: false, count: 42, size: 5, opacity: 0.78, seed: 1, loop: defaultLoop() },
    godRays: { enabled: false, intensity: 0.65, angle: 35, color: '#fde68a', spread: 0.55, loop: defaultLoop() },
    watercolorEdge: { enabled: false, bleed: 4, darkness: 0.55, seed: 1, loop: defaultLoop() },
    goldFoil: { enabled: false, shine: 0.8, contrast: 1.35, hue: 42, loop: defaultLoop() },
    kaleidoMirror: { enabled: false, segments: 6, rotation: 0, mix: 0.85, loop: defaultLoop() },
    atmosphereFilter: {
      enabled: false,
      preset: 'nocturno',
      intensity: 1.0,
      brightness: 0,
      saturation: 1.0,
      tintStrength: 1.0,
      loop: defaultLoop(),
    },
    perspectiveShadow: {
      enabled: false,
      color: '#0f172a',
      direction: 'back',
      angle: 36,
      length: 0.56,
      perspective: -0.36,
      offsetX: 0,
      offsetY: 0,
      blur: 10,
      opacity: 0.58,
      distanceFade: 0.52,
      loop: defaultLoop(),
    },
  };
}

export function mergeEffectsConfig(partial?: Partial<LayerEffectsConfig> | null): LayerEffectsConfig {
  const def = createDefaultEffectsConfig();
  if (!partial) return def;
  const out = { ...def } as LayerEffectsConfig;
  (Object.keys(def) as (keyof LayerEffectsConfig)[]).forEach((key) => {
    const incoming = partial[key];
    if (incoming) {
      out[key] = {
        ...def[key],
        ...incoming,
        loop: {
          enabled: Boolean(incoming.loop?.enabled),
          speed: typeof incoming.loop?.speed === 'number' ? incoming.loop.speed : 1,
        },
      } as never;
    }
  });
  return out;
}

export function hasAnyEnabledEffect(config?: LayerEffectsConfig | null): boolean {
  if (!config) return false;
  return (Object.keys(config) as (keyof LayerEffectsConfig)[]).some((k) => Boolean(config[k]?.enabled));
}

export function hasAnyLoopingEffect(config?: LayerEffectsConfig | null): boolean {
  if (!config) return false;
  return (Object.keys(config) as (keyof LayerEffectsConfig)[]).some(
    (k) => Boolean(config[k]?.enabled) && Boolean(config[k]?.loop?.enabled)
  );
}

export function getFrameLayerLiveEffects(
  layer: { id: string; liveEffects?: LayerEffectsConfig | null },
  frameLiveEffectsByLayer?: Record<string, LayerEffectsConfig | null> | null
): LayerEffectsConfig | null {
  if (
    frameLiveEffectsByLayer &&
    Object.prototype.hasOwnProperty.call(frameLiveEffectsByLayer, layer.id)
  ) {
    return frameLiveEffectsByLayer[layer.id] ?? null;
  }
  return layer.liveEffects ?? null;
}

export function resolveAnimatedEffectsConfig(
  config: LayerEffectsConfig,
  timeSec: number
): LayerEffectsConfig {
  if (!hasAnyLoopingEffect(config)) return config;
  const speedOf = (entry?: { loop?: EffectLoopConfig }) =>
    timeSec * Math.max(0.15, entry?.loop?.speed ?? 1);

  return {
    outerGlow:
      config.outerGlow.enabled && config.outerGlow.loop?.enabled
        ? {
            ...config.outerGlow,
            radius: Math.max(4, config.outerGlow.radius * (0.78 + 0.34 * Math.sin(speedOf(config.outerGlow) * 3.8))),
            intensity: Math.max(0.2, config.outerGlow.intensity * (0.82 + 0.28 * Math.cos(speedOf(config.outerGlow) * 3.8))),
          }
        : config.outerGlow,
    innerGlow:
      config.innerGlow.enabled && config.innerGlow.loop?.enabled
        ? {
            ...config.innerGlow,
            radius: Math.max(3, config.innerGlow.radius * (0.75 + 0.35 * Math.sin(speedOf(config.innerGlow) * 4.2))),
            intensity: Math.max(0.15, config.innerGlow.intensity * (0.78 + 0.3 * Math.cos(speedOf(config.innerGlow) * 4.2))),
          }
        : config.innerGlow,
    dropShadow:
      config.dropShadow.enabled && config.dropShadow.loop?.enabled
        ? {
            ...config.dropShadow,
            offsetX: config.dropShadow.offsetX + Math.sin(speedOf(config.dropShadow) * 2.5) * 6,
            offsetY: config.dropShadow.offsetY + Math.cos(speedOf(config.dropShadow) * 2.5) * 4,
            blur: Math.max(2, config.dropShadow.blur * (0.85 + 0.25 * Math.sin(speedOf(config.dropShadow) * 3.2))),
          }
        : config.dropShadow,
    outline:
      config.outline.enabled && config.outline.loop?.enabled
        ? {
            ...config.outline,
            width: Math.max(1, config.outline.width * (0.78 + 0.32 * Math.sin(speedOf(config.outline) * 4.5))),
          }
        : config.outline,
    chromatic:
      config.chromatic.enabled && config.chromatic.loop?.enabled
        ? {
            ...config.chromatic,
            shift: Math.max(1, config.chromatic.shift * (0.35 + 0.85 * Math.abs(Math.sin(speedOf(config.chromatic) * 5.2)))),
          }
        : config.chromatic,
    bloom:
      config.bloom.enabled && config.bloom.loop?.enabled
        ? {
            ...config.bloom,
            radius: Math.max(2, config.bloom.radius * (0.8 + 0.3 * Math.sin(speedOf(config.bloom) * 3.6))),
            intensity: Math.max(0.15, config.bloom.intensity * (0.75 + 0.35 * Math.sin(speedOf(config.bloom) * 4.0 + 0.7))),
          }
        : config.bloom,
    blur:
      config.blur.enabled && config.blur.loop?.enabled
        ? {
            ...config.blur,
            radius: Math.max(1, config.blur.radius * (0.45 + 0.65 * (0.5 + 0.5 * Math.sin(speedOf(config.blur) * 3.0)))),
          }
        : config.blur,
    pixelate:
      config.pixelate.enabled && config.pixelate.loop?.enabled
        ? {
            ...config.pixelate,
            size: Math.max(2, Math.round(config.pixelate.size * (0.55 + 0.6 * (0.5 + 0.5 * Math.sin(speedOf(config.pixelate) * 3.2))))),
          }
        : config.pixelate,
    electricAura:
      config.electricAura.enabled && config.electricAura.loop?.enabled
        ? {
            ...config.electricAura,
            seed: config.electricAura.seed + Math.floor(speedOf(config.electricAura) * 14),
            light: Math.max(0.3, config.electricAura.light * (0.85 + 0.28 * Math.sin(speedOf(config.electricAura) * 11))),
            magnitude: Math.max(6, config.electricAura.magnitude * (0.9 + 0.18 * Math.cos(speedOf(config.electricAura) * 8))),
          }
        : config.electricAura,
    fireAura:
      config.fireAura.enabled && config.fireAura.loop?.enabled
        ? {
            ...config.fireAura,
            seed: config.fireAura.seed + Math.floor(speedOf(config.fireAura) * 11),
            height: Math.max(8, config.fireAura.height * (0.86 + 0.22 * Math.sin(speedOf(config.fireAura) * 7.5))),
            intensity: Math.max(0.35, config.fireAura.intensity * (0.88 + 0.2 * Math.cos(speedOf(config.fireAura) * 6.5))),
          }
        : config.fireAura,
    halftone:
      config.halftone.enabled && config.halftone.loop?.enabled
        ? {
            ...config.halftone,
            angle: (config.halftone.angle + speedOf(config.halftone) * 50) % 360,
          }
        : config.halftone,
    posterize:
      config.posterize.enabled && config.posterize.loop?.enabled
        ? {
            ...config.posterize,
            saturation: Math.max(0.4, config.posterize.saturation * (0.85 + 0.25 * Math.sin(speedOf(config.posterize) * 3.4))),
            contrast: Math.max(0.6, config.posterize.contrast * (0.9 + 0.2 * Math.cos(speedOf(config.posterize) * 3.4))),
          }
        : config.posterize,
    duotone:
      config.duotone.enabled && config.duotone.loop?.enabled
        ? {
            ...config.duotone,
            intensity: Math.max(0.15, Math.min(1, config.duotone.intensity * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(speedOf(config.duotone) * 3.0))))),
          }
        : config.duotone,
    glitchScan:
      config.glitchScan.enabled && config.glitchScan.loop?.enabled
        ? {
            ...config.glitchScan,
            seed: config.glitchScan.seed + Math.floor(speedOf(config.glitchScan) * 12),
            intensity: Math.max(0.2, config.glitchScan.intensity * (0.75 + 0.45 * Math.abs(Math.sin(speedOf(config.glitchScan) * 6.3)))),
          }
        : config.glitchScan,
    motionBlur:
      config.motionBlur.enabled && config.motionBlur.loop?.enabled
        ? {
            ...config.motionBlur,
            angle: (config.motionBlur.angle + speedOf(config.motionBlur) * 90) % 360,
            distance: Math.max(4, config.motionBlur.distance * (0.65 + 0.45 * Math.abs(Math.sin(speedOf(config.motionBlur) * 3.5)))),
          }
        : config.motionBlur,
    radialSpeed:
      config.radialSpeed.enabled && config.radialSpeed.loop?.enabled
        ? {
            ...config.radialSpeed,
            radius: Math.max(6, config.radialSpeed.radius * (0.7 + 0.4 * (0.5 + 0.5 * Math.sin(speedOf(config.radialSpeed) * 5.0)))),
            intensity: Math.max(0.2, config.radialSpeed.intensity * (0.75 + 0.35 * Math.cos(speedOf(config.radialSpeed) * 5.0))),
          }
        : config.radialSpeed,
    bevelEmboss:
      config.bevelEmboss.enabled && config.bevelEmboss.loop?.enabled
        ? {
            ...config.bevelEmboss,
            angle: (config.bevelEmboss.angle + speedOf(config.bevelEmboss) * 75) % 360,
          }
        : config.bevelEmboss,
    sketchContour:
      config.sketchContour.enabled && config.sketchContour.loop?.enabled
        ? {
            ...config.sketchContour,
            edgeStrength: Math.max(0.4, config.sketchContour.edgeStrength * (0.8 + 0.35 * Math.sin(speedOf(config.sketchContour) * 4.5))),
          }
        : config.sketchContour,
    crtRetro:
      config.crtRetro.enabled && config.crtRetro.loop?.enabled
        ? {
            ...config.crtRetro,
            seed: config.crtRetro.seed + Math.floor(speedOf(config.crtRetro) * 15),
            phosphorGlow: Math.max(0.1, config.crtRetro.phosphorGlow * (0.8 + 0.3 * Math.sin(speedOf(config.crtRetro) * 7))),
          }
        : config.crtRetro,
    starSparkle:
      config.starSparkle.enabled && config.starSparkle.loop?.enabled
        ? {
            ...config.starSparkle,
            seed: config.starSparkle.seed + Math.floor(speedOf(config.starSparkle) * 5),
            brightness: Math.max(0.35, config.starSparkle.brightness * (0.75 + 0.4 * Math.sin(speedOf(config.starSparkle) * 6))),
          }
        : config.starSparkle,
    vortexSwirl:
      config.vortexSwirl.enabled && config.vortexSwirl.loop?.enabled
        ? {
            ...config.vortexSwirl,
            angle: config.vortexSwirl.angle * Math.sin(speedOf(config.vortexSwirl) * 2.6),
          }
        : config.vortexSwirl,
    waveDistort:
      config.waveDistort.enabled && config.waveDistort.loop?.enabled
        ? {
            ...config.waveDistort,
            phase: (config.waveDistort.phase + speedOf(config.waveDistort) * 210) % 360,
          }
        : config.waveDistort,
    heatWave:
      config.heatWave.enabled && config.heatWave.loop?.enabled
        ? {
            ...config.heatWave,
            // Continuous floating-point seed keeps heat-wave distortion rising smoothly in real time
            seed: config.heatWave.seed + speedOf(config.heatWave) * 4.6,
            intensity: Math.max(2, config.heatWave.intensity * (0.85 + 0.25 * Math.sin(speedOf(config.heatWave) * 3.8))),
          }
        : config.heatWave,
    frostedGlass:
      config.frostedGlass.enabled && config.frostedGlass.loop?.enabled
        ? {
            ...config.frostedGlass,
            seed: config.frostedGlass.seed + Math.floor(speedOf(config.frostedGlass) * 9),
          }
        : config.frostedGlass,
    gradientOverlay:
      config.gradientOverlay.enabled && config.gradientOverlay.loop?.enabled
        ? {
            ...config.gradientOverlay,
            angle: (config.gradientOverlay.angle + speedOf(config.gradientOverlay) * 70) % 360,
          }
        : config.gradientOverlay,
    kaiokenAura:
      config.kaiokenAura?.enabled && config.kaiokenAura.loop?.enabled
        ? {
            ...config.kaiokenAura,
            spread: Math.max(12, config.kaiokenAura.spread * (0.9 + 0.16 * Math.sin(speedOf(config.kaiokenAura) * 5.2))),
            intensity: Math.max(0.4, config.kaiokenAura.intensity * (0.9 + 0.16 * Math.cos(speedOf(config.kaiokenAura) * 4.5))),
          }
        : config.kaiokenAura,
    roseFlameAura:
      config.roseFlameAura?.enabled && config.roseFlameAura.loop?.enabled
        ? {
            ...config.roseFlameAura,
            height: Math.max(14, config.roseFlameAura.height * (0.92 + 0.14 * Math.sin(speedOf(config.roseFlameAura) * 4.8))),
            intensity: Math.max(0.4, config.roseFlameAura.intensity * (0.92 + 0.14 * Math.cos(speedOf(config.roseFlameAura) * 4.2))),
          }
        : config.roseFlameAura,
    ultraInstinctAura:
      config.ultraInstinctAura?.enabled && config.ultraInstinctAura.loop?.enabled
        ? {
            ...config.ultraInstinctAura,
            spread: Math.max(14, config.ultraInstinctAura.spread * (0.9 + 0.15 * Math.sin(speedOf(config.ultraInstinctAura) * 4.4))),
            intensity: Math.max(0.4, config.ultraInstinctAura.intensity * (0.9 + 0.18 * Math.cos(speedOf(config.ultraInstinctAura) * 5.0))),
          }
        : config.ultraInstinctAura,
    glitchRgbBlocks:
      config.glitchRgbBlocks?.enabled && config.glitchRgbBlocks.loop?.enabled
        ? { ...config.glitchRgbBlocks, seed: config.glitchRgbBlocks.seed + Math.floor(speedOf(config.glitchRgbBlocks) * 14) }
        : config.glitchRgbBlocks,
    prismRefraction:
      config.prismRefraction?.enabled && config.prismRefraction.loop?.enabled
        ? {
            ...config.prismRefraction,
            angle: (config.prismRefraction.angle + speedOf(config.prismRefraction) * 85) % 360,
            spread: Math.max(4, config.prismRefraction.spread * (0.75 + 0.4 * Math.sin(speedOf(config.prismRefraction) * 3.5))),
          }
        : config.prismRefraction,
    mirrorEcho:
      config.mirrorEcho?.enabled && config.mirrorEcho.loop?.enabled
        ? {
            ...config.mirrorEcho,
            offsetX: config.mirrorEcho.offsetX * (0.65 + 0.55 * Math.sin(speedOf(config.mirrorEcho) * 4.0)),
            offsetY: config.mirrorEcho.offsetY * (0.65 + 0.55 * Math.cos(speedOf(config.mirrorEcho) * 4.0)),
          }
        : config.mirrorEcho,
    neonEdgeTrace:
      config.neonEdgeTrace?.enabled && config.neonEdgeTrace.loop?.enabled
        ? {
            ...config.neonEdgeTrace,
            glow: Math.max(0.25, config.neonEdgeTrace.glow * (0.75 + 0.35 * Math.sin(speedOf(config.neonEdgeTrace) * 5.0))),
          }
        : config.neonEdgeTrace,
    vignetteDramatic:
      config.vignetteDramatic?.enabled && config.vignetteDramatic.loop?.enabled
        ? {
            ...config.vignetteDramatic,
            intensity: Math.max(0.2, config.vignetteDramatic.intensity * (0.8 + 0.25 * Math.sin(speedOf(config.vignetteDramatic) * 3.0))),
          }
        : config.vignetteDramatic,
    filmGrainCinema:
      config.filmGrainCinema?.enabled && config.filmGrainCinema.loop?.enabled
        ? { ...config.filmGrainCinema, seed: config.filmGrainCinema.seed + Math.floor(speedOf(config.filmGrainCinema) * 18) }
        : config.filmGrainCinema,
    sepiaVintage: config.sepiaVintage,
    thermalVision:
      config.thermalVision?.enabled && config.thermalVision.loop?.enabled
        ? { ...config.thermalVision, shift: (config.thermalVision.shift + speedOf(config.thermalVision) * 160) % 360 }
        : config.thermalVision,
    negativeInvert:
      config.negativeInvert?.enabled && config.negativeInvert.loop?.enabled
        ? {
            ...config.negativeInvert,
            intensity: Math.max(0.2, config.negativeInvert.intensity * (0.5 + 0.5 * Math.sin(speedOf(config.negativeInvert) * 5.2))),
          }
        : config.negativeInvert,
    rainStreaks:
      config.rainStreaks?.enabled && config.rainStreaks.loop?.enabled
        ? { ...config.rainStreaks, seed: config.rainStreaks.seed + Math.floor(speedOf(config.rainStreaks) * 16) }
        : config.rainStreaks,
    snowfallSoft:
      config.snowfallSoft?.enabled && config.snowfallSoft.loop?.enabled
        ? { ...config.snowfallSoft, seed: config.snowfallSoft.seed + Math.floor(speedOf(config.snowfallSoft) * 9) }
        : config.snowfallSoft,
    godRays:
      config.godRays?.enabled && config.godRays.loop?.enabled
        ? {
            ...config.godRays,
            angle: (config.godRays.angle + Math.sin(speedOf(config.godRays) * 2.2) * 18 + 360) % 360,
            intensity: Math.max(0.2, config.godRays.intensity * (0.8 + 0.28 * Math.cos(speedOf(config.godRays) * 3.2))),
          }
        : config.godRays,
    watercolorEdge:
      config.watercolorEdge?.enabled && config.watercolorEdge.loop?.enabled
        ? { ...config.watercolorEdge, seed: config.watercolorEdge.seed + Math.floor(speedOf(config.watercolorEdge) * 6) }
        : config.watercolorEdge,
    goldFoil:
      config.goldFoil?.enabled && config.goldFoil.loop?.enabled
        ? { ...config.goldFoil, shine: Math.max(0.3, config.goldFoil.shine * (0.75 + 0.35 * Math.sin(speedOf(config.goldFoil) * 3.6))) }
        : config.goldFoil,
    kaleidoMirror:
      config.kaleidoMirror?.enabled && config.kaleidoMirror.loop?.enabled
        ? { ...config.kaleidoMirror, rotation: (config.kaleidoMirror.rotation + speedOf(config.kaleidoMirror) * 65) % 360 }
        : config.kaleidoMirror,
    atmosphereFilter:
      config.atmosphereFilter?.enabled && config.atmosphereFilter.loop?.enabled
        ? {
            ...config.atmosphereFilter,
            intensity: Math.max(
              0.25,
              Math.min(
                1.35,
                config.atmosphereFilter.intensity *
                  (0.84 + 0.18 * Math.sin(speedOf(config.atmosphereFilter) * 2.6))
              )
            ),
            tintStrength: Math.max(
              0.2,
              config.atmosphereFilter.tintStrength *
                (0.86 + 0.16 * Math.cos(speedOf(config.atmosphereFilter) * 2.6))
            ),
          }
        : config.atmosphereFilter,
    perspectiveShadow:
      config.perspectiveShadow?.enabled && config.perspectiveShadow.loop?.enabled
        ? {
            ...config.perspectiveShadow,
            angle: config.perspectiveShadow.angle + Math.sin(speedOf(config.perspectiveShadow) * 2.2) * 10,
            length: Math.max(
              0.15,
              config.perspectiveShadow.length * (0.9 + 0.16 * Math.cos(speedOf(config.perspectiveShadow) * 2.2))
            ),
          }
        : config.perspectiveShadow,
  };
}

const scratchCanvasPool = new Map<string, HTMLCanvasElement>();

function getPooledCanvas(
  slotKey: string,
  w: number,
  h: number,
  clear = true
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null } {
  let c = scratchCanvasPool.get(slotKey);
  if (!c) {
    c = document.createElement('canvas');
    scratchCanvasPool.set(slotKey, c);
  }
  const safeW = Math.max(1, w);
  const safeH = Math.max(1, h);
  if (c.width !== safeW || c.height !== safeH) {
    c.width = safeW;
    c.height = safeH;
  }
  const ctx = c.getContext('2d');
  if (ctx && clear) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.clearRect(0, 0, safeW, safeH);
  }
  return { canvas: c, ctx };
}

function makeTintedSilhouette(
  src: HTMLCanvasElement,
  color: string,
  poolKey = 'sil_default'
): HTMLCanvasElement {
  const { canvas: c, ctx } = getPooledCanvas(poolKey, src.width, src.height, true);
  if (!ctx) return c;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-over';
  return c;
}

export function computeEffectsLoopCycleSec(config: LayerEffectsConfig): number {
  const speeds: number[] = [];
  (Object.keys(config) as (keyof LayerEffectsConfig)[]).forEach((k) => {
    const entry = config[k];
    if (entry?.enabled && entry?.loop?.enabled) {
      speeds.push(Math.max(0.15, entry.loop.speed ?? 1));
    }
  });
  if (speeds.length === 0) return 1.8;
  const baseSpeed = Math.max(0.25, Math.min(...speeds));
  return Math.max(0.65, Math.min(4.2, 1.8 / baseSpeed));
}

export function resolvePeriodicEffectsConfig(
  config: LayerEffectsConfig,
  phase01: number
): {
  config: LayerEffectsConfig;
  heatPhaseRad: number;
  kaiokenPhase01: number;
  rosePhase01: number;
  uiPhase01: number;
} {
  if (!hasAnyLoopingEffect(config)) {
    return { config, heatPhaseRad: 0, kaiokenPhase01: 0, rosePhase01: 0, uiPhase01: 0 };
  }
  const p = ((phase01 % 1) + 1) % 1;
  const speeds: number[] = [];
  (Object.keys(config) as (keyof LayerEffectsConfig)[]).forEach((k) => {
    const entry = config[k];
    if (entry?.enabled && entry?.loop?.enabled) {
      speeds.push(Math.max(0.15, entry.loop.speed ?? 1));
    }
  });
  const baseSpeed = Math.max(0.25, speeds.length > 0 ? Math.min(...speeds) : 1);
  const harmOf = (entry?: { loop?: EffectLoopConfig }) =>
    Math.max(1, Math.min(6, Math.round(Math.max(0.15, entry?.loop?.speed ?? 1) / baseSpeed)));
  const thetaOf = (entry?: { loop?: EffectLoopConfig }) =>
    p * Math.PI * 2 * harmOf(entry);

  let heatPhaseRad = 0;
  if (config.heatWave.enabled && config.heatWave.loop?.enabled) {
    heatPhaseRad = thetaOf(config.heatWave);
  }
  const kaiokenPhase01 =
    config.kaiokenAura?.enabled && config.kaiokenAura.loop?.enabled
      ? (p * harmOf(config.kaiokenAura)) % 1
      : 0;
  const rosePhase01 =
    config.roseFlameAura?.enabled && config.roseFlameAura.loop?.enabled
      ? (p * harmOf(config.roseFlameAura)) % 1
      : 0;
  const uiPhase01 =
    config.ultraInstinctAura?.enabled && config.ultraInstinctAura.loop?.enabled
      ? (p * harmOf(config.ultraInstinctAura)) % 1
      : 0;

  const resolved: LayerEffectsConfig = {
    outerGlow:
      config.outerGlow.enabled && config.outerGlow.loop?.enabled
        ? {
            ...config.outerGlow,
            radius: Math.max(4, config.outerGlow.radius * (0.78 + 0.34 * Math.sin(thetaOf(config.outerGlow)))),
            intensity: Math.max(0.2, config.outerGlow.intensity * (0.82 + 0.28 * Math.cos(thetaOf(config.outerGlow)))),
          }
        : config.outerGlow,
    innerGlow:
      config.innerGlow.enabled && config.innerGlow.loop?.enabled
        ? {
            ...config.innerGlow,
            radius: Math.max(3, config.innerGlow.radius * (0.75 + 0.35 * Math.sin(thetaOf(config.innerGlow)))),
            intensity: Math.max(0.15, config.innerGlow.intensity * (0.78 + 0.3 * Math.cos(thetaOf(config.innerGlow)))),
          }
        : config.innerGlow,
    dropShadow:
      config.dropShadow.enabled && config.dropShadow.loop?.enabled
        ? {
            ...config.dropShadow,
            offsetX: config.dropShadow.offsetX + Math.sin(thetaOf(config.dropShadow)) * 6,
            offsetY: config.dropShadow.offsetY + Math.cos(thetaOf(config.dropShadow)) * 4,
            blur: Math.max(2, config.dropShadow.blur * (0.85 + 0.25 * Math.sin(thetaOf(config.dropShadow)))),
          }
        : config.dropShadow,
    outline:
      config.outline.enabled && config.outline.loop?.enabled
        ? {
            ...config.outline,
            width: Math.max(1, config.outline.width * (0.78 + 0.32 * Math.sin(thetaOf(config.outline)))),
          }
        : config.outline,
    chromatic:
      config.chromatic.enabled && config.chromatic.loop?.enabled
        ? {
            ...config.chromatic,
            shift: Math.max(1, config.chromatic.shift * (0.35 + 0.85 * Math.abs(Math.sin(thetaOf(config.chromatic))))),
          }
        : config.chromatic,
    bloom:
      config.bloom.enabled && config.bloom.loop?.enabled
        ? {
            ...config.bloom,
            radius: Math.max(2, config.bloom.radius * (0.8 + 0.3 * Math.sin(thetaOf(config.bloom)))),
            intensity: Math.max(0.15, config.bloom.intensity * (0.75 + 0.35 * Math.sin(thetaOf(config.bloom) + 0.7))),
          }
        : config.bloom,
    blur:
      config.blur.enabled && config.blur.loop?.enabled
        ? {
            ...config.blur,
            radius: Math.max(1, config.blur.radius * (0.45 + 0.65 * (0.5 + 0.5 * Math.sin(thetaOf(config.blur))))),
          }
        : config.blur,
    pixelate:
      config.pixelate.enabled && config.pixelate.loop?.enabled
        ? {
            ...config.pixelate,
            size: Math.max(2, Math.round(config.pixelate.size * (0.55 + 0.6 * (0.5 + 0.5 * Math.sin(thetaOf(config.pixelate)))))),
          }
        : config.pixelate,
    electricAura:
      config.electricAura.enabled && config.electricAura.loop?.enabled
        ? {
            ...config.electricAura,
            seed: config.electricAura.seed + Math.floor(p * 10 * harmOf(config.electricAura)),
            light: Math.max(0.3, config.electricAura.light * (0.85 + 0.28 * Math.sin(thetaOf(config.electricAura) * 2))),
            magnitude: Math.max(6, config.electricAura.magnitude * (0.9 + 0.18 * Math.cos(thetaOf(config.electricAura)))),
          }
        : config.electricAura,
    fireAura:
      config.fireAura.enabled && config.fireAura.loop?.enabled
        ? {
            ...config.fireAura,
            seed: config.fireAura.seed + Math.floor(p * 8 * harmOf(config.fireAura)),
            height: Math.max(8, config.fireAura.height * (0.86 + 0.22 * Math.sin(thetaOf(config.fireAura)))),
            intensity: Math.max(0.35, config.fireAura.intensity * (0.88 + 0.2 * Math.cos(thetaOf(config.fireAura)))),
          }
        : config.fireAura,
    halftone:
      config.halftone.enabled && config.halftone.loop?.enabled
        ? {
            ...config.halftone,
            angle: (config.halftone.angle + p * 360 * harmOf(config.halftone)) % 360,
          }
        : config.halftone,
    posterize:
      config.posterize.enabled && config.posterize.loop?.enabled
        ? {
            ...config.posterize,
            saturation: Math.max(0.4, config.posterize.saturation * (0.85 + 0.25 * Math.sin(thetaOf(config.posterize)))),
            contrast: Math.max(0.6, config.posterize.contrast * (0.9 + 0.2 * Math.cos(thetaOf(config.posterize)))),
          }
        : config.posterize,
    duotone:
      config.duotone.enabled && config.duotone.loop?.enabled
        ? {
            ...config.duotone,
            intensity: Math.max(0.15, Math.min(1, config.duotone.intensity * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(thetaOf(config.duotone)))))),
          }
        : config.duotone,
    glitchScan:
      config.glitchScan.enabled && config.glitchScan.loop?.enabled
        ? {
            ...config.glitchScan,
            seed: config.glitchScan.seed + Math.floor(p * 8 * harmOf(config.glitchScan)),
            intensity: Math.max(0.2, config.glitchScan.intensity * (0.75 + 0.45 * Math.abs(Math.sin(thetaOf(config.glitchScan))))),
          }
        : config.glitchScan,
    motionBlur:
      config.motionBlur.enabled && config.motionBlur.loop?.enabled
        ? {
            ...config.motionBlur,
            angle: (config.motionBlur.angle + p * 360 * harmOf(config.motionBlur)) % 360,
            distance: Math.max(4, config.motionBlur.distance * (0.65 + 0.45 * Math.abs(Math.sin(thetaOf(config.motionBlur))))),
          }
        : config.motionBlur,
    radialSpeed:
      config.radialSpeed.enabled && config.radialSpeed.loop?.enabled
        ? {
            ...config.radialSpeed,
            radius: Math.max(6, config.radialSpeed.radius * (0.7 + 0.4 * (0.5 + 0.5 * Math.sin(thetaOf(config.radialSpeed))))),
            intensity: Math.max(0.2, config.radialSpeed.intensity * (0.75 + 0.35 * Math.cos(thetaOf(config.radialSpeed)))),
          }
        : config.radialSpeed,
    bevelEmboss:
      config.bevelEmboss.enabled && config.bevelEmboss.loop?.enabled
        ? {
            ...config.bevelEmboss,
            angle: (config.bevelEmboss.angle + p * 360 * harmOf(config.bevelEmboss)) % 360,
          }
        : config.bevelEmboss,
    sketchContour:
      config.sketchContour.enabled && config.sketchContour.loop?.enabled
        ? {
            ...config.sketchContour,
            edgeStrength: Math.max(0.4, config.sketchContour.edgeStrength * (0.8 + 0.35 * Math.sin(thetaOf(config.sketchContour)))),
          }
        : config.sketchContour,
    crtRetro:
      config.crtRetro.enabled && config.crtRetro.loop?.enabled
        ? {
            ...config.crtRetro,
            seed: config.crtRetro.seed + Math.floor(p * 10 * harmOf(config.crtRetro)),
            phosphorGlow: Math.max(0.1, config.crtRetro.phosphorGlow * (0.8 + 0.3 * Math.sin(thetaOf(config.crtRetro)))),
          }
        : config.crtRetro,
    starSparkle:
      config.starSparkle.enabled && config.starSparkle.loop?.enabled
        ? {
            ...config.starSparkle,
            seed: config.starSparkle.seed + Math.floor(p * 6 * harmOf(config.starSparkle)),
            brightness: Math.max(0.35, config.starSparkle.brightness * (0.75 + 0.4 * Math.sin(thetaOf(config.starSparkle)))),
          }
        : config.starSparkle,
    vortexSwirl:
      config.vortexSwirl.enabled && config.vortexSwirl.loop?.enabled
        ? {
            ...config.vortexSwirl,
            angle: config.vortexSwirl.angle * Math.sin(thetaOf(config.vortexSwirl)),
          }
        : config.vortexSwirl,
    waveDistort:
      config.waveDistort.enabled && config.waveDistort.loop?.enabled
        ? {
            ...config.waveDistort,
            phase: (config.waveDistort.phase + p * 360 * harmOf(config.waveDistort)) % 360,
          }
        : config.waveDistort,
    heatWave:
      config.heatWave.enabled && config.heatWave.loop?.enabled
        ? {
            ...config.heatWave,
            intensity: Math.max(2, config.heatWave.intensity * (0.85 + 0.25 * Math.sin(thetaOf(config.heatWave)))),
          }
        : config.heatWave,
    frostedGlass:
      config.frostedGlass.enabled && config.frostedGlass.loop?.enabled
        ? {
            ...config.frostedGlass,
            seed: config.frostedGlass.seed + Math.floor(p * 6 * harmOf(config.frostedGlass)),
          }
        : config.frostedGlass,
    gradientOverlay:
      config.gradientOverlay.enabled && config.gradientOverlay.loop?.enabled
        ? {
            ...config.gradientOverlay,
            angle: (config.gradientOverlay.angle + p * 360 * harmOf(config.gradientOverlay)) % 360,
          }
        : config.gradientOverlay,
    kaiokenAura:
      config.kaiokenAura?.enabled && config.kaiokenAura.loop?.enabled
        ? {
            ...config.kaiokenAura,
            spread: Math.max(12, config.kaiokenAura.spread * (0.9 + 0.16 * Math.sin(thetaOf(config.kaiokenAura)))),
            intensity: Math.max(0.4, config.kaiokenAura.intensity * (0.9 + 0.16 * Math.cos(thetaOf(config.kaiokenAura)))),
          }
        : config.kaiokenAura,
    roseFlameAura:
      config.roseFlameAura?.enabled && config.roseFlameAura.loop?.enabled
        ? {
            ...config.roseFlameAura,
            height: Math.max(14, config.roseFlameAura.height * (0.92 + 0.14 * Math.sin(thetaOf(config.roseFlameAura)))),
            intensity: Math.max(0.4, config.roseFlameAura.intensity * (0.92 + 0.14 * Math.cos(thetaOf(config.roseFlameAura)))),
          }
        : config.roseFlameAura,
    ultraInstinctAura:
      config.ultraInstinctAura?.enabled && config.ultraInstinctAura.loop?.enabled
        ? {
            ...config.ultraInstinctAura,
            spread: Math.max(14, config.ultraInstinctAura.spread * (0.9 + 0.15 * Math.sin(thetaOf(config.ultraInstinctAura)))),
            intensity: Math.max(0.4, config.ultraInstinctAura.intensity * (0.9 + 0.18 * Math.cos(thetaOf(config.ultraInstinctAura)))),
          }
        : config.ultraInstinctAura,
    glitchRgbBlocks:
      config.glitchRgbBlocks?.enabled && config.glitchRgbBlocks.loop?.enabled
        ? { ...config.glitchRgbBlocks, seed: config.glitchRgbBlocks.seed + Math.floor(p * 10 * harmOf(config.glitchRgbBlocks)) }
        : config.glitchRgbBlocks,
    prismRefraction:
      config.prismRefraction?.enabled && config.prismRefraction.loop?.enabled
        ? {
            ...config.prismRefraction,
            angle: (config.prismRefraction.angle + p * 360 * harmOf(config.prismRefraction)) % 360,
            spread: Math.max(4, config.prismRefraction.spread * (0.78 + 0.35 * Math.sin(thetaOf(config.prismRefraction)))),
          }
        : config.prismRefraction,
    mirrorEcho:
      config.mirrorEcho?.enabled && config.mirrorEcho.loop?.enabled
        ? {
            ...config.mirrorEcho,
            offsetX: config.mirrorEcho.offsetX * (0.65 + 0.55 * Math.sin(thetaOf(config.mirrorEcho))),
            offsetY: config.mirrorEcho.offsetY * (0.65 + 0.55 * Math.cos(thetaOf(config.mirrorEcho))),
          }
        : config.mirrorEcho,
    neonEdgeTrace:
      config.neonEdgeTrace?.enabled && config.neonEdgeTrace.loop?.enabled
        ? {
            ...config.neonEdgeTrace,
            glow: Math.max(0.25, config.neonEdgeTrace.glow * (0.75 + 0.35 * Math.sin(thetaOf(config.neonEdgeTrace)))),
          }
        : config.neonEdgeTrace,
    vignetteDramatic:
      config.vignetteDramatic?.enabled && config.vignetteDramatic.loop?.enabled
        ? {
            ...config.vignetteDramatic,
            intensity: Math.max(0.2, config.vignetteDramatic.intensity * (0.8 + 0.25 * Math.sin(thetaOf(config.vignetteDramatic)))),
          }
        : config.vignetteDramatic,
    filmGrainCinema:
      config.filmGrainCinema?.enabled && config.filmGrainCinema.loop?.enabled
        ? { ...config.filmGrainCinema, seed: config.filmGrainCinema.seed + Math.floor(p * 12 * harmOf(config.filmGrainCinema)) }
        : config.filmGrainCinema,
    sepiaVintage: config.sepiaVintage,
    thermalVision:
      config.thermalVision?.enabled && config.thermalVision.loop?.enabled
        ? { ...config.thermalVision, shift: (config.thermalVision.shift + p * 360 * harmOf(config.thermalVision)) % 360 }
        : config.thermalVision,
    negativeInvert:
      config.negativeInvert?.enabled && config.negativeInvert.loop?.enabled
        ? {
            ...config.negativeInvert,
            intensity: Math.max(0.2, config.negativeInvert.intensity * (0.5 + 0.5 * Math.sin(thetaOf(config.negativeInvert)))),
          }
        : config.negativeInvert,
    rainStreaks:
      config.rainStreaks?.enabled && config.rainStreaks.loop?.enabled
        ? { ...config.rainStreaks, seed: config.rainStreaks.seed + Math.floor(p * 12 * harmOf(config.rainStreaks)) }
        : config.rainStreaks,
    snowfallSoft:
      config.snowfallSoft?.enabled && config.snowfallSoft.loop?.enabled
        ? { ...config.snowfallSoft, seed: config.snowfallSoft.seed + Math.floor(p * 8 * harmOf(config.snowfallSoft)) }
        : config.snowfallSoft,
    godRays:
      config.godRays?.enabled && config.godRays.loop?.enabled
        ? {
            ...config.godRays,
            angle: (config.godRays.angle + Math.sin(thetaOf(config.godRays)) * 18 + 360) % 360,
            intensity: Math.max(0.2, config.godRays.intensity * (0.8 + 0.28 * Math.cos(thetaOf(config.godRays)))),
          }
        : config.godRays,
    watercolorEdge:
      config.watercolorEdge?.enabled && config.watercolorEdge.loop?.enabled
        ? { ...config.watercolorEdge, seed: config.watercolorEdge.seed + Math.floor(p * 6 * harmOf(config.watercolorEdge)) }
        : config.watercolorEdge,
    goldFoil:
      config.goldFoil?.enabled && config.goldFoil.loop?.enabled
        ? { ...config.goldFoil, shine: Math.max(0.3, config.goldFoil.shine * (0.75 + 0.35 * Math.sin(thetaOf(config.goldFoil)))) }
        : config.goldFoil,
    kaleidoMirror:
      config.kaleidoMirror?.enabled && config.kaleidoMirror.loop?.enabled
        ? { ...config.kaleidoMirror, rotation: (config.kaleidoMirror.rotation + p * 360 * harmOf(config.kaleidoMirror)) % 360 }
        : config.kaleidoMirror,
    atmosphereFilter:
      config.atmosphereFilter?.enabled && config.atmosphereFilter.loop?.enabled
        ? {
            ...config.atmosphereFilter,
            intensity: Math.max(
              0.25,
              Math.min(
                1.35,
                config.atmosphereFilter.intensity * (0.84 + 0.18 * Math.sin(thetaOf(config.atmosphereFilter)))
              )
            ),
            tintStrength: Math.max(
              0.2,
              config.atmosphereFilter.tintStrength * (0.86 + 0.16 * Math.cos(thetaOf(config.atmosphereFilter)))
            ),
          }
        : config.atmosphereFilter,
    perspectiveShadow:
      config.perspectiveShadow?.enabled && config.perspectiveShadow.loop?.enabled
        ? {
            ...config.perspectiveShadow,
            angle: config.perspectiveShadow.angle + Math.sin(thetaOf(config.perspectiveShadow)) * 10,
            length: Math.max(
              0.15,
              config.perspectiveShadow.length * (0.9 + 0.16 * Math.cos(thetaOf(config.perspectiveShadow)))
            ),
          }
        : config.perspectiveShadow,
  };

  return { config: resolved, heatPhaseRad, kaiokenPhase01, rosePhase01, uiPhase01 };
}

function boxBlurRgba(imgData: ImageData, radius: number): ImageData {
  const r = Math.max(1, Math.min(28, Math.round(radius)));
  const w = imgData.width;
  const h = imgData.height;
  const src = imgData.data;
  const tmp = new Uint8ClampedArray(src.length);
  const dst = new Uint8ClampedArray(src.length);
  const diam = r * 2 + 1;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sa = 0;
    for (let dx = -r; dx <= r; dx++) {
      const cx = Math.max(0, Math.min(w - 1, dx));
      const o = (row + cx) * 4;
      sr += src[o];
      sg += src[o + 1];
      sb += src[o + 2];
      sa += src[o + 3];
    }
    for (let x = 0; x < w; x++) {
      const out = (row + x) * 4;
      tmp[out] = sr / diam;
      tmp[out + 1] = sg / diam;
      tmp[out + 2] = sb / diam;
      tmp[out + 3] = sa / diam;
      const remX = Math.max(0, x - r);
      const addX = Math.min(w - 1, x + r + 1);
      const oRem = (row + remX) * 4;
      const oAdd = (row + addX) * 4;
      sr += src[oAdd] - src[oRem];
      sg += src[oAdd + 1] - src[oRem + 1];
      sb += src[oAdd + 2] - src[oRem + 2];
      sa += src[oAdd + 3] - src[oRem + 3];
    }
  }

  for (let x = 0; x < w; x++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sa = 0;
    for (let dy = -r; dy <= r; dy++) {
      const cy = Math.max(0, Math.min(h - 1, dy));
      const o = (cy * w + x) * 4;
      sr += tmp[o];
      sg += tmp[o + 1];
      sb += tmp[o + 2];
      sa += tmp[o + 3];
    }
    for (let y = 0; y < h; y++) {
      const out = (y * w + x) * 4;
      dst[out] = sr / diam;
      dst[out + 1] = sg / diam;
      dst[out + 2] = sb / diam;
      dst[out + 3] = sa / diam;
      const remY = Math.max(0, y - r);
      const addY = Math.min(h - 1, y + r + 1);
      const oRem = (remY * w + x) * 4;
      const oAdd = (addY * w + x) * 4;
      sr += tmp[oAdd] - tmp[oRem];
      sg += tmp[oAdd + 1] - tmp[oRem + 1];
      sb += tmp[oAdd + 2] - tmp[oRem + 2];
      sa += tmp[oAdd + 3] - tmp[oRem + 3];
    }
  }

  return new ImageData(dst, w, h);
}

function gaussianBlurRgba(imgData: ImageData, radius: number): ImageData {
  const r = Math.max(0.6, Math.min(28, radius));
  const r1 = Math.max(1, Math.round(r * 0.44));
  const r2 = Math.max(1, Math.round(r * 0.52));
  const r3 = Math.max(1, Math.round(r * 0.58));
  return boxBlurRgba(boxBlurRgba(boxBlurRgba(imgData, r1), r2), r3);
}

export function createEffectsSession(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  selection: SelectionState | null,
  initialConfig?: LayerEffectsConfig,
  strictLayerOnly = false
): EffectsSession | null {
  const captured = captureLayerArtwork(
    project,
    frameIndex,
    preferredLayerId,
    selection,
    strictLayerOnly
  );
  if (!captured) return null;

  const mergedCfg = mergeEffectsConfig(initialConfig);
  const pad = computeRequiredPaddingForPerspective(
    captured.bounds.width,
    captured.bounds.height,
    mergedCfg.perspectiveShadow,
    EFFECT_PADDING
  );
  const pw = captured.bounds.width + pad * 2;
  const ph = captured.bounds.height + pad * 2;

  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = pw;
  outputCanvas.height = ph;
  const outputCtx = outputCanvas.getContext('2d');
  if (!outputCtx) return null;

  const session: EffectsSession = {
    layerId: captured.layerId,
    bounds: captured.bounds,
    paddedBounds: {
      x: captured.bounds.x - pad,
      y: captured.bounds.y - pad,
      width: pw,
      height: ph,
    },
    sourceCanvas: captured.canvas,
    outputCanvas,
    outputCtx,
    hadSelection: captured.hadSelection,
    selection,
    config: mergedCfg,
  };

  renderEffectsPreview(session);
  return session;
}

function ensureSessionPadding(session: EffectsSession): number {
  const reqPad = computeRequiredPaddingForPerspective(
    session.sourceCanvas.width,
    session.sourceCanvas.height,
    session.config.perspectiveShadow,
    EFFECT_PADDING
  );
  const targetW = session.sourceCanvas.width + reqPad * 2;
  const targetH = session.sourceCanvas.height + reqPad * 2;
  if (session.outputCanvas.width !== targetW || session.outputCanvas.height !== targetH) {
    session.outputCanvas.width = targetW;
    session.outputCanvas.height = targetH;
    session.paddedBounds = {
      x: session.bounds.x - reqPad,
      y: session.bounds.y - reqPad,
      width: targetW,
      height: targetH,
    };
  }
  return reqPad;
}

function mulberry32(seed: number): () => number {
  let a = (Math.floor(seed) || 1) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function extractSilhouetteContour(src: HTMLCanvasElement): ContourPt[] {
  const w = src.width;
  const h = src.height;
  const ctx = src.getContext('2d');
  if (!ctx || w < 3 || h < 3) return [];
  const data = ctx.getImageData(0, 0, w, h).data;
  const alphaAt = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return data[(y * w + x) * 4 + 3];
  };

  const raw: ContourPt[] = [];
  const step = w * h > 360000 ? 2 : 1;

  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (alphaAt(x, y) <= 8) continue;
      const aL = alphaAt(x - step, y);
      const aR = alphaAt(x + step, y);
      const aU = alphaAt(x, y - step);
      const aD = alphaAt(x, y + step);
      if (aL <= 8 || aR <= 8 || aU <= 8 || aD <= 8) {
        let nx = 0;
        let ny = 0;
        for (let oy = -2; oy <= 2; oy++) {
          for (let ox = -2; ox <= 2; ox++) {
            if (ox === 0 && oy === 0) continue;
            const inv = (255 - alphaAt(x + ox * step, y + oy * step)) / 255;
            nx += ox * inv;
            ny += oy * inv;
          }
        }
        const nLen = Math.hypot(nx, ny) || 1;
        raw.push({ x, y, nx: nx / nLen, ny: ny / nLen });
      }
    }
  }

  if (raw.length <= 220) return raw;
  const stride = Math.max(1, Math.floor(raw.length / 220));
  const sampled: ContourPt[] = [];
  for (let i = 0; i < raw.length; i += stride) {
    sampled.push(raw[i]);
  }
  return sampled;
}

function subdivideLightningSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  disp: number,
  depth: number,
  rand: () => number,
  out: { x: number; y: number }[]
) {
  if (depth <= 0) {
    out.push({ x: x2, y: y2 });
    return;
  }
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  const offset = (rand() - 0.5) * 2 * disp;
  const nx = mx + px * offset;
  const ny = my + py * offset;
  subdivideLightningSegment(x1, y1, nx, ny, disp * 0.54, depth - 1, rand, out);
  subdivideLightningSegment(nx, ny, x2, y2, disp * 0.54, depth - 1, rand, out);
}

function buildElectricBolts(
  contour: ContourPt[],
  pad: number,
  cfg: LayerEffectsConfig['electricAura']
): { x: number; y: number }[][] {
  if (contour.length < 4) return [];
  const rand = mulberry32(cfg.seed * 7919 + 13);
  const bolts: { x: number; y: number }[][] = [];
  const mag = Math.max(4, cfg.magnitude);
  const distScale = Math.max(0.1, cfg.distortion);
  const count = Math.max(4, Math.round(cfg.density));

  // 1) Tangential crackling arcs hugging & jumping along the character border
  for (let i = 0; i < count; i++) {
    const idxA = Math.floor(rand() * contour.length);
    const pA = contour[idxA];

    // Find nearby contour point within arc range
    let bestB: ContourPt | null = null;
    const minDist = Math.max(14, mag * 0.7);
    const maxDist = Math.max(42, mag * 3.2);
    for (let attempt = 0; attempt < 12; attempt++) {
      const cand = contour[Math.floor(rand() * contour.length)];
      const d = Math.hypot(cand.x - pA.x, cand.y - pA.y);
      if (d >= minDist && d <= maxDist) {
        bestB = cand;
        break;
      }
    }
    if (!bestB) continue;

    const avgNx = pA.nx + bestB.nx;
    const avgNy = pA.ny + bestB.ny;
    const nLen = Math.hypot(avgNx, avgNy) || 1;
    const lift = mag * (0.28 + 0.65 * rand());
    const startX = pad + pA.x + pA.nx * (mag * 0.14);
    const startY = pad + pA.y + pA.ny * (mag * 0.14);
    const endX = pad + bestB.x + bestB.nx * (mag * 0.14);
    const endY = pad + bestB.y + bestB.ny * (mag * 0.14);
    const midX = (startX + endX) / 2 + (avgNx / nLen) * lift;
    const midY = (startY + endY) / 2 + (avgNy / nLen) * lift;

    const disp = mag * 0.34 * distScale;
    const poly: { x: number; y: number }[] = [{ x: startX, y: startY }];
    subdivideLightningSegment(startX, startY, midX, midY, disp, 3, rand, poly);
    subdivideLightningSegment(midX, midY, endX, endY, disp, 3, rand, poly);
    bolts.push(poly);
  }

  // 2) Outward discharge tendrils / energy spikes with branches
  const tendrilCount = Math.max(3, Math.round(count * 0.8));
  for (let i = 0; i < tendrilCount; i++) {
    const p = contour[Math.floor(rand() * contour.length)];
    const baseAng = Math.atan2(p.ny, p.nx);
    const jitterAng = baseAng + (rand() - 0.5) * 0.75 * distScale;
    const reach = mag * (0.55 + 0.95 * rand());
    const sx = pad + p.x + p.nx * 2;
    const sy = pad + p.y + p.ny * 2;
    const ex = sx + Math.cos(jitterAng) * reach;
    const ey = sy + Math.sin(jitterAng) * reach;

    const disp = mag * 0.3 * distScale;
    const poly: { x: number; y: number }[] = [{ x: sx, y: sy }];
    subdivideLightningSegment(sx, sy, ex, ey, disp, 3, rand, poly);
    bolts.push(poly);

    // Optional small fork branch from midpoint
    if (rand() < 0.65 && poly.length > 3) {
      const forkOrigin = poly[Math.floor(poly.length * (0.35 + rand() * 0.35))];
      const forkAng = jitterAng + (rand() > 0.5 ? 1 : -1) * (0.45 + rand() * 0.45);
      const forkLen = reach * (0.35 + rand() * 0.3);
      const fx = forkOrigin.x + Math.cos(forkAng) * forkLen;
      const fy = forkOrigin.y + Math.sin(forkAng) * forkLen;
      const forkPoly: { x: number; y: number }[] = [{ x: forkOrigin.x, y: forkOrigin.y }];
      subdivideLightningSegment(forkOrigin.x, forkOrigin.y, fx, fy, disp * 0.65, 2, rand, forkPoly);
      bolts.push(forkPoly);
    }
  }

  return bolts;
}

function applyWaveDistortBilinear(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  amp: number,
  freq: number,
  phaseRad: number,
  axis: 'horizontal' | 'vertical' | 'both'
) {
  const srcImg = ctx.getImageData(0, 0, w, h);
  const dstImg = ctx.createImageData(w, h);
  const s = srcImg.data;
  const d = dstImg.data;
  const doX = axis === 'horizontal' || axis === 'both';
  const doY = axis === 'vertical' || axis === 'both';
  const twoPiFreq = Math.PI * 2 * freq;
  const invW = 1 / Math.max(1, w);
  const invH = 1 / Math.max(1, h);

  const rowOx = new Float32Array(h);
  if (doX) {
    for (let y = 0; y < h; y++) {
      rowOx[y] = Math.sin(y * invH * twoPiFreq + phaseRad) * amp;
    }
  }
  const colOy = new Float32Array(w);
  if (doY) {
    for (let x = 0; x < w; x++) {
      colOy[x] = Math.cos(x * invW * twoPiFreq + phaseRad) * amp;
    }
  }

  const maxX = w - 1;
  const maxY = h - 1;

  for (let y = 0; y < h; y++) {
    const ox = rowOx[y];
    const rowOut = y * w;
    for (let x = 0; x < w; x++) {
      const sxRaw = x + ox;
      const syRaw = y + colOy[x];
      if (sxRaw <= -1 || sxRaw >= w || syRaw <= -1 || syRaw >= h) continue;

      const x0 = Math.floor(sxRaw);
      const y0 = Math.floor(syRaw);
      const fx = sxRaw - x0;
      const fy = syRaw - y0;
      const fx1 = 1 - fx;
      const fy1 = 1 - fy;

      const x1 = x0 + 1;
      const y1 = y0 + 1;

      const inX0 = x0 >= 0 && x0 <= maxX;
      const inX1 = x1 >= 0 && x1 <= maxX;
      const inY0 = y0 >= 0 && y0 <= maxY;
      const inY1 = y1 >= 0 && y1 <= maxY;

      const row0 = y0 * w;
      const row1 = y1 * w;

      const i00 = inX0 && inY0 ? (row0 + x0) * 4 : -1;
      const i10 = inX1 && inY0 ? (row0 + x1) * 4 : -1;
      const i01 = inX0 && inY1 ? (row1 + x0) * 4 : -1;
      const i11 = inX1 && inY1 ? (row1 + x1) * 4 : -1;

      const a00 = i00 >= 0 ? s[i00 + 3] : 0;
      const a10 = i10 >= 0 ? s[i10 + 3] : 0;
      const a01 = i01 >= 0 ? s[i01 + 3] : 0;
      const a11 = i11 >= 0 ? s[i11 + 3] : 0;

      if ((a00 | a10 | a01 | a11) === 0) continue;

      const wa00 = a00 * (fx1 * fy1);
      const wa10 = a10 * (fx * fy1);
      const wa01 = a01 * (fx1 * fy);
      const wa11 = a11 * (fx * fy);
      const outA = wa00 + wa10 + wa01 + wa11;
      if (outA <= 0.5) continue;

      const invA = 1 / outA;
      const outIdx = (rowOut + x) * 4;
      d[outIdx] =
        ((i00 >= 0 ? s[i00] * wa00 : 0) +
          (i10 >= 0 ? s[i10] * wa10 : 0) +
          (i01 >= 0 ? s[i01] * wa01 : 0) +
          (i11 >= 0 ? s[i11] * wa11 : 0)) *
        invA;
      d[outIdx + 1] =
        ((i00 >= 0 ? s[i00 + 1] * wa00 : 0) +
          (i10 >= 0 ? s[i10 + 1] * wa10 : 0) +
          (i01 >= 0 ? s[i01 + 1] * wa01 : 0) +
          (i11 >= 0 ? s[i11 + 1] * wa11 : 0)) *
        invA;
      d[outIdx + 2] =
        ((i00 >= 0 ? s[i00 + 2] * wa00 : 0) +
          (i10 >= 0 ? s[i10 + 2] * wa10 : 0) +
          (i01 >= 0 ? s[i01 + 2] * wa01 : 0) +
          (i11 >= 0 ? s[i11 + 2] * wa11 : 0)) *
        invA;
      d[outIdx + 3] = outA;
    }
  }
  ctx.putImageData(dstImg, 0, 0);
}

function applyHeatWaveBilinear(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  intensity: number,
  freq: number,
  turb: number,
  seed: number,
  heatPhaseRad = 0
) {
  const srcImg = ctx.getImageData(0, 0, w, h);
  const dstImg = ctx.createImageData(w, h);
  const s = srcImg.data;
  const d = dstImg.data;
  const invW = 1 / Math.max(1, w);
  const invH = 1 / Math.max(1, h);

  // Precompute 1D trig tables so inner pixel loop needs zero Math.sin/cos calls
  const sinX1 = new Float32Array(w);
  const cosX1 = new Float32Array(w);
  const sinX2 = new Float32Array(w);
  const cosX2 = new Float32Array(w);
  const sinXT1 = new Float32Array(w);
  const cosXT1 = new Float32Array(w);
  const sinXT2 = new Float32Array(w);
  const cosXT2 = new Float32Array(w);

  const freq10 = freq * 10;
  const seed13 = seed * 1.3;
  const seed25 = seed * 2.5;
  for (let x = 0; x < w; x++) {
    const nx = x * invW;
    const a1 = nx * 6;
    const a2 = nx * freq10 + seed13 + heatPhaseRad;
    const t1 = nx * 20;
    const t2 = nx * 18 + seed25 + heatPhaseRad * 2;
    sinX1[x] = Math.sin(a1);
    cosX1[x] = Math.cos(a1);
    sinX2[x] = Math.sin(a2);
    cosX2[x] = Math.cos(a2);
    sinXT1[x] = Math.sin(t1);
    cosXT1[x] = Math.cos(t1);
    sinXT2[x] = Math.sin(t2);
    cosXT2[x] = Math.cos(t2);
  }

  const riseTable = new Float32Array(h);
  const sinY1 = new Float32Array(h);
  const cosY1 = new Float32Array(h);
  const sinY2 = new Float32Array(h);
  const cosY2 = new Float32Array(h);
  const sinYT1 = new Float32Array(h);
  const cosYT1 = new Float32Array(h);
  const sinYT2 = new Float32Array(h);
  const cosYT2 = new Float32Array(h);

  const freq14 = freq * 14;
  const seed20 = seed * 2;
  for (let y = 0; y < h; y++) {
    const ny = y * invH;
    riseTable[y] = Math.pow(Math.max(0, 1 - ny), 0.75) * intensity;
    const b1 = ny * freq14 + seed - heatPhaseRad;
    const b2 = ny * 8;
    const u1 = ny * 20 + seed20 - heatPhaseRad * 2;
    const u2 = ny * 22;
    sinY1[y] = Math.sin(b1);
    cosY1[y] = Math.cos(b1);
    sinY2[y] = Math.sin(b2);
    cosY2[y] = Math.cos(b2);
    sinYT1[y] = Math.sin(u1);
    cosYT1[y] = Math.cos(u1);
    sinYT2[y] = Math.sin(u2);
    cosYT2[y] = Math.cos(u2);
  }

  const maxX = w - 1;
  const maxY = h - 1;
  const turb2 = turb * 2;

  for (let y = 0; y < h; y++) {
    const rise = riseTable[y];
    const riseX = rise * 0.5;
    const riseY = rise * 0.8;
    const sY1 = sinY1[y];
    const cY1 = cosY1[y];
    const sY2 = sinY2[y];
    const cY2 = cosY2[y];
    const sYT1 = sinYT1[y];
    const cYT1 = cosYT1[y];
    const sYT2 = sinYT2[y];
    const cYT2 = cosYT2[y];
    const rowOut = y * w;

    for (let x = 0; x < w; x++) {
      const sh1 = sY1 * cosX1[x] + cY1 * sinX1[x];
      const sh2 = cosX2[x] * cY2 + sinX2[x] * sY2;
      const turbX = turb2 * (sYT1 * cosXT1[x] + cYT1 * sinXT1[x]);
      const turbY = turb2 * (cosXT2[x] * cYT2 + sinXT2[x] * sYT2);

      const sxRaw = x + (sh1 * 1.2 + turbX) * riseX;
      const syRaw = y + (sh2 * 1.5 + turbY) * riseY;
      if (sxRaw <= -1 || sxRaw >= w || syRaw <= -1 || syRaw >= h) continue;

      const x0 = Math.floor(sxRaw);
      const y0 = Math.floor(syRaw);
      const fx = sxRaw - x0;
      const fy = syRaw - y0;
      const fx1 = 1 - fx;
      const fy1 = 1 - fy;

      const x1 = x0 + 1;
      const y1 = y0 + 1;

      const inX0 = x0 >= 0 && x0 <= maxX;
      const inX1 = x1 >= 0 && x1 <= maxX;
      const inY0 = y0 >= 0 && y0 <= maxY;
      const inY1 = y1 >= 0 && y1 <= maxY;

      const row0 = y0 * w;
      const row1 = y1 * w;

      const i00 = inX0 && inY0 ? (row0 + x0) * 4 : -1;
      const i10 = inX1 && inY0 ? (row0 + x1) * 4 : -1;
      const i01 = inX0 && inY1 ? (row1 + x0) * 4 : -1;
      const i11 = inX1 && inY1 ? (row1 + x1) * 4 : -1;

      const a00 = i00 >= 0 ? s[i00 + 3] : 0;
      const a10 = i10 >= 0 ? s[i10 + 3] : 0;
      const a01 = i01 >= 0 ? s[i01 + 3] : 0;
      const a11 = i11 >= 0 ? s[i11 + 3] : 0;

      if ((a00 | a10 | a01 | a11) === 0) continue;

      const wa00 = a00 * (fx1 * fy1);
      const wa10 = a10 * (fx * fy1);
      const wa01 = a01 * (fx1 * fy);
      const wa11 = a11 * (fx * fy);
      const outA = wa00 + wa10 + wa01 + wa11;
      if (outA <= 0.5) continue;

      const invA = 1 / outA;
      const outIdx = (rowOut + x) * 4;
      d[outIdx] =
        ((i00 >= 0 ? s[i00] * wa00 : 0) +
          (i10 >= 0 ? s[i10] * wa10 : 0) +
          (i01 >= 0 ? s[i01] * wa01 : 0) +
          (i11 >= 0 ? s[i11] * wa11 : 0)) *
        invA;
      d[outIdx + 1] =
        ((i00 >= 0 ? s[i00 + 1] * wa00 : 0) +
          (i10 >= 0 ? s[i10 + 1] * wa10 : 0) +
          (i01 >= 0 ? s[i01 + 1] * wa01 : 0) +
          (i11 >= 0 ? s[i11 + 1] * wa11 : 0)) *
        invA;
      d[outIdx + 2] =
        ((i00 >= 0 ? s[i00 + 2] * wa00 : 0) +
          (i10 >= 0 ? s[i10 + 2] * wa10 : 0) +
          (i01 >= 0 ? s[i01 + 2] * wa01 : 0) +
          (i11 >= 0 ? s[i11 + 2] * wa11 : 0)) *
        invA;
      d[outIdx + 3] = outA;
    }
  }
  ctx.putImageData(dstImg, 0, 0);
}

function applyVortexSwirlBilinear(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  maxAng: number,
  radRatio: number,
  cxRatio: number,
  cyRatio: number
) {
  const srcImg = ctx.getImageData(0, 0, w, h);
  const dstImg = ctx.createImageData(w, h);
  const s = srcImg.data;
  const d = dstImg.data;
  const cx = w * cxRatio;
  const cy = h * cyRatio;
  const maxR = Math.max(12, Math.hypot(w, h) * 0.5 * radRatio);
  const maxR2 = maxR * maxR;
  const invMaxR = 1 / maxR;
  const maxX = w - 1;
  const maxY = h - 1;

  for (let y = 0; y < h; y++) {
    const dy = y - cy;
    const dy2 = dy * dy;
    const rowOut = y * w;
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dist2 = dx * dx + dy2;
      const outIdx = (rowOut + x) * 4;
      if (dist2 >= maxR2) {
        d[outIdx] = s[outIdx];
        d[outIdx + 1] = s[outIdx + 1];
        d[outIdx + 2] = s[outIdx + 2];
        d[outIdx + 3] = s[outIdx + 3];
        continue;
      }

      const dist = Math.sqrt(dist2);
      const factor = Math.pow(1 - dist * invMaxR, 1.5);
      const theta = factor * maxAng;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const sxRaw = cx + dx * cosT - dy * sinT;
      const syRaw = cy + dx * sinT + dy * cosT;
      if (sxRaw <= -1 || sxRaw >= w || syRaw <= -1 || syRaw >= h) continue;

      const x0 = Math.floor(sxRaw);
      const y0 = Math.floor(syRaw);
      const fx = sxRaw - x0;
      const fy = syRaw - y0;
      const fx1 = 1 - fx;
      const fy1 = 1 - fy;

      const x1 = x0 + 1;
      const y1 = y0 + 1;

      const inX0 = x0 >= 0 && x0 <= maxX;
      const inX1 = x1 >= 0 && x1 <= maxX;
      const inY0 = y0 >= 0 && y0 <= maxY;
      const inY1 = y1 >= 0 && y1 <= maxY;

      const row0 = y0 * w;
      const row1 = y1 * w;

      const i00 = inX0 && inY0 ? (row0 + x0) * 4 : -1;
      const i10 = inX1 && inY0 ? (row0 + x1) * 4 : -1;
      const i01 = inX0 && inY1 ? (row1 + x0) * 4 : -1;
      const i11 = inX1 && inY1 ? (row1 + x1) * 4 : -1;

      const a00 = i00 >= 0 ? s[i00 + 3] : 0;
      const a10 = i10 >= 0 ? s[i10 + 3] : 0;
      const a01 = i01 >= 0 ? s[i01 + 3] : 0;
      const a11 = i11 >= 0 ? s[i11 + 3] : 0;

      if ((a00 | a10 | a01 | a11) === 0) continue;

      const wa00 = a00 * (fx1 * fy1);
      const wa10 = a10 * (fx * fy1);
      const wa01 = a01 * (fx1 * fy);
      const wa11 = a11 * (fx * fy);
      const outA = wa00 + wa10 + wa01 + wa11;
      if (outA <= 0.5) continue;

      const invA = 1 / outA;
      d[outIdx] =
        ((i00 >= 0 ? s[i00] * wa00 : 0) +
          (i10 >= 0 ? s[i10] * wa10 : 0) +
          (i01 >= 0 ? s[i01] * wa01 : 0) +
          (i11 >= 0 ? s[i11] * wa11 : 0)) *
        invA;
      d[outIdx + 1] =
        ((i00 >= 0 ? s[i00 + 1] * wa00 : 0) +
          (i10 >= 0 ? s[i10 + 1] * wa10 : 0) +
          (i01 >= 0 ? s[i01 + 1] * wa01 : 0) +
          (i11 >= 0 ? s[i11 + 1] * wa11 : 0)) *
        invA;
      d[outIdx + 2] =
        ((i00 >= 0 ? s[i00 + 2] * wa00 : 0) +
          (i10 >= 0 ? s[i10 + 2] * wa10 : 0) +
          (i01 >= 0 ? s[i01 + 2] * wa01 : 0) +
          (i11 >= 0 ? s[i11 + 2] * wa11 : 0)) *
        invA;
      d[outIdx + 3] = outA;
    }
  }
  ctx.putImageData(dstImg, 0, 0);
}

export function renderEffectsPreview(
  session: EffectsSession,
  options?: { timeSec?: number; fastLive?: boolean; periodicPhase01?: number }
) {
  const { sourceCanvas, outputCanvas, outputCtx } = session;
  let config = session.config;
  let heatPhaseRad = 0;
  let kaiokenPhase01 = 0;
  let rosePhase01 = 0;
  let uiPhase01 = 0;
  if (options?.periodicPhase01 !== undefined) {
    const res = resolvePeriodicEffectsConfig(session.config, options.periodicPhase01);
    config = res.config;
    heatPhaseRad = res.heatPhaseRad;
    kaiokenPhase01 = res.kaiokenPhase01;
    rosePhase01 = res.rosePhase01;
    uiPhase01 = res.uiPhase01;
  } else if (options?.timeSec !== undefined) {
    config = resolveAnimatedEffectsConfig(session.config, options.timeSec);
    if (session.config.kaiokenAura?.enabled && session.config.kaiokenAura.loop?.enabled) {
      kaiokenPhase01 = ((options.timeSec * 0.55 * (session.config.kaiokenAura.loop.speed ?? 1)) % 1 + 1) % 1;
    }
    if (session.config.roseFlameAura?.enabled && session.config.roseFlameAura.loop?.enabled) {
      rosePhase01 = ((options.timeSec * 0.55 * (session.config.roseFlameAura.loop.speed ?? 1)) % 1 + 1) % 1;
    }
    if (session.config.ultraInstinctAura?.enabled && session.config.ultraInstinctAura.loop?.enabled) {
      uiPhase01 = ((options.timeSec * 0.55 * (session.config.ultraInstinctAura.loop.speed ?? 1)) % 1 + 1) % 1;
    }
  }
  const pad = ensureSessionPadding(session);
  const pw = outputCanvas.width;
  const ph = outputCanvas.height;

  const hasSpatialWarp =
    Boolean(config.waveDistort?.enabled && config.waveDistort.amplitude > 0) ||
    Boolean(config.heatWave?.enabled && config.heatWave.intensity > 0) ||
    Boolean(config.vortexSwirl?.enabled && Math.abs(config.vortexSwirl.angle) > 0.5) ||
    Boolean(config.frostedGlass?.enabled && config.frostedGlass.amount > 0) ||
    Boolean(config.chromatic?.enabled && config.chromatic.shift > 0) ||
    Boolean(config.glitchScan?.enabled) ||
    Boolean(config.glitchRgbBlocks?.enabled);

  const hasHeavyFilterPasses =
    Boolean(config.chromatic?.enabled && config.chromatic.shift > 0) ||
    Boolean(config.glitchScan?.enabled) ||
    Boolean(config.posterize?.enabled) ||
    Boolean(config.duotone?.enabled) ||
    Boolean(config.halftone?.enabled) ||
    Boolean(config.sketchContour?.enabled) ||
    Boolean(config.crtRetro?.enabled) ||
    Boolean(config.glitchRgbBlocks?.enabled) ||
    Boolean(config.neonEdgeTrace?.enabled) ||
    Boolean(config.filmGrainCinema?.enabled) ||
    Boolean(config.sepiaVintage?.enabled) ||
    Boolean(config.thermalVision?.enabled) ||
    Boolean(config.negativeInvert?.enabled) ||
    Boolean(config.watercolorEdge?.enabled) ||
    Boolean(config.goldFoil?.enabled) ||
    Boolean(config.kaleidoMirror?.enabled) ||
    Boolean(config.atmosphereFilter?.enabled);

  const hasPixelPasses = hasSpatialWarp || hasHeavyFilterPasses;

  // Extra transparent margin for spatial warps & splits so warps/glitches never clip at source bounds
  const warpPad = hasSpatialWarp ? 32 : 0;
  const drawPad = pad - warpPad;
  const fullW = sourceCanvas.width + warpPad * 2;
  const fullH = sourceCanvas.height + warpPad * 2;
  const maxSrcDim = Math.max(fullW, fullH);
  // Preserve full HD crispness (1152-1280px max when fastLive enabled; 1:1 when caching to RAM)
  const targetMaxDim = hasHeavyFilterPasses ? 920 : 1200;
  const fastScale =
    options?.fastLive && hasPixelPasses && maxSrcDim > targetMaxDim
      ? targetMaxDim / maxSrcDim
      : 1;

  // Step 1: Prepare base artwork with pooled scratch canvas (zero per-frame canvas GC)
  const workW = Math.max(8, Math.round(fullW * fastScale));
  const workH = Math.max(8, Math.round(fullH * fastScale));
  const { canvas: workCanvas, ctx: baseCtx } = getPooledCanvas('work', workW, workH, true);
  if (!baseCtx) return;

  const scaledPad = warpPad * fastScale;
  const scaledSrcW = Math.max(4, workCanvas.width - scaledPad * 2);
  const scaledSrcH = Math.max(4, workCanvas.height - scaledPad * 2);

  if (config.pixelate.enabled && config.pixelate.size > 1) {
    const pxSize = Math.max(2, Math.round(config.pixelate.size * fastScale));
    const sw = Math.max(1, Math.round(scaledSrcW / pxSize));
    const sh = Math.max(1, Math.round(scaledSrcH / pxSize));
    const { canvas: tiny, ctx: tCtx } = getPooledCanvas('tiny', sw, sh, true);
    if (tCtx) {
      tCtx.imageSmoothingEnabled = true;
      tCtx.imageSmoothingQuality = 'medium';
      tCtx.drawImage(sourceCanvas, 0, 0, sw, sh);
      baseCtx.imageSmoothingEnabled = false;
      baseCtx.drawImage(tiny, scaledPad, scaledPad, scaledSrcW, scaledSrcH);
    }
  } else {
    baseCtx.imageSmoothingEnabled = true;
    baseCtx.imageSmoothingQuality = 'high';
    baseCtx.drawImage(sourceCanvas, scaledPad, scaledPad, scaledSrcW, scaledSrcH);
  }

  let baseCanvas = workCanvas;

  // Spatial distortions on baseCanvas with premultiplied-alpha bilinear filtering (zero pixelation)
  if (config.waveDistort?.enabled && config.waveDistort.amplitude > 0) {
    const amp = config.waveDistort.amplitude * fastScale;
    const freq = Math.max(0.5, config.waveDistort.frequency);
    const phaseRad = (config.waveDistort.phase * Math.PI) / 180;
    applyWaveDistortBilinear(
      baseCtx,
      baseCanvas.width,
      baseCanvas.height,
      amp,
      freq,
      phaseRad,
      config.waveDistort.axis
    );
  }

  if (config.heatWave?.enabled && config.heatWave.intensity > 0) {
    const intensity = config.heatWave.intensity * fastScale;
    const freq = Math.max(0.5, config.heatWave.frequency);
    const turb = config.heatWave.turbulence;
    const seed = config.heatWave.seed || 1;
    applyHeatWaveBilinear(
      baseCtx,
      baseCanvas.width,
      baseCanvas.height,
      intensity,
      freq,
      turb,
      seed,
      heatPhaseRad
    );
  }

  if (config.vortexSwirl?.enabled && Math.abs(config.vortexSwirl.angle) > 0.5) {
    const maxAng = (config.vortexSwirl.angle * Math.PI) / 180;
    const radRatio = Math.max(0.15, config.vortexSwirl.radius);
    applyVortexSwirlBilinear(
      baseCtx,
      baseCanvas.width,
      baseCanvas.height,
      maxAng,
      radRatio,
      config.vortexSwirl.centerX,
      config.vortexSwirl.centerY
    );
  }

  if (config.frostedGlass?.enabled && config.frostedGlass.amount > 0) {
    const amt = config.frostedGlass.amount * fastScale;
    const scale = Math.max(1, Math.round(config.frostedGlass.scale * fastScale));
    const rand = mulberry32(config.frostedGlass.seed * 6133 + 19);
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const srcImg = baseCtx.getImageData(0, 0, w, h);
    const dstImg = baseCtx.createImageData(w, h);
    const s = srcImg.data;
    const d = dstImg.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const bx = Math.floor(x / scale);
        const by = Math.floor(y / scale);
        const raw1 = Math.sin(bx * 12.9898 + by * 78.233 + config.frostedGlass.seed) * 43758.5453;
        const raw2 = Math.cos(bx * 39.346 + by * 11.135 + config.frostedGlass.seed) * 24634.6345;
        const r1 = raw1 - Math.floor(raw1);
        const r2 = raw2 - Math.floor(raw2);
        const sx = Math.max(0, Math.min(w - 1, Math.round(x + (r1 - 0.5) * 2 * amt)));
        const sy = Math.max(0, Math.min(h - 1, Math.round(y + (r2 - 0.5) * 2 * amt)));
        const outIdx = (y * w + x) * 4;
        const inIdx = (sy * w + sx) * 4;
        d[outIdx] = s[inIdx];
        d[outIdx + 1] = s[inIdx + 1];
        d[outIdx + 2] = s[inIdx + 2];
        d[outIdx + 3] = s[inIdx + 3];
      }
    }
    void rand;
    baseCtx.putImageData(dstImg, 0, 0);
  }

  // Chromatic Aberration (RGB Split)
  if (config.chromatic.enabled && config.chromatic.shift > 0) {
    const shift = Math.max(1, Math.round(config.chromatic.shift * fastScale));
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const orig = baseCtx.getImageData(0, 0, w, h);
    const outImg = baseCtx.createImageData(w, h);
    const s = orig.data;
    const d = outImg.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const rx = Math.max(0, Math.min(w - 1, x - shift));
        const bx = Math.max(0, Math.min(w - 1, x + shift));
        const rIdx = (y * w + rx) * 4;
        const bIdx = (y * w + bx) * 4;
        d[idx] = s[rIdx];
        d[idx + 1] = s[idx + 1];
        d[idx + 2] = s[bIdx + 2];
        d[idx + 3] = Math.max(s[idx + 3], s[rIdx + 3] * 0.72, s[bIdx + 3] * 0.72);
      }
    }
    baseCtx.putImageData(outImg, 0, 0);
  }

  // Glitch Digital / Scanlines
  if (config.glitchScan?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const rand = mulberry32(config.glitchScan.seed * 4999 + 5);
    const orig = baseCtx.getImageData(0, 0, w, h);
    const outImg = baseCtx.createImageData(w, h);
    const s = orig.data;
    const d = outImg.data;
    const sliceH = Math.max(2, Math.round(config.glitchScan.sliceHeight * fastScale));
    const maxShift = Math.round(28 * config.glitchScan.intensity * fastScale);
    const rgbSplit = Math.round(config.glitchScan.rgbSplit * fastScale);
    const scanOpacity = Math.max(0, Math.min(0.85, config.glitchScan.scanlines));

    const sliceShifts: number[] = [];
    for (let sy = 0; sy < h; sy += sliceH) {
      const trigger = rand() < 0.38 * Math.min(1.5, config.glitchScan.intensity + 0.2);
      sliceShifts.push(trigger ? Math.round((rand() - 0.5) * 2 * maxShift) : 0);
    }

    for (let y = 0; y < h; y++) {
      const shiftX = sliceShifts[Math.floor(y / sliceH)] || 0;
      const scanDim = y % 3 === 0 ? 1 - scanOpacity : 1;
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const rx = Math.max(0, Math.min(w - 1, x + shiftX - rgbSplit));
        const gx = Math.max(0, Math.min(w - 1, x + shiftX));
        const bx = Math.max(0, Math.min(w - 1, x + shiftX + rgbSplit));
        const rIdx = (y * w + rx) * 4;
        const gIdx = (y * w + gx) * 4;
        const bIdx = (y * w + bx) * 4;
        d[idx] = Math.round(s[rIdx] * scanDim);
        d[idx + 1] = Math.round(s[gIdx + 1] * scanDim);
        d[idx + 2] = Math.round(s[bIdx + 2] * scanDim);
        d[idx + 3] = Math.max(s[gIdx + 3], s[rIdx + 3] * 0.65, s[bIdx + 3] * 0.65);
      }
    }
    baseCtx.putImageData(outImg, 0, 0);
  }

  // Posterize / Cel-Shade
  if (config.posterize?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const lv = Math.max(2, Math.round(config.posterize.levels));
    const sat = config.posterize.saturation;
    const con = config.posterize.contrast;
    const stepVal = 255 / (lv - 1);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      let r = (d[i] - 128) * con + 128;
      let g = (d[i + 1] - 128) * con + 128;
      let b = (d[i + 2] - 128) * con + 128;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * sat;
      g = lum + (g - lum) * sat;
      b = lum + (b - lum) * sat;
      d[i] = Math.max(0, Math.min(255, Math.round(Math.round(Math.max(0, Math.min(255, r)) / stepVal) * stepVal)));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(Math.round(Math.max(0, Math.min(255, g)) / stepVal) * stepVal)));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(Math.round(Math.max(0, Math.min(255, b)) / stepVal) * stepVal)));
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Duotone
  if (config.duotone?.enabled) {
    const hexToRgb = (hex: string): [number, number, number] => {
      const clean = hex.replace('#', '');
      const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
      const n = parseInt(full, 16) || 0;
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const [sr, sg, sb] = hexToRgb(config.duotone.shadowColor);
    const [hr, hg, hb] = hexToRgb(config.duotone.highlightColor);
    const mix = Math.max(0, Math.min(1, config.duotone.intensity));
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      const tr = sr + (hr - sr) * lum;
      const tg = sg + (hg - sg) * lum;
      const tb = sb + (hb - sb) * lum;
      d[i] = Math.round(d[i] * (1 - mix) + tr * mix);
      d[i + 1] = Math.round(d[i + 1] * (1 - mix) + tg * mix);
      d[i + 2] = Math.round(d[i + 2] * (1 - mix) + tb * mix);
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Halftone Comic / Manga
  if (config.halftone?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const dotSize = Math.max(3, config.halftone.dotSize);
    const ang = (config.halftone.angle * Math.PI) / 180;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const contrast = config.halftone.contrast;
    const mix = Math.max(0, Math.min(1, config.halftone.mix));
    const clean = config.halftone.color.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const num = parseInt(full, 16) || 0;
    const cr = (num >> 16) & 255;
    const cg = (num >> 8) & 255;
    const cb = num & 255;

    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const aa = Math.max(0.035, 1.15 / dotSize);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (d[idx + 3] === 0) continue;
        const lum = (0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]) / 255;
        const adjLum = Math.max(0, Math.min(1, (lum - 0.5) * contrast + 0.5));
        const rx = x * cosA + y * sinA;
        const ry = -x * sinA + y * cosA;
        const gx = ((rx % dotSize) + dotSize) % dotSize / dotSize - 0.5;
        const gy = ((ry % dotSize) + dotSize) % dotSize / dotSize - 0.5;
        const dist = Math.hypot(gx, gy);
        const radius = Math.sqrt(1 - adjLum) * 0.56;
        const cov = Math.max(0, Math.min(1, (radius + aa - dist) / (2 * aa)));
        const tr = d[idx] * (1 - mix * 0.5) + 255 * (mix * 0.5);
        const tg = d[idx + 1] * (1 - mix * 0.5) + 255 * (mix * 0.5);
        const tb = d[idx + 2] * (1 - mix * 0.5) + 255 * (mix * 0.5);
        const dr = d[idx] * (1 - mix) + cr * mix;
        const dg = d[idx + 1] * (1 - mix) + cg * mix;
        const db = d[idx + 2] * (1 - mix) + cb * mix;
        d[idx] = Math.round(tr * (1 - cov) + dr * cov);
        d[idx + 1] = Math.round(tg * (1 - cov) + dg * cov);
        d[idx + 2] = Math.round(tb * (1 - cov) + db * cov);
      }
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Sketch / Ink Contour (Sobel Edge Detection)
  if (config.sketchContour?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const orig = baseCtx.getImageData(0, 0, w, h);
    const outImg = baseCtx.createImageData(w, h);
    const s = orig.data;
    const d = outImg.data;
    const thresh = config.sketchContour.threshold;
    const strength = config.sketchContour.edgeStrength;
    const blend = Math.max(0, Math.min(1, config.sketchContour.paperBlend));
    const clean = config.sketchContour.inkColor.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const num = parseInt(full, 16) || 0;
    const ir = (num >> 16) & 255;
    const ig = (num >> 8) & 255;
    const ib = num & 255;

    const lumAt = (px: number, py: number) => {
      const cx = Math.max(0, Math.min(w - 1, px));
      const cy = Math.max(0, Math.min(h - 1, py));
      const o = (cy * w + cx) * 4;
      if (s[o + 3] < 20) return 255;
      return 0.299 * s[o] + 0.587 * s[o + 1] + 0.114 * s[o + 2];
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (s[idx + 3] === 0) continue;
        const gx =
          -lumAt(x - 1, y - 1) - 2 * lumAt(x - 1, y) - lumAt(x - 1, y + 1) +
          lumAt(x + 1, y - 1) + 2 * lumAt(x + 1, y) + lumAt(x + 1, y + 1);
        const gy =
          -lumAt(x - 1, y - 1) - 2 * lumAt(x, y - 1) - lumAt(x + 1, y - 1) +
          lumAt(x - 1, y + 1) + 2 * lumAt(x, y + 1) + lumAt(x + 1, y + 1);
        const mag = Math.hypot(gx, gy) * strength;
        const inkAmt = mag > thresh ? Math.min(1, (mag - thresh) / 90) : 0;
        const baseR = s[idx] * (1 - blend) + 250 * blend;
        const baseG = s[idx + 1] * (1 - blend) + 248 * blend;
        const baseB = s[idx + 2] * (1 - blend) + 242 * blend;
        d[idx] = Math.round(baseR * (1 - inkAmt) + ir * inkAmt);
        d[idx + 1] = Math.round(baseG * (1 - inkAmt) + ig * inkAmt);
        d[idx + 2] = Math.round(baseB * (1 - inkAmt) + ib * inkAmt);
        d[idx + 3] = s[idx + 3];
      }
    }
    baseCtx.putImageData(outImg, 0, 0);
  }

  // CRT Retro / VHS
  if (config.crtRetro?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const scanOp = Math.max(0, Math.min(0.9, config.crtRetro.scanlineOpacity));
    const glow = Math.max(0, config.crtRetro.phosphorGlow);
    const noise = Math.max(0, config.crtRetro.vhsNoise);
    const rand = mulberry32(config.crtRetro.seed * 8191 + 29);

    for (let y = 0; y < h; y++) {
      const scanMul = y % 2 === 0 ? 1 - scanOp : 1 + glow * 0.14;
      const rowNoise = (rand() - 0.5) * 60 * noise;
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (d[idx + 3] === 0) continue;
        const sub = x % 3;
        const rBoost = sub === 0 ? 1 + glow * 0.25 : 1 - glow * 0.08;
        const gBoost = sub === 1 ? 1 + glow * 0.25 : 1 - glow * 0.08;
        const bBoost = sub === 2 ? 1 + glow * 0.25 : 1 - glow * 0.08;
        d[idx] = Math.max(0, Math.min(255, Math.round(d[idx] * scanMul * rBoost + rowNoise)));
        d[idx + 1] = Math.max(0, Math.min(255, Math.round(d[idx + 1] * scanMul * gBoost + rowNoise)));
        d[idx + 2] = Math.max(0, Math.min(255, Math.round(d[idx + 2] * scanMul * bBoost + rowNoise)));
      }
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Kaleidoscope Radial Symmetry
  if (config.kaleidoMirror?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const segs = Math.max(4, Math.min(16, Math.round(config.kaleidoMirror.segments)));
    const { canvas: kSrc, ctx: kCtx } = getPooledCanvas('kaleido_src', w, h, true);
    if (kCtx) {
      kCtx.drawImage(baseCanvas, 0, 0);
      const cx = w / 2;
      const cy = h / 2;
      const rad = Math.hypot(cx, cy);
      const sliceAng = (Math.PI * 2) / segs;
      const baseRot = (config.kaleidoMirror.rotation * Math.PI) / 180;
      const { canvas: kOut, ctx: koCtx } = getPooledCanvas('kaleido_out', w, h, true);
      if (koCtx) {
        for (let i = 0; i < segs; i++) {
          koCtx.save();
          koCtx.translate(cx, cy);
          koCtx.rotate(i * sliceAng + baseRot);
          if (i % 2 === 1) koCtx.scale(1, -1);
          koCtx.beginPath();
          koCtx.moveTo(0, 0);
          koCtx.arc(0, 0, rad, -sliceAng * 0.55, sliceAng * 0.55);
          koCtx.closePath();
          koCtx.clip();
          koCtx.drawImage(kSrc, -cx, -cy);
          koCtx.restore();
        }
        const mix = Math.max(0.05, Math.min(1, config.kaleidoMirror.mix));
        baseCtx.clearRect(0, 0, w, h);
        if (mix < 0.999) {
          baseCtx.save();
          baseCtx.globalAlpha = 1 - mix;
          baseCtx.drawImage(kSrc, 0, 0);
          baseCtx.restore();
        }
        baseCtx.save();
        baseCtx.globalAlpha = mix;
        baseCtx.drawImage(kOut, 0, 0);
        baseCtx.restore();
      }
    }
  }

  // Glitch RGB Macro-Blocks
  if (config.glitchRgbBlocks?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const rand = mulberry32(config.glitchRgbBlocks.seed * 6971 + 11);
    const rawBlk = Math.max(6, Math.round(config.glitchRgbBlocks.blockSize * fastScale));
    const blk = Math.max(4, Math.min(rawBlk, Math.max(4, Math.floor(Math.min(w, h) * 0.45))));
    const maxShift = Math.round(36 * config.glitchRgbBlocks.intensity * fastScale);
    const { canvas: bCopy, ctx: bcCtx } = getPooledCanvas('glitch_blk', w, h, true);
    if (bcCtx) {
      bcCtx.drawImage(baseCanvas, 0, 0);
      const count = Math.max(4, Math.round(14 * config.glitchRgbBlocks.intensity));
      for (let i = 0; i < count; i++) {
        const rx = Math.floor(rand() * Math.max(1, w - blk));
        const ry = Math.floor(rand() * Math.max(1, h - blk));
        const bw = Math.max(2, Math.min(w - rx, blk + Math.floor(rand() * blk * 2)));
        const bh = Math.max(2, Math.min(h - ry, Math.max(4, Math.floor(blk * (0.4 + rand() * 0.8)))));
        const sx = Math.round((rand() - 0.5) * 2 * maxShift);
        baseCtx.clearRect(rx + sx, ry, bw, bh);
        baseCtx.drawImage(bCopy, rx, ry, bw, bh, rx + sx, ry, bw, bh);
      }
    }
  }

  // Neon Luminous Edge Trace
  if (config.neonEdgeTrace?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const orig = baseCtx.getImageData(0, 0, w, h);
    const outImg = baseCtx.createImageData(w, h);
    const s = orig.data;
    const d = outImg.data;
    const hex = config.neonEdgeTrace.color.replace('#', '');
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    const num = parseInt(full, 16) || 0x22d3ee;
    const nr = (num >> 16) & 255;
    const ng = (num >> 8) & 255;
    const nb = num & 255;
    const thick = Math.max(0.5, config.neonEdgeTrace.thickness);
    const glow = Math.max(0.15, config.neonEdgeTrace.glow);

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        if (s[idx + 3] === 0) continue;
        const lL = (s[idx - 4] + s[idx - 3] + s[idx - 2]) / 3;
        const lR = (s[idx + 4] + s[idx + 5] + s[idx + 6]) / 3;
        const up = ((y - 1) * w + x) * 4;
        const dn = ((y + 1) * w + x) * 4;
        const lU = (s[up] + s[up + 1] + s[up + 2]) / 3;
        const lD = (s[dn] + s[dn + 1] + s[dn + 2]) / 3;
        const aEdge = Math.abs(s[idx - 1] - s[idx + 7]) + Math.abs(s[up + 3] - s[dn + 3]);
        const edge = Math.min(1, ((Math.hypot(lR - lL, lD - lU) + aEdge * 0.45) * thick) / 85);
        d[idx] = Math.min(255, Math.round(s[idx] * 0.35 + nr * edge * (0.9 + glow * 0.6)));
        d[idx + 1] = Math.min(255, Math.round(s[idx + 1] * 0.35 + ng * edge * (0.9 + glow * 0.6)));
        d[idx + 2] = Math.min(255, Math.round(s[idx + 2] * 0.35 + nb * edge * (0.9 + glow * 0.6)));
        d[idx + 3] = s[idx + 3];
      }
    }
    baseCtx.putImageData(outImg, 0, 0);
  }

  // Sepia Vintage
  if (config.sepiaVintage?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const mix = Math.max(0, Math.min(1, config.sepiaVintage.intensity));
    const fade = Math.max(0, Math.min(0.6, config.sepiaVintage.fade));
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const sr = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189 + fade * 38);
      const sg = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168 + fade * 28);
      const sb = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131 + fade * 20);
      d[i] = Math.round(r * (1 - mix) + sr * mix);
      d[i + 1] = Math.round(g * (1 - mix) + sg * mix);
      d[i + 2] = Math.round(b * (1 - mix) + sb * mix);
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Thermal Vision Heatmap
  if (config.thermalVision?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const mix = Math.max(0, Math.min(1, config.thermalVision.intensity));
    const rawShift = config.thermalVision.shift || 0;
    const shift = (((rawShift % 360) + 360) % 360) / 360;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const lum = ((0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255 + shift) % 1;
      let tr = 0;
      let tg = 0;
      let tb = 0;
      if (lum < 0.25) {
        const k = lum / 0.25;
        tr = Math.round(k * 120);
        tb = Math.round(90 + k * 140);
      } else if (lum < 0.55) {
        const k = (lum - 0.25) / 0.3;
        tr = Math.round(120 + k * 135);
        tg = Math.round(k * 45);
        tb = Math.round(230 * (1 - k));
      } else if (lum < 0.85) {
        const k = (lum - 0.55) / 0.3;
        tr = 255;
        tg = Math.round(45 + k * 195);
        tb = 0;
      } else {
        const k = (lum - 0.85) / 0.15;
        tr = 255;
        tg = 240 + Math.round(k * 15);
        tb = Math.round(k * 255);
      }
      d[i] = Math.round(d[i] * (1 - mix) + tr * mix);
      d[i + 1] = Math.round(d[i + 1] * (1 - mix) + tg * mix);
      d[i + 2] = Math.round(d[i + 2] * (1 - mix) + tb * mix);
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Negative Impact / Solarize
  if (config.negativeInvert?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const mix = Math.max(0, Math.min(1, config.negativeInvert.intensity));
    const sol = Math.max(0, Math.min(1, config.negativeInvert.solarize));
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      for (let c = 0; c < 3; c++) {
        const v = d[i + c];
        const inv = 255 - v;
        const target = sol > 0 && v < sol * 255 ? v : inv;
        d[i + c] = Math.round(v * (1 - mix) + target * mix);
      }
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Gold / Metallic Foil
  if (config.goldFoil?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const shine = Math.max(0.1, config.goldFoil.shine);
    const con = Math.max(0.6, config.goldFoil.contrast);
    const hueRad = (config.goldFoil.hue * Math.PI) / 180;
    const tintR = 235 + Math.cos(hueRad) * 20;
    const tintG = 190 + Math.sin(hueRad) * 35;
    const tintB = 95 + Math.sin(hueRad + 2) * 55;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      const wave = 0.5 + 0.5 * Math.sin(lum * Math.PI * 2.2 * con);
      const spec = Math.pow(wave, 2.2) * shine;
      d[i] = Math.max(0, Math.min(255, Math.round(tintR * (0.35 + lum * 0.65) + spec * 110)));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(tintG * (0.3 + lum * 0.7) + spec * 95)));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(tintB * (0.2 + lum * 0.7) + spec * 80)));
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Watercolor Wet Pigment Edge
  if (config.watercolorEdge?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const bleed = Math.max(1, Math.round(config.watercolorEdge.bleed));
    const dark = Math.max(0, Math.min(1, config.watercolorEdge.darkness));
    const rand = mulberry32(config.watercolorEdge.seed * 4211 + 7);
    for (let y = bleed; y < h - bleed; y++) {
      for (let x = bleed; x < w - bleed; x++) {
        const idx = (y * w + x) * 4;
        if (d[idx + 3] < 20) continue;
        const aL = d[(y * w + (x - bleed)) * 4 + 3];
        const aR = d[(y * w + (x + bleed)) * 4 + 3];
        const aU = d[((y - bleed) * w + x) * 4 + 3];
        const aD = d[((y + bleed) * w + x) * 4 + 3];
        const minA = Math.min(aL, aR, aU, aD);
        const edge = 1 - minA / 255;
        const paper = (rand() - 0.5) * 26;
        const mul = 1 - edge * dark * 0.45;
        d[idx] = Math.max(0, Math.min(255, Math.round(d[idx] * mul + paper)));
        d[idx + 1] = Math.max(0, Math.min(255, Math.round(d[idx + 1] * mul + paper)));
        d[idx + 2] = Math.max(0, Math.min(255, Math.round(d[idx + 2] * mul + paper)));
      }
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Film Grain Cinema 35mm
  if (config.filmGrainCinema?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const amt = Math.max(0.05, config.filmGrainCinema.amount) * 68;
    const warm = config.filmGrainCinema.warmth * 24;
    const rand = mulberry32(config.filmGrainCinema.seed * 7333 + 17);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const n = (rand() - 0.5) * amt;
      d[i] = Math.max(0, Math.min(255, Math.round(d[i] + n + warm)));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(d[i + 1] + n + warm * 0.35)));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(d[i + 2] + n - warm * 0.4)));
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Atmospheric Time-of-Day Color Filter (Nocturno, Diurno, Tarde, Amanecer, etc.)
  if (config.atmosphereFilter?.enabled) {
    const presetDef =
      ATMOSPHERE_FILTER_PRESETS.find((p) => p.id === config.atmosphereFilter?.preset) ||
      ATMOSPHERE_FILTER_PRESETS[0];
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const mix = Math.max(0, Math.min(1, config.atmosphereFilter.intensity));
    const brightFactor = Math.max(
      0.15,
      Math.min(1.85, presetDef.brightnessMult + (config.atmosphereFilter.brightness || 0))
    );
    const satFactor = Math.max(
      0.1,
      Math.min(2.4, presetDef.saturationMult * (config.atmosphereFilter.saturation || 1))
    );
    const conFactor = presetDef.contrastMult;
    const tintAmt = Math.max(
      0,
      Math.min(0.95, presetDef.tintMix * (config.atmosphereFilter.tintStrength ?? 1))
    );
    const [sr, sg, sb] = presetDef.shadowTint;
    const [hr, hg, hb] = presetDef.highlightTint;

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const r0 = d[i];
      const g0 = d[i + 1];
      const b0 = d[i + 2];

      // 1. Saturation around perceptual luma
      const luma = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
      let r = luma + (r0 - luma) * satFactor;
      let g = luma + (g0 - luma) * satFactor;
      let b = luma + (b0 - luma) * satFactor;

      // 2. Brightness & gentle contrast around mid-point
      r = (r * brightFactor - 128) * conFactor + 128;
      g = (g * brightFactor - 128) * conFactor + 128;
      b = (b * brightFactor - 128) * conFactor + 128;

      // 3. Split-tone atmospheric tint (shadow color -> highlight color)
      const lumNorm = Math.max(0, Math.min(1, luma / 255));
      const tr = sr + (hr - sr) * lumNorm;
      const tg = sg + (hg - sg) * lumNorm;
      const tb = sb + (hb - sb) * lumNorm;

      const tonedR = r * (1 - tintAmt * 0.55) + (r * tr) / 255 * (tintAmt * 0.85) + tr * (tintAmt * 0.22);
      const tonedG = g * (1 - tintAmt * 0.55) + (g * tg) / 255 * (tintAmt * 0.85) + tg * (tintAmt * 0.22);
      const tonedB = b * (1 - tintAmt * 0.55) + (b * tb) / 255 * (tintAmt * 0.85) + tb * (tintAmt * 0.22);

      d[i] = Math.max(0, Math.min(255, Math.round(r0 * (1 - mix) + tonedR * mix)));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(g0 * (1 - mix) + tonedG * mix)));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(b0 * (1 - mix) + tonedB * mix)));
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Upscale baseCanvas back to full (source + warpPad) dimensions if fastScale < 1
  if (fastScale < 1) {
    const { canvas: fullBase, ctx: fbCtx } = getPooledCanvas('fullBase', fullW, fullH, true);
    if (fbCtx) {
      fbCtx.imageSmoothingEnabled = true;
      fbCtx.imageSmoothingQuality = 'high';
      fbCtx.drawImage(baseCanvas, 0, 0, fullBase.width, fullBase.height);
      baseCanvas = fullBase;
    }
  }

  // Clear padded output
  outputCtx.clearRect(0, 0, pw, ph);
  outputCtx.imageSmoothingEnabled = true;
  outputCtx.imageSmoothingQuality = 'high';

  const electricCfg = config.electricAura;
  const fireCfg = config.fireAura;
  const kaiokenCfg = config.kaiokenAura;
  const roseCfg = config.roseFlameAura;
  const uiCfg = config.ultraInstinctAura;
  const sparkleCfg = config.starSparkle;
  const needsContour =
    Boolean(electricCfg?.enabled) ||
    Boolean(fireCfg?.enabled) ||
    Boolean(kaiokenCfg?.enabled) ||
    Boolean(roseCfg?.enabled) ||
    Boolean(uiCfg?.enabled) ||
    Boolean(sparkleCfg?.enabled);
  let electricContour: ContourPt[] = [];
  if (needsContour) {
    if (!hasSpatialWarp && session.cachedContour) {
      electricContour = session.cachedContour;
    } else {
      electricContour = extractSilhouetteContour(baseCanvas);
      if (!hasSpatialWarp) {
        session.cachedContour = electricContour;
      }
    }
  }
  // 1.9 Perspective Cast Shadow (Sombra paralela con perspectiva)
  if (config.perspectiveShadow?.enabled) {
    renderPerspectiveShadowToOutput(
      baseCanvas,
      outputCtx,
      drawPad,
      pw,
      ph,
      config.perspectiveShadow
    );
  }

  // 2. Drop Shadow
  if (config.dropShadow.enabled) {
    const sil = makeTintedSilhouette(baseCanvas, config.dropShadow.color, 'sil_shadow');
    outputCtx.save();
    outputCtx.globalAlpha = Math.max(0.05, Math.min(1, config.dropShadow.opacity));
    outputCtx.shadowColor = config.dropShadow.color;
    outputCtx.shadowBlur = config.dropShadow.blur;
    outputCtx.shadowOffsetX = config.dropShadow.offsetX;
    outputCtx.shadowOffsetY = config.dropShadow.offsetY;
    outputCtx.drawImage(sil, drawPad, drawPad);
    outputCtx.restore();
  }

  // 2.5 Electric Aura Distorted Plasma Halo (Behind character)
  if (electricCfg?.enabled) {
    const randHalo = mulberry32(electricCfg.seed * 3571 + 7);
    const sil = makeTintedSilhouette(baseCanvas, electricCfg.color, 'sil_elec');
    const mag = Math.max(4, electricCfg.magnitude);
    const dist = Math.max(0.1, electricCfg.distortion);
    const light = Math.max(0.1, electricCfg.light);

    // Distorted flickering plasma shell
    const plasmaSteps = 10;
    outputCtx.save();
    outputCtx.shadowColor = electricCfg.color;
    outputCtx.shadowBlur = Math.max(6, mag * 0.75 * light);
    for (let i = 0; i < plasmaSteps; i++) {
      const ang = (i / plasmaSteps) * Math.PI * 2 + (randHalo() - 0.5) * 0.35;
      const rad = mag * (0.14 + 0.34 * dist * randHalo());
      outputCtx.globalAlpha = Math.min(0.45, (0.16 * light) / 1.5);
      outputCtx.drawImage(sil, drawPad + Math.cos(ang) * rad, drawPad + Math.sin(ang) * rad);
    }
    outputCtx.restore();

    // Intense core aura halo
    outputCtx.save();
    outputCtx.globalAlpha = Math.min(0.95, 0.55 * light);
    outputCtx.shadowColor = electricCfg.color;
    outputCtx.shadowBlur = Math.max(6, mag * 0.9 * light);
    outputCtx.drawImage(sil, drawPad, drawPad);
    outputCtx.restore();
  }

  // 2.6 Fire Aura (Rising Flame Tongues & Embers Behind Character)
  if (fireCfg?.enabled && electricContour.length > 3) {
    const randFire = mulberry32(fireCfg.seed * 6311 + 17);
    const sil = makeTintedSilhouette(baseCanvas, fireCfg.color, 'sil_fire');
    const hMax = Math.max(8, fireCfg.height);
    const turb = Math.max(0.1, fireCfg.turbulence);
    const inten = Math.max(0.2, fireCfg.intensity);
    const count = Math.max(6, Math.round(fireCfg.density));

    // Heat halo behind character
    outputCtx.save();
    outputCtx.globalAlpha = Math.min(0.95, 0.55 * inten);
    outputCtx.shadowColor = fireCfg.color;
    outputCtx.shadowBlur = Math.max(8, hMax * 0.8);
    outputCtx.drawImage(sil, drawPad, drawPad - hMax * 0.14);
    outputCtx.restore();

    // Rising flame tongues along contour
    outputCtx.save();
    for (let i = 0; i < count; i++) {
      const pt = electricContour[Math.floor(randFire() * electricContour.length)];
      const bx = drawPad + pt.x;
      const by = drawPad + pt.y;
      const flameH = hMax * (0.55 + randFire() * 0.95);
      const flameW = Math.max(6, flameH * (0.28 + randFire() * 0.22));
      const sway = (randFire() - 0.5) * flameH * 0.55 * turb + pt.nx * (flameH * 0.28);
      const tipX = bx + sway;
      const tipY = by - flameH;

      // Outer flame tongue
      outputCtx.beginPath();
      outputCtx.moveTo(bx - flameW * 0.5, by + 3);
      outputCtx.quadraticCurveTo(
        bx - flameW * 0.65 + sway * 0.4,
        by - flameH * 0.45,
        tipX,
        tipY
      );
      outputCtx.quadraticCurveTo(
        bx + flameW * 0.65 + sway * 0.4,
        by - flameH * 0.45,
        bx + flameW * 0.5,
        by + 3
      );
      outputCtx.closePath();
      outputCtx.fillStyle = fireCfg.color;
      outputCtx.shadowColor = fireCfg.color;
      outputCtx.shadowBlur = Math.max(4, flameW * 0.8);
      outputCtx.globalAlpha = Math.min(0.9, 0.55 * inten);
      outputCtx.fill();

      // Hot inner core tongue
      outputCtx.beginPath();
      outputCtx.moveTo(bx - flameW * 0.26, by + 1);
      outputCtx.quadraticCurveTo(bx + sway * 0.2, by - flameH * 0.35, tipX * 0.75 + bx * 0.25, by - flameH * 0.65);
      outputCtx.quadraticCurveTo(bx + flameW * 0.26, by - flameH * 0.3, bx + flameW * 0.26, by + 1);
      outputCtx.closePath();
      outputCtx.fillStyle = fireCfg.innerColor;
      outputCtx.shadowBlur = 0;
      outputCtx.globalAlpha = Math.min(0.95, 0.7 * inten);
      outputCtx.fill();

      // Floating ember spark
      if (randFire() < 0.65) {
        const ex = tipX + (randFire() - 0.5) * flameW * 1.4;
        const ey = tipY - randFire() * (hMax * 0.45);
        const er = 1.2 + randFire() * 2.4;
        outputCtx.beginPath();
        outputCtx.arc(ex, ey, er, 0, Math.PI * 2);
        outputCtx.fillStyle = fireCfg.innerColor;
        outputCtx.globalAlpha = Math.min(1, 0.8 * inten);
        outputCtx.fill();
      }
    }
    outputCtx.restore();
  }

  // 2.61 Kaioken Dual Crimson-Violet Misty Aura (Reference 1)
  if (kaiokenCfg?.enabled && electricContour.length > 3) {
    const randK = mulberry32(kaiokenCfg.seed * 7129 + 13);
    const spread = Math.max(12, kaiokenCfg.spread);
    const turb = Math.max(0.2, kaiokenCfg.turbulence);
    const inten = Math.max(0.25, kaiokenCfg.intensity);
    const theta = kaiokenPhase01 * Math.PI * 2;
    const outerSil = makeTintedSilhouette(baseCanvas, kaiokenCfg.outerColor, 'sil_kaioken_out');
    const innerSil = makeTintedSilhouette(baseCanvas, kaiokenCfg.innerColor, 'sil_kaioken_in');
    const midSil = makeTintedSilhouette(baseCanvas, '#e879f9', 'sil_kaioken_mid');

    const { canvas: mistLayer, ctx: mCtx } = getPooledCanvas('kaioken_mist', pw, ph, true);
    if (mCtx) {
      // Soft outer crimson billowing mist halo around expanded silhouette
      mCtx.save();
      mCtx.shadowColor = kaiokenCfg.outerColor;
      mCtx.shadowBlur = Math.max(10, spread * 0.72);
      const ringSteps = 14;
      for (let i = 0; i < ringSteps; i++) {
        const ang = (i / ringSteps) * Math.PI * 2;
        const pulse = 0.72 + 0.34 * Math.sin(theta + i * 1.45) * turb;
        const rad = spread * (0.48 + 0.35 * pulse);
        mCtx.globalAlpha = Math.min(0.6, 0.24 * inten);
        mCtx.drawImage(
          outerSil,
          drawPad + Math.cos(ang) * rad,
          drawPad + Math.sin(ang) * rad - spread * 0.14
        );
      }

      // Billowing fiery irregular crimson clouds along contour
      const cloudCount = Math.min(84, Math.max(24, Math.round(electricContour.length * 0.65)));
      for (let i = 0; i < cloudCount; i++) {
        const pt = electricContour[Math.floor((i / cloudCount) * electricContour.length)];
        const ph = randK() * Math.PI * 2;
        const drift = Math.sin(theta + ph);
        const reach = spread * (0.55 + 0.55 * randK() + 0.2 * drift * turb);
        const cx = drawPad + pt.x + pt.nx * reach;
        const cy = drawPad + pt.y + pt.ny * reach - spread * (0.18 + 0.12 * Math.cos(theta + ph));
        const cr = Math.max(7, spread * (0.36 + randK() * 0.34));
        const grad = mCtx.createRadialGradient(cx, cy, cr * 0.1, cx, cy, cr);
        grad.addColorStop(0, kaiokenCfg.outerColor);
        grad.addColorStop(0.55, kaiokenCfg.outerColor);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        mCtx.globalAlpha = Math.min(0.75, 0.42 * inten);
        mCtx.fillStyle = grad;
        mCtx.beginPath();
        mCtx.arc(cx, cy, cr, 0, Math.PI * 2);
        mCtx.fill();
      }
      mCtx.restore();

      // Inner rising violet-purple plasma mist & magenta transition
      mCtx.save();
      mCtx.shadowColor = kaiokenCfg.innerColor;
      mCtx.shadowBlur = Math.max(8, spread * 0.55);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const wobble = Math.sin(theta + i * 1.7) * spread * 0.12;
        const rad = spread * 0.34 + wobble;
        mCtx.globalAlpha = Math.min(0.85, 0.36 * inten);
        mCtx.drawImage(
          innerSil,
          drawPad + Math.cos(ang) * rad,
          drawPad + Math.sin(ang) * rad - spread * 0.1
        );
      }
      mCtx.globalAlpha = Math.min(0.75, 0.45 * inten);
      mCtx.drawImage(midSil, drawPad, drawPad - spread * 0.08);
      mCtx.restore();

      // Rising white cosmic dust specks inside the violet mist (seamless 0..1 loop)
      const moteCount = Math.max(0, Math.round(kaiokenCfg.particles));
      if (moteCount > 0) {
        mCtx.save();
        mCtx.fillStyle = '#ffffff';
        for (let i = 0; i < moteCount; i++) {
          const pt = electricContour[Math.floor(randK() * electricContour.length)];
          const u = (randK() + kaiokenPhase01) % 1;
          const fade = Math.sin(u * Math.PI);
          const offR = (randK() - 0.15) * spread * 0.72;
          const mx = drawPad + pt.x + pt.nx * offR + Math.sin(theta + i) * 3;
          const my = drawPad + pt.y + pt.ny * offR - u * spread * 1.15;
          const mr = 0.7 + randK() * 1.35;
          mCtx.globalAlpha = Math.min(1, 0.85 * fade * inten);
          mCtx.beginPath();
          mCtx.arc(mx, my, mr, 0, Math.PI * 2);
          mCtx.fill();
        }
        mCtx.restore();
      }

      outputCtx.drawImage(mistLayer, 0, 0);
    }
  }

  // 2.62 Super Saiyan Rosé Stylized Anime Flame Aura (Reference 2)
  if (roseCfg?.enabled && electricContour.length > 3) {
    const randR = mulberry32(roseCfg.seed * 8297 + 19);
    const hMax = Math.max(12, roseCfg.height);
    const detail = Math.max(0.4, roseCfg.detail);
    const inten = Math.max(0.25, roseCfg.intensity);
    const theta = rosePhase01 * Math.PI * 2;
    const pinkSil = makeTintedSilhouette(baseCanvas, roseCfg.color, 'sil_rose_pink');

    const { canvas: roseLayer, ctx: rCtx } = getPooledCanvas('rose_flame_body', pw, ph, true);
    if (rCtx) {
      // 1) Solid unified crisp pink shell around artwork
      const shellSteps = 12;
      const shellR = Math.max(5, hMax * 0.28);
      for (let i = 0; i < shellSteps; i++) {
        const ang = (i / shellSteps) * Math.PI * 2;
        rCtx.drawImage(
          pinkSil,
          drawPad + Math.cos(ang) * shellR,
          drawPad + Math.sin(ang) * shellR - hMax * 0.1
        );
      }
      rCtx.drawImage(pinkSil, drawPad, drawPad);

      // 2) Crisp curling stylized anime flame tongues around contour
      rCtx.fillStyle = roseCfg.color;
      const tongueCount = Math.max(16, Math.round(28 * detail));
      for (let i = 0; i < tongueCount; i++) {
        const idx = Math.floor((i / tongueCount) * electricContour.length);
        const pt = electricContour[idx];
        const ph = randR() * Math.PI * 2;
        const curlAnim = Math.sin(theta + ph);
        const reach = hMax * (0.65 + randR() * 0.95 + 0.16 * curlAnim);
        const baseW = Math.max(8, hMax * (0.28 + randR() * 0.24));
        const bx = drawPad + pt.x;
        const by = drawPad + pt.y;
        const curlSign = pt.nx >= 0 ? -1 : 1;
        const tipX = bx + pt.nx * reach * 0.55 + curlSign * reach * (0.32 + 0.14 * curlAnim);
        const tipY = by + pt.ny * reach * 0.35 - reach * 0.92;
        const c1x = bx - baseW * 0.65 + pt.nx * reach * 0.32;
        const c1y = by - reach * 0.45;
        const c2x = bx + baseW * 0.72 + curlSign * reach * 0.28;
        const c2y = by - reach * 0.52;

        rCtx.beginPath();
        rCtx.moveTo(bx - baseW * 0.55, by + 4);
        rCtx.quadraticCurveTo(c1x, c1y, tipX, tipY);
        rCtx.quadraticCurveTo(c2x, c2y, bx + baseW * 0.55, by + 4);
        rCtx.closePath();
        rCtx.fill();

        // Detached floating flame droplets near tall tongues
        if (randR() < 0.45) {
          const u = (randR() + rosePhase01) % 1;
          const dx = tipX + (randR() - 0.5) * baseW * 0.8 + Math.sin(theta + ph) * 3;
          const dy = tipY - 6 - u * hMax * 0.42;
          const dr = Math.max(2, baseW * 0.14 * Math.sin(u * Math.PI));
          if (dr > 0.7) {
            rCtx.beginPath();
            rCtx.ellipse(dx, dy, dr * 0.8, dr * 1.25, curlSign * 0.2, 0, Math.PI * 2);
            rCtx.fill();
          }
        }
      }

      // 3) Marbled vertical dark-magenta & pale-lavender ribbons clipped cleanly inside pink silhouette
      rCtx.save();
      rCtx.globalCompositeOperation = 'source-atop';
      const veinCount = Math.max(10, Math.round(18 * detail));
      const padMargin = Math.max(20, drawPad - 20);
      const spanW = pw - padMargin * 2;
      rCtx.lineCap = 'round';
      for (let v = 0; v < veinCount; v++) {
        const vx = padMargin + ((v + 0.5) / veinCount) * spanW + (randR() - 0.5) * 14;
        const isLight = v % 3 === 1;
        rCtx.strokeStyle = isLight ? 'rgba(253, 244, 255, 0.38)' : 'rgba(107, 33, 168, 0.3)';
        rCtx.lineWidth = Math.max(3, hMax * (isLight ? 0.12 : 0.18));
        rCtx.beginPath();
        const segs = 9;
        for (let s = 0; s <= segs; s++) {
          const frac = s / segs;
          const y = ph * (1 - frac);
          const wave = Math.sin(frac * Math.PI * 3.5 + theta + v * 1.4) * (hMax * 0.2);
          const x = vx + wave;
          if (s === 0) rCtx.moveTo(x, y);
          else rCtx.lineTo(x, y);
        }
        rCtx.stroke();
      }
      rCtx.restore();

      // 4) Draw dark smoky outer halo first, then crisp marbled pink flame body on top
      outputCtx.save();
      outputCtx.globalAlpha = Math.min(1, 0.88 * inten);
      outputCtx.shadowColor = roseCfg.haloColor;
      outputCtx.shadowBlur = Math.max(10, hMax * 0.42);
      outputCtx.drawImage(roseLayer, 0, 0);
      outputCtx.shadowBlur = 0;
      outputCtx.globalAlpha = Math.min(1, 0.94 * inten);
      outputCtx.drawImage(roseLayer, 0, 0);
      outputCtx.restore();
    }
  }

  // 2.63 Astral Cosmic Aura Back Layers (Deep cosmic nebula + additive S-curved cyan plasma flames + blinding silver-white corona)
  if (uiCfg?.enabled && electricContour.length > 3) {
    const randU = mulberry32(uiCfg.seed * 9157 + 29);
    const spread = Math.max(14, uiCfg.spread);
    const inten = Math.max(0.25, uiCfg.intensity);
    const theta = uiPhase01 * Math.PI * 2;
    const purpleSil = makeTintedSilhouette(baseCanvas, uiCfg.outerColor, 'sil_ui_purple');
    const magentaSil = makeTintedSilhouette(baseCanvas, '#c026d3', 'sil_ui_magenta');
    const cyanSil = makeTintedSilhouette(baseCanvas, uiCfg.energyColor, 'sil_ui_cyan');
    const whiteSil = makeTintedSilhouette(baseCanvas, uiCfg.coreColor, 'sil_ui_white');

    const { canvas: astralLayer, ctx: aCtx } = getPooledCanvas('ui_astral_back', pw, ph, true);
    if (aCtx) {
      // Layer A: Outer cosmic purple & warm magenta nebula clouds billowing upward
      aCtx.save();
      aCtx.shadowColor = uiCfg.outerColor;
      aCtx.shadowBlur = Math.max(16, spread * 1.05);
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const rad = spread * (0.58 + 0.24 * Math.sin(theta + i * 1.35));
        aCtx.globalAlpha = Math.min(0.65, 0.24 * inten);
        aCtx.drawImage(
          i % 3 === 0 ? magentaSil : purpleSil,
          drawPad + Math.cos(ang) * rad,
          drawPad + Math.sin(ang) * rad - spread * 0.24
        );
      }

      // Soft radial nebula puffs rising along the outer atmosphere
      const nebPuffs = 26;
      for (let i = 0; i < nebPuffs; i++) {
        const pt = electricContour[Math.floor((i / nebPuffs) * electricContour.length)];
        const ph = randU() * Math.PI * 2;
        const reach = spread * (0.55 + 0.75 * randU() + 0.18 * Math.sin(theta + ph));
        const cx = drawPad + pt.x + pt.nx * reach;
        const cy = drawPad + pt.y + pt.ny * reach - spread * (0.35 + 0.25 * Math.cos(theta + ph));
        const cr = Math.max(12, spread * (0.55 + randU() * 0.5));
        const grad = aCtx.createRadialGradient(cx, cy, cr * 0.1, cx, cy, cr);
        const col = i % 3 === 0 ? '#db2777' : i % 3 === 1 ? uiCfg.outerColor : '#2563eb';
        grad.addColorStop(0, col);
        grad.addColorStop(0.55, col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        aCtx.globalAlpha = Math.min(0.45, 0.25 * inten);
        aCtx.fillStyle = grad;
        aCtx.beginPath();
        aCtx.arc(cx, cy, cr, 0, Math.PI * 2);
        aCtx.fill();
      }
      aCtx.restore();

      // Layer B: Additive ('lighter') S-curved rising electric cyan-blue plasma flames
      aCtx.save();
      aCtx.globalCompositeOperation = 'lighter';
      aCtx.shadowColor = uiCfg.energyColor;
      aCtx.shadowBlur = Math.max(10, spread * 0.45);
      const flameCount = 46;
      for (let i = 0; i < flameCount; i++) {
        const pt = electricContour[Math.floor((i / flameCount) * electricContour.length)];
        const ph = randU() * Math.PI * 2;
        const sway = Math.sin(theta + ph);
        const h = spread * (0.72 + randU() * 1.05 + 0.22 * sway);
        const baseW = Math.max(6, h * (0.24 + randU() * 0.16));
        const bx = drawPad + pt.x;
        const by = drawPad + pt.y;
        const curlDir = pt.nx >= 0 ? -1 : 1;
        const tipX = bx + pt.nx * h * 0.55 + curlDir * h * 0.18 + sway * 5;
        const tipY = by + pt.ny * h * 0.28 - h * 1.05;
        const c1x = bx - baseW * 0.65 + pt.nx * h * 0.38;
        const c1y = by - h * 0.48;
        const c2x = bx + baseW * 0.65 + curlDir * h * 0.28;
        const c2y = by - h * 0.58;

        aCtx.fillStyle = i % 3 === 0 ? '#2563eb' : i % 3 === 1 ? uiCfg.energyColor : '#7dd3fc';
        aCtx.globalAlpha = Math.min(0.75, 0.42 * inten);
        aCtx.beginPath();
        aCtx.moveTo(bx - baseW * 0.5, by + 3);
        aCtx.quadraticCurveTo(c1x, c1y, tipX, tipY);
        aCtx.quadraticCurveTo(c2x, c2y, bx + baseW * 0.5, by + 3);
        aCtx.closePath();
        aCtx.fill();
      }

      // Glowing cyan silhouette halo
      aCtx.globalAlpha = Math.min(0.85, 0.55 * inten);
      aCtx.drawImage(cyanSil, drawPad, drawPad - spread * 0.08);

      // Layer C: Blinding white-silver inner plasma corona
      aCtx.shadowColor = uiCfg.coreColor;
      aCtx.shadowBlur = Math.max(8, spread * 0.48);
      aCtx.globalAlpha = Math.min(1, 0.85 * inten);
      aCtx.drawImage(whiteSil, drawPad, drawPad - 2);
      aCtx.globalAlpha = Math.min(0.85, 0.52 * inten);
      aCtx.drawImage(whiteSil, drawPad, drawPad);
      aCtx.restore();

      outputCtx.drawImage(astralLayer, 0, 0);
    }
  }

  // 2.7 Motion Blur / Directional Speed Trail
  if (config.motionBlur?.enabled && config.motionBlur.distance > 1) {
    const samples = Math.max(3, Math.round(config.motionBlur.samples));
    const dist = config.motionBlur.distance;
    const rad = (config.motionBlur.angle * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    outputCtx.save();
    for (let s = samples; s >= 1; s--) {
      const frac = s / samples;
      outputCtx.globalAlpha = (1 - frac * 0.75) * (0.45 / samples) * 3.2;
      outputCtx.drawImage(baseCanvas, drawPad - dx * dist * frac, drawPad - dy * dist * frac);
    }
    outputCtx.restore();
  }

  // 2.8 Radial Zoom / Action Speed Blur
  if (config.radialSpeed?.enabled && config.radialSpeed.radius > 1) {
    const steps = 10;
    const maxScaleBoost = (config.radialSpeed.radius / 100) * 0.45;
    const inten = Math.max(0.1, config.radialSpeed.intensity);
    const cx = drawPad + baseCanvas.width * config.radialSpeed.centerX;
    const cy = drawPad + baseCanvas.height * config.radialSpeed.centerY;
    outputCtx.save();
    for (let s = steps; s >= 1; s--) {
      const t = s / steps;
      const sc = 1 + maxScaleBoost * t;
      outputCtx.save();
      outputCtx.translate(cx, cy);
      outputCtx.scale(sc, sc);
      outputCtx.translate(-cx, -cy);
      outputCtx.globalAlpha = Math.min(0.65, ((1 - t * 0.65) * inten) / 4.2);
      outputCtx.drawImage(baseCanvas, drawPad, drawPad);
      outputCtx.restore();
    }
    outputCtx.restore();
  }

  // 2.85 Prism Rainbow Refraction Halos
  if (config.prismRefraction?.enabled && config.prismRefraction.spread > 0) {
    const colors = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7'];
    const rad = (config.prismRefraction.angle * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const spread = config.prismRefraction.spread;
    outputCtx.save();
    outputCtx.globalCompositeOperation = 'screen';
    outputCtx.globalAlpha = Math.max(0.1, Math.min(0.95, config.prismRefraction.opacity * 0.48));
    colors.forEach((c, idx) => {
      const k = idx - 2;
      const sil = makeTintedSilhouette(baseCanvas, c, `sil_prism_${idx}`);
      outputCtx.drawImage(sil, drawPad + dx * spread * k * 0.65, drawPad + dy * spread * k * 0.65);
    });
    outputCtx.restore();
  }

  // 2.88 Mirror Echo / Estela Ghost Clones
  if (config.mirrorEcho?.enabled && config.mirrorEcho.copies > 0) {
    const copies = Math.max(1, Math.min(8, Math.round(config.mirrorEcho.copies)));
    const sil = makeTintedSilhouette(baseCanvas, config.mirrorEcho.tintColor, 'sil_echo');
    outputCtx.save();
    for (let i = copies; i >= 1; i--) {
      const frac = i / copies;
      outputCtx.globalAlpha = Math.max(0.05, config.mirrorEcho.opacity * (1 - frac * 0.65));
      outputCtx.drawImage(
        sil,
        drawPad + config.mirrorEcho.offsetX * i,
        drawPad + config.mirrorEcho.offsetY * i
      );
    }
    outputCtx.restore();
  }

  // 3. Outer Glow (dual-tier atmospheric scatter + tight optical core)
  if (config.outerGlow.enabled) {
    const sil = makeTintedSilhouette(baseCanvas, config.outerGlow.color, 'sil_outer');
    const baseRad = Math.max(2, config.outerGlow.radius);
    const inten = Math.max(0.05, config.outerGlow.intensity);
    // Tier 1: Wide soft ambient bloom
    outputCtx.save();
    outputCtx.globalAlpha = Math.min(1, inten * 0.52);
    outputCtx.shadowColor = config.outerGlow.color;
    outputCtx.shadowBlur = baseRad * 1.45;
    outputCtx.shadowOffsetX = 0;
    outputCtx.shadowOffsetY = 0;
    outputCtx.drawImage(sil, drawPad, drawPad);
    outputCtx.restore();
    // Tier 2: Crisp inner rim radiance
    const passes = inten > 0.85 ? 2 : 1;
    for (let p = 0; p < passes; p++) {
      outputCtx.save();
      outputCtx.globalAlpha = Math.min(1, (inten * 0.72) / passes);
      outputCtx.shadowColor = config.outerGlow.color;
      outputCtx.shadowBlur = Math.max(1.5, baseRad * 0.55);
      outputCtx.shadowOffsetX = 0;
      outputCtx.shadowOffsetY = 0;
      outputCtx.drawImage(sil, drawPad, drawPad);
      outputCtx.restore();
    }
  }

  // 4. Sticker Outline (Contorno suave de alta precisión)
  if (config.outline.enabled && config.outline.width > 0) {
    const sil = makeTintedSilhouette(baseCanvas, config.outline.color, 'sil_outline');
    const w = config.outline.width;
    const rings = w > 14 ? [w * 0.34, w * 0.68, w] : w > 6 ? [w * 0.52, w] : [w];
    const steps = Math.max(24, Math.min(48, Math.round(w * 3.4)));
    outputCtx.save();
    for (const rad of rings) {
      for (let i = 0; i < steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        outputCtx.drawImage(
          sil,
          drawPad + Math.cos(ang) * rad,
          drawPad + Math.sin(ang) * rad
        );
      }
    }
    outputCtx.restore();
  }

  // 5. Base Artwork (plus Inner Glow / Electric Rim Light / Bevel / Gradient Overlay / Blur)
  const { canvas: artWorkLayer, ctx: artCtx } = getPooledCanvas('artWork', pw, ph, true);
  if (artCtx) {
    artCtx.imageSmoothingEnabled = true;
    artCtx.imageSmoothingQuality = 'high';
    artCtx.drawImage(baseCanvas, drawPad, drawPad);

    const applyInwardRim = (rimColor: string, rimRadius: number, rimIntensity: number) => {
      const { canvas: invCanvas, ctx: invCtx } = getPooledCanvas('inv', pw, ph, true);
      const { canvas: innerCanvas, ctx: innerCtx } = getPooledCanvas('inner', pw, ph, true);

      if (invCtx && innerCtx) {
        invCtx.fillStyle = rimColor;
        invCtx.fillRect(0, 0, pw, ph);
        invCtx.globalCompositeOperation = 'destination-out';
        invCtx.drawImage(baseCanvas, drawPad, drawPad);

        const passes = rimIntensity > 0.75 ? 2 : 1;
        for (let p = 0; p < passes; p++) {
          innerCtx.save();
          innerCtx.shadowColor = rimColor;
          innerCtx.shadowBlur = Math.max(2, rimRadius);
          innerCtx.shadowOffsetX = 0;
          innerCtx.shadowOffsetY = 0;
          innerCtx.drawImage(invCanvas, 0, 0);
          innerCtx.restore();
        }

        innerCtx.globalCompositeOperation = 'destination-in';
        innerCtx.drawImage(baseCanvas, drawPad, drawPad);

        artCtx.save();
        artCtx.globalAlpha = Math.min(1, rimIntensity);
        artCtx.drawImage(innerCanvas, 0, 0);
        artCtx.restore();
      }
    };

    // Inner Glow (strictly inside alpha silhouette)
    if (config.innerGlow.enabled) {
      applyInwardRim(config.innerGlow.color, config.innerGlow.radius, config.innerGlow.intensity);
    }

    // Electric Rim Light (illuminates character edges with the electric aura color)
    if (electricCfg?.enabled && electricCfg.light > 0.15) {
      applyInwardRim(
        electricCfg.color,
        Math.max(4, electricCfg.magnitude * 0.35),
        Math.min(0.85, electricCfg.light * 0.42)
      );
    }

    // Kaioken Crimson-Violet Edge Rim Light
    if (kaiokenCfg?.enabled) {
      applyInwardRim(
        kaiokenCfg.innerColor,
        Math.max(5, kaiokenCfg.spread * 0.25),
        Math.min(0.7, 0.32 * kaiokenCfg.intensity)
      );
    }

    // Astral Silver-White + Cyan Rim Light
    if (uiCfg?.enabled) {
      applyInwardRim(
        uiCfg.energyColor,
        Math.max(7, uiCfg.spread * 0.36),
        Math.min(0.85, 0.42 * uiCfg.intensity)
      );
      applyInwardRim(
        uiCfg.coreColor,
        Math.max(4, uiCfg.spread * 0.22),
        Math.min(0.98, 0.78 * uiCfg.intensity)
      );
    }

    // Bevel & Emboss 3D (Dual-step sculpted soft slope + crisp specular edge)
    if (config.bevelEmboss?.enabled && config.bevelEmboss.depth > 0) {
      const depth = config.bevelEmboss.depth;
      const angRad = (config.bevelEmboss.angle * Math.PI) / 180;
      const ox = Math.cos(angRad) * depth;
      const oy = Math.sin(angRad) * depth;

      const stampBevel = (tint: string, shiftX: number, shiftY: number, op: number) => {
        if (op <= 0.01) return;
        const { canvas: bCan, ctx: bC } = getPooledCanvas('bevel', pw, ph, true);
        if (!bC) return;
        bC.fillStyle = tint;
        bC.fillRect(0, 0, pw, ph);
        bC.globalCompositeOperation = 'destination-out';
        bC.drawImage(baseCanvas, drawPad + shiftX, drawPad + shiftY);
        bC.globalCompositeOperation = 'destination-in';
        bC.drawImage(baseCanvas, drawPad, drawPad);
        artCtx.save();
        artCtx.globalAlpha = Math.min(1, op);
        artCtx.drawImage(bCan, 0, 0);
        artCtx.restore();
      };

      stampBevel('#ffffff', ox * 0.45, oy * 0.45, config.bevelEmboss.highlightOpacity * 0.55);
      stampBevel('#ffffff', ox, oy, config.bevelEmboss.highlightOpacity * 0.72);
      stampBevel('#020617', -ox * 0.45, -oy * 0.45, config.bevelEmboss.shadowOpacity * 0.55);
      stampBevel('#020617', -ox, -oy, config.bevelEmboss.shadowOpacity * 0.72);
    }

    // Gradient Overlay
    if (config.gradientOverlay?.enabled && config.gradientOverlay.opacity > 0) {
      const { canvas: gradCan, ctx: gCtx } = getPooledCanvas('grad', pw, ph, true);
      if (gCtx) {
        const angRad = (config.gradientOverlay.angle * Math.PI) / 180;
        const cx = drawPad + baseCanvas.width / 2;
        const cy = drawPad + baseCanvas.height / 2;
        const r = Math.max(baseCanvas.width, baseCanvas.height) * 0.55;
        const grad = gCtx.createLinearGradient(
          cx - Math.cos(angRad) * r,
          cy - Math.sin(angRad) * r,
          cx + Math.cos(angRad) * r,
          cy + Math.sin(angRad) * r
        );
        grad.addColorStop(0, config.gradientOverlay.startColor);
        grad.addColorStop(1, config.gradientOverlay.endColor);
        gCtx.fillStyle = grad;
        gCtx.fillRect(0, 0, pw, ph);
        gCtx.globalCompositeOperation = 'destination-in';
        gCtx.drawImage(baseCanvas, drawPad, drawPad);

        artCtx.save();
        artCtx.globalCompositeOperation = config.gradientOverlay.blendMode;
        artCtx.globalAlpha = Math.min(1, config.gradientOverlay.opacity);
        artCtx.drawImage(gradCan, 0, 0);
        artCtx.restore();
      }
    }

    // Optical 3-pass Gaussian Blur on artwork layer
    if (config.blur.enabled && config.blur.radius > 0) {
      const img = artCtx.getImageData(0, 0, pw, ph);
      const blurred = gaussianBlurRgba(img, config.blur.radius);
      artCtx.putImageData(blurred, 0, 0);
    }

    outputCtx.drawImage(artWorkLayer, 0, 0);
  }

  // 6. Dual-Tier Optical Bloom / Neón Luminance
  if (config.bloom.enabled && config.bloom.intensity > 0) {
    const { canvas: bloomCanvas, ctx: bCtx } = getPooledCanvas('bloom', pw, ph, true);
    if (bCtx) {
      bCtx.drawImage(baseCanvas, drawPad, drawPad);
      const bImg = bCtx.getImageData(0, 0, pw, ph);
      const wideBlur = gaussianBlurRgba(bImg, Math.max(2, config.bloom.radius));
      bCtx.putImageData(wideBlur, 0, 0);

      outputCtx.save();
      outputCtx.globalCompositeOperation = 'lighter';
      outputCtx.globalAlpha = Math.min(1, config.bloom.intensity * 0.78);
      outputCtx.drawImage(bloomCanvas, 0, 0);

      // Tight inner luminance core for crisp anime halation
      if (config.bloom.radius >= 4) {
        const tightBlur = gaussianBlurRgba(bImg, Math.max(1.5, config.bloom.radius * 0.36));
        bCtx.putImageData(tightBlur, 0, 0);
        outputCtx.globalAlpha = Math.min(1, config.bloom.intensity * 0.42);
        outputCtx.drawImage(bloomCanvas, 0, 0);
      }
      outputCtx.restore();
    }
  }

  // 7. Electric Border Crackling Lightning Bolts & Sparks
  if (electricCfg?.enabled && electricContour.length > 3) {
    const bolts = buildElectricBolts(electricContour, drawPad, electricCfg);
    if (bolts.length > 0) {
      const strokeAllBolts = () => {
        outputCtx.beginPath();
        for (const poly of bolts) {
          if (poly.length < 2) continue;
          outputCtx.moveTo(poly[0].x, poly[0].y);
          for (let i = 1; i < poly.length; i++) {
            outputCtx.lineTo(poly[i].x, poly[i].y);
          }
        }
        outputCtx.stroke();
      };

      const mag = Math.max(4, electricCfg.magnitude);
      const light = Math.max(0.1, electricCfg.light);
      const thick = Math.max(0.8, electricCfg.thickness);

      outputCtx.save();
      outputCtx.lineCap = 'round';
      outputCtx.lineJoin = 'round';

      // Pass 1: Outer luminous aura around lightning bolts
      outputCtx.strokeStyle = electricCfg.color;
      outputCtx.lineWidth = thick * (2.5 + light * 1.15);
      outputCtx.shadowColor = electricCfg.color;
      outputCtx.shadowBlur = Math.max(6, mag * 0.55 * light);
      outputCtx.globalAlpha = Math.min(1, 0.45 * light);
      strokeAllBolts();

      // Pass 2: Saturated electric body
      outputCtx.shadowBlur = 0;
      outputCtx.strokeStyle = electricCfg.color;
      outputCtx.lineWidth = thick * 1.35;
      outputCtx.globalAlpha = Math.min(1, 0.75 + light * 0.25);
      strokeAllBolts();

      // Pass 3: White-hot plasma core
      outputCtx.strokeStyle = '#ffffff';
      outputCtx.lineWidth = Math.max(0.75, thick * 0.52);
      outputCtx.globalAlpha = Math.min(1, 0.6 + light * 0.35);
      strokeAllBolts();

      outputCtx.restore();
    }
  }

  // 8. Star Sparkle / Destellos Estelares
  if (sparkleCfg?.enabled && electricContour.length > 3) {
    const randSpark = mulberry32(sparkleCfg.seed * 5233 + 31);
    const count = Math.max(2, Math.round(sparkleCfg.count));
    const maxSz = Math.max(6, sparkleCfg.size);
    const bright = Math.max(0.2, sparkleCfg.brightness);
    outputCtx.save();
    for (let i = 0; i < count; i++) {
      const pt = electricContour[Math.floor(randSpark() * electricContour.length)];
      const sx = drawPad + pt.x + pt.nx * (4 + randSpark() * 14);
      const sy = drawPad + pt.y + pt.ny * (4 + randSpark() * 14);
      const sz = maxSz * (0.45 + randSpark() * 0.75);
      const armW = Math.max(1.2, sz * 0.14);

      outputCtx.save();
      outputCtx.translate(sx, sy);
      outputCtx.rotate((randSpark() - 0.5) * 0.35);
      outputCtx.shadowColor = sparkleCfg.color;
      outputCtx.shadowBlur = Math.max(4, sz * 0.55 * bright);
      outputCtx.globalAlpha = Math.min(1, 0.75 * bright);

      // 4-point star glint
      outputCtx.beginPath();
      outputCtx.moveTo(0, -sz);
      outputCtx.quadraticCurveTo(armW * 0.4, -armW * 0.4, sz, 0);
      outputCtx.quadraticCurveTo(armW * 0.4, armW * 0.4, 0, sz);
      outputCtx.quadraticCurveTo(-armW * 0.4, armW * 0.4, -sz, 0);
      outputCtx.quadraticCurveTo(-armW * 0.4, -armW * 0.4, 0, -sz);
      outputCtx.closePath();
      outputCtx.fillStyle = sparkleCfg.color;
      outputCtx.fill();

      // White center flare
      outputCtx.beginPath();
      outputCtx.arc(0, 0, Math.max(1.2, armW * 0.8), 0, Math.PI * 2);
      outputCtx.fillStyle = '#ffffff';
      outputCtx.fill();
      outputCtx.restore();
    }
    outputCtx.restore();
  }

  // 9. Astral Aura Front Cosmic Stardust, Hollow Rings, 4-Point Glints & Forked Dark Shadow Bolts
  if (uiCfg?.enabled && electricContour.length > 3) {
    const randUF = mulberry32(uiCfg.seed * 9949 + 41);
    const spread = Math.max(14, uiCfg.spread);
    const inten = Math.max(0.25, uiCfg.intensity);
    const theta = uiPhase01 * Math.PI * 2;

    // Optional forked dark anti-aura lightning arcs near lower/side contour
    if (uiCfg.darkSparks) {
      outputCtx.save();
      outputCtx.strokeStyle = '#09090b';
      outputCtx.shadowColor = '#1e1b4b';
      outputCtx.shadowBlur = 5;
      outputCtx.lineCap = 'round';
      outputCtx.lineJoin = 'miter';
      const darkCount = 10;
      for (let i = 0; i < darkCount; i++) {
        const pt = electricContour[Math.floor((i / darkCount) * electricContour.length)];
        const ph = randUF() * Math.PI * 2;
        const jiggle = Math.sin(theta * 2 + ph) * 4;
        let cx = drawPad + pt.x + pt.nx * spread * 0.28;
        let cy = drawPad + pt.y + pt.ny * spread * 0.28;
        outputCtx.lineWidth = 1.8 + randUF() * 1.5;
        outputCtx.globalAlpha = Math.min(0.92, 0.75 * inten);
        outputCtx.beginPath();
        outputCtx.moveTo(cx, cy);
        for (let seg = 1; seg <= 4; seg++) {
          const prevX = cx;
          const prevY = cy;
          cx += pt.nx * (spread * 0.22) + (randUF() - 0.5) * 16 + jiggle * 0.35;
          cy += pt.ny * (spread * 0.16) - 4 + (randUF() - 0.5) * 14;
          outputCtx.lineTo(cx, cy);
          if (seg === 2) {
            // Sharp lightning fork
            outputCtx.moveTo(prevX, prevY);
            outputCtx.lineTo(prevX + pt.nx * spread * 0.2 + (randUF() - 0.5) * 14, prevY - 8 + (randUF() - 0.5) * 12);
            outputCtx.moveTo(cx, cy);
          }
        }
        outputCtx.stroke();
      }
      outputCtx.restore();
    }

    // Rich rising cosmic stardust, pink/cyan bokeh motes, hollow halo rings & bright 4-point cross glints
    const pCount = Math.max(0, Math.round(uiCfg.particles));
    if (pCount > 0) {
      outputCtx.save();
      for (let i = 0; i < pCount; i++) {
        const pt = electricContour[Math.floor(randUF() * electricContour.length)];
        const u = (randUF() + uiPhase01) % 1;
        const fade = Math.sin(u * Math.PI);
        const reach = spread * (0.12 + randUF() * 1.45);
        const sx = drawPad + pt.x + pt.nx * reach + Math.sin(theta + i * 1.7) * 5;
        const sy = drawPad + pt.y + pt.ny * reach - u * spread * 1.95;
        const sz = 0.9 + randUF() * 2.2;
        const kind = i % 10;
        const pCol =
          kind === 1 || kind === 4
            ? uiCfg.energyColor
            : kind === 2 || kind === 7
            ? '#f0abfc'
            : uiCfg.coreColor;

        outputCtx.globalAlpha = Math.min(1, 0.94 * fade * inten);
        if (kind === 0) {
          // Crisp 4-point star glint with bright white center
          const arm = sz * 3.1;
          const thin = Math.max(0.8, arm * 0.16);
          outputCtx.shadowColor = uiCfg.energyColor;
          outputCtx.shadowBlur = 6;
          outputCtx.fillStyle = '#ffffff';
          outputCtx.beginPath();
          outputCtx.moveTo(sx, sy - arm);
          outputCtx.quadraticCurveTo(sx + thin, sy - thin, sx + arm, sy);
          outputCtx.quadraticCurveTo(sx + thin, sy + thin, sx, sy + arm);
          outputCtx.quadraticCurveTo(sx - thin, sy + thin, sx - arm, sy);
          outputCtx.quadraticCurveTo(sx - thin, sy - thin, sx, sy - arm);
          outputCtx.closePath();
          outputCtx.fill();
          outputCtx.shadowBlur = 0;
        } else if (kind === 5) {
          // Tiny luminous cosmic ring
          outputCtx.strokeStyle = pCol;
          outputCtx.lineWidth = Math.max(0.8, sz * 0.42);
          outputCtx.beginPath();
          outputCtx.arc(sx, sy, sz * 1.45, 0, Math.PI * 2);
          outputCtx.stroke();
        } else {
          outputCtx.fillStyle = pCol;
          outputCtx.beginPath();
          outputCtx.arc(sx, sy, sz, 0, Math.PI * 2);
          outputCtx.fill();
        }
      }
      outputCtx.restore();
    }
  }

  // 10. Volumetric God Rays / Haz de Luz Divina
  if (config.godRays?.enabled && config.godRays.intensity > 0) {
    const ang = (config.godRays.angle * Math.PI) / 180;
    const beamCount = 7;
    outputCtx.save();
    outputCtx.globalCompositeOperation = 'lighter';
    outputCtx.translate(pw / 2, ph / 2);
    outputCtx.rotate(ang);
    const span = Math.max(pw, ph) * 1.4;
    for (let i = 0; i < beamCount; i++) {
      const frac = i / (beamCount - 1) - 0.5;
      const x = frac * pw * config.godRays.spread * 1.4;
      const w = (16 + (i % 3) * 12) * Math.max(0.5, config.godRays.spread * 1.6);
      const grad = outputCtx.createLinearGradient(x, -span * 0.6, x, span * 0.6);
      grad.addColorStop(0, config.godRays.color);
      grad.addColorStop(0.55, config.godRays.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      outputCtx.globalAlpha = Math.min(0.65, config.godRays.intensity * 0.28);
      outputCtx.fillStyle = grad;
      outputCtx.fillRect(x - w / 2, -span * 0.6, w, span * 1.2);
    }
    outputCtx.restore();
  }

  // 11. Kinetic Anime Rain Streaks
  if (config.rainStreaks?.enabled && config.rainStreaks.count > 0) {
    const randRain = mulberry32(config.rainStreaks.seed * 5119 + 17);
    const ang = ((90 + config.rainStreaks.angle) * Math.PI) / 180;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const count = Math.max(6, Math.round(config.rainStreaks.count));
    outputCtx.save();
    outputCtx.strokeStyle = config.rainStreaks.color;
    outputCtx.lineCap = 'round';
    outputCtx.globalAlpha = Math.max(0.1, Math.min(1, config.rainStreaks.opacity));
    for (let i = 0; i < count; i++) {
      const rx = drawPad * 0.5 + randRain() * (pw - drawPad);
      const ry = drawPad * 0.5 + randRain() * (ph - drawPad);
      const len = 18 + randRain() * 38;
      outputCtx.lineWidth = 1 + randRain() * 1.4;
      outputCtx.beginPath();
      outputCtx.moveTo(rx, ry);
      outputCtx.lineTo(rx + dx * len, ry + dy * len);
      outputCtx.stroke();
    }
    outputCtx.restore();
  }

  // 12. Soft Floating Snowfall
  if (config.snowfallSoft?.enabled && config.snowfallSoft.count > 0) {
    const randSnow = mulberry32(config.snowfallSoft.seed * 6311 + 23);
    const count = Math.max(6, Math.round(config.snowfallSoft.count));
    const maxR = Math.max(2, config.snowfallSoft.size);
    outputCtx.save();
    outputCtx.fillStyle = '#ffffff';
    for (let i = 0; i < count; i++) {
      const sx = drawPad * 0.4 + randSnow() * (pw - drawPad * 0.8);
      const sy = drawPad * 0.4 + randSnow() * (ph - drawPad * 0.8);
      const r = maxR * (0.4 + randSnow() * 0.75);
      outputCtx.globalAlpha = config.snowfallSoft.opacity * (0.45 + randSnow() * 0.55);
      outputCtx.beginPath();
      outputCtx.arc(sx, sy, r, 0, Math.PI * 2);
      outputCtx.fill();
    }
    outputCtx.restore();
  }

  // 13. Dramatic Radial Spotlight Vignette
  if (config.vignetteDramatic?.enabled && config.vignetteDramatic.intensity > 0) {
    const cx = drawPad + baseCanvas.width / 2;
    const cy = drawPad + baseCanvas.height / 2;
    const maxR = Math.max(baseCanvas.width, baseCanvas.height) * 0.72;
    const innerR = Math.max(8, maxR * Math.max(0.15, config.vignetteDramatic.radius));
    const { canvas: vigCan, ctx: vCtx } = getPooledCanvas('vig_mask', pw, ph, true);
    if (vCtx) {
      const grad = vCtx.createRadialGradient(cx, cy, innerR * 0.35, cx, cy, maxR);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, config.vignetteDramatic.color);
      vCtx.fillStyle = grad;
      vCtx.fillRect(0, 0, pw, ph);
      vCtx.globalCompositeOperation = 'destination-in';
      vCtx.drawImage(baseCanvas, drawPad, drawPad);

      outputCtx.save();
      outputCtx.globalAlpha = Math.max(0.1, Math.min(0.95, config.vignetteDramatic.intensity));
      outputCtx.drawImage(vigCan, 0, 0);
      outputCtx.restore();
    }
  }
}

export function bakeEffectsSession(session: EffectsSession): {
  dataUrl: string;
  canvas: HTMLCanvasElement;
  paddedBounds: { x: number; y: number; width: number; height: number };
} {
  const { outputCanvas, paddedBounds } = session;
  const copy = document.createElement('canvas');
  copy.width = outputCanvas.width;
  copy.height = outputCanvas.height;
  const ctx = copy.getContext('2d');
  if (ctx) {
    ctx.drawImage(outputCanvas, 0, 0);
  }
  const dataUrl = copy.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, copy);
  return { dataUrl, canvas: copy, paddedBounds };
}

export function applyEffectsToFrame(
  project: Project,
  frameIndex: number,
  layerId: string,
  selection: SelectionState | null,
  config: LayerEffectsConfig,
  options?: { periodicPhase01?: number; strictLayerOnly?: boolean }
): {
  dataUrl: string;
  canvas: HTMLCanvasElement;
  paddedBounds: { x: number; y: number; width: number; height: number };
  layerId: string;
  hadSelection: boolean;
  selection: SelectionState | null;
} | null {
  const session = createEffectsSession(
    project,
    frameIndex,
    layerId,
    selection,
    config,
    options?.strictLayerOnly ?? true
  );
  if (!session) return null;
  if (options?.periodicPhase01 !== undefined) {
    renderEffectsPreview(session, {
      periodicPhase01: options.periodicPhase01,
      fastLive: false,
    });
  }
  const { dataUrl, canvas, paddedBounds } = bakeEffectsSession(session);
  return {
    dataUrl,
    canvas,
    paddedBounds,
    layerId: session.layerId,
    hadSelection: session.hadSelection,
    selection: session.selection,
  };
}

interface LoopRamBank {
  configHash: string;
  cycleSec: number;
  slotCount: number;
  frames: (HTMLCanvasElement | null)[];
  bytesPerFrame: number;
  allocatedBytes: number;
  lastUsedAt: number;
}

interface LiveLayerCacheEntry {
  signature: string;
  session: EffectsSession;
  lastConfigHash: string;
  bank: LoopRamBank | null;
  lastUsedAt: number;
}

const MAX_BANK_BYTES_PER_LAYER = 48 * 1024 * 1024; // 48 MB RAM per looping layer
const MAX_TOTAL_LOOP_RAM_BYTES = 140 * 1024 * 1024; // 140 MB RAM global cap
let totalLoopRamBytes = 0;

const liveLayerSessionCache = new Map<string, LiveLayerCacheEntry>();
let effectsPanelLoopBank: { key: string; bank: LoopRamBank } | null = null;

// Per-paint-tick CPU build throttling so at most 1 heavy shader frame builds per RAF tick
let lastBuildTickMs = 0;
let buildsInTick = 0;

function tryAcquireFrameBakeToken(): boolean {
  const now = performance.now();
  if (now - lastBuildTickMs > 12) {
    lastBuildTickMs = now;
    buildsInTick = 0;
  }
  if (buildsInTick >= 1) return false;
  buildsInTick++;
  return true;
}

function releaseLoopBankMemory(bank: LoopRamBank | null | undefined) {
  if (!bank) return;
  totalLoopRamBytes = Math.max(0, totalLoopRamBytes - bank.allocatedBytes);
  bank.frames.fill(null);
  bank.allocatedBytes = 0;
}

function evictExcessLoopRam(protectedBank?: LoopRamBank | null) {
  if (totalLoopRamBytes <= MAX_TOTAL_LOOP_RAM_BYTES) return;
  const candidates: { layerId: string; bank: LoopRamBank; lastUsedAt: number }[] = [];
  liveLayerSessionCache.forEach((entry, layerId) => {
    if (entry.bank && entry.bank !== protectedBank && entry.bank.allocatedBytes > 0) {
      candidates.push({ layerId, bank: entry.bank, lastUsedAt: entry.bank.lastUsedAt });
    }
  });
  candidates.sort((a, b) => a.lastUsedAt - b.lastUsedAt);
  for (const cand of candidates) {
    if (totalLoopRamBytes <= MAX_TOTAL_LOOP_RAM_BYTES) break;
    releaseLoopBankMemory(cand.bank);
    const entry = liveLayerSessionCache.get(cand.layerId);
    if (entry && entry.bank === cand.bank) {
      entry.bank = null;
    }
  }
}

function createLoopBank(
  configHash: string,
  config: LayerEffectsConfig,
  pw: number,
  ph: number
): LoopRamBank {
  const bytesPerFrame = Math.max(1, pw * ph * 4);
  const slotCount = Math.max(
    8,
    Math.min(20, Math.floor(MAX_BANK_BYTES_PER_LAYER / bytesPerFrame))
  );
  return {
    configHash,
    cycleSec: computeEffectsLoopCycleSec(config),
    slotCount,
    frames: new Array<HTMLCanvasElement | null>(slotCount).fill(null),
    bytesPerFrame,
    allocatedBytes: 0,
    lastUsedAt: performance.now(),
  };
}

function findNearestCachedSlot(
  frames: (HTMLCanvasElement | null)[],
  targetIdx: number
): HTMLCanvasElement | null {
  const n = frames.length;
  for (let offset = 1; offset < n; offset++) {
    const f1 = frames[(targetIdx - offset + n) % n];
    if (f1) return f1;
    const f2 = frames[(targetIdx + offset) % n];
    if (f2) return f2;
  }
  return null;
}

function getOrBakeBankFrame(
  session: EffectsSession,
  bank: LoopRamBank,
  timeSec: number
): HTMLCanvasElement {
  bank.lastUsedAt = performance.now();
  const cycleSec = bank.cycleSec || 1.8;
  const phase01 = (((timeSec % cycleSec) + cycleSec) % cycleSec) / cycleSec;
  const slotIdx = Math.floor(phase01 * bank.slotCount) % bank.slotCount;

  const existing = bank.frames[slotIdx];
  if (existing) {
    return existing;
  }

  // Build at most 1 missing frame per animation tick; if busy, reuse nearest cached RAM frame
  const hasAnyCached = bank.allocatedBytes > 0;
  if (hasAnyCached && !tryAcquireFrameBakeToken()) {
    return findNearestCachedSlot(bank.frames, slotIdx) || session.outputCanvas;
  }
  if (!hasAnyCached) {
    // First frame builds immediately so something valid appears right away; still consume token
    tryAcquireFrameBakeToken();
  }

  // Render full-quality crisp HD frame (fastLive: false -> zero blurry downscaling) into RAM bank!
  const slotPhase = slotIdx / bank.slotCount;
  renderEffectsPreview(session, {
    periodicPhase01: slotPhase,
    fastLive: false,
  });

  const baked = document.createElement('canvas');
  baked.width = session.outputCanvas.width;
  baked.height = session.outputCanvas.height;
  const bCtx = baked.getContext('2d');
  if (bCtx) {
    bCtx.drawImage(session.outputCanvas, 0, 0);
  }
  bank.frames[slotIdx] = baked;
  bank.allocatedBytes += bank.bytesPerFrame;
  totalLoopRamBytes += bank.bytesPerFrame;
  evictExcessLoopRam(bank);

  return baked;
}

export function clearEffectsSessionLoopBank() {
  if (effectsPanelLoopBank) {
    releaseLoopBankMemory(effectsPanelLoopBank.bank);
    effectsPanelLoopBank = null;
  }
}

export function clearLiveLayerEffectsCache() {
  liveLayerSessionCache.forEach((entry) => {
    releaseLoopBankMemory(entry.bank);
  });
  liveLayerSessionCache.clear();
  clearEffectsSessionLoopBank();
  scratchCanvasPool.clear();
  totalLoopRamBytes = 0;
}

export function getEffectsSessionLoopFrame(session: EffectsSession, timeSec: number) {
  if (!hasAnyLoopingEffect(session.config)) {
    clearEffectsSessionLoopBank();
    return;
  }
  ensureSessionPadding(session);
  const cfgHash = JSON.stringify(session.config);
  const pw = session.outputCanvas.width;
  const ph = session.outputCanvas.height;
  const key = `${session.layerId}:${pw}x${ph}:${cfgHash}`;

  if (!effectsPanelLoopBank || effectsPanelLoopBank.key !== key) {
    clearEffectsSessionLoopBank();
    effectsPanelLoopBank = {
      key,
      bank: createLoopBank(cfgHash, session.config, pw, ph),
    };
  }

  const frameCanvas = getOrBakeBankFrame(session, effectsPanelLoopBank.bank, timeSec);
  if (frameCanvas !== session.outputCanvas) {
    session.outputCtx.clearRect(0, 0, pw, ph);
    session.outputCtx.drawImage(frameCanvas, 0, 0);
  }
}

const MAX_LIVE_CACHE_ENTRIES = 24;

function evictOldestLiveCacheEntries() {
  if (liveLayerSessionCache.size <= MAX_LIVE_CACHE_ENTRIES) return;
  const entries = Array.from(liveLayerSessionCache.entries()).sort(
    (a, b) => a[1].lastUsedAt - b[1].lastUsedAt
  );
  const toRemove = entries.length - MAX_LIVE_CACHE_ENTRIES;
  for (let i = 0; i < toRemove; i++) {
    const [key, entry] = entries[i];
    releaseLoopBankMemory(entry.bank);
    liveLayerSessionCache.delete(key);
  }
}

function computeElementsSignature(
  width: number,
  height: number,
  elements: CanvasElement[]
): string {
  let sig = `${width}x${height}:${elements.length}`;
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const pts = el.points;
    const ptCount = pts?.length || 0;
    const pFirst = ptCount > 0 ? `${Math.round(pts![0].x)},${Math.round(pts![0].y)}` : '';
    const pLast =
      ptCount > 1
        ? `${Math.round(pts![ptCount - 1].x)},${Math.round(pts![ptCount - 1].y)}`
        : '';
    const bReady = el.dataUrl ? (getCachedBitmap(el.dataUrl) ? '1' : '0') : '';
    sig += `|${el.id}:${el.type}:${Math.round(el.x)},${Math.round(el.y)},${Math.round(
      el.width || 0
    )},${Math.round(el.height || 0)}:${el.fill || ''}:${el.stroke || ''}:${
      el.strokeWidth || 0
    }:${ptCount}:${pFirst}:${pLast}:${el.opacity}:${
      el.isEraser ? 1 : 0
    }:${el.subLayer || ''}:${el.brushStyle || ''}:${el.isInvisibleStroke ? 1 : 0}:${
      el.dataUrl ? el.dataUrl.length : ''
    }:${bReady}`;
  }
  return sig;
}

function captureLayerElementsDirect(
  width: number,
  height: number,
  layerId: string,
  layerEls: CanvasElement[]
): {
  canvas: HTMLCanvasElement;
  bounds: { x: number; y: number; width: number; height: number };
} | null {
  if (layerEls.length === 0) return null;
  const { canvas: fullCanvas, ctx: fCtx } = getPooledCanvas('capture_full', width, height, true);
  if (!fCtx) return null;

  renderOrderedLayerElements(
    fCtx,
    width,
    height,
    { id: layerId, lineArtVisible: true, colorArtVisible: true },
    layerEls,
    false
  );

  const data = fCtx.getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 6) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const pad = 16;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);

  const bw = Math.max(8, maxX - minX + 1);
  const bh = Math.max(8, maxY - minY + 1);

  const crop = document.createElement('canvas');
  crop.width = bw;
  crop.height = bh;
  const cCtx = crop.getContext('2d');
  if (!cCtx) return null;
  cCtx.drawImage(fullCanvas, minX, minY, bw, bh, 0, 0, bw, bh);

  void layerId;
  return {
    canvas: crop,
    bounds: { x: minX, y: minY, width: bw, height: bh },
  };
}

export function getLiveLayerEffectsOutput(
  width: number,
  height: number,
  layerId: string,
  layerEls: CanvasElement[],
  config: LayerEffectsConfig,
  timeSec: number,
  fastLive = true
): {
  canvas: HTMLCanvasElement;
  paddedBounds: { x: number; y: number; width: number; height: number };
} | null {
  if (layerEls.length === 0 || !hasAnyEnabledEffect(config)) return null;

  const signature = computeElementsSignature(width, height, layerEls);
  const cacheKey = `${layerId}::${signature}`;
  const cfgHash = JSON.stringify(config);
  const looping = hasAnyLoopingEffect(config);
  let cached = liveLayerSessionCache.get(cacheKey);

  if (!cached || cached.signature !== signature) {
    if (cached?.bank) {
      releaseLoopBankMemory(cached.bank);
    }
    const captured = captureLayerElementsDirect(width, height, layerId, layerEls);
    if (!captured) return null;

    const merged = mergeEffectsConfig(config);
    const pad = computeRequiredPaddingForPerspective(
      captured.bounds.width,
      captured.bounds.height,
      merged.perspectiveShadow,
      EFFECT_PADDING
    );
    const pw = captured.bounds.width + pad * 2;
    const ph = captured.bounds.height + pad * 2;
    const outputCanvas = document.createElement('canvas');
    outputCanvas.width = pw;
    outputCanvas.height = ph;
    const outputCtx = outputCanvas.getContext('2d');
    if (!outputCtx) return null;

    const session: EffectsSession = {
      layerId,
      bounds: captured.bounds,
      paddedBounds: {
        x: captured.bounds.x - pad,
        y: captured.bounds.y - pad,
        width: pw,
        height: ph,
      },
      sourceCanvas: captured.canvas,
      outputCanvas,
      outputCtx,
      hadSelection: false,
      selection: null,
      config: merged,
    };

    const bank = looping ? createLoopBank(cfgHash, session.config, pw, ph) : null;
    cached = {
      signature,
      session,
      lastConfigHash: cfgHash,
      bank,
      lastUsedAt: performance.now(),
    };
    liveLayerSessionCache.set(cacheKey, cached);
    evictOldestLiveCacheEntries();

    if (!fastLive) {
      renderEffectsPreview(session, { timeSec: looping ? timeSec : undefined, fastLive: false });
      return {
        canvas: session.outputCanvas,
        paddedBounds: session.paddedBounds,
      };
    }

    if (bank) {
      const frameCanvas = getOrBakeBankFrame(session, bank, timeSec);
      return {
        canvas: frameCanvas,
        paddedBounds: session.paddedBounds,
      };
    }

    renderEffectsPreview(session, { fastLive: false });
    return {
      canvas: session.outputCanvas,
      paddedBounds: session.paddedBounds,
    };
  }

  cached.lastUsedAt = performance.now();

  if (cached.lastConfigHash !== cfgHash) {
    releaseLoopBankMemory(cached.bank);
    cached.session.config = mergeEffectsConfig(config);
    ensureSessionPadding(cached.session);
    cached.lastConfigHash = cfgHash;
    if (looping) {
      cached.bank = createLoopBank(
        cfgHash,
        cached.session.config,
        cached.session.outputCanvas.width,
        cached.session.outputCanvas.height
      );
    } else {
      cached.bank = null;
      renderEffectsPreview(cached.session, { fastLive: false });
    }
  } else if (looping && !cached.bank) {
    cached.bank = createLoopBank(
      cfgHash,
      cached.session.config,
      cached.session.outputCanvas.width,
      cached.session.outputCanvas.height
    );
  } else if (!looping && cached.bank) {
    releaseLoopBankMemory(cached.bank);
    cached.bank = null;
    renderEffectsPreview(cached.session, { fastLive: false });
  }

  if (!fastLive && looping) {
    renderEffectsPreview(cached.session, { timeSec, fastLive: false });
    return {
      canvas: cached.session.outputCanvas,
      paddedBounds: cached.session.paddedBounds,
    };
  }

  if (looping && cached.bank) {
    const frameCanvas = getOrBakeBankFrame(cached.session, cached.bank, timeSec);
    return {
      canvas: frameCanvas,
      paddedBounds: cached.session.paddedBounds,
    };
  }

  return {
    canvas: cached.session.outputCanvas,
    paddedBounds: cached.session.paddedBounds,
  };
}

