import React, { useState } from 'react';
import {
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Contrast,
  Droplet,
  Film,
  Flame,
  Grid,
  Layers,
  Monitor,
  MoveRight,
  Palette,
  PenTool,
  RefreshCw,
  RotateCcw,
  Sliders,
  Snowflake,
  Sparkles,
  Square,
  Sun,
  Tv,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { FrameScopeMode, LayerEffectsConfig } from '../types/animation';
import { createDefaultEffectsConfig } from '../utils/layerEffects';

const GLOW_SWATCHES = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#ef4444', '#ffffff', '#0f172a'];

type EffectTabId =
  | 'outerGlow'
  | 'electricAura'
  | 'fireAura'
  | 'innerGlow'
  | 'dropShadow'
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
  | 'pixelate';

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
}) => {
  const [activeTab, setActiveTab] = useState<EffectTabId>('outerGlow');
  const [collapsed, setCollapsed] = useState(false);
  const [scopeOpen, setScopeOpen] = useState(false);

  const effectTabs: {
    id: EffectTabId;
    label: string;
    enabled: boolean;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'outerGlow', label: 'Resp. Exterior', enabled: config.outerGlow.enabled, icon: Sun },
    { id: 'electricAura', label: 'Borde Eléctrico', enabled: config.electricAura.enabled, icon: Zap },
    { id: 'fireAura', label: 'Aura de Fuego', enabled: config.fireAura.enabled, icon: Flame },
    { id: 'innerGlow', label: 'Resp. Interior', enabled: config.innerGlow.enabled, icon: Sparkles },
    { id: 'dropShadow', label: 'Sombra', enabled: config.dropShadow.enabled, icon: Layers },
    { id: 'outline', label: 'Contorno', enabled: config.outline.enabled, icon: Square },
    { id: 'bevelEmboss', label: 'Relieve 3D', enabled: config.bevelEmboss.enabled, icon: Box },
    { id: 'gradientOverlay', label: 'Degradado', enabled: config.gradientOverlay.enabled, icon: Sliders },
    { id: 'bloom', label: 'Neón / Bloom', enabled: config.bloom.enabled, icon: Zap },
    { id: 'starSparkle', label: 'Destellos', enabled: config.starSparkle.enabled, icon: Sparkles },
    { id: 'motionBlur', label: 'Des. Movimiento', enabled: config.motionBlur.enabled, icon: MoveRight },
    { id: 'radialSpeed', label: 'Zoom Velocidad', enabled: config.radialSpeed.enabled, icon: Wind },
    { id: 'glitchScan', label: 'Cyber Glitch', enabled: config.glitchScan.enabled, icon: Tv },
    { id: 'crtRetro', label: 'TV Retro CRT', enabled: config.crtRetro.enabled, icon: Monitor },
    { id: 'chromatic', label: 'Glitch RGB', enabled: config.chromatic.enabled, icon: Film },
    { id: 'halftone', label: 'Semitono Cómic', enabled: config.halftone.enabled, icon: CircleDot },
    { id: 'posterize', label: 'Cel-Shade', enabled: config.posterize.enabled, icon: Palette },
    { id: 'duotone', label: 'Duotono', enabled: config.duotone.enabled, icon: Contrast },
    { id: 'sketchContour', label: 'Tinta Boceto', enabled: config.sketchContour.enabled, icon: PenTool },
    { id: 'vortexSwirl', label: 'Vórtice', enabled: config.vortexSwirl.enabled, icon: RefreshCw },
    { id: 'waveDistort', label: 'Ondas Agua', enabled: config.waveDistort.enabled, icon: Waves },
    { id: 'heatWave', label: 'Onda Calor / Fuego', enabled: config.heatWave.enabled, icon: Flame },
    { id: 'frostedGlass', label: 'Cristal Hielo', enabled: config.frostedGlass.enabled, icon: Snowflake },
    { id: 'blur', label: 'Desenfoque', enabled: config.blur.enabled, icon: Droplet },
    { id: 'pixelate', label: 'Pixelado', enabled: config.pixelate.enabled, icon: Grid },
  ];

  const applyPreset = (
    presetId:
      | 'electric'
      | 'fire'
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
      | 'reset'
  ) => {
    const base = createDefaultEffectsConfig();
    base.outerGlow.enabled = false;
    if (presetId === 'electric') {
      base.electricAura = {
        enabled: true,
        color: '#38bdf8',
        magnitude: 30,
        distortion: 1.15,
        light: 1.3,
        density: 24,
        thickness: 2.4,
        seed: Math.floor(Math.random() * 90) + 1,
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
    }
    onChangeConfig(base);
  };

  const scopeLabel = () => {
    if (scopeMode === 'current') return `F${currentFrameIndex + 1}`;
    if (scopeMode === 'all') return `Todos (${totalFrames})`;
    if (scopeMode === 'count') return `${scopeCount} fot.`;
    return `${customFrames.length} sel.`;
  };

  const toggleTabEnabled = (tabId: EffectTabId) => {
    const next = { ...config };
    next[tabId] = { ...next[tabId], enabled: !next[tabId].enabled } as never;
    onChangeConfig(next);
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed bottom-3 left-2 right-2 sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-xl z-40 bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
    >
      {/* Top Action Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
          <span className="text-xs sm:text-sm font-bold text-white whitespace-nowrap truncate">
            Panel de Efectos
          </span>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 min-h-[34px] min-w-[34px] flex items-center justify-center"
            title={collapsed ? 'Expandir controles' : 'Minimizar para ver lienzo'}
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isDrawingOnly && totalFrames > 1 && (
            <button
              onClick={() => setScopeOpen((s) => !s)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap min-h-[38px] flex items-center gap-1 ${
                scopeOpen || scopeMode !== 'current'
                  ? 'bg-blue-600/25 border-blue-500 text-blue-200'
                  : 'bg-slate-800 border-slate-700 text-slate-200'
              }`}
              title="Elegir en qué fotogramas aplicar"
            >
              <Film className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">{scopeLabel()}</span>
            </button>
          )}

          <button
            onClick={onCancel}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 hover:text-red-200 text-xs font-semibold min-h-[38px] flex items-center gap-1 whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cancelar</span>
          </button>

          <button
            onClick={onApply}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold min-h-[38px] flex items-center gap-1 whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" /> Aplicar
          </button>
        </div>
      </div>

      {/* Frame Scope Selector Drawer */}
      {scopeOpen && !isDrawingOnly && totalFrames > 1 && (
        <div className="px-3 py-2.5 bg-slate-950/90 border-b border-slate-800 space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'current', label: 'Solo este' },
                { id: 'count', label: 'Cuántos' },
                { id: 'all', label: 'Todos' },
                { id: 'custom', label: 'Elegir' },
              ] as { id: FrameScopeMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => onChangeScopeMode(opt.id)}
                className={`py-2 px-2 rounded-xl text-[11px] font-semibold whitespace-nowrap min-h-[36px] ${
                  scopeMode === opt.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {scopeMode === 'count' && (
            <div className="flex items-center justify-between bg-slate-900 rounded-xl px-3 py-1.5 border border-slate-800">
              <span className="text-xs text-slate-300">
                Desde F{currentFrameIndex + 1} hasta F
                {Math.min(totalFrames, currentFrameIndex + scopeCount)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onChangeScopeCount(Math.max(1, scopeCount - 1))}
                  className="w-8 h-8 rounded-lg bg-slate-800 text-white font-bold"
                >
                  -
                </button>
                <span className="text-xs font-mono tabular-nums text-blue-400 w-8 text-center">
                  {scopeCount}
                </span>
                <button
                  onClick={() =>
                    onChangeScopeCount(
                      Math.min(totalFrames - currentFrameIndex, scopeCount + 1)
                    )
                  }
                  className="w-8 h-8 rounded-lg bg-slate-800 text-white font-bold"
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
                    onClick={() => onToggleCustomFrame(idx)}
                    className={`min-w-[36px] h-9 px-2 rounded-lg text-xs font-mono tabular-nums font-semibold border ${
                      picked
                        ? 'bg-blue-600 border-blue-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!collapsed && (
        <div className="p-3 space-y-2.5">
          {/* Quick 1-Tap Presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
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
                { id: 'rgb', label: 'Glitch RGB' },
                { id: 'pixel', label: 'Retro Pixel' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset.id)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap shrink-0 min-h-[34px]"
              >
                {preset.label}
              </button>
            ))}
            <button
              onClick={() => applyPreset('reset')}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:bg-slate-800 text-slate-400 text-[11px] font-semibold whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1"
              title="Desactivar todos los efectos"
            >
              <RotateCcw className="w-3 h-3" /> Limpiar
            </button>
          </div>

          {/* Effect Selector Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {effectTabs.map((t) => {
              const Icon = t.icon;
              const isSelected = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setActiveTab(t.id);
                    if (!t.enabled) toggleTabEnabled(t.id);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] transition-colors ${
                    isSelected
                      ? 'bg-blue-600 border-blue-400 text-white'
                      : t.enabled
                      ? 'bg-blue-600/20 border-blue-500/50 text-blue-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  {t.enabled && (
                    <span className="text-[10px] font-mono text-emerald-300">ON</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Effect Controls */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">
                {effectTabs.find((t) => t.id === activeTab)?.label}
              </span>
              <button
                onClick={() => toggleTabEnabled(activeTab)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold min-h-[32px] ${
                  config[activeTab].enabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {config[activeTab].enabled ? 'Activado' : 'Desactivado'}
              </button>
            </div>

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
                            ? 'border-blue-400 scale-110'
                            : 'border-slate-700'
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
                      className="w-7 h-7 rounded-lg bg-transparent border border-slate-700 cursor-pointer shrink-0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Radio</span>
                      <span className="font-mono tabular-nums text-blue-400">
                        {config.outerGlow.radius}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={60}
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
                      <span className="text-slate-300">Intensidad</span>
                      <span className="font-mono tabular-nums text-blue-400">
                        {Math.round(config.outerGlow.intensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1.5}
                      step={0.05}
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
                            ? 'border-blue-400 scale-110'
                            : 'border-slate-700'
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
                      className="w-7 h-7 rounded-lg bg-transparent border border-slate-700 cursor-pointer shrink-0"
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
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 min-h-[30px]"
                    title="Generar nueva variación de rayos"
                  >
                    <RefreshCw className="w-3 h-3" /> Chispas
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Magnitud</span>
                      <span className="font-mono tabular-nums text-cyan-400">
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
                      <span className="text-slate-300">Distorsión</span>
                      <span className="font-mono tabular-nums text-cyan-400">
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
                      <span className="text-slate-300">Luz / Brillo</span>
                      <span className="font-mono tabular-nums text-cyan-400">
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
                      <span className="text-slate-300">Densidad Rayos</span>
                      <span className="font-mono tabular-nums text-cyan-400">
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
                      <span className="text-slate-300">Grosor Rayo</span>
                      <span className="font-mono tabular-nums text-cyan-400">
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
                      <span className="text-slate-300">Variación</span>
                      <span className="font-mono tabular-nums text-cyan-400">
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
                          ? 'border-blue-400 scale-110'
                          : 'border-slate-700'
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
                    className="w-7 h-7 rounded-lg bg-transparent border border-slate-700 cursor-pointer shrink-0"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Alcance</span>
                      <span className="font-mono tabular-nums text-blue-400">
                        {config.innerGlow.radius}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={48}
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
                      <span className="text-slate-300">Intensidad</span>
                      <span className="font-mono tabular-nums text-blue-400">
                        {Math.round(config.innerGlow.intensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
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
                      <span className="text-slate-300">Blur</span>
                      <span className="font-mono tabular-nums text-blue-400">
                        {config.dropShadow.blur}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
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
                      <span className="text-slate-300">X</span>
                      <span className="font-mono tabular-nums text-blue-400">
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
                      <span className="text-slate-300">Y</span>
                      <span className="font-mono tabular-nums text-blue-400">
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
                    className="w-8 h-8 rounded-lg bg-transparent border border-slate-700 cursor-pointer shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Opacidad</span>
                      <span className="font-mono tabular-nums text-blue-400">
                        {Math.round(config.dropShadow.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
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
                      className={`w-7 h-7 rounded-full border-2 shrink-0 ${
                        config.outline.color.toLowerCase() === hex
                          ? 'border-blue-400 scale-110'
                          : 'border-slate-700'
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
                    className="w-7 h-7 rounded-lg bg-transparent border border-slate-700 cursor-pointer shrink-0"
                  />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300">Grosor</span>
                    <span className="font-mono tabular-nums text-blue-400">
                      {config.outline.width}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={24}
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
                    <span className="text-slate-300">Radio Bloom</span>
                    <span className="font-mono tabular-nums text-blue-400">
                      {config.bloom.radius}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={28}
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
                    <span className="text-slate-300">Intensidad</span>
                    <span className="font-mono tabular-nums text-blue-400">
                      {Math.round(config.bloom.intensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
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
                  <span className="text-slate-300">Separación RGB</span>
                  <span className="font-mono tabular-nums text-blue-400">
                    {config.chromatic.shift}px
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  value={config.chromatic.shift}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      chromatic: { enabled: true, shift: Number(e.target.value) },
                    })
                  }
                  className="w-full studio-slider"
                />
              </div>
            )}

            {activeTab === 'blur' && (
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-300">Desenfoque</span>
                  <span className="font-mono tabular-nums text-blue-400">
                    {config.blur.radius}px
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={18}
                  value={config.blur.radius}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      blur: { enabled: true, radius: Number(e.target.value) },
                    })
                  }
                  className="w-full studio-slider"
                />
              </div>
            )}

            {activeTab === 'pixelate' && (
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-300">Tamaño de píxel</span>
                  <span className="font-mono tabular-nums text-blue-400">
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
                      pixelate: { enabled: true, size: Number(e.target.value) },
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
                          config.fireAura.color.toLowerCase() === hex ? 'border-white scale-110' : 'border-slate-700'
                        }`}
                      />
                    ))}
                    <label className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0">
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
                        className="w-6 h-6 rounded bg-transparent border border-slate-700 cursor-pointer"
                      />
                    </label>
                    <label className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0">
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
                        className="w-6 h-6 rounded bg-transparent border border-slate-700 cursor-pointer"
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
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 min-h-[30px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Llamas
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Altura</span>
                      <span className="font-mono text-amber-400">{config.fireAura.height}px</span>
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
                      <span className="text-slate-300">Turbulencia</span>
                      <span className="font-mono text-amber-400">{Math.round(config.fireAura.turbulence * 100)}%</span>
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
                      <span className="text-slate-300">Intensidad</span>
                      <span className="font-mono text-amber-400">{Math.round(config.fireAura.intensity * 100)}%</span>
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
                      <span className="text-slate-300">Densidad</span>
                      <span className="font-mono text-amber-400">{config.fireAura.density}</span>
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

            {activeTab === 'halftone' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-300">Tinta puntos:</span>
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
                        config.halftone.color.toLowerCase() === hex ? 'border-blue-400 scale-110' : 'border-slate-700'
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
                    className="w-6 h-6 rounded bg-transparent border border-slate-700 cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Punto</span>
                      <span className="font-mono text-blue-400">{config.halftone.dotSize}px</span>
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
                      <span className="text-slate-300">Ángulo</span>
                      <span className="font-mono text-blue-400">{config.halftone.angle}°</span>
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
                      <span className="text-slate-300">Contraste</span>
                      <span className="font-mono text-blue-400">{config.halftone.contrast.toFixed(1)}</span>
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
                      <span className="text-slate-300">Mezcla</span>
                      <span className="font-mono text-blue-400">{Math.round(config.halftone.mix * 100)}%</span>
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
                    <span className="text-slate-300">Niveles</span>
                    <span className="font-mono text-blue-400">{config.posterize.levels}</span>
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
                    <span className="text-slate-300">Saturación</span>
                    <span className="font-mono text-blue-400">{Math.round(config.posterize.saturation * 100)}%</span>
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
                    <span className="text-slate-300">Contraste</span>
                    <span className="font-mono text-blue-400">{Math.round(config.posterize.contrast * 100)}%</span>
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
                <label className="text-[11px] text-slate-300 flex items-center gap-1.5">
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
                    className="w-7 h-7 rounded bg-transparent border border-slate-700 cursor-pointer"
                  />
                </label>
                <label className="text-[11px] text-slate-300 flex items-center gap-1.5">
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
                    className="w-7 h-7 rounded bg-transparent border border-slate-700 cursor-pointer"
                  />
                </label>
                <div className="flex-1 min-w-[140px]">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300">Intensidad</span>
                    <span className="font-mono text-blue-400">{Math.round(config.duotone.intensity * 100)}%</span>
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
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Nuevo Glitch
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Fuerza</span>
                      <span className="font-mono text-blue-400">{Math.round(config.glitchScan.intensity * 100)}%</span>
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
                      <span className="text-slate-300">Cortes</span>
                      <span className="font-mono text-blue-400">{config.glitchScan.sliceHeight}px</span>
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
                      <span className="text-slate-300">RGB</span>
                      <span className="font-mono text-blue-400">{config.glitchScan.rgbSplit}px</span>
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
                      <span className="text-slate-300">Líneas</span>
                      <span className="font-mono text-blue-400">{Math.round(config.glitchScan.scanlines * 100)}%</span>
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
                    <span className="text-slate-300">Ángulo</span>
                    <span className="font-mono text-blue-400">{config.motionBlur.angle}°</span>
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
                    <span className="text-slate-300">Distancia</span>
                    <span className="font-mono text-blue-400">{config.motionBlur.distance}px</span>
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
                    <span className="text-slate-300">Muestras</span>
                    <span className="font-mono text-blue-400">{config.motionBlur.samples}</span>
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
                    <span className="text-slate-300">Intensidad</span>
                    <span className="font-mono text-blue-400">{Math.round(config.radialSpeed.intensity * 100)}%</span>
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
                    <span className="text-slate-300">Alcance</span>
                    <span className="font-mono text-blue-400">{config.radialSpeed.radius}px</span>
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
                    <span className="text-slate-300">Centro X</span>
                    <span className="font-mono text-blue-400">{Math.round(config.radialSpeed.centerX * 100)}%</span>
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
                    <span className="text-slate-300">Centro Y</span>
                    <span className="font-mono text-blue-400">{Math.round(config.radialSpeed.centerY * 100)}%</span>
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
                    <span className="text-slate-300">Profundidad</span>
                    <span className="font-mono text-blue-400">{config.bevelEmboss.depth}px</span>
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
                    <span className="text-slate-300">Ángulo Luz</span>
                    <span className="font-mono text-blue-400">{config.bevelEmboss.angle}°</span>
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
                    <span className="text-slate-300">Brillo</span>
                    <span className="font-mono text-blue-400">{Math.round(config.bevelEmboss.highlightOpacity * 100)}%</span>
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
                    <span className="text-slate-300">Sombra</span>
                    <span className="font-mono text-blue-400">{Math.round(config.bevelEmboss.shadowOpacity * 100)}%</span>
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
                  <span className="text-[11px] text-slate-300">Tinta:</span>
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
                        config.sketchContour.inkColor.toLowerCase() === hex ? 'border-blue-400 scale-110' : 'border-slate-700'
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
                    className="w-6 h-6 rounded bg-transparent border border-slate-700 cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Umbral</span>
                      <span className="font-mono text-blue-400">{config.sketchContour.threshold}</span>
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
                      <span className="text-slate-300">Fuerza Tinta</span>
                      <span className="font-mono text-blue-400">{config.sketchContour.edgeStrength.toFixed(1)}</span>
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
                      <span className="text-slate-300">Papel</span>
                      <span className="font-mono text-blue-400">{Math.round(config.sketchContour.paperBlend * 100)}%</span>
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
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Estática VHS
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Scanlines</span>
                      <span className="font-mono text-blue-400">{Math.round(config.crtRetro.scanlineOpacity * 100)}%</span>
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
                      <span className="text-slate-300">Fósforo</span>
                      <span className="font-mono text-blue-400">{Math.round(config.crtRetro.phosphorGlow * 100)}%</span>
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
                      <span className="text-slate-300">Ruido VHS</span>
                      <span className="font-mono text-blue-400">{Math.round(config.crtRetro.vhsNoise * 100)}%</span>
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
                          config.starSparkle.color.toLowerCase() === hex ? 'border-blue-400 scale-110' : 'border-slate-700'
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
                      className="w-6 h-6 rounded bg-transparent border border-slate-700 cursor-pointer shrink-0"
                    />
                  </div>
                  <button
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        starSparkle: { ...config.starSparkle, enabled: true, seed: Math.floor(Math.random() * 999) + 1 },
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-yellow-300 text-[11px] font-semibold flex items-center gap-1 shrink-0 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Mover
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Cantidad</span>
                      <span className="font-mono text-yellow-300">{config.starSparkle.count}</span>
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
                      <span className="text-slate-300">Tamaño</span>
                      <span className="font-mono text-yellow-300">{config.starSparkle.size}px</span>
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
                      <span className="text-slate-300">Brillo</span>
                      <span className="font-mono text-yellow-300">{Math.round(config.starSparkle.brightness * 100)}%</span>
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
                    <span className="text-slate-300">Giro</span>
                    <span className="font-mono text-blue-400">{config.vortexSwirl.angle}°</span>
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
                    <span className="text-slate-300">Radio</span>
                    <span className="font-mono text-blue-400">{Math.round(config.vortexSwirl.radius * 100)}%</span>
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
                    <span className="text-slate-300">Centro X</span>
                    <span className="font-mono text-blue-400">{Math.round(config.vortexSwirl.centerX * 100)}%</span>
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
                    <span className="text-slate-300">Centro Y</span>
                    <span className="font-mono text-blue-400">{Math.round(config.vortexSwirl.centerY * 100)}%</span>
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
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {ax === 'horizontal' ? 'Horizontal' : ax === 'vertical' ? 'Vertical' : 'Ambos'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Amplitud</span>
                      <span className="font-mono text-blue-400">{config.waveDistort.amplitude}px</span>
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
                      <span className="text-slate-300">Frecuencia</span>
                      <span className="font-mono text-blue-400">{config.waveDistort.frequency}</span>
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
                      <span className="text-slate-300">Fase</span>
                      <span className="font-mono text-blue-400">{config.waveDistort.phase}°</span>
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
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-orange-200 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Variar Fuego
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Intensidad Onda</span>
                      <span className="font-mono text-blue-400">{config.heatWave.intensity}px</span>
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
                      <span className="text-slate-300">Frecuencia</span>
                      <span className="font-mono text-blue-400">{config.heatWave.frequency}</span>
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
                    <span className="text-slate-300">Turbulencia (Efecto Fuego / Haze)</span>
                    <span className="font-mono text-blue-400">{Math.round(config.heatWave.turbulence * 100)}%</span>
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
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-200 text-[11px] font-semibold flex items-center gap-1 min-h-[28px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Grano
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Dispersión</span>
                      <span className="font-mono text-blue-400">{config.frostedGlass.amount}px</span>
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
                      <span className="text-slate-300">Tamaño Cristal</span>
                      <span className="font-mono text-blue-400">{config.frostedGlass.scale}px</span>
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
                  <label className="text-[11px] text-slate-300 flex items-center gap-1">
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
                      className="w-6 h-6 rounded bg-transparent border border-slate-700 cursor-pointer"
                    />
                  </label>
                  <label className="text-[11px] text-slate-300 flex items-center gap-1">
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
                      className="w-6 h-6 rounded bg-transparent border border-slate-700 cursor-pointer"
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
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800 text-slate-300'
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
                      <span className="text-slate-300">Ángulo</span>
                      <span className="font-mono text-blue-400">{config.gradientOverlay.angle}°</span>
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
                      <span className="text-slate-300">Opacidad</span>
                      <span className="font-mono text-blue-400">{Math.round(config.gradientOverlay.opacity * 100)}%</span>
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
          </div>
        </div>
      )}
    </div>
  );
};
