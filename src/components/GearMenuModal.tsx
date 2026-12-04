import React, { useRef, useState } from 'react';
import {
  X, Settings, RotateCw, ZoomIn, FlipHorizontal2, Grid, Layers,
  Eye, EyeOff, Plus, Trash2, Copy, Film, Sparkles, Download, Home,
  Play, Pause, RefreshCw, Check, Pencil, Eraser, PaintBucket, Lasso,
  Wand2, Hand, Pipette, Square, Circle, Minus, Star, ClipboardPaste, Scissors, Bone,
  Highlighter, Package, Undo2, Redo2, LayoutGrid, Maximize2, MoveRight, Pin, PinOff, Lightbulb,
  Expand, Minimize2, PaintRoller, Grid3x3, PersonStanding, Image as ImageIcon, Monitor, Smartphone,
  Spline, Video, Music, Volume2, Compass, Droplet, Contrast, ArrowLeftRight, Type,
  BoxSelect, Fingerprint, Stamp, Crop, Ruler, Hexagon, Waypoints, Grid2x2, SprayCan, SlidersHorizontal, Search, Box,
  Zap, SunMedium, Move, ArrowUp, ArrowDown, GripVertical, Edit3,
  Ghost, Orbit, Table2, TrendingUp, Palette, Maximize, Disc,
  SplitSquareVertical, FlipHorizontal, CloudSun, Activity, Camera, Merge, Timer,
  SwatchBook, ListChecks, MessageSquarePlus, Sparkle, Repeat,
  ShieldAlert, Award, Moon, CircleDot
} from 'lucide-react';
import {
  ANIMATION_STYLE_PRESETS,
  BRUSH_PRESETS,
  PAPER_COLORS,
} from '../data/presets';
import { registerCustomBrushCanvas } from '../utils/canvasRenderer';
import { BrushStrokePreview } from './BrushStrokePreview';
import {
  AnimationStyleId,
  AnimationStylePreset,
  BrushCategory,
  BrushStyle,
  ClipboardData,
  CustomBrush,
  FloatingActionId,
  FloatingButtonConfig,
  GuideOverlayType,
  LayerMeta,
  OnionSkinConfig,
  Project,
  ProjectAudioConfig,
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
  brushColor?: string;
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
  onCommitLayerOpacity?: () => void;
  onMoveLayer?: (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => void;
  onReorderLayer?: (fromIndex: number, toIndex: number) => void;
  onRenameLayer?: (id: string, name: string) => void;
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
  // Custom Brushes, Reference Window, Image Import, and UI Layout Mode
  customBrushes: CustomBrush[];
  onAddCustomBrush: (b: CustomBrush) => void;
  onDeleteCustomBrush?: (id: string) => void;
  referenceWindow: ReferenceWindowConfig;
  onUpdateReferenceWindow: (cfg: ReferenceWindowConfig) => void;
  onImportImageToCanvas: (
    dataUrl: string,
    name: string,
    opts: { createNewLayer: boolean; opacity: number; scale: number; fitMode: 'fit' | 'original' }
  ) => void;
  gearDocked: boolean;
  onToggleGearDock: () => void;
  uiLayoutMode: UiLayoutMode;
  onUpdateUiLayoutMode: (mode: UiLayoutMode) => void;
  // Audio Sync
  onUploadAudio: (file: File) => void;
  onUpdateAudio: (patch: Partial<ProjectAudioConfig>) => void;
  onRemoveAudio: () => void;
  onFitFramesToAudio: () => void;
  onFitFpsToAudio: () => void;
  onOpen3DStudio: () => void;
  // Pro Animation Configs & Style Profiles
  onionSkinConfig: OnionSkinConfig;
  onUpdateOnionSkinConfig: (patch: Partial<OnionSkinConfig>) => void;
  guideOverlay: GuideOverlayType;
  onChangeGuideOverlay: (g: GuideOverlayType) => void;
  activeStyleId: AnimationStyleId | null;
  onApplyStylePreset: (preset: AnimationStylePreset) => void;
  onChangePaperColor: (color: string) => void;
  onHoldDuplicateFrame: (count: 2 | 3) => void;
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
  brushColor = '#0f172a',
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
  onCommitLayerOpacity,
  onMoveLayer,
  onReorderLayer,
  onRenameLayer,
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
  onDeleteCustomBrush,
  referenceWindow,
  onUpdateReferenceWindow,
  onImportImageToCanvas,
  gearDocked,
  onToggleGearDock,
  uiLayoutMode,
  onUpdateUiLayoutMode,
  onUploadAudio,
  onUpdateAudio,
  onRemoveAudio,
  onFitFramesToAudio,
  onFitFpsToAudio,
  onOpen3DStudio,
  onionSkinConfig,
  onUpdateOnionSkinConfig,
  guideOverlay,
  onChangeGuideOverlay,
  activeStyleId,
  onApplyStylePreset,
  onChangePaperColor,
  onHoldDuplicateFrame,
}) => {
  const [tab, setTab] = useState<ModalTab>('herramientas');
  const [brushCategory, setBrushCategory] = useState<'Todas' | BrushCategory>('Todas');
  const [brushQuery, setBrushQuery] = useState<string>('');
  const [importNewLayer, setImportNewLayer] = useState(true);
  const [importOpacity, setImportOpacity] = useState(0.85);
  const [importScale, setImportScale] = useState(1);
  const [importFitMode, setImportFitMode] = useState<'fit' | 'original'>('fit');
  const [draggedLayerIdx, setDraggedLayerIdx] = useState<number | null>(null);
  const [dragOverLayerIdx, setDragOverLayerIdx] = useState<number | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editingLayerName, setEditingLayerName] = useState<string>('');
  const backdropPointerDownRef = useRef(false);

  const [aiPrompt, setAiPrompt] = useState('Un personaje saltando con anticipación y rebote');
  const [aiLoading, setAiLoading] = useState(false);
  const [storyboard, setStoryboard] = useState<StoryboardResult | null>(null);
  const [aiTips, setAiTips] = useState('');
  const [aiError, setAiError] = useState('');

  if (!open) return null;

  const normalizeAngle = (deg: number) => {
    let d = deg;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  };

  const handleCanvasImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (!dataUrl) return;
      onImportImageToCanvas(dataUrl, file.name.replace(/\.[^.]+$/, ''), {
        createNewLayer: importNewLayer,
        opacity: importOpacity,
        scale: importScale,
        fitMode: importFitMode,
      });
      onClose();
    };
    reader.readAsDataURL(file);
  };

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
    { id: 'move-object', label: 'Mover Objeto', icon: Move, highlight: true },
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
    { id: 'symmetry', label: 'Simetría', icon: FlipHorizontal2, highlight: true },
    { id: 'bezier', label: 'Curva Vector', icon: Spline, highlight: true },
    { id: 'camera', label: 'Cámara 2D', icon: Video, highlight: true },
    { id: 'perspective-grid', label: 'Perspectiva', icon: Compass, highlight: true },
    { id: 'liquify', label: 'Licuar', icon: Droplet, highlight: true },
    { id: 'gradient', label: 'Degradado', icon: Contrast, highlight: true },
    { id: 'inbetween', label: 'Intercalar', icon: ArrowLeftRight, highlight: true },
    { id: 'text', label: 'Texto', icon: Type, highlight: true },
    { id: 'marquee', label: 'Marco Sel.', icon: BoxSelect, highlight: true },
    { id: 'smudge', label: 'Difuminar', icon: Fingerprint, highlight: true },
    { id: 'clone', label: 'Clonar', icon: Stamp, highlight: true },
    { id: 'crop', label: 'Recortar', icon: Crop, highlight: true },
    { id: 'ruler', label: 'Regla', icon: Ruler, highlight: true },
    { id: 'polygon', label: 'Polígono', icon: Hexagon, highlight: true },
    { id: 'polyline', label: 'Polilínea', icon: Waypoints, highlight: true },
    { id: 'pixel', label: 'Pixel Art', icon: Grid2x2, highlight: true },
    { id: 'scatter', label: 'Partículas', icon: SprayCan, highlight: true },
    { id: 'color-adjust', label: 'Color HSL', icon: SlidersHorizontal, highlight: true },
    { id: 'speedlines', label: 'Líneas Acción', icon: Zap, highlight: true },
    { id: 'cel-shade', label: 'Sombra Cel', icon: SunMedium, highlight: true },
    { id: 'ref-3d', label: 'Ref. 3D / Rig', icon: Box, highlight: true },
    { id: 'frame-shift', label: 'Shift & Trace', icon: Ghost, highlight: true },
    { id: 'arc-tracker', label: 'Arcos Mov.', icon: Orbit, highlight: true },
    { id: 'dope-sheet', label: 'Carta X-Sheet', icon: Table2, highlight: true },
    { id: 'magic-vector-clean', label: 'Suavizar Tinta', icon: Wand2, highlight: true },
    { id: 'keyframe-easing', label: 'Curva Easing', icon: TrendingUp, highlight: true },
    { id: 'chroma-key', label: 'Quitar Fondo', icon: Scissors, highlight: true },
    { id: 'auto-rim-outline', label: 'Contorno Auto', icon: Layers, highlight: true },
    { id: 'palette-recolor', label: 'Recolorear', icon: Palette, highlight: true },
    { id: 'squash-stretch', label: 'Squash Pro', icon: Maximize, highlight: true },
    { id: 'halftone-shader', label: 'Trama Cómic', icon: Disc, highlight: true },
    { id: 'frame-onion-custom', label: 'Fantasma Libre', icon: Ghost, highlight: true },
    { id: 'split-wipe-compare', label: 'Comparar Split', icon: SplitSquareVertical, highlight: true },
    { id: 'smart-cutout-rect', label: 'Recorte Rápido', icon: Crop, highlight: true },
    { id: 'flip-rotate-layer', label: 'Espejo y Giro', icon: FlipHorizontal, highlight: true },
    { id: 'flip-reverse-h', label: 'Espejo Der<->Izq', icon: FlipHorizontal2, highlight: true },
    { id: 'flip-reverse-v', label: 'Espejo Ar<->Ab', icon: ArrowUp, highlight: true },
    { id: 'auto-shadow-drop', label: 'Sombra Suelo', icon: CloudSun, highlight: true },
    { id: 'motion-smear', label: 'Smear Acción', icon: Activity, highlight: true },
    { id: 'camera-shake-fx', label: 'Temblor Cámara', icon: Camera, highlight: true },
    { id: 'layer-merge-flatten', label: 'Fusionar Capas', icon: Merge, highlight: true },
    { id: 'frame-pace-timer', label: 'Ritmo BPM', icon: Timer, highlight: true },
    { id: 'color-harmony-wheel', label: 'Armonía Color', icon: SwatchBook, highlight: true },
    { id: 'batch-frame-edit', label: 'Lote Frames', icon: ListChecks, highlight: true },
    { id: 'speech-sfx-stamp', label: 'Onomatopeyas', icon: MessageSquarePlus, highlight: true },
    { id: 'background-sky-gen', label: 'Cielo / Fondo', icon: Sparkle, highlight: true },
    { id: 'pixel-clean-defringe', label: 'Limpiar Halos', icon: Eraser, highlight: true },
    { id: 'loop-seam-helper', label: 'Bucle Perfecto', icon: Repeat, highlight: true },
    { id: 'canvas-grid-isometric', label: 'Rejilla Isométrica', icon: Grid3x3, highlight: true },
    { id: 'canvas-rulers-guides', label: 'Guías de Regla', icon: Ruler, highlight: true },
    { id: 'canvas-snap-grid', label: 'Imantar Rejilla', icon: Compass, highlight: true },
    { id: 'canvas-perspective-guide', label: 'Guía Perspectiva', icon: Grid, highlight: true },
    { id: 'canvas-safe-zone', label: 'Zona Segura TV', icon: Monitor, highlight: true },
    { id: 'canvas-mirror-axis', label: 'Eje Simetría', icon: FlipHorizontal2, highlight: true },
    { id: 'canvas-center-cross', label: 'Cruz Central', icon: CircleDot, highlight: true },
    { id: 'canvas-auto-contrast', label: 'Auto Contraste', icon: Contrast, highlight: true },
    { id: 'canvas-desaturate-art', label: 'Blanco y Negro', icon: SlidersHorizontal, highlight: true },
    { id: 'canvas-invert-colors', label: 'Invertir Colores', icon: ShieldAlert, highlight: true },
    { id: 'canvas-sepia-tone', label: 'Tono Sepia', icon: Award, highlight: true },
    { id: 'canvas-sharpen-edges', label: 'Enfocar Bordes', icon: Sparkle, highlight: true },
    { id: 'canvas-normalize-layer', label: 'Normalizar Luz', icon: SunMedium, highlight: true },
    { id: 'canvas-trim-alpha', label: 'Recortar Halos', icon: Eraser, highlight: true },
    { id: 'canvas-fill-pattern', label: 'Trama Textura', icon: PaintRoller, highlight: true },
    { id: 'canvas-gradient-map', label: 'Mapa Degradado', icon: Palette, highlight: true },
    { id: 'canvas-posterize-tones', label: 'Posterizar Tonos', icon: Layers, highlight: true },
    { id: 'canvas-vignette-frame', label: 'Viñeta Rápida', icon: Moon, highlight: true },
    { id: 'canvas-film-grain', label: 'Grano Analógico', icon: Film, highlight: true },
    { id: 'canvas-soft-glow', label: 'Brillo Suave', icon: Sparkles, highlight: true },
  ];

  const toolItems = isDrawingOnly
    ? allToolItems.filter(
        (item) =>
          item.id !== 'motion-path' &&
          item.id !== 'auto-fill' &&
          item.id !== 'camera' &&
          item.id !== 'inbetween' &&
          item.id !== 'frame-shift' &&
          item.id !== 'arc-tracker' &&
          item.id !== 'dope-sheet' &&
          item.id !== 'keyframe-easing' &&
          item.id !== 'frame-onion-custom' &&
          item.id !== 'split-wipe-compare' &&
          item.id !== 'camera-shake-fx' &&
          item.id !== 'frame-pace-timer' &&
          item.id !== 'batch-frame-edit' &&
          item.id !== 'loop-seam-helper'
      )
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
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-[gearBackdropIn_0.22s_ease-out]"
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropPointerDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropPointerDownRef.current = false;
      }}
    >
      <div
        className="bg-slate-900 border border-slate-800 rounded-t-3xl md:rounded-3xl w-full max-w-xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-[gearPanelDeploy_0.34s_cubic-bezier(0.16,1,0.3,1)] origin-bottom md:origin-center"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden w-10 h-1.5 bg-slate-700 rounded-full mx-auto mt-2.5" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5 animate-[spin_10s_linear_infinite]" />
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

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleGearDock}
              className={`px-2.5 h-10 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 border transition-colors ${
                gearDocked
                  ? 'bg-indigo-600/25 border-indigo-400/60 text-indigo-200'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
              }`}
              title={
                gearDocked
                  ? 'Engranaje anclado al panel derecho (toca para dejarlo flotando)'
                  : 'Anclar este icono de engranaje al panel derecho'
              }
            >
              {gearDocked ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{gearDocked ? 'Anclado' : 'Anclar'}</span>
            </button>

            <button
              onClick={onClose}
              className="w-11 h-11 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 shrink-0"
              title="Cerrar panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 px-3 gap-1 overflow-x-auto shrink-0">
          {[
            { id: 'herramientas', label: 'Herramientas' },
            { id: 'pinceles', label: `${BRUSH_PRESETS.length} Pinceles` },
            { id: 'interfaz', label: 'Interfaz Libre' },
            { id: 'vista', label: 'Vista' },
            { id: 'capas', label: `Capas (${project.layers.length})` },
            ...(!isDrawingOnly
              ? [
                  { id: 'animacion', label: `Animación (${project.frames.length})` },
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
              {/* Studio Animation Style Profiles (Anime, Acción Manga, Caricatura, Cut-Out, Genga) */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    Perfiles de Estilo (Pincel + Paleta + FPS)
                  </span>
                  <span className="text-[10px] text-slate-400">1 toque</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {ANIMATION_STYLE_PRESETS.map((preset) => {
                    const isCurrent = activeStyleId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onApplyStylePreset(preset);
                          setBrushCategory('Anime y Caricatura');
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          isCurrent
                            ? 'bg-blue-600/20 border-blue-500 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold flex items-center gap-1.5 truncate">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: preset.badgeColor }}
                            />
                            {preset.name}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {preset.fps} FPS
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{preset.subtitle}</p>
                        <div className="flex items-center gap-1 mt-1.5">
                          {preset.palette.slice(0, 8).map((hex, i) => (
                            <span
                              key={`${preset.id}-${i}`}
                              className="w-3 h-3 rounded-sm border border-white/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Categorized Brushes Library */}
              <div>
                <div className="flex items-center justify-between mb-2 gap-2">
                  <label className="text-xs font-semibold text-slate-300">
                    Biblioteca de Pinceles ({BRUSH_PRESETS.length})
                  </label>
                  <span className="text-[11px] text-blue-400 font-medium truncate">
                    {BRUSH_PRESETS.find((b) => b.id === brushStyle)?.name ||
                      customBrushes.find((c) => c.id === brushStyle)?.name ||
                      'Personalizado'}
                  </span>
                </div>

                {/* Live Active Brush Preview Strip */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 mb-3 flex items-center gap-3">
                  <BrushStrokePreview
                    live
                    brushStyle={brushStyle}
                    color={brushColor}
                    strokeWidth={brushSize}
                    opacity={brushOpacity}
                    taperStart={taperStart}
                    taperEnd={taperEnd}
                    width={148}
                    height={36}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">
                      {BRUSH_PRESETS.find((b) => b.id === brushStyle)?.name ||
                        customBrushes.find((c) => c.id === brushStyle)?.name ||
                        'Pincel activo'}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      {brushSize}px · {Math.round(brushOpacity * 100)}% opacidad · {Math.round(taperStart * 100)}/{Math.round(taperEnd * 100)}% punta
                    </div>
                  </div>
                </div>

                {/* Search & Category Filters */}
                <div className="space-y-2 mb-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={brushQuery}
                      onChange={(e) => setBrushQuery(e.target.value)}
                      placeholder="Buscar pincel (anime, aura, llama, cartoon, vector, cel)..."
                      className="w-full pl-8 pr-8 py-2 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl text-xs text-white placeholder-slate-500 outline-none"
                    />
                    {brushQuery && (
                      <button
                        type="button"
                        onClick={() => setBrushQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {(
                      [
                        'Todas',
                        'Anime y Caricatura',
                        'Tinta y Cómic',
                        'Lápices y Carboncillo',
                        'Pintura y Acuarela',
                        'Marcadores y Caligrafía',
                        'Texturas y Efectos',
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setBrushCategory(cat)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition-colors ${
                          brushCategory === cat
                            ? 'bg-blue-600 border-blue-400 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const q = brushQuery.trim().toLowerCase();
                  const filtered = BRUSH_PRESETS.filter((b) => {
                    const catMatch = brushCategory === 'Todas' || b.category === brushCategory;
                    const qMatch =
                      !q ||
                      b.name.toLowerCase().includes(q) ||
                      (b.category && b.category.toLowerCase().includes(q));
                    return catMatch && qMatch;
                  });
                  if (filtered.length === 0) {
                    return (
                      <p className="text-xs text-slate-400 py-6 text-center bg-slate-950 border border-slate-800 rounded-xl">
                        No hay pinceles que coincidan con "{brushQuery}".
                      </p>
                    );
                  }
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1">
                      {filtered.map((b) => {
                        const globalIdx = BRUSH_PRESETS.findIndex((x) => x.id === b.id);
                        const active = brushStyle === b.id;
                        return (
                          <button
                            key={b.id}
                            onClick={() => {
                              onChangeBrushStyle(b.id);
                              onSelectTool('pencil');
                            }}
                            className={`p-2 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                              active
                                ? 'bg-blue-600/20 border-blue-500 text-white shadow-sm'
                                : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <BrushStrokePreview
                              brushStyle={b.id}
                              taperStart={b.defaultTaperStart}
                              taperEnd={b.defaultTaperEnd}
                              width={210}
                              height={30}
                              className="w-full h-[30px]"
                            />
                            <div className="flex items-center justify-between gap-2 px-0.5">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold truncate">
                                  {globalIdx + 1}. {b.name}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {b.category || 'General'}
                                </div>
                              </div>
                              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${active ? 'bg-blue-400' : 'bg-slate-700'}`} />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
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
                        e.target.value = '';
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {customBrushes.map((cb) => {
                      const active = brushStyle === cb.id;
                      return (
                        <div
                          key={cb.id}
                          className={`p-2 rounded-xl border flex items-center gap-2 transition-all min-h-[48px] ${
                            active
                              ? 'bg-blue-600/25 border-blue-500 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onChangeBrushStyle(cb.id);
                              onSelectTool('pencil');
                            }}
                            className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                          >
                            <img src={cb.dataUrl} alt={cb.name} className="w-7 h-7 rounded object-cover bg-white shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold truncate">{cb.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono">Personalizado</div>
                            </div>
                          </button>
                          {onDeleteCustomBrush && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomBrush(cb.id)}
                              className="p-1.5 rounded-lg hover:bg-red-600/25 text-slate-400 hover:text-red-300 shrink-0"
                              title="Eliminar pincel importado"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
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
                  Acciones rápidas, Engranaje y Materiales
                </label>
                <div className="space-y-2">
                  <div
                    className={`w-full p-3 rounded-2xl border flex items-center justify-between gap-2 min-h-[58px] transition-colors ${
                      gearDocked
                        ? 'bg-indigo-600/15 border-indigo-500/60'
                        : 'bg-blue-600/15 border-blue-500/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-slate-900 border-2 border-blue-500/70 text-blue-400">
                        <Settings className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">Engranaje Principal (⚙️)</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          Menú de herramientas, pinceles, capas y vista
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onToggleGearDock}
                      className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold flex items-center gap-1 min-h-[38px] whitespace-nowrap border transition-colors shrink-0 ${
                        gearDocked
                          ? 'bg-indigo-600/25 border-indigo-400/60 text-indigo-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                      title={gearDocked ? 'Desanclar y dejar flotando' : 'Anclar al panel derecho'}
                    >
                      {gearDocked ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
                      <span>{gearDocked ? 'Panel' : 'Libre'}</span>
                    </button>
                  </div>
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
              {/* 3D Reference & Articulation Studio */}
              <div className="bg-slate-950 border border-blue-500/40 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white flex items-center gap-2">
                      <Box className="w-4 h-4 text-blue-400" />
                      Estudio 3D Articulable (Referencia Corporal)
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Importa modelos 3D (.glb, .fbx, .obj, .stl, .dae, .ply, .bvh, .vrm, .3ds, .usdz...), articula huesos, moldea con detectores y estampa poses o movimientos en capas 2D.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpen3DStudio();
                  }}
                  className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[42px]"
                >
                  <Box className="w-4 h-4" />
                  Abrir Referencia 3D Articulable
                </button>
              </div>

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

              {/* Import Image directly onto Canvas (customizable) */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-emerald-400" />
                    Importar Imagen al Lienzo
                  </span>
                  <button
                    type="button"
                    onClick={() => setImportNewLayer((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                      importNewLayer
                        ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {importNewLayer ? 'Capa Nueva' : 'Capa Actual'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Opacidad inicial</span>
                      <span className="font-mono text-emerald-400">{Math.round(importOpacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={importOpacity}
                      onChange={(e) => setImportOpacity(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Escala inicial</span>
                      <span className="font-mono text-emerald-400">{Math.round(importScale * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2.5}
                      step={0.05}
                      value={importScale}
                      onChange={(e) => setImportScale(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setImportFitMode((m) => (m === 'fit' ? 'original' : 'fit'))}
                    className="px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-[11px] font-semibold min-h-[40px] whitespace-nowrap"
                  >
                    {importFitMode === 'fit' ? 'Ajustar al lienzo' : 'Tamaño real'}
                  </button>
                  <label className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-2 min-h-[40px]">
                    <Plus className="w-4 h-4" /> Elegir Imagen (.png/.jpg)
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleCanvasImageFile(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                    <ZoomIn className="w-4 h-4 text-blue-400" />
                    Acercamiento (Zoom hasta 1600%)
                  </span>
                  <span className="text-xs font-mono text-blue-400 tabular-nums">
                    {Math.round(zoom * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={16}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => onChangeZoom(Number(e.target.value))}
                  className="w-full studio-slider"
                />
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {[0.5, 1, 2, 4, 8, 16].map((z) => (
                    <button
                      key={z}
                      onClick={() => onChangeZoom(z)}
                      className={`py-2 border rounded-xl text-xs font-mono tabular-nums min-h-[38px] ${
                        Math.abs(zoom - z) < 0.05
                          ? 'bg-blue-600 border-blue-400 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                      }`}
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
                        deg === 0
                          ? onChangeRotation(0)
                          : onChangeRotation(normalizeAngle(rotation + deg))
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

              {/* Pro Studio Guides & Paper Color */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-3">
                <div>
                  <span className="block text-xs font-semibold text-slate-200 mb-2">
                    Guías Profesionales de Encuadre
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'Sin Guía' },
                        { id: 'tv-safe', label: 'TV Safe 90/80%' },
                        { id: 'thirds', label: 'Tercios' },
                        { id: 'turnaround', label: '8 Cabezas' },
                        { id: 'center-cross', label: 'Ejes / Cruz' },
                      ] as { id: GuideOverlayType; label: string }[]
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onChangeGuideOverlay(g.id)}
                        className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold min-h-[36px] ${
                          guideOverlay === g.id
                            ? 'bg-blue-600/25 border-blue-500 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-2.5">
                  <span className="block text-xs font-semibold text-slate-200 mb-2">
                    Papel de Mesa de Luz / Estudio
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PAPER_COLORS.map((pc) => (
                      <button
                        key={pc.value}
                        type="button"
                        onClick={() => onChangePaperColor(pc.value)}
                        className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 ${
                          project.paperColor === pc.value
                            ? 'bg-blue-600/25 border-blue-500 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-600"
                          style={{ backgroundColor: pc.value }}
                        />
                        {pc.label}
                      </button>
                    ))}
                  </div>
                </div>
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
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <span className="text-xs font-semibold text-slate-300 block">
                    Capas del proyecto ({project.layers.length})
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Arriba = al frente · Abajo = detrás (usa ↑↓ o arrastra)
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpen3DStudio();
                    }}
                    className="px-3 py-2 bg-indigo-600/25 hover:bg-indigo-600/35 border border-indigo-500/50 text-indigo-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[40px]"
                  >
                    <Box className="w-4 h-4" /> Ref. 3D
                  </button>
                  <label className="px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[40px] cursor-pointer">
                    <ImageIcon className="w-4 h-4" /> Importar Imagen
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleCanvasImageFile(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    onClick={onAddLayer}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[40px]"
                  >
                    <Plus className="w-4 h-4" /> Nueva Capa
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {[...project.layers].reverse().map((layer: LayerMeta, revIdx) => {
                  const actualIdx = project.layers.length - 1 - revIdx;
                  const isTop = actualIdx === project.layers.length - 1;
                  const isBottom = actualIdx === 0;
                  const isActive = layer.id === activeLayerId;
                  const isDragTarget = dragOverLayerIdx === actualIdx && draggedLayerIdx !== actualIdx;
                  return (
                    <div
                      key={layer.id}
                      draggable={project.layers.length > 1 && editingLayerId !== layer.id}
                      onDragStart={() => setDraggedLayerIdx(actualIdx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverLayerIdx !== actualIdx) setDragOverLayerIdx(actualIdx);
                      }}
                      onDragLeave={() => {
                        if (dragOverLayerIdx === actualIdx) setDragOverLayerIdx(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedLayerIdx !== null && draggedLayerIdx !== actualIdx && onReorderLayer) {
                          onReorderLayer(draggedLayerIdx, actualIdx);
                        }
                        setDraggedLayerIdx(null);
                        setDragOverLayerIdx(null);
                      }}
                      onDragEnd={() => {
                        setDraggedLayerIdx(null);
                        setDragOverLayerIdx(null);
                      }}
                      onClick={() => onSelectLayer(layer.id)}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                        isDragTarget
                          ? 'bg-cyan-600/20 border-cyan-400 ring-1 ring-cyan-400/50'
                          : isActive
                          ? 'bg-blue-600/15 border-blue-500/60'
                          : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {project.layers.length > 1 && (
                            <GripVertical className="w-4 h-4 text-slate-600 shrink-0 cursor-grab" />
                          )}
                          <Layers className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
                          {editingLayerId === layer.id ? (
                            <input
                              type="text"
                              autoFocus
                              value={editingLayerName}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setEditingLayerName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  if (onRenameLayer && editingLayerName.trim()) {
                                    onRenameLayer(layer.id, editingLayerName.trim());
                                  }
                                  setEditingLayerId(null);
                                } else if (e.key === 'Escape') {
                                  setEditingLayerId(null);
                                }
                              }}
                              onBlur={() => {
                                if (onRenameLayer && editingLayerName.trim()) {
                                  onRenameLayer(layer.id, editingLayerName.trim());
                                }
                                setEditingLayerId(null);
                              }}
                              className="px-2 py-0.5 rounded-lg bg-slate-900 border border-blue-500 text-xs font-semibold text-white outline-none w-32"
                            />
                          ) : (
                            <span className="text-sm font-semibold text-white truncate">{layer.name}</span>
                          )}
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300 shrink-0">
                            {project.layers.length > 1
                              ? isTop
                                ? 'Frente'
                                : isBottom
                                ? 'Fondo'
                                : `#${revIdx + 1}`
                              : 'Única'}
                          </span>
                          {layer.liveEffects && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-[10px] font-bold text-cyan-300 shrink-0">
                              FX VIVO
                            </span>
                          )}
                          {layer.liveTransform?.motionLoop?.enabled && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-bold text-emerald-300 shrink-0">
                              MOV VIVO
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {project.layers.length > 1 && onMoveLayer && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMoveLayer(layer.id, 'up');
                                }}
                                disabled={isTop}
                                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 disabled:opacity-30 min-h-[38px] min-w-[36px] flex items-center justify-center"
                                title="Subir capa (poner delante)"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMoveLayer(layer.id, 'down');
                                }}
                                disabled={isBottom}
                                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 disabled:opacity-30 min-h-[38px] min-w-[36px] flex items-center justify-center"
                                title="Bajar capa (poner detrás)"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {onRenameLayer && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingLayerId(layer.id);
                                setEditingLayerName(layer.name);
                              }}
                              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white min-h-[38px] min-w-[36px] flex items-center justify-center"
                              title="Renombrar capa"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectLayer(layer.id);
                              onSelectTool('move-object');
                              onClose();
                            }}
                            className="p-2 rounded-xl bg-slate-900 hover:bg-blue-600/25 text-cyan-300 min-h-[38px] min-w-[36px] flex items-center justify-center"
                            title="Mover / Rotar / Bucle en esta capa"
                          >
                            <Move className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleLayerVisible(layer.id);
                            }}
                            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 min-h-[38px] min-w-[36px] flex items-center justify-center"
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
                              className="p-2 rounded-xl bg-slate-900 hover:bg-red-600/20 text-slate-400 hover:text-red-400 min-h-[38px] min-w-[36px] flex items-center justify-center"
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
                          onPointerUp={() => onCommitLayerOpacity && onCommitLayerOpacity()}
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

              {/* Pro Onion Skin Config (Mesa de Luz Profesional) */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    Papel Cebolla Pro (Mesa de Luz)
                  </span>
                  <span className="text-[11px] font-mono text-blue-400">
                    -{onionSkinConfig.prevCount} / +{onionSkinConfig.nextCount} fot.
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1 text-slate-300">
                      <span>Anteriores</span>
                      <input
                        type="color"
                        value={onionSkinConfig.prevColor}
                        onChange={(e) => onUpdateOnionSkinConfig({ prevColor: e.target.value })}
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border border-slate-700"
                        title="Color de fotogramas anteriores"
                      />
                    </div>
                    <div className="flex gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                      {([1, 2, 3] as const).map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => onUpdateOnionSkinConfig({ prevCount: n })}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-semibold ${
                            onionSkinConfig.prevCount === n
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-400'
                          }`}
                        >
                          -{n}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1 text-slate-300">
                      <span>Siguientes</span>
                      <input
                        type="color"
                        value={onionSkinConfig.nextColor}
                        onChange={(e) => onUpdateOnionSkinConfig({ nextColor: e.target.value })}
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border border-slate-700"
                        title="Color de fotogramas siguientes"
                      />
                    </div>
                    <div className="flex gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                      {([1, 2, 3] as const).map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => onUpdateOnionSkinConfig({ nextCount: n })}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-semibold ${
                            onionSkinConfig.nextCount === n
                              ? 'bg-pink-600 text-white'
                              : 'text-slate-400'
                          }`}
                        >
                          +{n}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-300">Opacidad base</span>
                    <span className="font-mono text-blue-400">
                      {Math.round(onionSkinConfig.opacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.08}
                    max={0.65}
                    step={0.02}
                    value={onionSkinConfig.opacity}
                    onChange={(e) => onUpdateOnionSkinConfig({ opacity: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              {/* Exposure / On 2s & On 3s Hold Controls */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    Exposición Clásica (X-Sheet: En 2s / En 3s)
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onHoldDuplicateFrame(2)}
                    className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-xl text-xs font-semibold min-h-[40px]"
                  >
                    Exponer en 2s (+1 copia)
                  </button>
                  <button
                    type="button"
                    onClick={() => onHoldDuplicateFrame(3)}
                    className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-xl text-xs font-semibold min-h-[40px]"
                  >
                    Exponer en 3s (+2 copias)
                  </button>
                </div>
              </div>

              {/* Audio & Animation Sync */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white flex items-center gap-2">
                    <Music className="w-4 h-4 text-emerald-400" />
                    Audio y Sincronización
                  </span>
                  {project.audio && (
                    <button
                      type="button"
                      onClick={() => onUpdateAudio({ syncToAudio: !project.audio?.syncToAudio })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        project.audio.syncToAudio
                          ? 'bg-emerald-600/25 border-emerald-500/60 text-emerald-300'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {project.audio.syncToAudio ? 'Sincronizado' : 'Libre'}
                    </button>
                  )}
                </div>

                {!project.audio ? (
                  <label className="w-full py-3 px-4 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/50 text-emerald-200 rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-2 min-h-[44px]">
                    <Plus className="w-4 h-4" />
                    Añadir Audio (.mp3 / .wav / .ogg) y Ajustar
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUploadAudio(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-emerald-300 truncate">{project.audio.name}</span>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">
                        Audio {project.audio.duration.toFixed(1)}s · Anim {(project.frames.length / Math.max(1, project.fps)).toFixed(1)}s
                      </span>
                    </div>

                    {/* Waveform preview */}
                    <div className="h-9 bg-slate-900 border border-slate-800 rounded-xl px-2 flex items-center gap-[2px] overflow-hidden">
                      {(project.audio.peaks.length > 0 ? project.audio.peaks : [0.3, 0.6, 0.4, 0.8]).slice(0, 72).map((p, i) => (
                        <div
                          key={i}
                          style={{ height: `${Math.max(14, Math.round(p * 100))}%` }}
                          className="flex-1 bg-emerald-400/75 rounded-full min-w-[2px]"
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-300 flex items-center gap-1">
                            <Volume2 className="w-3 h-3 text-emerald-400" /> Volumen
                          </span>
                          <span className="font-mono text-emerald-400">{Math.round(project.audio.volume * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={project.audio.volume}
                          onChange={(e) => onUpdateAudio({ volume: Number(e.target.value) })}
                          className="w-full studio-slider"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-300">Inicio audio</span>
                          <span className="font-mono text-emerald-400">{project.audio.offsetSeconds.toFixed(1)}s</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0, Number((project.audio.duration - 0.5).toFixed(1)))}
                          step={0.1}
                          value={project.audio.offsetSeconds}
                          onChange={(e) => onUpdateAudio({ offsetSeconds: Number(e.target.value) })}
                          className="w-full studio-slider"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={onFitFramesToAudio}
                        className="flex-1 py-2 px-3 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/50 text-blue-200 rounded-xl text-[11px] font-semibold min-h-[38px]"
                      >
                        Ajustar Fotogramas al Audio
                      </button>
                      <button
                        type="button"
                        onClick={onFitFpsToAudio}
                        className="flex-1 py-2 px-3 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/50 text-indigo-200 rounded-xl text-[11px] font-semibold min-h-[38px]"
                      >
                        Ajustar FPS al Audio
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-xl text-[11px] font-semibold cursor-pointer text-center min-h-[38px] flex items-center justify-center">
                        Cambiar Audio
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) onUploadAudio(file);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={onRemoveAudio}
                        className="py-2 px-3 bg-slate-900 hover:bg-red-600/20 border border-slate-800 text-red-400 rounded-xl text-[11px] font-semibold min-h-[38px]"
                        title="Quitar audio"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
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
