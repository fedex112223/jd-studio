import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Undo2, Redo2, Pencil, Eraser, Hand, Settings, Play, Pause,
  Plus, Copy, ChevronLeft, ChevronRight, SlidersHorizontal,
  Square, Circle, Minus, Star, Pipette, RefreshCw, Home, Film,
  PaintBucket, Lasso, Wand2, ClipboardPaste, Scissors, Check, X, Bone,
  Highlighter, Package, Maximize2, MoveRight, PanelRightOpen, PanelRightClose,
  Pin, PinOff, RotateCcw, Lightbulb, Spline, Trash2, Expand, Minimize2, Wind, Sparkles, PaintRoller,
  Grid3x3, PersonStanding
} from 'lucide-react';
import {
  BodyPresetId,
  BoneNode,
  BrushStyle,
  CanvasElement,
  ClipboardData,
  CustomBrush,
  FloatingActionId,
  FloatingButtonConfig,
  Frame,
  FrameScopeMode,
  LayerEffectsConfig,
  MaterialCategory,
  MaterialItem,
  MotionPathMode,
  MotionPathShape,
  Point,
  Project,
  ProjectMode,
  ReferenceWindowConfig,
  SelectionState,
  SmartLightMode,
  ToolType,
  UiLayoutMode,
} from '../types/animation';
import { BRUSH_PRESETS, COLOR_SWATCHES } from '../data/presets';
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
  isPointInQuad,
  sampleMotionPositionAtT,
  TransformMode,
  TransformSession,
} from '../utils/transformMesh';
import { EffectsPanel } from './EffectsPanel';
import { GearMenuModal } from './GearMenuModal';
import { MaterialsModal } from './MaterialsModal';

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
  const pasteBaseSizeRef = useRef<{ width: number; height: number } | null>(null);
  const [lassoPreviewPoints, setLassoPreviewPoints] = useState<Point[] | null>(null);
  const [lassoFillPreview, setLassoFillPreview] = useState<{
    points: Point[];
    color: string;
    opacity: number;
    layerId: string;
  } | null>(null);
  const [marchingAntsOffset, setMarchingAntsOffset] = useState<number>(0);

  const [openPopover, setOpenPopover] = useState<'none' | 'color' | 'brush'>('none');

  // Undo / Redo history
  const [history, setHistory] = useState<Frame[][]>([project.frames]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Viewport Transform
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [flipX, setFlipX] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(false);

  const [gearOpen, setGearOpen] = useState<boolean>(false);
  const [materialsOpen, setMaterialsOpen] = useState<boolean>(false);
  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [toast, setToast] = useState<string>('');
  const [bitmapTick, setBitmapTick] = useState<number>(0);

  const [customBrushes, setCustomBrushes] = useState<CustomBrush[]>([]);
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

  const handleAddCustomBrush = (b: CustomBrush) => {
    setCustomBrushes((prev) => [...prev, b]);
    showToastMsg(`Pincel importado "${b.name}" creado`);
  };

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

  // Draggable Gear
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
    if (!isPlaying || isDrawingOnly) return;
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
  }, [isPlaying, isDrawingOnly, project.fps, project.frames.length, isLooping]);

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

    renderCompositeCanvas(ctx, project.width, project.height, {
      paperColor: project.paperColor,
      layers: project.layers,
      frames: project.frames,
      currentFrameIndex,
      onionSkin: onionSkin && !isPlaying && !isDrawingOnly,
      showGrid,
      activeStroke,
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
    });
  }, [
    isDrawingOnly,
    project.width,
    project.height,
    project.paperColor,
    project.layers,
    project.frames,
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
    setPan({ x: 0, y: 0 });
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
      if (selectedTool === 'motion-path' || selectedTool === 'auto-fill') {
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
    pasteBaseSizeRef.current = { width: w, height: h };
    showToastMsg(`${item.name} insertado: arrastra para mover`);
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
    const isClosed = shape === 'circle' || shape === 'square';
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
        const bakedOther = applyEffectsToFrame(project, idx, layerId, null, config);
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

  const handleSelectToolUnified = (t: ToolType) => {
    if (isDrawingOnly && (t === 'motion-path' || t === 'auto-fill')) {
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
    setSelectedTool(t);
    if (t === 'bone-puppet') {
      setBoneMode('place');
    }
  };

  const normalizeAngleDelta = (deg: number) => {
    let d = deg;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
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
      drawPointsRef.current = [];
      smoothPointRef.current = null;
      shapeStartRef.current = null;
      setActiveStroke(null);
      setPreviewShape(null);
      setLassoPreviewPoints(null);
      setLassoFillPreview(null);
      setPointerCircle(null);

      const pts = Array.from(activePointersRef.current.values());
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const dist = Math.hypot(dx, dy) || 1;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

      gestureRef.current = {
        active: true,
        startMid: mid,
        startDist: dist,
        startAngle: angle,
        startZoom: zoom,
        startRotation: rotation,
        startPan: { ...pan },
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
      const nextZoom = Math.max(0.25, Math.min(4, g.startZoom * (dist / g.startDist)));
      const deltaAngle = normalizeAngleDelta(angle - g.startAngle);
      let nextRot = normalizeAngleDelta(g.startRotation + deltaAngle);
      for (const snap of [0, 90, -90, 180, -180]) {
        if (Math.abs(nextRot - snap) < 2.2) {
          nextRot = snap === -180 ? 180 : snap;
          break;
        }
      }

      setZoom(nextZoom);
      setRotation(nextRot);
      setPan({
        x: g.startPan.x + (mid.x - g.startMid.x),
        y: g.startPan.y + (mid.y - g.startMid.y),
      });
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

    if (!isDrawingRef.current) return;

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

    if (selectedTool === 'pencil' || selectedTool === 'eraser') {
      let nextPt = pt;
      if (stabilizer > 0 && smoothPointRef.current) {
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
    }
    if (e.pointerType === 'touch') {
      setPointerCircle(null);
    }

    if (selectedTool === 'hand') {
      handLastRef.current = null;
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

    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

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
    const id = `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (selectedTool === 'pencil' || selectedTool === 'eraser') {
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
          strokeWidth: activeToolSize,
          opacity: brushOpacity,
          brushStyle,
          taperStart,
          taperEnd,
          isEraser: selectedTool === 'eraser',
        };
      }
      drawPointsRef.current = [];
      smoothPointRef.current = null;
      setActiveStroke(null);
    } else if (previewShape) {
      newEl = { ...previewShape, id };
      setPreviewShape(null);
      shapeStartRef.current = null;
    }

    if (newEl) {
      const nextFrames = project.frames.map((frame, idx) =>
        idx === currentFrameIndex
          ? { ...frame, elements: [...frame.elements, newEl!] }
          : frame
      );
      commitFrames(nextFrames);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((z) => Math.max(0.25, Math.min(4, z * factor)));
  };

  // Draggable Floating Gear
  const handleGearPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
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
    if (Math.hypot(dx, dy) > 6) {
      d.moved = true;
    }
    if (d.moved) {
      const nx = Math.max(12, Math.min(window.innerWidth - 68, d.origX + dx));
      const ny = Math.max(52, Math.min(window.innerHeight - 140, d.origY + dy));
      setGearPos({ x: nx, y: ny });
    }
  };

  const handleGearPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = gearDragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;
    d.pointerId = null;
    if (!d.moved) {
      setOpenPopover('none');
      setGearOpen(true);
    }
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
    setRightPanelOpen(true);
    showToastMsg('Iconos activos anclados al panel derecho');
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
  const currentBrushName = BRUSH_PRESETS.find((b) => b.id === brushStyle)?.name || 'Pincel';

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
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-screen bg-slate-950 text-slate-100 select-none overflow-hidden relative">
      {/* SLIM TOP STATUS STRIP (hidden in Fullscreen) */}
      {!isFullscreen && (
        <header className="h-12 px-3 md:px-5 bg-slate-900/95 border-b border-slate-800/90 flex items-center justify-between gap-2 z-30 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              onClick={onGoHome}
              className="p-2 rounded-xl hover:bg-slate-800 text-slate-300 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
              title="Volver al Inicio"
            >
              <Home className="w-4 h-4" />
            </button>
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

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleResetView}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-mono tabular-nums flex items-center gap-1.5 min-h-[36px] transition-colors ${
                viewModified
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                  : 'bg-slate-800/70 text-slate-400'
              }`}
              title="Restablecer vista (Zoom y Rotación)"
            >
              <span>{Math.round(zoom * 100)}%</span>
              <span aria-hidden="true">·</span>
              <span>{Math.round(rotation)}°</span>
              {viewModified && <RefreshCw className="w-3 h-3" />}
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
                const startX = e.clientX;
                const startY = e.clientY;
                const origX = referenceWindow.x;
                const origY = referenceWindow.y;
                const onMove = (me: PointerEvent) => {
                  setReferenceWindow({
                    ...referenceWindow,
                    x: Math.max(0, origX + (me.clientX - startX)),
                    y: Math.max(0, origY + (me.clientY - startY)),
                  });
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
              <img src={referenceWindow.dataUrl} alt="Referencia" className="w-full h-full object-contain" />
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

        {/* Floating Paste / Material Position & Scale Banner */}
        {floatingPasteId && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[94vw] bg-slate-900/95 border border-blue-500/60 text-white rounded-2xl px-3 py-1.5 flex items-center gap-2.5 shadow-2xl z-30"
          >
            <span className="text-xs font-medium whitespace-nowrap hidden sm:inline">Arrastra para mover</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-mono text-blue-300 tabular-nums">
                {Math.round(pasteScale * 100)}%
              </span>
              <input
                type="range"
                min={0.4}
                max={2.2}
                step={0.05}
                value={pasteScale}
                onChange={(e) => handleScaleFloatingPaste(Number(e.target.value))}
                className="w-24 sm:w-28 studio-slider"
                title="Escalar elemento"
              />
            </div>
            <button
              onClick={() => {
                setFloatingPasteId(null);
                commitFrames(project.frames);
              }}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[34px] whitespace-nowrap"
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
            ] as { id: TransformMode; label: string }[]).map((m) => (
              <button
                key={m.id}
                onClick={() => handleChangeTransformMode(m.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                  transformSession?.mode === m.id
                    ? m.id === 'perspective'
                      ? 'bg-purple-600 text-white'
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
              <button
                onClick={() => setRightPanelOpen(true)}
                className="w-10 min-h-[58px] rounded-l-2xl bg-slate-900/90 hover:bg-slate-800 border border-r-0 border-slate-700 text-slate-200 shadow-2xl flex flex-col items-center justify-center gap-1 backdrop-blur-md transition-all"
                title="Mostrar panel derecho de iconos anclados"
              >
                <PanelRightOpen className="w-4 h-4 text-blue-400" />
                {floatingButtons.some(
                  (b) =>
                    b.enabled &&
                    b.docked &&
                    (!isDrawingOnly ||
                      (b.id !== 'add-frame' &&
                        b.id !== 'del-frame' &&
                        b.id !== 'tool:motion-path' &&
                        b.id !== 'tool:auto-fill'))
                ) && (
                  <span className="text-[10px] font-mono tabular-nums text-slate-400">
                    {
                      floatingButtons.filter(
                        (b) =>
                          b.enabled &&
                          b.docked &&
                          (!isDrawingOnly ||
                            (b.id !== 'add-frame' &&
                              b.id !== 'del-frame' &&
                              b.id !== 'tool:motion-path' &&
                              b.id !== 'tool:auto-fill'))
                      ).length
                    }
                  </span>
                )}
              </button>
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
                  {floatingButtons.filter(
                    (b) =>
                      b.enabled &&
                      b.docked &&
                      (!isDrawingOnly ||
                        (b.id !== 'add-frame' &&
                          b.id !== 'del-frame' &&
                          b.id !== 'tool:motion-path' &&
                          b.id !== 'tool:auto-fill'))
                  ).length === 0 ? (
                    <button
                      onClick={() => setGearOpen(true)}
                      className="w-11 h-11 rounded-xl border border-dashed border-slate-700 text-slate-500 hover:text-slate-300 flex items-center justify-center"
                      title="Anclar iconos desde el engranaje"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  ) : (
                    floatingButtons
                      .filter(
                        (b) =>
                          b.enabled &&
                          b.docked &&
                          (!isDrawingOnly ||
                            (b.id !== 'add-frame' &&
                              b.id !== 'del-frame' &&
                              b.id !== 'tool:motion-path' &&
                              b.id !== 'tool:auto-fill'))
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
        <div className="bg-slate-900/95 border-t border-slate-800 px-3 py-2 flex items-center gap-2 z-30 shrink-0">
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
              return (
                <button
                  key={frame.id}
                  onClick={() => setCurrentFrameIndex(idx)}
                  className={`min-w-[44px] h-[40px] px-2.5 rounded-xl border text-xs font-mono tabular-nums font-semibold transition-all shrink-0 flex items-center justify-center ${
                    active
                      ? 'bg-blue-600 border-blue-400 text-white shadow-md shadow-blue-600/30'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {idx + 1}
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
      )}

      {/* POPOVERS (ABOVE BOTTOM BAR OR TOP-RIGHT IN FULLSCREEN) */}
      {openPopover !== 'none' && (
        <div
          className={`fixed ${
            isFullscreen ? 'top-16 right-3 left-3 sm:left-auto sm:w-80' : 'bottom-[78px] left-3 right-3 sm:left-auto sm:right-6 sm:w-80'
          } bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-2xl p-4 shadow-2xl z-40`}
          onClick={(e) => e.stopPropagation()}
        >
          {openPopover === 'color' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Color de Pincel</span>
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
              <div className="grid grid-cols-6 gap-2">
                {COLOR_SWATCHES.map((hex) => (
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
            (b) =>
              b.enabled &&
              !b.docked &&
              (!isDrawingOnly ||
                (b.id !== 'add-frame' &&
                  b.id !== 'del-frame' &&
                  b.id !== 'tool:motion-path' &&
                  b.id !== 'tool:auto-fill'))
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

      {/* DRAGGABLE FLOATING GEAR BUTTON (⚙️) (HIDDEN IN FULLSCREEN & EFFECTS) */}
      {!isFullscreen && selectedTool !== 'effects' && (
        <button
          onPointerDown={handleGearPointerDown}
          onPointerMove={handleGearPointerMove}
          onPointerUp={handleGearPointerUp}
          onPointerCancel={handleGearPointerUp}
          style={{
            transform: `translate(${gearPos.x}px, ${gearPos.y}px)`,
            touchAction: 'none',
          }}
          className="fixed top-0 left-0 z-40 w-14 h-14 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white border-2 border-blue-500/70 shadow-2xl flex items-center justify-center cursor-grab active:cursor-grabbing active:scale-95 backdrop-blur-md"
          title="Arrastrar o tocar para abrir herramientas, pinceles, interfaz libre y opciones"
        >
          <Settings className="w-6 h-6 text-blue-400" />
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
        onClose={() => setGearOpen(false)}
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
        onChangeZoom={setZoom}
        rotation={rotation}
        onChangeRotation={setRotation}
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
        referenceWindow={referenceWindow}
        onUpdateReferenceWindow={setReferenceWindow}
        uiLayoutMode={uiLayoutMode}
        onUpdateUiLayoutMode={setUiLayoutMode}
      />
    </div>
  );
};
