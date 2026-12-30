import React, { useEffect, useRef, useState } from 'react';
import {
  X, Settings, RotateCw, RotateCcw, ZoomIn, FlipHorizontal2, Grid, Layers,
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
  ShieldAlert, Award, Moon, CircleDot,
  Rotate3d, Lock, Unlock, Upload, CopyPlus, Sliders, Shield, Route, Loader2,
  Triangle, ArrowUpRight, Cloud, Gauge, Keyboard, Radio
} from 'lucide-react';
import { clampGlobalSpeedMultiplier } from '../utils/speedTiming';
import {
  ANIMATION_STYLE_PRESETS,
  BRUSH_PRESETS,
  PAPER_COLORS,
} from '../data/presets';
import {
  computeVideoExportDimensions,
  registerCustomBrushCanvas,
  VideoExportProgress,
  VideoFpsPreset,
  VideoResolutionPreset,
} from '../utils/canvasRenderer';
import { GYX_AI_ICON_SRC } from '../utils/gyxDirector';
import { getFrameLayerLiveEffects } from '../utils/layerEffects';
import {
  DEFAULT_UI_GLASS_BLUR,
  DEFAULT_UI_GLASS_COLOR,
  UI_GLASS_COLOR_PRESETS,
  UI_GLASS_MODES,
  UnlockableThemeId,
  getGlassModePreviewStyle,
  isFlatUiGlassMode,
  isUnlockableThemeId,
  useUiGlassBlur,
  useUiGlassColor,
  useUiGlassMode,
} from '../utils/uiGlassTheme';
import { useFirebaseAuthState } from '../utils/firebaseClient';
import { useUnlockedThemes } from '../utils/themeTokens';
import { RedeemThemeTokenBox } from './RedeemThemeTokenBox';
import { UnlockedFontsShowcase } from './UnlockedFontsShowcase';
import { CustomThemeImageControl } from './CustomThemeImageControl';
import { LiquidGlassAquaticPreview } from './LiquidGlassAquaticPreview';
import { BrushStrokePreview } from './BrushStrokePreview';
import {
  EditableNumericBadge,
  brushSizeToSliderPos,
  sliderPosToBrushSize,
} from './EditableNumericBadge';
import { apiUrl } from '../utils/apiBase';
import {
  GearModalTabId,
  isAllowedFloatingActionInMode,
  isEssentialSimpleTool,
  SIMPLE_MODE_GEAR_TABS,
} from '../utils/studioMode';

const GyxAiIcon: React.FC<{ className?: string }> = ({ className }) => (
  <img
    src={GYX_AI_ICON_SRC}
    alt="Gyx Ai"
    className={`${className || 'w-5 h-5'} rounded-md object-cover`}
  />
);

const FlipVertIcon: React.FC<{ className?: string }> = ({ className }) => (
  <FlipHorizontal2 className={`${className || 'w-5 h-5'} rotate-90`} />
);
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
  LayerBlendMode,
  LayerMeta,
  OnionSkinConfig,
  Project,
  ProjectAudioConfig,
  ProjectMode,
  ReferenceWindowConfig,
  SelectionState,
  StoryboardResult,
  StudioInteractionSettings,
  StudioKeybind,
  ToolType,
  UiLayoutMode,
} from '../types/animation';
import { KeybindsSection } from './KeybindsSection';
import { formatKeyComboDisplay } from '../utils/keybinds';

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
  tubeInnerColor?: string;
  onChangeTubeInnerColor?: (hex: string) => void;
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
  onExportWebM: (opts?: { resolution: VideoResolutionPreset; fps: VideoFpsPreset }) => Promise<void>;
  isExportingVideo: boolean;
  videoExportProgress?: VideoExportProgress | null;
  onCancelExportVideo?: () => void;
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
  // Layer Merge / Alpha Lock / Lock / Blend Mode
  onMergeLayerUp?: (allFrames: boolean) => void;
  onMergeLayerDown?: (allFrames: boolean) => void;
  onFlattenLayers?: (allFrames: boolean) => void;
  onDuplicateLayer?: (id: string) => void;
  onClearLayer?: (id: string, allFrames: boolean) => void;
  onToggleLayerLocked?: (id: string) => void;
  onToggleLayerAlphaLock?: (id: string) => void;
  onChangeLayerBlendMode?: (id: string, mode: LayerBlendMode) => void;
  onOpenLayerPin?: (layerId: string) => void;
  // Project, Canvas & Interaction Settings
  onRenameProject?: (name: string) => void;
  onResizeCanvas?: (width: number, height: number) => void;
  onUpdateGridConfig?: (patch: {
    gridSize?: number;
    gridOpacity?: number;
    snapToGrid?: boolean;
    paperCheckerboard?: boolean;
  }) => void;
  studioSettings: StudioInteractionSettings;
  onUpdateStudioSettings: (patch: Partial<StudioInteractionSettings>) => void;
  onExportProjectJson?: () => void;
  onImportProjectJson?: (file: File) => void;
  onUpdateLayerMeta?: (id: string, patch: Partial<LayerMeta>) => void;
  onOpenGyxAi?: () => void;
  // 30 New Studio Options Props
  playbackSpeed?: number;
  onChangePlaybackSpeed?: (speed: number) => void;
  onOpenSpeedEditor?: () => void;
  valueCheckGrayscale?: boolean;
  onToggleValueCheckGrayscale?: () => void;
  onFitCanvasToScreen?: () => void;
  onExportSvg?: () => void;
  onClearRenderCache?: () => void;
  onAddBackgroundLayer?: () => void;
  onAddGlowLayer?: () => void;
  onAddShadowLayer?: () => void;
  onToggleSoloLayer?: (id: string) => void;
  isSoloLayerActive?: boolean;
  onShowAllLayers?: () => void;
  onLockOtherLayers?: (id: string) => void;
  onReverseFrames?: () => void;
  onCreatePingPongLoop?: () => void;
  onConvertFramesToTwos?: () => void;
  onRemoveEmptyFrames?: () => void;
  onInsertAutoBreakdown?: () => void;
  onDuplicateFrameToEnd?: () => void;
  onOpenNovelMechanics?: () => void;
  onOpenRiggingPro?: () => void;
  onOpenObjectNodes?: () => void;
  keybinds?: StudioKeybind[];
  onUpdateKeybinds?: (next: StudioKeybind[]) => void;
  onResetKeybinds?: () => void;
  onKeybindCaptureChange?: (capturing: boolean) => void;
  simpleMode?: boolean;
  onToggleSimpleMode?: (enabled: boolean) => void;
}

