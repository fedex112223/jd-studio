import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Undo2, Redo2, Pencil, Eraser, Hand, Settings, Play, Pause,
  Plus, Copy, ChevronLeft, ChevronRight, SlidersHorizontal,
  Square, Circle, Minus, Star, Pipette, RefreshCw, Home, Film,
  PaintBucket, Lasso, Wand2, ClipboardPaste, Scissors, Check, X, Bone,
  Highlighter, Package, Maximize2, MoveRight, PanelRightOpen, PanelRightClose,
  Pin, PinOff, RotateCcw, RotateCw, Lightbulb, Spline, Trash2, Expand, Minimize2, Wind, Sparkles, PaintRoller,
  Grid3x3, PersonStanding, Shell, Waves, Infinity as InfinityIcon, Activity, Zap, ZoomIn, ZoomOut,
  FlipHorizontal2, Image as ImageIcon, Video, Music, Compass, Droplet, Contrast, ArrowLeftRight, Type,
  BoxSelect, Fingerprint, Stamp, Crop, Ruler, Hexagon, Waypoints, Grid2x2, SprayCan, Box, SunMedium
} from 'lucide-react';
import {
  AnimationStyleId,
  AnimationStylePreset,
  BodyPresetId,
  BoneNode,
  BrushCategory,
  BrushStyle,
  CameraKeyframe,
  CanvasElement,
  ClipboardData,
  CropAspectPreset,
  CustomBrush,
  FloatingActionId,
  FloatingButtonConfig,
  Frame,
  FrameScopeMode,
  GradientMode,
  GuideOverlayType,
  LayerEffectsConfig,
  LiquifyMode,
  MarqueeShape,
  MaterialCategory,
  MaterialItem,
  MotionPathMode,
  MotionPathShape,
  OnionSkinConfig,
  PerspectiveMode,
  Point,
  PolygonFillMode,
  Project,
  ProjectAudioConfig,
  ProjectMode,
  ReferenceWindowConfig,
  ScatterKind,
  SelectionState,
  SmartLightMode,
  SymmetryMode,
  TextBubbleStyle,
  ToolType,
  TweenEasing,
  UiLayoutMode,
} from '../types/animation';
import {
  analyzeAudioFile,
  buildSmoothCurvePoints,
  computeTargetFpsForAudio,
  computeTargetFramesForAudio,
  evaluateCameraAtFrame,
} from '../utils/audioSync';
import {
  bakeGradientSession,
  bakeLiquifySession,
  bakeTextToBitmapElement,
  computeInbetweenFrames,
  createDefaultPerspectiveSession,
  createGradientSession,
  createLiquifySession,
  generatePerspective3DShape,
  GradientSession,
  LiquifySession,
  PerspectiveSession,
  resetLiquifySession,
  snapPointToPerspective,
  TextToolConfig,
  updateGradientPreview,
  applyLiquifyStep,
} from '../utils/proTools';
import {
  applyAspectToCrop,
  bakeCloneSession,
  bakeColorAdjustSession,
  bakePixelStroke,
  bakeScatterSession,
  bakeSmudgeSession,
  beginSmudgeStroke,
  buildMarqueeSelection,
  buildPolygonElements,
  CloneSession,
  ColorAdjustSession,
  createCloneSession,
  createColorAdjustSession,
  createDefaultCropSession,
  createDefaultRulerSession,
  createScatterStrokeCanvas,
  createSmudgeSession,
  CropSession,
  getRulerMetrics,
  MarqueePreview,
  PixelStrokePreview,
  PolygonPreview,
  renderColorAdjustPreview,
  resetCloneSession,
  resetSmudgeSession,
  RulerSession,
  ScatterSession,
  shiftElementsForCrop,
  SmudgeSession,
  snapRulerEndpoint,
  stampCloneAt,
  stampScatterParticles,
  stepSmudgeStroke,
} from '../utils/essentialTools';
import {
  ANIMATION_STYLE_PRESETS,
  BRUSH_PRESETS,
  COLOR_SWATCHES,
  DEFAULT_ONION_SKIN_CONFIG,
} from '../data/presets';
import {
  applyDirectionalCelShadow,
  bakeCelShadeSession,
  bakeSpeedlinesElement,
  CelShadeMode,
  CelShadeSession,
  clearCelShadeSession,
  createCelShadeSession,
  createDefaultSpeedlinesSession,
  renderCelShadePreview,
  SpeedlinesMode,
  SpeedlinesSession,
  stepCelShadeStroke,
} from '../utils/proAnimationTools';
import {
  bakePuppetToCanvas,
  captureLayerPuppetMesh,
  findNearestBone,
  PuppetMeshData,
} from '../utils/bonePuppet';
import {
  copyFromActiveLayer,
  createEraseMaskElement,
  exportAnimationWebM,
  exportFramePng,
  exportSpriteSheetPng,
  hydrateBitmaps,
  performFloodFill,
  performMagicWand,
  registerBitmapCanvas,
  registerCustomBrushCanvas,
  renderCompositeCanvas,
  screenToCanvas,
  ViewportTransform,
} from '../utils/canvasRenderer';
import {
  applySmartLightToFrame,
  bakeSmartLightSession,
  createSmartLightSession,
  renderSmartLightPreview,
  SmartLightSession,
} from '../utils/smartLighting';
import {
  applyEffectsToFrame,
  bakeEffectsSession,
  createEffectsSession,
  EffectsSession,
  renderEffectsPreview,
} from '../utils/layerEffects';
import {
  AutoFillSession,
  bakeAutoFillSession,
  createAutoFillSession,
  renderAutoFillPreview,
} from '../utils/autoFill';
import {
  BODY_MOTION_PRESETS,
  detectDrawnBody,
  DetectedBodyRig,
  evaluateBodyPresetPose,
} from '../utils/bodyDetector';
import {
  applyMeshPushDrag,
  applyMeshVertexDrag,
  bakeMeshWarpSession,
  createInitialMeshPoints,
  createMeshWarpSession,
  MeshGridSize,
  MeshWarpMode,
  MeshWarpSession,
  resizeMeshWarpSession,
} from '../utils/meshWarp';
import { createStarterMaterials } from '../utils/starterMaterials';
import {
  bakeClothWaveFrame,
  bakeTransformSession,
  captureLayerArtwork,
  createInitialQuad,
  createInitialWarpPoints,
  createTransformSession,
  getMotionFramePositions,
  getQuadCenter,
  getRotateHandlePos,
  isMotionShapeClosed,
  isPointInQuad,
  sampleMotionPositionAtT,
  TransformMode,
  TransformSession,
} from '../utils/transformMesh';
import { EffectsPanel } from './EffectsPanel';
import { GearMenuModal } from './GearMenuModal';
import { MaterialsModal } from './MaterialsModal';
import { ThreeDReferenceStudio } from './ThreeDReferenceStudio';

const MATERIALS_STORAGE_KEY = 'animatestudio_materials_v1';
const FLOATING_UI_STORAGE_KEY = 'animatestudio_floating_ui_v1';

function createDefaultFloatingButtons(): FloatingButtonConfig[] {
  const rightX = typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 72) : 300;
  return [
    { id: 'add-frame', x: rightX, y: 142, enabled: true, docked: true },
    { id: 'del-frame', x: rightX, y: 204, enabled: true, docked: true },
    { id: 'materials', x: 14, y: 72, enabled: true, docked: true },
  ];
}

interface AnimationStudioProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onGoHome: () => void;
}

