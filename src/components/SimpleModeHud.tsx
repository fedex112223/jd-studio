import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  Circle,
  Eraser,
  Expand,
  Film,
  Ghost,
  Hand,
  Layers,
  Loader2,
  Minus,
  Move,
  PaintBucket,
  Pause,
  Pencil,
  Pipette,
  Play,
  Plus,
  Redo2,
  Ruler,
  Settings,
  SlidersHorizontal,
  Square,
  Type,
  Undo2,
} from 'lucide-react';
import { ToolType } from '../types/animation';
import { brushSizeToSliderPos, sliderPosToBrushSize } from './EditableNumericBadge';
import { useUiGlassMode } from '../utils/uiGlassTheme';

const QUICK_TOOL_ITEMS: { id: ToolType; label: string; icon: React.ReactNode }[] = [
  { id: 'pencil', label: 'Pincel', icon: <Pencil className="w-4 h-4" /> },
  { id: 'eraser', label: 'Goma', icon: <Eraser className="w-4 h-4" /> },
  { id: 'fill', label: 'Bote', icon: <PaintBucket className="w-4 h-4" /> },
  { id: 'eyedropper', label: 'Gotero', icon: <Pipette className="w-4 h-4" /> },
  { id: 'move-object', label: 'Mover', icon: <Move className="w-4 h-4" /> },
  { id: 'line', label: 'Línea', icon: <Minus className="w-4 h-4 -rotate-45" /> },
  { id: 'rect', label: 'Cuadro', icon: <Square className="w-4 h-4" /> },
  { id: 'circle', label: 'Círculo', icon: <Circle className="w-4 h-4" /> },
  { id: 'text', label: 'Texto', icon: <Type className="w-4 h-4" /> },
  { id: 'ruler', label: 'Regla', icon: <Ruler className="w-4 h-4" /> },
];

function renderActiveBottomToolIcon(tool: ToolType) {
  switch (tool) {
    case 'eraser':
      return <Eraser className="w-5 h-5" />;
    case 'fill':
      return <PaintBucket className="w-5 h-5" />;
    case 'eyedropper':
      return <Pipette className="w-5 h-5" />;
    case 'move-object':
      return <Move className="w-5 h-5" />;
    case 'hand':
      return <Hand className="w-5 h-5" />;
    case 'line':
      return <Minus className="w-5 h-5 -rotate-45" />;
    case 'rect':
      return <Square className="w-5 h-5" />;
    case 'circle':
      return <Circle className="w-5 h-5" />;
    case 'text':
      return <Type className="w-5 h-5" />;
    case 'ruler':
      return <Ruler className="w-5 h-5" />;
    default:
      return <Pencil className="w-5 h-5" />;
  }
}

export interface SimpleModeTopBarProps {
  selectedTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  openPopover: 'none' | 'view' | 'color' | 'brush' | 'layers';
  onTogglePopover: (target: 'view' | 'color' | 'brush' | 'layers') => void;
  onClosePopover: () => void;
  onExitSimpleMode: () => void;
  onOpenGear: () => void;
  isDrawingOnly: boolean;
  isPlaying: boolean;
  onTogglePlay: () => void;
  currentFrameIndex: number;
  totalFrames: number;
  timelineVisible: boolean;
  onToggleTimeline: () => void;
  onionSkin: boolean;
  onToggleOnionSkin: () => void;
  onToggleFullscreen: () => void;
  barsCollapsed: boolean;
  onRestoreBars: () => void;
  isMultiTouchPinching: boolean;
}

