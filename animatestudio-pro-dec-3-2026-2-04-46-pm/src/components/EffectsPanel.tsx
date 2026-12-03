import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Droplet,
  Film,
  Grid,
  Layers,
  RotateCcw,
  Sparkles,
  Square,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { FrameScopeMode, LayerEffectsConfig } from '../types/animation';
import { createDefaultEffectsConfig } from '../utils/layerEffects';

const GLOW_SWATCHES = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#ffffff', '#0f172a'];

type EffectTabId =
  | 'outerGlow'
  | 'innerGlow'
  | 'dropShadow'
  | 'outline'
  | 'bloom'
  | 'chromatic'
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
    { id: 'innerGlow', label: 'Resp. Interior', enabled: config.innerGlow.enabled, icon: Sparkles },
    { id: 'dropShadow', label: 'Sombra', enabled: config.dropShadow.enabled, icon: Layers },
    { id: 'outline', label: 'Contorno', enabled: config.outline.enabled, icon: Square },
    { id: 'bloom', label: 'Neón / Bloom', enabled: config.bloom.enabled, icon: Zap },
    { id: 'chromatic', label: 'Glitch RGB', enabled: config.chromatic.enabled, icon: Film },
    { id: 'blur', label: 'Desenfoque', enabled: config.blur.enabled, icon: Droplet },
    { id: 'pixelate', label: 'Pixelado', enabled: config.pixelate.enabled, icon: Grid },
  ];

  const applyPreset = (presetId: 'neon' | 'aura' | 'sticker' | 'rgb' | 'pixel' | 'reset') => {
    const base = createDefaultEffectsConfig();
    base.outerGlow.enabled = false;
    if (presetId === 'neon') {
      base.outerGlow = { enabled: true, color: '#38bdf8', radius: 28, intensity: 1.2 };
      base.innerGlow = { enabled: true, color: '#e0f2fe', radius: 10, intensity: 0.7 };
      base.bloom = { enabled: true, radius: 14, intensity: 0.75 };
      setActiveTab('outerGlow');
    } else if (presetId === 'aura') {
      base.outerGlow = { enabled: true, color: '#a78bfa', radius: 34, intensity: 1.1 };
      base.innerGlow = { enabled: true, color: '#f472b6', radius: 20, intensity: 0.85 };
      setActiveTab('innerGlow');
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
                { id: 'neon', label: 'Neón Azul' },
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
          </div>
        </div>
      )}
    </div>
  );
};
