import React, { useState } from 'react';
import {
  X, Settings, RotateCw, ZoomIn, FlipHorizontal2, Grid, Layers,
  Eye, EyeOff, Plus, Trash2, Copy, Film, Sparkles, Download, Home,
  Play, Pause, RefreshCw, Check, Pencil, Eraser, PaintBucket, Lasso,
  Wand2, Hand, Pipette, Square, Circle, Minus, Star, ClipboardPaste, Scissors, Bone,
  Highlighter, Package, Undo2, Redo2, LayoutGrid, Maximize2, MoveRight, Pin, PinOff, Lightbulb,
  Expand, Minimize2, PaintRoller, Grid3x3, PersonStanding, Image as ImageIcon, Monitor, Smartphone
} from 'lucide-react';
import { BRUSH_PRESETS } from '../data/presets';
import { registerCustomBrushCanvas } from '../utils/canvasRenderer';
import {
  BrushStyle,
  ClipboardData,
  CustomBrush,
  FloatingActionId,
  FloatingButtonConfig,
  LayerMeta,
  Project,
  ProjectMode,
  ReferenceWindowConfig,
  SelectionState,
  StoryboardResult,
  ToolType,
  UiLayoutMode,
} from '../types/animation';

interface GearMenuModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  currentFrameIndex: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onionSkin: boolean;
  onToggleOnionSkin: () => void;
  isLooping: boolean;
  onToggleLoop: () => void;
  onChangeFps: (fps: number) => void;
  onAddFrame: () => void;
  onDuplicateFrame: () => void;
  onDeleteFrame: () => void;
  onClearFrame: () => void;
  onSelectFrame: (idx: number) => void;
  // Tools & Stabilizer & Size & Taper
  selectedTool: ToolType;
  onSelectTool: (t: ToolType) => void;
  brushStyle: BrushStyle;
  onChangeBrushStyle: (style: BrushStyle) => void;
  brushSize: number;
  eraserSize: number;
  onChangeToolSize: (size: number) => void;
  brushOpacity: number;
  onChangeBrushOpacity: (opacity: number) => void;
  taperStart: number;
  onChangeTaperStart: (val: number) => void;
  taperEnd: number;
  onChangeTaperEnd: (val: number) => void;
  stabilizer: number;
  onChangeStabilizer: (val: number) => void;
  // Selection & Clipboard
  selection: SelectionState | null;
  clipboard: ClipboardData | null;
  onCopy: () => void;
  onPaste: () => void;
  onCutSelection: () => void;
  onDeselect: () => void;
  // View Transform
  zoom: number;
  onChangeZoom: (z: number) => void;
  rotation: number;
  onChangeRotation: (deg: number) => void;
  flipX: boolean;
  onToggleFlipX: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  onResetView: () => void;
  // Layers
  activeLayerId: string;
  onSelectLayer: (id: string) => void;
  onAddLayer: () => void;
  onDeleteLayer: (id: string) => void;
  onToggleLayerVisible: (id: string) => void;
  onChangeLayerOpacity: (id: string, opacity: number) => void;
  // Customizable Floating UI & Materials
  floatingButtons: FloatingButtonConfig[];
  onToggleFloatingButton: (id: FloatingActionId) => void;
  onToggleDockButton: (id: FloatingActionId) => void;
  onDockAllToRightPanel: () => void;
  onResetFloatingPositions: () => void;
  onOpenMaterials: () => void;
  // Exports & Navigation & Studio Mode / Fullscreen
  isDrawingOnly: boolean;
  onChangeProjectMode: (mode: ProjectMode) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onExportPng: () => void;
  onExportSpriteSheet: () => void;
  onExportWebM: () => Promise<void>;
  isExportingVideo: boolean;
  onGoHome: () => void;
  // Custom Brushes, Reference Window, and UI Layout Mode
  customBrushes: CustomBrush[];
  onAddCustomBrush: (b: CustomBrush) => void;
  referenceWindow: ReferenceWindowConfig;
  onUpdateReferenceWindow: (cfg: ReferenceWindowConfig) => void;
  uiLayoutMode: UiLayoutMode;
  onUpdateUiLayoutMode: (mode: UiLayoutMode) => void;
}

type ModalTab =
  | 'herramientas'
  | 'pinceles'
  | 'interfaz'
  | 'vista'
  | 'capas'
  | 'animacion'
  | 'ia'
  | 'exportar';