export const AnimationStudio: React.FC<AnimationStudioProps> = ({
  project,
  onUpdateProject,
  onGoHome,
}) => {
  const isDrawingOnly = project.mode === 'drawing';
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [currentFrameIndex, setCurrentFrameIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLooping, setIsLooping] = useState<boolean>(true);
  const [onionSkin, setOnionSkin] = useState<boolean>(true);
  const [timelineVisible, setTimelineVisible] = useState<boolean>(true);

  const [activeLayerId, setActiveLayerId] = useState<string>(
    project.layers[project.layers.length - 1]?.id || project.layers[0]?.id || 'layer-1'
  );

  // Tools, 10 Brushes, Taper, Stabilizer
  const [selectedTool, setSelectedTool] = useState<ToolType>('pencil');
  const [brushStyle, setBrushStyle] = useState<BrushStyle>('gpen');
  const [brushColor, setBrushColor] = useState<string>('#0f172a');
  const [brushSize, setBrushSize] = useState<number>(10);
  const [eraserSize, setEraserSize] = useState<number>(24);
  const [brushOpacity, setBrushOpacity] = useState<number>(1);
  const [taperStart, setTaperStart] = useState<number>(0.35);
  const [taperEnd, setTaperEnd] = useState<number>(0.12);
  const [stabilizer, setStabilizer] = useState<number>(4);

  // Reference circle visibility
  const [isAdjustingSize, setIsAdjustingSize] = useState<boolean>(false);
  const [pointerCircle, setPointerCircle] = useState<{
    screenX: number;
    screenY: number;
    rawX: number;
    rawY: number;
    visible: boolean;
  } | null>(null);

  // Bone Puppet State
  const [boneMode, setBoneMode] = useState<'place' | 'animate'>('place');
  const [bones, setBones] = useState<BoneNode[]>([]);
  const [puppetMesh, setPuppetMesh] = useState<PuppetMeshData | null>(null);
  const [selectedBoneId, setSelectedBoneId] = useState<string | null>(null);
  const draggingBoneIdRef = useRef<string | null>(null);

  // Selection, Clipboard & Floating Paste
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [clipboard, setClipboard] = useState<ClipboardData | null>(null);
  const [floatingPasteId, setFloatingPasteId] = useState<string | null>(null);
  const [pasteScale, setPasteScale] = useState<number>(1);
  const [pasteOpacity, setPasteOpacity] = useState<number>(1);
  const pasteBaseSizeRef = useRef<{ width: number; height: number } | null>(null);
  const [lassoPreviewPoints, setLassoPreviewPoints] = useState<Point[] | null>(null);
  const [lassoFillPreview, setLassoFillPreview] = useState<{
    points: Point[];
    color: string;
    opacity: number;
    layerId: string;
  } | null>(null);
  const [marchingAntsOffset, setMarchingAntsOffset] = useState<number>(0);

  const [openPopover, setOpenPopover] = useState<'none' | 'color' | 'brush' | 'view'>('none');

  // Undo / Redo history
  const [history, setHistory] = useState<Frame[][]>([project.frames]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Viewport Transform
  const MIN_ZOOM = 0.15;
  const MAX_ZOOM = 16;
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const viewRef = useRef({ zoom: 1, rotation: 0, pan: { x: 0, y: 0 } });
  viewRef.current = { zoom, rotation, pan };
  const [flipX, setFlipX] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(false);

  const [gearOpen, setGearOpen] = useState<boolean>(false);
  const [materialsOpen, setMaterialsOpen] = useState<boolean>(false);
  const [studio3DOpen, setStudio3DOpen] = useState<boolean>(false);
  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [toast, setToast] = useState<string>('');
  const [bitmapTick, setBitmapTick] = useState<number>(0);

  const [customBrushes, setCustomBrushes] = useState<CustomBrush[]>(() => {
    return project.customBrushes || [];
  });
  const [quickBrushCat, setQuickBrushCat] = useState<'Todas' | BrushCategory>('Todas');

  useEffect(() => {
    const list = project.customBrushes || [];
    setCustomBrushes(list);
    list.forEach((cb) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || 64;
        c.height = img.naturalHeight || 64;
        const ctx = c.getContext('2d');
        if (ctx) ctx.drawImage(img, 0, 0);
        registerCustomBrushCanvas(cb.id, c);
        setBitmapTick((t) => t + 1);
      };
      img.src = cb.dataUrl;
    });
  }, [project.id]);

  const handleAddCustomBrush = (b: CustomBrush) => {
    const next = [...customBrushes, b];
    setCustomBrushes(next);
    onUpdateProject({
      ...project,
      customBrushes: next,
      updatedAt: Date.now(),
    });
    showToastMsg(`Pincel importado "${b.name}" creado`);
  };

  const handleDeleteCustomBrush = (id: string) => {
    const next = customBrushes.filter((b) => b.id !== id);
    setCustomBrushes(next);
    if (brushStyle === id) {
      setBrushStyle('gpen');
    }
    onUpdateProject({
      ...project,
      customBrushes: next,
      updatedAt: Date.now(),
    });
    showToastMsg('Pincel importado eliminado');
  };

  const [referenceWindow, setReferenceWindow] = useState<ReferenceWindowConfig>({
    open: false,
    dataUrl: null,
    x: 32,
    y: 80,
    width: 220,
    height: 160,
    opacity: 0.85,
  });
  const [uiLayoutMode, setUiLayoutMode] = useState<UiLayoutMode>('phone');

  // Audio Sync Ref
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  // Symmetry Tool State (Simetría)
  const [symmetryMode, setSymmetryMode] = useState<SymmetryMode>('vertical');
  const [symmetryRadialCount, setSymmetryRadialCount] = useState<number>(6);
  const [symmetryAxis, setSymmetryAxis] = useState<Point>({
    x: project.width / 2,
    y: project.height / 2,
  });
  const [symmetryEraser, setSymmetryEraser] = useState<boolean>(false);
  const draggingSymmetryCenterRef = useRef<boolean>(false);

  // Bezier Vector Curve Tool State (Curva Vector)
  const [bezierAnchors, setBezierAnchors] = useState<Point[]>([]);
  const [bezierTension, setBezierTension] = useState<number>(0.55);
  const [bezierClosed, setBezierClosed] = useState<boolean>(false);
  const [bezierFillClosed, setBezierFillClosed] = useState<boolean>(false);
  const [activeBezierIdx, setActiveBezierIdx] = useState<number | null>(null);
  const bezierDragIdxRef = useRef<number | null>(null);

  // 2D Camera Tool State (Cámara 2D)
  const [cameraPreviewActive, setCameraPreviewActive] = useState<boolean>(false);
  const cameraDragLastRef = useRef<Point | null>(null);

  // 5 New Pro Tools State
  // 1. Perspective Grid + 3D Shapes
  const [perspectiveSession, setPerspectiveSession] = useState<PerspectiveSession | null>(null);
  const perspectiveSnapOriginRef = useRef<Point | null>(null);

  // 2. Liquify Sculpt Brush
  const [liquifySession, setLiquifySession] = useState<LiquifySession | null>(null);
  const [liquifyCursor, setLiquifyCursor] = useState<Point | null>(null);
  const liquifyLastPtRef = useRef<Point | null>(null);
  const [liquifyTick, setLiquifyTick] = useState<number>(0);

  // 3. Interactive Gradient
  const [gradientSession, setGradientSession] = useState<GradientSession | null>(null);
  const [activeGradientHandle, setActiveGradientHandle] = useState<'start' | 'end' | null>(null);
  const activeGradientHandleRef = useRef<'start' | 'end' | null>(null);
  const [gradientTick, setGradientTick] = useState<number>(0);

  // 4. Auto-Inbetween (Tweening)
  const [inbetweenTargetIdx, setInbetweenTargetIdx] = useState<number>(1);
  const [inbetweenSteps, setInbetweenSteps] = useState<number>(3);
  const [inbetweenEasing, setInbetweenEasing] = useState<TweenEasing>('easeInOut');
  const [inbetweenPreviewOn, setInbetweenPreviewOn] = useState<boolean>(true);

  // 5. Text & Comic Bubble
  const [textConfig, setTextConfig] = useState<TextToolConfig>({
    text: '¡Hola!',
    x: Math.round(project.width * 0.5),
    y: Math.round(project.height * 0.42),
    tailX: Math.round(project.width * 0.42),
    tailY: Math.round(project.height * 0.58),
    fontSize: Math.max(32, Math.round(Math.min(project.width, project.height) * 0.055)),
    fontFamily: 'comic',
    bold: true,
    italic: false,
    textColor: '#0f172a',
    bubbleStyle: 'speech',
    bubbleFill: '#ffffff',
    bubbleStroke: '#0f172a',
  });
  const textDragModeRef = useRef<'box' | 'tail' | null>(null);
  const textDragLastRef = useRef<Point | null>(null);

  // 10 Essential Studio Tools State
  // 1. Marquee Selection
  const [marqueeShape, setMarqueeShape] = useState<MarqueeShape>('rect');
  const [marqueeLockSquare, setMarqueeLockSquare] = useState<boolean>(false);
  const [marqueePreview, setMarqueePreview] = useState<MarqueePreview | null>(null);

  // 2. Smudge Brush
  const [smudgeSession, setSmudgeSession] = useState<SmudgeSession | null>(null);
  const [smudgeCursor, setSmudgeCursor] = useState<Point | null>(null);
  const smudgeLastPtRef = useRef<Point | null>(null);
  const [smudgeTick, setSmudgeTick] = useState<number>(0);

  // 3. Clone Stamp
  const [cloneSession, setCloneSession] = useState<CloneSession | null>(null);
  const [cloneCursor, setCloneCursor] = useState<Point | null>(null);
  const [cloneTick, setCloneTick] = useState<number>(0);

  // 4. Interactive Crop
  const [cropSession, setCropSession] = useState<CropSession | null>(null);
  const cropDragLastRef = useRef<Point | null>(null);

  // 5. Precision Ruler
  const [rulerSession, setRulerSession] = useState<RulerSession | null>(null);

  // 6. Regular Polygon
  const [polygonSides, setPolygonSides] = useState<number>(6);
  const [polygonFillMode, setPolygonFillMode] = useState<PolygonFillMode>('both');
  const [polygonPreview, setPolygonPreview] = useState<PolygonPreview | null>(null);

  // 7. Polyline
  const [polylinePoints, setPolylinePoints] = useState<Point[]>([]);
  const [polylineClosed, setPolylineClosed] = useState<boolean>(false);
  const [polylineFillClosed, setPolylineFillClosed] = useState<boolean>(false);

  // 8. Pixel Art Brush
  const [pixelSize, setPixelSize] = useState<number>(12);
  const [pixelShowGrid, setPixelShowGrid] = useState<boolean>(true);
  const [pixelEraser, setPixelEraser] = useState<boolean>(false);
  const [pixelStrokePreview, setPixelStrokePreview] = useState<PixelStrokePreview | null>(null);
  const pixelCellsSetRef = useRef<Set<string>>(new Set());

  // 9. Particle Scatter Brush
  const [scatterKind, setScatterKind] = useState<ScatterKind>('sparks');
  const [scatterSpread, setScatterSpread] = useState<number>(55);
  const [scatterDensity, setScatterDensity] = useState<number>(4);
  const [scatterSize, setScatterSize] = useState<number>(14);
  const [scatterSession, setScatterSession] = useState<ScatterSession | null>(null);
  const [scatterCursor, setScatterCursor] = useState<Point | null>(null);
  const [scatterTick, setScatterTick] = useState<number>(0);

  // 10. Color Adjust (HSL)
  const [colorAdjustSession, setColorAdjustSession] = useState<ColorAdjustSession | null>(null);
  const [colorAdjustTick, setColorAdjustTick] = useState<number>(0);

  // 11. Pro Animation Configs, Style Profiles, Speedlines & Cel-Shade
  const [onionSkinConfig, setOnionSkinConfig] = useState<OnionSkinConfig>(
    () => project.onionSkinConfig || DEFAULT_ONION_SKIN_CONFIG
  );
  const [guideOverlay, setGuideOverlay] = useState<GuideOverlayType>(
    () => project.guideOverlay || 'none'
  );
  const [activeStyleId, setActiveStyleId] = useState<AnimationStyleId | null>(
    () => project.stylePresetId || null
  );
  const [palettePresetFilter, setPalettePresetFilter] = useState<'default' | AnimationStyleId>(
    () => project.stylePresetId || 'default'
  );
  const [speedlinesSession, setSpeedlinesSession] = useState<SpeedlinesSession | null>(null);
  const [speedlinesTick, setSpeedlinesTick] = useState<number>(0);
  const speedlinesDraggingRef = useRef<boolean>(false);

  const [celShadeSession, setCelShadeSession] = useState<CelShadeSession | null>(null);
  const [celShadeCursor, setCelShadeCursor] = useState<Point | null>(null);
  const [celShadeTick, setCelShadeTick] = useState<number>(0);
  const [celShadeEraser, setCelShadeEraser] = useState<boolean>(false);
  const celShadeLastPtRef = useRef<Point | null>(null);

  // Materials Library
  const [materials, setMaterials] = useState<MaterialItem[]>(() => {
    try {
      const raw = localStorage.getItem(MATERIALS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return createStarterMaterials();
  });

  // Transform Tool State (Free, Perspective, Warp)
  const [transformSession, setTransformSession] = useState<TransformSession | null>(null);
  const [activeTransformHandle, setActiveTransformHandle] = useState<number | 'rotate' | 'move' | null>(null);
  const activeTransformHandleRef = useRef<number | 'rotate' | 'move' | null>(null);
  const transformDragLastRef = useRef<Point | null>(null);

  // Automatic Motion Path Tool State
  const [motionPath, setMotionPath] = useState<{
    motionMode: MotionPathMode;
    shape: MotionPathShape;
    start: Point;
    end: Point;
    controlPoints: Point[];
    steps: number;
    easing: 'linear' | 'smooth';
    frameOverrides: Record<number, Point>;
    selectedFrameSlot: number | null;
    artwork: {
      canvas: HTMLCanvasElement;
      center: Point;
      bounds: { x: number; y: number; width: number; height: number };
      layerId: string;
      hadSelection: boolean;
      selection: SelectionState | null;
    } | null;
  } | null>(null);
  const [activeMotionHandle, setActiveMotionHandle] = useState<string | null>(null);
  const activeMotionHandleRef = useRef<string | null>(null);

  // Smart Lighting & Shading Tool State (Foquito)
  const [smartLightSession, setSmartLightSession] = useState<SmartLightSession | null>(null);
  const [activeLightHandle, setActiveLightHandle] = useState<string | null>(null);
  const activeLightHandleRef = useRef<string | null>(null);
  const [smartLightTick, setSmartLightTick] = useState<number>(0);
  const [lightScopeMode, setLightScopeMode] = useState<FrameScopeMode>('current');
  const [lightScopeCount, setLightScopeCount] = useState<number>(3);
  const [lightCustomFrames, setLightCustomFrames] = useState<number[]>([]);
  const [lightScopeOpen, setLightScopeOpen] = useState<boolean>(false);

  // Layer Effects Panel State
  const [effectsSession, setEffectsSession] = useState<EffectsSession | null>(null);
  const [effectsTick, setEffectsTick] = useState<number>(0);
  const [fxScopeMode, setFxScopeMode] = useState<FrameScopeMode>('current');
  const [fxScopeCount, setFxScopeCount] = useState<number>(3);
  const [fxCustomFrames, setFxCustomFrames] = useState<number[]>([]);

  // Auto-Fill Tool State (Relleno Automático)
  const [autoFillSession, setAutoFillSession] = useState<AutoFillSession | null>(null);
  const [autoFillTick, setAutoFillTick] = useState<number>(0);
  const [autoFillGapClose, setAutoFillGapClose] = useState<number>(2);
  const [autoFillSourceIdx, setAutoFillSourceIdx] = useState<number>(0);
  const [autoFillTapMode, setAutoFillTapMode] = useState<'paint' | 'toggle'>('paint');

  // Mesh Deformation Tool State (Deformación de Malla)
  const [meshWarpSession, setMeshWarpSession] = useState<MeshWarpSession | null>(null);
  const [activeMeshVertex, setActiveMeshVertex] = useState<number | null>(null);
  const activeMeshVertexRef = useRef<number | null>(null);
  const meshLastPtRef = useRef<Point | null>(null);
  const [meshPushCursor, setMeshPushCursor] = useState<Point | null>(null);

  // Body / Stickman Detection & Motion Presets State (Cuerpo Auto)
  const [bodyRig, setBodyRig] = useState<DetectedBodyRig | null>(null);
  const [bodyPreset, setBodyPreset] = useState<BodyPresetId>('run');
  const [bodyFrameCount, setBodyFrameCount] = useState<number>(8);
  const [bodyDirection, setBodyDirection] = useState<1 | -1>(1);
  const [bodyIntensity, setBodyIntensity] = useState<number>(1);
  const [bodyPreviewPlaying, setBodyPreviewPlaying] = useState<boolean>(true);
  const [bodyPreviewPhase, setBodyPreviewPhase] = useState<number>(0.25);
  const [bodyEditJointsMode, setBodyEditJointsMode] = useState<boolean>(false);
  const [bodyShowBones, setBodyShowBones] = useState<boolean>(true);
  const [selectedBodyJointId, setSelectedBodyJointId] = useState<string | null>(null);
  const bodyDraggingJointRef = useRef<string | null>(null);

  // Right-Side Collapsible Anchor Panel
  const [rightPanelOpen, setRightPanelOpen] = useState<boolean>(true);
  const [rightPanelEditMode, setRightPanelEditMode] = useState<boolean>(false);
  const [dragHoverRightEdge, setDragHoverRightEdge] = useState<boolean>(false);

  // Customizable Floating Buttons (+ Frame blue, - Frame dark, Materials, Tools)
  const [floatingButtons, setFloatingButtons] = useState<FloatingButtonConfig[]>(() => {
    try {
      const raw = localStorage.getItem(FLOATING_UI_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return createDefaultFloatingButtons();
  });

  const floatingDragRef = useRef<{
    id: FloatingActionId | null;
    pointerId: number | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ id: null, pointerId: null, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });

  // Draggable / Dockable Gear
  const [gearDocked, setGearDocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem('animatestudio_gear_docked_v1') === 'true';
    } catch {
      return false;
    }
  });
  const [gearSpinDeg, setGearSpinDeg] = useState<number>(0);
  const [gearPressed, setGearPressed] = useState<boolean>(false);
  const [gearPos, setGearPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 76) : 300,
    y: 72,
  }));
  const gearDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ active: false, pointerId: null, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });

  useEffect(() => {
    try {
      localStorage.setItem('animatestudio_gear_docked_v1', String(gearDocked));
    } catch {
      // ignore
    }
  }, [gearDocked]);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 375,
    height: 500,
  });

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    active: boolean;
    startMid: { x: number; y: number };
    startDist: number;
    startAngle: number;
    startZoom: number;
    startRotation: number;
    startPan: { x: number; y: number };
  } | null>(null);
  const handLastRef = useRef<{ x: number; y: number } | null>(null);
  const pasteDragLastRef = useRef<Point | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const drawPointsRef = useRef<Point[]>([]);
  const smoothPointRef = useRef<Point | null>(null);
  const shapeStartRef = useRef<Point | null>(null);

  const [activeStroke, setActiveStroke] = useState<{
    points: Point[];
    color: string;
    width: number;
    opacity: number;
    brushStyle: BrushStyle;
    taperStart: number;
    taperEnd: number;
    isEraser: boolean;
    layerId: string;
  } | null>(null);
  const [previewShape, setPreviewShape] = useState<CanvasElement | null>(null);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 2400);
  };

  useEffect(() => {
    const urls: string[] = [];
    for (const f of project.frames) {
      for (const el of f.elements) {
        if (el.dataUrl) urls.push(el.dataUrl);
      }
    }
    for (const m of materials) {
      if (m.dataUrl) urls.push(m.dataUrl);
    }
    if (urls.length > 0) {
      hydrateBitmaps(urls, () => setBitmapTick((t) => t + 1));
    }
  }, [project.frames, materials]);

  useEffect(() => {
    try {
      localStorage.setItem(MATERIALS_STORAGE_KEY, JSON.stringify(materials));
    } catch {
      // ignore storage quota errors
    }
  }, [materials]);

  useEffect(() => {
    try {
      localStorage.setItem(FLOATING_UI_STORAGE_KEY, JSON.stringify(floatingButtons));
    } catch {
      // ignore
    }
  }, [floatingButtons]);

  useEffect(() => {
    if (!selection) return;
    const timer = setInterval(() => {
      setMarchingAntsOffset((o) => (o + 2) % 16);
    }, 90);
    return () => clearInterval(timer);
  }, [selection]);

  useEffect(() => {
    if (currentFrameIndex >= project.frames.length) {
      setCurrentFrameIndex(Math.max(0, project.frames.length - 1));
    }
  }, [project.frames.length, currentFrameIndex]);

  useEffect(() => {
    if (!project.layers.some((l) => l.id === activeLayerId)) {
      setActiveLayerId(project.layers[0]?.id || 'layer-1');
    }
  }, [project.layers, activeLayerId]);

  // Clear stale cached-bitmap sessions if user switches frame or active layer while editing
  useEffect(() => {
    setFloatingPasteId(null);
    setMarqueePreview(null);
    setPolygonPreview(null);
    setPixelStrokePreview(null);
    pixelCellsSetRef.current.clear();
    setScatterSession(null);
    setScatterCursor(null);

    const hasStaleSession =
      transformSession ||
      meshWarpSession ||
      liquifySession ||
      smudgeSession ||
      cloneSession ||
      colorAdjustSession ||
      celShadeSession ||
      effectsSession ||
      smartLightSession ||
      autoFillSession ||
      gradientSession;

    if (hasStaleSession) {
      setTransformSession(null);
      setMeshWarpSession(null);
      setLiquifySession(null);
      setLiquifyCursor(null);
      setSmudgeSession(null);
      setSmudgeCursor(null);
      setCloneSession(null);
      setCloneCursor(null);
      setColorAdjustSession(null);
      setCelShadeSession(null);
      setCelShadeCursor(null);
      setEffectsSession(null);
      setSmartLightSession(null);
      setAutoFillSession(null);
      setGradientSession(null);
      if (
        selectedTool === 'transform' ||
        selectedTool === 'mesh-warp' ||
        selectedTool === 'liquify' ||
        selectedTool === 'smudge' ||
        selectedTool === 'clone' ||
        selectedTool === 'color-adjust' ||
        selectedTool === 'cel-shade' ||
        selectedTool === 'effects' ||
        selectedTool === 'smart-light' ||
        selectedTool === 'auto-fill' ||
        selectedTool === 'gradient'
      ) {
        setSelectedTool('pencil');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFrameIndex, activeLayerId]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [timelineVisible, isFullscreen, isDrawingOnly]);

  useEffect(() => {
    const onResize = () => {
      setGearPos((pos) => ({
        x: Math.max(12, Math.min(window.innerWidth - 68, pos.x)),
        y: Math.max(56, Math.min(window.innerHeight - 140, pos.y)),
      }));
      setFloatingButtons((prev) =>
        prev.map((btn) => ({
          ...btn,
          x: Math.max(10, Math.min(window.innerWidth - 62, btn.x)),
          y: Math.max(56, Math.min(window.innerHeight - 136, btn.y)),
        }))
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!project.audio?.dataUrl) {
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current.src = '';
        audioElRef.current = null;
      }
      return;
    }
    const el = new Audio(project.audio.dataUrl);
    el.preload = 'auto';
    el.volume = Math.max(0, Math.min(1, project.audio.volume ?? 1));
    audioElRef.current = el;
    return () => {
      el.pause();
      el.src = '';
    };
  }, [project.audio?.dataUrl]);

  useEffect(() => {
    if (audioElRef.current && project.audio) {
      audioElRef.current.volume = Math.max(0, Math.min(1, project.audio.volume ?? 1));
    }
  }, [project.audio?.volume]);

  useEffect(() => {
    if (!isPlaying || isDrawingOnly) {
      if (audioElRef.current && !audioElRef.current.paused) {
        audioElRef.current.pause();
      }
      return;
    }

    const audio = project.audio;
    const audioEl = audioElRef.current;

    if (audio?.dataUrl && audio.syncToAudio && audioEl) {
      const fps = Math.max(1, project.fps);
      const offset = Math.max(0, audio.offsetSeconds || 0);
      const totalFrames = Math.max(1, project.frames.length);
      const startFrame = currentFrameIndex >= totalFrames - 1 ? 0 : currentFrameIndex;
      try {
        audioEl.currentTime = offset + startFrame / fps;
        audioEl.play().catch(() => {});
      } catch {
        // ignore seek error
      }

      let rafId = 0;
      let fallbackStart = performance.now() - (startFrame / fps) * 1000;

      const tick = () => {
        const elapsed =
          !audioEl.paused && Number.isFinite(audioEl.currentTime)
            ? Math.max(0, audioEl.currentTime - offset)
            : Math.max(0, (performance.now() - fallbackStart) / 1000);
        const target = Math.floor(elapsed * fps);
        if (target >= totalFrames) {
          if (isLooping) {
            try {
              audioEl.currentTime = offset;
              if (audioEl.paused) audioEl.play().catch(() => {});
            } catch {
              // ignore
            }
            fallbackStart = performance.now();
            setCurrentFrameIndex(0);
          } else {
            audioEl.pause();
            setCurrentFrameIndex(totalFrames - 1);
            setIsPlaying(false);
            return;
          }
        } else {
          setCurrentFrameIndex(target);
        }
        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(rafId);
        audioEl.pause();
      };
    }

    const timer = setInterval(() => {
      setCurrentFrameIndex((prev) => {
        if (prev >= project.frames.length - 1) {
          if (isLooping) return 0;
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1000 / Math.max(1, project.fps));
    return () => clearInterval(timer);
  }, [
    isPlaying,
    isDrawingOnly,
    project.fps,
    project.frames.length,
    project.audio?.dataUrl,
    project.audio?.syncToAudio,
    project.audio?.offsetSeconds,
    isLooping,
  ]);

  const baseScale = useMemo(() => {
    const pad = viewportSize.width < 640 ? 24 : 56;
    const availW = Math.max(120, viewportSize.width - pad);
    const availH = Math.max(120, viewportSize.height - pad);
    return Math.min(availW / project.width, availH / project.height);
  }, [viewportSize, project.width, project.height]);

  const viewportTransform: ViewportTransform = useMemo(
    () => ({ pan, zoom, rotation, flipX, baseScale }),
    [pan, zoom, rotation, flipX, baseScale]
  );

  const bodyPosedBones = useMemo(() => {
    if (!bodyRig) return [];
    if (bodyEditJointsMode) return bodyRig.restBones;
    return evaluateBodyPresetPose(
      bodyRig.restBones,
      bodyRig.bodyHeight,
      bodyPreset,
      bodyPreviewPhase,
      bodyDirection,
      bodyIntensity
    );
  }, [bodyRig, bodyEditJointsMode, bodyPreset, bodyPreviewPhase, bodyDirection, bodyIntensity]);

  // Animate live preview loop for Body Motion Presets
  useEffect(() => {
    if (selectedTool !== 'body-motion' || !bodyRig || !bodyPreviewPlaying || bodyEditJointsMode || isPlaying) {
      return;
    }
    let rafId = 0;
    let lastTs = performance.now();
    const cyclesPerSec = Math.max(0.5, project.fps / Math.max(4, bodyFrameCount));

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      setBodyPreviewPhase((p) => (p + dt * cyclesPerSec) % 1);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [selectedTool, bodyRig, bodyPreviewPlaying, bodyEditJointsMode, isPlaying, project.fps, bodyFrameCount]);

  const bezierCurvePoints = useMemo(
    () => buildSmoothCurvePoints(bezierAnchors, bezierTension, bezierClosed, 16),
    [bezierAnchors, bezierTension, bezierClosed]
  );

  const inbetweenPreviewFrames = useMemo(() => {
    if (selectedTool !== 'inbetween' || !inbetweenPreviewOn || isPlaying || isDrawingOnly) {
      return null;
    }
    const frameA = project.frames[currentFrameIndex];
    const safeTarget = Math.max(0, Math.min(project.frames.length - 1, inbetweenTargetIdx));
    const frameB = project.frames[safeTarget];
    if (!frameA || !frameB || safeTarget === currentFrameIndex) return null;
    return computeInbetweenFrames(frameA, frameB, inbetweenSteps, inbetweenEasing);
  }, [
    selectedTool,
    inbetweenPreviewOn,
    isPlaying,
    isDrawingOnly,
    project.frames,
    currentFrameIndex,
    inbetweenTargetIdx,
    inbetweenSteps,
    inbetweenEasing,
  ]);

  const computeSymmetryStrokes = (
    pts: Point[],
    mode: SymmetryMode,
    radialCount: number,
    axis: Point
  ): Point[][] => {
    if (pts.length === 0) return [];
    if (mode === 'vertical') {
      return [pts.map((p) => ({ x: 2 * axis.x - p.x, y: p.y }))];
    }
    if (mode === 'horizontal') {
      return [pts.map((p) => ({ x: p.x, y: 2 * axis.y - p.y }))];
    }
    if (mode === 'quad') {
      return [
        pts.map((p) => ({ x: 2 * axis.x - p.x, y: p.y })),
        pts.map((p) => ({ x: p.x, y: 2 * axis.y - p.y })),
        pts.map((p) => ({ x: 2 * axis.x - p.x, y: 2 * axis.y - p.y })),
      ];
    }
    const count = Math.max(3, radialCount);
    const out: Point[][] = [];
    for (let k = 1; k < count; k++) {
      const ang = (k * 2 * Math.PI) / count;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      out.push(
        pts.map((p) => {
          const dx = p.x - axis.x;
          const dy = p.y - axis.y;
          return {
            x: axis.x + dx * cos - dy * sin,
            y: axis.y + dx * sin + dy * cos,
          };
        })
      );
    }
    return out;
  };

  // Render composite canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const showPuppet = selectedTool === 'bone-puppet' && !isPlaying;
    const showBodyMotion = selectedTool === 'body-motion' && !isPlaying && bodyRig !== null;
    const showMeshWarp = selectedTool === 'mesh-warp' && !isPlaying && meshWarpSession !== null;
    const showTransform = selectedTool === 'transform' && !isPlaying && transformSession !== null;
    const showMotion = selectedTool === 'motion-path' && !isPlaying && motionPath !== null;
    const showSmartLight = selectedTool === 'smart-light' && !isPlaying && smartLightSession !== null;
    const showEffects = selectedTool === 'effects' && !isPlaying && effectsSession !== null;
    const showAutoFill = selectedTool === 'auto-fill' && !isPlaying && autoFillSession !== null;

    const extraActiveStrokes =
      selectedTool === 'symmetry' && activeStroke && activeStroke.points.length > 0
        ? computeSymmetryStrokes(
            activeStroke.points,
            symmetryMode,
            symmetryRadialCount,
            symmetryAxis
          ).map((pts) => ({
            ...activeStroke,
            points: pts,
          }))
        : undefined;

    const hasCameraKeyframes = Boolean(
      project.cameraEnabled &&
        project.cameraKeyframes &&
        project.cameraKeyframes.length > 0
    );
    const activeCamEval = evaluateCameraAtFrame(project, currentFrameIndex);
    const applyCameraTransform =
      (isPlaying && hasCameraKeyframes) ||
      (selectedTool === 'camera' && cameraPreviewActive);
    const showCameraOverlay =
      selectedTool === 'camera' && !isPlaying && !cameraPreviewActive;
    const hasCameraKeyHere = Boolean(
      project.cameraKeyframes?.some((k) => k.frameIndex === currentFrameIndex)
    );

    renderCompositeCanvas(ctx, project.width, project.height, {
      paperColor: project.paperColor,
      layers: project.layers,
      frames: project.frames,
      currentFrameIndex,
      onionSkin: onionSkin && !isPlaying && !isDrawingOnly,
      showGrid,
      activeStroke,
      extraActiveStrokes,
      previewShape,
      lassoPreviewPoints,
      lassoFillPreview,
      selection: isPlaying ? null : selection,
      floatingPasteId: isPlaying ? null : floatingPasteId,
      marchingAntsOffset,
      puppetMesh: showBodyMotion
        ? bodyRig.mesh
        : showPuppet && boneMode === 'animate'
        ? puppetMesh
        : null,
      puppetBones: showBodyMotion
        ? bodyPosedBones
        : showPuppet
        ? bones
        : undefined,
      puppetFalloff: showBodyMotion ? { pad: 14, power: 2.5 } : undefined,
      selectedBoneId: showBodyMotion ? selectedBodyJointId : selectedBoneId,
      showBonesOverlay: showBodyMotion ? bodyShowBones : showPuppet,
      meshWarpSession: showMeshWarp ? meshWarpSession : null,
      activeMeshVertex: showMeshWarp ? activeMeshVertex : null,
      meshPushCursor: showMeshWarp ? meshPushCursor : null,
      transformSession: showTransform ? transformSession : null,
      activeTransformHandle: showTransform ? activeTransformHandle : null,
      motionPathOverlay: showMotion && motionPath
        ? {
            motionMode: motionPath.motionMode,
            shape: motionPath.shape,
            start: motionPath.start,
            end: motionPath.end,
            controlPoints: motionPath.controlPoints,
            steps: motionPath.steps,
            easing: motionPath.easing,
            frameOverrides: motionPath.frameOverrides,
            selectedFrameSlot: motionPath.selectedFrameSlot,
            previewArtwork: motionPath.artwork,
            activeHandle: activeMotionHandle,
          }
        : null,
      smartLightSession: showSmartLight ? smartLightSession : null,
      activeLightHandle: showSmartLight ? activeLightHandle : null,
      effectsSession: showEffects ? effectsSession : null,
      autoFillSession: showAutoFill ? autoFillSession : null,
      symmetryOverlay:
        selectedTool === 'symmetry' && !isPlaying
          ? {
              mode: symmetryMode,
              axisX: symmetryAxis.x,
              axisY: symmetryAxis.y,
              radialCount: symmetryRadialCount,
            }
          : null,
      bezierOverlay:
        selectedTool === 'bezier' && !isPlaying
          ? {
              anchors: bezierAnchors,
              curvePoints: bezierCurvePoints,
              closed: bezierClosed,
              fillClosed: bezierFillClosed,
              fillColor: brushColor,
              strokeColor: brushColor,
              strokeWidth: brushSize,
              opacity: brushOpacity,
              activeIdx: activeBezierIdx,
            }
          : null,
      cameraTransform: applyCameraTransform ? activeCamEval : null,
      cameraOverlay: showCameraOverlay
        ? {
            x: activeCamEval.x,
            y: activeCamEval.y,
            zoom: activeCamEval.zoom,
            rotation: activeCamEval.rotation,
            hasKeyframeHere: hasCameraKeyHere,
          }
        : null,
      perspectiveOverlay:
        selectedTool === 'perspective-grid' && !isPlaying ? perspectiveSession : null,
      liquifySession:
        selectedTool === 'liquify' && !isPlaying ? liquifySession : null,
      liquifyCursor:
        selectedTool === 'liquify' && !isPlaying ? liquifyCursor : null,
      gradientSession:
        selectedTool === 'gradient' && !isPlaying ? gradientSession : null,
      activeGradientHandle:
        selectedTool === 'gradient' && !isPlaying ? activeGradientHandle : null,
      inbetweenPreviewFrames,
      textOverlay: selectedTool === 'text' && !isPlaying ? textConfig : null,
      marqueePreview: selectedTool === 'marquee' && !isPlaying ? marqueePreview : null,
      smudgeSession: selectedTool === 'smudge' && !isPlaying ? smudgeSession : null,
      smudgeCursor: selectedTool === 'smudge' && !isPlaying ? smudgeCursor : null,
      cloneSession: selectedTool === 'clone' && !isPlaying ? cloneSession : null,
      cloneCursor: selectedTool === 'clone' && !isPlaying ? cloneCursor : null,
      cropSession: selectedTool === 'crop' && !isPlaying ? cropSession : null,
      rulerSession: selectedTool === 'ruler' && !isPlaying ? rulerSession : null,
      polygonPreview: selectedTool === 'polygon' && !isPlaying ? polygonPreview : null,
      polylineOverlay:
        selectedTool === 'polyline' && !isPlaying
          ? {
              points: polylinePoints,
              closed: polylineClosed,
              fillClosed: polylineFillClosed,
              color: brushColor,
              strokeWidth: brushSize,
              opacity: brushOpacity,
            }
          : null,
      pixelGridSize:
        selectedTool === 'pixel' && pixelShowGrid && !isPlaying ? pixelSize : null,
      pixelStrokePreview:
        selectedTool === 'pixel' && !isPlaying ? pixelStrokePreview : null,
      scatterSession: selectedTool === 'scatter' && !isPlaying ? scatterSession : null,
      scatterCursor: selectedTool === 'scatter' && !isPlaying ? scatterCursor : null,
      colorAdjustSession:
        selectedTool === 'color-adjust' && !isPlaying ? colorAdjustSession : null,
      onionSkinConfig,
      guideOverlay: !isPlaying ? guideOverlay : 'none',
      speedlinesSession:
        selectedTool === 'speedlines' && !isPlaying ? speedlinesSession : null,
      celShadeSession:
        selectedTool === 'cel-shade' && !isPlaying ? celShadeSession : null,
      celShadeCursor:
        selectedTool === 'cel-shade' && !isPlaying ? celShadeCursor : null,
    });
  }, [
    isDrawingOnly,
    project.width,
    project.height,
    project.paperColor,
    project.layers,
    project.frames,
    project.cameraEnabled,
    project.cameraKeyframes,
    currentFrameIndex,
    onionSkin,
    isPlaying,
    showGrid,
    activeStroke,
    previewShape,
    lassoPreviewPoints,
    lassoFillPreview,
    selection,
    floatingPasteId,
    marchingAntsOffset,
    bitmapTick,
    selectedTool,
    boneMode,
    puppetMesh,
    bones,
    selectedBoneId,
    meshWarpSession,
    activeMeshVertex,
    meshPushCursor,
    bodyRig,
    bodyPosedBones,
    bodyShowBones,
    selectedBodyJointId,
    transformSession,
    activeTransformHandle,
    motionPath,
    activeMotionHandle,
    smartLightSession,
    activeLightHandle,
    smartLightTick,
    effectsSession,
    effectsTick,
    autoFillSession,
    autoFillTick,
    symmetryMode,
    symmetryRadialCount,
    symmetryAxis,
    bezierAnchors,
    bezierCurvePoints,
    bezierClosed,
    bezierFillClosed,
    brushColor,
    brushSize,
    brushOpacity,
    activeBezierIdx,
    cameraPreviewActive,
    perspectiveSession,
    liquifySession,
    liquifyCursor,
    liquifyTick,
    gradientSession,
    activeGradientHandle,
    gradientTick,
    inbetweenPreviewFrames,
    textConfig,
    marqueePreview,
    smudgeSession,
    smudgeCursor,
    smudgeTick,
    cloneSession,
    cloneCursor,
    cloneTick,
    cropSession,
    rulerSession,
    polygonPreview,
    polylinePoints,
    polylineClosed,
    polylineFillClosed,
    pixelSize,
    pixelShowGrid,
    pixelStrokePreview,
    scatterSession,
    scatterCursor,
    scatterTick,
    colorAdjustSession,
    colorAdjustTick,
    onionSkinConfig,
    guideOverlay,
    speedlinesSession,
    speedlinesTick,
    celShadeSession,
    celShadeCursor,
    celShadeTick,
  ]);

  const commitFrames = (newFrames: Frame[]) => {
    const updatedProj: Project = {
      ...project,
      frames: newFrames,
      updatedAt: Date.now(),
    };
    onUpdateProject(updatedProj);
    const sliced = history.slice(0, historyIndex + 1);
    const nextHist = [...sliced, newFrames].slice(-40);
    setHistory(nextHist);
    setHistoryIndex(nextHist.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevFrames = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      onUpdateProject({ ...project, frames: prevFrames, updatedAt: Date.now() });
      setFloatingPasteId(null);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextFrames = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      onUpdateProject({ ...project, frames: nextFrames, updatedAt: Date.now() });
      setFloatingPasteId(null);
    }
  };

  const handleResetView = () => {
    const resetPan = { x: 0, y: 0 };
    viewRef.current = { zoom: 1, rotation: 0, pan: resetPan };
    setPan(resetPan);
    setZoom(1);
    setRotation(0);
    setFlipX(false);
  };

  const handleToggleFullscreen = () => {
    setOpenPopover('none');
    setIsFullscreen((prev) => {
      const next = !prev;
      try {
        if (next && document.documentElement.requestFullscreen && !document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else if (!next && document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } catch {
        // Ignore fullscreen API restrictions inside embedded iframes or iOS Safari
      }
      return next;
    });
  };

  const handleChangeProjectMode = (mode: ProjectMode) => {
    if (mode === 'drawing') {
      setIsPlaying(false);
      setMotionPath(null);
      setAutoFillSession(null);
      if (selectedTool === 'motion-path' || selectedTool === 'auto-fill' || selectedTool === 'camera') {
        setSelectedTool('pencil');
      }
      const keptFrame = project.frames[currentFrameIndex] || project.frames[0];
      const singleFrames = keptFrame
        ? [keptFrame]
        : [{ id: `f-${Date.now()}`, elements: [] }];
      setCurrentFrameIndex(0);
      onUpdateProject({ ...project, mode: 'drawing', frames: singleFrames, updatedAt: Date.now() });
      setHistory([singleFrames]);
      setHistoryIndex(0);
      showToastMsg('Modo Solo Dibujo activado');
    } else {
      onUpdateProject({ ...project, mode: 'animation', updatedAt: Date.now() });
      showToastMsg('Modo Animación 2D activado');
    }
  };

  // Audio Import & Sync Handlers
  const handleUploadAudio = async (file: File) => {
    try {
      showToastMsg('Analizando audio...');
      const info = await analyzeAudioFile(file);
      let nextFps = project.fps;
      let targetCount = Math.round(info.duration * nextFps);
      if (targetCount > 240) {
        targetCount = Math.min(240, Math.max(project.frames.length, 120));
        nextFps = computeTargetFpsForAudio(info.duration, 0, targetCount);
      }
      targetCount = Math.max(2, targetCount);

      const nextFrames: Frame[] = Array.from({ length: targetCount }, (_, i) =>
        project.frames[i]
          ? project.frames[i]
          : { id: `f-${Date.now()}-${i}`, elements: [] }
      );

      onUpdateProject({
        ...project,
        mode: 'animation',
        fps: nextFps,
        frames: nextFrames,
        audio: {
          ...info,
          volume: 1,
          offsetSeconds: 0,
          syncToAudio: true,
        },
        updatedAt: Date.now(),
      });
      setHistory((prev) => [...prev.slice(0, historyIndex + 1), nextFrames].slice(-40));
      setHistoryIndex((idx) => Math.min(39, idx + 1));
      showToastMsg(
        `Audio "${info.name}" sincronizado · ${targetCount} fot. a ${nextFps} FPS`
      );
    } catch {
      showToastMsg('No se pudo cargar el archivo de audio');
    }
  };

  const handleUpdateAudio = (patch: Partial<ProjectAudioConfig>) => {
    if (!project.audio) return;
    onUpdateProject({
      ...project,
      audio: { ...project.audio, ...patch },
      updatedAt: Date.now(),
    });
  };

  const handleRemoveAudio = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
    }
    onUpdateProject({
      ...project,
      audio: null,
      updatedAt: Date.now(),
    });
    showToastMsg('Audio eliminado del proyecto');
  };

  const handleFitFramesToAudio = () => {
    if (!project.audio) return;
    const targetCount = computeTargetFramesForAudio(
      project.audio.duration,
      project.audio.offsetSeconds,
      project.fps,
      240
    );
    const nextFrames: Frame[] = Array.from({ length: targetCount }, (_, i) =>
      project.frames[i]
        ? project.frames[i]
        : { id: `f-${Date.now()}-${i}`, elements: [] }
    );
    commitFrames(nextFrames);
    if (currentFrameIndex >= targetCount) {
      setCurrentFrameIndex(targetCount - 1);
    }
    showToastMsg(`Fotogramas ajustados al audio (${targetCount} fot.)`);
  };

  const handleFitFpsToAudio = () => {
    if (!project.audio) return;
    const targetFps = computeTargetFpsForAudio(
      project.audio.duration,
      project.audio.offsetSeconds,
      project.frames.length
    );
    onUpdateProject({
      ...project,
      fps: targetFps,
      updatedAt: Date.now(),
    });
    showToastMsg(`FPS ajustado al audio (${targetFps} FPS)`);
  };

  // 2D Camera Keyframe Helpers
  const upsertCameraKeyframe = (patch: Partial<CameraKeyframe>) => {
    const base = evaluateCameraAtFrame(project, currentFrameIndex);
    const nextKf: CameraKeyframe = {
      frameIndex: currentFrameIndex,
      x: patch.x ?? base.x,
      y: patch.y ?? base.y,
      zoom: patch.zoom ?? base.zoom,
      rotation: patch.rotation ?? base.rotation,
      shake: patch.shake ?? base.shake,
    };
    const existing = (project.cameraKeyframes || []).filter(
      (k) => k.frameIndex !== currentFrameIndex
    );
    onUpdateProject({
      ...project,
      cameraEnabled: true,
      cameraKeyframes: [...existing, nextKf].sort((a, b) => a.frameIndex - b.frameIndex),
      updatedAt: Date.now(),
    });
  };

  const removeCameraKeyframeAtCurrent = () => {
    const next = (project.cameraKeyframes || []).filter(
      (k) => k.frameIndex !== currentFrameIndex
    );
    onUpdateProject({
      ...project,
      cameraKeyframes: next,
      updatedAt: Date.now(),
    });
    showToastMsg(`Keyframe de cámara quitado en F${currentFrameIndex + 1}`);
  };

  // Bezier Curve Bake Helper
  const handleBakeBezierCurve = () => {
    if (bezierAnchors.length < 2 || bezierCurvePoints.length < 2) {
      showToastMsg('Coloca al menos 2 puntos en el lienzo');
      return;
    }
    const newElements: CanvasElement[] = [];
    if (bezierClosed && bezierFillClosed && bezierCurvePoints.length > 2) {
      newElements.push({
        id: `bez-fill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        layerId: activeLayerId,
        type: 'lasso-fill',
        x: 0,
        y: 0,
        points: bezierCurvePoints,
        fill: brushColor,
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: Math.max(0.1, brushOpacity * 0.85),
      });
    }
    newElements.push({
      id: `bez-path-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      layerId: activeLayerId,
      type: 'path',
      x: 0,
      y: 0,
      points: bezierClosed
        ? [...bezierCurvePoints, bezierCurvePoints[0]]
        : bezierCurvePoints,
      fill: 'transparent',
      stroke: brushColor,
      strokeWidth: brushSize,
      opacity: brushOpacity,
      brushStyle,
      taperStart,
      taperEnd,
      isEraser: false,
    });

    const nextFrames = project.frames.map((frame, idx) =>
      idx === currentFrameIndex
        ? { ...frame, elements: [...frame.elements, ...newElements] }
        : frame
    );
    commitFrames(nextFrames);
    setBezierAnchors([]);
    setActiveBezierIdx(null);
    showToastMsg('Curva vector trazada en la capa actual');
  };

  // Switch Brush Preset & apply its taper defaults
  const handleSelectBrushStyle = (style: BrushStyle) => {
    setBrushStyle(style);
    const preset = BRUSH_PRESETS.find((p) => p.id === style);
    if (preset) {
      setTaperStart(preset.defaultTaperStart);
      setTaperEnd(preset.defaultTaperEnd);
    }
  };

  // Bone Puppet Actions
  const handleEnterBoneAnimateMode = () => {
    if (bones.length === 0) {
      showToastMsg('Toca el dibujo para colocar puntos primero');
      return;
    }
    const mesh = captureLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
    if (!mesh) {
      showToastMsg('No se detectó dibujo o relleno en la capa actual');
      return;
    }
    setPuppetMesh(mesh);
    setBoneMode('animate');
    showToastMsg('Dibujo detectado: arrastra los puntos para animar');
  };

  const handleApplyBonePuppet = () => {
    if (!puppetMesh || bones.length === 0) return;
    const { dataUrl, canvas } = bakePuppetToCanvas(project, puppetMesh, bones);
    registerBitmapCanvas(dataUrl, canvas);

    const bakedEl: CanvasElement = {
      id: `puppet-${Date.now()}`,
      layerId: puppetMesh.layerId,
      type: 'bitmap',
      x: 0,
      y: 0,
      width: project.width,
      height: project.height,
      dataUrl,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    };

    const nextFrames = project.frames.map((f, idx) =>
      idx === currentFrameIndex
        ? {
            ...f,
            elements: [
              ...f.elements.filter((el) => el.layerId !== puppetMesh.layerId),
              bakedEl,
            ],
          }
        : f
    );
    commitFrames(nextFrames);
    setBones([]);
    setPuppetMesh(null);
    setSelectedBoneId(null);
    setBoneMode('place');
    showToastMsg('Pose aplicada al fotograma');
  };

  const handleNextBonePuppetFrame = () => {
    if (bones.length === 0) return;
    const activeMesh =
      puppetMesh || captureLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
    if (!activeMesh) {
      showToastMsg('No hay dibujo detectado para animar');
      return;
    }

    const { dataUrl, canvas } = bakePuppetToCanvas(project, activeMesh, bones);
    registerBitmapCanvas(dataUrl, canvas);

    const bakedEl: CanvasElement = {
      id: `puppet-${Date.now()}`,
      layerId: activeMesh.layerId,
      type: 'bitmap',
      x: 0,
      y: 0,
      width: project.width,
      height: project.height,
      dataUrl,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    };

    // Update current frame with baked pose, and insert next frame starting from this pose
    const otherLayersCurrent =
      project.frames[currentFrameIndex]?.elements.filter(
        (el) => el.layerId !== activeMesh.layerId
      ) || [];

    const updatedCurrent: Frame = {
      ...project.frames[currentFrameIndex],
      elements: [...otherLayersCurrent, bakedEl],
    };
    const nextFrame: Frame = {
      id: `f-${Date.now()}`,
      elements: JSON.parse(JSON.stringify(updatedCurrent.elements)),
    };

    const nextFrames = [...project.frames];
    nextFrames[currentFrameIndex] = updatedCurrent;
    nextFrames.splice(currentFrameIndex + 1, 0, nextFrame);

    const updatedProj: Project = {
      ...project,
      frames: nextFrames,
      updatedAt: Date.now(),
    };
    onUpdateProject(updatedProj);
    const sliced = history.slice(0, historyIndex + 1);
    const nextHist = [...sliced, nextFrames].slice(-40);
    setHistory(nextHist);
    setHistoryIndex(nextHist.length - 1);

    const nextIdx = currentFrameIndex + 1;
    setCurrentFrameIndex(nextIdx);

    // Re-anchor bones rest pose to current posed coordinates & recapture mesh on new frame
    const rebasedBones = bones.map((b) => ({
      ...b,
      restX: b.x,
      restY: b.y,
    }));
    setBones(rebasedBones);
    const nextMesh = captureLayerPuppetMesh(updatedProj, nextIdx, activeMesh.layerId);
    setPuppetMesh(nextMesh);
    setBoneMode('animate');
    showToastMsg(`Fotograma ${nextIdx + 1} creado · Mueve la marioneta`);
  };

  // Frame operations
  const handleAddFrame = () => {
    const newFrame: Frame = { id: `f-${Date.now()}`, elements: [] };
    const nextFrames = [...project.frames];
    nextFrames.splice(currentFrameIndex + 1, 0, newFrame);
    commitFrames(nextFrames);
    setCurrentFrameIndex(currentFrameIndex + 1);
    setSelection(null);
    setFloatingPasteId(null);
  };

  const handleDuplicateFrame = () => {
    const curr = project.frames[currentFrameIndex];
    if (!curr) return;
    const dup: Frame = {
      id: `f-${Date.now()}`,
      elements: JSON.parse(JSON.stringify(curr.elements)),
    };
    const nextFrames = [...project.frames];
    nextFrames.splice(currentFrameIndex + 1, 0, dup);
    commitFrames(nextFrames);
    setCurrentFrameIndex(currentFrameIndex + 1);
  };

  const handleHoldDuplicateFrame = (count: 2 | 3) => {
    const curr = project.frames[currentFrameIndex];
    if (!curr) return;
    const extraCopies = count - 1;
    const dups: Frame[] = Array.from({ length: extraCopies }, (_, i) => ({
      id: `f-${Date.now()}-${i}`,
      elements: JSON.parse(JSON.stringify(curr.elements)),
    }));
    const nextFrames = [...project.frames];
    nextFrames.splice(currentFrameIndex + 1, 0, ...dups);
    commitFrames(nextFrames);
    setCurrentFrameIndex(currentFrameIndex + extraCopies);
    showToastMsg(`Exposición en ${count}s aplicada (+${extraCopies} copias)`);
  };

  const handleUpdateOnionSkinConfig = (patch: Partial<OnionSkinConfig>) => {
    const next = { ...onionSkinConfig, ...patch };
    setOnionSkinConfig(next);
    onUpdateProject({ ...project, onionSkinConfig: next, updatedAt: Date.now() });
  };

  const handleChangeGuideOverlay = (g: GuideOverlayType) => {
    setGuideOverlay(g);
    onUpdateProject({ ...project, guideOverlay: g, updatedAt: Date.now() });
  };

  const handleChangePaperColor = (color: string) => {
    onUpdateProject({ ...project, paperColor: color, updatedAt: Date.now() });
  };

  const handleApplyStylePreset = (preset: AnimationStylePreset) => {
    setActiveStyleId(preset.id);
    setPalettePresetFilter(preset.id);
    setBrushStyle(preset.recommendedBrush);
    setBrushSize(preset.brushSize);
    setTaperStart(preset.taperStart);
    setTaperEnd(preset.taperEnd);
    setStabilizer(preset.stabilizer);
    setBrushColor(preset.inkColor);
    setSelectedTool('pencil');
    setQuickBrushCat('Anime y Caricatura');
    onUpdateProject({
      ...project,
      fps: preset.fps,
      paperColor: preset.paperColor,
      stylePresetId: preset.id,
      updatedAt: Date.now(),
    });
    showToastMsg(`Estilo "${preset.name}" activado · ${preset.fps} FPS`);
  };

  const handleDeleteFrame = () => {
    if (project.frames.length <= 1) return;
    const nextFrames = project.frames.filter((_, idx) => idx !== currentFrameIndex);
    commitFrames(nextFrames);
    setCurrentFrameIndex(Math.max(0, currentFrameIndex - 1));
  };

  const handleClearFrame = () => {
    const nextFrames = project.frames.map((f, idx) =>
      idx === currentFrameIndex ? { ...f, elements: [] } : f
    );
    commitFrames(nextFrames);
    setSelection(null);
    setFloatingPasteId(null);
    setBones([]);
    setPuppetMesh(null);
    showToastMsg('Fotograma limpiado');
  };

  // Layer operations
  const handleAddLayer = () => {
    const newLayerId = `layer-${Date.now()}`;
    const nextLayers = [
      ...project.layers,
      { id: newLayerId, name: `Capa ${project.layers.length + 1}`, visible: true, opacity: 1 },
    ];
    onUpdateProject({ ...project, layers: nextLayers, updatedAt: Date.now() });
    setActiveLayerId(newLayerId);
  };

  const handleDeleteLayer = (id: string) => {
    if (project.layers.length <= 1) return;
    const nextLayers = project.layers.filter((l) => l.id !== id);
    const nextFrames = project.frames.map((f) => ({
      ...f,
      elements: f.elements.filter((el) => el.layerId !== id),
    }));
    onUpdateProject({ ...project, layers: nextLayers, frames: nextFrames, updatedAt: Date.now() });
    if (activeLayerId === id) {
      setActiveLayerId(nextLayers[nextLayers.length - 1].id);
    }
  };

  const handleToggleLayerVisible = (id: string) => {
    const nextLayers = project.layers.map((l) =>
      l.id === id ? { ...l, visible: !l.visible } : l
    );
    onUpdateProject({ ...project, layers: nextLayers, updatedAt: Date.now() });
  };

  const handleChangeLayerOpacity = (id: string, opacity: number) => {
    const nextLayers = project.layers.map((l) =>
      l.id === id ? { ...l, opacity } : l
    );
    onUpdateProject({ ...project, layers: nextLayers, updatedAt: Date.now() });
  };

  // Copy / Paste / Cut
  const handleCopy = () => {
    const copied = copyFromActiveLayer(project, currentFrameIndex, activeLayerId, selection);
    if (!copied) {
      showToastMsg('No hay contenido en la capa actual para copiar');
      return;
    }
    setClipboard(copied);
    showToastMsg(selection ? 'Selección copiada' : 'Capa copiada al portapapeles');
  };

  const handlePaste = () => {
    if (!clipboard) {
      showToastMsg('El portapapeles está vacío');
      return;
    }
    const id = `paste-${Date.now()}`;
    const offset = 24;
    const pastedEl: CanvasElement = {
      id,
      layerId: activeLayerId,
      type: 'bitmap',
      x: Math.min(project.width - clipboard.width, clipboard.x + offset),
      y: Math.min(project.height - clipboard.height, clipboard.y + offset),
      width: clipboard.width,
      height: clipboard.height,
      dataUrl: clipboard.dataUrl,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    };

    const nextFrames = project.frames.map((f, idx) =>
      idx === currentFrameIndex ? { ...f, elements: [...f.elements, pastedEl] } : f
    );
    commitFrames(nextFrames);
    setSelection(null);
    setFloatingPasteId(id);
    setPasteScale(1);
    setPasteOpacity(1);
    pasteBaseSizeRef.current = { width: clipboard.width, height: clipboard.height };
    showToastMsg('Pegado: arrastra para mover');
  };

  const handleCutSelection = () => {
    if (!selection) return;
    const eraseEl = createEraseMaskElement(activeLayerId, selection);
    const nextFrames = project.frames.map((f, idx) =>
      idx === currentFrameIndex ? { ...f, elements: [...f.elements, eraseEl] } : f
    );
    commitFrames(nextFrames);
    setSelection(null);
    showToastMsg('Selección borrada');
  };

  // Materials Library actions
  const handleSaveMaterial = (name: string, category: MaterialCategory): boolean => {
    const captured = copyFromActiveLayer(project, currentFrameIndex, activeLayerId, selection);
    if (!captured) {
      showToastMsg('No hay trazos o selección en la capa actual');
      return false;
    }
    const item: MaterialItem = {
      id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name || `${category} ${materials.length + 1}`,
      category,
      dataUrl: captured.dataUrl,
      width: captured.width,
      height: captured.height,
      createdAt: Date.now(),
    };
    setMaterials((prev) => [item, ...prev]);
    showToastMsg(`Guardado en ${category}`);
    return true;
  };

  const handleInsertMaterial = (item: MaterialItem) => {
    const id = `mat-el-${Date.now()}`;
    const maxDim = Math.min(project.width, project.height) * 0.45;
    const fitScale =
      item.width > maxDim || item.height > maxDim
        ? Math.min(maxDim / item.width, maxDim / item.height)
        : 1;
    const w = Math.round(item.width * fitScale);
    const h = Math.round(item.height * fitScale);

    const matEl: CanvasElement = {
      id,
      layerId: activeLayerId,
      type: 'bitmap',
      x: Math.round((project.width - w) / 2),
      y: Math.round((project.height - h) / 2),
      width: w,
      height: h,
      dataUrl: item.dataUrl,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    };

    const nextFrames = project.frames.map((f, idx) =>
      idx === currentFrameIndex ? { ...f, elements: [...f.elements, matEl] } : f
    );
    commitFrames(nextFrames);
    setSelection(null);
    setFloatingPasteId(id);
    setPasteScale(1);
    setPasteOpacity(1);
    pasteBaseSizeRef.current = { width: w, height: h };
    showToastMsg(`${item.name} insertado: arrastra para mover`);
  };

  const handleImportImageToCanvas = (
    dataUrl: string,
    name: string,
    opts: { createNewLayer: boolean; opacity: number; scale: number; fitMode: 'fit' | 'original' }
  ) => {
    const img = new Image();
    img.onload = () => {
      const natW = Math.max(1, img.naturalWidth || 400);
      const natH = Math.max(1, img.naturalHeight || 400);
      const off = document.createElement('canvas');
      off.width = natW;
      off.height = natH;
      const octx = off.getContext('2d');
      if (octx) octx.drawImage(img, 0, 0);
      registerBitmapCanvas(dataUrl, off);
      setBitmapTick((t) => t + 1);

      let baseW = natW;
      let baseH = natH;
      if (opts.fitMode === 'fit') {
        const fitFactor = Math.min(
          (project.width * 0.82) / natW,
          (project.height * 0.82) / natH,
          2.5
        );
        baseW = Math.max(24, Math.round(natW * fitFactor));
        baseH = Math.max(24, Math.round(natH * fitFactor));
      }

      const initScale = Math.max(0.1, Math.min(3.5, opts.scale));
      const w = Math.max(12, Math.round(baseW * initScale));
      const h = Math.max(12, Math.round(baseH * initScale));

      let targetLayerId = activeLayerId;
      let nextLayers = project.layers;
      if (opts.createNewLayer) {
        const layerId = `layer-img-${Date.now()}`;
        const cleanName = (name || 'Imagen').slice(0, 20);
        nextLayers = [
          ...project.layers,
          { id: layerId, name: `Img: ${cleanName}`, visible: true, opacity: 1 },
        ];
        targetLayerId = layerId;
        setActiveLayerId(layerId);
      }

      const id = `img-el-${Date.now()}`;
      const imgEl: CanvasElement = {
        id,
        layerId: targetLayerId,
        type: 'bitmap',
        x: Math.round((project.width - w) / 2),
        y: Math.round((project.height - h) / 2),
        width: w,
        height: h,
        dataUrl,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: Math.max(0.1, Math.min(1, opts.opacity)),
      };

      const nextFrames = project.frames.map((f, idx) =>
        idx === currentFrameIndex ? { ...f, elements: [...f.elements, imgEl] } : f
      );
      onUpdateProject({
        ...project,
        layers: nextLayers,
        frames: nextFrames,
        updatedAt: Date.now(),
      });
      setHistory((prev) => [...prev.slice(0, historyIndex + 1), nextFrames]);
      setHistoryIndex((idx) => idx + 1);
      setSelection(null);
      setFloatingPasteId(id);
      setPasteScale(initScale);
      setPasteOpacity(opts.opacity);
      pasteBaseSizeRef.current = { width: baseW, height: baseH };
      showToastMsg('Imagen importada al lienzo: arrastra o ajusta escala y opacidad');
    };
    img.src = dataUrl;
  };

  const handleStamp3DPoseTo2DLayer = (
    dataUrl: string,
    label: string,
    createNewLayer: boolean
  ) => {
    handleImportImageToCanvas(dataUrl, `3D-${label}`, {
      createNewLayer,
      opacity: 0.65,
      scale: 1,
      fitMode: 'fit',
    });
  };

  const handleStamp3DMotionSequenceTo2D = (framesDataUrls: string[], label: string) => {
    if (framesDataUrls.length === 0) return;

    const loadBitmap = (url: string) =>
      new Promise<{ url: string; w: number; h: number }>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const natW = Math.max(1, img.naturalWidth || 400);
          const natH = Math.max(1, img.naturalHeight || 400);
          const off = document.createElement('canvas');
          off.width = natW;
          off.height = natH;
          const octx = off.getContext('2d');
          if (octx) octx.drawImage(img, 0, 0);
          registerBitmapCanvas(url, off);
          resolve({ url, w: natW, h: natH });
        };
        img.src = url;
      });

    Promise.all(framesDataUrls.map(loadBitmap)).then((loaded) => {
      setBitmapTick((t) => t + 1);
      const refLayerId = `layer-3d-${Date.now()}`;
      const cleanName = (label || 'Ref3D').slice(0, 14);
      const nextLayers = [
        ...project.layers,
        { id: refLayerId, name: `3D: ${cleanName}`, visible: true, opacity: 0.55 },
      ];
      setActiveLayerId(refLayerId);

      const totalNeeded = currentFrameIndex + loaded.length;
      const workingFrames: Frame[] = [...project.frames];
      while (workingFrames.length < totalNeeded) {
        workingFrames.push({
          id: `f-${Date.now()}-${workingFrames.length}`,
          elements: [],
        });
      }

      const nextFrames = workingFrames.map((f, idx) => {
        const rel = idx - currentFrameIndex;
        if (rel < 0 || rel >= loaded.length) return f;
        const item = loaded[rel];
        const fitFactor = Math.min(
          (project.width * 0.84) / item.w,
          (project.height * 0.84) / item.h,
          2.5
        );
        const w = Math.max(24, Math.round(item.w * fitFactor));
        const h = Math.max(24, Math.round(item.h * fitFactor));
        const el: CanvasElement = {
          id: `ref3d-${Date.now()}-${rel}`,
          layerId: refLayerId,
          type: 'bitmap',
          x: Math.round((project.width - w) / 2),
          y: Math.round((project.height - h) / 2),
          width: w,
          height: h,
          dataUrl: item.url,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
        };
        return { ...f, elements: [...f.elements, el] };
      });

      onUpdateProject({
        ...project,
        layers: nextLayers,
        frames: nextFrames,
        updatedAt: Date.now(),
      });
      setHistory((prev) => [...prev.slice(0, historyIndex + 1), nextFrames]);
      setHistoryIndex((idx) => idx + 1);
      showToastMsg(`${loaded.length} poses 3D transferidas a fotogramas 2D`);
    });
  };

  const handleApply3DPoseTo2DPuppet = (bones2D: BoneNode[]) => {
    const mesh = captureLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
    if (!mesh) {
      showToastMsg('Dibuja primero un personaje en la capa 2D para aplicarle el esqueleto 3D');
      return;
    }
    setPuppetMesh(mesh);
    setBones(bones2D);
    setBoneMode('animate');
    setSelectedBoneId(bones2D[0]?.id || null);
    setSelectedTool('bone-puppet');
    setStudio3DOpen(false);
    showToastMsg('Esqueleto 3D sincronizado con Bone Puppet 2D');
  };

  const handleRequestDetect2DPose = (): BoneNode[] | null => {
    const detected = detectDrawnBody(project, currentFrameIndex, activeLayerId);
    return detected ? detected.restBones : null;
  };

  const handleDeleteMaterial = (id: string) => {
    setMaterials((prev) => prev.filter((m) => m.id !== id));
    showToastMsg('Material eliminado');
  };

  const handleScaleFloatingPaste = (nextScale: number) => {
    if (!floatingPasteId || !pasteBaseSizeRef.current) return;
    setPasteScale(nextScale);
    const base = pasteBaseSizeRef.current;
    const newW = Math.max(12, Math.round(base.width * nextScale));
    const newH = Math.max(12, Math.round(base.height * nextScale));

    const nextFrames = project.frames.map((f, idx) =>
      idx === currentFrameIndex
        ? {
            ...f,
            elements: f.elements.map((el) => {
              if (el.id !== floatingPasteId) return el;
              const cx = el.x + (el.width ?? newW) / 2;
              const cy = el.y + (el.height ?? newH) / 2;
              return {
                ...el,
                x: Math.round(cx - newW / 2),
                y: Math.round(cy - newH / 2),
                width: newW,
                height: newH,
              };
            }),
          }
        : f
    );
    onUpdateProject({ ...project, frames: nextFrames, updatedAt: Date.now() });
  };

  const handleOpacityFloatingPaste = (nextOpacity: number) => {
    if (!floatingPasteId) return;
    setPasteOpacity(nextOpacity);
    const nextFrames = project.frames.map((f, idx) =>
      idx === currentFrameIndex
        ? {
            ...f,
            elements: f.elements.map((el) =>
              el.id === floatingPasteId ? { ...el, opacity: nextOpacity } : el
            ),
          }
        : f
    );
    onUpdateProject({ ...project, frames: nextFrames, updatedAt: Date.now() });
  };

  // Transform Tool Actions
  const activateTransformTool = (mode: TransformMode = 'free') => {
    const session = createTransformSession(
      project,
      currentFrameIndex,
      activeLayerId,
      selection,
      mode
    );
    setSelectedTool('transform');
    setFloatingPasteId(null);
    if (!session) {
      setTransformSession(null);
      showToastMsg('Dibuja o selecciona algo primero para transformar');
      return;
    }
    setTransformSession(session);
  };

  const handleChangeTransformMode = (mode: TransformMode) => {
    if (!transformSession) {
      activateTransformTool(mode);
      return;
    }
    setTransformSession((prev) => (prev ? { ...prev, mode } : null));
  };

  const handleResetTransform = () => {
    if (!transformSession) return;
    setTransformSession((prev) =>
      prev
        ? {
            ...prev,
            corners: createInitialQuad(prev.sourceBounds),
            warpPoints: createInitialWarpPoints(prev.sourceBounds),
          }
        : null
    );
  };

  const handleApplyTransform = () => {
    if (!transformSession) return;
    const { dataUrl } = bakeTransformSession(project, transformSession);
    const bakedEl: CanvasElement = {
      id: `trans-${Date.now()}`,
      layerId: transformSession.layerId,
      type: 'bitmap',
      x: 0,
      y: 0,
      width: project.width,
      height: project.height,
      dataUrl,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    };

    const nextFrames = project.frames.map((f, idx) => {
      if (idx !== currentFrameIndex) return f;
      if (transformSession.hadSelection && transformSession.selection) {
        return {
          ...f,
          elements: [
            ...f.elements,
            createEraseMaskElement(transformSession.layerId, transformSession.selection),
            bakedEl,
          ],
        };
      }
      return {
        ...f,
        elements: [
          ...f.elements.filter((el) => el.layerId !== transformSession.layerId),
          bakedEl,
        ],
      };
    });

    commitFrames(nextFrames);
    setTransformSession(null);
    setSelection(null);
    setSelectedTool('pencil');
    showToastMsg('Transformación aplicada');
  };

  // Mesh Deformation Tool Actions (Deformación de Malla N×N)
  const activateMeshWarpTool = (gridSize: MeshGridSize = 4) => {
    const session = createMeshWarpSession(
      project,
      currentFrameIndex,
      activeLayerId,
      selection,
      gridSize
    );
    setFloatingPasteId(null);
    if (!session) {
      setMeshWarpSession(null);
      setSelectedTool('pencil');
      showToastMsg('Dibuja o selecciona algo primero para deformar con malla');
      return;
    }
    setMeshWarpSession(session);
    setSelectedTool('mesh-warp');
  };

  const handleChangeMeshGridSize = (nextSize: MeshGridSize) => {
    if (!meshWarpSession) {
      activateMeshWarpTool(nextSize);
      return;
    }
    setMeshWarpSession((prev) => (prev ? resizeMeshWarpSession(prev, nextSize) : null));
  };

  const handleChangeMeshMode = (mode: MeshWarpMode) => {
    setMeshWarpSession((prev) => (prev ? { ...prev, interactionMode: mode } : null));
  };

  const handleResetMeshWarp = () => {
    setMeshWarpSession((prev) =>
      prev
        ? {
            ...prev,
            points: createInitialMeshPoints(prev.sourceBounds, prev.gridSize),
          }
        : null
    );
  };

  const handleApplyMeshWarp = () => {
    if (!meshWarpSession) return;
    const { dataUrl } = bakeMeshWarpSession(project, meshWarpSession);
    const bakedEl: CanvasElement = {
      id: `meshwarp-${Date.now()}`,
      layerId: meshWarpSession.layerId,
      type: 'bitmap',
      x: 0,
      y: 0,
      width: project.width,
      height: project.height,
      dataUrl,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    };

    const nextFrames = project.frames.map((f, idx) => {
      if (idx !== currentFrameIndex) return f;
      if (meshWarpSession.hadSelection && meshWarpSession.selection) {
        return {
          ...f,
          elements: [
            ...f.elements,
            createEraseMaskElement(meshWarpSession.layerId, meshWarpSession.selection),
            bakedEl,
          ],
        };
      }
      return {
        ...f,
        elements: [
          ...f.elements.filter((el) => el.layerId !== meshWarpSession.layerId),
          bakedEl,
        ],
      };
    });

    commitFrames(nextFrames);
    setMeshWarpSession(null);
    setSelection(null);
    setSelectedTool('pencil');
    showToastMsg('Deformación de malla aplicada');
  };

  // Body / Stickman Detection & Programmed Motion Presets (Cuerpo Auto)
  const activateBodyMotionTool = () => {
    setFloatingPasteId(null);
    setSelection(null);
    const detected = detectDrawnBody(project, currentFrameIndex, activeLayerId);
    if (!detected) {
      setBodyRig(null);
      setSelectedTool('pencil');
      showToastMsg('Dibuja primero un cuerpo o stickman para detectar su pose');
      return;
    }
    const presetMeta = BODY_MOTION_PRESETS.find((p) => p.id === bodyPreset);
    setBodyRig(detected);
    setBodyFrameCount(presetMeta?.defaultFrames || 8);
    setBodyEditJointsMode(false);
    setBodyShowBones(true);
    setBodyPreviewPlaying(!isDrawingOnly);
    setBodyPreviewPhase(0.28);
    setSelectedTool('body-motion');
    showToastMsg(detected.summary);
  };

  const handleSelectBodyPreset = (presetId: BodyPresetId) => {
    const info = BODY_MOTION_PRESETS.find((p) => p.id === presetId);
    setBodyPreset(presetId);
    if (info) setBodyFrameCount(info.defaultFrames);
    setBodyEditJointsMode(false);
    setBodyPreviewPlaying(!isDrawingOnly);
    setBodyPreviewPhase(0.35);
  };

  const handleApplyBodyMotion = (animateSequence: boolean) => {
    if (!bodyRig) return;
    const layerId = bodyRig.mesh.layerId;
    const presetMeta = BODY_MOTION_PRESETS.find((p) => p.id === bodyPreset);

    if (!animateSequence || isDrawingOnly) {
      const { dataUrl, canvas } = bakePuppetToCanvas(
        project,
        bodyRig.mesh,
        bodyPosedBones,
        14,
        2.5
      );
      registerBitmapCanvas(dataUrl, canvas);
      const bakedEl: CanvasElement = {
        id: `bodypose-${Date.now()}`,
        layerId,
        type: 'bitmap',
        x: 0,
        y: 0,
        width: project.width,
        height: project.height,
        dataUrl,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
      };
      const nextFrames = project.frames.map((f, idx) =>
        idx === currentFrameIndex
          ? { ...f, elements: [...f.elements.filter((e) => e.layerId !== layerId), bakedEl] }
          : f
      );
      commitFrames(nextFrames);
      setBodyRig(null);
      setSelectedTool('pencil');
      showToastMsg(`Pose "${presetMeta?.label || bodyPreset}" aplicada`);
      return;
    }

    const totalNeeded = currentFrameIndex + bodyFrameCount;
    const workingFrames: Frame[] = [...project.frames];
    while (workingFrames.length < totalNeeded) {
      workingFrames.push({
        id: `f-${Date.now()}-${workingFrames.length}`,
        elements: [],
      });
    }

    const isOneShot =
      bodyPreset === 'punch' ||
      bodyPreset === 'crouch' ||
      bodyPreset === 'jump' ||
      bodyPreset === 'kick';

    for (let i = 0; i < bodyFrameCount; i++) {
      const phase =
        isOneShot && bodyFrameCount > 1
          ? i / (bodyFrameCount - 1)
          : i / Math.max(1, bodyFrameCount);
      const posed = evaluateBodyPresetPose(
        bodyRig.restBones,
        bodyRig.bodyHeight,
        bodyPreset,
        phase,
        bodyDirection,
        bodyIntensity
      );
      const { dataUrl, canvas } = bakePuppetToCanvas(project, bodyRig.mesh, posed, 14, 2.5);
      registerBitmapCanvas(dataUrl, canvas);

      const bakedEl: CanvasElement = {
        id: `bodyanim-${Date.now()}-${i}`,
        layerId,
        type: 'bitmap',
        x: 0,
        y: 0,
        width: project.width,
        height: project.height,
        dataUrl,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
      };

      const targetIdx = currentFrameIndex + i;
      const existing = workingFrames[targetIdx];
      workingFrames[targetIdx] = {
        ...existing,
        elements: [
          ...existing.elements.filter((el) => el.layerId !== layerId),
          bakedEl,
        ],
      };
    }

    commitFrames(workingFrames);
    setBodyRig(null);
    setSelectedTool('pencil');
    showToastMsg(`Animación "${presetMeta?.label || bodyPreset}" aplicada en ${bodyFrameCount} fotogramas`);
  };

  // Automatic Motion Path Tool Actions
  const activateMotionPathTool = (
    initialShape: MotionPathShape = 'line',
    initialMode: MotionPathMode = 'move'
  ) => {
    if (isDrawingOnly) {
      showToastMsg('Mov. Auto solo está disponible en modo Animación 2D');
      return;
    }
    setSelectedTool('motion-path');
    setFloatingPasteId(null);
    const captured = captureLayerArtwork(project, currentFrameIndex, activeLayerId, selection);
    if (!captured) {
      setMotionPath(null);
      showToastMsg('Dibuja primero en la capa (ej. una nube o capa) para animar');
      return;
    }
    const center = {
      x: captured.bounds.x + captured.bounds.width / 2,
      y: captured.bounds.y + captured.bounds.height / 2,
    };
    const offset = Math.max(130, Math.round(project.width * 0.24));
    const end = {
      x: Math.min(project.width - 44, center.x + offset),
      y: center.y,
    };
    setMotionPath({
      motionMode: initialMode,
      shape: initialShape,
      start: center,
      end,
      controlPoints:
        initialShape === 'curve'
          ? [{ x: (center.x + end.x) / 2, y: Math.max(48, center.y - 95) }]
          : [],
      steps: 10,
      easing: 'linear',
      frameOverrides: {},
      selectedFrameSlot: null,
      artwork: {
        canvas: captured.canvas,
        center,
        bounds: captured.bounds,
        layerId: captured.layerId,
        hadSelection: captured.hadSelection,
        selection,
      },
    });
    showToastMsg('Arrastra puntos o los frames numerados de la trayectoria');
  };

  const handleChangeMotionShape = (nextShape: MotionPathShape) => {
    setMotionPath((prev) => {
      if (!prev) return null;
      const start = prev.artwork ? prev.artwork.center : prev.start;
      let end = prev.end;
      let controlPoints = prev.controlPoints;

      if (nextShape === 'curve') {
        if (Math.hypot(end.x - start.x, end.y - start.y) < 40) {
          end = {
            x: Math.min(project.width - 44, start.x + Math.max(140, Math.round(project.width * 0.24))),
            y: start.y,
          };
        }
        if (controlPoints.length === 0) {
          const midX = (start.x + end.x) / 2;
          const midY = (start.y + end.y) / 2;
          controlPoints = [{ x: midX, y: Math.max(48, midY - 95) }];
        }
      } else if (nextShape === 'circle') {
        const minR = Math.max(100, Math.round(Math.min(project.width, project.height) * 0.16));
        if (Math.hypot(end.x - start.x, end.y - start.y) < 55) {
          end = {
            x: start.x,
            y: Math.min(project.height - 50, start.y + minR),
          };
        }
      } else if (nextShape === 'square') {
        const side = Math.max(120, Math.round(Math.min(project.width, project.height) * 0.22));
        if (Math.abs(end.x - start.x) < 40 || Math.abs(end.y - start.y) < 40) {
          end = {
            x: Math.min(project.width - 40, start.x + side),
            y: Math.min(project.height - 40, start.y + side),
          };
        }
      } else {
        const span = Math.max(150, Math.round(Math.min(project.width, project.height) * 0.26));
        if (Math.hypot(end.x - start.x, end.y - start.y) < 60) {
          end = {
            x: Math.min(project.width - 44, start.x + span),
            y: start.y,
          };
        }
      }

      return {
        ...prev,
        shape: nextShape,
        start,
        end,
        controlPoints,
        frameOverrides: {},
        selectedFrameSlot: null,
      };
    });
  };

  const handleAddCurveControlPoint = () => {
    setMotionPath((prev) => {
      if (!prev || prev.shape !== 'curve' || prev.controlPoints.length >= 5) return prev;
      const last = prev.controlPoints.length > 0 ? prev.controlPoints[prev.controlPoints.length - 1] : prev.start;
      const newPt = {
        x: (last.x + prev.end.x) / 2,
        y: Math.max(40, Math.min(project.height - 40, (last.y + prev.end.y) / 2 + (prev.controlPoints.length % 2 === 0 ? 75 : -75))),
      };
      return { ...prev, controlPoints: [...prev.controlPoints, newPt] };
    });
  };

  const handleRemoveCurveControlPoint = () => {
    setMotionPath((prev) => {
      if (!prev || prev.shape !== 'curve' || prev.controlPoints.length <= 1) return prev;
      return { ...prev, controlPoints: prev.controlPoints.slice(0, -1) };
    });
  };

  const handleGenerateMotionFrames = () => {
    if (!motionPath || !motionPath.artwork) {
      showToastMsg('No hay dibujo detectado para animar');
      return;
    }
    const {
      motionMode,
      shape,
      start,
      end,
      controlPoints,
      steps,
      easing,
      frameOverrides,
      artwork,
    } = motionPath;
    const baseDataUrl = artwork.canvas.toDataURL('image/png');
    registerBitmapCanvas(baseDataUrl, artwork.canvas);

    const baseFrame = project.frames[currentFrameIndex];
    if (!baseFrame) return;

    const baseOtherLayers = baseFrame.elements.filter((el) => el.layerId !== artwork.layerId);
    const baseTargetStatic =
      artwork.hadSelection && artwork.selection
        ? [
            ...baseFrame.elements.filter((el) => el.layerId === artwork.layerId),
            createEraseMaskElement(artwork.layerId, artwork.selection),
          ]
        : [];

    const nextFrames = [...project.frames];
    const isClosed = isMotionShapeClosed(shape);
    const positions = getMotionFramePositions(
      shape,
      start,
      end,
      controlPoints,
      steps,
      easing,
      frameOverrides
    );

    for (let i = 0; i < steps; i++) {
      let movingEl: CanvasElement;

      if (motionMode === 'cloth') {
        const phase = (i / Math.max(1, steps)) * Math.PI * 2;
        const rawT = isClosed ? (steps > 1 ? i / steps : 0) : steps > 1 ? i / (steps - 1) : 1;
        const easedT = easing === 'smooth' ? rawT * rawT * (3 - 2 * rawT) : rawT;
        const basePos = sampleMotionPositionAtT(shape, start, end, controlPoints, easedT);
        const customPos = positions[i] || basePos;
        const extraOffset = {
          x: customPos.x - basePos.x,
          y: customPos.y - basePos.y,
        };
        const baked = bakeClothWaveFrame(
          project,
          artwork.canvas,
          artwork.bounds,
          shape,
          start,
          end,
          controlPoints,
          phase,
          extraOffset
        );
        movingEl = {
          id: `cloth-${Date.now()}-${i}`,
          layerId: artwork.layerId,
          type: 'bitmap',
          x: 0,
          y: 0,
          width: project.width,
          height: project.height,
          dataUrl: baked.dataUrl,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
        };
      } else {
        const pos = positions[i];
        const targetX = Math.round(artwork.bounds.x + (pos.x - artwork.center.x));
        const targetY = Math.round(artwork.bounds.y + (pos.y - artwork.center.y));
        movingEl = {
          id: `motion-${Date.now()}-${i}`,
          layerId: artwork.layerId,
          type: 'bitmap',
          x: targetX,
          y: targetY,
          width: artwork.bounds.width,
          height: artwork.bounds.height,
          dataUrl: baseDataUrl,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
        };
      }

      const targetIdx = currentFrameIndex + i;
      if (targetIdx < nextFrames.length) {
        const existingOther = nextFrames[targetIdx].elements.filter(
          (el) => el.layerId !== artwork.layerId
        );
        const staticPart: CanvasElement[] = JSON.parse(
          JSON.stringify(
            existingOther.length > 0 ? existingOther : baseOtherLayers
          )
        );
        const targetStaticCopy: CanvasElement[] = JSON.parse(JSON.stringify(baseTargetStatic));
        nextFrames[targetIdx] = {
          ...nextFrames[targetIdx],
          elements: [...staticPart, ...targetStaticCopy, movingEl],
        };
      } else {
        const clonedOther: CanvasElement[] = JSON.parse(JSON.stringify(baseOtherLayers));
        const targetStaticCopy: CanvasElement[] = JSON.parse(JSON.stringify(baseTargetStatic));
        nextFrames.push({
          id: `f-auto-${Date.now()}-${i}`,
          elements: [...clonedOther, ...targetStaticCopy, movingEl],
        });
      }
    }

    commitFrames(nextFrames);
    setMotionPath(null);
    setSelection(null);
    setSelectedTool('pencil');
    setIsPlaying(true);
    showToastMsg(
      motionMode === 'cloth'
        ? `Onda de capa/bandera generada (${steps} fotogramas)`
        : `Movimiento automático generado (${steps} fotogramas)`
    );
  };

  const resolveTargetFrameIndices = (
    mode: FrameScopeMode,
    count: number,
    custom: number[]
  ): number[] => {
    if (isDrawingOnly || project.frames.length <= 1 || mode === 'current') {
      return [currentFrameIndex];
    }
    if (mode === 'all') {
      return project.frames.map((_, idx) => idx);
    }
    if (mode === 'count') {
      const endIdx = Math.min(project.frames.length, currentFrameIndex + Math.max(1, count));
      const out: number[] = [];
      for (let i = currentFrameIndex; i < endIdx; i++) out.push(i);
      return out;
    }
    const valid = Array.from(
      new Set(custom.filter((idx) => idx >= 0 && idx < project.frames.length))
    ).sort((a, b) => a - b);
    return valid.length > 0 ? valid : [currentFrameIndex];
  };

  // Smart Lighting & Shading Tool Actions (Foquito)
  const activateSmartLightTool = () => {
    setSelectedTool('smart-light');
    setFloatingPasteId(null);
    setLightScopeMode('current');
    setLightScopeCount(Math.min(3, Math.max(1, project.frames.length - currentFrameIndex)));
    setLightCustomFrames([currentFrameIndex]);
    setLightScopeOpen(false);
    const session = createSmartLightSession(project, currentFrameIndex, activeLayerId, selection);
    if (!session) {
      setSmartLightSession(null);
      showToastMsg('Dibuja o rellena primero en la capa para iluminarla');
      return;
    }
    setSmartLightSession(session);
    setSmartLightTick((t) => t + 1);
    showToastMsg('Arrastra el foquito para iluminar y sombrear tu dibujo');
  };

  const updateSmartLightSession = (updater: (prev: SmartLightSession) => SmartLightSession) => {
    setSmartLightSession((prev) => {
      if (!prev) return null;
      const next = updater(prev);
      renderSmartLightPreview(next);
      return next;
    });
    setSmartLightTick((t) => t + 1);
  };

  const handleApplySmartLight = () => {
    if (!smartLightSession) return;
    const { layerId, hadSelection, selection: sel } = smartLightSession.analysis;
    const targetIndices = new Set(
      resolveTargetFrameIndices(lightScopeMode, lightScopeCount, lightCustomFrames)
    );
    let appliedCount = 0;

    const nextFrames = project.frames.map((frame, idx) => {
      if (!targetIndices.has(idx)) return frame;

      let litData: {
        dataUrl: string;
        bounds: { x: number; y: number; width: number; height: number };
        hadSelection: boolean;
        selection: SelectionState | null;
      } | null = null;

      if (idx === currentFrameIndex) {
        const baked = bakeSmartLightSession(smartLightSession);
        litData = {
          dataUrl: baked.dataUrl,
          bounds: smartLightSession.analysis.bounds,
          hadSelection,
          selection: sel,
        };
      } else {
        const bakedOther = applySmartLightToFrame(
          project,
          idx,
          layerId,
          null,
          smartLightSession.lights,
          smartLightSession.mode,
          smartLightSession.shadowDepth
        );
        if (bakedOther) {
          litData = {
            dataUrl: bakedOther.dataUrl,
            bounds: bakedOther.bounds,
            hadSelection: bakedOther.hadSelection,
            selection: bakedOther.selection,
          };
        }
      }

      if (!litData) return frame;
      appliedCount++;

      const litElement: CanvasElement = {
        id: `lit-${Date.now()}-${idx}`,
        layerId,
        type: 'bitmap',
        x: litData.bounds.x,
        y: litData.bounds.y,
        width: litData.bounds.width,
        height: litData.bounds.height,
        dataUrl: litData.dataUrl,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
      };

      const otherLayerEls = frame.elements.filter((el) => el.layerId !== layerId);
      if (litData.hadSelection && litData.selection) {
        const sameLayerEls = frame.elements.filter((el) => el.layerId === layerId);
        return {
          ...frame,
          elements: [
            ...otherLayerEls,
            ...sameLayerEls,
            createEraseMaskElement(layerId, litData.selection),
            litElement,
          ],
        };
      }
      return {
        ...frame,
        elements: [...otherLayerEls, litElement],
      };
    });

    if (appliedCount > 0) {
      commitFrames(nextFrames);
    }
    setSmartLightSession(null);
    setLightScopeOpen(false);
    setSelection(null);
    setSelectedTool('pencil');
    showToastMsg(
      appliedCount > 1
        ? `Iluminación aplicada en ${appliedCount} fotogramas`
        : 'Iluminación y sombreado aplicados'
    );
  };

  // Layer Effects Panel Actions
  const activateEffectsTool = () => {
    setFloatingPasteId(null);
    const session = createEffectsSession(project, currentFrameIndex, activeLayerId, selection);
    if (!session) {
      setEffectsSession(null);
      setSelectedTool('pencil');
      showToastMsg('Dibuja primero en la capa para aplicar efectos');
      return;
    }
    setFxScopeMode('current');
    setFxScopeCount(Math.min(3, Math.max(1, project.frames.length - currentFrameIndex)));
    setFxCustomFrames([currentFrameIndex]);
    setEffectsSession(session);
    setEffectsTick((t) => t + 1);
    setSelectedTool('effects');
  };

  const handleChangeEffectsConfig = (nextConfig: LayerEffectsConfig) => {
    setEffectsSession((prev) => {
      if (!prev) return null;
      const next: EffectsSession = { ...prev, config: nextConfig };
      renderEffectsPreview(next);
      return next;
    });
    setEffectsTick((t) => t + 1);
  };

  const handleApplyEffects = () => {
    if (!effectsSession) return;
    const { layerId, hadSelection, selection: sel, config } = effectsSession;
    const targetIndices = new Set(
      resolveTargetFrameIndices(fxScopeMode, fxScopeCount, fxCustomFrames)
    );
    let appliedCount = 0;

    const nextFrames = project.frames.map((frame, idx) => {
      if (!targetIndices.has(idx)) return frame;

      let bakedData: {
        dataUrl: string;
        paddedBounds: { x: number; y: number; width: number; height: number };
        hadSelection: boolean;
        selection: SelectionState | null;
      } | null = null;

      if (idx === currentFrameIndex) {
        const baked = bakeEffectsSession(effectsSession);
        bakedData = {
          dataUrl: baked.dataUrl,
          paddedBounds: baked.paddedBounds,
          hadSelection,
          selection: sel,
        };
      } else {
        const frameConfig: LayerEffectsConfig = {
          ...config,
          electricAura: config.electricAura?.enabled
            ? { ...config.electricAura, seed: config.electricAura.seed + idx * 17 }
            : config.electricAura,
          fireAura: config.fireAura?.enabled
            ? { ...config.fireAura, seed: config.fireAura.seed + idx * 19 }
            : config.fireAura,
          glitchScan: config.glitchScan?.enabled
            ? { ...config.glitchScan, seed: config.glitchScan.seed + idx * 13 }
            : config.glitchScan,
          crtRetro: config.crtRetro?.enabled
            ? { ...config.crtRetro, seed: config.crtRetro.seed + idx * 11 }
            : config.crtRetro,
          starSparkle: config.starSparkle?.enabled
            ? { ...config.starSparkle, seed: config.starSparkle.seed + idx * 23 }
            : config.starSparkle,
          frostedGlass: config.frostedGlass?.enabled
            ? { ...config.frostedGlass, seed: config.frostedGlass.seed + idx * 7 }
            : config.frostedGlass,
          waveDistort: config.waveDistort?.enabled
            ? { ...config.waveDistort, phase: (config.waveDistort.phase + idx * 35) % 360 }
            : config.waveDistort,
        };
        const bakedOther = applyEffectsToFrame(project, idx, layerId, null, frameConfig);
        if (bakedOther) {
          bakedData = {
            dataUrl: bakedOther.dataUrl,
            paddedBounds: bakedOther.paddedBounds,
            hadSelection: bakedOther.hadSelection,
            selection: bakedOther.selection,
          };
        }
      }

      if (!bakedData) return frame;
      appliedCount++;

      const fxElement: CanvasElement = {
        id: `fx-${Date.now()}-${idx}`,
        layerId,
        type: 'bitmap',
        x: bakedData.paddedBounds.x,
        y: bakedData.paddedBounds.y,
        width: bakedData.paddedBounds.width,
        height: bakedData.paddedBounds.height,
        dataUrl: bakedData.dataUrl,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
      };

      const otherLayerEls = frame.elements.filter((el) => el.layerId !== layerId);
      if (bakedData.hadSelection && bakedData.selection) {
        const sameLayerEls = frame.elements.filter((el) => el.layerId === layerId);
        return {
          ...frame,
          elements: [
            ...otherLayerEls,
            ...sameLayerEls,
            createEraseMaskElement(layerId, bakedData.selection),
            fxElement,
          ],
        };
      }
      return {
        ...frame,
        elements: [...otherLayerEls, fxElement],
      };
    });

    if (appliedCount > 0) {
      commitFrames(nextFrames);
    }
    setEffectsSession(null);
    setSelection(null);
    setSelectedTool('pencil');
    showToastMsg(
      appliedCount > 1
        ? `Efectos aplicados en ${appliedCount} fotogramas`
        : 'Efectos aplicados a la capa'
    );
  };

  // Auto-Fill Tool Actions (Relleno Automático)
  const runAutoFillAnalysis = (
    sourceIdx: number,
    gapClose: number,
    silent = false
  ): boolean => {
    const session = createAutoFillSession(
      project,
      currentFrameIndex,
      activeLayerId,
      sourceIdx,
      gapClose
    );
    setAutoFillSession(session);
    setAutoFillTick((t) => t + 1);
    if (!session && !silent) {
      showToastMsg(
        'No se detectaron zonas cerradas o relleno previo. Ajusta "Huecos" o revisa el fotograma anterior.'
      );
    }
    return !!session;
  };

  const activateAutoFillTool = () => {
    if (isDrawingOnly) {
      showToastMsg('Relleno Auto solo está disponible en modo Animación 2D');
      return;
    }
    if (project.frames.length < 2) {
      showToastMsg('Crea al menos 2 fotogramas y colorea el anterior primero');
      return;
    }
    const defaultSource = currentFrameIndex > 0 ? currentFrameIndex - 1 : 1;
    setFloatingPasteId(null);
    setSelection(null);
    setAutoFillSourceIdx(defaultSource);
    setSelectedTool('auto-fill');
    runAutoFillAnalysis(defaultSource, autoFillGapClose);
  };

  const handleApplyAutoFill = (cascadeToFollowing = false) => {
    if (!autoFillSession) return;
    const firstBaked = bakeAutoFillSession(autoFillSession, brushOpacity);
    if (!firstBaked) {
      showToastMsg('Activa al menos una zona de color para aplicar');
      return;
    }

    const workingFrames = [...project.frames];
    const targetLayerId = autoFillSession.layerId;
    const currFrame = workingFrames[currentFrameIndex];
    if (currFrame) {
      const otherLayerEls = currFrame.elements.filter((el) => el.layerId !== targetLayerId);
      const sameLayerEls = currFrame.elements.filter((el) => el.layerId === targetLayerId);
      workingFrames[currentFrameIndex] = {
        ...currFrame,
        elements: [...otherLayerEls, firstBaked, ...sameLayerEls],
      };
    }

    let appliedCount = 1;
    if (cascadeToFollowing) {
      for (let fIdx = currentFrameIndex + 1; fIdx < workingFrames.length; fIdx++) {
        const tempProject: Project = { ...project, frames: workingFrames };
        const nextSess = createAutoFillSession(
          tempProject,
          fIdx,
          targetLayerId,
          fIdx - 1,
          autoFillGapClose
        );
        if (!nextSess) continue;
        const nextBaked = bakeAutoFillSession(nextSess, brushOpacity);
        if (!nextBaked) continue;
        const fObj = workingFrames[fIdx];
        const otherLayerEls = fObj.elements.filter((el) => el.layerId !== targetLayerId);
        const sameLayerEls = fObj.elements.filter((el) => el.layerId === targetLayerId);
        workingFrames[fIdx] = {
          ...fObj,
          elements: [...otherLayerEls, nextBaked, ...sameLayerEls],
        };
        appliedCount++;
      }
    }

    commitFrames(workingFrames);
    setAutoFillSession(null);
    setSelectedTool('pencil');
    showToastMsg(
      appliedCount > 1
        ? `Relleno automático aplicado en ${appliedCount} fotogramas`
        : 'Relleno automático aplicado al fotograma'
    );
  };

  useEffect(() => {
    if (selectedTool !== 'auto-fill' || isPlaying || isDrawingOnly) return;
    if (autoFillSession && autoFillSession.targetFrameIndex === currentFrameIndex) return;
    const nextSource =
      currentFrameIndex > 0
        ? currentFrameIndex - 1
        : project.frames.length > 1
        ? 1
        : 0;
    if (nextSource === currentFrameIndex) {
      setAutoFillSession(null);
      return;
    }
    setAutoFillSourceIdx(nextSource);
    runAutoFillAnalysis(nextSource, autoFillGapClose, true);
  }, [currentFrameIndex, selectedTool, isPlaying, isDrawingOnly]);

  const handleApplyLiquify = () => {
    if (!liquifySession) return;
    const baked = bakeLiquifySession(liquifySession);
    const nextFrames = project.frames.map((frame, idx) => {
      if (idx !== currentFrameIndex) return frame;
      const otherEls = frame.elements.filter((el) => el.layerId !== liquifySession.layerId);
      return { ...frame, elements: [...otherEls, baked] };
    });
    commitFrames(nextFrames);
    setLiquifySession(null);
    setLiquifyCursor(null);
    setSelectedTool('pencil');
    showToastMsg('Deformación Licuar aplicada');
  };

  const handleApplyGradient = () => {
    if (!gradientSession) return;
    const baked = bakeGradientSession(gradientSession);
    const nextFrames = project.frames.map((frame, idx) =>
      idx === currentFrameIndex
        ? { ...frame, elements: [...frame.elements, baked] }
        : frame
    );
    commitFrames(nextFrames);
    setGradientSession(null);
    setSelectedTool('pencil');
    showToastMsg('Degradado aplicado en la capa actual');
  };

  const handleApplyInbetween = () => {
    if (project.frames.length < 2) {
      showToastMsg('Necesitas al menos 2 fotogramas para intercalar');
      return;
    }
    const idxA = currentFrameIndex;
    const idxB = Math.max(0, Math.min(project.frames.length - 1, inbetweenTargetIdx));
    if (idxA === idxB) {
      showToastMsg('Elige un fotograma destino diferente');
      return;
    }
    const startIdx = Math.min(idxA, idxB);
    const endIdx = Math.max(idxA, idxB);
    const generated = computeInbetweenFrames(
      project.frames[startIdx],
      project.frames[endIdx],
      inbetweenSteps,
      inbetweenEasing
    );
    const nextFrames = [
      ...project.frames.slice(0, startIdx + 1),
      ...generated,
      ...project.frames.slice(startIdx + 1),
    ];
    commitFrames(nextFrames);
    setCurrentFrameIndex(startIdx + 1);
    setSelectedTool('pencil');
    showToastMsg(`${generated.length} fotogramas intermedios generados`);
  };

  const handleBakeTextBubble = () => {
    const baked = bakeTextToBitmapElement(
      textConfig,
      project.width,
      project.height,
      activeLayerId,
      brushOpacity
    );
    const nextFrames = project.frames.map((frame, idx) =>
      idx === currentFrameIndex
        ? { ...frame, elements: [...frame.elements, baked] }
        : frame
    );
    commitFrames(nextFrames);
    setSelectedTool('pencil');
    showToastMsg('Texto colocado en la capa actual');
  };

  const handleApplySmudge = () => {
    if (!smudgeSession) return;
    const baked = bakeSmudgeSession(smudgeSession);
    const nextFrames = project.frames.map((frame, idx) => {
      if (idx !== currentFrameIndex) return frame;
      const otherEls = frame.elements.filter((el) => el.layerId !== smudgeSession.layerId);
      return { ...frame, elements: [...otherEls, baked] };
    });
    commitFrames(nextFrames);
    setSmudgeSession(null);
    setSmudgeCursor(null);
    setSelectedTool('pencil');
    showToastMsg('Difuminado aplicado en la capa');
  };

  const handleApplyClone = () => {
    if (!cloneSession) return;
    const baked = bakeCloneSession(cloneSession);
    const nextFrames = project.frames.map((frame, idx) => {
      if (idx !== currentFrameIndex) return frame;
      const otherEls = frame.elements.filter((el) => el.layerId !== cloneSession.layerId);
      return { ...frame, elements: [...otherEls, baked] };
    });
    commitFrames(nextFrames);
    setCloneSession(null);
    setCloneCursor(null);
    setSelectedTool('pencil');
    showToastMsg('Clonación aplicada en la capa');
  };

  const handleApplyCrop = () => {
    if (!cropSession) return;
    const nw = Math.max(64, Math.round(cropSession.width));
    const nh = Math.max(64, Math.round(cropSession.height));
    const dx = Math.round(cropSession.x);
    const dy = Math.round(cropSession.y);
    const shiftedFrames = project.frames.map((frame) => ({
      ...frame,
      elements: shiftElementsForCrop(frame.elements, dx, dy),
    }));
    onUpdateProject({
      ...project,
      width: nw,
      height: nh,
      frames: shiftedFrames,
      updatedAt: Date.now(),
    });
    const sliced = history.slice(0, historyIndex + 1);
    const nextHist = [...sliced, shiftedFrames].slice(-40);
    setHistory(nextHist);
    setHistoryIndex(nextHist.length - 1);
    setCropSession(null);
    setSelectedTool('pencil');
    showToastMsg(`Lienzo recortado a ${nw}×${nh} px`);
  };

  const handleStampRulerLine = () => {
    if (!rulerSession) return;
    const lineEl: CanvasElement = {
      id: `ruler-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      layerId: activeLayerId,
      type: 'path',
      x: 0,
      y: 0,
      points: [{ ...rulerSession.start }, { ...rulerSession.end }],
      fill: 'transparent',
      stroke: brushColor,
      strokeWidth: brushSize,
      opacity: brushOpacity,
      brushStyle,
      taperStart,
      taperEnd,
    };
    const nextFrames = project.frames.map((frame, idx) =>
      idx === currentFrameIndex
        ? { ...frame, elements: [...frame.elements, lineEl] }
        : frame
    );
    commitFrames(nextFrames);
    showToastMsg('Línea trazada siguiendo la regla');
  };

  const handleApplyPolyline = () => {
    if (polylinePoints.length < 2) {
      showToastMsg('Coloca al menos 2 puntos para la polilínea');
      return;
    }
    const baseId = `polyL-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const toCommit: CanvasElement[] = [];
    if (polylineClosed && polylineFillClosed && polylinePoints.length >= 3) {
      toCommit.push({
        id: `${baseId}-fill`,
        layerId: activeLayerId,
        type: 'lasso-fill',
        x: 0,
        y: 0,
        points: polylinePoints,
        fill: brushColor,
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: brushOpacity,
      });
    }
    toCommit.push({
      id: `${baseId}-path`,
      layerId: activeLayerId,
      type: 'path',
      x: 0,
      y: 0,
      points: polylineClosed
        ? [...polylinePoints, polylinePoints[0]]
        : polylinePoints,
      fill: 'transparent',
      stroke: brushColor,
      strokeWidth: brushSize,
      opacity: brushOpacity,
      brushStyle: 'mechanical',
      taperStart: 1,
      taperEnd: 1,
    });
    const nextFrames = project.frames.map((frame, idx) =>
      idx === currentFrameIndex
        ? { ...frame, elements: [...frame.elements, ...toCommit] }
        : frame
    );
    commitFrames(nextFrames);
    setPolylinePoints([]);
    showToastMsg('Polilínea aplicada en la capa');
  };

  const handleApplyColorAdjust = () => {
    if (!colorAdjustSession) return;
    const baked = bakeColorAdjustSession(colorAdjustSession);
    const nextFrames = project.frames.map((frame, idx) => {
      if (idx !== currentFrameIndex) return frame;
      const otherEls = frame.elements.filter(
        (el) => el.layerId !== colorAdjustSession.layerId
      );
      return { ...frame, elements: [...otherEls, baked] };
    });
    commitFrames(nextFrames);
    setColorAdjustSession(null);
    setSelectedTool('pencil');
    showToastMsg('Ajuste de color HSL aplicado');
  };

  const handleApplySpeedlines = () => {
    if (!speedlinesSession) return;
    const el = bakeSpeedlinesElement(
      project.width,
      project.height,
      activeLayerId,
      speedlinesSession,
      0
    );
    const nextFrames = project.frames.map((frame, idx) =>
      idx === currentFrameIndex
        ? { ...frame, elements: [...frame.elements, el] }
        : frame
    );
    commitFrames(nextFrames);
    setSpeedlinesSession(null);
    setSelectedTool('pencil');
    showToastMsg('Líneas de acción aplicadas en la capa actual');
  };

  const handleAnimateSpeedlines = (frameCount = 4) => {
    if (!speedlinesSession || isDrawingOnly) return;
    const nextFrames = [...project.frames];
    for (let i = 0; i < frameCount; i++) {
      const targetIdx = currentFrameIndex + i;
      const el = bakeSpeedlinesElement(
        project.width,
        project.height,
        activeLayerId,
        speedlinesSession,
        i * 7
      );
      if (targetIdx < nextFrames.length) {
        nextFrames[targetIdx] = {
          ...nextFrames[targetIdx],
          elements: [...nextFrames[targetIdx].elements, el],
        };
      } else {
        nextFrames.push({
          id: `f-${Date.now()}-sl-${i}`,
          elements: [el],
        });
      }
    }
    commitFrames(nextFrames);
    setSpeedlinesSession(null);
    setSelectedTool('pencil');
    showToastMsg(`Líneas animadas en ${frameCount} fotogramas`);
  };

  const handleApplyCelShade = () => {
    if (!celShadeSession) return;
    const baked = bakeCelShadeSession(celShadeSession);
    if (!baked) {
      showToastMsg('Pinta o genera una sombra cel primero');
      return;
    }
    const nextFrames = project.frames.map((frame, idx) =>
      idx === currentFrameIndex
        ? { ...frame, elements: [...frame.elements, baked] }
        : frame
    );
    commitFrames(nextFrames);
    setCelShadeSession(null);
    setCelShadeCursor(null);
    setSelectedTool('pencil');
    showToastMsg('Sombra Cel aplicada dentro de la silueta');
  };

  const handleSelectToolUnified = (t: ToolType) => {
    if (
      isDrawingOnly &&
      (t === 'motion-path' || t === 'auto-fill' || t === 'camera' || t === 'inbetween')
    ) {
      showToastMsg('Esta herramienta solo está disponible en modo Animación 2D');
      return;
    }
    setOpenPopover('none');
    setFloatingPasteId(null);
    if (t !== 'transform') setTransformSession(null);
    if (t !== 'mesh-warp') setMeshWarpSession(null);
    if (t !== 'body-motion') setBodyRig(null);
    if (t !== 'motion-path') setMotionPath(null);
    if (t !== 'smart-light') {
      setSmartLightSession(null);
      setLightScopeOpen(false);
    }
    if (t !== 'effects') setEffectsSession(null);
    if (t !== 'auto-fill') setAutoFillSession(null);
    if (t !== 'camera') setCameraPreviewActive(false);
    if (t !== 'liquify') {
      setLiquifySession(null);
      setLiquifyCursor(null);
    }
    if (t !== 'gradient') setGradientSession(null);
    if (t !== 'smudge') {
      setSmudgeSession(null);
      setSmudgeCursor(null);
    }
    if (t !== 'clone') {
      setCloneSession(null);
      setCloneCursor(null);
    }
    if (t !== 'crop') setCropSession(null);
    if (t !== 'scatter') {
      setScatterSession(null);
      setScatterCursor(null);
    }
    if (t !== 'color-adjust') setColorAdjustSession(null);
    if (t !== 'speedlines') setSpeedlinesSession(null);
    if (t !== 'cel-shade') {
      setCelShadeSession(null);
      setCelShadeCursor(null);
    }

    if (t === 'transform') {
      activateTransformTool('free');
      return;
    }
    if (t === 'mesh-warp') {
      activateMeshWarpTool();
      return;
    }
    if (t === 'body-motion') {
      activateBodyMotionTool();
      return;
    }
    if (t === 'motion-path') {
      activateMotionPathTool();
      return;
    }
    if (t === 'smart-light') {
      activateSmartLightTool();
      return;
    }
    if (t === 'effects') {
      activateEffectsTool();
      return;
    }
    if (t === 'auto-fill') {
      activateAutoFillTool();
      return;
    }
    if (t === 'ref-3d') {
      setStudio3DOpen(true);
      return;
    }
    if (t === 'perspective-grid') {
      if (!perspectiveSession) {
        setPerspectiveSession(createDefaultPerspectiveSession(project.width, project.height));
      }
      setSelectedTool('perspective-grid');
      return;
    }
    if (t === 'liquify') {
      const sess = createLiquifySession(project, currentFrameIndex, activeLayerId);
      if (!sess) {
        showToastMsg('No se pudo inicializar Licuar en la capa actual');
        return;
      }
      setLiquifySession(sess);
      setSelectedTool('liquify');
      return;
    }
    if (t === 'gradient') {
      const sess = createGradientSession(project, currentFrameIndex, activeLayerId, brushColor);
      if (!sess) return;
      setGradientSession(sess);
      setSelectedTool('gradient');
      return;
    }
    if (t === 'inbetween') {
      if (project.frames.length < 2) {
        showToastMsg('Crea al menos 2 fotogramas para intercalar entre ellos');
        return;
      }
      const nextTarget =
        currentFrameIndex < project.frames.length - 1
          ? currentFrameIndex + 1
          : Math.max(0, currentFrameIndex - 1);
      setInbetweenTargetIdx(nextTarget);
      setSelectedTool('inbetween');
      return;
    }
    if (t === 'smudge') {
      const sess = createSmudgeSession(project, currentFrameIndex, activeLayerId);
      if (!sess) {
        showToastMsg('No se pudo inicializar Difuminar');
        return;
      }
      setSmudgeSession(sess);
      setSelectedTool('smudge');
      return;
    }
    if (t === 'clone') {
      const sess = createCloneSession(project, currentFrameIndex, activeLayerId);
      if (!sess) {
        showToastMsg('No se pudo inicializar Clonar');
        return;
      }
      setCloneSession(sess);
      setSelectedTool('clone');
      return;
    }
    if (t === 'crop') {
      setCropSession(createDefaultCropSession(project.width, project.height));
      setSelectedTool('crop');
      return;
    }
    if (t === 'ruler') {
      if (!rulerSession) {
        setRulerSession(createDefaultRulerSession(project.width, project.height));
      }
      setSelectedTool('ruler');
      return;
    }
    if (t === 'color-adjust') {
      const sess = createColorAdjustSession(project, currentFrameIndex, activeLayerId);
      if (!sess) {
        showToastMsg('No se pudo inicializar Color HSL');
        return;
      }
      setColorAdjustSession(sess);
      setSelectedTool('color-adjust');
      return;
    }
    if (t === 'speedlines') {
      setSpeedlinesSession(
        createDefaultSpeedlinesSession(project.width, project.height, brushColor)
      );
      setSelectedTool('speedlines');
      return;
    }
    if (t === 'cel-shade') {
      const sess = createCelShadeSession(project, currentFrameIndex, activeLayerId, brushColor);
      if (!sess) {
        showToastMsg('Dibuja o rellena primero en la capa actual para aplicar Sombra Cel');
        return;
      }
      setCelShadeSession(sess);
      setSelectedTool('cel-shade');
      return;
    }
    setSelectedTool(t);
    if (t === 'bone-puppet') {
      setBoneMode('place');
    }
    if (t === 'camera' && !project.cameraEnabled) {
      onUpdateProject({
        ...project,
        cameraEnabled: true,
        updatedAt: Date.now(),
      });
    }
  };

  const normalizeAngleDelta = (deg: number) => {
    let d = deg;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  };

  const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));

  const applySyncedView = (
    nextZoomRaw: number,
    nextRotRaw: number,
    pivotScreen?: { x: number; y: number }
  ) => {
    const { zoom: curZoom, rotation: curRot, pan: curPan } = viewRef.current;
    const nextZoom = clampZoom(nextZoomRaw);
    const nextRot = normalizeAngleDelta(nextRotRaw);
    const sRatio = nextZoom / (curZoom || 1);
    const dRotRad = ((nextRot - curRot) * Math.PI) / 180;
    const cosR = Math.cos(dRotRad);
    const sinR = Math.sin(dRotRad);

    let nextPan: { x: number; y: number };
    if (pivotScreen) {
      const vpRect = viewportRef.current?.getBoundingClientRect();
      const vpCx = vpRect ? vpRect.left + vpRect.width / 2 : window.innerWidth / 2;
      const vpCy = vpRect ? vpRect.top + vpRect.height / 2 : window.innerHeight / 2;
      const relX = pivotScreen.x - vpCx - curPan.x;
      const relY = pivotScreen.y - vpCy - curPan.y;
      const rotRelX = (relX * cosR - relY * sinR) * sRatio;
      const rotRelY = (relX * sinR + relY * cosR) * sRatio;
      nextPan = {
        x: pivotScreen.x - vpCx - rotRelX,
        y: pivotScreen.y - vpCy - rotRelY,
      };
    } else {
      nextPan = {
        x: (curPan.x * cosR - curPan.y * sinR) * sRatio,
        y: (curPan.x * sinR + curPan.y * cosR) * sRatio,
      };
    }

    viewRef.current = { zoom: nextZoom, rotation: nextRot, pan: nextPan };
    setZoom(nextZoom);
    setRotation(nextRot);
    setPan(nextPan);
  };

  const canvasToViewportOffset = (pt: Point, vpRect: DOMRect) => {
    const totalScale = baseScale * zoom;
    const flipSign = flipX ? -1 : 1;
    const ox = (pt.x - project.width / 2) * flipSign * totalScale;
    const oy = (pt.y - project.height / 2) * totalScale;
    const rad = (rotation * Math.PI) / 180;
    const sx = ox * Math.cos(rad) - oy * Math.sin(rad);
    const sy = ox * Math.sin(rad) + oy * Math.cos(rad);
    return {
      x: vpRect.width / 2 + pan.x + sx,
      y: vpRect.height / 2 + pan.y + sy,
    };
  };

  const activeToolSize = selectedTool === 'eraser' ? eraserSize : brushSize;

  const updateActiveToolSize = (newSize: number) => {
    if (selectedTool === 'eraser') {
      setEraserSize(newSize);
    } else {
      setBrushSize(newSize);
    }
  };

  // Pointer Events on Canvas Viewport
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (openPopover !== 'none') setOpenPopover('none');

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const count = activePointersRef.current.size;

    if (count === 2) {
      isDrawingRef.current = false;
      draggingBoneIdRef.current = null;
      handLastRef.current = null;
      drawPointsRef.current = [];
      smoothPointRef.current = null;
      shapeStartRef.current = null;
      perspectiveSnapOriginRef.current = null;
      cameraDragLastRef.current = null;
      bezierDragIdxRef.current = null;
      draggingSymmetryCenterRef.current = false;
      liquifyLastPtRef.current = null;
      smudgeLastPtRef.current = null;
      cropDragLastRef.current = null;
      pixelCellsSetRef.current.clear();
      setActiveStroke(null);
      setPreviewShape(null);
      setLassoPreviewPoints(null);
      setLassoFillPreview(null);
      setMarqueePreview(null);
      setPolygonPreview(null);
      setPixelStrokePreview(null);
      setScatterCursor(null);
      setPointerCircle(null);

      const pts = Array.from(activePointersRef.current.values());
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const dist = Math.hypot(dx, dy) || 1;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

      const cur = viewRef.current;
      gestureRef.current = {
        active: true,
        startMid: mid,
        startDist: dist,
        startAngle: angle,
        startZoom: cur.zoom,
        startRotation: cur.rotation,
        startPan: { ...cur.pan },
      };
      return;
    }

    if (count > 2 || isPlaying) return;

    const vpRect = viewportRef.current?.getBoundingClientRect();
    if (!vpRect) return;

    if (selectedTool === 'hand') {
      handLastRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    const pt = screenToCanvas(
      e.clientX,
      e.clientY,
      vpRect,
      project.width,
      project.height,
      viewportTransform
    );

    if (floatingPasteId) {
      pasteDragLastRef.current = pt;
      return;
    }

    // Transform Tool interaction
    if (selectedTool === 'transform') {
      if (!transformSession) {
        activateTransformTool('free');
        return;
      }
      const hitRadius = Math.max(26, 40 / (baseScale * zoom));
      if (transformSession.mode === 'warp') {
        let bestIdx = -1;
        let bestD = hitRadius;
        transformSession.warpPoints.forEach((wp, idx) => {
          const d = Math.hypot(wp.x - pt.x, wp.y - pt.y);
          if (d <= bestD) {
            bestD = d;
            bestIdx = idx;
          }
        });
        if (bestIdx >= 0) {
          activeTransformHandleRef.current = bestIdx;
          setActiveTransformHandle(bestIdx);
        }
      } else {
        const rotPos = getRotateHandlePos(transformSession.corners, project.width);
        if (Math.hypot(rotPos.x - pt.x, rotPos.y - pt.y) <= hitRadius) {
          activeTransformHandleRef.current = 'rotate';
          setActiveTransformHandle('rotate');
          transformDragLastRef.current = pt;
          return;
        }
        let bestCorner = -1;
        let bestD = hitRadius;
        transformSession.corners.forEach((cp, idx) => {
          const d = Math.hypot(cp.x - pt.x, cp.y - pt.y);
          if (d <= bestD) {
            bestD = d;
            bestCorner = idx;
          }
        });
        if (bestCorner >= 0) {
          activeTransformHandleRef.current = bestCorner;
          setActiveTransformHandle(bestCorner);
          transformDragLastRef.current = pt;
        } else if (isPointInQuad(pt, transformSession.corners)) {
          activeTransformHandleRef.current = 'move';
          setActiveTransformHandle('move');
          transformDragLastRef.current = pt;
        }
      }
      return;
    }

    // Motion Path Tool interaction
    if (selectedTool === 'motion-path') {
      if (!motionPath) {
        activateMotionPathTool();
        return;
      }
      const hitRadius = Math.max(28, 44 / (baseScale * zoom));
      const candidates: { id: string; dist: number }[] = [
        { id: 'start', dist: Math.hypot(motionPath.start.x - pt.x, motionPath.start.y - pt.y) },
        { id: 'end', dist: Math.hypot(motionPath.end.x - pt.x, motionPath.end.y - pt.y) },
      ];
      if (motionPath.shape === 'curve') {
        motionPath.controlPoints.forEach((cp, idx) => {
          candidates.push({
            id: `ctrl:${idx}`,
            dist: Math.hypot(cp.x - pt.x, cp.y - pt.y),
          });
        });
      }
      const framePositions = getMotionFramePositions(
        motionPath.shape,
        motionPath.start,
        motionPath.end,
        motionPath.controlPoints,
        motionPath.steps,
        motionPath.easing,
        motionPath.frameOverrides
      );
      framePositions.forEach((fp, idx) => {
        const nearEndpoint =
          Math.hypot(fp.x - motionPath.start.x, fp.y - motionPath.start.y) < 16 ||
          Math.hypot(fp.x - motionPath.end.x, fp.y - motionPath.end.y) < 16;
        if (!nearEndpoint || motionPath.frameOverrides[idx] || motionPath.selectedFrameSlot === idx) {
          candidates.push({
            id: `frame:${idx}`,
            dist: Math.hypot(fp.x - pt.x, fp.y - pt.y),
          });
        }
      });

      candidates.sort((a, b) => a.dist - b.dist);

      if (candidates[0].dist <= hitRadius) {
        const picked = candidates[0].id;
        activeMotionHandleRef.current = picked;
        setActiveMotionHandle(picked);
        if (picked.startsWith('frame:')) {
          const fIdx = Number(picked.slice(6));
          setMotionPath((prev) => (prev ? { ...prev, selectedFrameSlot: fIdx } : null));
        }
      } else if (motionPath.shape === 'line' && motionPath.motionMode === 'move') {
        // Draw fresh start -> end arrow directly by dragging
        activeMotionHandleRef.current = 'draw-new';
        setActiveMotionHandle('end');
        setMotionPath((prev) =>
          prev
            ? { ...prev, start: pt, end: pt, frameOverrides: {}, selectedFrameSlot: null }
            : null
        );
      } else {
        // For curve/circle/square or cloth mode, dragging empty space repositions end/direction handle cleanly
        activeMotionHandleRef.current = 'end';
        setActiveMotionHandle('end');
        setMotionPath((prev) => (prev ? { ...prev, end: pt } : null));
      }
      return;
    }

    // Smart Light Tool interaction (Foquito)
    if (selectedTool === 'smart-light') {
      if (!smartLightSession) {
        activateSmartLightTool();
        return;
      }
      const hitRadius = Math.max(28, 44 / (baseScale * zoom));
      const selLight =
        smartLightSession.lights.find((l) => l.id === smartLightSession.selectedLightId) ||
        smartLightSession.lights[0];

      if (selLight) {
        const kx = selLight.x + selLight.radius;
        const ky = selLight.y;
        if (Math.hypot(kx - pt.x, ky - pt.y) <= hitRadius) {
          const handleId = `radius:${selLight.id}`;
          activeLightHandleRef.current = handleId;
          setActiveLightHandle(handleId);
          return;
        }
      }

      const hitLight = smartLightSession.lights.find(
        (l) => Math.hypot(l.x - pt.x, l.y - pt.y) <= hitRadius * 1.15
      );
      if (hitLight) {
        const handleId = `light:${hitLight.id}`;
        activeLightHandleRef.current = handleId;
        setActiveLightHandle(handleId);
        setSmartLightSession((prev) => (prev ? { ...prev, selectedLightId: hitLight.id } : null));
        return;
      }

      // Tap anywhere on canvas to move active lightbulb there and drag smoothly
      if (selLight) {
        const handleId = `light:${selLight.id}`;
        activeLightHandleRef.current = handleId;
        setActiveLightHandle(handleId);
        updateSmartLightSession((prev) => ({
          ...prev,
          lights: prev.lights.map((l) =>
            l.id === selLight.id ? { ...l, x: pt.x, y: pt.y } : l
          ),
        }));
      }
      return;
    }

    if (selectedTool === 'effects') {
      return;
    }

    if (selectedTool === 'auto-fill') {
      if (!autoFillSession) {
        runAutoFillAnalysis(autoFillSourceIdx, autoFillGapClose);
        return;
      }
      const px = Math.max(0, Math.min(project.width - 1, Math.round(pt.x)));
      const py = Math.max(0, Math.min(project.height - 1, Math.round(pt.y)));
      const targetIdx = py * project.width + px;

      let hitRegion = autoFillSession.regions.find((r) => {
        if (
          px < r.bounds.x ||
          px >= r.bounds.x + r.bounds.width ||
          py < r.bounds.y ||
          py >= r.bounds.y + r.bounds.height
        ) {
          return false;
        }
        for (let i = 0; i < r.pixelIndices.length; i++) {
          if (r.pixelIndices[i] === targetIdx) return true;
        }
        return false;
      });

      if (!hitRegion) {
        // Fallback nearest region whose bounds contain tap (helps on 1-2px narrow regions)
        let bestDist = 28;
        for (const r of autoFillSession.regions) {
          if (
            px >= r.bounds.x - 4 &&
            px <= r.bounds.x + r.bounds.width + 4 &&
            py >= r.bounds.y - 4 &&
            py <= r.bounds.y + r.bounds.height + 4
          ) {
            const d = Math.hypot(r.centroid.x - px, r.centroid.y - py);
            if (d < bestDist) {
              bestDist = d;
              hitRegion = r;
            }
          }
        }
      }

      if (hitRegion) {
        if (autoFillTapMode === 'paint') {
          hitRegion.color = brushColor;
          hitRegion.enabled = true;
        } else {
          hitRegion.enabled = !hitRegion.enabled;
        }
        renderAutoFillPreview(autoFillSession);
        setAutoFillTick((t) => t + 1);
      }
      return;
    }

    // Mesh Deformation Tool interaction (Deformación de Malla)
    if (selectedTool === 'mesh-warp') {
      if (!meshWarpSession) {
        activateMeshWarpTool();
        return;
      }
      if (meshWarpSession.interactionMode === 'push') {
        activeMeshVertexRef.current = -1;
        setActiveMeshVertex(-1);
        meshLastPtRef.current = pt;
        setMeshPushCursor(pt);
        return;
      }
      const hitRadius = Math.max(24, 38 / (baseScale * zoom));
      let bestIdx = -1;
      let bestD = hitRadius;
      meshWarpSession.points.forEach((mp, idx) => {
        const d = Math.hypot(mp.x - pt.x, mp.y - pt.y);
        if (d <= bestD) {
          bestD = d;
          bestIdx = idx;
        }
      });
      if (bestIdx >= 0) {
        activeMeshVertexRef.current = bestIdx;
        setActiveMeshVertex(bestIdx);
        meshLastPtRef.current = pt;
      }
      return;
    }

    // Body / Stickman Motion Tool interaction (joint calibration on canvas)
    if (selectedTool === 'body-motion') {
      if (!bodyRig) {
        activateBodyMotionTool();
        return;
      }
      const hitRadius = Math.max(24, 38 / (baseScale * zoom));
      const sourceBones = bodyEditJointsMode ? bodyRig.restBones : bodyPosedBones;
      const hit = sourceBones.find((b) => Math.hypot(b.x - pt.x, b.y - pt.y) <= hitRadius);
      if (hit) {
        setBodyPreviewPlaying(false);
        setBodyEditJointsMode(true);
        setBodyShowBones(true);
        setSelectedBodyJointId(hit.id);
        bodyDraggingJointRef.current = hit.id;
      }
      return;
    }

    // Bone Puppet interaction
    if (selectedTool === 'bone-puppet') {
      const hitRadius = Math.max(24, 34 / (baseScale * zoom));
      const hit = bones.find((b) => Math.hypot(b.x - pt.x, b.y - pt.y) <= hitRadius);

      if (boneMode === 'animate') {
        if (hit) {
          setSelectedBoneId(hit.id);
          draggingBoneIdRef.current = hit.id;
        }
        return;
      }

      // Place mode: grab existing node or create new node anchored to nearest node
      if (hit) {
        setSelectedBoneId(hit.id);
        draggingBoneIdRef.current = hit.id;
      } else {
        const nearest = findNearestBone(bones, pt.x, pt.y);
        const newNode: BoneNode = {
          id: `bone-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          parentId: nearest ? nearest.id : null,
          restX: pt.x,
          restY: pt.y,
          x: pt.x,
          y: pt.y,
        };
        setBones((prev) => [...prev, newNode]);
        setSelectedBoneId(newNode.id);
        if (!puppetMesh) {
          const captured = captureLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
          if (captured) setPuppetMesh(captured);
        }
      }
      return;
    }

    if (selectedTool === 'eyedropper') {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        const px = Math.max(0, Math.min(project.width - 1, Math.round(pt.x)));
        const py = Math.max(0, Math.min(project.height - 1, Math.round(pt.y)));
        const data = ctx.getImageData(px, py, 1, 1).data;
        const hex = `#${[data[0], data[1], data[2]]
          .map((v) => v.toString(16).padStart(2, '0'))
          .join('')}`;
        setBrushColor(hex);
        setSelectedTool('pencil');
        showToastMsg(`Color tomado: ${hex.toUpperCase()}`);
      }
      return;
    }

    const layer = project.layers.find((l) => l.id === activeLayerId);
    if (layer && !layer.visible) {
      showToastMsg('La capa actual está oculta');
      return;
    }

    if (selectedTool === 'fill') {
      const fillEl = performFloodFill(
        project,
        currentFrameIndex,
        activeLayerId,
        pt.x,
        pt.y,
        brushColor,
        brushOpacity
      );
      if (fillEl) {
        const nextFrames = project.frames.map((f, idx) =>
          idx === currentFrameIndex ? { ...f, elements: [...f.elements, fillEl] } : f
        );
        commitFrames(nextFrames);
      }
      return;
    }

    if (selectedTool === 'wand') {
      const sel = performMagicWand(project, currentFrameIndex, pt.x, pt.y);
      if (sel) {
        setSelection(sel);
        showToastMsg('Área seleccionada');
      }
      return;
    }

    isDrawingRef.current = true;

    if (selectedTool === 'lasso') {
      drawPointsRef.current = [pt];
      setLassoPreviewPoints([pt]);
      return;
    }

    if (selectedTool === 'lasso-fill') {
      drawPointsRef.current = [pt];
      setLassoFillPreview({
        points: [pt],
        color: brushColor,
        opacity: brushOpacity,
        layerId: activeLayerId,
      });
      return;
    }

    if (selectedTool === 'camera') {
      if (!cameraPreviewActive) {
        cameraDragLastRef.current = pt;
      }
      return;
    }

    if (selectedTool === 'bezier') {
      const hitRadius = Math.max(22, 34 / (baseScale * zoom));
      const hitIdx = bezierAnchors.findIndex(
        (a) => Math.hypot(a.x - pt.x, a.y - pt.y) <= hitRadius
      );
      if (hitIdx >= 0) {
        setActiveBezierIdx(hitIdx);
        bezierDragIdxRef.current = hitIdx;
      } else {
        const nextAnchors = [...bezierAnchors, pt];
        setBezierAnchors(nextAnchors);
        setActiveBezierIdx(nextAnchors.length - 1);
        bezierDragIdxRef.current = nextAnchors.length - 1;
      }
      return;
    }

    if (selectedTool === 'symmetry') {
      const hitRadius = Math.max(20, 32 / (baseScale * zoom));
      if (Math.hypot(pt.x - symmetryAxis.x, pt.y - symmetryAxis.y) <= hitRadius) {
        draggingSymmetryCenterRef.current = true;
        return;
      }
      isDrawingRef.current = true;
      smoothPointRef.current = pt;
      drawPointsRef.current = [pt];
      setActiveStroke({
        points: [pt],
        color: brushColor,
        width: symmetryEraser ? eraserSize : brushSize,
        opacity: brushOpacity,
        brushStyle,
        taperStart,
        taperEnd,
        isEraser: symmetryEraser,
        layerId: activeLayerId,
      });
      return;
    }

    if (selectedTool === 'perspective-grid') {
      const hitRadius = Math.max(24, 38 / (baseScale * zoom));
      const sess = perspectiveSession || createDefaultPerspectiveSession(project.width, project.height);
      const vp1Pt = { x: sess.vp1.x, y: sess.horizonY };
      const vp2Pt = { x: sess.vp2.x, y: sess.horizonY };
      let hitHandle: PerspectiveSession['activeHandle'] = null;
      if (Math.hypot(pt.x - vp1Pt.x, pt.y - vp1Pt.y) <= hitRadius) {
        hitHandle = 'vp1';
      } else if (
        (sess.mode === '2pt' || sess.mode === '3pt') &&
        Math.hypot(pt.x - vp2Pt.x, pt.y - vp2Pt.y) <= hitRadius
      ) {
        hitHandle = 'vp2';
      } else if (
        sess.mode === '3pt' &&
        Math.hypot(pt.x - sess.vp3.x, pt.y - sess.vp3.y) <= hitRadius
      ) {
        hitHandle = 'vp3';
      }

      if (hitHandle) {
        isDrawingRef.current = false;
        setPerspectiveSession({ ...sess, activeHandle: hitHandle });
        return;
      }

      perspectiveSnapOriginRef.current = pt;
      smoothPointRef.current = pt;
      drawPointsRef.current = [pt];
      setActiveStroke({
        points: [pt],
        color: brushColor,
        width: brushSize,
        opacity: brushOpacity,
        brushStyle,
        taperStart,
        taperEnd,
        isEraser: false,
        layerId: activeLayerId,
      });
      return;
    }

    if (selectedTool === 'liquify') {
      isDrawingRef.current = false;
      if (!liquifySession) return;
      liquifyLastPtRef.current = pt;
      setLiquifyCursor(pt);
      if (liquifySession.mode !== 'push') {
        applyLiquifyStep(liquifySession, pt, pt);
        setLiquifyTick((t) => t + 1);
      }
      return;
    }

    if (selectedTool === 'gradient') {
      isDrawingRef.current = false;
      if (!gradientSession) return;
      const hitRadius = Math.max(24, 38 / (baseScale * zoom));
      if (Math.hypot(pt.x - gradientSession.start.x, pt.y - gradientSession.start.y) <= hitRadius) {
        activeGradientHandleRef.current = 'start';
        setActiveGradientHandle('start');
      } else if (
        Math.hypot(pt.x - gradientSession.end.x, pt.y - gradientSession.end.y) <= hitRadius
      ) {
        activeGradientHandleRef.current = 'end';
        setActiveGradientHandle('end');
      } else {
        const nextSess = { ...gradientSession, start: pt, end: pt };
        updateGradientPreview(nextSess);
        setGradientSession(nextSess);
        activeGradientHandleRef.current = 'end';
        setActiveGradientHandle('end');
        setGradientTick((t) => t + 1);
      }
      return;
    }

    if (selectedTool === 'inbetween') {
      isDrawingRef.current = false;
      return;
    }

    if (selectedTool === 'text') {
      isDrawingRef.current = false;
      const hitRadius = Math.max(22, 34 / (baseScale * zoom));
      if (
        (textConfig.bubbleStyle === 'speech' || textConfig.bubbleStyle === 'thought') &&
        Math.hypot(pt.x - textConfig.tailX, pt.y - textConfig.tailY) <= hitRadius
      ) {
        textDragModeRef.current = 'tail';
      } else {
        textDragModeRef.current = 'box';
        textDragLastRef.current = pt;
        if (Math.hypot(pt.x - textConfig.x, pt.y - textConfig.y) > 90) {
          const dx = pt.x - textConfig.x;
          const dy = pt.y - textConfig.y;
          setTextConfig((prev) => ({
            ...prev,
            x: pt.x,
            y: pt.y,
            tailX: prev.tailX + dx,
            tailY: prev.tailY + dy,
          }));
        }
      }
      return;
    }

    if (selectedTool === 'marquee') {
      isDrawingRef.current = true;
      setMarqueePreview({
        shape: marqueeShape,
        start: pt,
        end: pt,
        lockSquare: marqueeLockSquare,
      });
      return;
    }

    if (selectedTool === 'smudge') {
      isDrawingRef.current = false;
      if (!smudgeSession) return;
      smudgeLastPtRef.current = pt;
      setSmudgeCursor(pt);
      beginSmudgeStroke(smudgeSession, pt);
      return;
    }

    if (selectedTool === 'clone') {
      if (!cloneSession) {
        isDrawingRef.current = false;
        return;
      }
      if (cloneSession.pickingSource) {
        isDrawingRef.current = false;
        setCloneSession({
          ...cloneSession,
          sourceOrigin: pt,
          pickingSource: false,
          strokeOffset: null,
        });
        setCloneCursor(pt);
        showToastMsg('Origen fijado. Ahora pinta donde quieras clonar');
        return;
      }
      isDrawingRef.current = true;
      if (!cloneSession.aligned) {
        cloneSession.strokeOffset = null;
      }
      setCloneCursor(pt);
      stampCloneAt(cloneSession, pt);
      setCloneTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'crop') {
      isDrawingRef.current = false;
      if (!cropSession) return;
      const hitRadius = Math.max(26, 40 / (baseScale * zoom));
      const corners: { id: CropSession['activeHandle']; x: number; y: number }[] = [
        { id: 'nw', x: cropSession.x, y: cropSession.y },
        { id: 'ne', x: cropSession.x + cropSession.width, y: cropSession.y },
        { id: 'sw', x: cropSession.x, y: cropSession.y + cropSession.height },
        { id: 'se', x: cropSession.x + cropSession.width, y: cropSession.y + cropSession.height },
      ];
      const hitCorner = corners.find((c) => Math.hypot(c.x - pt.x, c.y - pt.y) <= hitRadius);
      if (hitCorner) {
        cropDragLastRef.current = pt;
        setCropSession({ ...cropSession, activeHandle: hitCorner.id });
      } else if (
        pt.x >= cropSession.x &&
        pt.x <= cropSession.x + cropSession.width &&
        pt.y >= cropSession.y &&
        pt.y <= cropSession.y + cropSession.height
      ) {
        cropDragLastRef.current = pt;
        setCropSession({ ...cropSession, activeHandle: 'move' });
      }
      return;
    }

    if (selectedTool === 'ruler') {
      isDrawingRef.current = false;
      const sess = rulerSession || createDefaultRulerSession(project.width, project.height);
      const hitRadius = Math.max(26, 40 / (baseScale * zoom));
      if (Math.hypot(pt.x - sess.start.x, pt.y - sess.start.y) <= hitRadius) {
        setRulerSession({ ...sess, activeHandle: 'start' });
      } else if (Math.hypot(pt.x - sess.end.x, pt.y - sess.end.y) <= hitRadius) {
        setRulerSession({ ...sess, activeHandle: 'end' });
      } else {
        setRulerSession({ ...sess, start: pt, end: pt, activeHandle: 'end' });
      }
      return;
    }

    if (selectedTool === 'polygon') {
      isDrawingRef.current = true;
      setPolygonPreview({
        center: pt,
        edge: pt,
        sides: polygonSides,
        fillMode: polygonFillMode,
        strokeColor: brushColor,
        strokeWidth: brushSize,
        opacity: brushOpacity,
      });
      return;
    }

    if (selectedTool === 'polyline') {
      isDrawingRef.current = false;
      setPolylinePoints((prev) => [...prev, pt]);
      return;
    }

    if (selectedTool === 'pixel') {
      isDrawingRef.current = true;
      const gx = Math.floor(pt.x / pixelSize);
      const gy = Math.floor(pt.y / pixelSize);
      const key = `${gx},${gy}`;
      pixelCellsSetRef.current = new Set([key]);
      setPixelStrokePreview({
        cells: [{ gx, gy }],
        cellSize: pixelSize,
        color: brushColor,
        opacity: brushOpacity,
        isEraser: pixelEraser,
      });
      return;
    }

    if (selectedTool === 'scatter') {
      isDrawingRef.current = true;
      const sess = createScatterStrokeCanvas(
        project.width,
        project.height,
        activeLayerId,
        scatterKind,
        scatterSpread,
        scatterDensity,
        scatterSize
      );
      stampScatterParticles(sess, pt, brushColor, brushOpacity);
      setScatterSession(sess);
      setScatterCursor(pt);
      setScatterTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'color-adjust') {
      isDrawingRef.current = false;
      return;
    }

    if (selectedTool === 'speedlines' && speedlinesSession) {
      isDrawingRef.current = true;
      speedlinesDraggingRef.current = true;
      setSpeedlinesSession((prev) => (prev ? { ...prev, center: pt } : null));
      return;
    }

    if (selectedTool === 'cel-shade' && celShadeSession) {
      isDrawingRef.current = true;
      celShadeLastPtRef.current = pt;
      stepCelShadeStroke(celShadeSession, pt, pt, celShadeEraser);
      setCelShadeCursor(pt);
      setCelShadeTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'pencil' || selectedTool === 'eraser') {
      smoothPointRef.current = pt;
      drawPointsRef.current = [pt];
      setActiveStroke({
        points: [pt],
        color: brushColor,
        width: activeToolSize,
        opacity: brushOpacity,
        brushStyle,
        taperStart,
        taperEnd,
        isEraser: selectedTool === 'eraser',
        layerId: activeLayerId,
      });

      setPointerCircle({
        screenX: e.clientX - vpRect.left,
        screenY: e.clientY - vpRect.top,
        rawX: e.clientX - vpRect.left,
        rawY: e.clientY - vpRect.top,
        visible: true,
      });
    } else {
      shapeStartRef.current = pt;
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const vpRect = viewportRef.current?.getBoundingClientRect();

    if (
      vpRect &&
      activePointersRef.current.size === 0 &&
      (selectedTool === 'pencil' || selectedTool === 'eraser') &&
      e.pointerType !== 'touch'
    ) {
      const sx = e.clientX - vpRect.left;
      const sy = e.clientY - vpRect.top;
      setPointerCircle({
        screenX: sx,
        screenY: sy,
        rawX: sx,
        rawY: sy,
        visible: true,
      });
    }

    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2 && gestureRef.current?.active) {
      const pts = Array.from(activePointersRef.current.values());
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const dist = Math.hypot(dx, dy) || 1;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

      const g = gestureRef.current;
      const nextZoom = clampZoom(g.startZoom * (dist / g.startDist));
      const deltaAngle = normalizeAngleDelta(angle - g.startAngle);
      let nextRot = normalizeAngleDelta(g.startRotation + deltaAngle);
      for (const snap of [0, 90, -90, 180, -180]) {
        if (Math.abs(nextRot - snap) < 2.2) {
          nextRot = snap === -180 ? 180 : snap;
          break;
        }
      }

      const vpCx = vpRect ? vpRect.left + vpRect.width / 2 : window.innerWidth / 2;
      const vpCy = vpRect ? vpRect.top + vpRect.height / 2 : window.innerHeight / 2;
      const sRatio = nextZoom / (g.startZoom || 1);
      const dRotRad = ((nextRot - g.startRotation) * Math.PI) / 180;
      const cosR = Math.cos(dRotRad);
      const sinR = Math.sin(dRotRad);
      const relX = g.startMid.x - vpCx - g.startPan.x;
      const relY = g.startMid.y - vpCy - g.startPan.y;
      const rotRelX = (relX * cosR - relY * sinR) * sRatio;
      const rotRelY = (relX * sinR + relY * cosR) * sRatio;
      const nextPan = {
        x: mid.x - vpCx - rotRelX,
        y: mid.y - vpCy - rotRelY,
      };

      viewRef.current = { zoom: nextZoom, rotation: nextRot, pan: nextPan };
      setZoom(nextZoom);
      setRotation(nextRot);
      setPan(nextPan);
      return;
    }

    if (activePointersRef.current.size !== 1 || !vpRect) return;

    if (selectedTool === 'hand' && handLastRef.current) {
      const dx = e.clientX - handLastRef.current.x;
      const dy = e.clientY - handLastRef.current.y;
      handLastRef.current = { x: e.clientX, y: e.clientY };
      setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
      return;
    }

    const pt = screenToCanvas(
      e.clientX,
      e.clientY,
      vpRect,
      project.width,
      project.height,
      viewportTransform
    );

    if (selectedTool === 'transform' && transformSession && activeTransformHandleRef.current !== null) {
      const handle = activeTransformHandleRef.current;
      const lastPt = transformDragLastRef.current || pt;
      const dx = pt.x - lastPt.x;
      const dy = pt.y - lastPt.y;
      transformDragLastRef.current = pt;

      setTransformSession((prev) => {
        if (!prev) return null;
        if (prev.mode === 'warp' && typeof handle === 'number') {
          const nextWarp = prev.warpPoints.map((wp, idx) => (idx === handle ? pt : wp));
          return { ...prev, warpPoints: nextWarp };
        }
        if (handle === 'move') {
          const moved: [Point, Point, Point, Point] = [
            { x: prev.corners[0].x + dx, y: prev.corners[0].y + dy },
            { x: prev.corners[1].x + dx, y: prev.corners[1].y + dy },
            { x: prev.corners[2].x + dx, y: prev.corners[2].y + dy },
            { x: prev.corners[3].x + dx, y: prev.corners[3].y + dy },
          ];
          return { ...prev, corners: moved };
        }
        if (handle === 'rotate') {
          const center = getQuadCenter(prev.corners);
          const a0 = Math.atan2(lastPt.y - center.y, lastPt.x - center.x);
          const a1 = Math.atan2(pt.y - center.y, pt.x - center.x);
          const dA = a1 - a0;
          const cos = Math.cos(dA);
          const sin = Math.sin(dA);
          const rotated = prev.corners.map((c) => {
            const rx = c.x - center.x;
            const ry = c.y - center.y;
            return {
              x: center.x + rx * cos - ry * sin,
              y: center.y + rx * sin + ry * cos,
            };
          }) as [Point, Point, Point, Point];
          return { ...prev, corners: rotated };
        }
        if (typeof handle === 'number') {
          const nextCorners = [...prev.corners] as [Point, Point, Point, Point];
          const deltaX = pt.x - nextCorners[handle].x;
          const deltaY = pt.y - nextCorners[handle].y;
          nextCorners[handle] = pt;

          if (prev.mode === 'perspective') {
            const horizPartner = [1, 0, 3, 2][handle];
            const vertPartner = [3, 2, 1, 0][handle];
            if (Math.abs(deltaX) >= Math.abs(deltaY)) {
              nextCorners[horizPartner] = {
                x: nextCorners[horizPartner].x - deltaX,
                y: nextCorners[horizPartner].y + deltaY,
              };
            } else {
              nextCorners[vertPartner] = {
                x: nextCorners[vertPartner].x + deltaX,
                y: nextCorners[vertPartner].y - deltaY,
              };
            }
          }
          return { ...prev, corners: nextCorners };
        }
        return prev;
      });
      return;
    }

    if (selectedTool === 'motion-path' && motionPath && activeMotionHandleRef.current) {
      const h = activeMotionHandleRef.current;
      setMotionPath((prev) => {
        if (!prev) return null;
        if (h === 'start') return { ...prev, start: pt };
        if (h.startsWith('ctrl:')) {
          const cIdx = Number(h.slice(5));
          return {
            ...prev,
            controlPoints: prev.controlPoints.map((cp, idx) => (idx === cIdx ? pt : cp)),
          };
        }
        if (h.startsWith('frame:')) {
          const fIdx = Number(h.slice(6));
          return {
            ...prev,
            selectedFrameSlot: fIdx,
            frameOverrides: {
              ...prev.frameOverrides,
              [fIdx]: pt,
            },
          };
        }
        return { ...prev, end: pt };
      });
      return;
    }

    if (selectedTool === 'smart-light' && smartLightSession && activeLightHandleRef.current) {
      const h = activeLightHandleRef.current;
      if (h.startsWith('radius:')) {
        const lid = h.slice(7);
        updateSmartLightSession((prev) => ({
          ...prev,
          lights: prev.lights.map((l) =>
            l.id === lid
              ? {
                  ...l,
                  radius: Math.max(
                    70,
                    Math.min(project.width * 1.5, Math.round(Math.hypot(pt.x - l.x, pt.y - l.y)))
                  ),
                }
              : l
          ),
        }));
      } else if (h.startsWith('light:')) {
        const lid = h.slice(6);
        updateSmartLightSession((prev) => ({
          ...prev,
          lights: prev.lights.map((l) => (l.id === lid ? { ...l, x: pt.x, y: pt.y } : l)),
        }));
      }
      return;
    }

    if (selectedTool === 'mesh-warp' && meshWarpSession && activeMeshVertexRef.current !== null) {
      const handle = activeMeshVertexRef.current;
      const last = meshLastPtRef.current || pt;
      const delta = { x: pt.x - last.x, y: pt.y - last.y };
      meshLastPtRef.current = pt;

      if (meshWarpSession.interactionMode === 'push' || handle === -1) {
        setMeshPushCursor(pt);
        setMeshWarpSession((prev) => (prev ? applyMeshPushDrag(prev, pt, delta) : null));
      } else {
        setMeshWarpSession((prev) => (prev ? applyMeshVertexDrag(prev, handle, delta) : null));
      }
      return;
    }

    if (selectedTool === 'body-motion' && bodyDraggingJointRef.current) {
      const targetId = bodyDraggingJointRef.current;
      setBodyRig((prev) =>
        prev
          ? {
              ...prev,
              restBones: prev.restBones.map((b) =>
                b.id === targetId ? { ...b, restX: pt.x, restY: pt.y, x: pt.x, y: pt.y } : b
              ),
            }
          : null
      );
      return;
    }

    if (selectedTool === 'bone-puppet' && draggingBoneIdRef.current) {
      const targetId = draggingBoneIdRef.current;
      setBones((prev) =>
        prev.map((b) =>
          b.id === targetId
            ? boneMode === 'place'
              ? { ...b, restX: pt.x, restY: pt.y, x: pt.x, y: pt.y }
              : { ...b, x: pt.x, y: pt.y }
            : b
        )
      );
      return;
    }

    if (floatingPasteId && pasteDragLastRef.current) {
      const dx = pt.x - pasteDragLastRef.current.x;
      const dy = pt.y - pasteDragLastRef.current.y;
      pasteDragLastRef.current = pt;
      const nextFrames = project.frames.map((f, idx) =>
        idx === currentFrameIndex
          ? {
              ...f,
              elements: f.elements.map((el) =>
                el.id === floatingPasteId ? { ...el, x: el.x + dx, y: el.y + dy } : el
              ),
            }
          : f
      );
      onUpdateProject({ ...project, frames: nextFrames, updatedAt: Date.now() });
      return;
    }

    if (selectedTool === 'liquify' && liquifySession) {
      setLiquifyCursor(pt);
      if (liquifyLastPtRef.current) {
        applyLiquifyStep(liquifySession, liquifyLastPtRef.current, pt);
        liquifyLastPtRef.current = pt;
        setLiquifyTick((t) => t + 1);
      }
      return;
    }

    if (selectedTool === 'gradient' && gradientSession && activeGradientHandleRef.current) {
      const h = activeGradientHandleRef.current;
      const nextSess: GradientSession = {
        ...gradientSession,
        [h]: pt,
      };
      updateGradientPreview(nextSess);
      setGradientSession(nextSess);
      setGradientTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'text' && textDragModeRef.current) {
      if (textDragModeRef.current === 'tail') {
        setTextConfig((prev) => ({ ...prev, tailX: pt.x, tailY: pt.y }));
      } else if (textDragLastRef.current) {
        const dx = pt.x - textDragLastRef.current.x;
        const dy = pt.y - textDragLastRef.current.y;
        textDragLastRef.current = pt;
        setTextConfig((prev) => ({
          ...prev,
          x: prev.x + dx,
          y: prev.y + dy,
          tailX: prev.tailX + dx,
          tailY: prev.tailY + dy,
        }));
      }
      return;
    }

    if (selectedTool === 'perspective-grid' && perspectiveSession?.activeHandle) {
      const h = perspectiveSession.activeHandle;
      setPerspectiveSession((prev) => {
        if (!prev) return null;
        if (h === 'vp1') {
          return { ...prev, vp1: pt, horizonY: pt.y };
        }
        if (h === 'vp2') {
          return { ...prev, vp2: pt, horizonY: pt.y };
        }
        if (h === 'vp3') {
          return { ...prev, vp3: pt };
        }
        return prev;
      });
      return;
    }

    if (selectedTool === 'smudge' && smudgeSession) {
      setSmudgeCursor(pt);
      if (smudgeLastPtRef.current) {
        stepSmudgeStroke(smudgeSession, smudgeLastPtRef.current, pt);
        smudgeLastPtRef.current = pt;
        setSmudgeTick((t) => t + 1);
      }
      return;
    }

    if (selectedTool === 'clone' && cloneSession) {
      setCloneCursor(pt);
      if (isDrawingRef.current && !cloneSession.pickingSource) {
        stampCloneAt(cloneSession, pt);
        setCloneTick((t) => t + 1);
      }
      return;
    }

    if (selectedTool === 'crop' && cropSession?.activeHandle) {
      const h = cropSession.activeHandle;
      const clampedX = Math.max(0, Math.min(project.width, pt.x));
      const clampedY = Math.max(0, Math.min(project.height, pt.y));
      if (h === 'move' && cropDragLastRef.current) {
        const dx = pt.x - cropDragLastRef.current.x;
        const dy = pt.y - cropDragLastRef.current.y;
        cropDragLastRef.current = pt;
        setCropSession((prev) =>
          prev
            ? {
                ...prev,
                x: Math.max(0, Math.min(project.width - prev.width, prev.x + dx)),
                y: Math.max(0, Math.min(project.height - prev.height, prev.y + dy)),
              }
            : null
        );
      } else {
        setCropSession((prev) => {
          if (!prev) return null;
          let x1 = prev.x;
          let y1 = prev.y;
          let x2 = prev.x + prev.width;
          let y2 = prev.y + prev.height;
          if (h === 'nw') {
            x1 = Math.min(x2 - 64, clampedX);
            y1 = Math.min(y2 - 64, clampedY);
          } else if (h === 'ne') {
            x2 = Math.max(x1 + 64, clampedX);
            y1 = Math.min(y2 - 64, clampedY);
          } else if (h === 'sw') {
            x1 = Math.min(x2 - 64, clampedX);
            y2 = Math.max(y1 + 64, clampedY);
          } else if (h === 'se') {
            x2 = Math.max(x1 + 64, clampedX);
            y2 = Math.max(y1 + 64, clampedY);
          }
          const updated: CropSession = {
            ...prev,
            x: x1,
            y: y1,
            width: Math.max(64, x2 - x1),
            height: Math.max(64, y2 - y1),
          };
          return prev.aspect === 'free'
            ? updated
            : applyAspectToCrop(updated, prev.aspect, project.width, project.height);
        });
      }
      return;
    }

    if (selectedTool === 'ruler' && rulerSession?.activeHandle) {
      const h = rulerSession.activeHandle;
      setRulerSession((prev) => {
        if (!prev) return null;
        if (h === 'start') {
          return { ...prev, start: snapRulerEndpoint(prev.end, pt, prev.snap15) };
        }
        return { ...prev, end: snapRulerEndpoint(prev.start, pt, prev.snap15) };
      });
      return;
    }

    if (!isDrawingRef.current) return;

    if (selectedTool === 'marquee' && marqueePreview) {
      setMarqueePreview({ ...marqueePreview, end: pt });
      return;
    }

    if (selectedTool === 'polygon' && polygonPreview) {
      setPolygonPreview({ ...polygonPreview, edge: pt });
      return;
    }

    if (selectedTool === 'pixel' && pixelStrokePreview) {
      const gx = Math.floor(pt.x / pixelSize);
      const gy = Math.floor(pt.y / pixelSize);
      const key = `${gx},${gy}`;
      if (!pixelCellsSetRef.current.has(key)) {
        pixelCellsSetRef.current.add(key);
        setPixelStrokePreview((prev) =>
          prev ? { ...prev, cells: [...prev.cells, { gx, gy }] } : null
        );
      }
      return;
    }

    if (selectedTool === 'scatter' && scatterSession) {
      stampScatterParticles(scatterSession, pt, brushColor, brushOpacity);
      setScatterCursor(pt);
      setScatterTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'speedlines' && speedlinesDraggingRef.current && speedlinesSession) {
      setSpeedlinesSession((prev) => (prev ? { ...prev, center: pt } : null));
      return;
    }

    if (selectedTool === 'cel-shade' && celShadeSession) {
      const prevPt = celShadeLastPtRef.current || pt;
      stepCelShadeStroke(celShadeSession, prevPt, pt, celShadeEraser);
      celShadeLastPtRef.current = pt;
      setCelShadeCursor(pt);
      setCelShadeTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'lasso') {
      const pts = drawPointsRef.current;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 3) {
        const nextPts = [...pts, pt];
        drawPointsRef.current = nextPts;
        setLassoPreviewPoints(nextPts);
      }
      return;
    }

    if (selectedTool === 'lasso-fill') {
      const pts = drawPointsRef.current;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 2.5) {
        const nextPts = [...pts, pt];
        drawPointsRef.current = nextPts;
        setLassoFillPreview({
          points: nextPts,
          color: brushColor,
          opacity: brushOpacity,
          layerId: activeLayerId,
        });
      }
      return;
    }

    if (selectedTool === 'camera' && cameraDragLastRef.current) {
      const dx = pt.x - cameraDragLastRef.current.x;
      const dy = pt.y - cameraDragLastRef.current.y;
      cameraDragLastRef.current = pt;
      const cur = evaluateCameraAtFrame(project, currentFrameIndex);
      upsertCameraKeyframe({
        x: Math.round(cur.x + dx),
        y: Math.round(cur.y + dy),
      });
      return;
    }

    if (selectedTool === 'bezier' && bezierDragIdxRef.current !== null) {
      const idx = bezierDragIdxRef.current;
      setBezierAnchors((prev) => prev.map((a, i) => (i === idx ? pt : a)));
      return;
    }

    if (selectedTool === 'symmetry' && draggingSymmetryCenterRef.current) {
      setSymmetryAxis({
        x: Math.max(0, Math.min(project.width, pt.x)),
        y: Math.max(0, Math.min(project.height, pt.y)),
      });
      return;
    }

    if (
      selectedTool === 'pencil' ||
      selectedTool === 'eraser' ||
      selectedTool === 'symmetry' ||
      selectedTool === 'perspective-grid'
    ) {
      let nextPt = pt;
      if (
        selectedTool === 'perspective-grid' &&
        perspectiveSession &&
        perspectiveSnapOriginRef.current
      ) {
        nextPt = snapPointToPerspective(
          perspectiveSnapOriginRef.current,
          pt,
          perspectiveSession
        );
      } else if (stabilizer > 0 && smoothPointRef.current) {
        const alpha = 1 - stabilizer / 11.4;
        nextPt = {
          x: smoothPointRef.current.x + (pt.x - smoothPointRef.current.x) * alpha,
          y: smoothPointRef.current.y + (pt.y - smoothPointRef.current.y) * alpha,
        };
      }
      smoothPointRef.current = nextPt;

      const ringScreen = canvasToViewportOffset(nextPt, vpRect);
      setPointerCircle({
        screenX: ringScreen.x,
        screenY: ringScreen.y,
        rawX: e.clientX - vpRect.left,
        rawY: e.clientY - vpRect.top,
        visible: true,
      });

      const pts = drawPointsRef.current;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(nextPt.x - last.x, nextPt.y - last.y) >= 1.2) {
        const nextPts = [...pts, nextPt];
        drawPointsRef.current = nextPts;
        setActiveStroke((prev) => (prev ? { ...prev, points: nextPts } : null));
      }
    } else if (shapeStartRef.current) {
      const start = shapeStartRef.current;
      const id = '__preview_shape__';
      if (selectedTool === 'rect') {
        setPreviewShape({
          id,
          layerId: activeLayerId,
          type: 'rect',
          x: Math.min(start.x, pt.x),
          y: Math.min(start.y, pt.y),
          width: Math.abs(pt.x - start.x),
          height: Math.abs(pt.y - start.y),
          fill: 'transparent',
          stroke: brushColor,
          strokeWidth: brushSize,
          opacity: brushOpacity,
        });
      } else if (selectedTool === 'circle') {
        const radius = Math.hypot(pt.x - start.x, pt.y - start.y);
        setPreviewShape({
          id,
          layerId: activeLayerId,
          type: 'circle',
          x: start.x,
          y: start.y,
          radius,
          fill: 'transparent',
          stroke: brushColor,
          strokeWidth: brushSize,
          opacity: brushOpacity,
        });
      } else if (selectedTool === 'line') {
        setPreviewShape({
          id,
          layerId: activeLayerId,
          type: 'line',
          x: start.x,
          y: start.y,
          endX: pt.x,
          endY: pt.y,
          fill: 'transparent',
          stroke: brushColor,
          strokeWidth: brushSize,
          opacity: brushOpacity,
        });
      } else if (selectedTool === 'star') {
        const radius = Math.max(18, Math.hypot(pt.x - start.x, pt.y - start.y));
        setPreviewShape({
          id,
          layerId: activeLayerId,
          type: 'star',
          x: start.x,
          y: start.y,
          radius,
          fill: 'transparent',
          stroke: brushColor,
          strokeWidth: brushSize,
          opacity: brushOpacity,
        });
      }
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      gestureRef.current = null;
      if (selectedTool === 'hand' && activePointersRef.current.size === 1) {
        const rem = Array.from(activePointersRef.current.values())[0];
        handLastRef.current = { x: rem.x, y: rem.y };
      } else {
        handLastRef.current = null;
      }
    }
    if (e.pointerType === 'touch') {
      setPointerCircle(null);
    }

    if (selectedTool === 'hand') {
      if (activePointersRef.current.size === 0) {
        handLastRef.current = null;
      }
      return;
    }

    if (selectedTool === 'transform') {
      activeTransformHandleRef.current = null;
      transformDragLastRef.current = null;
      setActiveTransformHandle(null);
      return;
    }

    if (selectedTool === 'motion-path') {
      activeMotionHandleRef.current = null;
      setActiveMotionHandle(null);
      return;
    }

    if (selectedTool === 'smart-light') {
      activeLightHandleRef.current = null;
      setActiveLightHandle(null);
      return;
    }

    if (selectedTool === 'mesh-warp') {
      activeMeshVertexRef.current = null;
      meshLastPtRef.current = null;
      setActiveMeshVertex(null);
      setMeshPushCursor(null);
      return;
    }

    if (selectedTool === 'body-motion') {
      bodyDraggingJointRef.current = null;
      return;
    }

    if (selectedTool === 'bone-puppet') {
      draggingBoneIdRef.current = null;
      return;
    }

    if (floatingPasteId && pasteDragLastRef.current) {
      pasteDragLastRef.current = null;
      commitFrames(project.frames);
      return;
    }

    if (selectedTool === 'camera') {
      cameraDragLastRef.current = null;
      return;
    }

    if (selectedTool === 'bezier') {
      bezierDragIdxRef.current = null;
      return;
    }

    if (selectedTool === 'symmetry' && draggingSymmetryCenterRef.current) {
      draggingSymmetryCenterRef.current = false;
      return;
    }

    if (selectedTool === 'liquify') {
      liquifyLastPtRef.current = null;
      return;
    }

    if (selectedTool === 'gradient') {
      activeGradientHandleRef.current = null;
      setActiveGradientHandle(null);
      return;
    }

    if (selectedTool === 'text') {
      textDragModeRef.current = null;
      textDragLastRef.current = null;
      return;
    }

    if (selectedTool === 'perspective-grid' && perspectiveSession?.activeHandle) {
      setPerspectiveSession((prev) => (prev ? { ...prev, activeHandle: null } : null));
      return;
    }

    if (selectedTool === 'smudge') {
      smudgeLastPtRef.current = null;
      return;
    }

    if (selectedTool === 'clone') {
      isDrawingRef.current = false;
      return;
    }

    if (selectedTool === 'crop') {
      cropDragLastRef.current = null;
      setCropSession((prev) => (prev ? { ...prev, activeHandle: null } : null));
      return;
    }

    if (selectedTool === 'ruler') {
      setRulerSession((prev) => (prev ? { ...prev, activeHandle: null } : null));
      return;
    }

    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (selectedTool === 'marquee') {
      if (marqueePreview) {
        const sel = buildMarqueeSelection(marqueePreview);
        setMarqueePreview(null);
        if (sel) {
          setSelection(sel);
          showToastMsg('Área seleccionada');
        }
      }
      return;
    }

    if (selectedTool === 'polygon') {
      if (polygonPreview) {
        const els = buildPolygonElements(polygonPreview, activeLayerId);
        setPolygonPreview(null);
        if (els.length > 0) {
          const nextFrames = project.frames.map((frame, idx) =>
            idx === currentFrameIndex
              ? { ...frame, elements: [...frame.elements, ...els] }
              : frame
          );
          commitFrames(nextFrames);
        }
      }
      return;
    }

    if (selectedTool === 'pixel') {
      if (pixelStrokePreview) {
        const baked = bakePixelStroke(
          pixelStrokePreview,
          project.width,
          project.height,
          activeLayerId
        );
        setPixelStrokePreview(null);
        pixelCellsSetRef.current.clear();
        if (baked) {
          const nextFrames = project.frames.map((frame, idx) =>
            idx === currentFrameIndex
              ? { ...frame, elements: [...frame.elements, baked] }
              : frame
          );
          commitFrames(nextFrames);
        }
      }
      return;
    }

    if (selectedTool === 'scatter') {
      if (scatterSession) {
        const baked = bakeScatterSession(scatterSession);
        setScatterSession(null);
        const nextFrames = project.frames.map((frame, idx) =>
          idx === currentFrameIndex
            ? { ...frame, elements: [...frame.elements, baked] }
            : frame
        );
        commitFrames(nextFrames);
      }
      return;
    }

    if (selectedTool === 'speedlines') {
      speedlinesDraggingRef.current = false;
      return;
    }

    if (selectedTool === 'cel-shade') {
      celShadeLastPtRef.current = null;
      return;
    }

    if (selectedTool === 'lasso') {
      const poly = drawPointsRef.current;
      drawPointsRef.current = [];
      setLassoPreviewPoints(null);
      if (poly.length > 2) {
        let minX = project.width;
        let minY = project.height;
        let maxX = 0;
        let maxY = 0;
        for (const p of poly) {
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        }
        const bw = maxX - minX;
        const bh = maxY - minY;
        if (bw > 4 && bh > 4) {
          setSelection({
            type: 'lasso',
            bounds: { x: minX, y: minY, width: bw, height: bh },
            polygon: poly,
          });
        }
      }
      return;
    }

    if (selectedTool === 'lasso-fill') {
      const poly = drawPointsRef.current;
      drawPointsRef.current = [];
      setLassoFillPreview(null);
      if (poly.length > 2) {
        const fillEl: CanvasElement = {
          id: `lfill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          layerId: activeLayerId,
          type: 'lasso-fill',
          x: 0,
          y: 0,
          points: poly,
          fill: brushColor,
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: brushOpacity,
        };
        const nextFrames = project.frames.map((frame, idx) =>
          idx === currentFrameIndex
            ? { ...frame, elements: [...frame.elements, fillEl] }
            : frame
        );
        commitFrames(nextFrames);
      }
      return;
    }

    let newEl: CanvasElement | null = null;
    const extraElements: CanvasElement[] = [];
    const id = `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (selectedTool === 'symmetry') {
      const pts = drawPointsRef.current;
      if (pts.length > 0) {
        const symWidth = symmetryEraser ? eraserSize : brushSize;
        newEl = {
          id,
          layerId: activeLayerId,
          type: 'path',
          x: 0,
          y: 0,
          points: pts,
          fill: 'transparent',
          stroke: brushColor,
          strokeWidth: symWidth,
          opacity: brushOpacity,
          brushStyle,
          taperStart,
          taperEnd,
          isEraser: symmetryEraser,
        };
        const mirrored = computeSymmetryStrokes(
          pts,
          symmetryMode,
          symmetryRadialCount,
          symmetryAxis
        );
        mirrored.forEach((mPts, idx) => {
          extraElements.push({
            id: `${id}-sym-${idx}`,
            layerId: activeLayerId,
            type: 'path',
            x: 0,
            y: 0,
            points: mPts,
            fill: 'transparent',
            stroke: brushColor,
            strokeWidth: symWidth,
            opacity: brushOpacity,
            brushStyle,
            taperStart,
            taperEnd,
            isEraser: symmetryEraser,
          });
        });
      }
      drawPointsRef.current = [];
      smoothPointRef.current = null;
      setActiveStroke(null);
    } else if (
      selectedTool === 'pencil' ||
      selectedTool === 'eraser' ||
      selectedTool === 'perspective-grid'
    ) {
      if (drawPointsRef.current.length > 0) {
        newEl = {
          id,
          layerId: activeLayerId,
          type: 'path',
          x: 0,
          y: 0,
          points: drawPointsRef.current,
          fill: 'transparent',
          stroke: brushColor,
          strokeWidth: selectedTool === 'eraser' ? eraserSize : brushSize,
          opacity: brushOpacity,
          brushStyle,
          taperStart,
          taperEnd,
          isEraser: selectedTool === 'eraser',
        };
      }
      drawPointsRef.current = [];
      smoothPointRef.current = null;
      perspectiveSnapOriginRef.current = null;
      setActiveStroke(null);
    } else if (previewShape) {
      newEl = { ...previewShape, id };
      setPreviewShape(null);
      shapeStartRef.current = null;
    }

    if (newEl) {
      const nextFrames = project.frames.map((frame, idx) =>
        idx === currentFrameIndex
          ? { ...frame, elements: [...frame.elements, newEl!, ...extraElements] }
          : frame
      );
      commitFrames(nextFrames);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const cur = viewRef.current;
    if (e.shiftKey) {
      const rotDelta = e.deltaY > 0 ? 5 : -5;
      applySyncedView(cur.zoom, cur.rotation + rotDelta, { x: e.clientX, y: e.clientY });
      return;
    }
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    applySyncedView(cur.zoom * factor, cur.rotation, { x: e.clientX, y: e.clientY });
  };

  // Draggable / Dockable Floating Gear
  const openGearModal = () => {
    setOpenPopover('none');
    setGearSpinDeg((d) => d + 180);
    setGearOpen(true);
  };

  const closeGearModal = () => {
    setGearSpinDeg((d) => d - 180);
    setGearOpen(false);
  };

  const handleToggleGearDock = () => {
    setGearDocked((prev) => {
      const next = !prev;
      if (next) {
        setRightPanelOpen(true);
        showToastMsg('Engranaje anclado al panel derecho');
      } else {
        setGearPos((p) => ({
          x: Math.max(16, Math.min(window.innerWidth - 76, p.x || window.innerWidth - 76)),
          y: Math.max(60, Math.min(window.innerHeight - 140, p.y || 72)),
        }));
        showToastMsg('Engranaje desanclado (flotante)');
      }
      return next;
    });
  };

  const handleGearPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setGearPressed(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    gearDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: gearPos.x,
      origY: gearPos.y,
      moved: false,
    };
  };

  const handleGearPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = gearDragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 10) {
      d.moved = true;
    }
    if (d.moved) {
      const nx = Math.max(12, Math.min(window.innerWidth - 68, d.origX + dx));
      const ny = Math.max(52, Math.min(window.innerHeight - 140, d.origY + dy));
      setDragHoverRightEdge(e.clientX >= window.innerWidth - 52);
      setGearPos({ x: nx, y: ny });
    }
  };

  const handleGearPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const d = gearDragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const wasMoved = d.moved;
    d.active = false;
    d.pointerId = null;
    setGearPressed(false);
    setDragHoverRightEdge(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    if (wasMoved && e.clientX >= window.innerWidth - 52) {
      setGearDocked(true);
      setRightPanelOpen(true);
      showToastMsg('Engranaje anclado al panel derecho');
      return;
    }

    if (!wasMoved) {
      openGearModal();
    }
  };

  const handleGearPointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = gearDragRef.current;
    if (d.pointerId === e.pointerId) {
      d.active = false;
      d.pointerId = null;
    }
    setGearPressed(false);
    setDragHoverRightEdge(false);
  };

  // Customizable Floating UI & Right Anchor Panel Handlers
  const handleToggleFloatingButton = (id: FloatingActionId) => {
    setFloatingButtons((prev) => {
      const existing = prev.find((b) => b.id === id);
      if (existing) {
        return prev.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b));
      }
      const activeCount = prev.filter((b) => b.enabled && !b.docked).length;
      const col = activeCount % 2;
      const row = Math.floor(activeCount / 2);
      return [
        ...prev,
        {
          id,
          x: Math.min(window.innerWidth - 68, 16 + col * 62),
          y: Math.min(window.innerHeight - 140, 140 + row * 62),
          enabled: true,
          docked: false,
        },
      ];
    });
  };

  const handleToggleDockButton = (id: FloatingActionId) => {
    setFloatingButtons((prev) => {
      const existing = prev.find((b) => b.id === id);
      if (!existing) {
        setRightPanelOpen(true);
        return [
          ...prev,
          { id, x: 16, y: 140, enabled: true, docked: true },
        ];
      }
      const nextDocked = !existing.docked;
      if (nextDocked) setRightPanelOpen(true);
      return prev.map((b) =>
        b.id === id
          ? {
              ...b,
              enabled: true,
              docked: nextDocked,
              x: nextDocked ? b.x : Math.max(16, Math.min(window.innerWidth - 110, b.x || 16)),
              y: nextDocked ? b.y : Math.max(72, Math.min(window.innerHeight - 150, b.y || 140)),
            }
          : b
      );
    });
  };

  const handleDockAllToRightPanel = () => {
    setFloatingButtons((prev) =>
      prev.map((b) => (b.enabled ? { ...b, docked: true } : b))
    );
    setGearDocked(true);
    setRightPanelOpen(true);
    showToastMsg('Engranaje e iconos activos anclados al panel derecho');
  };

  const handleResetFloatingPositions = () => {
    let leftIdx = 0;
    setFloatingButtons((prev) =>
      prev.map((b) => {
        const y = 72 + (leftIdx % 6) * 60;
        const x = 14 + Math.floor(leftIdx / 6) * 60;
        leftIdx++;
        return { ...b, x, y };
      })
    );
    showToastMsg('Botones flotantes reordenados');
  };

  const triggerFloatingAction = (id: FloatingActionId) => {
    setOpenPopover('none');
    if (id === 'add-frame') {
      handleAddFrame();
      showToastMsg(`Fotograma ${project.frames.length + 1} añadido`);
      return;
    }
    if (id === 'del-frame') {
      if (project.frames.length <= 1) {
        showToastMsg('Debe quedar al menos 1 fotograma');
        return;
      }
      handleDeleteFrame();
      showToastMsg('Fotograma eliminado');
      return;
    }
    if (id === 'materials') {
      setMaterialsOpen(true);
      return;
    }
    if (id === 'undo') {
      handleUndo();
      return;
    }
    if (id === 'redo') {
      handleRedo();
      return;
    }
    if (id.startsWith('tool:')) {
      const toolId = id.replace('tool:', '') as ToolType;
      handleSelectToolUnified(toolId);
    }
  };

  const handleFloatingBtnPointerDown = (
    id: FloatingActionId,
    pos: { x: number; y: number },
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    floatingDragRef.current = {
      id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
  };

  const handleFloatingBtnPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = floatingDragRef.current;
    if (!d.id || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 6) {
      d.moved = true;
    }
    if (d.moved) {
      const nx = Math.max(10, Math.min(window.innerWidth - 62, d.origX + dx));
      const ny = Math.max(54, Math.min(window.innerHeight - 136, d.origY + dy));
      setDragHoverRightEdge(e.clientX >= window.innerWidth - 52);
      setFloatingButtons((prev) =>
        prev.map((b) => (b.id === d.id ? { ...b, x: nx, y: ny } : b))
      );
    }
  };

  const handleFloatingBtnPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = floatingDragRef.current;
    if (!d.id || d.pointerId !== e.pointerId) return;
    const clickedId = d.id;
    const wasMoved = d.moved;
    floatingDragRef.current.id = null;
    floatingDragRef.current.pointerId = null;
    setDragHoverRightEdge(false);

    if (wasMoved && e.clientX >= window.innerWidth - 52) {
      setFloatingButtons((prev) =>
        prev.map((b) => (b.id === clickedId ? { ...b, docked: true } : b))
      );
      setRightPanelOpen(true);
      showToastMsg('Icono anclado al panel derecho');
      return;
    }

    if (!wasMoved) {
      triggerFloatingAction(clickedId);
    }
  };

  const getFloatingButtonAppearance = (id: FloatingActionId) => {
    if (id === 'add-frame') {
      return {
        icon: <Plus className="w-6 h-6" />,
        title: 'Añadir fotograma rápido',
        className: 'bg-blue-600 hover:bg-blue-500 text-white border-2 border-blue-300/80 shadow-blue-600/35',
      };
    }
    if (id === 'del-frame') {
      return {
        icon: <Minus className="w-6 h-6" />,
        title: 'Eliminar fotograma actual',
        className: 'bg-slate-900 hover:bg-slate-800 text-slate-100 border-2 border-slate-600',
      };
    }
    if (id === 'materials') {
      return {
        icon: <Package className="w-5 h-5" />,
        title: 'Materiales (caras, ojos, bocas, cuerpos)',
        className: 'bg-slate-900/95 hover:bg-slate-800 text-emerald-400 border-2 border-emerald-500/75',
      };
    }
    if (id === 'undo') {
      return {
        icon: <Undo2 className="w-5 h-5" />,
        title: 'Deshacer',
        className: 'bg-slate-900/95 hover:bg-slate-800 text-slate-200 border-2 border-slate-700',
      };
    }
    if (id === 'redo') {
      return {
        icon: <Redo2 className="w-5 h-5" />,
        title: 'Rehacer',
        className: 'bg-slate-900/95 hover:bg-slate-800 text-slate-200 border-2 border-slate-700',
      };
    }
    const toolId = id.replace('tool:', '') as ToolType;
    const isActive = selectedTool === toolId;
    const baseCls = isActive
      ? 'bg-blue-600 text-white border-2 border-blue-300 shadow-blue-600/40'
      : 'bg-slate-900/90 hover:bg-slate-800 text-slate-200 border-2 border-slate-700';

    const iconMap: Record<ToolType, React.ReactNode> = {
      pencil: <Pencil className="w-5 h-5" />,
      eraser: <Eraser className="w-5 h-5" />,
      fill: <PaintBucket className="w-5 h-5" />,
      'auto-fill': <PaintRoller className="w-5 h-5" />,
      'lasso-fill': <Highlighter className="w-5 h-5" />,
      transform: <Maximize2 className="w-5 h-5" />,
      'mesh-warp': <Grid3x3 className="w-5 h-5" />,
      'body-motion': <PersonStanding className="w-5 h-5" />,
      'motion-path': <MoveRight className="w-5 h-5" />,
      'smart-light': <Lightbulb className="w-5 h-5" />,
      effects: <Sparkles className="w-5 h-5" />,
      'bone-puppet': <Bone className="w-5 h-5" />,
      lasso: <Lasso className="w-5 h-5" />,
      wand: <Wand2 className="w-5 h-5" />,
      hand: <Hand className="w-5 h-5" />,
      eyedropper: <Pipette className="w-5 h-5" />,
      line: <Minus className="w-5 h-5" />,
      rect: <Square className="w-5 h-5" />,
      circle: <Circle className="w-5 h-5" />,
      star: <Star className="w-5 h-5" />,
      symmetry: <FlipHorizontal2 className="w-5 h-5" />,
      bezier: <Spline className="w-5 h-5" />,
      camera: <Video className="w-5 h-5" />,
      'perspective-grid': <Compass className="w-5 h-5" />,
      liquify: <Droplet className="w-5 h-5" />,
      gradient: <Contrast className="w-5 h-5" />,
      inbetween: <ArrowLeftRight className="w-5 h-5" />,
      text: <Type className="w-5 h-5" />,
      marquee: <BoxSelect className="w-5 h-5" />,
      smudge: <Fingerprint className="w-5 h-5" />,
      clone: <Stamp className="w-5 h-5" />,
      crop: <Crop className="w-5 h-5" />,
      ruler: <Ruler className="w-5 h-5" />,
      polygon: <Hexagon className="w-5 h-5" />,
      polyline: <Waypoints className="w-5 h-5" />,
      pixel: <Grid2x2 className="w-5 h-5" />,
      scatter: <SprayCan className="w-5 h-5" />,
      'color-adjust': <SlidersHorizontal className="w-5 h-5" />,
      'ref-3d': <Box className="w-5 h-5" />,
      speedlines: <Zap className="w-5 h-5" />,
      'cel-shade': <SunMedium className="w-5 h-5" />,
    };

    return {
      icon: iconMap[toolId],
      title: `Herramienta ${toolId}`,
      className: baseCls,
    };
  };

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;
  const viewModified = zoom !== 1 || Math.round(rotation) !== 0 || pan.x !== 0 || pan.y !== 0 || flipX;
  const referenceDiameterPx = Math.max(4, activeToolSize * baseScale * zoom);
  const currentBrushName =
    BRUSH_PRESETS.find((b) => b.id === brushStyle)?.name ||
    customBrushes.find((c) => c.id === brushStyle)?.name ||
    'Pincel';
  const isFloatingActionAllowed = (id: FloatingActionId) =>
    !isDrawingOnly ||
    (id !== 'add-frame' &&
      id !== 'del-frame' &&
      id !== 'tool:motion-path' &&
      id !== 'tool:auto-fill' &&
      id !== 'tool:camera' &&
      id !== 'tool:inbetween');

  const extraToolIcon = () => {
    switch (selectedTool) {
      case 'fill':
        return <PaintBucket className="w-4 h-4" />;
      case 'auto-fill':
        return <PaintRoller className="w-4 h-4" />;
      case 'lasso-fill':
        return <Highlighter className="w-4 h-4" />;
      case 'transform':
        return <Maximize2 className="w-4 h-4" />;
      case 'mesh-warp':
        return <Grid3x3 className="w-4 h-4" />;
      case 'body-motion':
        return <PersonStanding className="w-4 h-4" />;
      case 'motion-path':
        return <MoveRight className="w-4 h-4" />;
      case 'smart-light':
        return <Lightbulb className="w-4 h-4" />;
      case 'effects':
        return <Sparkles className="w-4 h-4" />;
      case 'bone-puppet':
        return <Bone className="w-4 h-4" />;
      case 'lasso':
        return <Lasso className="w-4 h-4" />;
      case 'wand':
        return <Wand2 className="w-4 h-4" />;
      case 'hand':
        return <Hand className="w-4 h-4" />;
      case 'eyedropper':
        return <Pipette className="w-4 h-4" />;
      case 'line':
        return <Minus className="w-4 h-4" />;
      case 'circle':
        return <Circle className="w-4 h-4" />;
      case 'star':
        return <Star className="w-4 h-4" />;
      case 'rect':
        return <Square className="w-4 h-4" />;
      case 'symmetry':
        return <FlipHorizontal2 className="w-4 h-4" />;
      case 'bezier':
        return <Spline className="w-4 h-4" />;
      case 'camera':
        return <Video className="w-4 h-4" />;
      case 'perspective-grid':
        return <Compass className="w-4 h-4" />;
      case 'liquify':
        return <Droplet className="w-4 h-4" />;
      case 'gradient':
        return <Contrast className="w-4 h-4" />;
      case 'inbetween':
        return <ArrowLeftRight className="w-4 h-4" />;
      case 'text':
        return <Type className="w-4 h-4" />;
      case 'marquee':
        return <BoxSelect className="w-4 h-4" />;
      case 'smudge':
        return <Fingerprint className="w-4 h-4" />;
      case 'clone':
        return <Stamp className="w-4 h-4" />;
      case 'crop':
        return <Crop className="w-4 h-4" />;
      case 'ruler':
        return <Ruler className="w-4 h-4" />;
      case 'polygon':
        return <Hexagon className="w-4 h-4" />;
      case 'polyline':
        return <Waypoints className="w-4 h-4" />;
      case 'pixel':
        return <Grid2x2 className="w-4 h-4" />;
      case 'scatter':
        return <SprayCan className="w-4 h-4" />;
      case 'color-adjust':
        return <SlidersHorizontal className="w-4 h-4" />;
      case 'speedlines':
        return <Zap className="w-4 h-4" />;
      case 'cel-shade':
        return <SunMedium className="w-4 h-4" />;
      case 'ref-3d':
        return <Box className="w-4 h-4" />;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-screen bg-slate-950 text-slate-100 select-none overflow-hidden relative">
      {/* SLIM TOP STATUS STRIP (hidden in Fullscreen) */}
      {!isFullscreen && (
        <header className="h-12 px-3 md:px-5 bg-slate-900/95 border-b border-slate-800/90 flex items-center justify-between gap-2 z-30 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={onGoHome}
              className="p-2 rounded-xl hover:bg-slate-800 text-slate-300 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
              title="Volver al Inicio (JDstudio)"
            >
              <Home className="w-4 h-4" />
            </button>
            <div className="w-9 h-7 rounded-lg bg-black border border-slate-700/80 overflow-hidden hidden sm:flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/file_00000000cf24820e855ae2ee6e812cd9_d0b840f9.png"
                alt="JDstudio"
                className="w-full h-full object-cover scale-150"
              />
            </div>
            <span className="text-xs sm:text-sm font-semibold text-white truncate max-w-[110px] sm:max-w-[200px]">
              {project.name}
            </span>
          </div>

          {!isDrawingOnly ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[36px] transition-colors ${
                  isPlaying ? 'bg-amber-600 text-white' : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span className="font-mono tabular-nums">
                  {currentFrameIndex + 1}/{project.frames.length}
                </span>
              </button>

              <button
                onClick={() => setTimelineVisible((v) => !v)}
                className={`p-2 rounded-xl text-xs font-medium min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors ${
                  timelineVisible
                    ? 'bg-slate-800 text-blue-400'
                    : 'bg-slate-800/50 text-slate-400 hover:text-white'
                }`}
                title="Mostrar u ocultar línea de tiempo"
              >
                <Film className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <span className="text-xs font-semibold text-emerald-400 whitespace-nowrap">
              Solo Dibujo
            </span>
          )}

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => applySyncedView(viewRef.current.zoom * 0.8, viewRef.current.rotation)}
              className="hidden sm:flex p-1.5 rounded-xl bg-slate-800/70 hover:bg-slate-700 text-slate-300 min-h-[36px] min-w-[32px] items-center justify-center transition-colors"
              title="Alejar zoom"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setOpenPopover((p) => (p === 'view' ? 'none' : 'view'))}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-mono tabular-nums flex items-center gap-1.5 min-h-[36px] transition-colors ${
                openPopover === 'view' || viewModified
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                  : 'bg-slate-800/70 text-slate-400 hover:text-white'
              }`}
              title="Ajustar Zoom (hasta 1600%), Rotación e Importar Imagen"
            >
              <span>{Math.round(zoom * 100)}%</span>
              <span aria-hidden="true">·</span>
              <span>{Math.round(rotation)}°</span>
            </button>
            <button
              onClick={() => applySyncedView(viewRef.current.zoom * 1.25, viewRef.current.rotation)}
              className="hidden sm:flex p-1.5 rounded-xl bg-slate-800/70 hover:bg-slate-700 text-slate-300 min-h-[36px] min-w-[32px] items-center justify-center transition-colors"
              title="Acercar zoom (hasta 1600%)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {viewModified && (
              <button
                onClick={handleResetView}
                className="p-1.5 rounded-xl bg-slate-800/70 hover:bg-slate-700 text-blue-300 min-h-[36px] min-w-[32px] flex items-center justify-center transition-colors"
                title="Restablecer vista (100% · 0°)"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={() => setStudio3DOpen(true)}
              className="px-2.5 py-1.5 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/50 text-indigo-200 min-h-[36px] flex items-center gap-1 text-xs font-semibold transition-colors"
              title="Referencia 3D Articulable (.glb, .fbx, .obj, .stl...)"
            >
              <Box className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">3D</span>
            </button>

            <button
              onClick={handleToggleFullscreen}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
              title="Modo Pantalla Completa (ocultar iconos)"
            >
              <Expand className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      {/* MAIN WHITE CANVAS DESK VIEWPORT */}
      <div
        ref={viewportRef}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onPointerLeave={() => setPointerCircle(null)}
        onWheel={handleWheel}
        style={{ touchAction: 'none' }}
        className="flex-1 relative overflow-hidden bg-slate-950 flex items-center justify-center"
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage: 'radial-gradient(rgba(148,163,184,0.35) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        {/* Transformed Paper Canvas */}
        <div
          style={{
            width: project.width * baseScale,
            height: project.height * baseScale,
            transform: `translate(${pan.x}px, ${pan.y}px) rotate(${rotation}deg) scale(${zoom}) scaleX(${flipX ? -1 : 1})`,
            transformOrigin: 'center center',
          }}
          className="relative shadow-[0_12px_48px_rgba(0,0,0,0.65)] ring-1 ring-slate-700/60 bg-white pointer-events-none"
        >
          <canvas
            ref={canvasRef}
            width={project.width}
            height={project.height}
            className="w-full h-full block"
          />
        </div>

        {/* LIVE SIZE REFERENCE CIRCLE WHILE ADJUSTING SLIDER */}
        {isAdjustingSize && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-30">
            <div className="relative flex items-center justify-center">
              <div
                style={{
                  width: referenceDiameterPx,
                  height: referenceDiameterPx,
                  backgroundColor:
                    selectedTool === 'eraser' ? 'rgba(255,255,255,0.45)' : `${brushColor}33`,
                }}
                className="rounded-full border-2 border-slate-900 shadow-[0_0_0_2px_rgba(255,255,255,0.9)] transition-[width,height] duration-75"
              />
              <div className="absolute -bottom-8 whitespace-nowrap bg-slate-900/90 border border-slate-700 text-white text-xs font-mono tabular-nums px-2.5 py-0.5 rounded-lg shadow">
                {selectedTool === 'eraser' ? 'Goma' : currentBrushName}: {activeToolSize} px
              </div>
            </div>
          </div>
        )}

        {/* LIVE TOUCH / CURSOR SIZE RING + STABILIZER TETHER */}
        {pointerCircle?.visible && (selectedTool === 'pencil' || selectedTool === 'eraser') && (
          <>
            {stabilizer > 0 && isDrawingRef.current && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-20">
                <line
                  x1={pointerCircle.rawX}
                  y1={pointerCircle.rawY}
                  x2={pointerCircle.screenX}
                  y2={pointerCircle.screenY}
                  stroke="#3b82f6"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
              </svg>
            )}
            <div
              style={{
                width: referenceDiameterPx,
                height: referenceDiameterPx,
                transform: `translate(${pointerCircle.screenX - referenceDiameterPx / 2}px, ${
                  pointerCircle.screenY - referenceDiameterPx / 2
                }px)`,
              }}
              className="absolute top-0 left-0 rounded-full border border-slate-900/80 shadow-[0_0_0_1px_rgba(255,255,255,0.85)] pointer-events-none z-20"
            />
          </>
        )}

        {/* REFERENCE WINDOW FLOATING OVERLAY */}
        {referenceWindow.open && referenceWindow.dataUrl && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              transform: `translate(${referenceWindow.x}px, ${referenceWindow.y}px)`,
              width: referenceWindow.width,
              height: referenceWindow.height,
              opacity: referenceWindow.opacity,
            }}
            className="absolute top-0 left-0 z-25 bg-slate-900/90 border-2 border-blue-500/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
          >
            <div
              className="flex items-center justify-between px-3 py-1.5 bg-slate-800 cursor-move"
              onPointerDown={(e) => {
                e.stopPropagation();
                const startX = e.clientX;
                const startY = e.clientY;
                const origX = referenceWindow.x;
                const origY = referenceWindow.y;
                const onMove = (me: PointerEvent) => {
                  setReferenceWindow((prev) => ({
                    ...prev,
                    x: Math.max(0, origX + (me.clientX - startX)),
                    y: Math.max(0, origY + (me.clientY - startY)),
                  }));
                };
                const onUp = () => {
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
              }}
            >
              <span className="text-[11px] font-semibold text-white truncate">Referencia</span>
              <button
                onClick={() => setReferenceWindow({ ...referenceWindow, open: false })}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 relative overflow-hidden bg-black/40">
              <img src={referenceWindow.dataUrl} alt="Referencia" className="w-full h-full object-contain pointer-events-none" />
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1 bg-slate-900/95 border-t border-slate-800">
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={referenceWindow.opacity}
                onChange={(e) =>
                  setReferenceWindow((prev) => ({ ...prev, opacity: Number(e.target.value) }))
                }
                className="flex-1 studio-slider"
                title="Opacidad de referencia"
              />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const startX = e.clientX;
                  const startY = e.clientY;
                  const origW = referenceWindow.width;
                  const origH = referenceWindow.height;
                  const onMove = (me: PointerEvent) => {
                    setReferenceWindow((prev) => ({
                      ...prev,
                      width: Math.max(120, Math.min(520, origW + (me.clientX - startX))),
                      height: Math.max(120, Math.min(520, origH + (me.clientY - startY))),
                    }));
                  };
                  const onUp = () => {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                  };
                  window.addEventListener('pointermove', onMove);
                  window.addEventListener('pointerup', onUp);
                }}
                className="w-5 h-5 rounded bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white flex items-center justify-center cursor-nwse-resize shrink-0"
                title="Redimensionar ventana"
              >
                <Maximize2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* BONE PUPPET FLOATING CONTROL BAR */}
        {selectedTool === 'bone-puppet' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[94vw] bg-slate-900/95 border border-indigo-500/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <button
              onClick={() => setBoneMode('place')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                boneMode === 'place'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              + Huesos ({bones.length})
            </button>
            <button
              onClick={handleEnterBoneAnimateMode}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                boneMode === 'animate'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              Mover Marioneta
            </button>
            {bones.length > 0 && (
              <>
                {!isDrawingOnly && (
                  <button
                    onClick={handleNextBonePuppetFrame}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[36px]"
                    title="Guardar pose y animar siguiente fotograma"
                  >
                    + Fotograma
                  </button>
                )}
                {boneMode === 'animate' && (
                  <button
                    onClick={handleApplyBonePuppet}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white whitespace-nowrap min-h-[36px]"
                  >
                    Aplicar
                  </button>
                )}
                <button
                  onClick={() => {
                    setBones([]);
                    setPuppetMesh(null);
                    setSelectedBoneId(null);
                    setBoneMode('place');
                  }}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-300 hover:text-red-300 min-h-[36px] min-w-[36px] flex items-center justify-center"
                  title="Limpiar huesos"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        )}

        {/* Floating Selection Action Strip */}
        {selection &&
          selectedTool !== 'transform' &&
          selectedTool !== 'mesh-warp' &&
          selectedTool !== 'body-motion' &&
          selectedTool !== 'motion-path' &&
          selectedTool !== 'smart-light' &&
          selectedTool !== 'effects' &&
          selectedTool !== 'auto-fill' &&
          !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 bg-slate-900/95 border border-slate-700 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30"
          >
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[36px]"
            >
              <Copy className="w-3.5 h-3.5 text-blue-400" /> Copiar
            </button>
            {clipboard && (
              <button
                onClick={handlePaste}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[36px]"
              >
                <ClipboardPaste className="w-3.5 h-3.5" /> Pegar
              </button>
            )}
            <button
              onClick={handleCutSelection}
              className="px-3 py-1.5 bg-slate-800 hover:bg-red-600/30 text-red-300 text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[36px]"
            >
              <Scissors className="w-3.5 h-3.5" /> Borrar
            </button>
            <button
              onClick={() => setSelection(null)}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl min-h-[36px] min-w-[36px] flex items-center justify-center"
              title="Deseleccionar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Floating Paste / Material / Imported Image Position, Scale & Opacity Banner */}
        {floatingPasteId && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[95vw] bg-slate-900/95 border border-blue-500/60 text-white rounded-2xl px-3 py-1.5 flex items-center gap-2.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="text-xs font-medium whitespace-nowrap hidden md:inline">Arrastra para mover</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-mono text-blue-300 tabular-nums">
                Esc {Math.round(pasteScale * 100)}%
              </span>
              <input
                type="range"
                min={0.1}
                max={3.5}
                step={0.05}
                value={pasteScale}
                onChange={(e) => handleScaleFloatingPaste(Number(e.target.value))}
                className="w-20 sm:w-24 studio-slider"
                title="Escalar elemento"
              />
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                Op {Math.round(pasteOpacity * 100)}%
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={pasteOpacity}
                onChange={(e) => handleOpacityFloatingPaste(Number(e.target.value))}
                className="w-16 sm:w-20 studio-slider"
                title="Opacidad del elemento"
              />
            </div>
            <button
              onClick={() => {
                commitFrames(project.frames);
                activateTransformTool('free');
              }}
              className="px-2.5 py-1 bg-purple-600/80 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[34px] whitespace-nowrap shrink-0"
              title="Girar, inclinar o deformar en 3D"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Rotar/3D
            </button>
            <button
              onClick={() => {
                setFloatingPasteId(null);
                commitFrames(project.frames);
              }}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[34px] whitespace-nowrap shrink-0"
            >
              <Check className="w-3.5 h-3.5" /> Fijar
            </button>
          </div>
        )}

        {/* TRANSFORM FLOATING CONTROL BAR */}
        {selectedTool === 'transform' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[95vw] bg-slate-900/95 border border-purple-500/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            {([
              { id: 'free', label: 'Libre' },
              { id: 'perspective', label: 'Perspectiva' },
              { id: 'warp', label: 'Deformar' },
              { id: 'building', label: 'Edificio 3D' },
              { id: 'tube', label: 'Tubo 3D' },
              { id: 'planet', label: 'Planeta 3D' },
            ] as { id: TransformMode; label: string }[]).map((m) => (
              <button
                key={m.id}
                onClick={() => handleChangeTransformMode(m.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                  transformSession?.mode === m.id
                    ? m.id === 'perspective'
                      ? 'bg-purple-600 text-white'
                      : m.id === 'building' || m.id === 'tube' || m.id === 'planet'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
            {transformSession && (
              <>
                <button
                  onClick={handleResetTransform}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
                  title="Restablecer malla"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={handleApplyTransform}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar
                </button>
              </>
            )}
            <button
              onClick={() => {
                setTransformSession(null);
                setSelectedTool('pencil');
              }}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-300 hover:text-red-300 min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
              title="Cancelar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* MOTION PATH (MOVIMIENTO AUTOMÁTICO) FLOATING CONTROL BAR */}
        {selectedTool === 'motion-path' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 border border-blue-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            {motionPath ? (
              <>
                <div className="flex items-center gap-1 bg-slate-950 rounded-xl p-1 border border-slate-800 shrink-0">
                  <button
                    onClick={() =>
                      setMotionPath((p) => (p ? { ...p, motionMode: 'move' } : null))
                    }
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap min-h-[34px] ${
                      motionPath.motionMode === 'move'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                    title="Desplazar dibujo por la línea"
                  >
                    <MoveRight className="w-3.5 h-3.5" />
                    <span>Mover</span>
                  </button>
                  <button
                    onClick={() =>
                      setMotionPath((p) => (p ? { ...p, motionMode: 'cloth', selectedFrameSlot: 0 } : null))
                    }
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap min-h-[34px] ${
                      motionPath.motionMode === 'cloth'
                        ? 'bg-pink-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                    title="Ondeo automático de capa o bandera"
                  >
                    <Wind className="w-3.5 h-3.5" />
                    <span>Capa/Bandera</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 bg-slate-950 rounded-xl p-1 border border-slate-800 shrink-0">
                  {([
                    { id: 'line', label: 'Recta', icon: MoveRight },
                    { id: 'curve', label: 'Curva', icon: Spline },
                    { id: 'circle', label: 'Círculo', icon: Circle },
                    { id: 'square', label: 'Cuadro', icon: Square },
                    { id: 'spiral', label: 'Espiral', icon: Shell },
                    { id: 'helix', label: 'Hélice', icon: Waves },
                    { id: 'figure8', label: 'Infinito', icon: InfinityIcon },
                    { id: 'bounce', label: 'Rebote', icon: Activity },
                    { id: 'zigzag', label: 'Zig-Zag', icon: Zap },
                    { id: 'star', label: 'Estrella', icon: Star },
                  ] as { id: MotionPathShape; label: string; icon: React.ComponentType<{ className?: string }> }[]).map((s) => {
                    const Icon = s.icon;
                    const active = motionPath.shape === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => handleChangeMotionShape(s.id)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap min-h-[34px] ${
                          active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                        }`}
                        title={s.label}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{s.label}</span>
                      </button>
                    );
                  })}
                </div>

                {motionPath.shape === 'curve' && (
                  <div className="flex items-center gap-1 bg-slate-950 rounded-xl p-1 border border-purple-500/40 shrink-0">
                    <button
                      onClick={handleAddCurveControlPoint}
                      disabled={motionPath.controlPoints.length >= 5}
                      className="px-2 py-1 rounded-lg bg-purple-600/80 hover:bg-purple-500 disabled:opacity-40 text-white text-[11px] font-semibold whitespace-nowrap min-h-[32px]"
                      title="Añadir nodo deformable"
                    >
                      +Nodo
                    </button>
                    {motionPath.controlPoints.length > 1 && (
                      <button
                        onClick={handleRemoveCurveControlPoint}
                        className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-semibold min-h-[32px]"
                        title="Quitar último nodo"
                      >
                        -
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1 bg-slate-950 rounded-xl p-1 border border-slate-800 shrink-0">
                  <button
                    onClick={() =>
                      setMotionPath((p) =>
                        p
                          ? {
                              ...p,
                              steps: Math.max(2, p.steps - 2),
                              selectedFrameSlot:
                                p.selectedFrameSlot !== null && p.selectedFrameSlot >= Math.max(2, p.steps - 2)
                                  ? 0
                                  : p.selectedFrameSlot,
                            }
                          : null
                      )
                    }
                    className="w-7 h-7 rounded-lg bg-slate-800 text-slate-200 flex items-center justify-center text-xs font-bold"
                  >
                    -
                  </button>
                  <span className="px-1.5 text-xs font-mono tabular-nums text-white whitespace-nowrap">
                    {motionPath.steps}f
                  </span>
                  <button
                    onClick={() =>
                      setMotionPath((p) => (p ? { ...p, steps: Math.min(36, p.steps + 2) } : null))
                    }
                    className="w-7 h-7 rounded-lg bg-slate-800 text-slate-200 flex items-center justify-center text-xs font-bold"
                  >
                    +
                  </button>
                </div>

                {motionPath.selectedFrameSlot !== null && (
                  <span className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0">
                    F{motionPath.selectedFrameSlot + 1}
                  </span>
                )}

                {Object.keys(motionPath.frameOverrides).length > 0 && (
                  <button
                    onClick={() =>
                      setMotionPath((p) =>
                        p ? { ...p, frameOverrides: {}, selectedFrameSlot: null } : null
                      )
                    }
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-pink-300 min-h-[34px] min-w-[34px] flex items-center justify-center shrink-0"
                    title="Restablecer frames arrastrados en la trayectoria"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  onClick={() =>
                    setMotionPath((p) =>
                      p ? { ...p, easing: p.easing === 'linear' ? 'smooth' : 'linear' } : null
                    )
                  }
                  className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-200 whitespace-nowrap min-h-[36px]"
                >
                  {motionPath.easing === 'linear' ? 'Lineal' : 'Suave'}
                </button>

                <button
                  onClick={handleGenerateMotionFrames}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" /> Animar
                </button>
              </>
            ) : (
              <button
                onClick={() => activateMotionPathTool()}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 text-white whitespace-nowrap min-h-[36px]"
              >
                Detectar dibujo
              </button>
            )}
            <button
              onClick={() => {
                setMotionPath(null);
                setSelectedTool('pencil');
              }}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-300 hover:text-red-300 min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
              title="Salir de movimiento automático"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* SMART LIGHTING (FOQUITO) FLOATING CONTROL BAR */}
        {selectedTool === 'smart-light' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 border border-amber-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-2 shadow-2xl z-30 overflow-x-auto"
          >
            {smartLightSession ? (
              <>
                <div className="flex items-center gap-1 bg-slate-950 rounded-xl p-1 border border-slate-800 shrink-0">
                  {(['soft', 'cel'] as SmartLightMode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() =>
                        updateSmartLightSession((prev) => ({ ...prev, mode: m }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap min-h-[34px] ${
                        smartLightSession.mode === m
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {m === 'soft' ? 'Suave' : 'Cel'}
                    </button>
                  ))}
                </div>

                {/* Light bulb color tint dots */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {['#ffe8a3', '#ffffff', '#93c5fd', '#f9a8d4', '#fdba74'].map((hex) => {
                    const selLight =
                      smartLightSession.lights.find(
                        (l) => l.id === smartLightSession.selectedLightId
                      ) || smartLightSession.lights[0];
                    const active = selLight?.color.toLowerCase() === hex;
                    return (
                      <button
                        key={hex}
                        onClick={() =>
                          updateSmartLightSession((prev) => ({
                            ...prev,
                            lights: prev.lights.map((l) =>
                              l.id === prev.selectedLightId ? { ...l, color: hex } : l
                            ),
                          }))
                        }
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-full border-2 shrink-0 ${
                          active ? 'border-amber-400 scale-110' : 'border-slate-700'
                        }`}
                        title="Color de luz"
                      />
                    );
                  })}
                </div>

                {/* Shadow depth slider */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] font-medium text-slate-300 hidden sm:inline">
                    Sombra
                  </span>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={smartLightSession.shadowDepth}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateSmartLightSession((prev) => ({ ...prev, shadowDepth: val }));
                    }}
                    className="w-16 sm:w-20 studio-slider"
                    title="Intensidad de sombra"
                  />
                </div>

                {smartLightSession.lights.length < 3 && (
                  <button
                    onClick={() =>
                      updateSmartLightSession((prev) => {
                        const newId = `light-${Date.now()}`;
                        return {
                          ...prev,
                          selectedLightId: newId,
                          lights: [
                            ...prev.lights,
                            {
                              id: newId,
                              x: Math.round(project.width * 0.72),
                              y: Math.round(project.height * 0.28),
                              radius: Math.max(220, Math.round(project.width * 0.45)),
                              color: '#93c5fd',
                              intensity: 0.9,
                            },
                          ],
                        };
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1"
                    title="Agregar otro foquito"
                  >
                    <Plus className="w-3.5 h-3.5" /> Luz
                  </button>
                )}

                {smartLightSession.lights.length > 1 && (
                  <button
                    onClick={() =>
                      updateSmartLightSession((prev) => {
                        const rem = prev.lights.filter((l) => l.id !== prev.selectedLightId);
                        return {
                          ...prev,
                          lights: rem,
                          selectedLightId: rem[0].id,
                        };
                      })
                    }
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-300 hover:text-red-300 min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
                    title="Eliminar foquito seleccionado"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                {!isDrawingOnly && project.frames.length > 1 && (
                  <button
                    onClick={() => setLightScopeOpen((o) => !o)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap min-h-[36px] flex items-center gap-1 ${
                      lightScopeOpen || lightScopeMode !== 'current'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-800 border-slate-700 text-slate-200'
                    }`}
                    title="Elegir en qué fotogramas aplicar el foquito"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span className="font-mono tabular-nums">
                      {lightScopeMode === 'current'
                        ? `F${currentFrameIndex + 1}`
                        : lightScopeMode === 'all'
                        ? `Todos (${project.frames.length})`
                        : lightScopeMode === 'count'
                        ? `${lightScopeCount} fot.`
                        : `${lightCustomFrames.length} sel.`}
                    </span>
                  </button>
                )}

                <button
                  onClick={handleApplySmartLight}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar
                </button>
              </>
            ) : (
              <button
                onClick={activateSmartLightTool}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500 text-slate-950 whitespace-nowrap min-h-[36px]"
              >
                Detectar relleno
              </button>
            )}
            <button
              onClick={() => {
                setSmartLightSession(null);
                setLightScopeOpen(false);
                setSelectedTool('pencil');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 hover:text-red-200 text-xs font-semibold min-h-[36px] flex items-center gap-1 shrink-0"
              title="Cancelar iluminación"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cancelar</span>
            </button>
          </div>
        )}

        {/* SMART LIGHT FRAME SCOPE DROPDOWN DRAWER */}
        {selectedTool === 'smart-light' &&
          smartLightSession &&
          lightScopeOpen &&
          !isDrawingOnly &&
          project.frames.length > 1 &&
          !isPlaying && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-16 left-1/2 -translate-x-1/2 w-[92vw] max-w-md bg-slate-900/95 backdrop-blur-md border border-amber-500/50 rounded-2xl p-3 shadow-2xl z-30 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-200">
                  Aplicar foquito en fotogramas
                </span>
                <button
                  onClick={() => setLightScopeOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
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
                    onClick={() => setLightScopeMode(opt.id)}
                    className={`py-2 px-2 rounded-xl text-[11px] font-semibold whitespace-nowrap min-h-[36px] ${
                      lightScopeMode === opt.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {lightScopeMode === 'count' && (
                <div className="flex items-center justify-between bg-slate-950 rounded-xl px-3 py-1.5 border border-slate-800">
                  <span className="text-xs text-slate-300">
                    Desde F{currentFrameIndex + 1} hasta F
                    {Math.min(project.frames.length, currentFrameIndex + lightScopeCount)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setLightScopeCount((c) => Math.max(1, c - 1))}
                      className="w-8 h-8 rounded-lg bg-slate-800 text-white font-bold"
                    >
                      -
                    </button>
                    <span className="text-xs font-mono tabular-nums text-amber-400 w-8 text-center">
                      {lightScopeCount}
                    </span>
                    <button
                      onClick={() =>
                        setLightScopeCount((c) =>
                          Math.min(project.frames.length - currentFrameIndex, c + 1)
                        )
                      }
                      className="w-8 h-8 rounded-lg bg-slate-800 text-white font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {lightScopeMode === 'custom' && (
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pt-0.5">
                  {project.frames.map((frame, idx) => {
                    const picked = lightCustomFrames.includes(idx);
                    return (
                      <button
                        key={frame.id}
                        onClick={() =>
                          setLightCustomFrames((prev) =>
                            prev.includes(idx)
                              ? prev.filter((x) => x !== idx)
                              : [...prev, idx]
                          )
                        }
                        className={`min-w-[36px] h-9 px-2 rounded-lg text-xs font-mono tabular-nums font-semibold border ${
                          picked
                            ? 'bg-amber-500 border-amber-300 text-slate-950'
                            : 'bg-slate-950 border-slate-700 text-slate-400'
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

        {/* MESH DEFORMATION FLOATING BAR (Deformación de Malla) */}
        {selectedTool === 'mesh-warp' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-teal-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-teal-300 whitespace-nowrap px-1">
              <Grid3x3 className="w-4 h-4" />
              <span className="hidden sm:inline">Malla</span>
            </span>

            {meshWarpSession ? (
              <>
                <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
                  {([3, 4, 5, 6] as MeshGridSize[]).map((sz) => (
                    <button
                      key={sz}
                      onClick={() => handleChangeMeshGridSize(sz)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold whitespace-nowrap min-h-[32px] ${
                        meshWarpSession.gridSize === sz
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      title={`Malla ${sz}×${sz} puntos`}
                    >
                      {sz}×{sz}
                    </button>
                  ))}
                </div>

                <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
                  {(
                    [
                      { id: 'vertex', label: 'Nodos' },
                      { id: 'soft', label: 'Suave' },
                      { id: 'push', label: 'Empujar' },
                    ] as { id: MeshWarpMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => handleChangeMeshMode(m.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                        meshWarpSession.interactionMode === m.id
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {meshWarpSession.interactionMode === 'push' && (
                  <div className="flex items-center gap-1.5 shrink-0 px-1">
                    <span className="text-[11px] text-slate-300 hidden sm:inline">Radio</span>
                    <input
                      type="range"
                      min={28}
                      max={240}
                      step={4}
                      value={meshWarpSession.pushRadius}
                      onChange={(e) => {
                        const r = Number(e.target.value);
                        setMeshWarpSession((prev) => (prev ? { ...prev, pushRadius: r } : null));
                      }}
                      className="w-16 sm:w-20 studio-slider"
                      title="Radio de empuje"
                    />
                  </div>
                )}

                <button
                  onClick={handleResetMeshWarp}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
                  title="Restablecer malla"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  onClick={handleApplyMeshWarp}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar
                </button>
              </>
            ) : (
              <button
                onClick={() => activateMeshWarpTool()}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-teal-600 text-white whitespace-nowrap min-h-[36px]"
              >
                Capturar dibujo
              </button>
            )}

            <button
              onClick={() => {
                setMeshWarpSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 hover:text-red-200 text-xs font-semibold min-h-[36px] flex items-center gap-1 shrink-0"
              title="Cancelar deformación"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cancelar</span>
            </button>
          </div>
        )}

        {/* BODY / STICKMAN MOTION PRESETS FLOATING PANEL (Cuerpo Auto) */}
        {selectedTool === 'body-motion' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 w-[95vw] max-w-2xl bg-slate-900/95 backdrop-blur-md border border-blue-500/60 rounded-2xl p-2.5 shadow-2xl z-30 space-y-2"
          >
            {bodyRig ? (
              <>
                {/* Row 1: Detection summary + Playback & Calibration controls */}
                <div className="flex items-center justify-between gap-1.5 overflow-x-auto pb-0.5">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <PersonStanding className="w-4 h-4 text-blue-400 shrink-0" />
                    <span className="text-xs font-semibold text-white whitespace-nowrap">
                      {bodyRig.summary}
                    </span>
                    <button
                      onClick={activateBodyMotionTool}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 min-h-[32px] min-w-[32px] flex items-center justify-center"
                      title="Volver a detectar cuerpo"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isDrawingOnly && (
                      <button
                        onClick={() => {
                          setBodyEditJointsMode(false);
                          setBodyPreviewPlaying((p) => !p);
                        }}
                        className={`px-2.5 py-1 rounded-xl text-xs font-semibold flex items-center gap-1 min-h-[32px] whitespace-nowrap ${
                          bodyPreviewPlaying && !bodyEditJointsMode
                            ? 'bg-amber-600 text-white'
                            : 'bg-blue-600 text-white'
                        }`}
                      >
                        {bodyPreviewPlaying && !bodyEditJointsMode ? (
                          <>
                            <Pause className="w-3.5 h-3.5" /> Pausar
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" /> Probar
                          </>
                        )}
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setBodyEditJointsMode((m) => {
                          const next = !m;
                          if (next) {
                            setBodyPreviewPlaying(false);
                            setBodyShowBones(true);
                          }
                          return next;
                        });
                      }}
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold min-h-[32px] whitespace-nowrap border ${
                        bodyEditJointsMode
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-800 border-slate-700 text-slate-200'
                      }`}
                      title="Arrastra las articulaciones sobre tu dibujo para afinar el esqueleto"
                    >
                      Ajustar juntas
                    </button>

                    <button
                      onClick={() => setBodyDirection((d) => (d === 1 ? -1 : 1))}
                      className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold min-h-[32px] whitespace-nowrap"
                      title="Invertir dirección del movimiento"
                    >
                      {bodyDirection === 1 ? 'Der →' : '← Izq'}
                    </button>

                    <button
                      onClick={() => setBodyShowBones((s) => !s)}
                      className={`px-2 py-1 rounded-xl text-xs font-semibold min-h-[32px] whitespace-nowrap border ${
                        bodyShowBones
                          ? 'bg-slate-800 border-slate-700 text-slate-200'
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}
                      title="Mostrar u ocultar esqueleto guía"
                    >
                      {bodyShowBones ? 'Huesos' : 'Ocultar'}
                    </button>
                  </div>
                </div>

                {/* Row 2: Programmed Body Movement Presets */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {BODY_MOTION_PRESETS.map((preset) => {
                    const active = bodyPreset === preset.id && !bodyEditJointsMode;
                    return (
                      <button
                        key={preset.id}
                        onClick={() => handleSelectBodyPreset(preset.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] transition-colors shrink-0 ${
                          active
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {/* Row 3: Intensity, Frame Count / Phase Scrubber & Apply Actions */}
                <div className="flex items-center justify-between gap-2 overflow-x-auto pt-0.5">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800">
                      {[
                        { val: 0.65, label: 'Suave' },
                        { val: 1, label: 'Normal' },
                        { val: 1.35, label: 'Fuerte' },
                      ].map((lvl) => (
                        <button
                          key={lvl.label}
                          onClick={() => setBodyIntensity(lvl.val)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[30px] ${
                            Math.abs(bodyIntensity - lvl.val) < 0.05
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>

                    {!isDrawingOnly && (
                      <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800">
                        {[6, 8, 12].map((cnt) => (
                          <button
                            key={cnt}
                            onClick={() => setBodyFrameCount(cnt)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-mono tabular-nums font-semibold whitespace-nowrap min-h-[30px] ${
                              bodyFrameCount === cnt
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title={`Generar ${cnt} fotogramas`}
                          >
                            {cnt}f
                          </button>
                        ))}
                      </div>
                    )}

                    {(!bodyPreviewPlaying || isDrawingOnly) && !bodyEditJointsMode && (
                      <div className="flex items-center gap-1.5 px-1">
                        <span className="text-[11px] text-slate-300 whitespace-nowrap">Pose</span>
                        <input
                          type="range"
                          min={0}
                          max={0.99}
                          step={0.02}
                          value={bodyPreviewPhase}
                          onChange={(e) => setBodyPreviewPhase(Number(e.target.value))}
                          className="w-20 sm:w-24 studio-slider"
                          title="Elegir momento exacto de la pose"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleApplyBodyMotion(false)}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white whitespace-nowrap min-h-[36px]"
                      title="Aplicar solo esta pose al fotograma actual"
                    >
                      Solo pose
                    </button>

                    {!isDrawingOnly && (
                      <button
                        onClick={() => handleApplyBodyMotion(true)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Animar {bodyFrameCount} fot.
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setBodyRig(null);
                        setSelectedTool('pencil');
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 hover:text-red-200 text-xs font-semibold min-h-[36px] flex items-center gap-1"
                      title="Cancelar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  Dibuja un cuerpo o stickman para detectar sus articulaciones.
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={activateBodyMotionTool}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 text-white min-h-[36px]"
                  >
                    Detectar cuerpo
                  </button>
                  <button
                    onClick={() => setSelectedTool('pencil')}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-200 min-h-[36px]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* AUTO-FILL FLOATING CONTROL BAR (Relleno Automático) */}
        {selectedTool === 'auto-fill' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-cyan-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-cyan-300 whitespace-nowrap px-1">
              <PaintRoller className="w-4 h-4" />
              <span className="hidden sm:inline">Relleno Auto</span>
            </span>

            {project.frames.length > 1 && (
              <button
                onClick={() => {
                  const candidates = project.frames
                    .map((_, i) => i)
                    .filter((i) => i !== currentFrameIndex);
                  if (candidates.length === 0) return;
                  const currPos = candidates.indexOf(autoFillSourceIdx);
                  const nextSource = candidates[(currPos + 1) % candidates.length];
                  setAutoFillSourceIdx(nextSource);
                  runAutoFillAnalysis(nextSource, autoFillGapClose);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-mono tabular-nums whitespace-nowrap min-h-[36px]"
                title="Cambiar fotograma de referencia"
              >
                Ref: F{autoFillSourceIdx + 1}
              </button>
            )}

            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {[0, 2, 5].map((gap) => (
                <button
                  key={gap}
                  onClick={() => {
                    setAutoFillGapClose(gap);
                    runAutoFillAnalysis(autoFillSourceIdx, gap);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    autoFillGapClose === gap
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title={`Cerrar huecos (${gap}px)`}
                >
                  {gap === 0 ? 'Exacto' : `Hueco ${gap}px`}
                </button>
              ))}
            </div>

            {autoFillSession ? (
              <>
                <button
                  onClick={() =>
                    setAutoFillTapMode((m) => (m === 'paint' ? 'toggle' : 'paint'))
                  }
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 whitespace-nowrap min-h-[36px] flex items-center gap-1.5"
                  title="Cambia qué hace tocar una zona en el lienzo"
                >
                  {autoFillTapMode === 'paint' ? (
                    <>
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/50 shrink-0"
                        style={{ backgroundColor: brushColor }}
                      />
                      <span>Tocar: Pintar</span>
                    </>
                  ) : (
                    <span>Tocar: Act/Desact</span>
                  )}
                </button>

                <span className="text-[11px] font-mono tabular-nums text-cyan-300 px-1 whitespace-nowrap">
                  {autoFillSession.regions.filter((r) => r.enabled).length}/
                  {autoFillSession.regions.length}
                </span>

                <button
                  onClick={() => handleApplyAutoFill(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar
                </button>

                {currentFrameIndex < project.frames.length - 1 && (
                  <button
                    onClick={() => handleApplyAutoFill(true)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white whitespace-nowrap min-h-[36px]"
                    title="Aplicar aquí y propagar automáticamente al resto de fotogramas siguientes"
                  >
                    Cascada F{currentFrameIndex + 1}→{project.frames.length}
                  </button>
                )}
              </>
            ) : (
              <button
                onClick={() => runAutoFillAnalysis(autoFillSourceIdx, autoFillGapClose)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white whitespace-nowrap min-h-[36px]"
              >
                Reanalizar
              </button>
            )}

            <button
              onClick={() => {
                setAutoFillSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 hover:text-red-200 text-xs font-semibold min-h-[36px] flex items-center gap-1 shrink-0"
              title="Cancelar relleno automático"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cancelar</span>
            </button>
          </div>
        )}

        {/* PANEL DE EFECTOS (Resplandor Exterior/Interior y FX) */}
        {selectedTool === 'effects' && effectsSession && !isPlaying && (
          <EffectsPanel
            config={effectsSession.config}
            onChangeConfig={handleChangeEffectsConfig}
            totalFrames={project.frames.length}
            currentFrameIndex={currentFrameIndex}
            isDrawingOnly={isDrawingOnly}
            scopeMode={fxScopeMode}
            onChangeScopeMode={setFxScopeMode}
            scopeCount={fxScopeCount}
            onChangeScopeCount={setFxScopeCount}
            customFrames={fxCustomFrames}
            onToggleCustomFrame={(idx) =>
              setFxCustomFrames((prev) =>
                prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
              )
            }
            onApply={handleApplyEffects}
            onCancel={() => {
              setEffectsSession(null);
              setSelectedTool('pencil');
            }}
          />
        )}

        {/* HERRAMIENTA 1: SIMETRÍA (Espejo / Caleidoscopio en tiempo real) */}
        {selectedTool === 'symmetry' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-blue-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-blue-300 whitespace-nowrap px-1">
              <FlipHorizontal2 className="w-4 h-4" />
              <span className="hidden sm:inline">Simetría</span>
            </span>

            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(
                [
                  { id: 'vertical', label: 'Vertical' },
                  { id: 'horizontal', label: 'Horiz.' },
                  { id: 'quad', label: 'Cuádruple' },
                  { id: 'radial', label: 'Radial' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSymmetryMode(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    symmetryMode === m.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {symmetryMode === 'radial' && (
              <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-800 shrink-0">
                <span className="text-[11px] text-slate-300">Ramas</span>
                <input
                  type="range"
                  min={3}
                  max={12}
                  step={1}
                  value={symmetryRadialCount}
                  onChange={(e) => setSymmetryRadialCount(Number(e.target.value))}
                  className="w-16 studio-slider"
                />
                <span className="text-[11px] font-mono text-blue-400 w-4">{symmetryRadialCount}</span>
              </div>
            )}

            <button
              onClick={() => setSymmetryEraser((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap min-h-[34px] flex items-center gap-1 ${
                symmetryEraser
                  ? 'bg-rose-600/25 border-rose-500 text-rose-200'
                  : 'bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              {symmetryEraser ? <Eraser className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
              <span>{symmetryEraser ? 'Goma' : 'Pincel'}</span>
            </button>

            <button
              onClick={() => setSymmetryAxis({ x: project.width / 2, y: project.height / 2 })}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              title="Centrar eje de simetría"
            >
              Centrar
            </button>

            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Simetría"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA 2: CURVA VECTOR BEZIER */}
        {selectedTool === 'bezier' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-emerald-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-300 whitespace-nowrap px-1">
              <Spline className="w-4 h-4" />
              <span className="hidden sm:inline">Curva Vector</span>
            </span>

            <span className="text-[11px] font-mono text-slate-300 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 whitespace-nowrap">
              {bezierAnchors.length} pts
            </span>

            <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Tensión</span>
              <input
                type="range"
                min={0.1}
                max={1.1}
                step={0.05}
                value={bezierTension}
                onChange={(e) => setBezierTension(Number(e.target.value))}
                className="w-16 studio-slider"
              />
              <span className="text-[11px] font-mono text-emerald-400">{bezierTension.toFixed(2)}</span>
            </div>

            <button
              onClick={() => setBezierClosed((c) => !c)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                bezierClosed
                  ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {bezierClosed ? 'Cerrada' : 'Abierta'}
            </button>

            {bezierClosed && (
              <button
                onClick={() => setBezierFillClosed((f) => !f)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                  bezierFillClosed
                    ? 'bg-blue-600/25 border-blue-500 text-blue-200'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                Rellenar
              </button>
            )}

            <button
              onClick={() => setBezierAnchors((prev) => prev.slice(0, -1))}
              disabled={bezierAnchors.length === 0}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              title="Quitar último punto"
            >
              -Punto
            </button>

            <button
              onClick={() => {
                setBezierAnchors([]);
                setActiveBezierIdx(null);
              }}
              disabled={bezierAnchors.length === 0}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Limpiar
            </button>

            <button
              onClick={handleBakeBezierCurve}
              disabled={bezierAnchors.length < 2}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Trazar
            </button>

            <button
              onClick={() => {
                setBezierAnchors([]);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Curva Vector"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA 3: CÁMARA 2D KEYFRAMABLE */}
        {selectedTool === 'camera' && !isPlaying && (() => {
          const cam = evaluateCameraAtFrame(project, currentFrameIndex);
          const hasKf = Boolean(
            project.cameraKeyframes?.some((k) => k.frameIndex === currentFrameIndex)
          );
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-sky-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
            >
              <span className="flex items-center gap-1 text-xs font-semibold text-sky-300 whitespace-nowrap px-1">
                <Video className="w-4 h-4" />
                <span className="hidden sm:inline">Cámara 2D</span>
              </span>

              <button
                onClick={() =>
                  onUpdateProject({
                    ...project,
                    cameraEnabled: !project.cameraEnabled,
                    updatedAt: Date.now(),
                  })
                }
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                  project.cameraEnabled
                    ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {project.cameraEnabled ? 'Activa' : 'Pausada'}
              </button>

              <div className="flex items-center gap-1.5 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
                <span className="text-[11px] text-slate-300">Zoom</span>
                <input
                  type="range"
                  min={0.4}
                  max={3.0}
                  step={0.05}
                  value={cam.zoom}
                  onChange={(e) => upsertCameraKeyframe({ zoom: Number(e.target.value) })}
                  className="w-16 studio-slider"
                />
                <span className="text-[11px] font-mono text-sky-400 w-9">{cam.zoom.toFixed(2)}x</span>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
                <span className="text-[11px] text-slate-300">Rot</span>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  step={1}
                  value={Math.round(cam.rotation)}
                  onChange={(e) => upsertCameraKeyframe({ rotation: Number(e.target.value) })}
                  className="w-14 studio-slider"
                />
                <span className="text-[11px] font-mono text-sky-400 w-8">{Math.round(cam.rotation)}°</span>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
                <span className="text-[11px] text-slate-300">Temblor</span>
                <input
                  type="range"
                  min={0}
                  max={30}
                  step={1}
                  value={Math.round(cam.shake)}
                  onChange={(e) => upsertCameraKeyframe({ shake: Number(e.target.value) })}
                  className="w-12 studio-slider"
                />
                <span className="text-[11px] font-mono text-sky-400 w-6">{Math.round(cam.shake)}</span>
              </div>

              {hasKf ? (
                <button
                  onClick={removeCameraKeyframeAtCurrent}
                  className="px-2.5 py-1.5 rounded-xl bg-amber-600/25 border border-amber-500/60 text-amber-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                  title="Quitar keyframe de cámara en este fotograma"
                >
                  Quitar Key F{currentFrameIndex + 1}
                </button>
              ) : (
                <button
                  onClick={() => upsertCameraKeyframe({})}
                  className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  + Keyframe F{currentFrameIndex + 1}
                </button>
              )}

              <button
                onClick={() => setCameraPreviewActive((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                  cameraPreviewActive
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-200'
                }`}
              >
                {cameraPreviewActive ? 'Encuadre Real' : 'Vista Previa'}
              </button>

              <button
                onClick={() => upsertCameraKeyframe({ x: 0, y: 0, zoom: 1, rotation: 0, shake: 0 })}
                className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              >
                Reset
              </button>

              <button
                onClick={() => {
                  setCameraPreviewActive(false);
                  setSelectedTool('pencil');
                }}
                className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
                title="Salir de Cámara 2D"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })()}

        {/* NUEVA HERRAMIENTA 1: PERSPECTIVA ASISTIDA (1/2/3 PUNTOS + FORMAS 3D) */}
        {selectedTool === 'perspective-grid' && perspectiveSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-cyan-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-cyan-300 whitespace-nowrap px-1">
              <Compass className="w-4 h-4" />
              <span className="hidden sm:inline">Perspectiva</span>
            </span>

            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(['1pt', '2pt', '3pt'] as PerspectiveMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() =>
                    setPerspectiveSession((p) => (p ? { ...p, mode: m } : null))
                  }
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    perspectiveSession.mode === m
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m === '1pt' ? '1 Pto' : m === '2pt' ? '2 Ptos' : '3 Ptos'}
                </button>
              ))}
            </div>

            <button
              onClick={() =>
                setPerspectiveSession((p) =>
                  p ? { ...p, snapEnabled: !p.snapEnabled } : null
                )
              }
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                perspectiveSession.snapEnabled
                  ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              {perspectiveSession.snapEnabled ? 'Imán ON' : 'Imán OFF'}
            </button>

            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Guías</span>
              <input
                type="range"
                min={6}
                max={20}
                step={2}
                value={perspectiveSession.guideDensity}
                onChange={(e) =>
                  setPerspectiveSession((p) =>
                    p ? { ...p, guideDensity: Number(e.target.value) } : null
                  )
                }
                className="w-14 studio-slider"
              />
            </div>

            {(
              [
                { kind: 'building', label: '+ Edificio' },
                { kind: 'tube', label: '+ Tubo' },
                { kind: 'planet', label: '+ Planeta' },
              ] as const
            ).map((item) => (
              <button
                key={item.kind}
                onClick={() => {
                  const els = generatePerspective3DShape(
                    item.kind,
                    perspectiveSession,
                    project.width,
                    project.height,
                    brushColor,
                    brushSize,
                    brushOpacity,
                    activeLayerId
                  );
                  const nextFrames = project.frames.map((frame, idx) =>
                    idx === currentFrameIndex
                      ? { ...frame, elements: [...frame.elements, ...els] }
                      : frame
                  );
                  commitFrames(nextFrames);
                  showToastMsg(`${item.label.slice(2)} en perspectiva añadido`);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/50 text-indigo-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              >
                {item.label}
              </button>
            ))}

            <button
              onClick={() =>
                setPerspectiveSession(
                  createDefaultPerspectiveSession(project.width, project.height)
                )
              }
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Reset
            </button>

            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Perspectiva"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* NUEVA HERRAMIENTA 2: LICUAR / ESCULPIDO ORGÁNICO */}
        {selectedTool === 'liquify' && liquifySession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-fuchsia-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-fuchsia-300 whitespace-nowrap px-1">
              <Droplet className="w-4 h-4" />
              <span className="hidden sm:inline">Licuar</span>
            </span>

            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(
                [
                  { id: 'push', label: 'Empujar' },
                  { id: 'bloat', label: 'Inflar' },
                  { id: 'pinch', label: 'Contraer' },
                  { id: 'twirl', label: 'Remolino' },
                ] as { id: LiquifyMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    liquifySession.mode = m.id;
                    setLiquifyTick((t) => t + 1);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    liquifySession.mode === m.id
                      ? 'bg-fuchsia-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Radio</span>
              <input
                type="range"
                min={20}
                max={240}
                step={5}
                value={liquifySession.radius}
                onChange={(e) => {
                  liquifySession.radius = Number(e.target.value);
                  setLiquifyTick((t) => t + 1);
                }}
                className="w-16 studio-slider"
              />
              <span className="text-[11px] font-mono text-fuchsia-300 w-7">
                {liquifySession.radius}
              </span>
            </div>

            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Fuerza</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={liquifySession.strength}
                onChange={(e) => {
                  liquifySession.strength = Number(e.target.value);
                  setLiquifyTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
              <span className="text-[11px] font-mono text-fuchsia-300 w-8">
                {Math.round(liquifySession.strength * 100)}%
              </span>
            </div>

            <button
              onClick={() => {
                resetLiquifySession(liquifySession);
                setLiquifyTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Restaurar
            </button>

            <button
              onClick={handleApplyLiquify}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>

            <button
              onClick={() => {
                setLiquifySession(null);
                setLiquifyCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Cancelar Licuar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* NUEVA HERRAMIENTA 3: DEGRADADO INTERACTIVO LINEAL / RADIAL */}
        {selectedTool === 'gradient' && gradientSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-amber-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-amber-300 whitespace-nowrap px-1">
              <Contrast className="w-4 h-4" />
              <span className="hidden sm:inline">Degradado</span>
            </span>

            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(['linear', 'radial'] as GradientMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    const next = { ...gradientSession, mode: m };
                    updateGradientPreview(next);
                    setGradientSession(next);
                    setGradientTick((t) => t + 1);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    gradientSession.mode === m
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m === 'linear' ? 'Lineal' : 'Radial'}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 cursor-pointer shrink-0">
              <span className="text-[11px] text-slate-300">A</span>
              <input
                type="color"
                value={gradientSession.colorA}
                onChange={(e) => {
                  const next = { ...gradientSession, colorA: e.target.value };
                  updateGradientPreview(next);
                  setGradientSession(next);
                  setGradientTick((t) => t + 1);
                }}
                className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
              />
            </label>

            <button
              onClick={() => {
                const next = {
                  ...gradientSession,
                  colorBTransparent: !gradientSession.colorBTransparent,
                };
                updateGradientPreview(next);
                setGradientSession(next);
                setGradientTick((t) => t + 1);
              }}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                gradientSession.colorBTransparent
                  ? 'bg-slate-800 border-slate-700 text-slate-300'
                  : 'bg-blue-600/20 border-blue-500 text-blue-200'
              }`}
            >
              {gradientSession.colorBTransparent ? 'Fin: Transp.' : 'Fin: Color'}
            </button>

            {!gradientSession.colorBTransparent && (
              <label className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 cursor-pointer shrink-0">
                <span className="text-[11px] text-slate-300">B</span>
                <input
                  type="color"
                  value={gradientSession.colorB}
                  onChange={(e) => {
                    const next = { ...gradientSession, colorB: e.target.value };
                    updateGradientPreview(next);
                    setGradientSession(next);
                    setGradientTick((t) => t + 1);
                  }}
                  className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
                />
              </label>
            )}

            <button
              onClick={() => {
                const next = {
                  ...gradientSession,
                  clipToAlpha: !gradientSession.clipToAlpha,
                };
                updateGradientPreview(next);
                setGradientSession(next);
                setGradientTick((t) => t + 1);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                gradientSession.clipToAlpha
                  ? 'bg-indigo-600/30 border-indigo-400 text-indigo-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
              title="Recorta el degradado solo dentro del dibujo existente en la capa"
            >
              {gradientSession.clipToAlpha ? 'Recortado' : 'Lienzo lleno'}
            </button>

            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Opac</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={gradientSession.opacity}
                onChange={(e) => {
                  const next = { ...gradientSession, opacity: Number(e.target.value) };
                  updateGradientPreview(next);
                  setGradientSession(next);
                  setGradientTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>

            <button
              onClick={handleApplyGradient}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>

            <button
              onClick={() => {
                setGradientSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Cancelar Degradado"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* NUEVA HERRAMIENTA 4: INTERCALAR AUTOMÁTICO (TWEENING) */}
        {selectedTool === 'inbetween' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-teal-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-teal-300 whitespace-nowrap px-1">
              <ArrowLeftRight className="w-4 h-4" />
              <span className="hidden sm:inline">Intercalar</span>
            </span>

            <button
              onClick={() => {
                const candidates = project.frames
                  .map((_, i) => i)
                  .filter((i) => i !== currentFrameIndex);
                if (candidates.length === 0) return;
                const pos = candidates.indexOf(inbetweenTargetIdx);
                setInbetweenTargetIdx(candidates[(pos + 1) % candidates.length]);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-mono whitespace-nowrap min-h-[34px]"
              title="Cambiar fotograma destino"
            >
              F{currentFrameIndex + 1} → F{inbetweenTargetIdx + 1}
            </button>

            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Pasos</span>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={inbetweenSteps}
                onChange={(e) => setInbetweenSteps(Number(e.target.value))}
                className="w-16 studio-slider"
              />
              <span className="text-[11px] font-mono text-teal-300 w-4">{inbetweenSteps}</span>
            </div>

            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(
                [
                  { id: 'linear', label: 'Lineal' },
                  { id: 'easeInOut', label: 'Suave' },
                  { id: 'easeIn', label: 'Acel.' },
                  { id: 'easeOut', label: 'Frenar' },
                ] as { id: TweenEasing; label: string }[]
              ).map((e) => (
                <button
                  key={e.id}
                  onClick={() => setInbetweenEasing(e.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    inbetweenEasing === e.id
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {e.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setInbetweenPreviewOn((v) => !v)}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                inbetweenPreviewOn
                  ? 'bg-cyan-600/25 border-cyan-400 text-cyan-200'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              Fantasma
            </button>

            <button
              onClick={handleApplyInbetween}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Generar +{inbetweenSteps}
            </button>

            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Intercalar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* NUEVA HERRAMIENTA 5: TEXTO Y GLOBOS DE CÓMIC */}
        {selectedTool === 'text' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-indigo-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-indigo-300 whitespace-nowrap px-1">
              <Type className="w-4 h-4" />
            </span>

            <input
              type="text"
              value={textConfig.text}
              onChange={(e) =>
                setTextConfig((prev) => ({ ...prev, text: e.target.value }))
              }
              placeholder="Escribe tu texto..."
              className="w-32 sm:w-44 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1 text-xs text-white focus:outline-none focus:border-indigo-400 shrink-0"
            />

            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(
                [
                  { id: 'none', label: 'Libre' },
                  { id: 'speech', label: 'Globo' },
                  { id: 'thought', label: 'Nube' },
                  { id: 'shout', label: 'Grito' },
                  { id: 'box', label: 'Caja' },
                ] as { id: TextBubbleStyle; label: string }[]
              ).map((b) => (
                <button
                  key={b.id}
                  onClick={() =>
                    setTextConfig((prev) => ({ ...prev, bubbleStyle: b.id }))
                  }
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    textConfig.bubbleStyle === b.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <button
              onClick={() =>
                setTextConfig((prev) => ({
                  ...prev,
                  fontFamily:
                    prev.fontFamily === 'comic'
                      ? 'sans'
                      : prev.fontFamily === 'sans'
                      ? 'serif'
                      : prev.fontFamily === 'serif'
                      ? 'mono'
                      : 'comic',
                }))
              }
              className="px-2 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              {textConfig.fontFamily === 'comic'
                ? 'Cómic'
                : textConfig.fontFamily === 'sans'
                ? 'Sans'
                : textConfig.fontFamily === 'serif'
                ? 'Serif'
                : 'Mono'}
            </button>

            <button
              onClick={() => setTextConfig((p) => ({ ...p, bold: !p.bold }))}
              className={`px-2 py-1.5 rounded-xl text-xs font-bold border min-h-[34px] ${
                textConfig.bold
                  ? 'bg-blue-600/25 border-blue-500 text-blue-200'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              B
            </button>

            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Tam</span>
              <input
                type="range"
                min={20}
                max={140}
                step={2}
                value={textConfig.fontSize}
                onChange={(e) =>
                  setTextConfig((p) => ({ ...p, fontSize: Number(e.target.value) }))
                }
                className="w-14 studio-slider"
              />
            </div>

            <label className="flex items-center gap-1 bg-slate-950 px-1.5 py-1 rounded-xl border border-slate-800 cursor-pointer shrink-0">
              <input
                type="color"
                value={textConfig.textColor}
                onChange={(e) =>
                  setTextConfig((p) => ({ ...p, textColor: e.target.value }))
                }
                className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
                title="Color del texto"
              />
            </label>

            <button
              onClick={handleBakeTextBubble}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Colocar
            </button>

            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Texto"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA ESENCIAL 1: MARCO DE SELECCIÓN (RECT / ELIPSE) */}
        {selectedTool === 'marquee' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-sky-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-sky-300 whitespace-nowrap px-1">
              <BoxSelect className="w-4 h-4" />
              <span className="hidden sm:inline">Marco</span>
            </span>
            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(
                [
                  { id: 'rect', label: 'Rectángulo' },
                  { id: 'ellipse', label: 'Elipse' },
                ] as { id: MarqueeShape; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMarqueeShape(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    marqueeShape === m.id
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setMarqueeLockSquare((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                marqueeLockSquare
                  ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              1:1
            </button>
            {selection && (
              <>
                <button
                  onClick={handleCopy}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  Copiar
                </button>
                <button
                  onClick={handleCutSelection}
                  className="px-2.5 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-red-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  Borrar área
                </button>
                <button
                  onClick={() => setSelection(null)}
                  className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  Deselec.
                </button>
              </>
            )}
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Marco"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA ESENCIAL 2: DIFUMINAR (DEDO MEZCLADOR) */}
        {selectedTool === 'smudge' && smudgeSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-cyan-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-cyan-300 whitespace-nowrap px-1">
              <Fingerprint className="w-4 h-4" />
              <span className="hidden sm:inline">Difuminar</span>
            </span>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Radio</span>
              <input
                type="range"
                min={10}
                max={160}
                step={2}
                value={smudgeSession.radius}
                onChange={(e) => {
                  smudgeSession.radius = Number(e.target.value);
                  setSmudgeTick((t) => t + 1);
                }}
                className="w-16 studio-slider"
              />
              <span className="text-[11px] font-mono text-cyan-300 w-7">{smudgeSession.radius}</span>
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Fuerza</span>
              <input
                type="range"
                min={0.15}
                max={0.95}
                step={0.05}
                value={smudgeSession.strength}
                onChange={(e) => {
                  smudgeSession.strength = Number(e.target.value);
                  setSmudgeTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
              <span className="text-[11px] font-mono text-cyan-300 w-8">
                {Math.round(smudgeSession.strength * 100)}%
              </span>
            </div>
            <button
              onClick={() => {
                resetSmudgeSession(smudgeSession);
                setSmudgeTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Restaurar
            </button>
            <button
              onClick={handleApplySmudge}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setSmudgeSession(null);
                setSmudgeCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Cancelar Difuminar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA ESENCIAL 3: TAMPÓN DE CLONAR */}
        {selectedTool === 'clone' && cloneSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-amber-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-amber-300 whitespace-nowrap px-1">
              <Stamp className="w-4 h-4" />
              <span className="hidden sm:inline">Clonar</span>
            </span>
            <button
              onClick={() =>
                setCloneSession({
                  ...cloneSession,
                  pickingSource: !cloneSession.pickingSource,
                })
              }
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                cloneSession.pickingSource
                  ? 'bg-cyan-600 text-white border-cyan-400'
                  : 'bg-slate-800 text-slate-200 border-slate-700'
              }`}
            >
              {cloneSession.pickingSource ? 'Toca origen...' : 'Fijar origen'}
            </button>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Radio</span>
              <input
                type="range"
                min={10}
                max={160}
                step={2}
                value={cloneSession.radius}
                onChange={(e) => {
                  cloneSession.radius = Number(e.target.value);
                  setCloneTick((t) => t + 1);
                }}
                className="w-16 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Opac</span>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={cloneSession.opacity}
                onChange={(e) => {
                  cloneSession.opacity = Number(e.target.value);
                  setCloneTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <button
              onClick={() =>
                setCloneSession({ ...cloneSession, aligned: !cloneSession.aligned })
              }
              className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                cloneSession.aligned
                  ? 'bg-amber-600/25 border-amber-400 text-amber-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {cloneSession.aligned ? 'Alineado' : 'Fijo'}
            </button>
            <button
              onClick={() => {
                resetCloneSession(cloneSession);
                setCloneTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Restaurar
            </button>
            <button
              onClick={handleApplyClone}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setCloneSession(null);
                setCloneCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Cancelar Clonar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA ESENCIAL 4: RECORTAR LIENZO */}
        {selectedTool === 'crop' && cropSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-blue-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-blue-300 whitespace-nowrap px-1">
              <Crop className="w-4 h-4" />
              <span className="hidden sm:inline">Recortar</span>
            </span>
            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(['free', '1:1', '16:9', '9:16', '4:3'] as CropAspectPreset[]).map((a) => (
                <button
                  key={a}
                  onClick={() =>
                    setCropSession((prev) =>
                      prev ? applyAspectToCrop(prev, a, project.width, project.height) : null
                    )
                  }
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    cropSession.aspect === a
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {a === 'free' ? 'Libre' : a}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono text-sky-300 whitespace-nowrap px-1">
              {Math.round(cropSession.width)}×{Math.round(cropSession.height)}
            </span>
            <button
              onClick={handleApplyCrop}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Recortar
            </button>
            <button
              onClick={() => {
                setCropSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Cancelar Recorte"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA ESENCIAL 5: REGLA DE MEDICIÓN Y TRAZO */}
        {selectedTool === 'ruler' && rulerSession && !isPlaying && (() => {
          const metrics = getRulerMetrics(rulerSession);
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-amber-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
            >
              <span className="flex items-center gap-1 text-xs font-semibold text-amber-300 whitespace-nowrap px-1">
                <Ruler className="w-4 h-4" />
                <span className="hidden sm:inline">Regla</span>
              </span>
              <span className="text-xs font-mono text-amber-200 bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-800 whitespace-nowrap">
                {Math.round(metrics.length)} px · {metrics.angleDeg.toFixed(1)}°
              </span>
              <button
                onClick={() =>
                  setRulerSession((p) => (p ? { ...p, snap15: !p.snap15 } : null))
                }
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                  rulerSession.snap15
                    ? 'bg-amber-600/25 border-amber-400 text-amber-200'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                {rulerSession.snap15 ? 'Imán 15° ON' : 'Imán 15°'}
              </button>
              <button
                onClick={handleStampRulerLine}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Trazar línea
              </button>
              <button
                onClick={() => setSelectedTool('pencil')}
                className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
                title="Salir de Regla"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })()}

        {/* HERRAMIENTA ESENCIAL 6: POLÍGONO REGULAR (3..16 LADOS) */}
        {selectedTool === 'polygon' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-violet-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-violet-300 whitespace-nowrap px-1">
              <Hexagon className="w-4 h-4" />
              <span className="hidden sm:inline">Polígono</span>
            </span>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Lados</span>
              <input
                type="range"
                min={3}
                max={16}
                step={1}
                value={polygonSides}
                onChange={(e) => setPolygonSides(Number(e.target.value))}
                className="w-16 studio-slider"
              />
              <span className="text-[11px] font-mono text-violet-300 w-5">{polygonSides}</span>
            </div>
            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(
                [
                  { id: 'stroke', label: 'Borde' },
                  { id: 'fill', label: 'Relleno' },
                  { id: 'both', label: 'Ambos' },
                ] as { id: PolygonFillMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setPolygonFillMode(m.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    polygonFillMode === m.id
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Polígono"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA ESENCIAL 7: POLILÍNEA */}
        {selectedTool === 'polyline' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-emerald-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-300 whitespace-nowrap px-1">
              <Waypoints className="w-4 h-4" />
              <span className="hidden sm:inline">Polilínea</span>
            </span>
            <span className="text-[11px] font-mono text-slate-300 px-1">
              {polylinePoints.length} ptos
            </span>
            <button
              onClick={() => setPolylineClosed((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                polylineClosed
                  ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              Cerrar
            </button>
            {polylineClosed && (
              <button
                onClick={() => setPolylineFillClosed((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                  polylineFillClosed
                    ? 'bg-blue-600/25 border-blue-400 text-blue-200'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                Rellenar
              </button>
            )}
            <button
              onClick={() => setPolylinePoints((prev) => prev.slice(0, -1))}
              disabled={polylinePoints.length === 0}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Deshacer pto
            </button>
            <button
              onClick={handleApplyPolyline}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setPolylinePoints([]);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Polilínea"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA ESENCIAL 8: PIXEL ART */}
        {selectedTool === 'pixel' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-lime-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-lime-300 whitespace-nowrap px-1">
              <Grid2x2 className="w-4 h-4" />
              <span className="hidden sm:inline">Pixel Art</span>
            </span>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Celda</span>
              <input
                type="range"
                min={4}
                max={32}
                step={2}
                value={pixelSize}
                onChange={(e) => setPixelSize(Number(e.target.value))}
                className="w-16 studio-slider"
              />
              <span className="text-[11px] font-mono text-lime-300 w-7">{pixelSize}px</span>
            </div>
            <button
              onClick={() => setPixelEraser((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                pixelEraser
                  ? 'bg-red-600/30 border-red-400 text-red-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {pixelEraser ? 'Goma Pixel' : 'Pincel Pixel'}
            </button>
            <button
              onClick={() => setPixelShowGrid((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                pixelShowGrid
                  ? 'bg-lime-600/25 border-lime-400 text-lime-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              Cuadrícula
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Pixel Art"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA ESENCIAL 9: PINCEL DE PARTÍCULAS */}
        {selectedTool === 'scatter' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-purple-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-purple-300 whitespace-nowrap px-1">
              <SprayCan className="w-4 h-4" />
              <span className="hidden sm:inline">Partículas</span>
            </span>
            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(
                [
                  { id: 'sparks', label: 'Chispas' },
                  { id: 'stars', label: 'Estrellas' },
                  { id: 'bubbles', label: 'Burbujas' },
                  { id: 'snow', label: 'Nieve' },
                  { id: 'confetti', label: 'Confeti' },
                ] as { id: ScatterKind; label: string }[]
              ).map((k) => (
                <button
                  key={k.id}
                  onClick={() => setScatterKind(k.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    scatterKind === k.id
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Radio</span>
              <input
                type="range"
                min={15}
                max={180}
                step={5}
                value={scatterSpread}
                onChange={(e) => setScatterSpread(Number(e.target.value))}
                className="w-14 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Dens</span>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={scatterDensity}
                onChange={(e) => setScatterDensity(Number(e.target.value))}
                className="w-12 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Tam</span>
              <input
                type="range"
                min={4}
                max={34}
                step={2}
                value={scatterSize}
                onChange={(e) => setScatterSize(Number(e.target.value))}
                className="w-12 studio-slider"
              />
            </div>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Partículas"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA ESENCIAL 10: AJUSTE DE COLOR HSL */}
        {selectedTool === 'color-adjust' && colorAdjustSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-pink-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-pink-300 whitespace-nowrap px-1">
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Color HSL</span>
            </span>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Tono</span>
              <input
                type="range"
                min={-180}
                max={180}
                step={5}
                value={colorAdjustSession.hue}
                onChange={(e) => {
                  colorAdjustSession.hue = Number(e.target.value);
                  renderColorAdjustPreview(colorAdjustSession);
                  setColorAdjustTick((t) => t + 1);
                }}
                className="w-16 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Sat</span>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={colorAdjustSession.saturation}
                onChange={(e) => {
                  colorAdjustSession.saturation = Number(e.target.value);
                  renderColorAdjustPreview(colorAdjustSession);
                  setColorAdjustTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Brillo</span>
              <input
                type="range"
                min={-100}
                max={100}
                step={5}
                value={colorAdjustSession.brightness}
                onChange={(e) => {
                  colorAdjustSession.brightness = Number(e.target.value);
                  renderColorAdjustPreview(colorAdjustSession);
                  setColorAdjustTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Contr</span>
              <input
                type="range"
                min={-100}
                max={100}
                step={5}
                value={colorAdjustSession.contrast}
                onChange={(e) => {
                  colorAdjustSession.contrast = Number(e.target.value);
                  renderColorAdjustPreview(colorAdjustSession);
                  setColorAdjustTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <button
              onClick={() => {
                colorAdjustSession.invert = !colorAdjustSession.invert;
                renderColorAdjustPreview(colorAdjustSession);
                setColorAdjustTick((t) => t + 1);
              }}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                colorAdjustSession.invert
                  ? 'bg-pink-600/30 border-pink-400 text-pink-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              Invertir
            </button>
            <button
              onClick={() => {
                colorAdjustSession.hue = 0;
                colorAdjustSession.saturation = 1;
                colorAdjustSession.brightness = 0;
                colorAdjustSession.contrast = 0;
                colorAdjustSession.invert = false;
                renderColorAdjustPreview(colorAdjustSession);
                setColorAdjustTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Reset
            </button>
            <button
              onClick={handleApplyColorAdjust}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setColorAdjustSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Cancelar Color HSL"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA PRO 11: LÍNEAS DE ACCIÓN / IMPACTO (ANIME & DRAGON BALL) */}
        {selectedTool === 'speedlines' && speedlinesSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-amber-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-amber-300 whitespace-nowrap px-1">
              <Zap className="w-4 h-4" />
              <span className="hidden sm:inline">Líneas Acción</span>
            </span>
            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(
                [
                  { id: 'radial', label: 'Radial' },
                  { id: 'parallel', label: 'Paralelo' },
                  { id: 'impact', label: 'Impacto' },
                ] as { id: SpeedlinesMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setSpeedlinesSession((prev) =>
                      prev
                        ? {
                            ...prev,
                            mode: m.id,
                            jagged: m.id === 'impact' ? true : prev.jagged,
                            flashBackground: m.id === 'impact',
                          }
                        : null
                    );
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    speedlinesSession.mode === m.id
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Dens</span>
              <input
                type="range"
                min={20}
                max={140}
                step={4}
                value={speedlinesSession.density}
                onChange={(e) =>
                  setSpeedlinesSession((p) => (p ? { ...p, density: Number(e.target.value) } : null))
                }
                className="w-14 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Gros</span>
              <input
                type="range"
                min={2}
                max={20}
                step={1}
                value={speedlinesSession.thickness}
                onChange={(e) =>
                  setSpeedlinesSession((p) => (p ? { ...p, thickness: Number(e.target.value) } : null))
                }
                className="w-12 studio-slider"
              />
            </div>
            {speedlinesSession.mode === 'parallel' ? (
              <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
                <span className="text-[11px] text-slate-300">Áng</span>
                <input
                  type="range"
                  min={-90}
                  max={90}
                  step={5}
                  value={speedlinesSession.angleDeg}
                  onChange={(e) =>
                    setSpeedlinesSession((p) =>
                      p ? { ...p, angleDeg: Number(e.target.value) } : null
                    )
                  }
                  className="w-12 studio-slider"
                />
              </div>
            ) : (
              <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
                <span className="text-[11px] text-slate-300">Hueco</span>
                <input
                  type="range"
                  min={40}
                  max={Math.round(Math.min(project.width, project.height) * 0.55)}
                  step={10}
                  value={speedlinesSession.innerRadius}
                  onChange={(e) =>
                    setSpeedlinesSession((p) =>
                      p ? { ...p, innerRadius: Number(e.target.value) } : null
                    )
                  }
                  className="w-12 studio-slider"
                />
              </div>
            )}
            <button
              onClick={() =>
                setSpeedlinesSession((p) => (p ? { ...p, jagged: !p.jagged } : null))
              }
              className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                speedlinesSession.jagged
                  ? 'bg-orange-600/30 border-orange-400 text-orange-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
              title="Puntas angulares estilo Dragon Ball / Shonen"
            >
              Shonen
            </button>
            <button
              onClick={() =>
                setSpeedlinesSession((p) => (p ? { ...p, seed: p.seed + 1 } : null))
              }
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              title="Variar trazos"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            {!isDrawingOnly && (
              <button
                onClick={() => handleAnimateSpeedlines(4)}
                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                title="Generar 4 fotogramas animados de líneas de acción"
              >
                Animar 4f
              </button>
            )}
            <button
              onClick={handleApplySpeedlines}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setSpeedlinesSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Salir de Líneas de Acción"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA PRO 12: SOMBRA CEL & CONTRA-LUZ (CLIPPING AUTOMÁTICO) */}
        {selectedTool === 'cel-shade' && celShadeSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-slate-900/95 backdrop-blur-md border border-indigo-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-indigo-300 whitespace-nowrap px-1">
              <SunMedium className="w-4 h-4" />
              <span className="hidden sm:inline">Sombra Cel</span>
            </span>
            <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 shrink-0">
              {(
                [
                  { id: 'shadow', label: 'Cel 1' },
                  { id: 'deep-shadow', label: 'Cel Oscura' },
                  { id: 'rim', label: 'Contra-Luz' },
                ] as { id: CelShadeMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    celShadeSession.mode = m.id;
                    if (m.id === 'rim') celShadeSession.opacity = 0.78;
                    else if (m.id === 'deep-shadow') celShadeSession.opacity = 0.52;
                    else celShadeSession.opacity = 0.38;
                    renderCelShadePreview(celShadeSession);
                    setCelShadeTick((t) => t + 1);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    celShadeSession.mode === m.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                applyDirectionalCelShadow(celShadeSession, 135, 0.36);
                setCelShadeTick((t) => t + 1);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/50 text-amber-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              title="Generar sombra Cel automática en el borde opuesto a la luz"
            >
              Auto Cel ↘
            </button>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Tam</span>
              <input
                type="range"
                min={6}
                max={90}
                step={2}
                value={celShadeSession.brushRadius}
                onChange={(e) => {
                  celShadeSession.brushRadius = Number(e.target.value);
                  setCelShadeTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800 shrink-0">
              <span className="text-[11px] text-slate-300">Opac</span>
              <input
                type="range"
                min={0.15}
                max={0.95}
                step={0.05}
                value={celShadeSession.opacity}
                onChange={(e) => {
                  celShadeSession.opacity = Number(e.target.value);
                  renderCelShadePreview(celShadeSession);
                  setCelShadeTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <button
              onClick={() => setCelShadeEraser((v) => !v)}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                celShadeEraser
                  ? 'bg-red-600/30 border-red-400 text-red-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {celShadeEraser ? 'Borrador' : 'Pintar'}
            </button>
            <button
              onClick={() => {
                clearCelShadeSession(celShadeSession);
                setCelShadeTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Limpiar
            </button>
            <button
              onClick={handleApplyCelShade}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setCelShadeSession(null);
                setCelShadeCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-red-600/30 text-slate-200 min-h-[34px]"
              title="Cancelar Sombra Cel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* RIGHT-SIDE COLLAPSIBLE ANCHOR PANEL (hidden in Fullscreen) */}
        {dragHoverRightEdge && !isFullscreen && (
          <div className="absolute right-0 top-12 bottom-12 w-14 bg-blue-500/20 border-l-2 border-blue-400 pointer-events-none z-20 flex items-center justify-center">
            <Pin className="w-5 h-5 text-blue-300" />
          </div>
        )}

        {!isPlaying && !isFullscreen && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-30 flex items-center"
          >
            {!rightPanelOpen ? (
              <div className="flex flex-col items-end gap-1.5">
                {gearDocked && selectedTool !== 'effects' && (
                  <button
                    onClick={openGearModal}
                    className="w-10 h-11 rounded-l-2xl bg-slate-900/95 hover:bg-slate-800 border border-r-0 border-blue-500/70 text-blue-400 shadow-2xl flex items-center justify-center backdrop-blur-md active:scale-95 transition-transform"
                    title="Abrir panel de herramientas y ajustes"
                  >
                    <Settings
                      style={{ transform: `rotate(${gearSpinDeg}deg)` }}
                      className="w-5 h-5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    />
                  </button>
                )}
                <button
                  onClick={() => setRightPanelOpen(true)}
                  className="w-10 min-h-[58px] rounded-l-2xl bg-slate-900/90 hover:bg-slate-800 border border-r-0 border-slate-700 text-slate-200 shadow-2xl flex flex-col items-center justify-center gap-1 backdrop-blur-md transition-all"
                  title="Mostrar panel derecho de iconos anclados"
                >
                  <PanelRightOpen className="w-4 h-4 text-blue-400" />
                  {(floatingButtons.some(
                    (b) => b.enabled && b.docked && isFloatingActionAllowed(b.id)
                  ) || gearDocked) && (
                    <span className="text-[10px] font-mono tabular-nums text-slate-400">
                      {floatingButtons.filter(
                        (b) => b.enabled && b.docked && isFloatingActionAllowed(b.id)
                      ).length + (gearDocked ? 1 : 0)}
                    </span>
                  )}
                </button>
              </div>
            ) : (
              <div className="mr-2 bg-slate-900/92 backdrop-blur-md border border-slate-700/90 rounded-2xl p-1.5 shadow-2xl flex flex-col items-center gap-1.5 max-h-[68vh]">
                <div className="flex flex-col items-center gap-1 pb-1 border-b border-slate-800 w-full">
                  <button
                    onClick={() => setRightPanelOpen(false)}
                    className="w-10 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
                    title="Ocultar panel derecho"
                  >
                    <PanelRightClose className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setRightPanelEditMode((m) => !m)}
                    className={`w-10 h-8 rounded-xl flex items-center justify-center text-[10px] font-semibold transition-colors ${
                      rightPanelEditMode
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                    title={
                      rightPanelEditMode
                        ? 'Listo (toca un icono para desanclarlo)'
                        : 'Desanclar iconos al lienzo'
                    }
                  >
                    {rightPanelEditMode ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="flex flex-col items-center gap-1.5 overflow-y-auto py-0.5 px-0.5">
                  {gearDocked && selectedTool !== 'effects' && (
                    <button
                      onClick={() => {
                        if (rightPanelEditMode) {
                          handleToggleGearDock();
                        } else {
                          openGearModal();
                        }
                      }}
                      className={`relative w-11 h-11 rounded-xl shadow flex items-center justify-center active:scale-95 transition-all shrink-0 bg-slate-900 hover:bg-slate-800 text-blue-400 border-2 ${
                        rightPanelEditMode ? 'ring-2 ring-amber-400/80 border-amber-400' : 'border-blue-500/70'
                      }`}
                      title={
                        rightPanelEditMode
                          ? 'Toca para desanclar engranaje al lienzo'
                          : 'Abrir menú de herramientas, pinceles y ajustes'
                      }
                    >
                      <Settings
                        style={{ transform: `rotate(${gearSpinDeg}deg)` }}
                        className="w-5 h-5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      />
                    </button>
                  )}
                  {floatingButtons.filter(
                    (b) => b.enabled && b.docked && isFloatingActionAllowed(b.id)
                  ).length === 0 && !gearDocked ? (
                    <button
                      onClick={openGearModal}
                      className="w-11 h-11 rounded-xl border border-dashed border-slate-700 text-slate-500 hover:text-slate-300 flex items-center justify-center"
                      title="Anclar iconos desde el engranaje"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  ) : (
                    floatingButtons
                      .filter(
                        (b) => b.enabled && b.docked && isFloatingActionAllowed(b.id)
                      )
                      .map((btn) => {
                        const ui = getFloatingButtonAppearance(btn.id);
                        return (
                          <button
                            key={btn.id}
                            onClick={() => {
                              if (rightPanelEditMode) {
                                handleToggleDockButton(btn.id);
                                showToastMsg('Icono desanclado (flotante)');
                              } else {
                                triggerFloatingAction(btn.id);
                              }
                            }}
                            className={`relative w-11 h-11 rounded-xl shadow flex items-center justify-center active:scale-95 transition-all shrink-0 ${
                              rightPanelEditMode ? 'ring-2 ring-amber-400/80' : ''
                            } ${ui.className}`}
                            title={
                              rightPanelEditMode
                                ? 'Toca para desanclar al lienzo'
                                : ui.title
                            }
                          >
                            {ui.icon}
                          </button>
                        );
                      })
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Toast Feedback */}
        {toast && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-slate-900/95 border border-slate-700 text-white text-xs font-medium px-4 py-2 rounded-xl shadow-xl pointer-events-none z-30">
            {toast}
          </div>
        )}
      </div>

      {/* COLLAPSIBLE COMPACT TIMELINE STRIP (hidden in Solo Dibujo, Fullscreen, and Effects) */}
      {timelineVisible && !isFullscreen && !isDrawingOnly && selectedTool !== 'effects' && (
        <div className="bg-slate-900/95 border-t border-slate-800 px-3 py-1.5 flex flex-col gap-1.5 z-30 shrink-0">
          {/* Compact Audio Sync Strip */}
          <div className="flex items-center gap-2 text-[11px]">
            {!project.audio ? (
              <label className="px-2.5 py-1 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 font-semibold cursor-pointer flex items-center gap-1.5 shrink-0">
                <Music className="w-3.5 h-3.5" />
                <span>+ Añadir Audio (Auto-Ajuste)</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadAudio(file);
                    e.target.value = '';
                  }}
                />
              </label>
            ) : (
              <>
                <span className="px-2 py-0.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 font-semibold flex items-center gap-1.5 max-w-[140px] truncate shrink-0">
                  <Music className="w-3 h-3 shrink-0" />
                  <span className="truncate">{project.audio.name}</span>
                </span>
                <div className="flex-1 h-5 bg-slate-950 border border-slate-800 rounded-lg px-1.5 flex items-center gap-[2px] overflow-hidden relative">
                  {(project.audio.peaks.length > 0 ? project.audio.peaks : [0.3, 0.7, 0.4, 0.8]).slice(0, 64).map((p, i) => (
                    <div
                      key={i}
                      style={{ height: `${Math.max(18, Math.round(p * 100))}%` }}
                      className="flex-1 bg-emerald-400/70 rounded-full min-w-[2px]"
                    />
                  ))}
                  <div
                    style={{
                      left: `${
                        project.frames.length > 1
                          ? (currentFrameIndex / (project.frames.length - 1)) * 100
                          : 0
                      }%`,
                    }}
                    className="absolute top-0 bottom-0 w-0.5 bg-blue-400 pointer-events-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleUpdateAudio({ syncToAudio: !project.audio?.syncToAudio })}
                  className={`px-2 py-0.5 rounded-lg border font-semibold shrink-0 ${
                    project.audio.syncToAudio
                      ? 'bg-emerald-600/25 border-emerald-500/60 text-emerald-200'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  {project.audio.syncToAudio ? 'Sync ON' : 'Sync OFF'}
                </button>
                <button
                  type="button"
                  onClick={handleFitFramesToAudio}
                  className="px-2 py-0.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-200 font-semibold shrink-0"
                  title="Ajustar número de fotogramas a la duración del audio"
                >
                  Ajustar
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentFrameIndex((i) => Math.max(0, i - 1))}
              disabled={currentFrameIndex === 0}
              className="p-2 rounded-xl bg-slate-800 text-slate-300 disabled:opacity-30 min-h-[40px] min-w-[36px] flex items-center justify-center shrink-0"
              title="Fotograma anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto py-0.5">
              {project.frames.map((frame, idx) => {
                const active = idx === currentFrameIndex;
                const hasCamKf = project.cameraKeyframes?.some((k) => k.frameIndex === idx);
                return (
                  <button
                    key={frame.id}
                    onClick={() => setCurrentFrameIndex(idx)}
                    className={`relative min-w-[44px] h-[40px] px-2.5 rounded-xl border text-xs font-mono tabular-nums font-semibold transition-all shrink-0 flex items-center justify-center ${
                      active
                        ? 'bg-blue-600 border-blue-400 text-white shadow-md shadow-blue-600/30'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {idx + 1}
                    {hasCamKf && (
                      <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-sky-400" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setCurrentFrameIndex((i) => Math.min(project.frames.length - 1, i + 1))}
                disabled={currentFrameIndex >= project.frames.length - 1}
                className="p-2 rounded-xl bg-slate-800 text-slate-300 disabled:opacity-30 min-h-[40px] min-w-[36px] flex items-center justify-center"
                title="Fotograma siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleHoldDuplicateFrame(2)}
                className="px-2 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-300 text-[11px] font-mono font-bold min-h-[40px] flex items-center justify-center"
                title="Exponer en 2s (duplicar fotograma para ritmo clásico)"
              >
                2s
              </button>
              <button
                onClick={handleDuplicateFrame}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center"
                title="Duplicar fotograma"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                onClick={handleAddFrame}
                className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold min-h-[40px] flex items-center gap-1"
                title="Nuevo fotograma"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPOVERS (ABOVE BOTTOM BAR OR TOP-RIGHT IN FULLSCREEN / HEADER) */}
      {openPopover !== 'none' && (
        <div
          className={`fixed ${
            openPopover === 'view' || isFullscreen
              ? 'top-14 right-3 left-3 sm:left-auto sm:w-80'
              : 'bottom-[78px] left-3 right-3 sm:left-auto sm:right-6 sm:w-80'
          } bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-2xl p-4 shadow-2xl z-40 max-h-[75vh] overflow-y-auto`}
          onClick={(e) => e.stopPropagation()}
        >
          {openPopover === 'view' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ZoomIn className="w-4 h-4 text-blue-400" />
                  Vista y Lienzo Sincronizados
                </span>
                <button
                  onClick={() => {
                    handleResetView();
                    setOpenPopover('none');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-blue-300 flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Restablecer
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300">Zoom (15% – 1600%)</span>
                  <span className="font-mono tabular-nums text-blue-400">{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => applySyncedView(Number(e.target.value), viewRef.current.rotation)}
                  className="w-full studio-slider"
                />
                <div className="grid grid-cols-6 gap-1 mt-1.5">
                  {[0.5, 1, 2, 4, 8, 16].map((z) => (
                    <button
                      key={z}
                      onClick={() => applySyncedView(z, viewRef.current.rotation)}
                      className={`py-1.5 rounded-lg text-[10px] font-mono font-semibold border ${
                        Math.abs(zoom - z) < 0.05
                          ? 'bg-blue-600 border-blue-400 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {z * 100}%
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 flex items-center gap-1">
                    <RotateCw className="w-3.5 h-3.5 text-blue-400" /> Rotación
                  </span>
                  <span className="font-mono tabular-nums text-blue-400">{Math.round(rotation)}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={rotation}
                  onChange={(e) => applySyncedView(viewRef.current.zoom, Number(e.target.value))}
                  className="w-full studio-slider"
                />
                <div className="grid grid-cols-5 gap-1 mt-1.5">
                  {[-90, -15, 0, 15, 90].map((deg) => (
                    <button
                      key={deg}
                      onClick={() =>
                        applySyncedView(
                          viewRef.current.zoom,
                          deg === 0 ? 0 : viewRef.current.rotation + deg
                        )
                      }
                      className="py-1.5 rounded-lg text-[10px] font-mono font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
                    >
                      {deg === 0 ? '0°' : deg > 0 ? `+${deg}°` : `${deg}°`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => setFlipX((f) => !f)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                    flipX
                      ? 'bg-blue-600/25 border-blue-500 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" /> Espejo
                </button>
                <label className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                  <ImageIcon className="w-3.5 h-3.5" /> Importar Img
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
                        handleImportImageToCanvas(
                          dataUrl,
                          file.name.replace(/\.[^.]+$/, ''),
                          { createNewLayer: true, opacity: 0.85, scale: 1, fitMode: 'fit' }
                        );
                        setOpenPopover('none');
                      };
                      reader.readAsDataURL(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="border-t border-slate-800 pt-2.5">
                <span className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                  Guías de Encuadre Pro
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'none', label: 'Off' },
                      { id: 'tv-safe', label: 'TV Safe' },
                      { id: 'thirds', label: 'Tercios' },
                      { id: 'turnaround', label: '8 Cab.' },
                      { id: 'center-cross', label: 'Ejes' },
                    ] as { id: GuideOverlayType; label: string }[]
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleChangeGuideOverlay(g.id)}
                      className={`py-1.5 rounded-lg text-[10px] font-semibold border ${
                        guideOverlay === g.id
                          ? 'bg-blue-600 border-blue-400 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {openPopover === 'color' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Color y Paletas</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedTool('eyedropper');
                      setOpenPopover('none');
                      showToastMsg('Toca el lienzo para copiar un color');
                    }}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs text-slate-200 flex items-center gap-1"
                  >
                    <Pipette className="w-3.5 h-3.5" /> Gotero
                  </button>
                  <input
                    type="color"
                    value={brushColor}
                    onChange={(e) => setBrushColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border border-slate-600"
                    title="Selector libre"
                  />
                </div>
              </div>

              {/* Curated Animation Style Palettes */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setPalettePresetFilter('default')}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap border ${
                    palettePresetFilter === 'default'
                      ? 'bg-blue-600 border-blue-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Clásica
                </button>
                {ANIMATION_STYLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPalettePresetFilter(preset.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap border ${
                      palettePresetFilter === preset.id
                        ? 'bg-blue-600 border-blue-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {preset.name.split(' ')[0] === 'Los'
                      ? 'Simpson'
                      : preset.name.split(' ')[0] === 'Drama'
                      ? 'Drama Total'
                      : preset.name.split(' ')[0]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-6 gap-2">
                {(
                  (palettePresetFilter !== 'default' &&
                    ANIMATION_STYLE_PRESETS.find((p) => p.id === palettePresetFilter)?.palette) ||
                  COLOR_SWATCHES
                ).map((hex) => (
                  <button
                    key={hex}
                    onClick={() => {
                      setBrushColor(hex);
                      if (
                        selectedTool === 'eraser' ||
                        selectedTool === 'hand' ||
                        selectedTool === 'transform' ||
                        selectedTool === 'mesh-warp' ||
                        selectedTool === 'body-motion' ||
                        selectedTool === 'motion-path' ||
                        selectedTool === 'smart-light' ||
                        selectedTool === 'effects'
                      ) {
                        handleSelectToolUnified('pencil');
                      }
                      setOpenPopover('none');
                    }}
                    style={{ backgroundColor: hex }}
                    className={`h-10 rounded-xl border-2 transition-transform active:scale-95 ${
                      brushColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-blue-500 scale-105'
                        : 'border-slate-700'
                    }`}
                    title={hex}
                  />
                ))}
              </div>
            </div>
          )}

          {openPopover === 'brush' && (
            <div className="space-y-3.5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                  <div
                    style={{
                      width: Math.max(3, Math.min(40, activeToolSize)),
                      height: Math.max(3, Math.min(40, activeToolSize)),
                      opacity: selectedTool === 'eraser' ? 1 : brushOpacity,
                      backgroundColor: selectedTool === 'eraser' ? '#e2e8f0' : brushColor,
                    }}
                    className="rounded-full border border-slate-900"
                  />
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-200">
                      {selectedTool === 'eraser' ? 'Tamaño de goma' : currentBrushName}
                    </span>
                    <span className="font-mono tabular-nums text-blue-400">{activeToolSize} px</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={80}
                    value={activeToolSize}
                    onPointerDown={() => setIsAdjustingSize(true)}
                    onPointerUp={() => setIsAdjustingSize(false)}
                    onPointerCancel={() => setIsAdjustingSize(false)}
                    onChange={(e) => updateActiveToolSize(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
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
                  onChange={(e) => setBrushOpacity(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-slate-300">Inicio</span>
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
                    onChange={(e) => setTaperStart(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-slate-300">Fin</span>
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
                    onChange={(e) => setTaperEnd(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-200">Estabilizador</span>
                  <span className="font-mono tabular-nums text-blue-400">
                    {stabilizer === 0 ? 'Off' : `Nivel ${stabilizer}`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={stabilizer}
                  onChange={(e) => setStabilizer(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>

              {selectedTool !== 'eraser' && (
                <div className="border-t border-slate-800 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-300">
                      Cambiar Pincel ({BRUSH_PRESETS.length})
                    </span>
                    <span className="text-blue-400 font-medium truncate max-w-[140px]">
                      {currentBrushName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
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
                        onClick={() => setQuickBrushCat(cat)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap border ${
                          quickBrushCat === cat
                            ? 'bg-blue-600 border-blue-400 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {cat === 'Todas'
                          ? 'Todos'
                          : cat === 'Anime y Caricatura'
                          ? 'Anime/Toon'
                          : cat.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                    {BRUSH_PRESETS.filter(
                      (b) => quickBrushCat === 'Todas' || b.category === quickBrushCat
                    ).map((b) => {
                      const active = brushStyle === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            handleSelectBrushStyle(b.id);
                            if (selectedTool !== 'pencil' && selectedTool !== 'symmetry' && selectedTool !== 'perspective-grid') {
                              handleSelectToolUnified('pencil');
                            }
                          }}
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium text-left truncate ${
                            active
                              ? 'bg-blue-600/25 border-blue-500 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          {b.name}
                        </button>
                      );
                    })}
                    {quickBrushCat === 'Todas' &&
                      customBrushes.map((cb) => {
                        const active = brushStyle === cb.id;
                        return (
                          <button
                            key={cb.id}
                            type="button"
                            onClick={() => {
                              handleSelectBrushStyle(cb.id);
                              if (selectedTool !== 'pencil' && selectedTool !== 'symmetry' && selectedTool !== 'perspective-grid') {
                                handleSelectToolUnified('pencil');
                              }
                            }}
                            className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium text-left truncate flex items-center gap-1.5 ${
                              active
                                ? 'bg-blue-600/25 border-blue-500 text-white'
                                : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <img src={cb.dataUrl} alt={cb.name} className="w-3.5 h-3.5 rounded object-cover bg-white shrink-0" />
                            <span className="truncate">{cb.name}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MINIMAL DISTRACTION-FREE CORNER BAR IN FULLSCREEN */}
      {isFullscreen && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-3 right-3 z-40 flex items-center gap-1 bg-slate-900/75 hover:bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl p-1 shadow-2xl"
        >
          <button
            onClick={handleUndo}
            disabled={!canUndo}
            className="w-10 h-10 rounded-xl hover:bg-slate-800 text-slate-200 flex items-center justify-center disabled:opacity-35"
            title="Deshacer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleSelectToolUnified(selectedTool === 'eraser' ? 'pencil' : 'eraser')}
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              selectedTool === 'eraser' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-200'
            }`}
            title={selectedTool === 'eraser' ? 'Cambiar a Pincel' : 'Cambiar a Goma'}
          >
            {selectedTool === 'eraser' ? <Eraser className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setOpenPopover((p) => (p === 'color' ? 'none' : 'color'))}
            className="w-10 h-10 rounded-xl hover:bg-slate-800 flex items-center justify-center"
            title="Color de pincel"
          >
            <span
              className="w-5 h-5 rounded-full border border-white/40"
              style={{ backgroundColor: brushColor }}
            />
          </button>
          <button
            onClick={() => setOpenPopover((p) => (p === 'brush' ? 'none' : 'brush'))}
            className="w-10 h-10 rounded-xl hover:bg-slate-800 text-slate-200 flex items-center justify-center"
            title="Tamaño y opacidad"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          <button
            onClick={() => setGearOpen(true)}
            className="w-10 h-10 rounded-xl hover:bg-slate-800 text-blue-400 flex items-center justify-center"
            title="Herramientas y opciones"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            onClick={handleToggleFullscreen}
            className="w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center"
            title="Salir de Pantalla Completa"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* BOTTOM CLIP STUDIO SIMPLE MODE DOCK (hidden in Fullscreen and Effects) */}
      {!isFullscreen && selectedTool !== 'effects' && (
      <footer className="h-[68px] bg-slate-900/95 backdrop-blur-md border-t border-slate-800 px-2 sm:px-6 flex items-center justify-between gap-1.5 z-40 shrink-0">
        <div className="flex items-center gap-1">
          <button
            onClick={handleUndo}
            disabled={!canUndo}
            className="w-11 h-11 rounded-2xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 flex items-center justify-center disabled:opacity-35 transition-all"
            title="Deshacer"
          >
            <Undo2 className="w-5 h-5" />
          </button>
          <button
            onClick={handleRedo}
            disabled={!canRedo}
            className="w-11 h-11 rounded-2xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 flex items-center justify-center disabled:opacity-35 transition-all"
            title="Rehacer"
          >
            <Redo2 className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1 bg-slate-950/90 p-1 rounded-2xl border border-slate-800">
          <button
            onClick={() => {
              handleSelectToolUnified('pencil');
            }}
            className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[40px] transition-all ${
              selectedTool === 'pencil'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
            title="Pincel"
          >
            <Pencil className="w-4 h-4" />
            <span className="hidden sm:inline">{currentBrushName}</span>
          </button>
          <button
            onClick={() => {
              handleSelectToolUnified('eraser');
            }}
            className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[40px] transition-all ${
              selectedTool === 'eraser'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
            title="Goma de borrado"
          >
            <Eraser className="w-4 h-4" />
            <span className="hidden sm:inline">Goma</span>
          </button>
          {extraToolIcon() && (
            <button
              onClick={() => setGearOpen(true)}
              className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-blue-600/25 text-blue-300 border border-blue-500/40 min-h-[40px] flex items-center justify-center"
              title="Herramienta activa (toca para cambiar)"
            >
              {extraToolIcon()}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setOpenPopover((p) => (p === 'color' ? 'none' : 'color'))}
            className={`w-11 h-11 rounded-2xl border-2 flex items-center justify-center transition-transform active:scale-95 ${
              openPopover === 'color' ? 'border-blue-500' : 'border-slate-700 bg-slate-800'
            }`}
            title="Color de pincel"
          >
            <span
              className="w-7 h-7 rounded-full border border-white/30 shadow-inner"
              style={{ backgroundColor: brushColor }}
            />
          </button>

          <button
            onClick={() => setOpenPopover((p) => (p === 'brush' ? 'none' : 'brush'))}
            className={`px-2.5 h-11 rounded-2xl border flex items-center gap-1.5 text-xs font-mono tabular-nums transition-colors ${
              openPopover === 'brush'
                ? 'bg-blue-600/20 border-blue-500 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200'
            }`}
            title="Tamaño, Opacidad, Inicio/Fin y Estabilizador"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{activeToolSize}px</span>
          </button>
        </div>
      </footer>
      )}

      {/* FREE-FLOATING DRAGGABLE TOUCH BUTTONS (HIDDEN IN FULLSCREEN & EFFECTS) */}
      {!isFullscreen &&
        selectedTool !== 'effects' &&
        floatingButtons
          .filter(
            (b) => b.enabled && !b.docked && isFloatingActionAllowed(b.id)
          )
          .map((btn) => {
            const ui = getFloatingButtonAppearance(btn.id);
            return (
              <button
                key={btn.id}
                onPointerDown={(e) => handleFloatingBtnPointerDown(btn.id, { x: btn.x, y: btn.y }, e)}
                onPointerMove={handleFloatingBtnPointerMove}
                onPointerUp={handleFloatingBtnPointerUp}
                onPointerCancel={handleFloatingBtnPointerUp}
                style={{
                  transform: `translate(${btn.x}px, ${btn.y}px)`,
                  touchAction: 'none',
                }}
                className={`fixed top-0 left-0 z-40 w-12 h-12 rounded-full shadow-2xl flex items-center justify-center cursor-grab active:cursor-grabbing active:scale-95 backdrop-blur-md transition-colors ${ui.className}`}
                title={ui.title}
              >
                {ui.icon}
              </button>
            );
          })}

      {/* DRAGGABLE / DOCKABLE FLOATING GEAR BUTTON (⚙️) (HIDDEN WHEN DOCKED, IN FULLSCREEN & EFFECTS) */}
      {!gearDocked && !isFullscreen && selectedTool !== 'effects' && (
        <button
          onPointerDown={handleGearPointerDown}
          onPointerMove={handleGearPointerMove}
          onPointerUp={handleGearPointerUp}
          onPointerCancel={handleGearPointerCancel}
          onClick={(e) => e.stopPropagation()}
          style={{
            transform: `translate(${gearPos.x}px, ${gearPos.y}px) scale(${gearPressed ? 0.92 : 1})`,
            touchAction: 'none',
          }}
          className="fixed top-0 left-0 z-40 w-14 h-14 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white border-2 border-blue-500/70 shadow-2xl flex items-center justify-center cursor-grab active:cursor-grabbing backdrop-blur-md transition-[background-color,box-shadow] duration-200"
          title="Tocar para desplegar menú, arrastrar para mover o llevar al borde derecho para anclar"
        >
          <Settings
            style={{ transform: `rotate(${gearSpinDeg + (gearPressed ? 24 : 0)}deg)` }}
            className="w-6 h-6 text-blue-400 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
        </button>
      )}

      {/* MATERIALS LIBRARY MODAL */}
      <MaterialsModal
        open={materialsOpen}
        onClose={() => setMaterialsOpen(false)}
        materials={materials}
        selection={selection}
        onSaveMaterial={handleSaveMaterial}
        onInsertMaterial={handleInsertMaterial}
        onDeleteMaterial={handleDeleteMaterial}
      />

      {/* GEAR SETTINGS MODAL */}
      <GearMenuModal
        open={gearOpen}
        onClose={closeGearModal}
        project={project}
        currentFrameIndex={currentFrameIndex}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onionSkin={onionSkin}
        onToggleOnionSkin={() => setOnionSkin((o) => !o)}
        isLooping={isLooping}
        onToggleLoop={() => setIsLooping((l) => !l)}
        onChangeFps={(fps) => onUpdateProject({ ...project, fps, updatedAt: Date.now() })}
        onAddFrame={handleAddFrame}
        onDuplicateFrame={handleDuplicateFrame}
        onDeleteFrame={handleDeleteFrame}
        onClearFrame={handleClearFrame}
        onSelectFrame={(idx) => {
          setCurrentFrameIndex(idx);
          setGearOpen(false);
        }}
        selectedTool={selectedTool}
        onSelectTool={handleSelectToolUnified}
        brushStyle={brushStyle}
        onChangeBrushStyle={handleSelectBrushStyle}
        brushSize={brushSize}
        eraserSize={eraserSize}
        onChangeToolSize={updateActiveToolSize}
        brushOpacity={brushOpacity}
        onChangeBrushOpacity={setBrushOpacity}
        taperStart={taperStart}
        onChangeTaperStart={setTaperStart}
        taperEnd={taperEnd}
        onChangeTaperEnd={setTaperEnd}
        stabilizer={stabilizer}
        onChangeStabilizer={setStabilizer}
        selection={selection}
        clipboard={clipboard}
        onCopy={handleCopy}
        onPaste={handlePaste}
        onCutSelection={handleCutSelection}
        onDeselect={() => setSelection(null)}
        zoom={zoom}
        onChangeZoom={(z) => applySyncedView(z, viewRef.current.rotation)}
        rotation={rotation}
        onChangeRotation={(deg) => applySyncedView(viewRef.current.zoom, deg)}
        flipX={flipX}
        onToggleFlipX={() => setFlipX((f) => !f)}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((g) => !g)}
        onResetView={handleResetView}
        activeLayerId={activeLayerId}
        onSelectLayer={setActiveLayerId}
        onAddLayer={handleAddLayer}
        onDeleteLayer={handleDeleteLayer}
        onToggleLayerVisible={handleToggleLayerVisible}
        onChangeLayerOpacity={handleChangeLayerOpacity}
        floatingButtons={floatingButtons}
        onToggleFloatingButton={handleToggleFloatingButton}
        onToggleDockButton={handleToggleDockButton}
        onDockAllToRightPanel={handleDockAllToRightPanel}
        onResetFloatingPositions={handleResetFloatingPositions}
        onOpenMaterials={() => setMaterialsOpen(true)}
        onExportPng={() => {
          exportFramePng(project, currentFrameIndex);
          showToastMsg('Fotograma PNG descargado');
        }}
        onExportSpriteSheet={() => {
          exportSpriteSheetPng(project);
          showToastMsg('Hoja de sprites PNG descargada');
        }}
        onExportWebM={async () => {
          setIsExportingVideo(true);
          const ok = await exportAnimationWebM(project);
          setIsExportingVideo(false);
          showToastMsg(
            ok
              ? 'Video WebM exportado correctamente'
              : 'Tu navegador no soporta grabación WebM directa'
          );
        }}
        isDrawingOnly={isDrawingOnly}
        onChangeProjectMode={handleChangeProjectMode}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        isExportingVideo={isExportingVideo}
        onGoHome={onGoHome}
        customBrushes={customBrushes}
        onAddCustomBrush={handleAddCustomBrush}
        onDeleteCustomBrush={handleDeleteCustomBrush}
        referenceWindow={referenceWindow}
        onUpdateReferenceWindow={setReferenceWindow}
        onImportImageToCanvas={handleImportImageToCanvas}
        gearDocked={gearDocked}
        onToggleGearDock={handleToggleGearDock}
        uiLayoutMode={uiLayoutMode}
        onUpdateUiLayoutMode={setUiLayoutMode}
        onUploadAudio={handleUploadAudio}
        onUpdateAudio={handleUpdateAudio}
        onRemoveAudio={handleRemoveAudio}
        onFitFramesToAudio={handleFitFramesToAudio}
        onFitFpsToAudio={handleFitFpsToAudio}
        onOpen3DStudio={() => setStudio3DOpen(true)}
        onionSkinConfig={onionSkinConfig}
        onUpdateOnionSkinConfig={handleUpdateOnionSkinConfig}
        guideOverlay={guideOverlay}
        onChangeGuideOverlay={handleChangeGuideOverlay}
        activeStyleId={activeStyleId}
        onApplyStylePreset={handleApplyStylePreset}
        onChangePaperColor={handleChangePaperColor}
        onHoldDuplicateFrame={handleHoldDuplicateFrame}
      />

      {/* 3D REFERENCE & ARTICULATION STUDIO */}
      <ThreeDReferenceStudio
        open={studio3DOpen}
        onClose={() => setStudio3DOpen(false)}
        canvasWidth={project.width}
        canvasHeight={project.height}
        isDrawingOnly={isDrawingOnly}
        onStampPoseTo2DLayer={handleStamp3DPoseTo2DLayer}
        onStampMotionSequenceTo2D={handleStamp3DMotionSequenceTo2D}
        onApply3DPoseTo2DPuppet={handleApply3DPoseTo2DPuppet}
        onRequestDetect2DPose={handleRequestDetect2DPose}
      />
    </div>
  );
};
