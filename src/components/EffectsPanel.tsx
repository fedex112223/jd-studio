import React, { useEffect, useRef, useState } from 'react';
import {
  Aperture,
  Award,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  CircleDot,
  CloudRain,
  CloudSnow,
  Contrast,
  Copy,
  Droplet,
  Film,
  Flame,
  Grid,
  GripHorizontal,
  Infinity as InfinityIcon,
  Layers,
  Monitor,
  Moon,
  MoveRight,
  Palette,
  Pause,
  PenTool,
  Play,
  Rainbow,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Snowflake,
  Sparkles,
  Square,
  Sun,
  Thermometer,
  Trash2,
  Tv,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { EffectLoopConfig, FrameScopeMode, LayerEffectsConfig } from '../types/animation';
import {
  ATMOSPHERE_FILTER_PRESETS,
  createDefaultEffectsConfig,
  hasAnyLoopingEffect,
} from '../utils/layerEffects';
import { useScreenAdapter } from '../hooks/useScreenAdapter';
import { EffectPreviewBadge } from './EffectPreviewBadge';

type EffectCategoryId = 'all' | 'auras' | 'depth' | 'glitch' | 'style' | 'weather';

const GLOW_SWATCHES = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#ef4444', '#ffffff', '#0f172a'];

type EffectTabId =
  | 'outerGlow'
  | 'electricAura'
  | 'fireAura'
  | 'kaiokenAura'
  | 'roseFlameAura'
  | 'ultraInstinctAura'
  | 'innerGlow'
  | 'dropShadow'
  | 'perspectiveShadow'
  | 'outline'
  | 'bevelEmboss'
  | 'gradientOverlay'
  | 'bloom'
  | 'starSparkle'
  | 'motionBlur'
  | 'radialSpeed'
  | 'glitchScan'
  | 'crtRetro'
  | 'chromatic'
  | 'halftone'
  | 'posterize'
  | 'duotone'
  | 'sketchContour'
  | 'vortexSwirl'
  | 'waveDistort'
  | 'heatWave'
  | 'frostedGlass'
  | 'blur'
  | 'pixelate'
  | 'glitchRgbBlocks'
  | 'prismRefraction'
  | 'mirrorEcho'
  | 'neonEdgeTrace'
  | 'vignetteDramatic'
  | 'filmGrainCinema'
  | 'sepiaVintage'
  | 'thermalVision'
  | 'negativeInvert'
  | 'rainStreaks'
  | 'snowfallSoft'
  | 'godRays'
  | 'watercolorEdge'
  | 'goldFoil'
  | 'kaleidoMirror'
  | 'atmosphereFilter';

interface EffectsPanelProps {
  config: LayerEffectsConfig;
  onChangeConfig: (next: LayerEffectsConfig) => void;
  totalFrames: number;
  currentFrameIndex: number;
  isDrawingOnly: boolean;
  scopeMode: FrameScopeMode;
  onChangeScopeMode: (mode: FrameScopeMode) => void;
  scopeCount: number;
  onChangeScopeCount: (count: number) => void;
  customFrames: number[];
  onToggleCustomFrame: (idx: number) => void;
  onApply: () => void;
  onCancel: () => void;
  hasLiveOnLayer?: boolean;
  isLoopPreviewPlaying?: boolean;
  onToggleLoopPreview?: () => void;
  onActivateLive?: () => void;
  onClearLive?: () => void;
}

export const EffectsPanel: React.FC<EffectsPanelProps> = ({
  config,
  onChangeConfig,
  totalFrames,
  currentFrameIndex,
  isDrawingOnly,
  scopeMode,
  onChangeScopeMode,
  scopeCount,
  onChangeScopeCount,
  customFrames,
  onToggleCustomFrame,
  onApply,
  onCancel,
  hasLiveOnLayer = false,
  isLoopPreviewPlaying = true,
  onToggleLoopPreview,
  onActivateLive,
  onClearLive,
}) => {
  const screen = useScreenAdapter();
  const [activeTab, setActiveTab] = useState<EffectTabId>('outerGlow');
  const [effectCategory, setEffectCategory] = useState<EffectCategoryId>('all');
  const [collapsed, setCollapsed] = useState(false);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const panelW = Math.min(576, Math.max(240, screen.width - 16));
    const maxX = Math.max(0, Math.floor((screen.width - 16 - panelW) / 2));
    const minY = -(screen.visualHeight - 130);
    setDragOffset((prev) => ({
      x: Math.max(-maxX, Math.min(maxX, prev.x)),
      y: Math.max(minY, Math.min(6, prev.y)),
    }));
  }, [screen.width, screen.visualHeight]);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
    };
  }, []);

  const handleHeaderDragDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.stopPropagation();
    dragCleanupRef.current?.();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = dragOffset.x;
    const origY = dragOffset.y;
    const onMove = (me: PointerEvent) => {
      const dx = origX + (me.clientX - startX);
      const dy = origY + (me.clientY - startY);
      const panelW = Math.min(576, Math.max(240, screen.width - 16));
      const maxX = Math.max(0, Math.floor((screen.width - 16 - panelW) / 2));
      const minY = -(screen.visualHeight - 130);
      setDragOffset({
        x: Math.max(-maxX, Math.min(maxX, dx)),
        y: Math.max(minY, Math.min(6, dy)),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dragCleanupRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    dragCleanupRef.current = onUp;
  };

  const effectTabs: {
    id: EffectTabId;
    label: string;
    category: Exclude<EffectCategoryId, 'all'>;
    enabled: boolean;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'atmosphereFilter', label: 'Filtros', category: 'weather', enabled: Boolean(config.atmosphereFilter?.enabled), icon: Moon },
    { id: 'outerGlow', label: 'Resp. Exterior', category: 'auras', enabled: config.outerGlow.enabled, icon: Sun },
    { id: 'electricAura', label: 'Borde Eléctrico', category: 'auras', enabled: config.electricAura.enabled, icon: Zap },
    { id: 'fireAura', label: 'Aura de Fuego', category: 'auras', enabled: config.fireAura.enabled, icon: Flame },
    { id: 'kaiokenAura', label: 'Dual Carmesí', category: 'auras', enabled: config.kaiokenAura.enabled, icon: Flame },
    { id: 'roseFlameAura', label: 'Llama Estilizada', category: 'auras', enabled: config.roseFlameAura.enabled, icon: Flame },
    { id: 'ultraInstinctAura', label: 'Aura Astral', category: 'auras', enabled: config.ultraInstinctAura.enabled, icon: Sparkles },
    { id: 'innerGlow', label: 'Resp. Interior', category: 'auras', enabled: config.innerGlow.enabled, icon: Sparkles },
    { id: 'bloom', label: 'Neón / Bloom', category: 'auras', enabled: config.bloom.enabled, icon: Zap },
    { id: 'neonEdgeTrace', label: 'Trazo Neón', category: 'auras', enabled: config.neonEdgeTrace.enabled, icon: Zap },
    { id: 'starSparkle', label: 'Destellos', category: 'auras', enabled: config.starSparkle.enabled, icon: Sparkles },
    { id: 'dropShadow', label: 'Sombra', category: 'depth', enabled: config.dropShadow.enabled, icon: Layers },
    {
      id: 'perspectiveShadow',
      label: 'Sombra Persp.',
      category: 'depth',
      enabled: Boolean(config.perspectiveShadow?.enabled),
      icon: MoveRight,
    },
    { id: 'outline', label: 'Contorno', category: 'depth', enabled: config.outline.enabled, icon: Square },
    { id: 'bevelEmboss', label: 'Relieve 3D', category: 'depth', enabled: config.bevelEmboss.enabled, icon: Box },
    { id: 'gradientOverlay', label: 'Degradado', category: 'depth', enabled: config.gradientOverlay.enabled, icon: Sliders },
    { id: 'goldFoil', label: 'Oro Metálico', category: 'depth', enabled: config.goldFoil.enabled, icon: Sparkles },
    { id: 'mirrorEcho', label: 'Eco Ghost', category: 'depth', enabled: config.mirrorEcho.enabled, icon: Copy },
    { id: 'motionBlur', label: 'Des. Movimiento', category: 'weather', enabled: config.motionBlur.enabled, icon: MoveRight },
    { id: 'radialSpeed', label: 'Zoom Velocidad', category: 'weather', enabled: config.radialSpeed.enabled, icon: Wind },
    { id: 'glitchScan', label: 'Cyber Glitch', category: 'glitch', enabled: config.glitchScan.enabled, icon: Tv },
    { id: 'glitchRgbBlocks', label: 'Bloques Glitch', category: 'glitch', enabled: config.glitchRgbBlocks.enabled, icon: Tv },
    { id: 'crtRetro', label: 'TV Retro CRT', category: 'glitch', enabled: config.crtRetro.enabled, icon: Monitor },
    { id: 'chromatic', label: 'Glitch RGB', category: 'glitch', enabled: config.chromatic.enabled, icon: Film },
    { id: 'pixelate', label: 'Pixelado', category: 'glitch', enabled: config.pixelate.enabled, icon: Grid },
    { id: 'filmGrainCinema', label: 'Grano 35mm', category: 'glitch', enabled: config.filmGrainCinema.enabled, icon: Film },
    { id: 'halftone', label: 'Semitono Cómic', category: 'style', enabled: config.halftone.enabled, icon: CircleDot },
    { id: 'posterize', label: 'Cel-Shade', category: 'style', enabled: config.posterize.enabled, icon: Palette },
    { id: 'duotone', label: 'Duotono', category: 'style', enabled: config.duotone.enabled, icon: Contrast },
    { id: 'sketchContour', label: 'Tinta Boceto', category: 'style', enabled: config.sketchContour.enabled, icon: PenTool },
    { id: 'watercolorEdge', label: 'Borde Acuarela', category: 'style', enabled: config.watercolorEdge.enabled, icon: Droplet },
    { id: 'sepiaVintage', label: 'Sepia Clásico', category: 'style', enabled: config.sepiaVintage.enabled, icon: Award },
    { id: 'thermalVision', label: 'Visión Térmica', category: 'style', enabled: config.thermalVision.enabled, icon: Thermometer },
    { id: 'negativeInvert', label: 'Negativo Impacto', category: 'style', enabled: config.negativeInvert.enabled, icon: ShieldAlert },
    { id: 'vortexSwirl', label: 'Vórtice', category: 'style', enabled: config.vortexSwirl.enabled, icon: RefreshCw },
    { id: 'waveDistort', label: 'Ondas Agua', category: 'weather', enabled: config.waveDistort.enabled, icon: Waves },
    { id: 'heatWave', label: 'Onda Calor', category: 'weather', enabled: config.heatWave.enabled, icon: Flame },
    { id: 'frostedGlass', label: 'Cristal Hielo', category: 'weather', enabled: config.frostedGlass.enabled, icon: Snowflake },
    { id: 'blur', label: 'Desenfoque', category: 'depth', enabled: config.blur.enabled, icon: Droplet },
    { id: 'prismRefraction', label: 'Prisma Arcoíris', category: 'auras', enabled: config.prismRefraction.enabled, icon: Rainbow },
    { id: 'vignetteDramatic', label: 'Viñeta Cine', category: 'weather', enabled: config.vignetteDramatic.enabled, icon: Moon },
    { id: 'rainStreaks', label: 'Lluvia Cinética', category: 'weather', enabled: config.rainStreaks.enabled, icon: CloudRain },
    { id: 'snowfallSoft', label: 'Nieve Suave', category: 'weather', enabled: config.snowfallSoft.enabled, icon: CloudSnow },
    { id: 'godRays', label: 'Rayos de Luz', category: 'weather', enabled: config.godRays.enabled, icon: Sun },
    { id: 'kaleidoMirror', label: 'Caleidoscopio', category: 'style', enabled: config.kaleidoMirror.enabled, icon: Aperture },
  ];

  const activeEffectsCount = effectTabs.filter((t) => t.enabled).length;
  const visibleEffectTabs =
    effectCategory === 'all'
      ? effectTabs
      : effectTabs.filter((t) => t.category === effectCategory);
  const categoryLabels: { id: EffectCategoryId; label: string }[] = [
    { id: 'all', label: `Todos (${effectTabs.length})` },
    { id: 'auras', label: 'Auras' },
    { id: 'depth', label: '3D / Sombra' },
    { id: 'glitch', label: 'Glitch' },
    { id: 'style', label: 'Estilo' },
    { id: 'weather', label: 'Clima / Luz' },
  ];

  const applyPreset = (
    presetId:
      | 'kaiokenLive'
      | 'roseLive'
      | 'uiLive'
      | 'electric'
      | 'fire'
      | 'fireHeatLive'
      | 'neon'
      | 'aura'
      | 'comic'
      | 'glitch'
      | 'speed'
      | 'bevel'
      | 'vhs'
      | 'cel'
      | 'sketch'
      | 'vortex'
      | 'sticker'
      | 'rgb'
      | 'pixel'
      | 'perspectiveShadowPreset'
      | 'reset'
  ) => {
    const base = createDefaultEffectsConfig();
    base.outerGlow.enabled = false;
    if (presetId === 'kaiokenLive') {
      base.kaiokenAura = {
        enabled: true,
        outerColor: '#ef0022',
        innerColor: '#8b5cf6',
        spread: 38,
        turbulence: 1.15,
        intensity: 1.2,
        particles: 44,
        seed: 3,
        loop: { enabled: true, speed: 1.2 },
      };
      base.heatWave = {
        enabled: true,
        intensity: 7,
        frequency: 4,
        turbulence: 0.45,
        seed: 2,
        loop: { enabled: true, speed: 1.2 },
      };
      setActiveTab('kaiokenAura');
    } else if (presetId === 'roseLive') {
      base.roseFlameAura = {
        enabled: true,
        color: '#e879f9',
        haloColor: '#23162d',
        height: 46,
        detail: 1.15,
        intensity: 1.15,
        seed: 5,
        loop: { enabled: true, speed: 1.1 },
      };
      base.bloom = {
        enabled: true,
        radius: 10,
        intensity: 0.4,
        loop: { enabled: true, speed: 1.0 },
      };
      setActiveTab('roseFlameAura');
    } else if (presetId === 'uiLive') {
      base.ultraInstinctAura = {
        enabled: true,
        coreColor: '#ffffff',
        energyColor: '#38bdf8',
        outerColor: '#9333ea',
        spread: 42,
        intensity: 1.25,
        particles: 54,
        darkSparks: true,
        seed: 7,
        loop: { enabled: true, speed: 1.15 },
      };
      base.bloom = {
        enabled: true,
        radius: 14,
        intensity: 0.55,
        loop: { enabled: true, speed: 1.1 },
      };
      setActiveTab('ultraInstinctAura');
    } else if (presetId === 'fireHeatLive') {
      base.fireAura = {
        enabled: true,
        color: '#f97316',
        innerColor: '#fde047',
        height: 38,
        turbulence: 1.2,
        intensity: 1.2,
        density: 28,
        seed: 1,
        loop: { enabled: true, speed: 1.2 },
      };
      base.heatWave = {
        enabled: true,
        intensity: 14,
        frequency: 4.5,
        turbulence: 0.65,
        seed: 1,
        loop: { enabled: true, speed: 1.2 },
      };
      base.outerGlow = {
        enabled: true,
        color: '#fb923c',
        radius: 24,
        intensity: 0.9,
        loop: { enabled: true, speed: 1.1 },
      };
      setActiveTab('heatWave');
    } else if (presetId === 'electric') {
      base.electricAura = {
        enabled: true,
        color: '#38bdf8',
        magnitude: 30,
        distortion: 1.15,
        light: 1.3,
        density: 24,
        thickness: 2.4,
        seed: Math.floor(Math.random() * 90) + 1,
        loop: { enabled: true, speed: 1 },
      };
      setActiveTab('electricAura');
    } else if (presetId === 'fire') {
      base.fireAura = {
        enabled: true,
        color: '#f97316',
        innerColor: '#fde047',
        height: 40,
        turbulence: 1.15,
        intensity: 1.25,
        density: 28,
        seed: Math.floor(Math.random() * 90) + 1,
      };
      base.bloom = { enabled: true, radius: 12, intensity: 0.45 };
      setActiveTab('fireAura');
    } else if (presetId === 'neon') {
      base.outerGlow = { enabled: true, color: '#38bdf8', radius: 28, intensity: 1.2 };
      base.innerGlow = { enabled: true, color: '#e0f2fe', radius: 10, intensity: 0.7 };
      base.bloom = { enabled: true, radius: 14, intensity: 0.75 };
      base.starSparkle = { enabled: true, count: 10, size: 16, brightness: 1.0, color: '#bae6fd', seed: 3 };
      setActiveTab('outerGlow');
    } else if (presetId === 'aura') {
      base.outerGlow = { enabled: true, color: '#a78bfa', radius: 34, intensity: 1.1 };
      base.innerGlow = { enabled: true, color: '#f472b6', radius: 20, intensity: 0.85 };
      setActiveTab('innerGlow');
    } else if (presetId === 'comic') {
      base.halftone = { enabled: true, dotSize: 6, angle: 30, contrast: 1.35, color: '#0f172a', mix: 0.85 };
      base.outline = { enabled: true, color: '#0f172a', width: 5 };
      setActiveTab('halftone');
    } else if (presetId === 'glitch') {
      base.glitchScan = {
        enabled: true,
        intensity: 1.1,
        sliceHeight: 10,
        rgbSplit: 10,
        scanlines: 0.45,
        seed: Math.floor(Math.random() * 90) + 1,
      };
      setActiveTab('glitchScan');
    } else if (presetId === 'speed') {
      base.radialSpeed = { enabled: true, intensity: 0.95, radius: 32, centerX: 0.5, centerY: 0.5 };
      setActiveTab('radialSpeed');
    } else if (presetId === 'bevel') {
      base.bevelEmboss = { enabled: true, depth: 8, angle: 135, highlightOpacity: 0.85, shadowOpacity: 0.7 };
      base.dropShadow = { enabled: true, color: '#0f172a', blur: 10, offsetX: 6, offsetY: 8, opacity: 0.45 };
      setActiveTab('bevelEmboss');
    } else if (presetId === 'vhs') {
      base.crtRetro = { enabled: true, scanlineOpacity: 0.5, phosphorGlow: 0.85, vhsNoise: 0.35, seed: 7 };
      base.chromatic = { enabled: true, shift: 5 };
      setActiveTab('crtRetro');
    } else if (presetId === 'cel') {
      base.posterize = { enabled: true, levels: 4, saturation: 1.3, contrast: 1.2 };
      base.outline = { enabled: true, color: '#0f172a', width: 4 };
      setActiveTab('posterize');
    } else if (presetId === 'sketch') {
      base.sketchContour = { enabled: true, threshold: 40, edgeStrength: 1.35, inkColor: '#0f172a', paperBlend: 0.8 };
      setActiveTab('sketchContour');
    } else if (presetId === 'vortex') {
      base.vortexSwirl = { enabled: true, angle: 120, radius: 0.85, centerX: 0.5, centerY: 0.5 };
      setActiveTab('vortexSwirl');
    } else if (presetId === 'sticker') {
      base.outline = { enabled: true, color: '#ffffff', width: 9 };
      base.dropShadow = { enabled: true, color: '#0f172a', blur: 12, offsetX: 6, offsetY: 10, opacity: 0.45 };
      setActiveTab('outline');
    } else if (presetId === 'rgb') {
      base.chromatic = { enabled: true, shift: 10 };
      base.bloom = { enabled: true, radius: 10, intensity: 0.5 };
      setActiveTab('chromatic');
    } else if (presetId === 'pixel') {
      base.pixelate = { enabled: true, size: 10 };
      base.outline = { enabled: true, color: '#0f172a', width: 4 };
      setActiveTab('pixelate');
    } else if (presetId === 'perspectiveShadowPreset') {
      base.perspectiveShadow = {
        enabled: true,
        color: '#0f172a',
        direction: 'back',
        angle: 38,
        length: 0.58,
        perspective: -0.38,
        offsetX: 0,
        offsetY: 0,
        blur: 10,
        opacity: 0.6,
        distanceFade: 0.52,
      };
      setActiveTab('perspectiveShadow');
    }
    onChangeConfig(base);
  };

  const scopeSummary = () => {
    if (isDrawingOnly || totalFrames <= 1 || scopeMode === 'current') {
      return `Solo keyframe F${currentFrameIndex + 1}`;
    }
    if (scopeMode === 'all') {
      return `Todos los keyframes (${totalFrames})`;
    }
    if (scopeMode === 'count') {
      const end = Math.min(totalFrames, currentFrameIndex + Math.max(1, scopeCount));
      return `F${currentFrameIndex + 1}–F${end} (${end - currentFrameIndex} keyframes)`;
    }
    return `${customFrames.length} ${customFrames.length === 1 ? 'keyframe elegido' : 'keyframes elegidos'}`;
  };

  const defaultAtmosphereFilter =
    createDefaultEffectsConfig().atmosphereFilter!;
  const defaultPerspectiveShadow =
    createDefaultEffectsConfig().perspectiveShadow!;

  const getTabEntry = (tabId: EffectTabId) => {
    if (tabId === 'atmosphereFilter') {
      return config.atmosphereFilter ?? defaultAtmosphereFilter;
    }
    if (tabId === 'perspectiveShadow') {
      return config.perspectiveShadow ?? defaultPerspectiveShadow;
    }
    return config[tabId];
  };

  const toggleTabEnabled = (tabId: EffectTabId) => {
    const next = { ...config };
    const currentEntry = getTabEntry(tabId);
    next[tabId] = { ...currentEntry, enabled: !currentEntry.enabled } as never;
    onChangeConfig(next);
  };

  const getTabLoop = (tabId: EffectTabId): EffectLoopConfig => {
    const entry = getTabEntry(tabId) as { loop?: EffectLoopConfig };
    return {
      enabled: Boolean(entry?.loop?.enabled),
      speed: typeof entry?.loop?.speed === 'number' ? entry.loop.speed : 1,
    };
  };

  const updateTabLoop = (tabId: EffectTabId, patch: Partial<EffectLoopConfig>, autoEnable = true) => {
    const prevLoop = getTabLoop(tabId);
    const nextLoop: EffectLoopConfig = {
      enabled: patch.enabled ?? prevLoop.enabled,
      speed: patch.speed ?? prevLoop.speed,
    };
    const next = { ...config };
    const currentEntry = getTabEntry(tabId);
    next[tabId] = {
      ...currentEntry,
      ...(autoEnable && nextLoop.enabled ? { enabled: true } : {}),
      loop: nextLoop,
    } as never;
    onChangeConfig(next);
  };

  const anyLoopActive = hasAnyLoopingEffect(config);

  const toggleAllActiveLoops = () => {
    const enabledKeys = (Object.keys(config) as EffectTabId[]).filter(
      (k) => Boolean(config[k]?.enabled)
    );
    if (enabledKeys.length === 0) {
      updateTabLoop(activeTab, { enabled: true }, true);
      return;
    }
    const allLooping = enabledKeys.every((k) => Boolean(config[k]?.loop?.enabled));
    const next = { ...config };
    enabledKeys.forEach((k) => {
      const prevLoop = getTabLoop(k);
      const currentEntry = getTabEntry(k);
      next[k] = {
        ...currentEntry,
        loop: { ...prevLoop, enabled: !allLooping },
      } as never;
    });
    onChangeConfig(next);
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      style={{
        left: `calc(50% + ${dragOffset.x}px)`,
        bottom: `${Math.max(8, 12 - dragOffset.y)}px`,
        transform: 'translateX(-50%)',
        width: 'min(36rem, calc(var(--app-vw, 100vw) - 16px))',
      }}
      className="fixed z-40 max-h-[calc(var(--app-vh,100dvh)-84px)] frosted-matte border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col safe-pb"
    >
      {/* Top Action Header (Draggable) */}
      <div
        onPointerDown={handleHeaderDragDown}
        style={{ touchAction: 'none' }}
        className="flex items-center justify-between gap-1.5 px-3 py-2 border-b border-white/10 cursor-grab active:cursor-grabbing select-none shrink-0"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          <Sparkles className="w-4 h-4 text-neutral-300 shrink-0" />
          <span className="text-xs sm:text-sm font-bold text-white whitespace-nowrap truncate">
            Efectos
          </span>
          {activeEffectsCount > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-emerald-300 whitespace-nowrap shrink-0">
              · {activeEffectsCount} activos
            </span>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 min-h-[34px] min-w-[34px] flex items-center justify-center studio-interactive"
            title={collapsed ? 'Expandir controles' : 'Minimizar para ver lienzo'}
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {anyLoopActive && onToggleLoopPreview && (
            <button
              onClick={onToggleLoopPreview}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 min-h-[34px] studio-interactive ${
                isLoopPreviewPlaying
                  ? 'bg-neutral-800/30 border border-neutral-400/60 text-neutral-200'
                  : 'bg-neutral-800 text-neutral-300'
              }`}
              title={isLoopPreviewPlaying ? 'Pausar bucle en vivo' : 'Reanudar bucle en vivo'}
            >
              {isLoopPreviewPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 icon-anim-play" />}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasLiveOnLayer && onClearLive && (
            <button
              onClick={onClearLive}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-xs font-semibold min-h-[38px] flex items-center justify-center studio-interactive"
              title={`Quitar efecto en vivo (${scopeSummary()})`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={onCancel}
            className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white text-xs font-semibold min-h-[38px] flex items-center gap-1 whitespace-nowrap studio-interactive"
            title="Cerrar"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          {onActivateLive && (
            <button
              onClick={onActivateLive}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-xs font-semibold min-h-[38px] flex items-center gap-1 whitespace-nowrap shadow-lg shadow-black/30 studio-sheen-btn"
              title={`Aplicar En Vivo en: ${scopeSummary()}`}
            >
              <InfinityIcon className="w-3.5 h-3.5 icon-anim-spark" />
              <span>En Vivo</span>
            </button>
          )}

          <button
            onClick={onApply}
            className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold min-h-[38px] flex items-center gap-1 whitespace-nowrap studio-interactive"
            title={`Hornear efecto estático en: ${scopeSummary()}`}
          >
            <Check className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Hornear</span>
          </button>
        </div>
      </div>

      {/* Keyframe Scope Selector (applies to both En Vivo and Hornear) */}
      {!collapsed && !isDrawingOnly && totalFrames > 1 && (
        <div className="px-3 py-2 bg-neutral-950/85 border-b border-white/10 space-y-2 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] text-neutral-300">
              <Film className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span className="font-semibold text-neutral-200">Keyframes</span>
              <span className="text-neutral-500">·</span>
              <span className="text-neutral-400 font-mono tabular-nums">{scopeSummary()}</span>
            </div>
            <div className="grid grid-cols-4 gap-1 bg-neutral-900 p-0.5 rounded-xl border border-neutral-800">
              {(
                [
                  { id: 'current', label: `Solo F${currentFrameIndex + 1}` },
                  { id: 'count', label: 'Algunos' },
                  { id: 'custom', label: 'Elegir' },
                  { id: 'all', label: `Todos (${totalFrames})` },
                ] as { id: FrameScopeMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeScopeMode(opt.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[28px] studio-interactive ${
                    scopeMode === opt.id
                      ? 'bg-neutral-700 text-white shadow-sm'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {scopeMode === 'count' && (
            <div className="flex items-center justify-between bg-neutral-900 rounded-xl px-3 py-1.5 border border-neutral-800">
              <span className="text-xs text-neutral-300">
                Desde F{currentFrameIndex + 1} hasta F
                {Math.min(totalFrames, currentFrameIndex + scopeCount)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeScopeCount(Math.max(1, scopeCount - 1))}
                  className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-bold"
                >
                  -
                </button>
                <span className="text-xs font-mono tabular-nums text-neutral-200 w-8 text-center">
                  {scopeCount}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeScopeCount(
                      Math.min(totalFrames - currentFrameIndex, scopeCount + 1)
                    )
                  }
                  className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-bold"
                >
                  +
                </button>
              </div>
            </div>
          )}

          {scopeMode === 'custom' && (
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pt-0.5">
              {Array.from({ length: totalFrames }, (_, idx) => {
                const picked = customFrames.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onToggleCustomFrame(idx)}
                    className={`min-w-[34px] h-8 px-2 rounded-lg text-xs font-mono tabular-nums font-semibold border studio-interactive ${
                      picked
                        ? 'bg-neutral-700 border-neutral-400 text-white'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    F{idx + 1}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!collapsed && (
        <div className="p-3 space-y-2.5 flex-1 min-h-0 touch-scroll-y">
          {/* Quick 1-Tap Presets */}
          <div className="flex items-center gap-1.5 touch-scroll-x pb-0.5">
            <button
              onClick={toggleAllActiveLoops}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1 studio-interactive ${
                anyLoopActive
                  ? 'bg-neutral-700 border-neutral-400 text-white'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:bg-neutral-700'
              }`}
              title="Activar o desactivar bucle en tiempo real para todos los efectos activos"
            >
              <InfinityIcon className="w-3.5 h-3.5 icon-anim-spark" /> Bucle en Activos
            </button>
            <button
              onClick={() => {
                setActiveTab('atmosphereFilter');
                const curAtmo = config.atmosphereFilter ?? defaultAtmosphereFilter;
                if (!curAtmo.enabled) {
                  onChangeConfig({
                    ...config,
                    atmosphereFilter: { ...curAtmo, enabled: true },
                  });
                }
              }}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1 studio-interactive ${
                config.atmosphereFilter?.enabled || activeTab === 'atmosphereFilter'
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700'
              }`}
              title="Abrir los 10 filtros de ambiente (Nocturno, Diurno, Tarde, Amanecer, etc.)"
            >
              <Moon className="w-3.5 h-3.5 text-sky-300" /> Filtros (10)
            </button>
            {(
              [
                { id: 'kaiokenLive', label: 'Dual Carmesí Vivo' },
                { id: 'roseLive', label: 'Llama Estilizada Vivo' },
                { id: 'uiLive', label: 'Aura Astral Vivo' },
                { id: 'fireHeatLive', label: 'Aura Calor Vivo' },
                { id: 'electric', label: 'Aura Eléctrica' },
                { id: 'fire', label: 'Aura Fuego' },
                { id: 'neon', label: 'Neón Azul' },
                { id: 'comic', label: 'Cómic Manga' },
                { id: 'glitch', label: 'Cyber Glitch' },
                { id: 'speed', label: 'Velocidad' },
                { id: 'bevel', label: 'Relieve 3D' },
                { id: 'vhs', label: 'Retro VHS' },
                { id: 'cel', label: 'Cel-Shade' },
                { id: 'sketch', label: 'Tinta Boceto' },
                { id: 'vortex', label: 'Vórtice' },
                { id: 'aura', label: 'Aura Doble' },
                { id: 'sticker', label: 'Sticker' },
                { id: 'perspectiveShadowPreset', label: 'Sombra Paralela' },
                { id: 'rgb', label: 'Glitch RGB' },
                { id: 'pixel', label: 'Retro Pixel' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 min-h-[34px] studio-interactive ${
                  preset.id === 'kaiokenLive'
                    ? 'bg-neutral-800/25 border border-neutral-500/50 hover:bg-neutral-800/40 text-neutral-200'
                    : preset.id === 'roseLive'
                    ? 'bg-neutral-800/25 border border-neutral-500/50 hover:bg-neutral-800/40 text-neutral-200'
                    : preset.id === 'uiLive'
                    ? 'bg-neutral-800/25 border border-neutral-400/50 hover:bg-neutral-800/40 text-neutral-200'
                    : preset.id === 'fireHeatLive'
                    ? 'bg-neutral-800/25 border border-neutral-500/50 hover:bg-neutral-800/40 text-neutral-200'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
                }`}
              >
                {preset.label}
              </button>
            ))}
            <button
              onClick={() => applyPreset('reset')}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-950 border border-neutral-800 hover:bg-neutral-800 text-neutral-400 text-[11px] font-semibold whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1 studio-interactive"
              title="Desactivar todos los efectos"
            >
              <RotateCcw className="w-3 h-3 icon-anim-undo" /> Limpiar
            </button>
          </div>

          {/* Category Filter Bar */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 effects-scrollbar">
            {categoryLabels.map((cat) => {
              const isActiveCat = effectCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setEffectCategory(cat.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isActiveCat
                      ? 'bg-white text-neutral-950 shadow-sm'
                      : 'bg-neutral-900/90 text-neutral-400 hover:text-white hover:bg-neutral-800 border border-white/5'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Scrollable Effect Rectangles with Live Animated Preview Icons */}
          <div
            data-testid="effects-rect-scrollbar"
            className="max-h-[214px] sm:max-h-[246px] overflow-y-auto effects-scrollbar pr-1 grid grid-cols-1 xs:grid-cols-2 gap-1.5"
          >
            {visibleEffectTabs.map((t) => {
              const isSelected = activeTab === t.id;
              const isLoop = Boolean(config[t.id]?.loop?.enabled);
              return (
                <div
                  key={t.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActiveTab(t.id);
                    if (!t.enabled) toggleTabEnabled(t.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveTab(t.id);
                      if (!t.enabled) toggleTabEnabled(t.id);
                    }
                  }}
                  className={`group min-h-[50px] px-2 py-1.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer select-none transition-all ${
                    isSelected
                      ? 'bg-neutral-800/95 border-white/45 shadow-[0_6px_18px_-8px_rgba(0,0,0,0.85)]'
                      : t.enabled
                      ? 'bg-emerald-950/35 border-emerald-400/40 hover:bg-emerald-950/55'
                      : 'bg-neutral-950/85 border-white/10 hover:bg-neutral-900 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <EffectPreviewBadge effectId={t.id} active={t.enabled} />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[11px] sm:text-xs font-semibold truncate leading-tight ${
                          isSelected || t.enabled ? 'text-white' : 'text-neutral-200 group-hover:text-white'
                        }`}
                      >
                        {t.label}
                      </div>
                      <div className="flex items-center gap-1 text-[10px] leading-tight mt-0.5 truncate">
                        {t.enabled ? (
                          <span className="text-emerald-300 font-medium">
                            Activo{isLoop ? ' · Bucle' : ''}
                          </span>
                        ) : (
                          <span className="text-neutral-500 group-hover:text-neutral-400">
                            Tocar para activar
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleTabEnabled(t.id);
                    }}
                    title={t.enabled ? `Desactivar ${t.label}` : `Activar ${t.label}`}
                    aria-label={t.enabled ? `Desactivar ${t.label}` : `Activar ${t.label}`}
                    className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center border transition-colors ${
                      t.enabled
                        ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-300 hover:bg-emerald-500/35'
                        : 'bg-neutral-900 border-white/10 text-neutral-500 hover:text-white hover:border-white/30'
                    }`}
                  >
                    <Check className={`w-3.5 h-3.5 ${t.enabled ? 'opacity-100' : 'opacity-25'}`} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Active Effect Controls */}
          <div className="bg-neutral-950/95 border border-white/12 rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <EffectPreviewBadge
                  effectId={activeTab}
                  active={Boolean(getTabEntry(activeTab).enabled)}
                />
                <span className="text-xs font-bold text-white truncate">
                  {effectTabs.find((t) => t.id === activeTab)?.label}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() =>
                    updateTabLoop(activeTab, { enabled: !getTabLoop(activeTab).enabled }, true)
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] flex items-center gap-1 border ${
                    getTabLoop(activeTab).enabled
                      ? 'bg-neutral-700 border-neutral-400 text-white'
                      : 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:bg-neutral-800'
                  }`}
                  title="Activar animación en bucle en tiempo real para este efecto"
                >
                  <InfinityIcon className="w-3.5 h-3.5" />
                  <span>{getTabLoop(activeTab).enabled ? 'Bucle ON' : 'Bucle OFF'}</span>
                </button>
                <button
                  onClick={() => toggleTabEnabled(activeTab)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold min-h-[32px] ${
                    getTabEntry(activeTab).enabled
                      ? 'bg-neutral-700 text-white'
                      : 'bg-neutral-800 text-neutral-400'
                  }`}
                >
                  {getTabEntry(activeTab).enabled ? 'Activado' : 'Desactivado'}
                </button>
              </div>
            </div>

            {getTabLoop(activeTab).enabled && (
              <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/35 border border-neutral-500/30">
                <span className="text-[11px] font-semibold text-neutral-200 whitespace-nowrap">
                  Vel. Bucle
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={3}
                  step={0.1}
                  value={getTabLoop(activeTab).speed}
                  onChange={(e) =>
                    updateTabLoop(activeTab, { enabled: true, speed: Number(e.target.value) }, true)
                  }
                  className="flex-1 studio-slider"
                />
                <span className="text-[11px] font-mono tabular-nums text-neutral-300 w-9 text-right">
                  {getTabLoop(activeTab).speed.toFixed(1)}x
                </span>
              </div>
            )}

            {activeTab === 'outerGlow' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {GLOW_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            outerGlow: { ...config.outerGlow, enabled: true, color: hex },
                          })
                        }
                        style={{ backgroundColor: hex }}
                        className={`w-7 h-7 rounded-full border-2 shrink-0 ${
                          config.outerGlow.color.toLowerCase() === hex
                            ? 'border-neutral-400 scale-110'
                            : 'border-neutral-700'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={config.outerGlow.color}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          outerGlow: { ...config.outerGlow, enabled: true, color: e.target.value },
                        })
                      }
                      className="w-7 h-7 rounded-lg bg-transparent border border-neutral-700 cursor-pointer shrink-0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Radio</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {config.outerGlow.radius}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={60}
                      step={0.5}
                      value={config.outerGlow.radius}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          outerGlow: { ...config.outerGlow, enabled: true, radius: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Intensidad</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {Math.round(config.outerGlow.intensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1.5}
                      step={0.02}
                      value={config.outerGlow.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          outerGlow: {
                            ...config.outerGlow,
                            enabled: true,
                            intensity: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'electricAura' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {GLOW_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            electricAura: { ...config.electricAura, enabled: true, color: hex },
                          })
                        }
                        style={{ backgroundColor: hex }}
                        className={`w-7 h-7 rounded-full border-2 shrink-0 ${
                          config.electricAura.color.toLowerCase() === hex
                            ? 'border-neutral-400 scale-110'
                            : 'border-neutral-700'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={config.electricAura.color}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          electricAura: { ...config.electricAura, enabled: true, color: e.target.value },
                        })
                      }
                      className="w-7 h-7 rounded-lg bg-transparent border border-neutral-700 cursor-pointer shrink-0"
                    />
                  </div>
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        electricAura: {
                          ...config.electricAura,
                          enabled: true,
                          seed: Math.floor(Math.random() * 999) + 1,
                        },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 min-h-[30px]"
                    title="Generar nueva variación de rayos"
                  >
                    <RefreshCw className="w-3 h-3" /> Chispas
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Magnitud</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {config.electricAura.magnitude}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={64}
                      value={config.electricAura.magnitude}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          electricAura: {
                            ...config.electricAura,
                            enabled: true,
                            magnitude: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Distorsión</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {Math.round(config.electricAura.distortion * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={2.2}
                      step={0.05}
                      value={config.electricAura.distortion}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          electricAura: {
                            ...config.electricAura,
                            enabled: true,
                            distortion: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Luz / Brillo</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {Math.round(config.electricAura.light * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={2.0}
                      step={0.05}
                      value={config.electricAura.light}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          electricAura: {
                            ...config.electricAura,
                            enabled: true,
                            light: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Densidad Rayos</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {config.electricAura.density}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={45}
                      value={config.electricAura.density}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          electricAura: {
                            ...config.electricAura,
                            enabled: true,
                            density: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Grosor Rayo</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {config.electricAura.thickness.toFixed(1)}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      step={0.2}
                      value={config.electricAura.thickness}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          electricAura: {
                            ...config.electricAura,
                            enabled: true,
                            thickness: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Variación</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        #{config.electricAura.seed}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={100}
                      value={config.electricAura.seed % 100 || 1}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          electricAura: {
                            ...config.electricAura,
                            enabled: true,
                            seed: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'innerGlow' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {GLOW_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          innerGlow: { ...config.innerGlow, enabled: true, color: hex },
                        })
                      }
                      style={{ backgroundColor: hex }}
                      className={`w-7 h-7 rounded-full border-2 shrink-0 ${
                        config.innerGlow.color.toLowerCase() === hex
                          ? 'border-neutral-400 scale-110'
                          : 'border-neutral-700'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={config.innerGlow.color}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        innerGlow: { ...config.innerGlow, enabled: true, color: e.target.value },
                      })
                    }
                    className="w-7 h-7 rounded-lg bg-transparent border border-neutral-700 cursor-pointer shrink-0"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Alcance</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {config.innerGlow.radius}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={48}
                      step={0.5}
                      value={config.innerGlow.radius}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          innerGlow: { ...config.innerGlow, enabled: true, radius: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Intensidad</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {Math.round(config.innerGlow.intensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.02}
                      value={config.innerGlow.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          innerGlow: {
                            ...config.innerGlow,
                            enabled: true,
                            intensity: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'dropShadow' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Blur</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {config.dropShadow.blur}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={0.5}
                      value={config.dropShadow.blur}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          dropShadow: { ...config.dropShadow, enabled: true, blur: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">X</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {config.dropShadow.offsetX}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-36}
                      max={36}
                      value={config.dropShadow.offsetX}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          dropShadow: {
                            ...config.dropShadow,
                            enabled: true,
                            offsetX: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Y</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {config.dropShadow.offsetY}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-36}
                      max={36}
                      value={config.dropShadow.offsetY}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          dropShadow: {
                            ...config.dropShadow,
                            enabled: true,
                            offsetY: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={config.dropShadow.color}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        dropShadow: { ...config.dropShadow, enabled: true, color: e.target.value },
                      })
                    }
                    className="w-8 h-8 rounded-lg bg-transparent border border-neutral-700 cursor-pointer shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Opacidad</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {Math.round(config.dropShadow.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.02}
                      value={config.dropShadow.opacity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          dropShadow: {
                            ...config.dropShadow,
                            enabled: true,
                            opacity: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'perspectiveShadow' && (() => {
              const ps = config.perspectiveShadow ?? defaultPerspectiveShadow;
              const updatePs = (patch: Partial<typeof ps>) =>
                onChangeConfig({
                  ...config,
                  perspectiveShadow: { ...ps, enabled: true, ...patch },
                });
              return (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1 bg-neutral-900 rounded-xl p-1 border border-neutral-800">
                      {(
                        [
                          { id: 'back', label: 'Suelo Atrás' },
                          { id: 'front', label: 'Hacia Frente' },
                          { id: 'wall', label: 'En Pared' },
                        ] as const
                      ).map((dir) => (
                        <button
                          key={dir.id}
                          type="button"
                          onClick={() => {
                            const presetPatch =
                              dir.id === 'front'
                                ? { direction: 'front' as const, angle: -28, length: 0.6, perspective: 0.42 }
                                : dir.id === 'wall'
                                ? { direction: 'wall' as const, angle: 24, length: 1.0, perspective: -0.14 }
                                : { direction: 'back' as const, angle: 36, length: 0.56, perspective: -0.36 };
                            updatePs(presetPatch);
                          }}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                            ps.direction === dir.id
                              ? 'bg-neutral-700 text-white'
                              : 'text-neutral-300 hover:bg-neutral-800'
                          }`}
                        >
                          {dir.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          updatePs({
                            direction: 'back',
                            angle: 60,
                            length: 1.25,
                            perspective: -0.48,
                            blur: 14,
                            distanceFade: 0.68,
                          })
                        }
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300"
                      >
                        Atardecer
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updatePs({
                            angle: 0,
                            length: 0.42,
                            perspective: -0.2,
                            offsetX: 0,
                            offsetY: 0,
                            blur: 8,
                            distanceFade: 0.5,
                          })
                        }
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300"
                      >
                        Centrar
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
                        <span className="text-neutral-300 truncate">Inclinación</span>
                        <span className="font-mono tabular-nums text-neutral-300 shrink-0">
                          {Math.round(ps.angle)}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-75}
                        max={75}
                        step={1}
                        value={ps.angle}
                        onChange={(e) => updatePs({ angle: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
                        <span className="text-neutral-300 truncate">Largo</span>
                        <span className="font-mono tabular-nums text-neutral-300 shrink-0">
                          {Math.round(ps.length * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.15}
                        max={2.0}
                        step={0.03}
                        value={ps.length}
                        onChange={(e) => updatePs({ length: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </div>
                    <div className="min-w-0 col-span-2 sm:col-span-1">
                      <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
                        <span className="text-neutral-300 truncate">Perspectiva</span>
                        <span className="font-mono tabular-nums text-neutral-300 shrink-0">
                          {ps.perspective >= 0 ? '+' : ''}
                          {Math.round(ps.perspective * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.8}
                        max={0.85}
                        step={0.03}
                        value={ps.perspective}
                        onChange={(e) => updatePs({ perspective: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
                        <span className="text-neutral-300 truncate">Blur</span>
                        <span className="font-mono tabular-nums text-neutral-300 shrink-0">
                          {ps.blur}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={36}
                        step={1}
                        value={ps.blur}
                        onChange={(e) => updatePs({ blur: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
                        <span className="text-neutral-300 truncate">Degradado</span>
                        <span className="font-mono tabular-nums text-neutral-300 shrink-0">
                          {Math.round(ps.distanceFade * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={ps.distanceFade}
                        onChange={(e) => updatePs({ distanceFade: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
                        <span className="text-neutral-300 truncate">Offset X</span>
                        <span className="font-mono tabular-nums text-neutral-300 shrink-0">
                          {ps.offsetX}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-90}
                        max={90}
                        step={1}
                        value={ps.offsetX}
                        onChange={(e) => updatePs({ offsetX: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
                        <span className="text-neutral-300 truncate">Offset Y</span>
                        <span className="font-mono tabular-nums text-neutral-300 shrink-0">
                          {ps.offsetY}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-60}
                        max={60}
                        step={1}
                        value={ps.offsetY}
                        onChange={(e) => updatePs({ offsetY: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-1 shrink-0">
                      {['#0f172a', '#1e1b4b', '#312e81', '#1c1917', '#020617'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => updatePs({ color: hex })}
                          style={{ backgroundColor: hex }}
                          aria-label={`Color de sombra ${hex}`}
                          className={`w-6 h-6 rounded-full border-2 shrink-0 ${
                            ps.color.toLowerCase() === hex ? 'border-neutral-300 scale-110' : 'border-neutral-700'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        aria-label="Color personalizado de sombra paralela"
                        value={ps.color}
                        onChange={(e) => updatePs({ color: e.target.value })}
                        className="w-7 h-7 rounded-lg bg-transparent border border-neutral-700 cursor-pointer shrink-0"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-neutral-300">Opacidad</span>
                        <span className="font-mono tabular-nums text-neutral-300">
                          {Math.round(ps.opacity * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.02}
                        value={ps.opacity}
                        onChange={(e) => updatePs({ opacity: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {activeTab === 'outline' && (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  {['#0f172a', '#ffffff', '#38bdf8', '#f43f5e', '#fbbf24'].map((hex) => (
                    <button
                      key={hex}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          outline: { ...config.outline, enabled: true, color: hex },
                        })
                      }
                      style={{ backgroundColor: hex }}
                      className={`w-7 h-7 rounded-full border-2 shrink-0 studio-interactive ${
                        config.outline.color.toLowerCase() === hex
                          ? 'border-neutral-400 scale-110'
                          : 'border-neutral-700'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={config.outline.color}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        outline: { ...config.outline, enabled: true, color: e.target.value },
                      })
                    }
                    className="w-7 h-7 rounded-lg bg-transparent border border-neutral-700 cursor-pointer shrink-0"
                  />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Grosor</span>
                    <span className="font-mono tabular-nums text-neutral-300">
                      {config.outline.width}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={24}
                    step={0.5}
                    value={config.outline.width}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        outline: { ...config.outline, enabled: true, width: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'bloom' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Radio Bloom</span>
                    <span className="font-mono tabular-nums text-neutral-300">
                      {config.bloom.radius}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={28}
                    step={0.5}
                    value={config.bloom.radius}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        bloom: { ...config.bloom, enabled: true, radius: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Intensidad</span>
                    <span className="font-mono tabular-nums text-neutral-300">
                      {Math.round(config.bloom.intensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.02}
                    value={config.bloom.intensity}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        bloom: {
                          ...config.bloom,
                          enabled: true,
                          intensity: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'chromatic' && (
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-neutral-300">Separación RGB</span>
                  <span className="font-mono tabular-nums text-neutral-300">
                    {config.chromatic.shift}px
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={0.5}
                  value={config.chromatic.shift}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      chromatic: { ...config.chromatic, enabled: true, shift: Number(e.target.value) },
                    })
                  }
                  className="w-full studio-slider"
                />
              </div>
            )}

            {activeTab === 'blur' && (
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-neutral-300">Desenfoque</span>
                  <span className="font-mono tabular-nums text-neutral-300">
                    {config.blur.radius}px
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={18}
                  step={0.5}
                  value={config.blur.radius}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      blur: { ...config.blur, enabled: true, radius: Number(e.target.value) },
                    })
                  }
                  className="w-full studio-slider"
                />
              </div>
            )}

            {activeTab === 'pixelate' && (
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-neutral-300">Tamaño de píxel</span>
                  <span className="font-mono tabular-nums text-neutral-300">
                    {config.pixelate.size}px
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  value={config.pixelate.size}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      pixelate: { ...config.pixelate, enabled: true, size: Number(e.target.value) },
                    })
                  }
                  className="w-full studio-slider"
                />
              </div>
            )}

            {activeTab === 'fireAura' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-x-auto">
                    {['#f97316', '#ef4444', '#a855f7', '#38bdf8', '#22c55e', '#f43f5e'].map((hex) => (
                      <button
                        key={hex}
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            fireAura: { ...config.fireAura, enabled: true, color: hex },
                          })
                        }
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-full border-2 shrink-0 ${
                          config.fireAura.color.toLowerCase() === hex ? 'border-white scale-110' : 'border-neutral-700'
                        }`}
                      />
                    ))}
                    <label className="text-[10px] text-neutral-400 flex items-center gap-1 shrink-0">
                      Ext
                      <input
                        type="color"
                        value={config.fireAura.color}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            fireAura: { ...config.fireAura, enabled: true, color: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                      />
                    </label>
                    <label className="text-[10px] text-neutral-400 flex items-center gap-1 shrink-0">
                      Núcleo
                      <input
                        type="color"
                        value={config.fireAura.innerColor}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            fireAura: { ...config.fireAura, enabled: true, innerColor: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                      />
                    </label>
                  </div>
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        fireAura: { ...config.fireAura, enabled: true, seed: Math.floor(Math.random() * 999) + 1 },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 min-h-[30px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Llamas
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Altura</span>
                      <span className="font-mono text-neutral-300">{config.fireAura.height}px</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={80}
                      value={config.fireAura.height}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          fireAura: { ...config.fireAura, enabled: true, height: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Turbulencia</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.fireAura.turbulence * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2.2}
                      step={0.05}
                      value={config.fireAura.turbulence}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          fireAura: { ...config.fireAura, enabled: true, turbulence: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Intensidad</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.fireAura.intensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2.0}
                      step={0.05}
                      value={config.fireAura.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          fireAura: { ...config.fireAura, enabled: true, intensity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Densidad</span>
                      <span className="font-mono text-neutral-300">{config.fireAura.density}</span>
                    </div>
                    <input
                      type="range"
                      min={8}
                      max={50}
                      value={config.fireAura.density}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          fireAura: { ...config.fireAura, enabled: true, density: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'kaiokenAura' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-x-auto">
                    <label className="text-[10px] text-neutral-400 flex items-center gap-1 shrink-0">
                      Borde
                      <input
                        type="color"
                        value={config.kaiokenAura.outerColor}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            kaiokenAura: { ...config.kaiokenAura, enabled: true, outerColor: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                      />
                    </label>
                    <label className="text-[10px] text-neutral-400 flex items-center gap-1 shrink-0">
                      Centro
                      <input
                        type="color"
                        value={config.kaiokenAura.innerColor}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            kaiokenAura: { ...config.kaiokenAura, enabled: true, innerColor: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                      />
                    </label>
                  </div>
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        kaiokenAura: {
                          ...config.kaiokenAura,
                          enabled: true,
                          seed: Math.floor(Math.random() * 999) + 1,
                        },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 min-h-[30px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Variar
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Amplitud</span>
                      <span className="font-mono text-neutral-300">{config.kaiokenAura.spread}px</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={72}
                      value={config.kaiokenAura.spread}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          kaiokenAura: { ...config.kaiokenAura, enabled: true, spread: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Turbulencia</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.kaiokenAura.turbulence * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2.2}
                      step={0.05}
                      value={config.kaiokenAura.turbulence}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          kaiokenAura: { ...config.kaiokenAura, enabled: true, turbulence: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Intensidad</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.kaiokenAura.intensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={2.0}
                      step={0.05}
                      value={config.kaiokenAura.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          kaiokenAura: { ...config.kaiokenAura, enabled: true, intensity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Partículas</span>
                      <span className="font-mono text-neutral-300">{config.kaiokenAura.particles}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={config.kaiokenAura.particles}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          kaiokenAura: { ...config.kaiokenAura, enabled: true, particles: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'roseFlameAura' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-x-auto">
                    {['#e879f9', '#f472b6', '#c084fc', '#fb7185', '#38bdf8', '#facc15'].map((hex) => (
                      <button
                        key={hex}
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            roseFlameAura: { ...config.roseFlameAura, enabled: true, color: hex },
                          })
                        }
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-full border-2 shrink-0 ${
                          config.roseFlameAura.color.toLowerCase() === hex ? 'border-white scale-110' : 'border-neutral-700'
                        }`}
                      />
                    ))}
                    <label className="text-[10px] text-neutral-400 flex items-center gap-1 shrink-0">
                      Llama
                      <input
                        type="color"
                        value={config.roseFlameAura.color}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            roseFlameAura: { ...config.roseFlameAura, enabled: true, color: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                      />
                    </label>
                    <label className="text-[10px] text-neutral-400 flex items-center gap-1 shrink-0">
                      Humo
                      <input
                        type="color"
                        value={config.roseFlameAura.haloColor}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            roseFlameAura: { ...config.roseFlameAura, enabled: true, haloColor: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                      />
                    </label>
                  </div>
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        roseFlameAura: {
                          ...config.roseFlameAura,
                          enabled: true,
                          seed: Math.floor(Math.random() * 999) + 1,
                        },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 min-h-[30px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Forma
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Altura Llama</span>
                      <span className="font-mono text-neutral-300">{config.roseFlameAura.height}px</span>
                    </div>
                    <input
                      type="range"
                      min={16}
                      max={80}
                      value={config.roseFlameAura.height}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          roseFlameAura: { ...config.roseFlameAura, enabled: true, height: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Vetas / Lenguas</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.roseFlameAura.detail * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={1.8}
                      step={0.05}
                      value={config.roseFlameAura.detail}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          roseFlameAura: { ...config.roseFlameAura, enabled: true, detail: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Intensidad</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.roseFlameAura.intensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={1.6}
                      step={0.05}
                      value={config.roseFlameAura.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          roseFlameAura: { ...config.roseFlameAura, enabled: true, intensity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ultraInstinctAura' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-x-auto">
                    <label className="text-[10px] text-neutral-400 flex items-center gap-1 shrink-0">
                      Núcleo
                      <input
                        type="color"
                        value={config.ultraInstinctAura.coreColor}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            ultraInstinctAura: { ...config.ultraInstinctAura, enabled: true, coreColor: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                      />
                    </label>
                    <label className="text-[10px] text-neutral-400 flex items-center gap-1 shrink-0">
                      Plasma
                      <input
                        type="color"
                        value={config.ultraInstinctAura.energyColor}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            ultraInstinctAura: { ...config.ultraInstinctAura, enabled: true, energyColor: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                      />
                    </label>
                    <label className="text-[10px] text-neutral-400 flex items-center gap-1 shrink-0">
                      Nebulosa
                      <input
                        type="color"
                        value={config.ultraInstinctAura.outerColor}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            ultraInstinctAura: { ...config.ultraInstinctAura, enabled: true, outerColor: e.target.value },
                          })
                        }
                        className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          ultraInstinctAura: {
                            ...config.ultraInstinctAura,
                            enabled: true,
                            darkSparks: !config.ultraInstinctAura.darkSparks,
                          },
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold min-h-[30px] border ${
                        config.ultraInstinctAura.darkSparks
                          ? 'bg-neutral-800 border-neutral-500/60 text-neutral-200'
                          : 'bg-neutral-900 border-neutral-700 text-neutral-400'
                      }`}
                    >
                      Rayos Oscuros {config.ultraInstinctAura.darkSparks ? 'ON' : 'OFF'}
                    </button>
                    <button
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          ultraInstinctAura: {
                            ...config.ultraInstinctAura,
                            enabled: true,
                            seed: Math.floor(Math.random() * 999) + 1,
                          },
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 min-h-[30px]"
                    >
                      <RefreshCw className="w-3 h-3" /> Cosmos
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Expansión</span>
                      <span className="font-mono text-neutral-300">{config.ultraInstinctAura.spread}px</span>
                    </div>
                    <input
                      type="range"
                      min={14}
                      max={76}
                      value={config.ultraInstinctAura.spread}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          ultraInstinctAura: { ...config.ultraInstinctAura, enabled: true, spread: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Intensidad</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.ultraInstinctAura.intensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={2.0}
                      step={0.05}
                      value={config.ultraInstinctAura.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          ultraInstinctAura: { ...config.ultraInstinctAura, enabled: true, intensity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Estrellas</span>
                      <span className="font-mono text-neutral-300">{config.ultraInstinctAura.particles}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={config.ultraInstinctAura.particles}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          ultraInstinctAura: { ...config.ultraInstinctAura, enabled: true, particles: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'halftone' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-neutral-300">Tinta puntos:</span>
                  {['#0f172a', '#1e3a8a', '#be123c', '#047857', '#ffffff'].map((hex) => (
                    <button
                      key={hex}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          halftone: { ...config.halftone, enabled: true, color: hex },
                        })
                      }
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded-full border-2 ${
                        config.halftone.color.toLowerCase() === hex ? 'border-neutral-400 scale-110' : 'border-neutral-700'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={config.halftone.color}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        halftone: { ...config.halftone, enabled: true, color: e.target.value },
                      })
                    }
                    className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Punto</span>
                      <span className="font-mono text-neutral-300">{config.halftone.dotSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={3}
                      max={18}
                      value={config.halftone.dotSize}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          halftone: { ...config.halftone, enabled: true, dotSize: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Ángulo</span>
                      <span className="font-mono text-neutral-300">{config.halftone.angle}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={config.halftone.angle}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          halftone: { ...config.halftone, enabled: true, angle: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Contraste</span>
                      <span className="font-mono text-neutral-300">{config.halftone.contrast.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={2.5}
                      step={0.1}
                      value={config.halftone.contrast}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          halftone: { ...config.halftone, enabled: true, contrast: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Mezcla</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.halftone.mix * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={config.halftone.mix}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          halftone: { ...config.halftone, enabled: true, mix: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'posterize' && (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Niveles</span>
                    <span className="font-mono text-neutral-300">{config.posterize.levels}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={12}
                    value={config.posterize.levels}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        posterize: { ...config.posterize, enabled: true, levels: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Saturación</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.posterize.saturation * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2.2}
                    step={0.05}
                    value={config.posterize.saturation}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        posterize: { ...config.posterize, enabled: true, saturation: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Contraste</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.posterize.contrast * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.2}
                    step={0.05}
                    value={config.posterize.contrast}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        posterize: { ...config.posterize, enabled: true, contrast: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'duotone' && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-[11px] text-neutral-300 flex items-center gap-1.5">
                  Sombra
                  <input
                    type="color"
                    value={config.duotone.shadowColor}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        duotone: { ...config.duotone, enabled: true, shadowColor: e.target.value },
                      })
                    }
                    className="w-7 h-7 rounded bg-transparent border border-neutral-700 cursor-pointer"
                  />
                </label>
                <label className="text-[11px] text-neutral-300 flex items-center gap-1.5">
                  Luz
                  <input
                    type="color"
                    value={config.duotone.highlightColor}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        duotone: { ...config.duotone, enabled: true, highlightColor: e.target.value },
                      })
                    }
                    className="w-7 h-7 rounded bg-transparent border border-neutral-700 cursor-pointer"
                  />
                </label>
                <div className="flex-1 min-w-[140px]">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Intensidad</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.duotone.intensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={config.duotone.intensity}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        duotone: { ...config.duotone, enabled: true, intensity: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'glitchScan' && (
              <div className="space-y-2.5">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        glitchScan: { ...config.glitchScan, enabled: true, seed: Math.floor(Math.random() * 999) + 1 },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Nuevo Glitch
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Fuerza</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.glitchScan.intensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={2}
                      step={0.05}
                      value={config.glitchScan.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          glitchScan: { ...config.glitchScan, enabled: true, intensity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Cortes</span>
                      <span className="font-mono text-neutral-300">{config.glitchScan.sliceHeight}px</span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={36}
                      value={config.glitchScan.sliceHeight}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          glitchScan: { ...config.glitchScan, enabled: true, sliceHeight: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">RGB</span>
                      <span className="font-mono text-neutral-300">{config.glitchScan.rgbSplit}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      value={config.glitchScan.rgbSplit}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          glitchScan: { ...config.glitchScan, enabled: true, rgbSplit: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Líneas</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.glitchScan.scanlines * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={config.glitchScan.scanlines}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          glitchScan: { ...config.glitchScan, enabled: true, scanlines: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'motionBlur' && (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Ángulo</span>
                    <span className="font-mono text-neutral-300">{config.motionBlur.angle}°</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={config.motionBlur.angle}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        motionBlur: { ...config.motionBlur, enabled: true, angle: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Distancia</span>
                    <span className="font-mono text-neutral-300">{config.motionBlur.distance}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={64}
                    value={config.motionBlur.distance}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        motionBlur: { ...config.motionBlur, enabled: true, distance: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Muestras</span>
                    <span className="font-mono text-neutral-300">{config.motionBlur.samples}</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={24}
                    value={config.motionBlur.samples}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        motionBlur: { ...config.motionBlur, enabled: true, samples: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'radialSpeed' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Intensidad</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.radialSpeed.intensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.6}
                    step={0.05}
                    value={config.radialSpeed.intensity}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        radialSpeed: { ...config.radialSpeed, enabled: true, intensity: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Alcance</span>
                    <span className="font-mono text-neutral-300">{config.radialSpeed.radius}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={64}
                    value={config.radialSpeed.radius}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        radialSpeed: { ...config.radialSpeed, enabled: true, radius: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Centro X</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.radialSpeed.centerX * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.radialSpeed.centerX}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        radialSpeed: { ...config.radialSpeed, enabled: true, centerX: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Centro Y</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.radialSpeed.centerY * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.radialSpeed.centerY}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        radialSpeed: { ...config.radialSpeed, enabled: true, centerY: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'bevelEmboss' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Profundidad</span>
                    <span className="font-mono text-neutral-300">{config.bevelEmboss.depth}px</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={18}
                    value={config.bevelEmboss.depth}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        bevelEmboss: { ...config.bevelEmboss, enabled: true, depth: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Ángulo Luz</span>
                    <span className="font-mono text-neutral-300">{config.bevelEmboss.angle}°</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={config.bevelEmboss.angle}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        bevelEmboss: { ...config.bevelEmboss, enabled: true, angle: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Brillo</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.bevelEmboss.highlightOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.bevelEmboss.highlightOpacity}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        bevelEmboss: { ...config.bevelEmboss, enabled: true, highlightOpacity: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Sombra</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.bevelEmboss.shadowOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.bevelEmboss.shadowOpacity}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        bevelEmboss: { ...config.bevelEmboss, enabled: true, shadowOpacity: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'sketchContour' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-neutral-300">Tinta:</span>
                  {['#0f172a', '#1e293b', '#1e3a8a', '#7c2d12', '#ffffff'].map((hex) => (
                    <button
                      key={hex}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          sketchContour: { ...config.sketchContour, enabled: true, inkColor: hex },
                        })
                      }
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded-full border-2 ${
                        config.sketchContour.inkColor.toLowerCase() === hex ? 'border-neutral-400 scale-110' : 'border-neutral-700'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={config.sketchContour.inkColor}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        sketchContour: { ...config.sketchContour, enabled: true, inkColor: e.target.value },
                      })
                    }
                    className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Umbral</span>
                      <span className="font-mono text-neutral-300">{config.sketchContour.threshold}</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={120}
                      value={config.sketchContour.threshold}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          sketchContour: { ...config.sketchContour, enabled: true, threshold: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Fuerza Tinta</span>
                      <span className="font-mono text-neutral-300">{config.sketchContour.edgeStrength.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={2.5}
                      step={0.1}
                      value={config.sketchContour.edgeStrength}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          sketchContour: { ...config.sketchContour, enabled: true, edgeStrength: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Papel</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.sketchContour.paperBlend * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={config.sketchContour.paperBlend}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          sketchContour: { ...config.sketchContour, enabled: true, paperBlend: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'crtRetro' && (
              <div className="space-y-2">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        crtRetro: { ...config.crtRetro, enabled: true, seed: Math.floor(Math.random() * 999) + 1 },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Estática VHS
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Scanlines</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.crtRetro.scanlineOpacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={config.crtRetro.scanlineOpacity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          crtRetro: { ...config.crtRetro, enabled: true, scanlineOpacity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Fósforo</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.crtRetro.phosphorGlow * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1.6}
                      step={0.05}
                      value={config.crtRetro.phosphorGlow}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          crtRetro: { ...config.crtRetro, enabled: true, phosphorGlow: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Ruido VHS</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.crtRetro.vhsNoise * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={config.crtRetro.vhsNoise}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          crtRetro: { ...config.crtRetro, enabled: true, vhsNoise: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'starSparkle' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {GLOW_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            starSparkle: { ...config.starSparkle, enabled: true, color: hex },
                          })
                        }
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-full border-2 shrink-0 ${
                          config.starSparkle.color.toLowerCase() === hex ? 'border-neutral-400 scale-110' : 'border-neutral-700'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={config.starSparkle.color}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          starSparkle: { ...config.starSparkle, enabled: true, color: e.target.value },
                        })
                      }
                      className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer shrink-0"
                    />
                  </div>
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        starSparkle: { ...config.starSparkle, enabled: true, seed: Math.floor(Math.random() * 999) + 1 },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Mover
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Cantidad</span>
                      <span className="font-mono text-neutral-300">{config.starSparkle.count}</span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={40}
                      value={config.starSparkle.count}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          starSparkle: { ...config.starSparkle, enabled: true, count: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Tamaño</span>
                      <span className="font-mono text-neutral-300">{config.starSparkle.size}px</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={48}
                      value={config.starSparkle.size}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          starSparkle: { ...config.starSparkle, enabled: true, size: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Brillo</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.starSparkle.brightness * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2}
                      step={0.05}
                      value={config.starSparkle.brightness}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          starSparkle: { ...config.starSparkle, enabled: true, brightness: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'vortexSwirl' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Giro</span>
                    <span className="font-mono text-neutral-300">{config.vortexSwirl.angle}°</span>
                  </div>
                  <input
                    type="range"
                    min={-360}
                    max={360}
                    step={5}
                    value={config.vortexSwirl.angle}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        vortexSwirl: { ...config.vortexSwirl, enabled: true, angle: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Radio</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.vortexSwirl.radius * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1.4}
                    step={0.05}
                    value={config.vortexSwirl.radius}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        vortexSwirl: { ...config.vortexSwirl, enabled: true, radius: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Centro X</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.vortexSwirl.centerX * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.vortexSwirl.centerX}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        vortexSwirl: { ...config.vortexSwirl, enabled: true, centerX: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Centro Y</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.vortexSwirl.centerY * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.vortexSwirl.centerY}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        vortexSwirl: { ...config.vortexSwirl, enabled: true, centerY: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'waveDistort' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5">
                  {(['horizontal', 'vertical', 'both'] as const).map((ax) => (
                    <button
                      key={ax}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          waveDistort: { ...config.waveDistort, enabled: true, axis: ax },
                        })
                      }
                      className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold min-h-[30px] ${
                        config.waveDistort.axis === ax
                          ? 'bg-neutral-700 text-white'
                          : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {ax === 'horizontal' ? 'Horizontal' : ax === 'vertical' ? 'Vertical' : 'Ambos'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Amplitud</span>
                      <span className="font-mono text-neutral-300">{config.waveDistort.amplitude}px</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={36}
                      value={config.waveDistort.amplitude}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          waveDistort: { ...config.waveDistort, enabled: true, amplitude: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Frecuencia</span>
                      <span className="font-mono text-neutral-300">{config.waveDistort.frequency}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={16}
                      step={0.5}
                      value={config.waveDistort.frequency}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          waveDistort: { ...config.waveDistort, enabled: true, frequency: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Fase</span>
                      <span className="font-mono text-neutral-300">{config.waveDistort.phase}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={10}
                      value={config.waveDistort.phase}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          waveDistort: { ...config.waveDistort, enabled: true, phase: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'heatWave' && (
              <div className="space-y-2.5">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        heatWave: { ...config.heatWave, enabled: true, seed: Math.floor(Math.random() * 999) + 1 },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Variar Fuego
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Intensidad Onda</span>
                      <span className="font-mono text-neutral-300">{config.heatWave.intensity}px</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={36}
                      value={config.heatWave.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          heatWave: { ...config.heatWave, enabled: true, intensity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Frecuencia</span>
                      <span className="font-mono text-neutral-300">{config.heatWave.frequency}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={12}
                      step={0.5}
                      value={config.heatWave.frequency}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          heatWave: { ...config.heatWave, enabled: true, frequency: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Turbulencia (Efecto Fuego / Haze)</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.heatWave.turbulence * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.heatWave.turbulence}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        heatWave: { ...config.heatWave, enabled: true, turbulence: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'frostedGlass' && (
              <div className="space-y-2">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        frostedGlass: { ...config.frostedGlass, enabled: true, seed: Math.floor(Math.random() * 999) + 1 },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Grano
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Dispersión</span>
                      <span className="font-mono text-neutral-300">{config.frostedGlass.amount}px</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={24}
                      value={config.frostedGlass.amount}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          frostedGlass: { ...config.frostedGlass, enabled: true, amount: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Tamaño Cristal</span>
                      <span className="font-mono text-neutral-300">{config.frostedGlass.scale}px</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={config.frostedGlass.scale}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          frostedGlass: { ...config.frostedGlass, enabled: true, scale: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'gradientOverlay' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-[11px] text-neutral-300 flex items-center gap-1">
                    Color A
                    <input
                      type="color"
                      value={config.gradientOverlay.startColor}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          gradientOverlay: { ...config.gradientOverlay, enabled: true, startColor: e.target.value },
                        })
                      }
                      className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                    />
                  </label>
                  <label className="text-[11px] text-neutral-300 flex items-center gap-1">
                    Color B
                    <input
                      type="color"
                      value={config.gradientOverlay.endColor}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          gradientOverlay: { ...config.gradientOverlay, enabled: true, endColor: e.target.value },
                        })
                      }
                      className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                    />
                  </label>
                  <div className="flex items-center gap-1 ml-auto">
                    {(['overlay', 'multiply', 'screen', 'source-atop'] as const).map((bm) => (
                      <button
                        key={bm}
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            gradientOverlay: { ...config.gradientOverlay, enabled: true, blendMode: bm },
                          })
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold ${
                          config.gradientOverlay.blendMode === bm
                            ? 'bg-neutral-700 text-white'
                            : 'bg-neutral-800 text-neutral-300'
                        }`}
                      >
                        {bm === 'source-atop' ? 'Normal' : bm === 'multiply' ? 'Mult.' : bm === 'screen' ? 'Trama' : 'Superp.'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Ángulo</span>
                      <span className="font-mono text-neutral-300">{config.gradientOverlay.angle}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={config.gradientOverlay.angle}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          gradientOverlay: { ...config.gradientOverlay, enabled: true, angle: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Opacidad</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.gradientOverlay.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={config.gradientOverlay.opacity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          gradientOverlay: { ...config.gradientOverlay, enabled: true, opacity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'glitchRgbBlocks' && (
              <div className="space-y-2.5">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        glitchRgbBlocks: {
                          ...config.glitchRgbBlocks,
                          enabled: true,
                          seed: Math.floor(Math.random() * 999) + 1,
                        },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Semilla Glitch
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Intensidad</span>
                      <span className="font-mono text-neutral-300">
                        {Math.round(config.glitchRgbBlocks.intensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={config.glitchRgbBlocks.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          glitchRgbBlocks: { ...config.glitchRgbBlocks, enabled: true, intensity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Tamaño Bloque</span>
                      <span className="font-mono text-neutral-300">{config.glitchRgbBlocks.blockSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={64}
                      value={config.glitchRgbBlocks.blockSize}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          glitchRgbBlocks: { ...config.glitchRgbBlocks, enabled: true, blockSize: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'prismRefraction' && (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Separación</span>
                    <span className="font-mono text-neutral-300">{config.prismRefraction.spread}px</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={48}
                    value={config.prismRefraction.spread}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        prismRefraction: { ...config.prismRefraction, enabled: true, spread: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Ángulo</span>
                    <span className="font-mono text-neutral-300">{config.prismRefraction.angle}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={5}
                    value={config.prismRefraction.angle}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        prismRefraction: { ...config.prismRefraction, enabled: true, angle: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Opacidad</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.prismRefraction.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={config.prismRefraction.opacity}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        prismRefraction: { ...config.prismRefraction, enabled: true, opacity: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'mirrorEcho' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {GLOW_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          mirrorEcho: { ...config.mirrorEcho, enabled: true, tintColor: hex },
                        })
                      }
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded-full border-2 shrink-0 ${
                        config.mirrorEcho.tintColor.toLowerCase() === hex ? 'border-neutral-400 scale-110' : 'border-neutral-700'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={config.mirrorEcho.tintColor}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        mirrorEcho: { ...config.mirrorEcho, enabled: true, tintColor: e.target.value },
                      })
                    }
                    className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer shrink-0"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Copias</span>
                      <span className="font-mono text-neutral-300">{config.mirrorEcho.copies}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      value={config.mirrorEcho.copies}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          mirrorEcho: { ...config.mirrorEcho, enabled: true, copies: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Desplaz. X</span>
                      <span className="font-mono text-neutral-300">{config.mirrorEcho.offsetX}px</span>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      value={config.mirrorEcho.offsetX}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          mirrorEcho: { ...config.mirrorEcho, enabled: true, offsetX: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Desplaz. Y</span>
                      <span className="font-mono text-neutral-300">{config.mirrorEcho.offsetY}px</span>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      value={config.mirrorEcho.offsetY}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          mirrorEcho: { ...config.mirrorEcho, enabled: true, offsetY: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Opacidad</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.mirrorEcho.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={config.mirrorEcho.opacity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          mirrorEcho: { ...config.mirrorEcho, enabled: true, opacity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'neonEdgeTrace' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {GLOW_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          neonEdgeTrace: { ...config.neonEdgeTrace, enabled: true, color: hex },
                        })
                      }
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded-full border-2 shrink-0 ${
                        config.neonEdgeTrace.color.toLowerCase() === hex ? 'border-neutral-400 scale-110' : 'border-neutral-700'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={config.neonEdgeTrace.color}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        neonEdgeTrace: { ...config.neonEdgeTrace, enabled: true, color: e.target.value },
                      })
                    }
                    className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer shrink-0"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Grosor Borde</span>
                      <span className="font-mono text-neutral-300">{config.neonEdgeTrace.thickness}px</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      value={config.neonEdgeTrace.thickness}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          neonEdgeTrace: { ...config.neonEdgeTrace, enabled: true, thickness: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Brillo Neón</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.neonEdgeTrace.glow * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2}
                      step={0.1}
                      value={config.neonEdgeTrace.glow}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          neonEdgeTrace: { ...config.neonEdgeTrace, enabled: true, glow: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'vignetteDramatic' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-neutral-300">Tinte:</span>
                  <input
                    type="color"
                    value={config.vignetteDramatic.color}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        vignetteDramatic: { ...config.vignetteDramatic, enabled: true, color: e.target.value },
                      })
                    }
                    className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Oscuridad</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.vignetteDramatic.intensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={config.vignetteDramatic.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          vignetteDramatic: { ...config.vignetteDramatic, enabled: true, intensity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Apertura</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.vignetteDramatic.radius * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={0.9}
                      step={0.05}
                      value={config.vignetteDramatic.radius}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          vignetteDramatic: { ...config.vignetteDramatic, enabled: true, radius: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'filmGrainCinema' && (
              <div className="space-y-2.5">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        filmGrainCinema: {
                          ...config.filmGrainCinema,
                          enabled: true,
                          seed: Math.floor(Math.random() * 999) + 1,
                        },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Nuevo Grano
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Cantidad Grano</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.filmGrainCinema.amount * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={0.8}
                      step={0.05}
                      value={config.filmGrainCinema.amount}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          filmGrainCinema: { ...config.filmGrainCinema, enabled: true, amount: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Calidez 35mm</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.filmGrainCinema.warmth * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={config.filmGrainCinema.warmth}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          filmGrainCinema: { ...config.filmGrainCinema, enabled: true, warmth: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'sepiaVintage' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Sepia</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.sepiaVintage.intensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={config.sepiaVintage.intensity}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        sepiaVintage: { ...config.sepiaVintage, enabled: true, intensity: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Deslavado Retro</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.sepiaVintage.fade * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.6}
                    step={0.05}
                    value={config.sepiaVintage.fade}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        sepiaVintage: { ...config.sepiaVintage, enabled: true, fade: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'thermalVision' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Intensidad</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.thermalVision.intensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={config.thermalVision.intensity}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        thermalVision: { ...config.thermalVision, enabled: true, intensity: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Desfase Espectro</span>
                    <span className="font-mono text-neutral-300">{config.thermalVision.shift}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={10}
                    value={config.thermalVision.shift}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        thermalVision: { ...config.thermalVision, enabled: true, shift: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'negativeInvert' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Inversión</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.negativeInvert.intensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={config.negativeInvert.intensity}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        negativeInvert: { ...config.negativeInvert, enabled: true, intensity: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Solarización</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.negativeInvert.solarize * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.negativeInvert.solarize}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        negativeInvert: { ...config.negativeInvert, enabled: true, solarize: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'rainStreaks' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-neutral-300">Color:</span>
                    <input
                      type="color"
                      value={config.rainStreaks.color}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          rainStreaks: { ...config.rainStreaks, enabled: true, color: e.target.value },
                        })
                      }
                      className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                    />
                  </div>
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        rainStreaks: {
                          ...config.rainStreaks,
                          enabled: true,
                          seed: Math.floor(Math.random() * 999) + 1,
                        },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Variar Gotas
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Gotas</span>
                      <span className="font-mono text-neutral-300">{config.rainStreaks.count}</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={160}
                      value={config.rainStreaks.count}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          rainStreaks: { ...config.rainStreaks, enabled: true, count: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Viento</span>
                      <span className="font-mono text-neutral-300">{config.rainStreaks.angle}°</span>
                    </div>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      value={config.rainStreaks.angle}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          rainStreaks: { ...config.rainStreaks, enabled: true, angle: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Opacidad</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.rainStreaks.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={config.rainStreaks.opacity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          rainStreaks: { ...config.rainStreaks, enabled: true, opacity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'snowfallSoft' && (
              <div className="space-y-2.5">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        snowfallSoft: {
                          ...config.snowfallSoft,
                          enabled: true,
                          seed: Math.floor(Math.random() * 999) + 1,
                        },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Variar Copos
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Copos</span>
                      <span className="font-mono text-neutral-300">{config.snowfallSoft.count}</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={140}
                      value={config.snowfallSoft.count}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          snowfallSoft: { ...config.snowfallSoft, enabled: true, count: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Tamaño</span>
                      <span className="font-mono text-neutral-300">{config.snowfallSoft.size}px</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={14}
                      value={config.snowfallSoft.size}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          snowfallSoft: { ...config.snowfallSoft, enabled: true, size: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Opacidad</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.snowfallSoft.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={config.snowfallSoft.opacity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          snowfallSoft: { ...config.snowfallSoft, enabled: true, opacity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'godRays' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-neutral-300">Color Luz:</span>
                  <input
                    type="color"
                    value={config.godRays.color}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        godRays: { ...config.godRays, enabled: true, color: e.target.value },
                      })
                    }
                    className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Brillo</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.godRays.intensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={config.godRays.intensity}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          godRays: { ...config.godRays, enabled: true, intensity: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Ángulo</span>
                      <span className="font-mono text-neutral-300">{config.godRays.angle}°</span>
                    </div>
                    <input
                      type="range"
                      min={-90}
                      max={90}
                      step={5}
                      value={config.godRays.angle}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          godRays: { ...config.godRays, enabled: true, angle: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Amplitud</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.godRays.spread * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={config.godRays.spread}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          godRays: { ...config.godRays, enabled: true, spread: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'watercolorEdge' && (
              <div className="space-y-2.5">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        watercolorEdge: {
                          ...config.watercolorEdge,
                          enabled: true,
                          seed: Math.floor(Math.random() * 999) + 1,
                        },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Variar Mancha
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Sangrado</span>
                      <span className="font-mono text-neutral-300">{config.watercolorEdge.bleed}px</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={12}
                      value={config.watercolorEdge.bleed}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          watercolorEdge: { ...config.watercolorEdge, enabled: true, bleed: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Pigmento Borde</span>
                      <span className="font-mono text-neutral-300">{Math.round(config.watercolorEdge.darkness * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={config.watercolorEdge.darkness}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          watercolorEdge: { ...config.watercolorEdge, enabled: true, darkness: Number(e.target.value) },
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'goldFoil' && (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Brillo Metal</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.goldFoil.shine * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={config.goldFoil.shine}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        goldFoil: { ...config.goldFoil, enabled: true, shine: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Contraste</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.goldFoil.contrast * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2.0}
                    step={0.05}
                    value={config.goldFoil.contrast}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        goldFoil: { ...config.goldFoil, enabled: true, contrast: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Tono Metal</span>
                    <span className="font-mono text-neutral-300">{config.goldFoil.hue}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={10}
                    value={config.goldFoil.hue}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        goldFoil: { ...config.goldFoil, enabled: true, hue: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'kaleidoMirror' && (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Facetas</span>
                    <span className="font-mono text-neutral-300">{config.kaleidoMirror.segments}</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={16}
                    step={2}
                    value={config.kaleidoMirror.segments}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        kaleidoMirror: { ...config.kaleidoMirror, enabled: true, segments: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Rotación</span>
                    <span className="font-mono text-neutral-300">{config.kaleidoMirror.rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={10}
                    value={config.kaleidoMirror.rotation}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        kaleidoMirror: { ...config.kaleidoMirror, enabled: true, rotation: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Mezcla</span>
                    <span className="font-mono text-neutral-300">{Math.round(config.kaleidoMirror.mix * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={config.kaleidoMirror.mix}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        kaleidoMirror: { ...config.kaleidoMirror, enabled: true, mix: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            )}

            {activeTab === 'atmosphereFilter' && (() => {
              const atmo = config.atmosphereFilter ?? defaultAtmosphereFilter;
              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {ATMOSPHERE_FILTER_PRESETS.map((preset) => {
                      const selected = atmo.preset === preset.id && atmo.enabled;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onChangeConfig({
                              ...config,
                              atmosphereFilter: {
                                ...atmo,
                                enabled: true,
                                preset: preset.id,
                              },
                            })
                          }
                          title={preset.description}
                          className={`p-2 rounded-xl border text-left transition-colors min-h-[54px] flex flex-col justify-between gap-1.5 ${
                            selected
                              ? 'bg-neutral-800 border-sky-400 text-white shadow-sm'
                              : 'bg-neutral-900/90 hover:bg-neutral-800 border-neutral-800 text-neutral-300'
                          }`}
                        >
                          <span
                            className="w-full h-3 rounded-md border border-white/15 block"
                            style={{ background: preset.swatchGradient }}
                          />
                          <span className="text-[11px] font-semibold leading-none truncate">
                            {preset.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-neutral-300">Intensidad</span>
                        <span className="font-mono tabular-nums text-neutral-300">
                          {Math.round(atmo.intensity * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={atmo.intensity}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            atmosphereFilter: {
                              ...atmo,
                              enabled: true,
                              intensity: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-neutral-300">Brillo</span>
                        <span className="font-mono tabular-nums text-neutral-300">
                          {atmo.brightness >= 0 ? '+' : ''}
                          {Math.round(atmo.brightness * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-0.45}
                        max={0.45}
                        step={0.03}
                        value={atmo.brightness}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            atmosphereFilter: {
                              ...atmo,
                              enabled: true,
                              brightness: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-neutral-300">Saturación</span>
                        <span className="font-mono tabular-nums text-neutral-300">
                          {Math.round(atmo.saturation * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.4}
                        max={1.8}
                        step={0.05}
                        value={atmo.saturation}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            atmosphereFilter: {
                              ...atmo,
                              enabled: true,
                              saturation: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-neutral-300">Tinte Color</span>
                        <span className="font-mono tabular-nums text-neutral-300">
                          {Math.round(atmo.tintStrength * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.2}
                        max={1.5}
                        step={0.05}
                        value={atmo.tintStrength}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            atmosphereFilter: {
                              ...atmo,
                              enabled: true,
                              tintStrength: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