export const GearMenuModal: React.FC<GearMenuModalProps> = ({
  open,
  onClose,
  project,
  currentFrameIndex,
  isPlaying,
  onTogglePlay,
  onionSkin,
  onToggleOnionSkin,
  isLooping,
  onToggleLoop,
  onChangeFps,
  onAddFrame,
  onDuplicateFrame,
  onDeleteFrame,
  onClearFrame,
  onSelectFrame,
  selectedTool,
  onSelectTool,
  brushStyle,
  onChangeBrushStyle,
  brushSize,
  eraserSize,
  onChangeToolSize,
  brushOpacity,
  onChangeBrushOpacity,
  taperStart,
  onChangeTaperStart,
  taperEnd,
  onChangeTaperEnd,
  stabilizer,
  onChangeStabilizer,
  selection,
  clipboard,
  onCopy,
  onPaste,
  onCutSelection,
  onDeselect,
  zoom,
  onChangeZoom,
  rotation,
  onChangeRotation,
  flipX,
  onToggleFlipX,
  showGrid,
  onToggleGrid,
  onResetView,
  activeLayerId,
  onSelectLayer,
  onAddLayer,
  onDeleteLayer,
  onToggleLayerVisible,
  onChangeLayerOpacity,
  floatingButtons,
  onToggleFloatingButton,
  onToggleDockButton,
  onDockAllToRightPanel,
  onResetFloatingPositions,
  onOpenMaterials,
  isDrawingOnly,
  onChangeProjectMode,
  isFullscreen,
  onToggleFullscreen,
  onExportPng,
  onExportSpriteSheet,
  onExportWebM,
  isExportingVideo,
  onGoHome,
  customBrushes,
  onAddCustomBrush,
  referenceWindow,
  onUpdateReferenceWindow,
  uiLayoutMode,
  onUpdateUiLayoutMode,
}) => {
  const [tab, setTab] = useState<ModalTab>('herramientas');

  const [aiPrompt, setAiPrompt] = useState('Un personaje saltando con anticipación y rebote');
  const [aiLoading, setAiLoading] = useState(false);
  const [storyboard, setStoryboard] = useState<StoryboardResult | null>(null);
  const [aiTips, setAiTips] = useState('');
  const [aiError, setAiError] = useState('');

  if (!open) return null;

  const currentSize = selectedTool === 'eraser' ? eraserSize : brushSize;

  const handleGenerateStoryboard = async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/gemini/storyboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt, style: 'Animación 2D Táctil' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al generar storyboard');
      setStoryboard(data);
    } catch (err: any) {
      setAiError(err.message || 'Error de conexión');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGetTips = async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/gemini/animate-tips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ elementDescription: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al obtener consejos');
      setAiTips(data.tips || '');
    } catch (err: any) {
      setAiError(err.message || 'Error de conexión');
    } finally {
      setAiLoading(false);
    }
  };

  const allToolItems: { id: ToolType; label: string; icon: React.ComponentType<{ className?: string }>; highlight?: boolean }[] = [
    { id: 'pencil', label: 'Pincel', icon: Pencil },
    { id: 'eraser', label: 'Goma', icon: Eraser },
    { id: 'fill', label: 'Relleno', icon: PaintBucket },
    { id: 'auto-fill', label: 'Relleno Auto', icon: PaintRoller, highlight: true },
    { id: 'lasso-fill', label: 'Relleno Lazo', icon: Highlighter },
    { id: 'transform', label: 'Transformar', icon: Maximize2, highlight: true },
    { id: 'mesh-warp', label: 'Deform. Malla', icon: Grid3x3, highlight: true },
    { id: 'body-motion', label: 'Cuerpo Auto', icon: PersonStanding, highlight: true },
    { id: 'motion-path', label: 'Mov. Auto', icon: MoveRight, highlight: true },
    { id: 'smart-light', label: 'Luz / Foquito', icon: Lightbulb, highlight: true },
    { id: 'effects', label: 'Efectos', icon: Sparkles, highlight: true },
    { id: 'bone-puppet', label: 'Bone Puppet', icon: Bone, highlight: true },
    { id: 'lasso', label: 'Lazo', icon: Lasso },
    { id: 'wand', label: 'Sel. Auto', icon: Wand2 },
    { id: 'hand', label: 'Mover', icon: Hand },
    { id: 'eyedropper', label: 'Gotero', icon: Pipette },
    { id: 'line', label: 'Línea', icon: Minus },
    { id: 'rect', label: 'Caja', icon: Square },
    { id: 'circle', label: 'Círculo', icon: Circle },
    { id: 'star', label: 'Estrella', icon: Star },
  ];

  const toolItems = isDrawingOnly
    ? allToolItems.filter((item) => item.id !== 'motion-path' && item.id !== 'auto-fill')
    : allToolItems;

  const allQuickFloatingItems: {
    id: FloatingActionId;
    label: string;
    desc: string;
    accent: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'add-frame',
      label: '+ Fotograma (Azul)',
      desc: 'Añade un nuevo fotograma al instante',
      accent: 'bg-blue-600 text-white',
      icon: Plus,
    },
    {
      id: 'del-frame',
      label: '- Fotograma (Oscuro)',
      desc: 'Elimina el fotograma actual rápido',
      accent: 'bg-slate-900 border border-slate-600 text-slate-200',
      icon: Minus,
    },
    {
      id: 'materials',
      label: 'Materiales',
      desc: 'Caras, ojos, bocas, cuerpos y trazos guardados',
      accent: 'bg-emerald-600/20 border border-emerald-500/60 text-emerald-400',
      icon: Package,
    },
    {
      id: 'undo',
      label: 'Deshacer',
      desc: 'Botón táctil libre para deshacer',
      accent: 'bg-slate-800 text-slate-200',
      icon: Undo2,
    },
    {
      id: 'redo',
      label: 'Rehacer',
      desc: 'Botón táctil libre para rehacer',
      accent: 'bg-slate-800 text-slate-200',
      icon: Redo2,
    },
  ];

  const quickFloatingItems = isDrawingOnly
    ? allQuickFloatingItems.filter((item) => item.id !== 'add-frame' && item.id !== 'del-frame')
    : allQuickFloatingItems;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-800 rounded-t-3xl md:rounded-3xl w-full max-w-xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden w-10 h-1.5 bg-slate-700 rounded-full mx-auto mt-2.5" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">{project.name}</h3>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums truncate">
                {isDrawingOnly
                  ? `${project.width}×${project.height} px · ${project.dpi} DPI · Solo Dibujo`
                  : `${project.width}×${project.height} px · ${project.dpi} DPI · ${project.fps} FPS`}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 shrink-0"
            title="Cerrar panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 px-3 gap-1 overflow-x-auto shrink-0">
          {[
            { id: 'herramientas', label: 'Herramientas' },
            { id: 'pinceles', label: '10 Pinceles' },
            { id: 'interfaz', label: 'Interfaz Libre' },
            { id: 'vista', label: 'Vista' },
            { id: 'capas', label: `Capas (${project.layers.length})` },
            ...(!isDrawingOnly
              ? [
                  { id: 'animacion', label: `Animación (${project.frames.length})` },
                  { id: 'ia', label: 'Director IA' },
                ]
              : []),
            { id: 'exportar', label: 'Exportar' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as ModalTab)}
              className={`px-3 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                tab === item.id
                  ? 'border-blue-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {tab === 'herramientas' && (
            <div className="space-y-5">
              {/* Drawing & Selection & Bone Puppet Grid */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Herramienta activa
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {toolItems.map((item) => {
                    const Icon = item.icon;
                    const active = selectedTool === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          onSelectTool(item.id);
                          onClose();
                        }}
                        className={`py-2.5 px-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 min-h-[60px] transition-all ${
                          active
                            ? 'bg-blue-600 border-blue-400 text-white shadow-md shadow-blue-600/25'
                            : item.highlight
                            ? 'bg-indigo-600/15 border-indigo-500/50 text-indigo-200 hover:border-indigo-400'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="text-[10px] font-medium truncate max-w-full">{item.label}</span>
                      </button>
                    );
                  })}
                  <button
                    onClick={() => {
                      onClose();
                      onOpenMaterials();
                    }}
                    className="py-2.5 px-1.5 rounded-xl border border-emerald-500/50 bg-emerald-600/15 text-emerald-300 hover:border-emerald-400 flex flex-col items-center justify-center gap-1 min-h-[60px] transition-all"
                  >
                    <Package className="w-4 h-4" />
                    <span className="text-[10px] font-medium truncate max-w-full">Materiales</span>
                  </button>
                </div>
              </div>

              {/* Size + Reference Circle + Opacity + Stabilizer */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-white border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                    <div
                      style={{
                        width: Math.max(4, Math.min(54, currentSize)),
                        height: Math.max(4, Math.min(54, currentSize)),
                        opacity: selectedTool === 'eraser' ? 1 : brushOpacity,
                      }}
                      className={`rounded-full ${
                        selectedTool === 'eraser'
                          ? 'border-2 border-slate-900 bg-slate-200/60'
                          : 'border border-slate-900 bg-slate-900'
                      }`}
                    />
                  </div>

                  <div className="flex-1 space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-slate-200">
                          {selectedTool === 'eraser' ? 'Tamaño de goma' : 'Tamaño de pincel'}
                        </span>
                        <span className="font-mono tabular-nums text-blue-400">{currentSize} px</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={80}
                        value={currentSize}
                        onChange={(e) => onChangeToolSize(Number(e.target.value))}
                        className="w-full studio-slider"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-slate-200">Opacidad</span>
                        <span className="font-mono tabular-nums text-blue-400">
                          {Math.round(brushOpacity * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={brushOpacity}
                        onChange={(e) => onChangeBrushOpacity(Number(e.target.value))}
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>
                </div>

                {/* Stroke Stabilizer */}
                <div className="border-t border-slate-800 pt-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-200">Estabilizador de trazos</span>
                    <span className="font-mono tabular-nums text-blue-400">
                      {stabilizer === 0 ? 'Desactivado (0)' : `Nivel ${stabilizer} / 10`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={stabilizer}
                    onChange={(e) => onChangeStabilizer(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              {/* Copy / Paste / Cut / Deselect */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200">
                    Portapapeles y Selección
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {selection ? 'Área seleccionada' : 'Capa actual completa'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      onCopy();
                      onClose();
                    }}
                    className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
                  >
                    <Copy className="w-4 h-4 text-blue-400" />
                    Copiar
                  </button>
                  <button
                    onClick={() => {
                      onPaste();
                      onClose();
                    }}
                    disabled={!clipboard}
                    className="py-2.5 px-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
                  >
                    <ClipboardPaste className="w-4 h-4" />
                    Pegar
                  </button>
                  {selection && (
                    <>
                      <button
                        onClick={() => {
                          onCutSelection();
                          onClose();
                        }}
                        className="py-2.5 px-3 bg-slate-800 hover:bg-red-600/20 text-red-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
                      >
                        <Scissors className="w-4 h-4" />
                        Borrar selección
                      </button>
                      <button
                        onClick={() => {
                          onDeselect();
                          onClose();
                        }}
                        className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
                      >
                        Deseleccionar
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'pinceles' && (
            <div className="space-y-5">
              {/* 10 Brushes Grid */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-slate-300">
                    Biblioteca de Pinceles (10)
                  </label>
                  <span className="text-[11px] text-blue-400 font-medium">
                    {BRUSH_PRESETS.find((b) => b.id === brushStyle)?.name}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {BRUSH_PRESETS.map((b, idx) => {
                    const active = brushStyle === b.id;
                    return (
                      <button
                        key={b.id}
                        onClick={() => {
                          onChangeBrushStyle(b.id);
                          onSelectTool('pencil');
                        }}
                        className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 min-h-[54px] ${
                          active
                            ? 'bg-blue-600/20 border-blue-500 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">
                            {idx + 1}. {b.name}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono tabular-nums mt-0.5">
                            Inicio {Math.round(b.defaultTaperStart * 100)}% · Fin {Math.round(b.defaultTaperEnd * 100)}%
                          </div>
                        </div>
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${active ? 'bg-blue-400' : 'bg-slate-700'}`} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Importable Custom Brushes */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-blue-400" />
                    Pinceles Importados por Imagen
                  </span>
                  <label className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1.5 min-h-[36px]">
                    <Plus className="w-3.5 h-3.5" /> Importar Pincel
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          const dataUrl = ev.target?.result as string;
                          if (!dataUrl) return;
                          const img = new Image();
                          img.onload = () => {
                            const c = document.createElement('canvas');
                            c.width = img.naturalWidth || 64;
                            c.height = img.naturalHeight || 64;
                            const ctx = c.getContext('2d');
                            if (ctx) ctx.drawImage(img, 0, 0);
                            const brushId = `custom-brush-${Date.now()}`;
                            registerCustomBrushCanvas(brushId, c);
                            onAddCustomBrush({
                              id: brushId,
                              name: file.name.replace(/\.[^/.]+$/, ''),
                              dataUrl,
                              spacing: 8,
                            });
                            onChangeBrushStyle(brushId);
                            onSelectTool('pencil');
                          };
                          img.src = dataUrl;
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
                {customBrushes.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    Sube una textura, fuego, acuarela o forma para convertirla en pincel personalizado al instante.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {customBrushes.map((cb) => {
                      const active = brushStyle === cb.id;
                      return (
                        <button
                          key={cb.id}
                          onClick={() => {
                            onChangeBrushStyle(cb.id);
                            onSelectTool('pencil');
                          }}
                          className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all min-h-[48px] ${
                            active
                              ? 'bg-blue-600/25 border-blue-500 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <img src={cb.dataUrl} alt={cb.name} className="w-7 h-7 rounded object-cover bg-white shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold truncate">{cb.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono">Personalizado</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Start & End Taper Customization */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200">
                    Trazado fino (Grosor de Inicio y Fin)
                  </span>
                  <button
                    onClick={() => {
                      onChangeTaperStart(0.2);
                      onChangeTaperEnd(0.1);
                    }}
                    className="text-[11px] text-blue-400 hover:underline"
                  >
                    Punta fina
                  </button>
                </div>

                {/* Visual SVG Taper Preview */}
                <div className="h-12 bg-white rounded-xl border border-slate-700 flex items-center justify-center px-4">
                  <svg viewBox="0 0 240 40" className="w-full h-full">
                    {(() => {
                      const sR = Math.max(1, taperStart * 12);
                      const mR = 12;
                      const eR = Math.max(1, taperEnd * 12);
                      const pathD = `
                        M 16 ${20 - sR}
                        Q 80 ${20 - mR} 120 ${20 - mR}
                        Q 170 ${20 - mR} 224 ${20 - eR}
                        L 224 ${20 + eR}
                        Q 170 ${20 + mR} 120 ${20 + mR}
                        Q 80 ${20 + mR} 16 ${20 + sR}
                        Z
                      `;
                      return <path d={pathD} fill="#0f172a" />;
                    })()}
                  </svg>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-200">Tamaño de inicio</span>
                    <span className="font-mono tabular-nums text-blue-400">
                      {Math.round(taperStart * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={taperStart}
                    onChange={(e) => onChangeTaperStart(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-200">Tamaño de fin</span>
                    <span className="font-mono tabular-nums text-blue-400">
                      {Math.round(taperEnd * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={taperEnd}
                    onChange={(e) => onChangeTaperEnd(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'interfaz' && (
            <div className="space-y-5">
              {/* PC / Phone UI Layout Mode */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-blue-400" />
                    Diseño de Interfaz (PC / Teléfono)
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Ajusta la ergonomía de los controles flotantes y barras de herramientas según tu dispositivo.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onUpdateUiLayoutMode('phone')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[42px] ${
                      uiLayoutMode === 'phone'
                        ? 'bg-blue-600/25 border-blue-500 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" /> Teléfono (Táctil)
                  </button>
                  <button
                    onClick={() => onUpdateUiLayoutMode('pc')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[42px] ${
                      uiLayoutMode === 'pc'
                        ? 'bg-blue-600/25 border-blue-500 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Monitor className="w-4 h-4" /> PC (Escritorio)
                  </button>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white flex items-center gap-2">
                    <LayoutGrid className="w-4 h-4 text-blue-400" />
                    Botones libres y Panel Derecho
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Activa iconos para usarlos flotando sobre el lienzo o ánclalos al panel derecho ocultable para dibujar sin estorbos.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={onDockAllToRightPanel}
                    className="px-3 py-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap min-h-[40px]"
                  >
                    <Pin className="w-3.5 h-3.5" /> Anclar activos al panel
                  </button>
                  <button
                    onClick={onResetFloatingPositions}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap min-h-[40px]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reordenar flotantes
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Acciones rápidas y Materiales
                </label>
                <div className="space-y-2">
                  {quickFloatingItems.map((item) => {
                    const Icon = item.icon;
                    const cfg = floatingButtons.find((b) => b.id === item.id);
                    const enabled = Boolean(cfg?.enabled);
                    const docked = Boolean(cfg?.docked);
                    return (
                      <div
                        key={item.id}
                        className={`w-full p-3 rounded-2xl border flex items-center justify-between gap-2 min-h-[58px] transition-colors ${
                          enabled
                            ? 'bg-blue-600/15 border-blue-500/60'
                            : 'bg-slate-950 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${item.accent}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{item.label}</div>
                            <div className="text-[11px] text-slate-400 truncate">{item.desc}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {enabled && (
                            <button
                              type="button"
                              onClick={() => onToggleDockButton(item.id)}
                              className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold flex items-center gap-1 min-h-[38px] whitespace-nowrap border transition-colors ${
                                docked
                                  ? 'bg-indigo-600/25 border-indigo-400/60 text-indigo-200'
                                  : 'bg-slate-900 border-slate-700 text-slate-300'
                              }`}
                              title={docked ? 'Desanclar y dejar flotando' : 'Anclar al panel derecho'}
                            >
                              {docked ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
                              <span>{docked ? 'Panel' : 'Libre'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleFloatingButton(item.id)}
                            className={`px-3 py-2 rounded-xl text-[11px] font-semibold min-h-[38px] whitespace-nowrap ${
                              enabled ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {enabled ? 'Visible' : 'Oculto'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Iconos de herramientas (Flotantes o Anclados)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {toolItems.map((item) => {
                    const Icon = item.icon;
                    const actionId: FloatingActionId = `tool:${item.id}`;
                    const cfg = floatingButtons.find((b) => b.id === actionId);
                    const enabled = Boolean(cfg?.enabled);
                    const docked = Boolean(cfg?.docked);
                    return (
                      <div
                        key={actionId}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 min-h-[50px] transition-all ${
                          enabled
                            ? 'bg-blue-600/20 border-blue-500 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleFloatingButton(actionId)}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left min-h-[36px]"
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="text-xs font-medium truncate">{item.label}</span>
                        </button>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {enabled && (
                            <button
                              type="button"
                              onClick={() => onToggleDockButton(actionId)}
                              className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold flex items-center gap-1 min-h-[34px] border ${
                                docked
                                  ? 'bg-indigo-600/30 border-indigo-400/60 text-indigo-200'
                                  : 'bg-slate-900 border-slate-700 text-slate-300'
                              }`}
                              title={docked ? 'Soltar a pantalla' : 'Anclar al panel derecho'}
                            >
                              {docked ? <Pin className="w-3 h-3" /> : <PinOff className="w-3 h-3" />}
                              <span>{docked ? 'Panel' : 'Libre'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleFloatingButton(actionId)}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold min-h-[34px] ${
                              enabled ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {enabled ? 'Sí' : 'No'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'vista' && (
            <div className="space-y-5">
              {/* Reference Window */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-blue-400" />
                    Ventana de Referencia flotante
                  </span>
                  <button
                    onClick={() =>
                      onUpdateReferenceWindow({
                        ...referenceWindow,
                        open: !referenceWindow.open,
                      })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold min-h-[36px] ${
                      referenceWindow.open ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {referenceWindow.open ? 'Activa' : 'Desactivada'}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-2 min-h-[40px]">
                    <Plus className="w-4 h-4 text-blue-400" />
                    {referenceWindow.dataUrl ? 'Cambiar imagen' : 'Subir imagen de referencia'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          const dataUrl = ev.target?.result as string;
                          if (!dataUrl) return;
                          onUpdateReferenceWindow({
                            ...referenceWindow,
                            open: true,
                            dataUrl,
                          });
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  {referenceWindow.dataUrl && (
                    <button
                      onClick={() =>
                        onUpdateReferenceWindow({
                          ...referenceWindow,
                          dataUrl: null,
                          open: false,
                        })
                      }
                      className="py-2 px-3 bg-slate-900 hover:bg-red-600/20 text-red-300 rounded-xl text-xs font-semibold min-h-[40px]"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                {referenceWindow.open && referenceWindow.dataUrl && (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-300">Opacidad de referencia</span>
                      <span className="font-mono text-blue-400">{Math.round(referenceWindow.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={referenceWindow.opacity}
                      onChange={(e) =>
                        onUpdateReferenceWindow({
                          ...referenceWindow,
                          opacity: Number(e.target.value),
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                )}
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                    <ZoomIn className="w-4 h-4 text-blue-400" />
                    Acercamiento (Zoom)
                  </span>
                  <span className="text-xs font-mono text-blue-400 tabular-nums">
                    {Math.round(zoom * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={4}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => onChangeZoom(Number(e.target.value))}
                  className="w-full studio-slider"
                />
                <div className="flex gap-2">
                  {[0.5, 1, 1.5, 2].map((z) => (
                    <button
                      key={z}
                      onClick={() => onChangeZoom(z)}
                      className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-mono tabular-nums text-slate-300 min-h-[38px]"
                    >
                      {z * 100}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                    <RotateCw className="w-4 h-4 text-blue-400" />
                    Rotar lienzo
                  </span>
                  <span className="text-xs font-mono text-blue-400 tabular-nums">
                    {Math.round(rotation)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={rotation}
                  onChange={(e) => onChangeRotation(Number(e.target.value))}
                  className="w-full studio-slider"
                />
                <div className="grid grid-cols-5 gap-2">
                  {[-90, -15, 0, 15, 90].map((deg) => (
                    <button
                      key={deg}
                      onClick={() =>
                        deg === 0 ? onChangeRotation(0) : onChangeRotation(rotation + deg)
                      }
                      className="py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-mono tabular-nums text-slate-300 min-h-[38px]"
                    >
                      {deg === 0 ? '0°' : deg > 0 ? `+${deg}°` : `${deg}°`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={onToggleFlipX}
                  className={`py-3 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] ${
                    flipX
                      ? 'bg-blue-600/20 border-blue-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  <FlipHorizontal2 className="w-4 h-4" />
                  Voltear Espejo
                </button>
                <button
                  onClick={onToggleGrid}
                  className={`py-3 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] ${
                    showGrid
                      ? 'bg-blue-600/20 border-blue-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  <Grid className="w-4 h-4" />
                  Cuadrícula
                </button>
              </div>

              <button
                onClick={() => {
                  onToggleFullscreen();
                  onClose();
                }}
                className={`w-full py-3 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[46px] ${
                  isFullscreen
                    ? 'bg-blue-600 border-blue-400 text-white'
                    : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-100'
                }`}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Expand className="w-4 h-4 text-blue-400" />}
                {isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa (Ocultar iconos)'}
              </button>

              {/* Switch between Animación and Solo Dibujo */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                <span className="block text-xs font-semibold text-slate-300">
                  Modo de trabajo
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      onChangeProjectMode('animation');
                    }}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[42px] ${
                      !isDrawingOnly
                        ? 'bg-blue-600/20 border-blue-500 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Film className="w-3.5 h-3.5" /> Animación
                  </button>
                  <button
                    onClick={() => {
                      onChangeProjectMode('drawing');
                      setTab('herramientas');
                    }}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[42px] ${
                      isDrawingOnly
                        ? 'bg-emerald-600/20 border-emerald-500 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" /> Solo Dibujo
                  </button>
                </div>
              </div>

              <button
                onClick={onResetView}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
              >
                <RefreshCw className="w-4 h-4" />
                Restablecer posición, zoom y rotación
              </button>
            </div>
          )}

          {tab === 'capas' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Capas del proyecto
                </span>
                <button
                  onClick={onAddLayer}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[40px]"
                >
                  <Plus className="w-4 h-4" /> Nueva Capa
                </button>
              </div>

              <div className="space-y-2.5">
                {[...project.layers].reverse().map((layer: LayerMeta) => {
                  const isActive = layer.id === activeLayerId;
                  return (
                    <div
                      key={layer.id}
                      onClick={() => onSelectLayer(layer.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                        isActive
                          ? 'bg-blue-600/15 border-blue-500/60'
                          : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Layers className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
                          <span className="text-sm font-semibold text-white truncate">{layer.name}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleLayerVisible(layer.id);
                            }}
                            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 min-h-[40px] min-w-[40px] flex items-center justify-center"
                            title="Mostrar u ocultar capa"
                          >
                            {layer.visible ? <Eye className="w-4 h-4 text-blue-400" /> : <EyeOff className="w-4 h-4 text-slate-600" />}
                          </button>
                          {project.layers.length > 1 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteLayer(layer.id);
                              }}
                              className="p-2 rounded-xl bg-slate-900 hover:bg-red-600/20 text-slate-400 hover:text-red-400 min-h-[40px] min-w-[40px] flex items-center justify-center"
                              title="Eliminar capa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                        <span className="text-[11px] text-slate-400 shrink-0">Opacidad</span>
                        <input
                          type="range"
                          min={0.1}
                          max={1}
                          step={0.05}
                          value={layer.opacity}
                          onChange={(e) => onChangeLayerOpacity(layer.id, Number(e.target.value))}
                          className="flex-1 studio-slider"
                        />
                        <span className="text-[11px] font-mono tabular-nums text-slate-300 w-9 text-right">
                          {Math.round(layer.opacity * 100)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'animacion' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={onTogglePlay}
                  className={`py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] ${
                    isPlaying ? 'bg-amber-600 text-white' : 'bg-blue-600 text-white'
                  }`}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? 'Pausar' : 'Reproducir'}
                </button>
                <button
                  onClick={onToggleOnionSkin}
                  className={`py-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] ${
                    onionSkin
                      ? 'bg-blue-600/20 border-blue-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Check className={`w-4 h-4 ${onionSkin ? 'opacity-100' : 'opacity-0'}`} />
                  Papel Cebolla
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Velocidad (FPS)</label>
                  <div className="flex gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                    {[8, 12, 24, 30].map((val) => (
                      <button
                        key={val}
                        onClick={() => onChangeFps(val)}
                        className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium min-h-[38px] ${
                          project.fps === val ? 'bg-blue-600 text-white' : 'text-slate-400'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Repetición</label>
                  <button
                    onClick={onToggleLoop}
                    className={`w-full py-2.5 rounded-xl border text-xs font-semibold min-h-[46px] ${
                      isLooping
                        ? 'bg-blue-600/20 border-blue-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {isLooping ? 'Bucle Activado' : 'Una vez'}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Fotogramas</span>
                  <div className="flex gap-2">
                    <button
                      onClick={onAddFrame}
                      className="px-3 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1 min-h-[38px]"
                    >
                      <Plus className="w-3.5 h-3.5" /> Nuevo
                    </button>
                    <button
                      onClick={onDuplicateFrame}
                      className="px-3 py-2 bg-slate-800 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1 min-h-[38px]"
                    >
                      <Copy className="w-3.5 h-3.5" /> Duplicar
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {project.frames.map((f, idx) => (
                    <button
                      key={f.id}
                      onClick={() => onSelectFrame(idx)}
                      className={`h-16 rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                        currentFrameIndex === idx
                          ? 'border-blue-500 bg-blue-600/20 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      <span className="text-xs font-bold font-mono tabular-nums">#{idx + 1}</span>
                      <span className="text-[10px] text-slate-500 mt-0.5">{f.elements.length} trazos</span>
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={onClearFrame}
                    className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold min-h-[42px]"
                  >
                    Limpiar fotograma actual
                  </button>
                  <button
                    onClick={onDeleteFrame}
                    disabled={project.frames.length <= 1}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-red-600/20 text-red-400 rounded-xl text-xs font-semibold disabled:opacity-40 min-h-[42px]"
                  >
                    Eliminar fotograma
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'ia' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Describe tu idea de animación
                </label>
                <textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={handleGenerateStoryboard}
                  disabled={aiLoading}
                  className="py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  {aiLoading ? 'Generando...' : 'Crear Storyboard (4 pasos)'}
                </button>
                <button
                  onClick={handleGetTips}
                  disabled={aiLoading}
                  className="py-3 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] disabled:opacity-60"
                >
                  Consejos de Animación
                </button>
              </div>

              {aiError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-300">
                  {aiError}
                </div>
              )}

              {aiTips && (
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                  {aiTips}
                </div>
              )}

              {storyboard && (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div>
                    <h4 className="text-sm font-bold text-white">{storyboard.title}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{storyboard.description}</p>
                  </div>
                  <div className="space-y-2">
                    {storyboard.frames?.map((f) => (
                      <div key={f.frameNumber} className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <div className="text-xs font-semibold text-blue-400">
                          Fotograma {f.frameNumber} · {f.title}
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{f.description}</p>
                        <p className="text-[11px] text-slate-400 mt-1">Acción: {f.actionNotes}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'exportar' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                {!isDrawingOnly && (
                  <>
                    <button
                      onClick={onExportWebM}
                      disabled={isExportingVideo}
                      className="p-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-left flex items-center justify-between transition-colors min-h-[60px] disabled:opacity-60"
                    >
                      <div>
                        <div className="text-sm font-bold flex items-center gap-2">
                          <Film className="w-4 h-4" />
                          {isExportingVideo ? 'Renderizando video...' : 'Exportar Video Animado (.webm)'}
                        </div>
                        <div className="text-xs text-blue-100 mt-0.5">
                          Descarga la secuencia completa a {project.fps} FPS
                        </div>
                      </div>
                      <Download className="w-5 h-5 shrink-0" />
                    </button>

                    <button
                      onClick={onExportSpriteSheet}
                      className="p-4 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-white rounded-2xl text-left flex items-center justify-between transition-colors min-h-[60px]"
                    >
                      <div>
                        <div className="text-sm font-semibold">Exportar Hoja de Sprites (.png)</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Todos los {project.frames.length} fotogramas en una tira horizontal
                        </div>
                      </div>
                      <Download className="w-5 h-5 text-slate-400 shrink-0" />
                    </button>
                  </>
                )}

                <button
                  onClick={onExportPng}
                  className={`p-4 rounded-2xl text-left flex items-center justify-between transition-colors min-h-[60px] ${
                    isDrawingOnly
                      ? 'bg-blue-600 hover:bg-blue-500 text-white'
                      : 'bg-slate-950 hover:bg-slate-800 border border-slate-800 text-white'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">
                      {isDrawingOnly ? 'Exportar Dibujo Completo (.png)' : 'Exportar Fotograma Actual (.png)'}
                    </div>
                    <div className={`text-xs mt-0.5 ${isDrawingOnly ? 'text-blue-100' : 'text-slate-400'}`}>
                      {isDrawingOnly
                        ? 'Imagen en alta resolución con todas las capas visibles'
                        : `Imagen individual del fotograma #${currentFrameIndex + 1}`}
                    </div>
                  </div>
                  <Download className={`w-5 h-5 shrink-0 ${isDrawingOnly ? 'text-white' : 'text-slate-400'}`} />
                </button>
              </div>

              <div className="border-t border-slate-800 pt-4">
                <button
                  onClick={() => {
                    onClose();
                    onGoHome();
                  }}
                  className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[48px]"
                >
                  <Home className="w-4 h-4" />
                  Guardar y Volver al Inicio
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