export const SimpleModeTopBar: React.FC<SimpleModeTopBarProps> = ({
  selectedTool,
  onSelectTool,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  openPopover,
  onTogglePopover,
  onClosePopover,
  onExitSimpleMode,
  onOpenGear,
  isDrawingOnly,
  isPlaying,
  onTogglePlay,
  currentFrameIndex,
  totalFrames,
  timelineVisible,
  onToggleTimeline,
  onionSkin,
  onToggleOnionSkin,
  onToggleFullscreen,
  barsCollapsed,
  onRestoreBars,
  isMultiTouchPinching,
}) => {
  const [menuOpen, setMenuOpen] = useState<'none' | 'options' | 'tools'>('none');
  const [glassMode] = useUiGlassMode();

  const pointerStop = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  if (barsCollapsed) {
    return (
      <div
        className={`fixed bottom-3 right-3 z-40 safe-pb transition-opacity duration-150 ${
          isMultiTouchPinching ? 'pointer-events-none opacity-50' : 'pointer-events-auto opacity-100'
        }`}
        onPointerDown={pointerStop}
      >
        <button
          type="button"
          onClick={onRestoreBars}
          data-testid="simple-hud-restore-btn"
          aria-label="Mostrar controles de Modo Sencillo"
          title="Mostrar barras de Modo Sencillo"
          className="w-11 h-11 rounded-full liquid-glass-orb bg-neutral-900/75 hover:bg-neutral-900/95 backdrop-blur-md border border-white/25 text-white shadow-xl flex items-center justify-center studio-interactive"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <header
      data-testid="simple-mode-top-bar"
      data-lg-skip="1"
      style={{ paddingTop: 'max(10px, env(safe-area-inset-top, 0px))' }}
      className={`fixed top-0 inset-x-0 z-40 pointer-events-none px-2 sm:px-4 flex items-start justify-between gap-1.5 sm:gap-2 transition-opacity duration-150 ${
        isMultiTouchPinching ? 'opacity-50' : 'opacity-100'
      }`}
    >
      {/* TOP-LEFT: UNDO / REDO (+ compact play indicator for animation projects) */}
      <div
        onPointerDown={pointerStop}
        onWheel={(e) => e.stopPropagation()}
        className={`flex items-center gap-1 sm:gap-2 shrink-0 ${
          isMultiTouchPinching ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          data-testid="simple-undo-btn"
          aria-label="Deshacer"
          title="Deshacer"
          className="w-9 h-9 sm:w-11 sm:h-11 rounded-full liquid-glass-orb bg-neutral-900/65 hover:bg-neutral-900/85 backdrop-blur-md border border-white/20 text-white shadow-lg flex items-center justify-center disabled:opacity-35 studio-interactive"
        >
          <Undo2 className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          data-testid="simple-redo-btn"
          aria-label="Rehacer"
          title="Rehacer"
          className="w-9 h-9 sm:w-11 sm:h-11 rounded-full liquid-glass-orb bg-neutral-900/65 hover:bg-neutral-900/85 backdrop-blur-md border border-white/20 text-white shadow-lg flex items-center justify-center disabled:opacity-35 studio-interactive"
        >
          <Redo2 className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {!isDrawingOnly && (
          <button
            type="button"
            onClick={onTogglePlay}
            data-testid="simple-play-btn"
            aria-label={isPlaying ? 'Pausar animación' : 'Reproducir animación'}
            title="Reproducir o pausar animación"
            className={`h-9 sm:h-11 px-2 sm:px-3 rounded-full liquid-glass-orb backdrop-blur-md border text-white text-[11px] sm:text-xs font-mono tabular-nums font-semibold shadow-lg flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 studio-interactive ${
              isPlaying
                ? 'bg-sky-500/85 border-sky-300'
                : 'bg-neutral-900/65 hover:bg-neutral-900/85 border-white/20'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
            <span>
              {currentFrameIndex + 1}/{totalFrames}
            </span>
          </button>
        )}
      </div>

      {/* TOP-RIGHT: 5 CIRCULAR TRANSLUCENT ACTION BUTTONS */}
      <div
        onPointerDown={pointerStop}
        onWheel={(e) => e.stopPropagation()}
        className={`flex items-center gap-1 sm:gap-2 relative shrink-0 ${
          isMultiTouchPinching ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {glassMode === 'frosted' && (menuOpen !== 'none' || openPopover === 'view') && (
          <div
            aria-hidden="true"
            className="liquid-aquatic-goo-layer absolute inset-0 pointer-events-none"
          >
            {menuOpen === 'options' && (
              <>
                <span className="absolute left-0 top-0 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/30" />
                <span className="absolute left-2.5 top-7 sm:top-9 w-4 h-6 rounded-full bg-white/24" />
              </>
            )}
            {menuOpen === 'tools' && (
              <>
                <span className="absolute right-[40px] sm:right-[52px] top-0 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/30" />
                <span className="absolute right-[50px] sm:right-[62px] top-7 sm:top-9 w-4 h-6 rounded-full bg-white/24" />
              </>
            )}
            {openPopover === 'view' && (
              <>
                <span className="absolute right-0 top-0 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/30" />
                <span className="absolute right-2.5 top-7 sm:top-9 w-4 h-6 rounded-full bg-white/24" />
              </>
            )}
          </div>
        )}
        {/* 1. Double toggle switches icon: Options & Mode Completo */}
        <button
          type="button"
          onClick={() => {
            onClosePopover();
            setMenuOpen((m) => (m === 'options' ? 'none' : 'options'));
          }}
          data-testid="simple-options-btn"
          aria-label="Opciones rápidas y cambiar a Modo Completo"
          aria-expanded={menuOpen === 'options'}
          title="Opciones rápidas y Modo Completo"
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full liquid-glass-orb backdrop-blur-md border shadow-lg flex items-center justify-center studio-interactive ${
            menuOpen === 'options'
              ? 'bg-white text-neutral-950 border-white'
              : 'bg-neutral-900/65 hover:bg-neutral-900/85 border-white/20 text-white'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" fill="none" aria-hidden="true">
            <rect
              x="3.5"
              y="4.5"
              width="17"
              height="6.5"
              rx="3.25"
              fill="currentColor"
              fillOpacity="0.24"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle cx="16.5" cy="7.75" r="2.2" fill="currentColor" />
            <rect
              x="3.5"
              y="13"
              width="17"
              height="6.5"
              rx="3.25"
              fill="currentColor"
              fillOpacity="0.24"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle cx="7.5" cy="16.25" r="2.2" fill="currentColor" />
          </svg>
        </button>

        {/* 2. Dotted square selection icon */}
        <button
          type="button"
          onClick={() => {
            setMenuOpen('none');
            onSelectTool(selectedTool === 'lasso' ? 'pencil' : 'lasso');
          }}
          data-testid="simple-selection-btn"
          aria-label="Selección con lazo"
          title="Selección (Lazo)"
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full liquid-glass-orb backdrop-blur-md border shadow-lg flex items-center justify-center studio-interactive ${
            selectedTool === 'lasso' || selectedTool === 'marquee'
              ? 'bg-sky-500/85 border-sky-200 text-white'
              : 'bg-neutral-900/65 hover:bg-neutral-900/85 border-white/20 text-white'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" fill="none" aria-hidden="true">
            <rect
              x="5"
              y="5"
              width="14"
              height="14"
              rx="2"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="2.5 2.5"
            />
          </svg>
        </button>

        {/* 3. Hand / Touch Pan icon */}
        <button
          type="button"
          onClick={() => {
            setMenuOpen('none');
            onSelectTool(selectedTool === 'hand' ? 'pencil' : 'hand');
          }}
          data-testid="simple-hand-btn"
          aria-label="Mano para mover lienzo"
          title="Mover lienzo (Mano)"
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full liquid-glass-orb backdrop-blur-md border shadow-lg flex items-center justify-center studio-interactive ${
            selectedTool === 'hand'
              ? 'bg-sky-500/85 border-sky-200 text-white'
              : 'bg-neutral-900/65 hover:bg-neutral-900/85 border-white/20 text-white'
          }`}
        >
          <Hand className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* 4. Diagonal Ruler / Quick Tools Tray icon */}
        <button
          type="button"
          onClick={() => {
            onClosePopover();
            setMenuOpen((m) => (m === 'tools' ? 'none' : 'tools'));
          }}
          data-testid="simple-tools-tray-btn"
          aria-label="Regla y herramientas esenciales"
          aria-expanded={menuOpen === 'tools'}
          title="Regla, Formas, Bote y Mover Objeto"
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full liquid-glass-orb backdrop-blur-md border shadow-lg flex items-center justify-center studio-interactive ${
            menuOpen === 'tools'
              ? 'bg-white text-neutral-950 border-white'
              : selectedTool !== 'pencil' &&
                selectedTool !== 'eraser' &&
                selectedTool !== 'lasso' &&
                selectedTool !== 'hand'
              ? 'bg-sky-500/85 border-sky-200 text-white'
              : 'bg-neutral-900/65 hover:bg-neutral-900/85 border-white/20 text-white'
          }`}
        >
          <Ruler className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* 5. Mountain Frame / View & Import Image icon */}
        <button
          type="button"
          onClick={() => {
            setMenuOpen('none');
            onTogglePopover('view');
          }}
          data-testid="simple-view-btn"
          aria-label="Vista, zoom e importar imagen"
          title="Vista, Zoom, Espejo e Importar Imagen"
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full liquid-glass-orb backdrop-blur-md border shadow-lg flex items-center justify-center studio-interactive ${
            openPopover === 'view'
              ? 'bg-white text-neutral-950 border-white'
              : 'bg-neutral-900/65 hover:bg-neutral-900/85 border-white/20 text-white'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" fill="none" aria-hidden="true">
            <rect
              x="4"
              y="5"
              width="16"
              height="14"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <circle cx="9" cy="9.5" r="1.4" fill="currentColor" />
            <path
              d="M5.5 17l4.2-4.6 3 3.1 2.3-2.3 3.5 3.8"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* DROPDOWN MENU: OPTIONS & SWITCH TO COMPLETE MODE */}
        {menuOpen === 'options' && (
          <div
            data-testid="simple-options-menu"
            className="absolute right-0 top-11 sm:top-13 w-64 max-w-[calc(100vw-16px)] frosted-matte liquid-aquatic-menu-pop bg-neutral-900/95 border border-white/15 rounded-2xl shadow-2xl p-2 space-y-1 z-50"
          >
            <button
              type="button"
              onClick={() => {
                setMenuOpen('none');
                onExitSimpleMode();
              }}
              data-testid="studio-simple-mode-toggle"
              className="w-full px-3 py-2.5 rounded-xl bg-white text-neutral-950 hover:bg-neutral-200 text-xs font-bold flex items-center justify-between gap-2 studio-interactive"
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <SlidersHorizontal className="w-4 h-4 shrink-0" />
                Cambiar a Modo Completo
              </span>
              <span className="text-[10px] font-semibold text-neutral-600">PRO</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen('none');
                onOpenGear();
              }}
              className="w-full px-3 py-2.5 rounded-xl hover:bg-white/10 text-neutral-100 text-xs font-semibold flex items-center gap-2.5 studio-interactive"
            >
              <Settings className="w-4 h-4 text-neutral-300 shrink-0" />
              <span>Ajustes, Exportar y Pinceles</span>
            </button>

            {!isDrawingOnly && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen('none');
                    onToggleTimeline();
                  }}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-white/10 text-neutral-100 text-xs font-semibold flex items-center justify-between gap-2 studio-interactive"
                >
                  <span className="flex items-center gap-2.5">
                    <Film className="w-4 h-4 text-neutral-300 shrink-0" />
                    Línea de tiempo
                  </span>
                  <span className="text-[11px] font-mono text-neutral-400">
                    {timelineVisible ? 'Visible' : 'Oculta'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen('none');
                    onToggleOnionSkin();
                  }}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-white/10 text-neutral-100 text-xs font-semibold flex items-center justify-between gap-2 studio-interactive"
                >
                  <span className="flex items-center gap-2.5">
                    <Ghost className="w-4 h-4 text-neutral-300 shrink-0" />
                    Papel cebolla
                  </span>
                  <span className="text-[11px] font-mono text-neutral-400">
                    {onionSkin ? 'ON' : 'OFF'}
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setMenuOpen('none');
                onToggleFullscreen();
              }}
              className="w-full px-3 py-2.5 rounded-xl hover:bg-white/10 text-neutral-100 text-xs font-semibold flex items-center gap-2.5 studio-interactive"
            >
              <Expand className="w-4 h-4 text-neutral-300 shrink-0" />
              <span>Pantalla completa</span>
            </button>
          </div>
        )}

        {/* DROPDOWN MENU: ESSENTIAL TOOLS */}
        {menuOpen === 'tools' && (
          <div
            data-testid="simple-tools-menu"
            className="absolute right-0 top-11 sm:top-13 w-72 max-w-[calc(100vw-16px)] frosted-matte liquid-aquatic-menu-pop bg-neutral-900/95 border border-white/15 rounded-2xl shadow-2xl p-2 grid grid-cols-5 gap-1 z-50"
          >
            {QUICK_TOOL_ITEMS.map((item) => {
              const active = selectedTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTool(item.id);
                    setMenuOpen('none');
                  }}
                  aria-label={item.label}
                  title={item.label}
                  className={`min-h-[48px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                    active
                      ? 'bg-sky-500 text-white'
                      : 'bg-neutral-800/80 hover:bg-neutral-700 text-neutral-200'
                  }`}
                >
                  {item.icon}
                  <span className="truncate w-full text-center leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
};

export interface SimpleModeBottomDockProps {
  selectedTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  activeToolSize: number;
  onChangeToolSize: (size: number) => void;
  brushOpacity: number;
  onChangeBrushOpacity: (opacity: number) => void;
  brushColor: string;
  brushSwatchBackground: string;
  onColorCirclePointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  layersCount: number;
  openPopover: 'none' | 'view' | 'color' | 'brush' | 'layers';
  onTogglePopover: (target: 'view' | 'color' | 'brush' | 'layers') => void;
  onClosePopover: () => void;
  onGoHome: () => void;
  isExitingProject?: boolean;
  slidersExpanded: boolean;
  onToggleSlidersExpanded: () => void;
  barsCollapsed: boolean;
  onCollapseBars: () => void;
  onAdjustingSizeChange: (adjusting: boolean) => void;
  isMultiTouchPinching: boolean;
}

export const SimpleModeBottomDock: React.FC<SimpleModeBottomDockProps> = ({
  selectedTool,
  onSelectTool,
  activeToolSize,
  onChangeToolSize,
  brushOpacity,
  onChangeBrushOpacity,
  brushColor,
  brushSwatchBackground,
  onColorCirclePointerDown,
  layersCount,
  openPopover,
  onTogglePopover,
  onClosePopover,
  onGoHome,
  isExitingProject,
  slidersExpanded,
  onToggleSlidersExpanded,
  barsCollapsed,
  onCollapseBars,
  onAdjustingSizeChange,
  isMultiTouchPinching,
}) => {
  if (barsCollapsed) return null;

  const opacityPct = Math.max(1, Math.min(100, Math.round(brushOpacity * 100)));
  const sizeSliderPos = brushSizeToSliderPos(Math.min(1500, activeToolSize), 1500, 2.4);
  const sizeProgressPct = Math.max(0, Math.min(100, (sizeSliderPos / 1000) * 100));

  const pointerStop = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      data-testid="simple-mode-bottom-dock"
      onPointerDown={pointerStop}
      onWheel={(e) => e.stopPropagation()}
      className={`relative z-40 shrink-0 w-full flex flex-col transition-opacity duration-150 ${
        isMultiTouchPinching ? 'pointer-events-none opacity-50' : 'pointer-events-auto opacity-100'
      }`}
    >
      {/* COLLAPSIBLE 2-ROW SIZE & OPACITY DRAWER (floats translucently over canvas edge above dock) */}
      {slidersExpanded && (
        <div
          data-testid="simple-quick-sliders"
          className="w-full frosted-matte-subtle liquid-aquatic-drawer-up bg-neutral-900/78 backdrop-blur-md border-t border-white/15 px-2.5 sm:px-5 py-1.5 space-y-1"
        >
          {/* Row 1: Brush / Eraser Size */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 max-w-3xl mx-auto">
            <span
              data-testid="simple-size-readout"
              className="w-10 text-right text-xs font-semibold font-mono tabular-nums text-white shrink-0"
            >
              {activeToolSize}
            </span>

            <button
              type="button"
              onClick={() => onChangeToolSize(Math.max(1, activeToolSize - (activeToolSize > 20 ? 5 : 1)))}
              data-testid="simple-size-dec-btn"
              aria-label="Reducir tamaño"
              title="Reducir tamaño"
              className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0 group"
            >
              <span className="w-7 h-7 rounded-full bg-neutral-950 group-hover:bg-neutral-800 border border-white/30 text-white flex items-center justify-center shadow">
                <Minus className="w-3.5 h-3.5" />
              </span>
            </button>

            <div className="relative flex-1 flex items-center h-8">
              <div className="w-full h-1.5 rounded-full bg-white/25 overflow-hidden pointer-events-none">
                <div
                  className="h-full bg-sky-400 rounded-full"
                  style={{ width: `${sizeProgressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={1000}
                step={1}
                aria-label="Tamaño de herramienta"
                value={sizeSliderPos}
                onPointerDown={() => onAdjustingSizeChange(true)}
                onPointerUp={() => onAdjustingSizeChange(false)}
                onPointerCancel={() => onAdjustingSizeChange(false)}
                onChange={(e) =>
                  onChangeToolSize(sliderPosToBrushSize(Number(e.target.value), 1500, 2.4))
                }
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div
                className="absolute w-6 h-6 rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.45)] border border-neutral-300 pointer-events-none -translate-x-1/2"
                style={{ left: `${sizeProgressPct}%` }}
              />
            </div>

            <button
              type="button"
              onClick={() => onChangeToolSize(Math.min(1500, activeToolSize + (activeToolSize >= 20 ? 5 : 1)))}
              data-testid="simple-size-inc-btn"
              aria-label="Aumentar tamaño"
              title="Aumentar tamaño"
              className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0 group"
            >
              <span className="w-7 h-7 rounded-full bg-neutral-950 group-hover:bg-neutral-800 border border-white/30 text-white flex items-center justify-center shadow">
                <Plus className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>

          {/* Row 2: Opacity with checkered-to-color track */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 max-w-3xl mx-auto">
            <span
              data-testid="simple-opacity-readout"
              className="w-10 text-right text-xs font-semibold font-mono tabular-nums text-white shrink-0"
            >
              {opacityPct}
            </span>

            <button
              type="button"
              onClick={() =>
                onChangeBrushOpacity(Math.max(0.01, Math.round((brushOpacity - 0.05) * 100) / 100))
              }
              data-testid="simple-opacity-dec-btn"
              aria-label="Reducir opacidad"
              title="Reducir opacidad"
              className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0 group"
            >
              <span className="w-7 h-7 rounded-full bg-neutral-950 group-hover:bg-neutral-800 border border-white/30 text-white flex items-center justify-center shadow">
                <Minus className="w-3.5 h-3.5" />
              </span>
            </button>

            <div className="relative flex-1 flex items-center h-8">
              <div
                className="w-full h-2.5 rounded-full overflow-hidden border border-white/25 pointer-events-none relative"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, #6b7280 25%, transparent 25%), linear-gradient(-45deg, #6b7280 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #6b7280 75%), linear-gradient(-45deg, transparent 75%, #6b7280 75%)',
                  backgroundSize: '8px 8px',
                  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
                  backgroundColor: '#d4d4d8',
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(to right, transparent 0%, ${brushColor} 100%)`,
                  }}
                />
              </div>
              <input
                type="range"
                min={1}
                max={100}
                step={1}
                aria-label="Opacidad de herramienta"
                value={opacityPct}
                onChange={(e) => onChangeBrushOpacity(Math.max(0.01, Number(e.target.value) / 100))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div
                className="absolute w-6 h-6 rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.45)] border border-neutral-300 pointer-events-none -translate-x-1/2"
                style={{ left: `${opacityPct}%` }}
              />
            </div>

            <button
              type="button"
              onClick={() =>
                onChangeBrushOpacity(Math.min(1, Math.round((brushOpacity + 0.05) * 100) / 100))
              }
              data-testid="simple-opacity-inc-btn"
              aria-label="Aumentar opacidad"
              title="Aumentar opacidad"
              className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0 group"
            >
              <span className="w-7 h-7 rounded-full bg-neutral-950 group-hover:bg-neutral-800 border border-white/30 text-white flex items-center justify-center shadow">
                <Plus className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM 7-BUTTON BAR */}
      <footer
        aria-label="Barra principal de Modo Sencillo"
        className="w-full frosted-matte bg-[#2b2b2f]/95 backdrop-blur-md border-t border-white/15 safe-pb"
      >
        <div className="grid grid-cols-7 items-center min-h-[54px] max-w-4xl mx-auto">
          {/* 1. Brush <-> Eraser Quick Swap */}
          <button
            type="button"
            onClick={() => onSelectTool(selectedTool === 'eraser' ? 'pencil' : 'eraser')}
            data-testid="simple-swap-brush-eraser-btn"
            aria-label={selectedTool === 'eraser' ? 'Cambiar a Pincel' : 'Cambiar a Borrador'}
            title={
              selectedTool === 'eraser'
                ? 'Alternar Pincel / Goma (activo: Goma)'
                : 'Alternar Pincel / Goma (activo: Pincel)'
            }
            className="h-[52px] flex items-center justify-center text-white hover:bg-white/10 transition-colors studio-interactive"
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" aria-hidden="true">
              <path
                d="M16.5 4.5l3 3-7.8 7.8-3.4.4.4-3.4 7.8-7.8z"
                fill="currentColor"
                fillOpacity={selectedTool === 'eraser' ? '0.45' : '0.95'}
              />
              <path
                d="M6.5 14.5l3 3-2.5 2.5H4v-3l2.5-2.5z"
                stroke="currentColor"
                strokeWidth="1.6"
                fill={selectedTool === 'eraser' ? 'currentColor' : 'none'}
              />
              <path
                d="M6 6v3.5M6 6h3.5M18 18v-3.5M18 18h-3.5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* 2. Active Tool (opens Brush / Tools Popover) */}
          <button
            type="button"
            onClick={() => onTogglePopover('brush')}
            data-testid="simple-brush-popover-btn"
            aria-label="Seleccionar pincel y ajustes de trazo"
            title="Pinceles, Estabilizador y Ajustes"
            className={`h-[52px] flex items-center justify-center transition-colors studio-interactive ${
              openPopover === 'brush' ? 'bg-white/15 text-sky-300' : 'text-white hover:bg-white/10'
            }`}
          >
            {renderActiveBottomToolIcon(selectedTool)}
          </button>

          {/* 3. Brush Size Circle Badge (toggles Quick Sliders strip) */}
          <button
            type="button"
            onClick={onToggleSlidersExpanded}
            data-testid="simple-size-toggle-btn"
            aria-label={`Tamaño ${activeToolSize}, mostrar u ocultar barras rápidas`}
            title="Mostrar u ocultar barras rápidas de tamaño y opacidad"
            className="h-[52px] flex items-center justify-center text-white hover:bg-white/10 transition-colors studio-interactive"
          >
            <span
              className={`relative w-9 h-9 rounded-full bg-neutral-950 border-[1.5px] flex flex-col items-center justify-end pb-0.5 transition-colors ${
                slidersExpanded ? 'border-white text-white' : 'border-white/60 text-neutral-200'
              }`}
            >
              <span
                className="rounded-full bg-white/90 mb-auto mt-1.5"
                style={{
                  width: `${Math.max(3, Math.min(12, Math.round(2 + Math.sqrt(Math.max(1, activeToolSize)) * 0.42)))}px`,
                  height: `${Math.max(3, Math.min(12, Math.round(2 + Math.sqrt(Math.max(1, activeToolSize)) * 0.42)))}px`,
                }}
              />
              <span className="text-[10px] font-mono tabular-nums font-bold leading-none">
                {activeToolSize}
              </span>
            </span>
          </button>

          {/* 4. Color Square Swatch (tap to pick, drag for ColorDrop) */}
          <button
            type="button"
            onPointerDown={onColorCirclePointerDown}
            style={{ touchAction: 'none' }}
            data-testid="simple-color-btn"
            aria-label="Selector de color y relleno ColorDrop"
            title="Toca para elegir color · Arrastra al lienzo para rellenar"
            className={`h-[52px] flex items-center justify-center transition-colors cursor-grab active:cursor-grabbing ${
              openPopover === 'color' ? 'bg-white/15' : 'hover:bg-white/10'
            }`}
          >
            <span
              className="w-7 h-7 rounded-[4px] border border-white/55 shadow-inner"
              style={{ background: brushSwatchBackground }}
            />
          </button>

          {/* 5. Down Chevron (collapses quick sliders, then hides bars) */}
          <button
            type="button"
            onClick={() => {
              onClosePopover();
              if (slidersExpanded) {
                onToggleSlidersExpanded();
              } else {
                onCollapseBars();
              }
            }}
            data-testid="simple-collapse-btn"
            aria-label={slidersExpanded ? 'Ocultar deslizadores rápidos' : 'Ocultar barras'}
            title={slidersExpanded ? 'Ocultar deslizadores rápidos' : 'Ocultar barras'}
            className="h-[52px] flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 transition-colors studio-interactive"
          >
            {slidersExpanded ? <ArrowDown className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>

          {/* 6. Stacked Layers Button with Layer Count */}
          <button
            type="button"
            onClick={() => onTogglePopover('layers')}
            data-testid="simple-layers-btn"
            aria-label={`Capas (${layersCount})`}
            title={`Capas (${layersCount})`}
            className={`h-[52px] flex items-center justify-center transition-colors studio-interactive ${
              openPopover === 'layers'
                ? 'bg-white/15 text-sky-300'
                : 'text-white hover:bg-white/10'
            }`}
          >
            <span className="relative w-7 h-7 flex items-center justify-center">
              <Layers className="w-6 h-6 opacity-0" aria-hidden="true" />
              <span className="absolute -bottom-0.5 right-0.5 w-5 h-5 rounded-[3px] border border-white/55 bg-neutral-700/70" />
              <span className="absolute bottom-0.5 right-1 w-5 h-5 rounded-[3px] border border-white/75 bg-neutral-800/80" />
              <span className="relative z-10 w-5 h-5 rounded-[3px] bg-white text-neutral-950 font-bold font-mono tabular-nums text-[11px] flex items-center justify-center shadow">
                {layersCount}
              </span>
            </span>
          </button>

          {/* 7. Exit / Back Arrow */}
          <button
            type="button"
            onClick={() => {
              if (!isExitingProject) {
                onGoHome();
              }
            }}
            disabled={Boolean(isExitingProject)}
            data-testid="simple-exit-btn"
            aria-label="Volver al inicio"
            title="Guardar y volver al inicio"
            className="h-[52px] flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 disabled:opacity-45 transition-colors studio-interactive"
          >
            {isExitingProject ? (
              <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
            ) : (
              <ArrowLeft className="w-5 h-5" />
            )}
          </button>
        </div>
      </footer>
    </div>
  );
};