type ModalTab =
  | 'herramientas'
  | 'rigging'
  | 'pinceles'
  | 'efectos'
  | 'interfaz'
  | 'vista'
  | 'capas'
  | 'animacion'
  | 'ia'
  | 'ajustes'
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
  tubeInnerColor = '#38bdf8',
  onChangeTubeInnerColor,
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
  videoExportProgress,
  onCancelExportVideo,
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
  onMergeLayerUp,
  onMergeLayerDown,
  onFlattenLayers,
  onDuplicateLayer,
  onClearLayer,
  onToggleLayerLocked,
  onToggleLayerAlphaLock,
  onChangeLayerBlendMode,
  onOpenLayerPin,
  onRenameProject,
  onResizeCanvas,
  onUpdateGridConfig,
  studioSettings,
  onUpdateStudioSettings,
  onExportProjectJson,
  onImportProjectJson,
  onUpdateLayerMeta,
  onOpenGyxAi,
  playbackSpeed = 1,
  onChangePlaybackSpeed,
  valueCheckGrayscale = false,
  onToggleValueCheckGrayscale,
  onFitCanvasToScreen,
  onExportSvg,
  onClearRenderCache,
  onAddBackgroundLayer,
  onAddGlowLayer,
  onAddShadowLayer,
  onToggleSoloLayer,
  isSoloLayerActive = false,
  onShowAllLayers,
  onLockOtherLayers,
  onReverseFrames,
  onCreatePingPongLoop,
  onConvertFramesToTwos,
  onRemoveEmptyFrames,
  onInsertAutoBreakdown,
  onDuplicateFrameToEnd,
  onOpenNovelMechanics,
  onOpenRiggingPro,
  onOpenObjectNodes,
  onOpenSpeedEditor,
  keybinds = [],
  onUpdateKeybinds,
  onResetKeybinds,
  onKeybindCaptureChange,
  simpleMode = false,
  onToggleSimpleMode,
}) => {
  const [tab, setTab] = useState<ModalTab>('herramientas');
  useEffect(() => {
    if (simpleMode && !SIMPLE_MODE_GEAR_TABS.has(tab as GearModalTabId)) {
      setTab('herramientas');
    }
  }, [simpleMode, tab]);
  const [glassMode, setGlassMode] = useUiGlassMode();
  const [glassColor, setGlassColor] = useUiGlassColor();
  const [glassBlur, setGlassBlur] = useUiGlassBlur();
  const { user: firebaseUser } = useFirebaseAuthState();
  const { creatorMode, isThemeUnlocked } = useUnlockedThemes(firebaseUser);
  const [brushCategory, setBrushCategory] = useState<'Todas' | BrushCategory>('Todas');
  const [brushQuery, setBrushQuery] = useState<string>('');
  const [toolQuery, setToolQuery] = useState<string>('');
  const [effectQuery, setEffectQuery] = useState<string>('');
  const [importNewLayer, setImportNewLayer] = useState(true);
  const [importOpacity, setImportOpacity] = useState(0.85);
  const [importScale, setImportScale] = useState(1);
  const [importFitMode, setImportFitMode] = useState<'fit' | 'original'>('fit');
  const [draggedLayerIdx, setDraggedLayerIdx] = useState<number | null>(null);
  const [dragOverLayerIdx, setDragOverLayerIdx] = useState<number | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editingLayerName, setEditingLayerName] = useState<string>('');
  const [projectNameDraft, setProjectNameDraft] = useState<string>(project.name);
  const [resizeW, setResizeW] = useState<number>(project.width);
  const [resizeH, setResizeH] = useState<number>(project.height);
  const [exportResolution, setExportResolution] = useState<VideoResolutionPreset>('1080p');
  const [exportFps, setExportFps] = useState<VideoFpsPreset>(60);
  const backdropPointerDownRef = useRef(false);

  const [aiPrompt, setAiPrompt] = useState('Un personaje saltando con anticipación y rebote');
  const [aiLoading, setAiLoading] = useState(false);
  const [storyboard, setStoryboard] = useState<StoryboardResult | null>(null);
  const [aiTips, setAiTips] = useState('');
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (open) {
      setProjectNameDraft(project.name);
      setResizeW(project.width);
      setResizeH(project.height);
    }
  }, [open, project.id, project.name, project.width, project.height]);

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
      const res = await fetch(apiUrl('/api/gemini/storyboard'), {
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
      const res = await fetch(apiUrl('/api/gemini/animate-tips'), {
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
    { id: 'rotate-3d-2d', label: 'Rotar 3D→2D', icon: Rotate3d, highlight: true },
    { id: 'mesh-warp', label: 'Deform. Malla', icon: Grid3x3, highlight: true },
    { id: 'body-motion', label: 'Cuerpo Auto', icon: PersonStanding, highlight: true },
    { id: 'motion-path', label: 'Mov. Auto', icon: MoveRight, highlight: true },
    { id: 'trajectory-tracer', label: 'Trazador Tray.', icon: Route, highlight: true },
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
    { id: 'ellipse-guide', label: 'Guía Elipse', icon: Orbit, highlight: true },
    { id: 'polygon', label: 'Polígono', icon: Hexagon, highlight: true },
    { id: 'polyline', label: 'Polilínea', icon: Waypoints, highlight: true },
    { id: 'pixel', label: 'Pixel Art', icon: Grid2x2, highlight: true },
    { id: 'scatter', label: 'Partículas', icon: SprayCan, highlight: true },
    { id: 'color-adjust', label: 'Color HSL', icon: SlidersHorizontal, highlight: true },
    { id: 'speedlines', label: 'Líneas Acción', icon: Zap, highlight: true },
    { id: 'cel-shade', label: 'Sombra Cel', icon: SunMedium, highlight: true },
    { id: 'ref-3d', label: 'Ref. 3D / Rig', icon: Box, highlight: true },
    { id: 'frame-shift', label: 'Mover y Trazar', icon: Ghost, highlight: true },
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
    // Toon Pro Pipeline Tools (Vector Pencil, Sublayers, Ink/Paint, Deformers, Nodes & 3D Multiplane)
    { id: 'vector-pencil', label: 'Lápiz (Pencil)', icon: Pencil, highlight: true },
    { id: 'pencil-editor', label: 'Editor de Lápiz', icon: Edit3, highlight: true },
    { id: 'sublayer-art', label: 'Subcapas Line/Color', icon: Layers, highlight: true },
    { id: 'create-color-art', label: 'Color Art ← Line', icon: Wand2, highlight: true },
    { id: 'invisible-stroke', label: 'Stroke', icon: Minus, highlight: true },
    { id: 'close-gap', label: 'Close Gap', icon: Minimize2, highlight: true },
    { id: 'paint-unpainted', label: 'Paint Unpainted', icon: PaintBucket, highlight: true },
    { id: 'repaint', label: 'Repaint', icon: PaintRoller, highlight: true },
    { id: 'symmetry-perspective-guides', label: 'Guías Sim/Persp', icon: Compass, highlight: true },
    { id: 'advanced-onion', label: 'Papel Cebolla Pro', icon: Ghost, highlight: true },
    { id: 'morphing', label: 'Morphing', icon: ArrowLeftRight, highlight: true },
    { id: 'bone-deformer', label: 'Bone Deformer', icon: Bone, highlight: true },
    { id: 'mesh-scissor', label: 'Tijera de Malla', icon: Scissors, highlight: true },
    { id: 'curve-deformer', label: 'Curve Deformer', icon: Spline, highlight: true },
    { id: 'envelope-deformer', label: 'Envelope Deformer', icon: BoxSelect, highlight: true },
    { id: 'master-controllers', label: 'Master Controllers', icon: Sliders, highlight: true },
    { id: 'breakdown-assistant', label: 'Breakdown Assist', icon: TrendingUp, highlight: true },
    { id: 'dynamic-palettes', label: 'Paletas Dinámicas', icon: Palette, highlight: true },
    { id: 'node-view', label: 'Vista de Nodos', icon: Waypoints, highlight: true },
    { id: 'node-cutter', label: 'Nodo Cutter', icon: Scissors, highlight: true },
    { id: 'node-autopatch', label: 'Nodo Auto-Patch', icon: Layers, highlight: true },
    { id: 'node-fx-pack', label: 'Glow/Bloom/Tone', icon: Sparkles, highlight: true },
    { id: 'multiplane-3d', label: 'Cámara 3D Multi', icon: Video, highlight: true },
    { id: 'x-sheet', label: 'Carta X-Sheet', icon: Table2, highlight: true },
    { id: 'drawing-sub', label: 'Sustitución Dib.', icon: CopyPlus, highlight: true },
    { id: 'graph-editor', label: 'Editor Curvas', icon: TrendingUp, highlight: true },
    { id: 'reference-layer', label: 'Capa Ref. Exp.', icon: Layers, highlight: true },
    { id: 'stabilizer', label: 'Estabilizador', icon: SlidersHorizontal, highlight: true },
    { id: 'canvas-rotation-safe', label: 'Giro y Márgenes', icon: Compass, highlight: true },
    { id: 'pegs', label: 'Capas Pegs', icon: Orbit, highlight: true },
    { id: 'layer-pin', label: 'Fijación', icon: Pin, highlight: true },
    { id: 'inverse-kinematics', label: 'Cinemática IK', icon: Bone, highlight: true },
    { id: 'live-rig-capture', label: 'Rig en Vivo', icon: Radio, highlight: true },
    { id: 'mesh-liquify', label: 'Malla y Licuar', icon: Grid3x3, highlight: true },
    { id: 'audio-scrub', label: 'Fregado Audio', icon: Volume2, highlight: true },
    { id: 'auto-lipsync', label: 'Lip-Sync Auto', icon: MessageSquarePlus, highlight: true },
    { id: 'asset-library', label: 'Bib. Activos', icon: SwatchBook, highlight: true },
    { id: 'render-passes', label: 'Pases Render', icon: SplitSquareVertical, highlight: true },
    { id: 'tool-mirror-draw-flip', label: 'Espejo Horiz. Capa', icon: FlipHorizontal2, highlight: true },
    { id: 'tool-vertical-flip-layer', label: 'Volteo Vert. Capa', icon: FlipVertIcon, highlight: true },
    { id: 'tool-center-layer-art', label: 'Centrar Arte', icon: Maximize2, highlight: true },
    { id: 'tool-fit-layer-canvas', label: 'Ajustar al Lienzo', icon: Expand, highlight: true },
    { id: 'tool-auto-ink-thicken', label: 'Engrosar Tinta +25%', icon: Plus, highlight: true },
    { id: 'tool-auto-ink-thin', label: 'Afinar Tinta -20%', icon: Minus, highlight: true },
    { id: 'tool-smooth-all-strokes', label: 'Suavizar Trazos', icon: Spline, highlight: true },
    { id: 'tool-convert-to-colorart', label: 'Pasar a Color Art', icon: PaintRoller, highlight: true },
    { id: 'tool-extract-silhouette', label: 'Silueta Pose', icon: Ghost, highlight: true },
    { id: 'tool-random-palette-cycle', label: 'Rotar Paleta', icon: Palette, highlight: true },
    { id: 'tool-simplify-vectors', label: 'Simplificar Vect.', icon: Spline, highlight: true },
    { id: 'tool-dashed-ink', label: 'Trazo Discont.', icon: Minus, highlight: true },
    { id: 'tool-double-outline', label: 'Doble Contorno', icon: CopyPlus, highlight: true },
    { id: 'tool-close-open-paths', label: 'Cerrar Trazos', icon: CircleDot, highlight: true },
    { id: 'tool-warm-tint-shift', label: 'Tinte Cálido', icon: SunMedium, highlight: true },
    { id: 'tool-cool-tint-shift', label: 'Tinte Frío', icon: Moon, highlight: true },
    { id: 'tool-boost-saturation', label: 'Avivar Color', icon: Sparkles, highlight: true },
    { id: 'tool-pastel-soften', label: 'Modo Pastel', icon: Palette, highlight: true },
    { id: 'tool-rotate-layer-90cw', label: 'Rotar +90°', icon: RotateCw, highlight: true },
    { id: 'tool-rotate-layer-90ccw', label: 'Rotar -90°', icon: RotateCcw, highlight: true },
    { id: 'tool-split-line-color', label: 'Sep. Line/Color', icon: Layers, highlight: true },
    { id: 'tool-rasterize-layer', label: 'Rasterizar Capa', icon: ImageIcon, highlight: true },
    { id: 'tool-clone-to-next-frame', label: 'Clonar Sig. Fot.', icon: CopyPlus, highlight: true },
    { id: 'tool-propagate-layer-all', label: 'Propagar Todos', icon: Repeat, highlight: true },
    { id: 'tool-micro-jitter-frame', label: 'Vibración Trazo', icon: Activity, highlight: true },
    { id: 'smart-shape', label: 'Forma Inteligente', icon: Sparkles, highlight: true },
    { id: 'kaleidoscope-draw', label: 'Caleidoscopio Live', icon: Orbit, highlight: true },
    { id: 'parallel-hatch-ruler', label: 'Regla Paralelas', icon: Ruler, highlight: true },
    { id: 'radial-focus-ruler', label: 'Regla Fuga Radial', icon: CircleDot, highlight: true },
    { id: 'mirror-lasso-fill', label: 'Lazo Espejo', icon: FlipHorizontal2, highlight: true },
    { id: 'magic-eraser-color', label: 'Borrador Color', icon: Eraser, highlight: true },
    { id: 'gradient-stroke-pen', label: 'Trazo Degradado', icon: Contrast, highlight: true },
    { id: 'ribbon-parallel-3', label: 'Triple Trazo', icon: Layers, highlight: true },
    { id: 'pixel-mosaic-brush', label: 'Mosaico Pixel', icon: Grid2x2, highlight: true },
    { id: 'spatter-mask-sprayer', label: 'Spray Partículas', icon: SprayCan, highlight: true },
    { id: 'shape-triangle-tool', label: 'Triángulo Drag', icon: Triangle, highlight: true },
    { id: 'shape-arrow-tool', label: 'Flecha Vectorial', icon: ArrowUpRight, highlight: true },
    { id: 'shape-speech-cloud', label: 'Nube / Globo Cómic', icon: Cloud, highlight: true },
    { id: 'tool-cel-highlight-band', label: 'Banda Brillo Cel', icon: SunMedium, highlight: true },
    { id: 'tool-chromatic-outline', label: 'Borde Cromático', icon: Palette, highlight: true },
    { id: 'tool-sketch-clean-merge', label: 'Unificar Boceto', icon: Pencil, highlight: true },
    { id: 'tool-halftone-shadow-auto', label: 'Sombra Trama Auto', icon: Disc, highlight: true },
    { id: 'tool-perspective-extrude-2d', label: 'Extrusión 3D', icon: Box, highlight: true },
    { id: 'tool-auto-color-harmonize', label: 'Armonizar Capa', icon: SwatchBook, highlight: true },
    { id: 'tool-sketch-symmetry-bake', label: 'Simetrizar Capa', icon: FlipHorizontal, highlight: true },
    { id: 'gyx-ai', label: 'Gyx Ai (Directora)', icon: GyxAiIcon, highlight: true },
  ];

  const toolItems = allToolItems.filter((item) => {
    if (
      isDrawingOnly &&
      (item.id === 'motion-path' ||
        item.id === 'auto-fill' ||
        item.id === 'camera' ||
        item.id === 'inbetween' ||
        item.id === 'frame-shift' ||
        item.id === 'arc-tracker' ||
        item.id === 'dope-sheet' ||
        item.id === 'keyframe-easing' ||
        item.id === 'frame-onion-custom' ||
        item.id === 'split-wipe-compare' ||
        item.id === 'camera-shake-fx' ||
        item.id === 'frame-pace-timer' ||
        item.id === 'batch-frame-edit' ||
        item.id === 'loop-seam-helper' ||
        item.id === 'advanced-onion' ||
        item.id === 'morphing' ||
        item.id === 'master-controllers' ||
        item.id === 'breakdown-assistant' ||
        item.id === 'tool-clone-to-next-frame' ||
        item.id === 'tool-propagate-layer-all')
    ) {
      return false;
    }
    if (simpleMode && !isEssentialSimpleTool(item.id)) return false;
    return true;
  });

  const allQuickFloatingItems: {
    id: FloatingActionId;
    label: string;
    desc: string;
    accent: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'add-frame',
      label: '+ Fotograma (Claro)',
      desc: 'Añade un nuevo fotograma al instante',
      accent: 'bg-neutral-200 text-neutral-950',
      icon: Plus,
    },
    {
      id: 'del-frame',
      label: '- Fotograma (Oscuro)',
      desc: 'Elimina el fotograma actual rápido',
      accent: 'bg-neutral-900 border border-neutral-600 text-neutral-200',
      icon: Minus,
    },
    {
      id: 'materials',
      label: 'Materiales',
      desc: 'Caras, ojos, bocas, cuerpos y trazos guardados',
      accent: 'bg-neutral-800 border border-neutral-600 text-neutral-200',
      icon: Package,
    },
    {
      id: 'undo',
      label: 'Deshacer',
      desc: 'Botón táctil libre para deshacer',
      accent: 'bg-neutral-800 text-neutral-200',
      icon: Undo2,
    },
    {
      id: 'redo',
      label: 'Rehacer',
      desc: 'Botón táctil libre para rehacer',
      accent: 'bg-neutral-800 text-neutral-200',
      icon: Redo2,
    },
  ];

  const quickFloatingItems = allQuickFloatingItems.filter((item) =>
    isAllowedFloatingActionInMode(item.id, simpleMode, isDrawingOnly)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-[gearBackdropIn_0.22s_ease-out]"
      onWheel={(e) => e.stopPropagation()}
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
        className="frosted-matte border border-white/15 rounded-t-3xl md:rounded-3xl w-full max-w-xl max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden animate-[gearPanelDeploy_0.34s_cubic-bezier(0.16,1,0.3,1)] origin-bottom md:origin-center safe-pb"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden w-10 h-1.5 bg-neutral-600/80 rounded-full mx-auto mt-2.5 shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 text-neutral-200 flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5 animate-[spin_10s_linear_infinite]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">{project.name}</h3>
              <p className="text-[11px] font-mono text-neutral-300/80 tabular-nums truncate">
                {isDrawingOnly
                  ? `${project.width}×${project.height} px · ${project.dpi} DPI · Solo Dibujo`
                  : `${project.width}×${project.height} px · ${project.dpi} DPI · ${project.fps} FPS`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleSimpleMode && (
              <button
                type="button"
                onClick={() => onToggleSimpleMode(!simpleMode)}
                data-testid="gear-simple-mode-toggle"
                className={`px-2.5 h-10 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 border studio-interactive ${
                  simpleMode
                    ? 'bg-neutral-100 text-neutral-950 border-white'
                    : 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-200'
                }`}
                title={
                  simpleMode
                    ? 'Cambiar a Modo Completo con todas las funciones'
                    : 'Activar Modo Sencillo (solo herramientas esenciales)'
                }
              >
                <span>{simpleMode ? 'Modo Sencillo' : 'Modo Completo'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleGearDock}
              className={`px-2.5 h-10 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 border studio-interactive ${
                gearDocked
                  ? 'bg-neutral-800/25 border-neutral-400/60 text-neutral-200'
                  : 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-300'
              }`}
              title={
                gearDocked
                  ? 'Engranaje anclado al panel derecho (toca para dejarlo flotando)'
                  : 'Anclar este icono de engranaje al panel derecho'
              }
            >
              {gearDocked ? <Pin className="w-3.5 h-3.5 icon-anim-spark" /> : <PinOff className="w-3.5 h-3.5 icon-anim-spark" />}
              <span className="hidden sm:inline">{gearDocked ? 'Anclado' : 'Anclar'}</span>
            </button>

            <button
              onClick={onClose}
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 shrink-0 studio-interactive"
              title="Cerrar panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10 px-3 gap-1 touch-scroll-x shrink-0" data-testid="gear-modal-tabs">
          {[
            { id: 'herramientas', label: 'Herramientas' },
            { id: 'rigging', label: 'Rigging & IK' },
            { id: 'pinceles', label: `${BRUSH_PRESETS.length} Pinceles` },
            { id: 'efectos', label: 'Efectos' },
            { id: 'interfaz', label: 'Interfaz Libre' },
            { id: 'vista', label: 'Vista' },
            { id: 'capas', label: `Capas (${project.layers.length})` },
            ...(!isDrawingOnly
              ? [
                  { id: 'animacion', label: `Animación (${project.frames.length})` },
                ]
              : []),
            { id: 'ia', label: 'Gyx Ai' },
            { id: 'ajustes', label: 'Ajustes' },
            { id: 'exportar', label: 'Exportar' },
          ]
            .filter((item) => !simpleMode || SIMPLE_MODE_GEAR_TABS.has(item.id as GearModalTabId))
            .map((item) => (
            <button
              key={item.id}
              data-testid={`gear-tab-${item.id}`}
              onClick={() => setTab(item.id as ModalTab)}
              className={`px-3 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 min-h-[44px] studio-interactive ${
                tab === item.id
                  ? 'border-white/70 text-white'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 flex-1 min-h-0 touch-scroll-y space-y-5">
          {tab === 'rigging' && (
            <div className="space-y-5">
              {onOpenRiggingPro && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRiggingPro();
                  }}
                  className="w-full p-4 rounded-2xl bg-gradient-to-r from-neutral-800 to-neutral-900 border border-neutral-700 hover:border-neutral-500 text-white flex items-center justify-between gap-3 shadow-xl studio-interactive studio-sheen-btn"
                >
                  <div className="flex items-center gap-3.5 min-w-0 text-left">
                    <div className="w-10 h-10 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0">
                      <Bone className="w-5 h-5 icon-anim-spark" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">Suite Rigging 2D & Cut-Out Pro</div>
                      <div className="text-xs text-neutral-300 truncate">
                        Esqueleto esquelético, rotación 3D a 2D y carta de expresiones de boca (Lip-Sync)
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold shrink-0 px-3 py-1.5 rounded-xl bg-white text-neutral-950">
                    Abrir Suite
                  </span>
                </button>
              )}

              {onOpenObjectNodes && (
                <button
                  type="button"
                  data-testid="gear-open-object-nodes-btn"
                  onClick={() => {
                    onClose();
                    onOpenObjectNodes();
                  }}
                  className="w-full p-4 rounded-2xl bg-gradient-to-r from-sky-950/80 to-neutral-900 border border-sky-400/35 hover:border-sky-300/60 text-white flex items-center justify-between gap-3 shadow-xl studio-interactive studio-sheen-btn"
                >
                  <div className="flex items-center gap-3.5 min-w-0 text-left">
                    <div className="w-10 h-10 rounded-xl bg-sky-400/15 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0">
                      <Waypoints className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">Nodos Inteligentes de Objetos y Materiales</div>
                      <div className="text-xs text-neutral-300 truncate">
                        Conecta Cabeza → Torso → Brazos → Manos → Piernas → Pies o cualquier pieza trazada
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold shrink-0 px-3 py-1.5 rounded-xl bg-sky-300 text-neutral-950">
                    Conectar Nodos
                  </span>
                </button>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-2">
                  Herramientas de Esqueleto, Cinemática IK y Movimiento
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'bone-puppet', label: 'Bone Puppet', desc: 'Huesos y malla adaptada', icon: Bone },
                    { id: 'live-rig-capture', label: 'Captura Rig en Vivo', desc: 'Graba cadena en tiempo real', icon: Radio },
                    { id: 'mesh-scissor', label: 'Tijera de Malla', desc: 'Divide la malla en 2 partes', icon: Scissors },
                    { id: 'inverse-kinematics', label: 'Cinemática IK', desc: 'Cadenas articulares', icon: Sliders },
                    { id: 'bone-deformer', label: 'Deformador Huesos', desc: 'Flexión de extremidades', icon: SlidersHorizontal },
                    { id: 'rotate-3d-2d', label: 'Rotación 3D→2D', desc: 'Perspectiva y giro 3D', icon: Rotate3d },
                    { id: 'auto-lipsync', label: 'Lip-Sync Auto', desc: 'Formas de boca (A-E-I-O-U)', icon: MessageSquarePlus },
                    { id: 'body-motion', label: 'Cuerpo Auto', desc: 'Detección y pose rápida', icon: PersonStanding },
                    { id: 'mesh-warp', label: 'Deform. Malla', desc: 'Malla flexible de capas', icon: Grid3x3 },
                    { id: 'squash-stretch', label: 'Squash & Stretch', desc: 'Estiramiento dinámico', icon: Maximize },
                    { id: 'motion-smear', label: 'Smear de Acción', desc: 'Estela y desenfoque lineal', icon: Activity },
                    { id: 'master-controllers', label: 'Master Controllers', desc: 'Controladores globales', icon: Sliders },
                  ].map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          onSelectTool(tool.id as ToolType);
                          onClose();
                        }}
                        className="p-3 rounded-2xl bg-neutral-950 border border-neutral-800 hover:border-neutral-600 text-left flex flex-col gap-2 studio-interactive studio-card-hover group"
                      >
                        <div className="flex items-center justify-between">
                          <div className="w-8 h-8 rounded-xl bg-neutral-900 border border-neutral-800 text-white flex items-center justify-center group-hover:bg-neutral-800 transition-colors">
                            <Icon className="w-4 h-4 icon-anim-spark" />
                          </div>
                          <span className="text-[10px] font-semibold text-neutral-400 group-hover:text-white transition-colors">
                            Activar
                          </span>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white group-hover:text-neutral-200">{tool.label}</div>
                          <div className="text-[10px] text-neutral-400 truncate">{tool.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 text-xs text-neutral-300 space-y-2">
                <span className="font-semibold text-white block">Cinemática Inversa (IK) y Movimiento Corporal</span>
                <p>
                  Las herramientas de cinemática inversa (IK) conectan articulaciones (hombros, codos, muñecas, caderas y rodillas) para que al mover una mano o un pie, todo el brazo o la pierna se mueva automáticamente manteniendo las restricciones anatómicas.
                </p>
              </div>
            </div>
          )}

          {tab === 'herramientas' && (
            <div className="space-y-5">
              {!simpleMode && onOpenNovelMechanics && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenNovelMechanics();
                  }}
                  className="w-full p-3.5 rounded-2xl bg-neutral-100 hover:bg-white text-neutral-950 flex items-center justify-between gap-3 shadow-lg min-h-[54px] studio-interactive studio-sheen-btn"
                >
                  <div className="flex items-center gap-3 min-w-0 text-left">
                    <div className="w-9 h-9 rounded-xl bg-neutral-950 text-white flex items-center justify-center shrink-0">
                      <Wand2 className="w-4 h-4 icon-anim-spark" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold truncate">
                        30 Mecánicas Inéditas de Animación
                      </div>
                      <div className="text-[11px] text-neutral-600 truncate">
                        Gravedad de tinta · Entropía · Mitosis · Boil · Origami · Óptica
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold shrink-0 px-2.5 py-1 rounded-lg bg-neutral-950 text-white">
                    Abrir
                  </span>
                </button>
              )}

              {!simpleMode && onOpenObjectNodes && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenObjectNodes();
                  }}
                  className="w-full p-3.5 rounded-2xl bg-neutral-900 hover:bg-neutral-800 border border-sky-400/35 text-white flex items-center justify-between gap-3 shadow-lg min-h-[54px] studio-interactive"
                >
                  <div className="flex items-center gap-3 min-w-0 text-left">
                    <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0">
                      <Waypoints className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold truncate">
                        Conector Inteligente de Nodos (Objetos y Materiales)
                      </div>
                      <div className="text-[11px] text-neutral-400 truncate">
                        Cabeza · Torso · Brazos · Manos · Piernas · Pies · Materiales
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold shrink-0 px-2.5 py-1 rounded-lg bg-sky-400 text-neutral-950">
                    Abrir Nodos
                  </span>
                </button>
              )}

              {/* Search Tools + Quick Jump to Editable Keybinds */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={toolQuery}
                    onChange={(e) => setToolQuery(e.target.value)}
                    placeholder={
                      simpleMode
                        ? 'Buscar herramienta esencial...'
                        : 'Buscar herramienta (pincel, goma, lazo, nodos, simetría)...'
                    }
                    className="w-full pl-8 pr-8 py-2 bg-neutral-950 border border-neutral-800 focus:border-neutral-500 rounded-xl text-xs text-white placeholder-slate-500 outline-none"
                  />
                  {toolQuery && (
                    <button
                      type="button"
                      onClick={() => setToolQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {!simpleMode && onUpdateKeybinds && (
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById('studio-keybinds-section')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-100 text-xs font-semibold flex items-center gap-1.5 shrink-0 studio-interactive"
                    title="Ir a la sección de Keybinds Editables"
                  >
                    <Keyboard className="w-3.5 h-3.5 text-neutral-300" />
                    <span className="hidden xs:inline">Keybinds</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-neutral-800 text-[10px] font-mono text-neutral-300">
                      {keybinds.filter((k) => k.enabled && k.keyCombo).length}
                    </span>
                  </button>
                )}
              </div>

              {/* Drawing & Selection & Bone Puppet Grid */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-2">
                  Herramienta activa {toolQuery && `(${toolItems.filter(i => i.label.toLowerCase().includes(toolQuery.toLowerCase())).length})`}
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {toolItems
                    .filter((item) => {
                      const q = toolQuery.trim().toLowerCase();
                      return !q || item.label.toLowerCase().includes(q) || item.id.toLowerCase().includes(q);
                    })
                    .map((item) => {
                    const Icon = item.icon;
                    const active = selectedTool === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          onSelectTool(item.id);
                          onClose();
                        }}
                        className={`py-2.5 px-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 min-h-[60px] studio-interactive studio-card-hover ${
                          active
                            ? 'bg-neutral-700 border-neutral-400 text-white shadow-md shadow-black/40'
                            : item.highlight
                            ? 'bg-neutral-800/15 border-neutral-500/50 text-neutral-200 hover:border-neutral-400'
                            : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                        }`}
                      >
                        <Icon className="w-4 h-4 icon-anim-spark" />
                        <span className="text-[10px] font-medium truncate max-w-full">{item.label}</span>
                      </button>
                    );
                  })}
                  <button
                    onClick={() => {
                      onClose();
                      onOpenMaterials();
                    }}
                    className="py-2.5 px-1.5 rounded-xl border border-neutral-500/50 bg-neutral-800/15 text-neutral-300 hover:border-neutral-400 flex flex-col items-center justify-center gap-1 min-h-[60px] studio-interactive studio-card-hover"
                  >
                    <Package className="w-4 h-4 icon-anim-spark" />
                    <span className="text-[10px] font-medium truncate max-w-full">Materiales</span>
                  </button>
                </div>
              </div>

              {/* Size + Reference Circle + Opacity + Stabilizer */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-white border border-neutral-700 flex items-center justify-center shrink-0 overflow-hidden">
                    <div
                      style={{
                        width: Math.max(4, Math.min(54, currentSize)),
                        height: Math.max(4, Math.min(54, currentSize)),
                        opacity: selectedTool === 'eraser' ? 1 : brushOpacity,
                      }}
                      className={`rounded-full ${
                        selectedTool === 'eraser'
                          ? 'border-2 border-neutral-900 bg-neutral-200/60'
                          : 'border border-neutral-900 bg-neutral-900'
                      }`}
                    />
                  </div>

                  <div className="flex-1 space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <span className="font-semibold text-neutral-200">
                          {selectedTool === 'eraser' ? 'Tamaño de goma' : 'Tamaño de pincel'}
                        </span>
                        <EditableNumericBadge
                          value={currentSize}
                          min={1}
                          max={1500}
                          suffix="px"
                          showSteppers
                          ariaLabel={selectedTool === 'eraser' ? 'Tamaño de goma' : 'Tamaño de pincel'}
                          onChange={onChangeToolSize}
                        />
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1000}
                        step={1}
                        value={brushSizeToSliderPos(currentSize, 1500, 2.4)}
                        onChange={(e) =>
                          onChangeToolSize(sliderPosToBrushSize(Number(e.target.value), 1500, 2.4))
                        }
                        className="w-full studio-slider"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <span className="font-semibold text-neutral-200">Opacidad</span>
                        <EditableNumericBadge
                          value={Math.round(brushOpacity * 100)}
                          min={1}
                          max={100}
                          suffix="%"
                          showSteppers
                          ariaLabel="Opacidad del pincel"
                          onChange={(pct) =>
                            onChangeBrushOpacity(Math.max(0.01, Math.min(1, pct / 100)))
                          }
                        />
                      </div>
                      <input
                        type="range"
                        min={0.01}
                        max={1}
                        step={0.01}
                        value={brushOpacity}
                        onChange={(e) => onChangeBrushOpacity(Number(e.target.value))}
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>
                </div>

                {/* Stroke Stabilizer */}
                <div className="border-t border-neutral-800 pt-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-neutral-200">Estabilizador de trazos</span>
                    <span className="font-mono tabular-nums text-neutral-300">
                      {stabilizer === 0 ? 'Desactivado (0)' : `Nivel ${stabilizer} / 10`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={0.5}
                    value={stabilizer}
                    onChange={(e) => onChangeStabilizer(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              {/* Copy / Paste / Cut / Deselect */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-200">
                    Portapapeles y Selección
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    {selection ? 'Área seleccionada' : 'Capa actual completa'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      onCopy();
                      onClose();
                    }}
                    className="py-2.5 px-3 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
                  >
                    <Copy className="w-4 h-4 text-neutral-300" />
                    Copiar
                  </button>
                  <button
                    onClick={() => {
                      onPaste();
                      onClose();
                    }}
                    disabled={!clipboard}
                    className="py-2.5 px-3 bg-neutral-700 hover:bg-neutral-700 disabled:bg-neutral-800 disabled:text-neutral-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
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
                        className="py-2.5 px-3 bg-neutral-800 hover:bg-neutral-800/20 text-neutral-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
                      >
                        <Scissors className="w-4 h-4" />
                        Borrar selección
                      </button>
                      <button
                        onClick={() => {
                          onDeselect();
                          onClose();
                        }}
                        className="py-2.5 px-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
                      >
                        Deseleccionar
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => {
                      onClose();
                      onOpenMaterials();
                    }}
                    className="col-span-2 py-2.5 px-3 bg-neutral-700 hover:bg-neutral-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] studio-interactive"
                  >
                    <Package className="w-4 h-4" />
                    {selection ? 'Guardar selección como Material' : 'Guardar capa como Material'}
                  </button>
                </div>
              </div>

              {/* Editable Keybinds & Multi-Action Macros */}
              {!simpleMode && onUpdateKeybinds && onResetKeybinds && (
                <KeybindsSection
                  keybinds={keybinds}
                  toolItems={toolItems.map((t) => ({ id: t.id, label: t.label }))}
                  onUpdateKeybinds={onUpdateKeybinds}
                  onResetKeybinds={onResetKeybinds}
                  onCaptureActiveChange={onKeybindCaptureChange}
                />
              )}
            </div>
          )}

          {tab === 'pinceles' && (
            <div className="space-y-5">
              {/* Studio Animation Style Profiles (Anime, Acción Manga, Caricatura, Cut-Out, Genga) */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-neutral-300" />
                    Perfiles de Estilo (Pincel + Paleta + FPS)
                  </span>
                  <span className="text-[10px] text-neutral-400">1 toque</span>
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
                            ? 'bg-neutral-800/20 border-neutral-500 text-white'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-700'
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
                          <span className="text-[10px] font-mono text-neutral-400 shrink-0">
                            {preset.fps} FPS
                          </span>
                        </div>
                        <p className="text-[10px] text-neutral-400 truncate mt-0.5">{preset.subtitle}</p>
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
                  <label className="text-xs font-semibold text-neutral-300">
                    Biblioteca de Pinceles ({BRUSH_PRESETS.length})
                  </label>
                  <span className="text-[11px] text-neutral-300 font-medium truncate">
                    {BRUSH_PRESETS.find((b) => b.id === brushStyle)?.name ||
                      customBrushes.find((c) => c.id === brushStyle)?.name ||
                      'Personalizado'}
                  </span>
                </div>

                {/* Live Active Brush Preview Strip */}
                <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-2.5 mb-3 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <BrushStrokePreview
                      live
                      brushStyle={brushStyle}
                      color={brushColor}
                      secondaryColor={tubeInnerColor}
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
                      <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
                        {brushSize}px · {Math.round(brushOpacity * 100)}% opacidad · {Math.round(taperStart * 100)}/{Math.round(taperEnd * 100)}% punta
                      </div>
                    </div>
                  </div>
                  {brushStyle === 'filled-outline-tube' && onChangeTubeInnerColor && (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-800/80">
                      <span className="text-[11px] font-semibold text-sky-300">
                        Color interior del Tubo:
                      </span>
                      <div className="flex items-center gap-1.5">
                        {['#38bdf8', '#facc15', '#fb7185', '#4ade80', '#ffffff', '#c084fc'].map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => onChangeTubeInnerColor(hex)}
                            style={{ backgroundColor: hex }}
                            className={`w-5 h-5 rounded-md border ${
                              tubeInnerColor.toLowerCase() === hex.toLowerCase()
                                ? 'border-white scale-110'
                                : 'border-neutral-700'
                            }`}
                            title={`Relleno ${hex}`}
                          />
                        ))}
                        <input
                          type="color"
                          value={tubeInnerColor}
                          onChange={(e) => onChangeTubeInnerColor(e.target.value)}
                          className="w-6 h-6 rounded cursor-pointer bg-transparent border border-neutral-700"
                          title="Elegir color interior personalizado"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Search & Category Filters */}
                <div className="space-y-2 mb-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={brushQuery}
                      onChange={(e) => setBrushQuery(e.target.value)}
                      placeholder="Buscar pincel (anime, aura, llama, cartoon, vector, cel)..."
                      className="w-full pl-8 pr-8 py-2 bg-neutral-950 border border-neutral-800 focus:border-neutral-500 rounded-xl text-xs text-white placeholder-slate-500 outline-none"
                    />
                    {brushQuery && (
                      <button
                        type="button"
                        onClick={() => setBrushQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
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
                        'Aerógrafos',
                        'Texturas y Efectos',
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setBrushCategory(cat)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition-colors ${
                          brushCategory === cat
                            ? 'bg-neutral-700 border-neutral-400 text-white'
                            : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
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
                      <p className="text-xs text-neutral-400 py-6 text-center bg-neutral-950 border border-neutral-800 rounded-xl">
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
                            className={`p-2 rounded-xl border text-left flex flex-col gap-1.5 studio-interactive studio-card-hover ${
                              active
                                ? 'bg-neutral-800/20 border-neutral-500 text-white shadow-sm'
                                : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                            }`}
                          >
                            <BrushStrokePreview
                              brushStyle={b.id}
                              secondaryColor={b.id === 'filled-outline-tube' ? tubeInnerColor : undefined}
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
                                <div className="text-[10px] text-neutral-400 truncate">
                                  {b.category || 'General'}
                                </div>
                              </div>
                              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${active ? 'bg-white' : 'bg-neutral-700'}`} />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Importable Custom Brushes */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-neutral-300" />
                    Pinceles Importados por Imagen
                  </span>
                  <label className="px-3 py-1.5 bg-neutral-700 hover:bg-neutral-700 text-white rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1.5 min-h-[36px]">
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
                  <p className="text-[11px] text-neutral-400">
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
                              ? 'bg-neutral-800/25 border-neutral-500 text-white'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-700'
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
                              <div className="text-[10px] text-neutral-400 font-mono">Personalizado</div>
                            </div>
                          </button>
                          {onDeleteCustomBrush && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomBrush(cb.id)}
                              className="p-1.5 rounded-lg hover:bg-neutral-800/25 text-neutral-400 hover:text-neutral-300 shrink-0"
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
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-200">
                    Trazado fino (Grosor de Inicio y Fin)
                  </span>
                  <button
                    onClick={() => {
                      onChangeTaperStart(0.2);
                      onChangeTaperEnd(0.1);
                    }}
                    className="text-[11px] text-neutral-300 hover:underline"
                  >
                    Punta fina
                  </button>
                </div>

                {/* Visual SVG Taper Preview */}
                <div className="h-12 bg-white rounded-xl border border-neutral-700 flex items-center justify-center px-4">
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
                    <span className="font-semibold text-neutral-200">Tamaño de inicio</span>
                    <span className="font-mono tabular-nums text-neutral-300">
                      {Math.round(taperStart * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.02}
                    max={1}
                    step={0.02}
                    value={taperStart}
                    onChange={(e) => onChangeTaperStart(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-neutral-200">Tamaño de fin</span>
                    <span className="font-mono tabular-nums text-neutral-300">
                      {Math.round(taperEnd * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.02}
                    max={1}
                    step={0.02}
                    value={taperEnd}
                    onChange={(e) => onChangeTaperEnd(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'efectos' && (
            <div className="space-y-5">
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center border border-white/10">
                      <Sparkles className="w-4 h-4 text-neutral-200 icon-anim-spark" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white">Efectos y Filtros del Estudio</div>
                      <div className="text-[10px] text-neutral-400">Brillo, grano, trama, desenfoque y shaders de capa</div>
                    </div>
                  </div>
                </div>

                {/* Search Effects */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={effectQuery}
                    onChange={(e) => setEffectQuery(e.target.value)}
                    placeholder="Buscar efecto (glow, bloom, halftone, grano, viñeta, sepia)..."
                    className="w-full pl-8 pr-8 py-2 bg-neutral-900 border border-neutral-800 focus:border-neutral-500 rounded-xl text-xs text-white placeholder-slate-500 outline-none"
                  />
                  {effectQuery && (
                    <button
                      type="button"
                      onClick={() => setEffectQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {(() => {
                  const effectToolIds = [
                    'effects',
                    'node-fx-pack',
                    'canvas-soft-glow',
                    'canvas-film-grain',
                    'canvas-vignette-frame',
                    'canvas-sepia-tone',
                    'canvas-invert-colors',
                    'canvas-sharpen-edges',
                    'canvas-posterize-tones',
                    'canvas-gradient-map',
                    'canvas-fill-pattern',
                    'halftone-shader',
                    'speedlines',
                    'cel-shade',
                    'color-adjust',
                    'smudge',
                    'liquify',
                    'pixel',
                    'scatter',
                    'canvas-auto-contrast',
                    'canvas-desaturate-art',
                    'canvas-normalize-layer',
                    'canvas-trim-alpha',
                    'chroma-key',
                    'auto-rim-outline',
                    'palette-recolor',
                    'motion-smear',
                    'camera-shake-fx',
                    'auto-shadow-drop',
                  ];
                  const q = effectQuery.trim().toLowerCase();
                  const list = toolItems.filter(
                    (item) =>
                      effectToolIds.includes(item.id) &&
                      (!q || item.label.toLowerCase().includes(q) || item.id.toLowerCase().includes(q))
                  );
                  if (list.length === 0) {
                    return (
                      <p className="text-xs text-neutral-400 py-6 text-center">
                        No hay efectos que coincidan con "{effectQuery}".
                      </p>
                    );
                  }
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 max-h-[360px] overflow-y-auto pr-1">
                      {list.map((item) => {
                        const Icon = item.icon;
                        const active = selectedTool === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              onSelectTool(item.id);
                              onClose();
                            }}
                            className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center min-h-[72px] studio-interactive studio-card-hover ${
                              active
                                ? 'bg-neutral-700 border-neutral-400 text-white shadow-md'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                            }`}
                          >
                            <Icon className="w-4 h-4 icon-anim-spark" />
                            <span className="text-[11px] font-semibold truncate max-w-full">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {tab === 'interfaz' && (
            <div className="space-y-5">
              {/* 4 UI Theme Selector + Blur & Color */}
              <div className="bg-neutral-950 border border-white/10 rounded-2xl p-4 space-y-4">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-neutral-300" />
                    Aspecto y Temas de la UI
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Cambia en tiempo real entre estilos de vidrio, Clásico Plano, Dorado, Silver, Diamante, Nocturno, Navidad Nevada, Año Nuevo 2027, temas y fuentes reclamables por token.
                  </p>
                </div>

                <RedeemThemeTokenBox compact />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {UI_GLASS_MODES.filter(
                    (g) => !isUnlockableThemeId(g.id) || isThemeUnlocked(g.id as UnlockableThemeId)
                  ).map((g) => {
                    const active = glassMode === g.id;
                    const unlockedSpecial = isUnlockableThemeId(g.id);
                    const previewStyle = getGlassModePreviewStyle(g.id, glassColor, glassBlur);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setGlassMode(g.id)}
                        className={`p-3 rounded-2xl border text-left transition-all flex flex-col gap-2 studio-interactive ${
                          active
                            ? 'bg-white/12 border-white/45 text-white shadow-lg'
                            : 'bg-black/25 border-white/10 text-neutral-300 hover:border-white/25'
                        }`}
                      >
                        <div
                          className="h-9 rounded-xl border flex items-center justify-between px-2.5"
                          style={previewStyle}
                        >
                          <span
                            className={`text-[10px] font-bold tracking-wide px-1.5 py-0.5 rounded-md ${
                              g.id === 'diamond'
                                ? 'text-slate-900 bg-white/55'
                                : 'text-white bg-black/55 [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]'
                            }`}
                          >
                            {g.shortLabel}
                          </span>
                          {active && (
                            <Check
                              className={`w-3.5 h-3.5 ${
                                g.id === 'diamond' ? 'text-slate-900' : 'text-white'
                              }`}
                            />
                          )}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-white flex items-center gap-1.5 flex-wrap">
                            <span>{g.label}</span>
                            {unlockedSpecial && (
                              <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/45 text-[9px] font-bold text-amber-200">
                                {creatorMode ? 'Creador' : 'Reclamado'}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-neutral-400 leading-snug mt-0.5">
                            {g.franchise ? `${g.franchise} · ` : ''}
                            {g.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {(glassMode === 'custom-image' || isThemeUnlocked('custom-image')) && (
                  <CustomThemeImageControl
                    compact
                    onImageApplied={() => setGlassMode('custom-image')}
                  />
                )}

                <UnlockedFontsShowcase />

                {glassMode === 'frosted' && <LiquidGlassAquaticPreview blurPx={glassBlur} compact />}

                {/* Blur slider */}
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-200">
                      Nivel de difuminado (Blur)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-neutral-300 bg-black/30 px-2 py-0.5 rounded border border-white/10 tabular-nums">
                        {isFlatUiGlassMode(glassMode) ? 'Desactivado' : `${glassBlur} px`}
                      </span>
                      {!isFlatUiGlassMode(glassMode) && glassBlur !== DEFAULT_UI_GLASS_BLUR && (
                        <button
                          type="button"
                          onClick={() => setGlassBlur(DEFAULT_UI_GLASS_BLUR)}
                          className="text-[10px] text-neutral-200 bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded border border-white/15"
                        >
                          24px
                        </button>
                      )}
                    </div>
                  </div>
                  {isFlatUiGlassMode(glassMode) ? (
                    <p className="text-[10px] text-neutral-400">
                      {glassMode === 'nocturnal'
                        ? 'El tema Nocturno Pastel usa una UI plana y oscura con estrellitas, lunitas y resplandores azul pastel (sin blur).'
                        : 'El estilo Clásico Plano usa paneles grises sólidos sin desenfoque ni efectos.'}
                    </p>
                  ) : (
                    <>
                      <input
                        type="range"
                        min={0}
                        max={48}
                        step={1}
                        value={glassBlur}
                        onChange={(e) => setGlassBlur(Number(e.target.value))}
                        className="w-full studio-slider"
                      />
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { label: 'Suave', val: 10 },
                          { label: 'Medio', val: 24 },
                          { label: 'Intenso', val: 38 },
                        ].map((p) => (
                          <button
                            key={p.val}
                            type="button"
                            onClick={() => setGlassBlur(p.val)}
                            className={`py-1 rounded-lg text-[10px] font-semibold border ${
                              glassBlur === p.val
                                ? 'bg-neutral-200 text-neutral-950 border-white'
                                : 'bg-black/25 text-neutral-300 border-white/10 hover:bg-white/10'
                            }`}
                          >
                            {p.label} ({p.val}px)
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Color swatches */}
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-200 flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-neutral-300" />
                      {isFlatUiGlassMode(glassMode) ? 'Color base de interfaz' : 'Tinte del vidrio'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {glassColor !== DEFAULT_UI_GLASS_COLOR && (
                        <button
                          type="button"
                          onClick={() => setGlassColor(DEFAULT_UI_GLASS_COLOR)}
                          className="text-[10px] text-neutral-200 bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded border border-white/15"
                        >
                          Gris
                        </button>
                      )}
                      <input
                        type="color"
                        value={glassColor}
                        onChange={(e) => setGlassColor(e.target.value)}
                        className="w-6 h-6 rounded border border-white/25 bg-transparent cursor-pointer"
                        title="Color personalizado"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                    {UI_GLASS_COLOR_PRESETS.map((preset) => {
                      const active = glassColor.toLowerCase() === preset.hex.toLowerCase();
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => setGlassColor(preset.hex)}
                          title={preset.label}
                          className={`h-7 rounded-lg border flex items-center justify-center ${
                            active ? 'border-white ring-1 ring-white/50' : 'border-white/20'
                          }`}
                          style={{ backgroundColor: preset.hex }}
                        >
                          {active && <Check className="w-3 h-3 text-white" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* PC / Phone UI Layout Mode */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-neutral-300" />
                    Diseño de Interfaz (PC / Teléfono)
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Ajusta la ergonomía de los controles flotantes y barras de herramientas según tu dispositivo.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onUpdateUiLayoutMode('phone')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[42px] ${
                      uiLayoutMode === 'phone'
                        ? 'bg-neutral-800/25 border-neutral-500 text-white'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" /> Teléfono (Táctil)
                  </button>
                  <button
                    onClick={() => onUpdateUiLayoutMode('pc')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[42px] ${
                      uiLayoutMode === 'pc'
                        ? 'bg-neutral-800/25 border-neutral-500 text-white'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                    }`}
                  >
                    <Monitor className="w-4 h-4" /> PC (Escritorio)
                  </button>
                </div>
              </div>

              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white flex items-center gap-2">
                    <LayoutGrid className="w-4 h-4 text-neutral-300" />
                    Botones libres y Panel Derecho
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Activa iconos para usarlos flotando sobre el lienzo o ánclalos al panel derecho ocultable para dibujar sin estorbos.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={onDockAllToRightPanel}
                    className="px-3 py-2 bg-neutral-800/20 hover:bg-neutral-800/30 border border-neutral-500/40 text-neutral-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap min-h-[40px]"
                  >
                    <Pin className="w-3.5 h-3.5" /> Anclar activos al panel
                  </button>
                  <button
                    onClick={onResetFloatingPositions}
                    className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap min-h-[40px]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reordenar flotantes
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-2">
                  Acciones rápidas, Engranaje y Materiales
                </label>
                <div className="space-y-2">
                  <div
                    className={`w-full p-3 rounded-2xl border flex items-center justify-between gap-2 min-h-[58px] transition-colors ${
                      gearDocked
                        ? 'bg-neutral-800/15 border-neutral-500/60'
                        : 'bg-neutral-800/15 border-neutral-500/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-neutral-900 border-2 border-neutral-500/70 text-neutral-300">
                        <Settings className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">Engranaje Principal (⚙️)</div>
                        <div className="text-[11px] text-neutral-400 truncate">
                          Menú de herramientas, pinceles, capas y vista
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onToggleGearDock}
                      className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold flex items-center gap-1 min-h-[38px] whitespace-nowrap border transition-colors shrink-0 ${
                        gearDocked
                          ? 'bg-neutral-800/25 border-neutral-400/60 text-neutral-200'
                          : 'bg-neutral-900 border-neutral-700 text-neutral-300'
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
                            ? 'bg-neutral-800/15 border-neutral-500/60'
                            : 'bg-neutral-950 border-neutral-800'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${item.accent}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{item.label}</div>
                            <div className="text-[11px] text-neutral-400 truncate">{item.desc}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {enabled && (
                            <button
                              type="button"
                              onClick={() => onToggleDockButton(item.id)}
                              className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold flex items-center gap-1 min-h-[38px] whitespace-nowrap border transition-colors ${
                                docked
                                  ? 'bg-neutral-800/25 border-neutral-400/60 text-neutral-200'
                                  : 'bg-neutral-900 border-neutral-700 text-neutral-300'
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
                              enabled ? 'bg-neutral-700 text-white' : 'bg-neutral-800 text-neutral-400'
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
                <label className="block text-xs font-semibold text-neutral-300 mb-2">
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
                            ? 'bg-neutral-800/20 border-neutral-500 text-white'
                            : 'bg-neutral-950 border-neutral-800 text-neutral-400'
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
                                  ? 'bg-neutral-800/30 border-neutral-400/60 text-neutral-200'
                                  : 'bg-neutral-900 border-neutral-700 text-neutral-300'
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
                              enabled ? 'bg-neutral-700 text-white' : 'bg-neutral-800 text-neutral-400'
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
              <div className="bg-neutral-950 border border-neutral-500/40 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white flex items-center gap-2">
                      <Box className="w-4 h-4 text-neutral-300" />
                      Estudio 3D Articulable (Referencia Corporal)
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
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
                  className="w-full py-2.5 px-3 bg-neutral-700 hover:bg-neutral-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[42px]"
                >
                  <Box className="w-4 h-4" />
                  Abrir Referencia 3D Articulable
                </button>
              </div>

              {/* Reference Window */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-neutral-300" />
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
                      referenceWindow.open ? 'bg-neutral-700 text-white' : 'bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    {referenceWindow.open ? 'Activa' : 'Desactivada'}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex-1 py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-2 min-h-[40px]">
                    <Plus className="w-4 h-4 text-neutral-300" />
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
                      className="py-2 px-3 bg-neutral-900 hover:bg-neutral-800/20 text-neutral-300 rounded-xl text-xs font-semibold min-h-[40px]"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                {referenceWindow.open && referenceWindow.dataUrl && (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-neutral-300">Opacidad de referencia</span>
                      <span className="font-mono text-neutral-300">{Math.round(referenceWindow.opacity * 100)}%</span>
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
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-neutral-300" />
                    Importar Imagen al Lienzo
                  </span>
                  <button
                    type="button"
                    onClick={() => setImportNewLayer((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                      importNewLayer
                        ? 'bg-neutral-800/20 border-neutral-500/60 text-neutral-300'
                        : 'bg-neutral-900 border-neutral-700 text-neutral-400'
                    }`}
                  >
                    {importNewLayer ? 'Capa Nueva' : 'Capa Actual'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-neutral-300">Opacidad inicial</span>
                      <span className="font-mono text-neutral-300">{Math.round(importOpacity * 100)}%</span>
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
                      <span className="text-neutral-300">Escala inicial</span>
                      <span className="font-mono text-neutral-300">{Math.round(importScale * 100)}%</span>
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
                    className="px-3 py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 rounded-xl text-[11px] font-semibold min-h-[40px] whitespace-nowrap"
                  >
                    {importFitMode === 'fit' ? 'Ajustar al lienzo' : 'Tamaño real'}
                  </button>
                  <label className="flex-1 py-2 px-3 bg-neutral-700 hover:bg-neutral-700 text-white rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-2 min-h-[40px]">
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

              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-200 flex items-center gap-2">
                    <ZoomIn className="w-4 h-4 text-neutral-300" />
                    Acercamiento (Zoom hasta 1600%)
                  </span>
                  <span className="text-xs font-mono text-neutral-300 tabular-nums">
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
                          ? 'bg-neutral-700 border-neutral-400 text-white'
                          : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-300'
                      }`}
                    >
                      {z * 100}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-200 flex items-center gap-2">
                    <RotateCw className="w-4 h-4 text-neutral-300" />
                    Rotar lienzo
                  </span>
                  <span className="text-xs font-mono text-neutral-300 tabular-nums">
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
                      className="py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 rounded-xl text-xs font-mono tabular-nums text-neutral-300 min-h-[38px]"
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
                      ? 'bg-neutral-800/20 border-neutral-500 text-white'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-300'
                  }`}
                >
                  <FlipHorizontal2 className="w-4 h-4" />
                  Voltear Espejo
                </button>
                <button
                  onClick={onToggleGrid}
                  className={`py-3 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] ${
                    showGrid
                      ? 'bg-neutral-800/20 border-neutral-500 text-white'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-300'
                  }`}
                >
                  <Grid className="w-4 h-4" />
                  Cuadrícula
                </button>
                {onToggleValueCheckGrayscale && (
                  <button
                    type="button"
                    onClick={onToggleValueCheckGrayscale}
                    className={`py-3 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] ${
                      valueCheckGrayscale
                        ? 'bg-neutral-700 border-neutral-400 text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-300'
                    }`}
                  >
                    <Contrast className="w-4 h-4" />
                    Valor Tonal B&N
                  </button>
                )}
                {onFitCanvasToScreen && (
                  <button
                    type="button"
                    onClick={onFitCanvasToScreen}
                    className="py-3 px-4 rounded-xl border bg-neutral-950 hover:bg-neutral-800 border-neutral-800 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
                  >
                    <Maximize className="w-4 h-4" />
                    Encajar 100% (Fit)
                  </button>
                )}
              </div>

              {/* Pro Studio Guides & Paper Color */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 space-y-3">
                <div>
                  <span className="block text-xs font-semibold text-neutral-200 mb-2">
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
                        { id: 'golden-ratio', label: 'Regla de Oro φ' },
                      ] as { id: GuideOverlayType; label: string }[]
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onChangeGuideOverlay(g.id)}
                        className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold min-h-[36px] ${
                          guideOverlay === g.id
                            ? 'bg-neutral-800/25 border-neutral-500 text-white'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-neutral-800 pt-2.5">
                  <span className="block text-xs font-semibold text-neutral-200 mb-2">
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
                            ? 'bg-neutral-800/25 border-neutral-500 text-white'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-300'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-neutral-600"
                          style={
                            pc.value === 'transparent'
                              ? {
                                  backgroundImage:
                                    'linear-gradient(45deg, #4b5563 25%, transparent 25%), linear-gradient(-45deg, #4b5563 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #4b5563 75%), linear-gradient(-45deg, transparent 75%, #4b5563 75%)',
                                  backgroundSize: '8px 8px',
                                  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px',
                                  backgroundColor: '#1f2937',
                                }
                              : { backgroundColor: pc.value }
                          }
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
                    ? 'bg-neutral-700 border-neutral-400 text-white'
                    : 'bg-neutral-950 hover:bg-neutral-800 border-neutral-700 text-neutral-100'
                }`}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Expand className="w-4 h-4 text-neutral-300" />}
                {isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa (Ocultar iconos)'}
              </button>

              {/* Switch between Animación and Solo Dibujo */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 space-y-2.5">
                <span className="block text-xs font-semibold text-neutral-300">
                  Modo de trabajo
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      onChangeProjectMode('animation');
                    }}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[42px] ${
                      !isDrawingOnly
                        ? 'bg-neutral-800/20 border-neutral-500 text-white'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400'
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
                        ? 'bg-neutral-800/20 border-neutral-500 text-white'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" /> Solo Dibujo
                  </button>
                </div>
              </div>

              <button
                onClick={onResetView}
                className="w-full py-3 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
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
                  <span className="text-xs font-semibold text-neutral-300 block">
                    Capas del proyecto ({project.layers.length})
                  </span>
                  <span className="text-[10px] text-neutral-400">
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
                    className="px-3 py-2 bg-neutral-800/25 hover:bg-neutral-800/35 border border-neutral-500/50 text-neutral-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[40px]"
                  >
                    <Box className="w-4 h-4" /> Ref. 3D
                  </button>
                  <label className="px-3 py-2 bg-neutral-800/20 hover:bg-neutral-800/30 border border-neutral-500/40 text-neutral-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[40px] cursor-pointer">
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
                    className="px-3.5 py-2 bg-neutral-700 hover:bg-neutral-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[40px]"
                  >
                    <Plus className="w-4 h-4" /> Nueva Capa
                  </button>
                </div>
              </div>

              {/* Quick Layer Merge / Duplicate / Clear / Flatten Bar */}
              {(() => {
                const activeIdx = project.layers.findIndex((l) => l.id === activeLayerId);
                const canMergeUp = activeIdx >= 0 && activeIdx < project.layers.length - 1;
                const canMergeDown = activeIdx > 0;
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-neutral-950 border border-neutral-800 rounded-2xl p-2">
                    <button
                      type="button"
                      disabled={!canMergeUp}
                      onClick={() => onMergeLayerUp?.(true)}
                      className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-200 disabled:opacity-35 text-[11px] font-semibold flex items-center justify-center gap-1 min-h-[38px]"
                      title="Fusionar la capa activa con la capa superior en una sola"
                    >
                      <Merge className="w-3.5 h-3.5" /> Unir Arriba
                    </button>
                    <button
                      type="button"
                      disabled={!canMergeDown}
                      onClick={() => onMergeLayerDown?.(true)}
                      className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-200 disabled:opacity-35 text-[11px] font-semibold flex items-center justify-center gap-1 min-h-[38px]"
                      title="Fusionar la capa activa con la capa inferior en una sola"
                    >
                      <Merge className="w-3.5 h-3.5 rotate-180" /> Unir Abajo
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateLayer?.(activeLayerId)}
                      className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-[11px] font-semibold flex items-center justify-center gap-1 min-h-[38px]"
                      title="Duplicar capa activa"
                    >
                      <CopyPlus className="w-3.5 h-3.5" /> Duplicar
                    </button>
                    <button
                      type="button"
                      onClick={() => onClearLayer?.(activeLayerId, false)}
                      className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-[11px] font-semibold flex items-center justify-center gap-1 min-h-[38px]"
                      title="Limpiar trazos de la capa activa"
                    >
                      <Eraser className="w-3.5 h-3.5" /> Limpiar
                    </button>
                    <button
                      type="button"
                      disabled={project.layers.length < 2}
                      onClick={() => onFlattenLayers?.(true)}
                      className="col-span-2 sm:col-span-1 px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-200 disabled:opacity-35 text-[11px] font-semibold flex items-center justify-center gap-1 min-h-[38px]"
                      title="Aplanar capas visibles en una sola"
                    >
                      <Layers className="w-3.5 h-3.5" /> Aplanar
                    </button>
                  </div>
                );
              })()}

              {/* Presets de Capa + Gestión Masiva */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-2.5 space-y-2">
                <span className="block text-[11px] font-semibold text-neutral-300 px-1">
                  Capas Especiales y Lote por Fotogramas
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {onAddBackgroundLayer && (
                    <button
                      type="button"
                      onClick={onAddBackgroundLayer}
                      className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 text-[11px] font-semibold min-h-[38px]"
                    >
                      + Capa Fondo
                    </button>
                  )}
                  {onAddGlowLayer && (
                    <button
                      type="button"
                      onClick={onAddGlowLayer}
                      className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 text-[11px] font-semibold min-h-[38px]"
                    >
                      + Capa Luz FX
                    </button>
                  )}
                  {onAddShadowLayer && (
                    <button
                      type="button"
                      onClick={onAddShadowLayer}
                      className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 text-[11px] font-semibold min-h-[38px]"
                    >
                      + Capa Sombra
                    </button>
                  )}
                  {onToggleSoloLayer && (
                    <button
                      type="button"
                      onClick={() => onToggleSoloLayer(activeLayerId)}
                      className={`px-2 py-2 rounded-xl border text-[11px] font-semibold min-h-[38px] ${
                        isSoloLayerActive
                          ? 'bg-neutral-700 border-neutral-400 text-white'
                          : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
                      }`}
                    >
                      {isSoloLayerActive ? 'Salir Solo' : 'Modo Solo'}
                    </button>
                  )}
                  {onShowAllLayers && (
                    <button
                      type="button"
                      onClick={onShowAllLayers}
                      className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 text-[11px] font-semibold min-h-[38px]"
                    >
                      Mostrar Todas
                    </button>
                  )}
                  {onLockOtherLayers && (
                    <button
                      type="button"
                      onClick={() => onLockOtherLayers(activeLayerId)}
                      className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 text-[11px] font-semibold min-h-[38px]"
                    >
                      Bloq. Otras
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={project.layers.findIndex((l) => l.id === activeLayerId) >= project.layers.length - 1}
                    onClick={() => onMergeLayerUp?.(true)}
                    className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 disabled:opacity-35 text-[11px] font-semibold min-h-[38px]"
                    title="Unir con capa superior en toda la animación"
                  >
                    Unir ↑ Todos F
                  </button>
                  <button
                    type="button"
                    onClick={() => onClearLayer?.(activeLayerId, true)}
                    className="px-2 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 text-[11px] font-semibold min-h-[38px]"
                    title="Vaciar capa activa en todos los fotogramas"
                  >
                    Limpiar Todos F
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
                          ? 'bg-neutral-800/20 border-neutral-400 ring-1 ring-neutral-400/50'
                          : isActive
                          ? 'bg-neutral-800/15 border-neutral-500/60'
                          : 'bg-neutral-950 border-neutral-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {project.layers.length > 1 && (
                            <GripVertical className="w-4 h-4 text-neutral-600 shrink-0 cursor-grab" />
                          )}
                          <Layers className={`w-4 h-4 shrink-0 ${isActive ? 'text-neutral-300' : 'text-neutral-500'}`} />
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
                              className="px-2 py-0.5 rounded-lg bg-neutral-900 border border-neutral-500 text-xs font-semibold text-white outline-none w-32"
                            />
                          ) : (
                            <span className="text-sm font-semibold text-white truncate">{layer.name}</span>
                          )}
                          <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-[10px] font-mono text-neutral-300 shrink-0">
                            {project.layers.length > 1
                              ? isTop
                                ? 'Frente'
                                : isBottom
                                ? 'Fondo'
                                : `#${revIdx + 1}`
                              : 'Única'}
                          </span>
                          {Boolean(
                            getFrameLayerLiveEffects(
                              layer,
                              project.frames[currentFrameIndex]?.liveEffectsByLayer
                            )
                          ) && (
                            <span className="px-1.5 py-0.5 rounded bg-neutral-800/20 border border-neutral-400/50 text-[10px] font-bold text-neutral-300 shrink-0">
                              FX VIVO
                            </span>
                          )}
                          {layer.liveTransform?.motionLoop?.enabled && (
                            <span className="px-1.5 py-0.5 rounded bg-neutral-800/20 border border-neutral-400/50 text-[10px] font-bold text-neutral-300 shrink-0">
                              MOV VIVO
                            </span>
                          )}
                          {(() => {
                            const att = layer.attachment?.enabled ? layer.attachment : null;
                            const targetLayer = att
                              ? project.layers.find((tl) => tl.id === att.targetLayerId)
                              : null;
                            if (targetLayer) {
                              return (
                                <button
                                  type="button"
                                  data-testid={`layer-pin-badge-${layer.id}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenLayerPin?.(layer.id);
                                  }}
                                  className="px-1.5 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/60 text-[10px] font-bold text-cyan-200 shrink-0 flex items-center gap-1"
                                  title={`Fijada a ${targetLayer.name} (toca para editar fijación)`}
                                >
                                  <Pin className="w-2.5 h-2.5" />
                                  <span className="max-w-[92px] truncate">Fijada → {targetLayer.name}</span>
                                </button>
                              );
                            }
                            if (onOpenLayerPin && project.layers.length > 1) {
                              return (
                                <button
                                  type="button"
                                  data-testid={`layer-pin-btn-${layer.id}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenLayerPin(layer.id);
                                  }}
                                  className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-cyan-500/20 border border-neutral-700 hover:border-cyan-400/60 text-[10px] font-semibold text-neutral-300 hover:text-cyan-200 shrink-0 flex items-center gap-1"
                                  title="Fijar esta capa al movimiento de otra capa"
                                >
                                  <Pin className="w-2.5 h-2.5" />
                                  <span>Fijar</span>
                                </button>
                              );
                            }
                            return null;
                          })()}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {onToggleLayerAlphaLock && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleLayerAlphaLock(layer.id);
                              }}
                              className={`p-2 rounded-xl border text-[11px] font-bold min-h-[38px] min-w-[36px] flex items-center justify-center ${
                                layer.alphaLock
                                  ? 'bg-neutral-700 text-white border-neutral-400'
                                  : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-300'
                              }`}
                              title="Bloqueo Alfa (pintar solo sobre lo ya dibujado)"
                            >
                              α
                            </button>
                          )}
                          {onToggleLayerLocked && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleLayerLocked(layer.id);
                              }}
                              className={`p-2 rounded-xl border min-h-[38px] min-w-[36px] flex items-center justify-center ${
                                layer.locked
                                  ? 'bg-neutral-700 text-white border-neutral-400'
                                  : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-300'
                              }`}
                              title={layer.locked ? 'Desbloquear capa' : 'Bloquear capa contra cambios'}
                            >
                              {layer.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                            </button>
                          )}
                          {project.layers.length > 1 && onMoveLayer && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMoveLayer(layer.id, 'up');
                                }}
                                disabled={isTop}
                                className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-200 disabled:opacity-30 min-h-[38px] min-w-[36px] flex items-center justify-center"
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
                                className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-200 disabled:opacity-30 min-h-[38px] min-w-[36px] flex items-center justify-center"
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
                              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white min-h-[38px] min-w-[36px] flex items-center justify-center"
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
                            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white min-h-[38px] min-w-[36px] flex items-center justify-center"
                            title="Mover / Rotar / Bucle en esta capa"
                          >
                            <Move className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleLayerVisible(layer.id);
                            }}
                            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white min-h-[38px] min-w-[36px] flex items-center justify-center"
                            title="Mostrar u ocultar capa"
                          >
                            {layer.visible ? <Eye className="w-4 h-4 text-neutral-300" /> : <EyeOff className="w-4 h-4 text-neutral-600" />}
                          </button>
                          {project.layers.length > 1 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteLayer(layer.id);
                              }}
                              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white min-h-[38px] min-w-[36px] flex items-center justify-center"
                              title="Eliminar capa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 flex-wrap" onClick={(e) => e.stopPropagation()}>
                        {onChangeLayerBlendMode && (
                          <select
                            value={layer.blendMode || 'source-over'}
                            onChange={(e) =>
                              onChangeLayerBlendMode(layer.id, e.target.value as LayerBlendMode)
                            }
                            className="px-2 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-[11px] font-medium text-neutral-200 outline-none min-h-[32px]"
                            title="Modo de fusión de capa"
                          >
                            <option value="source-over">Normal</option>
                            <option value="multiply">Multiplicar</option>
                            <option value="screen">Trama (Screen)</option>
                            <option value="overlay">Superponer</option>
                            <option value="darken">Oscurecer</option>
                            <option value="lighten">Aclarar</option>
                            <option value="color-dodge">Sobreexponer</option>
                            <option value="color-burn">Subexponer</option>
                            <option value="hard-light">Luz fuerte</option>
                            <option value="soft-light">Luz suave</option>
                            <option value="difference">Diferencia</option>
                          </select>
                        )}
                        <span className="text-[11px] text-neutral-400 shrink-0">Opacidad</span>
                        <input
                          type="range"
                          min={0.1}
                          max={1}
                          step={0.05}
                          value={layer.opacity}
                          onChange={(e) => onChangeLayerOpacity(layer.id, Number(e.target.value))}
                          onPointerUp={() => onCommitLayerOpacity && onCommitLayerOpacity()}
                          className="flex-1 min-w-[90px] studio-slider"
                        />
                        <span className="text-[11px] font-mono tabular-nums text-neutral-300 w-9 text-right">
                          {Math.round(layer.opacity * 100)}%
                        </span>
                      </div>

                      {onUpdateLayerMeta && (
                        <div className="flex items-center gap-2 flex-wrap pt-1 border-t border-neutral-800/70" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateLayerMeta(layer.id, {
                                lineArtVisible: layer.lineArtVisible === false,
                              })
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-semibold border ${
                              layer.lineArtVisible !== false
                                ? 'bg-neutral-800 border-neutral-600 text-neutral-100'
                                : 'bg-neutral-950 border-neutral-800 text-neutral-500'
                            }`}
                          >
                            Line Art {layer.lineArtVisible !== false ? 'ON' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateLayerMeta(layer.id, {
                                colorArtVisible: layer.colorArtVisible === false,
                              })
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-semibold border ${
                              layer.colorArtVisible !== false
                                ? 'bg-neutral-800 border-neutral-600 text-neutral-100'
                                : 'bg-neutral-950 border-neutral-800 text-neutral-500'
                            }`}
                          >
                            Color Art {layer.colorArtVisible !== false ? 'ON' : 'OFF'}
                          </button>
                          <div className="flex items-center gap-1.5 ml-auto">
                            <span className="text-[10px] text-neutral-400 font-mono">Z3D</span>
                            <input
                              type="range"
                              min={-300}
                              max={300}
                              step={20}
                              value={layer.zDepth ?? 0}
                              onChange={(e) =>
                                onUpdateLayerMeta(layer.id, { zDepth: Number(e.target.value) })
                              }
                              className="w-20 studio-slider"
                            />
                            <span className="text-[10px] font-mono text-neutral-300 w-9 text-right">
                              {layer.zDepth ?? 0}
                            </span>
                          </div>
                        </div>
                      )}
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
                    isPlaying ? 'bg-neutral-700 text-white' : 'bg-neutral-700 text-white'
                  }`}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? 'Pausar' : 'Reproducir'}
                </button>
                <button
                  onClick={onToggleOnionSkin}
                  className={`py-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] ${
                    onionSkin
                      ? 'bg-neutral-800/20 border-neutral-500 text-white'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-400'
                  }`}
                >
                  <Check className={`w-4 h-4 ${onionSkin ? 'opacity-100' : 'opacity-0'}`} />
                  Papel Cebolla
                </button>
              </div>

              {!simpleMode && onOpenNovelMechanics && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenNovelMechanics();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-neutral-100 hover:bg-white text-neutral-950 text-xs font-bold flex items-center justify-between gap-2 min-h-[44px] transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Wand2 className="w-4 h-4" />
                    30 Mecánicas Inéditas (Física, Temporal, Óptica)
                  </span>
                  <span className="font-mono text-[11px] text-neutral-600">Abrir →</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold text-neutral-300">Velocidad (FPS)</label>
                    <span className="text-[11px] font-mono tabular-nums text-neutral-300">{project.fps} FPS</span>
                  </div>
                  <div className="flex gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                    {[8, 12, 24, 30, 60].map((val) => (
                      <button
                        key={val}
                        onClick={() => onChangeFps(val)}
                        className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium min-h-[38px] ${
                          project.fps === val ? 'bg-neutral-700 text-white' : 'text-neutral-400'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={60}
                    step={1}
                    value={project.fps}
                    onChange={(e) => onChangeFps(Number(e.target.value))}
                    className="w-full studio-slider mt-2"
                    title="Velocidad personalizada (1 a 60 FPS)"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-2">Repetición</label>
                  <button
                    onClick={onToggleLoop}
                    className={`w-full py-2.5 rounded-xl border text-xs font-semibold min-h-[46px] ${
                      isLooping
                        ? 'bg-neutral-800/20 border-neutral-500 text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400'
                    }`}
                  >
                    {isLooping ? 'Bucle Activado' : 'Una vez'}
                  </button>
                  {!simpleMode && (onChangePlaybackSpeed || onOpenSpeedEditor) && (
                    <div className="mt-2.5 space-y-2">
                      {onChangePlaybackSpeed && (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] text-neutral-400">
                              Velocidad Global
                            </span>
                            <EditableNumericBadge
                              value={Math.round(playbackSpeed * 100)}
                              min={10}
                              max={400}
                              suffix="%"
                              compact
                              ariaLabel="Multiplicador global de velocidad"
                              onChange={(pct) =>
                                onChangePlaybackSpeed(clampGlobalSpeedMultiplier(pct / 100))
                              }
                            />
                          </div>
                          <div className="grid grid-cols-4 gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                            {([0.5, 1, 1.5, 2] as const).map((sp) => (
                              <button
                                key={sp}
                                type="button"
                                onClick={() => onChangePlaybackSpeed(sp)}
                                className={`py-1.5 rounded-lg text-[11px] font-mono tabular-nums font-semibold ${
                                  Math.abs(playbackSpeed - sp) < 0.02
                                    ? 'bg-neutral-700 text-white'
                                    : 'text-neutral-400 hover:text-neutral-200'
                                }`}
                              >
                                {sp}x
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                      {onOpenSpeedEditor && (
                        <button
                          type="button"
                          onClick={onOpenSpeedEditor}
                          className="w-full py-2.5 px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors min-h-[42px]"
                        >
                          <Gauge className="w-4 h-4 text-amber-300" />
                          <span>Abrir Editor de Velocidad y Curvas</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {!simpleMode && (
                <>
              {/* Pro Onion Skin Config (Mesa de Luz Profesional) */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    Papel Cebolla Pro (Mesa de Luz)
                  </span>
                  <span className="text-[11px] font-mono text-neutral-300">
                    -{onionSkinConfig.prevCount} / +{onionSkinConfig.nextCount} fot.
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1 text-neutral-300">
                      <span>Anteriores</span>
                      <input
                        type="color"
                        value={onionSkinConfig.prevColor}
                        onChange={(e) => onUpdateOnionSkinConfig({ prevColor: e.target.value })}
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border border-neutral-700"
                        title="Color de fotogramas anteriores"
                      />
                    </div>
                    <div className="flex gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800">
                      {[0, 1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => onUpdateOnionSkinConfig({ prevCount: n })}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-semibold ${
                            onionSkinConfig.prevCount === n
                              ? 'bg-neutral-700 text-white'
                              : 'text-neutral-400'
                          }`}
                        >
                          {n === 0 ? '0' : `-${n}`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1 text-neutral-300">
                      <span>Siguientes</span>
                      <input
                        type="color"
                        value={onionSkinConfig.nextColor}
                        onChange={(e) => onUpdateOnionSkinConfig({ nextColor: e.target.value })}
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border border-neutral-700"
                        title="Color de fotogramas siguientes"
                      />
                    </div>
                    <div className="flex gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800">
                      {[0, 1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => onUpdateOnionSkinConfig({ nextCount: n })}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-semibold ${
                            onionSkinConfig.nextCount === n
                              ? 'bg-neutral-700 text-white'
                              : 'text-neutral-400'
                          }`}
                        >
                          {n === 0 ? '0' : `+${n}`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-neutral-300">Opacidad base</span>
                    <span className="font-mono text-neutral-300">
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
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    Exposición Clásica (X-Sheet: En 2s / En 3s)
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onHoldDuplicateFrame(2)}
                    className="py-2.5 px-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-xl text-xs font-semibold min-h-[40px]"
                  >
                    Exponer en 2s (+1 copia)
                  </button>
                  <button
                    type="button"
                    onClick={() => onHoldDuplicateFrame(3)}
                    className="py-2.5 px-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-xl text-xs font-semibold min-h-[40px]"
                  >
                    Exponer en 3s (+2 copias)
                  </button>
                </div>
              </div>

              {/* Acciones Avanzadas de Línea de Tiempo */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-2.5">
                <span className="block text-xs font-semibold text-white">
                  Operaciones Inteligentes de Línea de Tiempo
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {onReverseFrames && (
                    <button
                      type="button"
                      onClick={onReverseFrames}
                      className="py-2 px-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-xl text-[11px] font-semibold min-h-[40px]"
                    >
                      Invertir Orden
                    </button>
                  )}
                  {onCreatePingPongLoop && (
                    <button
                      type="button"
                      onClick={onCreatePingPongLoop}
                      className="py-2 px-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-xl text-[11px] font-semibold min-h-[40px]"
                    >
                      Ciclo Ping-Pong
                    </button>
                  )}
                  {onConvertFramesToTwos && (
                    <button
                      type="button"
                      onClick={onConvertFramesToTwos}
                      className="py-2 px-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-xl text-[11px] font-semibold min-h-[40px]"
                    >
                      Convertir a 2s
                    </button>
                  )}
                  {onRemoveEmptyFrames && (
                    <button
                      type="button"
                      onClick={onRemoveEmptyFrames}
                      className="py-2 px-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-xl text-[11px] font-semibold min-h-[40px]"
                    >
                      Limpiar Vacíos
                    </button>
                  )}
                  {onInsertAutoBreakdown && (
                    <button
                      type="button"
                      onClick={onInsertAutoBreakdown}
                      className="py-2 px-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-xl text-[11px] font-semibold min-h-[40px]"
                    >
                      Pose Intermedia Auto
                    </button>
                  )}
                  {onDuplicateFrameToEnd && (
                    <button
                      type="button"
                      onClick={onDuplicateFrameToEnd}
                      className="py-2 px-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-xl text-[11px] font-semibold min-h-[40px]"
                    >
                      Duplicar al Final
                    </button>
                  )}
                </div>
              </div>

              {/* Audio & Animation Sync */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white flex items-center gap-2">
                    <Music className="w-4 h-4 text-neutral-300" />
                    Audio y Sincronización
                  </span>
                  {project.audio && (
                    <button
                      type="button"
                      onClick={() => onUpdateAudio({ syncToAudio: !project.audio?.syncToAudio })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        project.audio.syncToAudio
                          ? 'bg-neutral-800/25 border-neutral-500/60 text-neutral-300'
                          : 'bg-neutral-900 border-neutral-700 text-neutral-400'
                      }`}
                    >
                      {project.audio.syncToAudio ? 'Sincronizado' : 'Libre'}
                    </button>
                  )}
                </div>

                {!project.audio ? (
                  <label className="w-full py-3 px-4 bg-neutral-800/20 hover:bg-neutral-800/30 border border-neutral-500/50 text-neutral-200 rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-2 min-h-[44px]">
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
                      <span className="font-semibold text-neutral-300 truncate">{project.audio.name}</span>
                      <span className="font-mono text-[11px] text-neutral-400 shrink-0">
                        Audio {project.audio.duration.toFixed(1)}s · Anim {(project.frames.length / Math.max(1, project.fps)).toFixed(1)}s
                      </span>
                    </div>

                    {/* Waveform preview */}
                    <div className="h-9 bg-neutral-900 border border-neutral-800 rounded-xl px-2 flex items-center gap-[2px] overflow-hidden">
                      {(project.audio.peaks.length > 0 ? project.audio.peaks : [0.3, 0.6, 0.4, 0.8]).slice(0, 72).map((p, i) => (
                        <div
                          key={i}
                          style={{ height: `${Math.max(14, Math.round(p * 100))}%` }}
                          className="flex-1 bg-neutral-700/75 rounded-full min-w-[2px]"
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-neutral-300 flex items-center gap-1">
                            <Volume2 className="w-3 h-3 text-neutral-300" /> Volumen
                          </span>
                          <span className="font-mono text-neutral-300">{Math.round(project.audio.volume * 100)}%</span>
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
                          <span className="text-neutral-300">Inicio audio</span>
                          <span className="font-mono text-neutral-300">{project.audio.offsetSeconds.toFixed(1)}s</span>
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
                        className="flex-1 py-2 px-3 bg-neutral-800/20 hover:bg-neutral-800/30 border border-neutral-500/50 text-neutral-200 rounded-xl text-[11px] font-semibold min-h-[38px]"
                      >
                        Ajustar Fotogramas al Audio
                      </button>
                      <button
                        type="button"
                        onClick={onFitFpsToAudio}
                        className="flex-1 py-2 px-3 bg-neutral-800/20 hover:bg-neutral-800/30 border border-neutral-500/50 text-neutral-200 rounded-xl text-[11px] font-semibold min-h-[38px]"
                      >
                        Ajustar FPS al Audio
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="flex-1 py-2 px-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 rounded-xl text-[11px] font-semibold cursor-pointer text-center min-h-[38px] flex items-center justify-center">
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
                        className="py-2 px-3 bg-neutral-900 hover:bg-neutral-800/20 border border-neutral-800 text-neutral-300 rounded-xl text-[11px] font-semibold min-h-[38px]"
                        title="Quitar audio"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
                </>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-300">Fotogramas</span>
                  <div className="flex gap-2">
                    <button
                      onClick={onAddFrame}
                      className="px-3 py-2 bg-neutral-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1 min-h-[38px]"
                    >
                      <Plus className="w-3.5 h-3.5" /> Nuevo
                    </button>
                    <button
                      onClick={onDuplicateFrame}
                      className="px-3 py-2 bg-neutral-800 text-neutral-200 rounded-xl text-xs font-semibold flex items-center gap-1 min-h-[38px]"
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
                          ? 'border-neutral-500 bg-neutral-800/20 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-400'
                      }`}
                    >
                      <span className="text-xs font-bold font-mono tabular-nums">#{idx + 1}</span>
                      <span className="text-[10px] text-neutral-500 mt-0.5">{f.elements.length} trazos</span>
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={onClearFrame}
                    className="flex-1 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-xl text-xs font-semibold min-h-[42px]"
                  >
                    Limpiar fotograma actual
                  </button>
                  <button
                    onClick={onDeleteFrame}
                    disabled={project.frames.length <= 1}
                    className="px-4 py-2.5 bg-neutral-800 hover:bg-neutral-800/20 text-neutral-300 rounded-xl text-xs font-semibold disabled:opacity-40 min-h-[42px]"
                  >
                    Eliminar fotograma
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'ia' && (
            <div className="space-y-4">
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={GYX_AI_ICON_SRC}
                    alt="Gyx Ai"
                    className="w-12 h-12 rounded-2xl border border-neutral-700 object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white truncate">Gyx Ai · Directora de Animación</h4>
                    <p className="text-xs text-neutral-400">
                      Produce escenas completas, capas, dibujos animados cuadro a cuadro, cámara y FX directamente en el lienzo.
                    </p>
                  </div>
                </div>
                {onOpenGyxAi && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenGyxAi();
                    }}
                    className="px-4 py-2.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold shrink-0 studio-interactive"
                  >
                    Abrir Estudio Gyx Ai
                  </button>
                )}
              </div>

              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <label className="block text-xs font-semibold text-neutral-300">
                  Guion Gráfico y Consejos Rápidos de Gyx Ai
                </label>
                <textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  rows={2}
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  placeholder="Describe tu escena o personaje..."
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleGenerateStoryboard}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold disabled:opacity-50 studio-interactive"
                  >
                    {aiLoading ? 'Generando...' : 'Generar Storyboard'}
                  </button>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleGetTips}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold disabled:opacity-50 studio-interactive"
                  >
                    Consejos de Ritmo
                  </button>
                </div>

                {aiError && (
                  <p className="text-xs text-neutral-300 bg-neutral-900 border border-neutral-700 rounded-xl p-2.5">
                    {aiError}
                  </p>
                )}

                {aiTips && (
                  <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3 text-xs text-neutral-200 whitespace-pre-wrap">
                    {aiTips}
                  </div>
                )}

                {storyboard && (
                  <div className="space-y-2 pt-2 border-t border-neutral-800">
                    <div className="text-xs font-bold text-white">{storyboard.title}</div>
                    <p className="text-[11px] text-neutral-400">{storyboard.description}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(storyboard.frames || []).map((fr) => (
                        <div
                          key={fr.frameNumber}
                          className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 space-y-1"
                        >
                          <div className="text-[11px] font-bold text-neutral-200">
                            #{fr.frameNumber} · {fr.title}
                          </div>
                          <p className="text-[11px] text-neutral-400">{fr.description}</p>
                          <p className="text-[10px] text-neutral-300 font-mono">{fr.actionNotes}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'ajustes' && (
            <div className="space-y-4">
              {onToggleSimpleMode && (
                <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-white block">
                        Modo del Panel de Animación
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        {simpleMode
                          ? 'Solo herramientas y controles esenciales para animar rápido'
                          : 'Todas las herramientas pro, rigging, efectos e IA visibles'}
                      </span>
                    </div>
                    <div className="flex bg-neutral-900 border border-neutral-800 rounded-xl p-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleSimpleMode(true)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          simpleMode ? 'bg-white text-neutral-950' : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        Sencillo
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSimpleMode(false)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          !simpleMode ? 'bg-neutral-700 text-white' : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        Completo
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Project Name & Canvas Resize */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Sliders className="w-4 h-4 text-neutral-300" />
                  <span>Proyecto y Lienzo</span>
                </div>

                {onRenameProject && (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={projectNameDraft}
                      onChange={(e) => setProjectNameDraft(e.target.value)}
                      placeholder="Nombre del proyecto"
                      className="flex-1 bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white outline-none min-h-[40px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (projectNameDraft.trim()) onRenameProject(projectNameDraft.trim());
                      }}
                      className="px-3 py-2 rounded-xl bg-neutral-700 hover:bg-neutral-700 text-white text-xs font-semibold min-h-[40px]"
                    >
                      Renombrar
                    </button>
                  </div>
                )}

                {onResizeCanvas && (
                  <div className="space-y-2 border-t border-neutral-800 pt-3">
                    <span className="block text-[11px] font-semibold text-neutral-300">
                      Redimensionar lienzo en vivo (px)
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="number"
                        min={256}
                        max={4096}
                        step={16}
                        value={resizeW}
                        onChange={(e) => setResizeW(Math.max(256, Math.min(4096, Number(e.target.value) || 256)))}
                        className="w-24 bg-neutral-900 border border-neutral-700 rounded-xl px-2.5 py-2 text-xs font-mono tabular-nums text-white outline-none min-h-[40px]"
                      />
                      <span className="text-xs text-neutral-400">×</span>
                      <input
                        type="number"
                        min={256}
                        max={4096}
                        step={16}
                        value={resizeH}
                        onChange={(e) => setResizeH(Math.max(256, Math.min(4096, Number(e.target.value) || 256)))}
                        className="w-24 bg-neutral-900 border border-neutral-700 rounded-xl px-2.5 py-2 text-xs font-mono tabular-nums text-white outline-none min-h-[40px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const w = resizeH;
                          const h = resizeW;
                          setResizeW(w);
                          setResizeH(h);
                        }}
                        className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 min-h-[40px] min-w-[40px] flex items-center justify-center"
                        title="Invertir horizontal / vertical"
                      >
                        <ArrowLeftRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onResizeCanvas(resizeW, resizeH)}
                        className="px-3 py-2 rounded-xl bg-neutral-700 hover:bg-neutral-700 text-white text-xs font-semibold min-h-[40px]"
                      >
                        Aplicar tamaño
                      </button>
                    </div>
                  </div>
                )}

                {onUpdateGridConfig && (
                  <div className="space-y-3 border-t border-neutral-800 pt-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-white block">Fondo Transparente (Ajedrez)</span>
                        <span className="text-[10px] text-neutral-400">Muestra cuadrícula alfa y exporta PNG con transparencia</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextTransparent = !(project.paperCheckerboard || project.paperColor === 'transparent');
                          onUpdateGridConfig({ paperCheckerboard: nextTransparent });
                          if (nextTransparent) onChangePaperColor('transparent');
                          else if (project.paperColor === 'transparent') onChangePaperColor('#ffffff');
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold min-h-[38px] ${
                          project.paperCheckerboard || project.paperColor === 'transparent'
                            ? 'bg-neutral-700 text-white border-neutral-400'
                            : 'bg-neutral-900 text-neutral-300 border-neutral-700'
                        }`}
                      >
                        {project.paperCheckerboard || project.paperColor === 'transparent' ? 'Activo' : 'Inactivo'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-neutral-200">Cuadrícula visible e imán</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={onToggleGrid}
                          className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold min-h-[36px] ${
                            showGrid
                              ? 'bg-neutral-700 text-white border-neutral-400'
                              : 'bg-neutral-900 text-neutral-300 border-neutral-700'
                          }`}
                        >
                          {showGrid ? 'Rejilla ON' : 'Rejilla OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateGridConfig({ snapToGrid: !project.snapToGrid })}
                          className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold min-h-[36px] ${
                            project.snapToGrid
                              ? 'bg-neutral-700 text-white border-neutral-400'
                              : 'bg-neutral-900 text-neutral-300 border-neutral-700'
                          }`}
                        >
                          {project.snapToGrid ? 'Imán ON' : 'Imán OFF'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-neutral-300">Tamaño celda</span>
                          <span className="font-mono tabular-nums text-neutral-300">{project.gridSize || 40} px</span>
                        </div>
                        <input
                          type="range"
                          min={8}
                          max={128}
                          step={4}
                          value={project.gridSize || 40}
                          onChange={(e) => onUpdateGridConfig({ gridSize: Number(e.target.value) })}
                          className="w-full studio-slider"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-neutral-300">Opacidad rejilla</span>
                          <span className="font-mono tabular-nums text-neutral-300">
                            {Math.round((project.gridOpacity ?? 0.25) * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.05}
                          max={0.7}
                          step={0.05}
                          value={project.gridOpacity ?? 0.25}
                          onChange={(e) => onUpdateGridConfig({ gridOpacity: Number(e.target.value) })}
                          className="w-full studio-slider"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Project Live Stats & Render Cache */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">
                    Estadísticas y Caché de Render
                  </span>
                  {onClearRenderCache && (
                    <button
                      type="button"
                      onClick={onClearRenderCache}
                      className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Limpiar Caché Render
                    </button>
                  )}
                </div>
                {(() => {
                  const totalElements = project.frames.reduce((acc, f) => acc + f.elements.length, 0);
                  const bitmapElements = project.frames.reduce(
                    (acc, f) => acc + f.elements.filter((e) => e.type === 'bitmap' || e.type === 'fill').length,
                    0
                  );
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2">
                        <div className="text-xs font-mono font-bold text-white">{project.frames.length}</div>
                        <div className="text-[10px] text-neutral-400">Fotogramas</div>
                      </div>
                      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2">
                        <div className="text-xs font-mono font-bold text-white">{project.layers.length}</div>
                        <div className="text-[10px] text-neutral-400">Capas</div>
                      </div>
                      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2">
                        <div className="text-xs font-mono font-bold text-white">{totalElements}</div>
                        <div className="text-[10px] text-neutral-400">Trazos / Elem.</div>
                      </div>
                      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2">
                        <div className="text-xs font-mono font-bold text-white">{bitmapElements}</div>
                        <div className="text-[10px] text-neutral-400">Bitmaps / Fill</div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Touch, Stylus & Gesture Controls */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Shield className="w-4 h-4 text-neutral-300" />
                  <span>Gestos Táctiles, Lápiz y Precisión</span>
                </div>
                {[
                  {
                    key: 'palmRejection' as const,
                    label: 'Rechazo de palma (Solo Stylus / Ratón)',
                    desc: 'Evita trazos accidentales con 1 dedo; conserva zoom con 2 dedos',
                  },
                  {
                    key: 'twoFingerUndo' as const,
                    label: 'Toque con 2 dedos para Deshacer',
                    desc: 'Golpe rápido con dos dedos sobre el lienzo',
                  },
                  {
                    key: 'threeFingerRedo' as const,
                    label: 'Toque con 3 dedos para Rehacer',
                    desc: 'Golpe rápido con tres dedos sobre el lienzo',
                  },
                  {
                    key: 'lockCanvasRotation' as const,
                    label: 'Bloquear rotación al hacer zoom pellizco',
                    desc: 'Mantiene el ángulo del lienzo fijo al pellizcar',
                  },
                  {
                    key: 'velocityDynamics' as const,
                    label: 'Dinámica de velocidad del trazo',
                    desc: 'Adapta suavemente el flujo del pincel a la rapidez de la mano',
                  },
                ].map((item) => {
                  const enabled = studioSettings[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onUpdateStudioSettings({ [item.key]: !enabled })}
                      className="w-full p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-between gap-3 text-left min-h-[48px]"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-neutral-200">{item.label}</div>
                        <div className="text-[10px] text-neutral-400">{item.desc}</div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold shrink-0 ${
                          enabled
                            ? 'bg-neutral-700 text-white'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}
                      >
                        {enabled ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  );
                })}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-neutral-300 font-medium">Espaciado de trazo</span>
                      <span className="font-mono text-neutral-100">
                        {studioSettings.brushSpacing.toFixed(2)} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={8}
                      step={0.25}
                      value={studioSettings.brushSpacing}
                      onChange={(e) =>
                        onUpdateStudioSettings({ brushSpacing: Number(e.target.value) })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                  <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-neutral-300 font-medium">Sensibilidad de lápiz</span>
                      <span className="font-mono text-neutral-100">
                        {Math.round(studioSettings.pressureSensitivity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={studioSettings.pressureSensitivity}
                      onChange={(e) =>
                        onUpdateStudioSettings({ pressureSensitivity: Number(e.target.value) })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
              </div>

              {/* Project JSON Backup Export / Import */}
              {(onExportProjectJson || onImportProjectJson) && (
                <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-2.5">
                  <span className="block text-xs font-semibold text-white">
                    Respaldo Completo del Proyecto (.json)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {onExportProjectJson && (
                      <button
                        type="button"
                        onClick={onExportProjectJson}
                        className="py-2.5 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px]"
                      >
                        <Download className="w-4 h-4" /> Guardar Copia .json
                      </button>
                    )}
                    {onImportProjectJson && (
                      <label className="py-2.5 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] cursor-pointer">
                        <Upload className="w-4 h-4" /> Importar Copia .json
                        <input
                          type="file"
                          accept=".json,application/json"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              onImportProjectJson(f);
                              onClose();
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}

              {/* Keyboard Shortcuts Cheat Sheet (Live Editable Keybinds) */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="block text-xs font-semibold text-white">
                    Atajos de Teclado ({keybinds.filter((k) => k.enabled && k.keyCombo).length})
                  </span>
                  {onUpdateKeybinds && (
                    <button
                      type="button"
                      onClick={() => {
                        setTab('herramientas');
                        window.setTimeout(() => {
                          document
                            .getElementById('studio-keybinds-section')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 60);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-[11px] font-semibold text-neutral-100 flex items-center gap-1.5"
                    >
                      <Keyboard className="w-3 h-3" />
                      Editar en Herramientas
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                  {keybinds
                    .filter((kb) => kb.enabled && kb.keyCombo)
                    .map((kb) => (
                      <div
                        key={kb.id}
                        className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-1.5"
                      >
                        <span className="font-mono font-semibold text-neutral-200 shrink-0">
                          {formatKeyComboDisplay(kb.keyCombo)}
                        </span>
                        <span className="text-neutral-400 truncate ml-2">{kb.name}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'exportar' && (() => {
            const targetDims = computeVideoExportDimensions(project.width, project.height, exportResolution);
            const targetFpsVal = exportFps === 'project' ? Math.max(1, project.fps || 12) : exportFps;
            const stageLabel =
              videoExportProgress?.stage === 'preparing'
                ? 'Preparando recursos...'
                : videoExportProgress?.stage === 'audio'
                ? 'Mezclando pista de audio...'
                : videoExportProgress?.stage === 'finalizing'
                ? 'Empaquetando video WebM...'
                : 'Renderizando fotogramas...';

            return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                {!isDrawingOnly && (
                  <>
                    <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-2xl space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-white flex items-center gap-2">
                            <Film className="w-4 h-4 text-neutral-300" />
                            Exportar Video Animado (.webm)
                          </div>
                          <div className="text-xs text-neutral-400 mt-0.5 tabular-nums">
                            Salida: {targetDims.width}×{targetDims.height} px • {targetFpsVal} FPS
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                          Resolución
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: '1080p', label: '1080p Full HD' },
                              { id: '720p', label: '720p HD' },
                              { id: 'original', label: 'Original' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={isExportingVideo}
                              onClick={() => setExportResolution(opt.id)}
                              className={`py-2 px-2.5 rounded-xl text-xs font-semibold transition-colors border ${
                                exportResolution === opt.id
                                  ? 'bg-neutral-200 text-neutral-950 border-neutral-200'
                                  : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:bg-neutral-800'
                              } disabled:opacity-50`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                          Fluidez (FPS)
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: 60, label: '60 FPS' },
                              { id: 30, label: '30 FPS' },
                              { id: 'project', label: `${project.fps} FPS` },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={String(opt.id)}
                              type="button"
                              disabled={isExportingVideo}
                              onClick={() => setExportFps(opt.id)}
                              className={`py-2 px-2.5 rounded-xl text-xs font-semibold transition-colors border ${
                                exportFps === opt.id
                                  ? 'bg-neutral-200 text-neutral-950 border-neutral-200'
                                  : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:bg-neutral-800'
                              } disabled:opacity-50`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onExportWebM({ resolution: exportResolution, fps: exportFps })}
                        disabled={isExportingVideo}
                        className="w-full py-3 px-4 bg-neutral-700 hover:bg-neutral-600 text-white rounded-xl text-sm font-bold flex items-center justify-between transition-colors min-h-[48px] disabled:opacity-80"
                      >
                        <span className="flex items-center gap-2.5">
                          {isExportingVideo ? (
                            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          ) : (
                            <Film className="w-4 h-4 shrink-0" />
                          )}
                          <span>
                            {isExportingVideo
                              ? `Renderizando (${videoExportProgress?.percent ?? 0}%)...`
                              : `Renderizar ${exportResolution === 'original' ? `${targetDims.width}×${targetDims.height}` : exportResolution} a ${targetFpsVal} FPS`}
                          </span>
                        </span>
                        {!isExportingVideo && <Download className="w-4 h-4 shrink-0" />}
                      </button>

                      {isExportingVideo && (
                        <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-neutral-200 font-medium">{stageLabel}</span>
                            <span className="text-neutral-300 font-semibold tabular-nums">
                              {videoExportProgress?.percent ?? 0}%
                              {videoExportProgress?.etaSeconds != null && videoExportProgress.etaSeconds > 0
                                ? ` • ~${videoExportProgress.etaSeconds}s`
                                : ''}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-neutral-800 overflow-hidden">
                            <div
                              className="h-full bg-white transition-all duration-150"
                              style={{ width: `${videoExportProgress?.percent ?? 4}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-neutral-400 tabular-nums">
                            <span>
                              Fotograma {videoExportProgress?.renderedFrames ?? 0} de {videoExportProgress?.totalFrames ?? 0}
                            </span>
                            {onCancelExportVideo && (
                              <button
                                type="button"
                                onClick={onCancelExportVideo}
                                className="text-red-400 hover:text-red-300 font-semibold"
                              >
                                Cancelar
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={onExportSpriteSheet}
                      className="p-4 bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-white rounded-2xl text-left flex items-center justify-between transition-colors min-h-[60px]"
                    >
                      <div>
                        <div className="text-sm font-semibold">Exportar Hoja de Sprites (.png)</div>
                        <div className="text-xs text-neutral-400 mt-0.5">
                          Todos los {project.frames.length} fotogramas en una tira horizontal
                        </div>
                      </div>
                      <Download className="w-5 h-5 text-neutral-400 shrink-0" />
                    </button>
                  </>
                )}

                <button
                  onClick={onExportPng}
                  className={`p-4 rounded-2xl text-left flex items-center justify-between transition-colors min-h-[60px] ${
                    isDrawingOnly
                      ? 'bg-neutral-700 hover:bg-neutral-700 text-white'
                      : 'bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-white'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">
                      {isDrawingOnly ? 'Exportar Dibujo Completo (.png)' : 'Exportar Fotograma Actual (.png)'}
                    </div>
                    <div className={`text-xs mt-0.5 ${isDrawingOnly ? 'text-neutral-200' : 'text-neutral-400'}`}>
                      {isDrawingOnly
                        ? 'Imagen en alta resolución con todas las capas visibles'
                        : `Imagen individual del fotograma #${currentFrameIndex + 1}`}
                    </div>
                  </div>
                  <Download className={`w-5 h-5 shrink-0 ${isDrawingOnly ? 'text-white' : 'text-neutral-400'}`} />
                </button>

                {onExportSvg && (
                  <button
                    type="button"
                    onClick={onExportSvg}
                    className="p-4 bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-white rounded-2xl text-left flex items-center justify-between transition-colors min-h-[60px]"
                  >
                    <div>
                      <div className="text-sm font-semibold">
                        Exportar Fotograma Vectorial (.svg)
                      </div>
                      <div className="text-xs text-neutral-400 mt-0.5">
                        Gráficos vectoriales escalables del fotograma #{currentFrameIndex + 1} por capas
                      </div>
                    </div>
                    <Download className="w-5 h-5 text-neutral-400 shrink-0" />
                  </button>
                )}
              </div>

              <div className="border-t border-neutral-800 pt-4">
                <button
                  onClick={() => {
                    onClose();
                    onGoHome();
                  }}
                  className="w-full py-3.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 min-h-[48px]"
                >
                  <Home className="w-4 h-4" />
                  Guardar y Volver al Inicio
                </button>
              </div>
            </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
