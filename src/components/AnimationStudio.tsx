import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Undo2, Redo2, Pencil, Eraser, Hand, Settings, Play, Pause,
  Plus, Copy, ChevronLeft, ChevronRight, SlidersHorizontal,
  Square, Circle, Minus, Star, Pipette, RefreshCw, Home, Film,
  PaintBucket, Lasso, Wand2, ClipboardPaste, Scissors, Check, X, Bone,
  Highlighter, Package, Maximize2, MoveRight, PanelLeftOpen, PanelLeftClose, PanelRightOpen, PanelRightClose,
  Pin, PinOff, RotateCcw, RotateCw, Lightbulb, Spline, Trash2, Expand, Minimize2, Wind, Sparkles, PaintRoller,
  Grid3x3, PersonStanding, Shell, Waves, Infinity as InfinityIcon, Activity, Zap, ZoomIn, ZoomOut,
  FlipHorizontal2, Image as ImageIcon, Video, Music, Compass, Droplet, Contrast, ArrowLeftRight, Type,
  Grid, Monitor,
  BoxSelect, Fingerprint, Stamp, Crop, Ruler, Hexagon, Waypoints, Grid2x2, SprayCan, Box, SunMedium,
  Move, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Layers, Eye, EyeOff,
  Ghost, Orbit, Table2, TrendingUp, Palette, Maximize, Disc,
  SplitSquareVertical, FlipHorizontal, CloudSun, Camera, Merge, Timer,
  SwatchBook, ListChecks, MessageSquarePlus, Sparkle, Repeat,
  ShieldAlert, Award, Moon,
  Rotate3d, Lock, Unlock, CopyPlus, Volume2, Download, GripHorizontal, Crosshair, Route, Loader2,
  Triangle, ArrowUpRight, Cloud, CircleDot, Link2, Gauge
} from 'lucide-react';
import {
  EditableNumericBadge,
  brushSizeToSliderPos,
  sliderPosToBrushSize,
} from './EditableNumericBadge';
import {
  clampFrameExposure,
  clampGlobalSpeedMultiplier,
  computeTimelineTiming,
  findFrameIndexAtTime,
} from '../utils/speedTiming';
import {
  AnimationStyleId,
  AnimationStylePreset,
  ArtSubLayer,
  BodyPresetId,
  BoneNode,
  BrushCategory,
  BrushStyle,
  CameraKeyframe,
  CanvasElement,
  ClipboardData,
  CompositorNode,
  CompositorNodeKind,
  CropAspectPreset,
  CustomBrush,
  DynamicColorSwatch,
  FloatingActionId,
  FloatingButtonConfig,
  Frame,
  FramePegPose,
  DynamicBackgroundConfig,
  DynamicBackgroundId,
  FrameScopeMode,
  GradientMode,
  GuideOverlayType,
  LayerBlendMode,
  LayerEffectsConfig,
  LayerLiveTransform,
  LayerMeta,
  LayerObjectMotionMode,
  LayerPegTransform,
  LiquifyMode,
  MarqueeShape,
  MasterControllerPreset,
  MaterialCategory,
  MaterialItem,
  MeshCutLine,
  MotionPathMode,
  MotionPathShape,
  MultiplaneCameraConfig,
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
  SpeedCurvePresetId,
  StudioInteractionSettings,
  StudioKeybind,
  StudioKeybindCommand,
  KeybindAction,
  SymmetryMode,
  TextBubbleStyle,
  ToolType,
  TweenEasing,
  UiLayoutMode,
} from '../types/animation';
import {
  formatKeyComboDisplay,
  loadStoredKeybinds,
  normalizeKeyboardEventToCombo,
  resetStoredKeybinds,
  saveStoredKeybinds,
} from '../utils/keybinds';
import {
  analyzeAudioFile,
  buildSmoothCurvePoints,
  computeTargetFpsForAudio,
  computeTargetFramesForAudio,
  evaluateCameraAtFrame,
} from '../utils/audioSync';
import {
  loadMaterialsFromDevice,
  saveMaterialsToDevice,
} from '../utils/deviceStorage';
import { parseAndImportJdFile } from '../utils/jdImporter';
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
  appendPingPongFrames,
  applyDopeSheetAllHold,
  applyDopeSheetHoldFrame,
  ArcTrackerSession,
  AutoOutlineMode,
  AutoOutlineSession,
  bakeAutoOutlineSession,
  bakeChromaKeySession,
  bakeHalftoneBrushSession,
  bakeRecolorSingleFrame,
  bakeSquashStretchSession,
  ChromaKeySession,
  cleanLayerVectorElements,
  clearHalftoneBrushSession,
  computeLayerArcPath,
  createArcTrackerSession,
  createAutoOutlineSession,
  createChromaKeySession,
  createHalftoneBrushSession,
  createRecolorSession,
  createShiftTraceSession,
  createSquashStretchSession,
  EasingPresetId,
  fillHalftoneWholeLayer,
  generateBezierEasedFrames,
  getEasingPresetHandles,
  HalftoneBrushSession,
  HalftonePatternKind,
  KeyframeEasingSession,
  pickChromaColorFromCanvas,
  pickRecolorSourceAtPoint,
  RecolorSession,
  refreshHalftonePattern,
  renderAutoOutlinePreview,
  renderChromaKeyPreview,
  renderRecolorPreview,
  renderSquashStretchPreview,
  reverseTimelineFrames,
  ShiftTraceSession,
  SquashPivot,
  SquashStretchSession,
  stepHalftoneBrushStroke,
} from '../utils/modernProTools';
import {
  applyBatchFrameOperation,
  applyBpmBeatHoldsToFrames,
  applyColorTintToLayerElements,
  bakeCutoutRectSession,
  bakeDefringeSession,
  bakeElementsWithAlphaLock,
  bakeGroundShadowSession,
  bakeMotionSmearSession,
  bakeSfxStampElement,
  bakeSkyBgSession,
  BatchFrameOp,
  blendLastFramesIntoFirst,
  clearLayerInFrames,
  ColorHarmonyMode,
  computeColorHarmonySwatches,
  computeFramesPerBeat,
  createCustomGhostSession,
  createCutoutRectSession,
  createDefringeSession,
  createGroundShadowSession,
  createMotionSmearSession,
  createSkyBgSession,
  createSplitWipeSession,
  CustomGhostSession,
  CutoutRectSession,
  DefringeSession,
  duplicateLayerInFrames,
  flattenVisibleLayersInFrames,
  generateCameraShakeKeyframes,
  getSkyBgDefaults,
  GroundShadowSession,
  LoopSeamConfig,
  mergeLayerDownInFrames,
  mergeLayerUpInFrames,
  MotionSmearSession,
  QuickLayerTransformOp,
  renderCutoutRectPreview,
  renderDefringePreview,
  renderGroundShadowPreview,
  renderMotionSmearPreview,
  renderSkyBgPreview,
  SFX_PRESET_LABELS,
  SfxStampConfig,
  SkyBgPreset,
  SkyBgSession,
  SplitWipeSession,
  transformLayerElements,
  flipLayerAroundBBox,
  centerLayerArtOnCanvas,
  fitLayerArtToCanvas,
  scaleLayerStrokeWidth,
  smoothAllLayerVectorStrokes,
  moveLayerElementsSubLayer,
  createLayerSilhouetteElements,
  cycleLayerPaletteHues,
  simplifyLayerVectorStrokes,
  convertLayerStrokesToDashed,
  duplicateLayerDoubleOutline,
  closeOpenVectorPathsOnLayer,
  shiftLayerColorTemperature,
  adjustLayerColorVibrance,
  rotateLayerArt90,
  autoSplitLineAndColorSubLayers,
  rasterizeLayerToBitmap,
  applyMicroJitterToLayer,
} from '../utils/superProTools';
import {
  bakeRotate3D2DSession,
  bakeRotate3D2DSequence,
  createRotate3D2DSession,
  Rotate3D2DSession,
} from '../utils/rotate3dTo2d';
import {
  bakeMeshRegionsToSeparateLayers,
  bakePuppetToCanvas,
  captureExactLayerPuppetMesh,
  captureLayerPuppetMesh,
  captureMultiLayerPuppetMeshes,
  findNearestBone,
  PuppetMeshData,
  slicePuppetMeshWithLine,
  solveBoneIK,
  splitBonesAcrossCutLine,
} from '../utils/bonePuppet';
import {
  applyAffine2DPoint,
  clearAllBitmapCaches,
  computeLayerElementsBounds,
  copyFromActiveLayer,
  createEraseMaskElement,
  evaluateLayerLiveTransform,
  exportAnimationWebM,
  exportFramePng,
  exportFrameSvg,
  exportSpriteSheetPng,
  getEffectiveLayerPeg,
  getLayerDefaultPivot,
  getLayerWorldPegInfo,
  hydrateBitmaps,
  invertAffine2D,
  makeLocalPegMatrix,
  performFloodFill,
  performMagicWand,
  registerBitmapCanvas,
  registerCustomBrushCanvas,
  renderCompositeCanvas,
  screenToCanvas,
  VideoExportProgress,
  VideoFpsPreset,
  VideoResolutionPreset,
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
  clearEffectsSessionLoopBank,
  clearLiveLayerEffectsCache,
  createDefaultLayerLiveTransform,
  createEffectsSession,
  EffectsSession,
  getEffectsSessionLoopFrame,
  hasAnyEnabledEffect,
  hasAnyLoopingEffect,
  renderEffectsPreview,
} from '../utils/layerEffects';
import {
  AutoFillSession,
  bakeAutoFillSession,
  createAutoFillSession,
  renderAutoFillPreview,
} from '../utils/autoFill';
import {
  BODY_JOINT_LABELS,
  BODY_MOTION_PRESETS,
  detectDrawnBody,
  DetectedBodyRig,
  evaluateBodyPresetPose,
} from '../utils/bodyDetector';
import {
  AnchorPinMode,
  assembleAutoRigForLayer,
  AutoRigStyle,
  BonePhysicsMemory,
  ChainInertiaConfig,
  createBonePhysicsMemory,
  generateBodyActionFramesForRig,
  generateChainInertiaKeyframes,
  interpretRigCommand,
  resolveTargetBoneByQuery,
  solveChainInertiaDrag,
  stepBoneInertiaSettle,
} from '../utils/boneChainPhysics';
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
import {
  createStarterMaterials,
  mergeBuiltInDynamicBackgroundMaterials,
} from '../utils/starterMaterials';
import {
  DYNAMIC_BACKGROUND_PRESETS,
  preloadCustomDynamicBgImage,
} from '../utils/dynamicBackgrounds';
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
  normalizeUniformQuad,
  sampleMotionPositionAtT,
  scaleQuadUniformFromCorner,
  TransformMode,
  TransformSession,
} from '../utils/transformMesh';
import {
  applyStrokeToTrajectorySession,
  createInitialTrajectorySession,
  detectObjectAndNearbyStroke,
  getTrajectoryFrameSamples,
  getTrajectoryWorldPoints,
  TrajectoryTracerSession,
} from '../utils/trajectoryTracer';
import {
  applyDynamicSwatchColorToFrames,
  applyLocalPencilWidth,
  applyPencilTaperPreset,
  autoCloseGapsOnLayer,
  bakeCurveDeformerSession,
  bakeEnvelopeDeformerSession,
  createColorArtFromLineArt,
  createCurveDeformerSession,
  createEnvelopeDeformerSession,
  CurveDeformerSession,
  EnvelopeDeformerSession,
  findClosestPathElement,
  linkMatchingElementsToSwatch,
  morphFrameElementsAtT,
  movePencilCenterlineNode,
  performSmartPaintMode,
  smoothPencilElement,
} from '../utils/toonProTools';
import { BrushStrokePreview } from './BrushStrokePreview';
import { EffectsPanel } from './EffectsPanel';
import { GearMenuModal } from './GearMenuModal';
import { GyxDirectorPanel } from './GyxDirectorPanel';
import { MaterialsModal } from './MaterialsModal';
import { RiggingProModal } from './RiggingProModal';
import { AnimationSpeedEditorModal } from './AnimationSpeedEditorModal';

import {
  detectLayerMaterial,
  inferCategoryFromLayerName,
  replaceLayerMaterial,
} from '../utils/materialManager';
import {
  bakeWetMixerSession,
  buildFlippedSelectionElements,
  buildQuickShadowForSelection,
  createDefaultEllipseGuide,
  createLiveFillSession,
  createWetMixerSession,
  EllipseGuideSession,
  EyedropperLoupeState,
  hitTestEllipseGuideHandle,
  LiveFillSession,
  runFloodFillFromBuffer,
  sampleEyedropperLoupe,
  snapPointToEllipseGuide,
  stepWetMixerStroke,
  WetMixerSession,
} from '../utils/proBrushAndCanvasTools';
import { NodeViewOverlay } from './NodeViewOverlay';
import { NovelMechanicsModal } from './NovelMechanicsModal';
import { ThreeDReferenceStudio } from './ThreeDReferenceStudio';
import {
  applyNovelMechanic,
  NovelMechanicId,
  NovelMechanicParams,
} from '../utils/novelMechanics';
import {
  applyGyxDirectionToProject,
  GYX_AI_ICON_SRC,
  GyxDirectionPlan,
  GyxDirectorSettings,
} from '../utils/gyxDirector';
import {
  DEFAULT_UI_GLASS_COLOR,
  UI_GLASS_COLOR_PRESETS,
  UI_GLASS_MODES,
  getGlassModePreviewStyle,
  isFlatUiGlassMode,
  useUiGlassBlur,
  useUiGlassColor,
  useUiGlassMode,
} from '../utils/uiGlassTheme';
import { useScreenAdapter } from '../hooks/useScreenAdapter';
import { SeasonalThemeOverlay } from './SeasonalThemeOverlay';
import { detectSmartShape } from '../utils/smartShapeDetector';
import {
  applyCelHighlightBandToLayer,
  applyChromaticOutlineToLayer,
  applyHalftoneShadowToLayer,
  applyPerspectiveExtrude2DToLayer,
  bakeGradientStrokeElement,
  bakePixelMosaicElement,
  bakeSpatterSpray,
  bakeVerticalSymmetryOnLayer,
  buildSpeechCloudElement,
  buildTriangleShapeElement,
  buildTripleParallelPaths,
  buildVectorArrowElements,
  cleanAndMergeSketchStrokes,
  computeKaleidoscopeStrokes,
  computeMirrorLassoPolygons,
  createSpatterSpraySession,
  harmonizeLayerColorsToAnchor,
  MosaicCell,
  performMagicColorErase,
  pickMosaicCellColor,
  snapPointToParallelAngle,
  snapPointToRadialFocus,
  SpatterSpraySession,
  stepSpatterSpray,
} from '../utils/novelCanvasTools20';

interface HistorySnapshot {
  frames: Frame[];
  layers: Project['layers'];
  paperColor: string;
  fps: number;
  width: number;
  height: number;
  mode?: ProjectMode;
  audio?: ProjectAudioConfig | null;
  cameraEnabled?: boolean;
  cameraKeyframes?: CameraKeyframe[];
  stylePresetId?: AnimationStyleId;
  guideOverlay?: GuideOverlayType;
  onionSkinConfig?: OnionSkinConfig;
  dynamicSwatches?: DynamicColorSwatch[];
  compositorNodes?: CompositorNode[];
  multiplaneCamera?: MultiplaneCameraConfig;
  masterControllers?: MasterControllerPreset[];
  dynamicBackground?: DynamicBackgroundConfig | null;
  currentFrameIndex: number;
  activeLayerId: string;
}

const createHistorySnapshot = (
  proj: Project,
  frameIdx: number,
  layerId: string
): HistorySnapshot => ({
  frames: proj.frames,
  layers: proj.layers,
  paperColor: proj.paperColor,
  fps: proj.fps,
  width: proj.width,
  height: proj.height,
  mode: proj.mode,
  audio: proj.audio,
  cameraEnabled: proj.cameraEnabled,
  cameraKeyframes: proj.cameraKeyframes,
  stylePresetId: proj.stylePresetId,
  guideOverlay: proj.guideOverlay,
  onionSkinConfig: proj.onionSkinConfig,
  dynamicSwatches: proj.dynamicSwatches,
  compositorNodes: proj.compositorNodes,
  multiplaneCamera: proj.multiplaneCamera,
  masterControllers: proj.masterControllers,
  dynamicBackground: proj.dynamicBackground ?? null,
  currentFrameIndex: Math.max(0, Math.min(frameIdx, Math.max(0, proj.frames.length - 1))),
  activeLayerId: layerId,
});

const MATERIALS_STORAGE_KEY = 'animatestudio_materials_v1';
const FLOATING_UI_STORAGE_KEY = 'animatestudio_floating_ui_v1';
const STUDIO_SETTINGS_STORAGE_KEY = 'jdstudio_settings_v1';

const DEFAULT_STUDIO_SETTINGS: StudioInteractionSettings = {
  palmRejection: false,
  twoFingerUndo: true,
  threeFingerRedo: true,
  lockCanvasRotation: false,
  velocityDynamics: true,
  brushSpacing: 1.2,
  pressureSensitivity: 0.75,
};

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
  privateVaultInfo?: {
    publicName: string;
    isSaving?: boolean;
    isExiting?: boolean;
  };
}

export const AnimationStudio: React.FC<AnimationStudioProps> = ({
  project,
  onUpdateProject,
  onGoHome,
  privateVaultInfo,
}) => {
  const screen = useScreenAdapter();
  const isDrawingOnly = project.mode === 'drawing';
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [currentFrameIndex, setCurrentFrameIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(() =>
    clampGlobalSpeedMultiplier(project.playbackSpeedMultiplier ?? 1)
  );
  const [speedEditorOpen, setSpeedEditorOpen] = useState<boolean>(false);
  const [isLooping, setIsLooping] = useState<boolean>(true);
  const [onionSkin, setOnionSkin] = useState<boolean>(true);
  const [timelineVisible, setTimelineVisible] = useState<boolean>(true);
  const [valueCheckGrayscale, setValueCheckGrayscale] = useState<boolean>(false);
  const soloRestoreVisibilityRef = useRef<Record<string, boolean> | null>(null);

  const [activeLayerId, setActiveLayerId] = useState<string>(
    project.layers[project.layers.length - 1]?.id || project.layers[0]?.id || 'layer-1'
  );

  // Tools, 10 Brushes, Taper, Stabilizer
  const [selectedTool, setSelectedTool] = useState<ToolType>('pencil');
  const [brushStyle, setBrushStyle] = useState<BrushStyle>('gpen');
  const [brushColor, setBrushColor] = useState<string>('#0f172a');
  const [tubeInnerColor, setTubeInnerColor] = useState<string>('#38bdf8');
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

  // Bone Puppet & Inverse Kinematics State
  const [boneMode, setBoneMode] = useState<'place' | 'animate'>('place');
  const [bones, setBones] = useState<BoneNode[]>([]);
  const [puppetMesh, setPuppetMesh] = useState<PuppetMeshData | null>(null);
  const [puppetMeshes, setPuppetMeshes] = useState<PuppetMeshData[]>([]);
  const [anchoredRigLayerIds, setAnchoredRigLayerIds] = useState<string[]>([]);
  const [selectedBoneId, setSelectedBoneId] = useState<string | null>(null);
  const draggingBoneIdRef = useRef<string | null>(null);
  const skipNextRigSyncRef = useRef<boolean>(false);
  const bonesRef = useRef<BoneNode[]>(bones);
  bonesRef.current = bones;
  const anchoredRigLayerIdsRef = useRef<string[]>(anchoredRigLayerIds);
  anchoredRigLayerIdsRef.current = anchoredRigLayerIds;
  const puppetMeshesRef = useRef<PuppetMeshData[]>(puppetMeshes);
  puppetMeshesRef.current = puppetMeshes;
  const boneModeRef = useRef<'place' | 'animate'>(boneMode);
  boneModeRef.current = boneMode;
  const [ikPinRoot, setIkPinRoot] = useState<boolean>(true);
  const [boneChainMode, setBoneChainMode] = useState<boolean>(true);
  const [boneInertiaStrength, setBoneInertiaStrength] = useState<number>(0.78);
  const [boneStiffness, setBoneStiffness] = useState<number>(0.38);
  const [boneAnchorMode, setBoneAnchorMode] = useState<AnchorPinMode>('free');
  const [showBoneMesh, setShowBoneMesh] = useState<boolean>(true);
  const [boneScissorMode, setBoneScissorMode] = useState<boolean>(false);
  const [scissorCutPreview, setScissorCutPreview] = useState<{ start: Point; end: Point } | null>(
    null
  );
  const scissorCutRef = useRef<{ start: Point; end: Point } | null>(null);
  const [rigInterpreterOpen, setRigInterpreterOpen] = useState<boolean>(false);
  const [rigInterpreterPrompt, setRigInterpreterPrompt] = useState<string>(
    'Arrastra por el brazo derecho con inercia alta'
  );
  const bonePhysicsMemRef = useRef<BonePhysicsMemory>(createBonePhysicsMemory());
  const boneInertiaRafRef = useRef<number | null>(null);
  const chainConfigRef = useRef<ChainInertiaConfig>({
    enabled: boneChainMode,
    inertia: boneInertiaStrength,
    stiffness: boneStiffness,
    damping: 0.82,
    anchorMode: boneAnchorMode,
  });
  chainConfigRef.current = {
    enabled: boneChainMode,
    inertia: boneInertiaStrength,
    stiffness: boneStiffness,
    damping: 0.82,
    anchorMode: boneAnchorMode,
  };

  // Hierarchical Layer Pegs State
  const [pegMode, setPegMode] = useState<'transform' | 'pivot'>('transform');
  const [pegActiveHandle, setPegActiveHandle] = useState<'move' | 'rotate' | 'pivot' | null>(null);
  const pegActiveHandleRef = useRef<'move' | 'rotate' | 'pivot' | null>(null);
  const pegDragRef = useRef<{
    layerId: string;
    mode: 'move' | 'rotate' | 'pivot';
    startPt: Point;
    initEff: LayerPegTransform;
    initPivot: Point;
    invParentMatrix: [number, number, number, number, number, number];
    invWorldMatrix: [number, number, number, number, number, number];
    worldPivot: Point;
    startAngleRad: number;
  } | null>(null);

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

  const [openPopover, setOpenPopover] = useState<'none' | 'color' | 'brush' | 'view' | 'layers'>('none');
  const [glassMode, setGlassMode] = useUiGlassMode();
  const [glassColor, setGlassColor] = useUiGlassColor();
  const [glassBlur, setGlassBlur] = useUiGlassBlur();
  const [toolDockOffset, setToolDockOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [toolDockHidden, setToolDockHidden] = useState<boolean>(false);
  const [popoverOffset, setPopoverOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const toolDockInnerRef = useRef<HTMLDivElement | null>(null);
  const dockDragCleanupRef = useRef<(() => void) | null>(null);
  const popoverDragCleanupRef = useRef<(() => void) | null>(null);

  const getToolDockBounds = () => {
    const containerW = viewportRef.current?.clientWidth || screen.width;
    const containerH =
      viewportRef.current?.clientHeight ||
      Math.max(200, screen.visualHeight - screen.headerHeight - screen.footerHeight);
    const innerRect = toolDockInnerRef.current?.getBoundingClientRect();
    const contentW = innerRect?.width || Math.min(340, containerW - 16);
    const contentH = innerRect?.height || 80;
    const maxX = Math.max(0, Math.floor((containerW - 16 - contentW) / 2));
    const baseTop = screen.isLandscapeMobile ? 6 : 10;
    const maxY = Math.max(0, Math.floor(containerH - baseTop - contentH - 8));
    return { maxX, maxY };
  };

  useEffect(() => {
    if (openPopover === 'none') {
      setPopoverOffset({ x: 0, y: 0 });
    }
  }, [openPopover]);

  useEffect(() => {
    return () => {
      dockDragCleanupRef.current?.();
      popoverDragCleanupRef.current?.();
    };
  }, []);

  const handleToolDockDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.stopPropagation();
    dockDragCleanupRef.current?.();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = toolDockOffset.x;
    const origY = toolDockOffset.y;
    const onMove = (me: PointerEvent) => {
      const { maxX, maxY } = getToolDockBounds();
      setToolDockOffset({
        x: Math.max(-maxX, Math.min(maxX, origX + (me.clientX - startX))),
        y: Math.max(0, Math.min(maxY, origY + (me.clientY - startY))),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dockDragCleanupRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    dockDragCleanupRef.current = onUp;
  };

  const handlePopoverDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.stopPropagation();
    popoverDragCleanupRef.current?.();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = popoverOffset.x;
    const origY = popoverOffset.y;
    const onMove = (me: PointerEvent) => {
      const maxX = Math.max(48, screen.width - 120);
      const maxY = Math.max(64, screen.visualHeight - 140);
      setPopoverOffset({
        x: Math.max(-maxX, Math.min(maxX, origX + (me.clientX - startX))),
        y: Math.max(-maxY, Math.min(maxY, origY + (me.clientY - startY))),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      popoverDragCleanupRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    popoverDragCleanupRef.current = onUp;
  };

  // Undo / Redo history (full project snapshots covering every action)
  const [history, setHistory] = useState<HistorySnapshot[]>(() => [
    createHistorySnapshot(
      project,
      0,
      project.layers[project.layers.length - 1]?.id || project.layers[0]?.id || 'layer-1'
    ),
  ]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const historyRef = useRef<HistorySnapshot[]>(history);
  historyRef.current = history;
  const historyIndexRef = useRef<number>(historyIndex);
  historyIndexRef.current = historyIndex;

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
  const [novelMechanicsOpen, setNovelMechanicsOpen] = useState<boolean>(false);
  const [riggingProOpen, setRiggingProOpen] = useState<boolean>(false);

  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [videoExportProgress, setVideoExportProgress] = useState<VideoExportProgress | null>(null);
  const videoExportAbortRef = useRef<AbortController | null>(null);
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
  const [symmetryKaleidoscope, setSymmetryKaleidoscope] = useState<boolean>(false);
  const [symmetryAxis, setSymmetryAxis] = useState<Point>({
    x: project.width / 2,
    y: project.height / 2,
  });
  const [symmetryEraser, setSymmetryEraser] = useState<boolean>(false);
  const draggingSymmetryCenterRef = useRef<boolean>(false);

  // Pro Brushes & Canvas Tools (Wet Mixer, Eyedropper Loupe, Live Slide-Fill, Magnetic Ellipse Guide)
  const wetMixerSessionRef = useRef<WetMixerSession | null>(null);
  const wetMixerLastPtRef = useRef<Point | null>(null);
  const [wetMixerTick, setWetMixerTick] = useState<number>(0);

  const [eyedropperLoupe, setEyedropperLoupe] = useState<EyedropperLoupeState | null>(null);
  const eyedropperDraggingRef = useRef<boolean>(false);

  const liveFillSessionRef = useRef<LiveFillSession | null>(null);
  const [liveFillTolerance, setLiveFillTolerance] = useState<number | null>(null);
  const [fillTolerance, setFillTolerance] = useState<number>(38);
  const [fillDilation, setFillDilation] = useState<number>(1);

  const [ellipseGuide, setEllipseGuide] = useState<EllipseGuideSession | null>(null);
  const ellipseDragLastRef = useRef<Point | null>(null);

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

  // 12. 10 Modern Pro Animation Tools
  const [shiftTraceSession, setShiftTraceSession] = useState<ShiftTraceSession | null>(null);
  const [shiftTracePinned, setShiftTracePinned] = useState<boolean>(false);
  const [shiftTraceTick, setShiftTraceTick] = useState<number>(0);
  const shiftDragLastRef = useRef<Point | null>(null);

  const [arcTrackerSession, setArcTrackerSession] = useState<ArcTrackerSession | null>(null);
  const [arcTrackerPinned, setArcTrackerPinned] = useState<boolean>(false);
  const [arcTrackerTick, setArcTrackerTick] = useState<number>(0);

  const [vectorCleanEps, setVectorCleanEps] = useState<number>(3.0);
  const [vectorCleanSmooth, setVectorCleanSmooth] = useState<number>(2);
  const [vectorCleanTaper, setVectorCleanTaper] = useState<boolean>(true);
  const [vectorCleanRadius, setVectorCleanRadius] = useState<number>(46);
  const [vectorCleanCursor, setVectorCleanCursor] = useState<Point | null>(null);

  const [easingSession, setEasingSession] = useState<KeyframeEasingSession>({
    p1x: 0.42,
    p1y: 0,
    p2x: 0.58,
    p2y: 1,
    count: 3,
    preset: 'easeInOut',
  });

  const [chromaKeySession, setChromaKeySession] = useState<ChromaKeySession | null>(null);
  const [chromaKeyTick, setChromaKeyTick] = useState<number>(0);

  const [autoOutlineSession, setAutoOutlineSession] = useState<AutoOutlineSession | null>(null);
  const [autoOutlineTick, setAutoOutlineTick] = useState<number>(0);

  const [recolorSession, setRecolorSession] = useState<RecolorSession | null>(null);
  const [recolorTick, setRecolorTick] = useState<number>(0);

  const [squashStretchSession, setSquashStretchSession] = useState<SquashStretchSession | null>(null);
  const [squashStretchTick, setSquashStretchTick] = useState<number>(0);
  const squashDragStartRef = useRef<{ pt: Point; startAmount: number } | null>(null);

  const [halftoneSession, setHalftoneSession] = useState<HalftoneBrushSession | null>(null);
  const [halftoneCursor, setHalftoneCursor] = useState<Point | null>(null);
  const [halftoneTick, setHalftoneTick] = useState<number>(0);
  const [halftoneEraser, setHalftoneEraser] = useState<boolean>(false);
  const halftoneLastPtRef = useRef<Point | null>(null);

  // 15 New Super Pro Tools State
  const [customGhostSession, setCustomGhostSession] = useState<CustomGhostSession | null>(null);
  const [customGhostTick, setCustomGhostTick] = useState<number>(0);

  const [splitWipeSession, setSplitWipeSession] = useState<SplitWipeSession | null>(null);
  const [splitWipeTick, setSplitWipeTick] = useState<number>(0);
  const splitWipeDraggingRef = useRef<boolean>(false);

  const [cutoutRectSession, setCutoutRectSession] = useState<CutoutRectSession | null>(null);
  const [cutoutRectTick, setCutoutRectTick] = useState<number>(0);
  const cutoutStartRef = useRef<Point | null>(null);

  const [quickTransformAllFrames, setQuickTransformAllFrames] = useState<boolean>(false);

  const [groundShadowSession, setGroundShadowSession] = useState<GroundShadowSession | null>(null);
  const [groundShadowTick, setGroundShadowTick] = useState<number>(0);

  const [motionSmearSession, setMotionSmearSession] = useState<MotionSmearSession | null>(null);
  const [motionSmearTick, setMotionSmearTick] = useState<number>(0);
  const smearDraggingRef = useRef<boolean>(false);

  const [shakeIntensity, setShakeIntensity] = useState<number>(22);
  const [shakeDuration, setShakeDuration] = useState<number>(6);
  const [shakeStyle, setShakeStyle] = useState<'impact' | 'rumble' | 'vertical-slam'>('impact');

  const [bpmValue, setBpmValue] = useState<number>(120);
  const bpmTapTimesRef = useRef<number[]>([]);

  const [harmonyMode, setHarmonyMode] = useState<ColorHarmonyMode>('complementary');
  const [harmonyTintStrength, setHarmonyTintStrength] = useState<number>(0.65);

  const [batchStartFrame, setBatchStartFrame] = useState<number>(0);
  const [batchEndFrame, setBatchEndFrame] = useState<number>(0);
  const [batchOp, setBatchOp] = useState<BatchFrameOp>('shift');
  const [batchDx, setBatchDx] = useState<number>(12);
  const [batchDy, setBatchDy] = useState<number>(0);
  const [batchScale, setBatchScale] = useState<number>(1.05);

  const [sfxConfig, setSfxConfig] = useState<SfxStampConfig>({
    text: '¡BAM!',
    fillColor: '#facc15',
    outlineColor: '#0f172a',
    burstColor: '#ef4444',
    showBurst: true,
    scale: 1,
    rotationDeg: -8,
  });
  const [sfxCursor, setSfxCursor] = useState<Point | null>(null);

  const [skyBgSession, setSkyBgSession] = useState<SkyBgSession | null>(null);
  const [skyBgTick, setSkyBgTick] = useState<number>(0);

  const [defringeSession, setDefringeSession] = useState<DefringeSession | null>(null);
  const [defringeTick, setDefringeTick] = useState<number>(0);

  const [loopSeamConfig, setLoopSeamConfig] = useState<LoopSeamConfig>({
    showFirstFrameGhost: true,
    ghostOpacity: 0.34,
    blendCount: 3,
  });

  // Toon Pro Studio Tools State (Sublayers, Pencil Editor, Close Gap, Morphing, Curve/Envelope Deformers, Swatches, Nodes, Multiplane 3D)
  const [activeSubLayer, setActiveSubLayer] = useState<ArtSubLayer>('line-art');
  const [showInvisibleStrokes, setShowInvisibleStrokes] = useState<boolean>(true);
  const [pencilEditorTarget, setPencilEditorTarget] = useState<{
    id: string;
    nodeIndex: number | null;
    mode: 'width' | 'move';
  } | null>(null);
  const pencilEditorDragRef = useRef<{
    startY: number;
    startWidth: number;
    moved: boolean;
  } | null>(null);
  const [closeGapRadius, setCloseGapRadius] = useState<number>(32);
  const closeGapStartRef = useRef<Point | null>(null);
  const [guideComboMode, setGuideComboMode] = useState<'symmetry' | 'perspective'>('symmetry');
  const [morphTargetIdx, setMorphTargetIdx] = useState<number>(1);
  const [morphSteps, setMorphSteps] = useState<number>(4);
  const [morphRatio, setMorphRatio] = useState<number>(0.5);
  const [morphPreviewOn, setMorphPreviewOn] = useState<boolean>(true);
  const [curveDeformerSession, setCurveDeformerSession] = useState<CurveDeformerSession | null>(null);
  const [activeCurveHandle, setActiveCurveHandle] = useState<number | null>(null);
  const activeCurveHandleRef = useRef<number | null>(null);
  const [envelopeDeformerSession, setEnvelopeDeformerSession] = useState<EnvelopeDeformerSession | null>(null);
  const [activeEnvelopeHandle, setActiveEnvelopeHandle] = useState<number | null>(null);
  const activeEnvelopeHandleRef = useRef<number | null>(null);
  const [masterControllerIdx, setMasterControllerIdx] = useState<number>(0);
  const [masterBlendX, setMasterBlendX] = useState<number>(0.5);
  const [breakdownPrevIdx, setBreakdownPrevIdx] = useState<number>(0);
  const [breakdownNextIdx, setBreakdownNextIdx] = useState<number>(1);
  const [breakdownPercent, setBreakdownPercent] = useState<number>(50);
  const [breakdownPreviewOn, setBreakdownPreviewOn] = useState<boolean>(true);
  const [activeSwatchId, setActiveSwatchId] = useState<string | undefined>(undefined);
  const [newSwatchName, setNewSwatchName] = useState<string>('Tono Piel');
  const [nodeViewOpen, setNodeViewOpen] = useState<boolean>(false);
  const [xSheetOpen, setXSheetOpen] = useState<boolean>(false);
  const [drawingSubOpen, setDrawingSubOpen] = useState<boolean>(false);
  const [drawingSubCategory, setDrawingSubCategory] = useState<'Todos' | MaterialCategory>('Todos');
  const [graphEditorOpen, setGraphEditorOpen] = useState<boolean>(false);
  const [assetLibraryOpen, setAssetLibraryOpen] = useState<boolean>(false);
  const [renderPassesOpen, setRenderPassesOpen] = useState<boolean>(false);
  const [gyxAiOpen, setGyxAiOpen] = useState<boolean>(false);
  const multiplaneDragLastRef = useRef<Point | null>(null);

  // Smart Shape ("Forma Inteligente") + 20 Novel Canvas Tools + Procreate ColorDrop
  const [smartShapeEnabled, setSmartShapeEnabled] = useState<boolean>(false);
  const [smartShapeSphereMode, setSmartShapeSphereMode] = useState<boolean>(true);
  const [kaleidoscopeSectors, setKaleidoscopeSectors] = useState<number>(8);
  const [kaleidoscopeMirror, setKaleidoscopeMirror] = useState<boolean>(true);
  const [kaleidoscopeCenter, setKaleidoscopeCenter] = useState<Point>({
    x: Math.round((project.width || 1080) / 2),
    y: Math.round((project.height || 1080) / 2),
  });
  const draggingKaleidoCenterRef = useRef<boolean>(false);
  const [parallelHatchAngle, setParallelHatchAngle] = useState<number>(45);
  const parallelOriginRef = useRef<Point | null>(null);
  const [radialFocusPoint, setRadialFocusPoint] = useState<Point>({
    x: Math.round((project.width || 1080) / 2),
    y: Math.round((project.height || 1080) / 2),
  });
  const radialOriginRef = useRef<Point | null>(null);
  const draggingRadialFocusRef = useRef<boolean>(false);
  const [mirrorLassoMode, setMirrorLassoMode] = useState<'horizontal' | 'vertical' | 'quad'>('horizontal');
  const [gradientStrokeEndColor, setGradientStrokeEndColor] = useState<string>('#f43f5e');
  const [ribbonSpacing, setRibbonSpacing] = useState<number>(14);
  const [mosaicCellSize, setMosaicCellSize] = useState<number>(16);
  const [mosaicPreviewCells, setMosaicPreviewCells] = useState<MosaicCell[]>([]);
  const mosaicCellsRef = useRef<MosaicCell[]>([]);
  const mosaicCellsSetRef = useRef<Set<string>>(new Set());
  const spatterSessionRef = useRef<SpatterSpraySession | null>(null);
  const spatterLastUrlRef = useRef<number>(0);
  const [spatterPreviewUrl, setSpatterPreviewUrl] = useState<string | null>(null);
  const [shapeDragPreview, setShapeDragPreview] = useState<{
    kind: 'triangle' | 'arrow' | 'cloud';
    start: Point;
    end: Point;
  } | null>(null);
  const [colorDropDrag, setColorDropDrag] = useState<{
    clientX: number;
    clientY: number;
    overCanvas: boolean;
    color: string;
  } | null>(null);
  const [colorDropSplash, setColorDropSplash] = useState<{
    key: number;
    x: number;
    y: number;
    color: string;
  } | null>(null);
  const [colorBtnBounceKey, setColorBtnBounceKey] = useState<number>(0);

  // Materials Library
  const [materials, setMaterials] = useState<MaterialItem[]>(() => {
    try {
      const raw = localStorage.getItem(MATERIALS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return mergeBuiltInDynamicBackgroundMaterials(parsed);
        }
      }
    } catch {
      // ignore
    }
    return createStarterMaterials();
  });
  const materialsHydratedRef = useRef<boolean>(false);

  // Transform Tool State (Free, Perspective, Warp)
  const [transformSession, setTransformSession] = useState<TransformSession | null>(null);
  const lastTransformModeRef = useRef<TransformMode>('uniform');
  const [activeTransformHandle, setActiveTransformHandle] = useState<number | 'rotate' | 'move' | null>(null);
  const activeTransformHandleRef = useRef<number | 'rotate' | 'move' | null>(null);
  const transformDragLastRef = useRef<Point | null>(null);

  // 3D-to-2D Rotation Tool State & Touch Settings
  const [rotate3D2DSession, setRotate3D2DSession] = useState<Rotate3D2DSession | null>(null);
  const [rotate3DSeqCount, setRotate3DSeqCount] = useState<number>(8);
  const rotate3DDragRef = useRef<{
    startScreen: { x: number; y: number };
    startPitch: number;
    startYaw: number;
    startRoll: number;
  } | null>(null);
  const [studioSettings, setStudioSettings] = useState<StudioInteractionSettings>(() => {
    try {
      const raw = localStorage.getItem(STUDIO_SETTINGS_STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_STUDIO_SETTINGS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_STUDIO_SETTINGS;
  });
  const [keybinds, setKeybinds] = useState<StudioKeybind[]>(() => loadStoredKeybinds());
  const keybindsRef = useRef<StudioKeybind[]>(keybinds);
  keybindsRef.current = keybinds;
  const isCapturingKeybindRef = useRef<boolean>(false);

  const handleUpdateKeybinds = (next: StudioKeybind[]) => {
    setKeybinds(next);
    saveStoredKeybinds(next);
  };

  const handleResetKeybinds = () => {
    const defaults = resetStoredKeybinds();
    setKeybinds(defaults);
    showToastMsg('Keybinds restaurados a valores predeterminados');
  };
  const touchTapRef = useRef<{
    maxPointers: number;
    startTime: number;
    maxMove: number;
    origins: Map<number, { x: number; y: number }>;
  } | null>(null);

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

  // Trajectory Tracer Tool State (Herramienta de trazador de trayectorias)
  const [trajectorySession, setTrajectorySession] = useState<TrajectoryTracerSession | null>(null);
  const [trajectoryActiveStroke, setTrajectoryActiveStroke] = useState<Point[] | null>(null);
  const trajectoryDrawPtsRef = useRef<Point[]>([]);

  // Smart Lighting & Shading Tool State (Foquito)
  const [smartLightSession, setSmartLightSession] = useState<SmartLightSession | null>(null);
  const [activeLightHandle, setActiveLightHandle] = useState<string | null>(null);
  const activeLightHandleRef = useRef<string | null>(null);
  const [smartLightTick, setSmartLightTick] = useState<number>(0);
  const [lightScopeMode, setLightScopeMode] = useState<FrameScopeMode>('current');
  const [lightScopeCount, setLightScopeCount] = useState<number>(3);
  const [lightCustomFrames, setLightCustomFrames] = useState<number[]>([]);
  const [lightScopeOpen, setLightScopeOpen] = useState<boolean>(false);

  // Motion Smear Action Scope State
  const [smearScopeMode, setSmearScopeMode] = useState<FrameScopeMode>('current');
  const [smearScopeCount, setSmearScopeCount] = useState<number>(3);
  const [smearCustomFrames, setSmearCustomFrames] = useState<number[]>([]);
  const [smearScopeOpen, setSmearScopeOpen] = useState<boolean>(false);

  // Layer Effects Panel State & Real-Time Loops
  const [effectsSession, setEffectsSession] = useState<EffectsSession | null>(null);
  const [effectsTick, setEffectsTick] = useState<number>(0);
  const [fxScopeMode, setFxScopeMode] = useState<FrameScopeMode>('current');
  const [fxScopeCount, setFxScopeCount] = useState<number>(3);
  const [fxCustomFrames, setFxCustomFrames] = useState<number[]>([]);
  const liveTimeSecRef = useRef<number>(0);
  const renderCompositeNowRef = useRef<((timeSecOverride?: number) => void) | null>(null);
  const [effectsLoopPaused, setEffectsLoopPaused] = useState<boolean>(false);

  // Move Object Tool State (Mover Objeto / Rotar / Bucle Automático)
  const [moveObjectHandle, setMoveObjectHandle] = useState<'move' | 'rotate' | null>(null);
  const moveObjectHandleRef = useRef<'move' | 'rotate' | null>(null);
  const moveObjectLastPtRef = useRef<Point | null>(null);
  const moveRepeatTimerRef = useRef<number | null>(null);
  const moveRepeatMovedRef = useRef<boolean>(false);
  const [moveObjectPanelExpanded, setMoveObjectPanelExpanded] = useState<boolean>(true);
  const [moveObjectPinned, setMoveObjectPinned] = useState<boolean>(false);
  const projectRef = useRef(project);
  projectRef.current = project;
  const activeLayerIdRef = useRef(activeLayerId);
  activeLayerIdRef.current = activeLayerId;
  const currentFrameIndexRef = useRef(currentFrameIndex);
  currentFrameIndexRef.current = currentFrameIndex;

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

  // Left-Side Collapsible Size & Opacity Bar (Drawing mode)
  const [sizeOpacityBarOpen, setSizeOpacityBarOpen] = useState<boolean>(true);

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
  const drawPointWidthsRef = useRef<number[]>([]);
  const smoothWidthRef = useRef<number>(brushSize);
  const smoothPointRef = useRef<Point | null>(null);
  const shapeStartRef = useRef<Point | null>(null);

  const [activeStroke, setActiveStroke] = useState<{
    points: Point[];
    pointWidths?: number[];
    color: string;
    secondaryColor?: string;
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
      if (m.customDynamicBackground?.imageDataUrl) {
        void preloadCustomDynamicBgImage(m.customDynamicBackground.imageDataUrl, () =>
          setBitmapTick((t) => t + 1)
        );
      }
    }
    if (project.dynamicBackground?.customMeta?.imageDataUrl) {
      void preloadCustomDynamicBgImage(project.dynamicBackground.customMeta.imageDataUrl, () =>
        setBitmapTick((t) => t + 1)
      );
    }
    if (urls.length > 0) {
      hydrateBitmaps(urls, () => setBitmapTick((t) => t + 1));
    }
  }, [project.frames, project.dynamicBackground?.customMeta?.imageDataUrl, materials]);

  useEffect(() => {
    let active = true;
    (async () => {
      const loaded = await loadMaterialsFromDevice();
      if (!active) return;
      if (loaded && loaded.length > 0) {
        setMaterials(mergeBuiltInDynamicBackgroundMaterials(loaded));
      }
      materialsHydratedRef.current = true;
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!materialsHydratedRef.current) return;
    void saveMaterialsToDevice(materials);
  }, [materials]);

  useEffect(() => {
    try {
      localStorage.setItem(FLOATING_UI_STORAGE_KEY, JSON.stringify(floatingButtons));
    } catch {
      // ignore
    }
  }, [floatingButtons]);

  useEffect(() => {
    try {
      localStorage.setItem(STUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(studioSettings));
    } catch {
      // ignore
    }
  }, [studioSettings]);

  useEffect(() => {
    if (!selection) return;
    const timer = setInterval(() => {
      setMarchingAntsOffset((o) => (o + 2) % 16);
    }, 90);
    return () => clearInterval(timer);
  }, [selection]);

  const hasAnyLiveLoopActive = useMemo(() => {
    const layerHasLoop = project.layers.some((l) => {
      if (!l.visible) return false;
      if (hasAnyLoopingEffect(l.liveEffects)) return true;
      const hasFrameLoop = project.frames.some((f) =>
        hasAnyLoopingEffect(f.liveEffectsByLayer?.[l.id])
      );
      if (hasFrameLoop) return true;
      return (
        Boolean(l.liveTransform?.motionLoop?.enabled) &&
        l.liveTransform?.motionLoop?.mode !== 'none'
      );
    });
    const sessionHasLoop =
      selectedTool === 'effects' &&
      effectsSession !== null &&
      hasAnyLoopingEffect(effectsSession.config) &&
      !effectsLoopPaused;
    const trajectoryPreviewActive =
      selectedTool === 'trajectory-tracer' &&
      !isPlaying &&
      trajectorySession !== null &&
      trajectorySession.exactPath.length >= 2;
    const dynamicBgActive = Boolean(project.dynamicBackground?.enabled);
    return layerHasLoop || sessionHasLoop || trajectoryPreviewActive || dynamicBgActive;
  }, [
    project.layers,
    project.frames,
    project.dynamicBackground,
    selectedTool,
    effectsSession,
    effectsLoopPaused,
    isPlaying,
    trajectorySession,
  ]);

  // Imperative 0-re-render RAF loop with adaptive mobile touch/CPU pacing
  useEffect(() => {
    if (!hasAnyLiveLoopActive) return;
    let rafId = 0;
    let lastTick = performance.now();
    let adaptiveDelayMs = 32;
    const startMs = lastTick - liveTimeSecRef.current * 1000;

    const tick = (now: number) => {
      const interactionSlowdown =
        isDrawingRef.current || Boolean(gestureRef.current?.active) ? 68 : 0;
      const targetInterval = Math.max(adaptiveDelayMs, interactionSlowdown);

      if (now - lastTick >= targetInterval) {
        lastTick = now;
        const nextT = (now - startMs) / 1000;
        liveTimeSecRef.current = nextT;
        const t0 = performance.now();
        renderCompositeNowRef.current?.(nextT);
        const drawMs = performance.now() - t0;
        // If frame warm-up took work, yield breathing room to UI/touch thread; once in RAM (< 12ms), run smooth 30fps
        adaptiveDelayMs =
          drawMs > 16 ? Math.min(95, Math.max(32, drawMs * 1.65)) : 32;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasAnyLiveLoopActive]);

  useEffect(() => {
    if (!effectsSession) {
      clearEffectsSessionLoopBank();
    }
  }, [effectsSession]);

  useEffect(() => {
    return () => {
      clearLiveLayerEffectsCache();
    };
  }, [project.id]);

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
      rotate3D2DSession ||
      meshWarpSession ||
      liquifySession ||
      smudgeSession ||
      cloneSession ||
      colorAdjustSession ||
      celShadeSession ||
      effectsSession ||
      smartLightSession ||
      autoFillSession ||
      gradientSession ||
      chromaKeySession ||
      autoOutlineSession ||
      recolorSession ||
      squashStretchSession ||
      halftoneSession ||
      cutoutRectSession ||
      groundShadowSession ||
      motionSmearSession ||
      skyBgSession ||
      defringeSession ||
      curveDeformerSession ||
      envelopeDeformerSession;

    if (hasStaleSession) {
      setRotate3D2DSession(null);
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
      setChromaKeySession(null);
      setAutoOutlineSession(null);
      setRecolorSession(null);
      setSquashStretchSession(null);
      setHalftoneSession(null);
      setHalftoneCursor(null);
      setCutoutRectSession(null);
      setGroundShadowSession(null);
      setMotionSmearSession(null);
      setSkyBgSession(null);
      setDefringeSession(null);
      setCurveDeformerSession(null);
      setEnvelopeDeformerSession(null);
      setPencilEditorTarget(null);
      if (
        selectedTool === 'rotate-3d-2d' ||
        selectedTool === 'mesh-warp' ||
        selectedTool === 'liquify' ||
        selectedTool === 'smudge' ||
        selectedTool === 'clone' ||
        selectedTool === 'color-adjust' ||
        selectedTool === 'cel-shade' ||
        selectedTool === 'effects' ||
        selectedTool === 'smart-light' ||
        selectedTool === 'auto-fill' ||
        selectedTool === 'gradient' ||
        selectedTool === 'chroma-key' ||
        selectedTool === 'auto-rim-outline' ||
        selectedTool === 'palette-recolor' ||
        selectedTool === 'squash-stretch' ||
        selectedTool === 'halftone-shader' ||
        selectedTool === 'smart-cutout-rect' ||
        selectedTool === 'auto-shadow-drop' ||
        selectedTool === 'motion-smear' ||
        selectedTool === 'background-sky-gen' ||
        selectedTool === 'pixel-clean-defringe' ||
        selectedTool === 'curve-deformer' ||
        selectedTool === 'envelope-deformer'
      ) {
        setSelectedTool('pencil');
      }
    }

    if (selectedTool === 'transform') {
      const nextTransform = createTransformSession(
        projectRef.current,
        currentFrameIndex,
        activeLayerId,
        selection,
        lastTransformModeRef.current
      );
      setTransformSession(nextTransform);
    } else if (transformSession) {
      setTransformSession(null);
    }
    if (arcTrackerSession && arcTrackerSession.mode === 'auto') {
      setArcTrackerSession((prev) =>
        prev ? { ...prev, points: computeLayerArcPath(projectRef.current, activeLayerId) } : null
      );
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
    const minY = screen.headerHeight + 6;
    const maxGearY = Math.max(minY, screen.visualHeight - screen.footerHeight - 72);
    const maxGearX = Math.max(12, screen.width - 68);
    const maxBtnY = Math.max(minY, screen.visualHeight - screen.footerHeight - 66);
    const maxBtnX = Math.max(10, screen.width - 60);
    const { maxX: maxDockX, maxY: maxDockY } = getToolDockBounds();

    setGearPos((pos) => ({
      x: Math.max(12, Math.min(maxGearX, pos.x)),
      y: Math.max(minY, Math.min(maxGearY, pos.y)),
    }));
    setFloatingButtons((prev) =>
      prev.map((btn) => ({
        ...btn,
        x: Math.max(10, Math.min(maxBtnX, btn.x)),
        y: Math.max(minY, Math.min(maxBtnY, btn.y)),
      }))
    );
    setToolDockOffset((off) => ({
      x: Math.max(-maxDockX, Math.min(maxDockX, off.x)),
      y: Math.max(0, Math.min(maxDockY, off.y)),
    }));
    setReferenceWindow((rw) => {
      const safeW = Math.min(rw.width, Math.max(140, screen.width - 24));
      const safeH = Math.min(rw.height, Math.max(140, screen.visualHeight - 120));
      return {
        ...rw,
        width: safeW,
        height: safeH,
        x: Math.max(8, Math.min(Math.max(8, screen.width - safeW - 8), rw.x)),
        y: Math.max(8, Math.min(Math.max(8, screen.visualHeight - safeH - 80), rw.y)),
      };
    });
  }, [
    screen.width,
    screen.visualHeight,
    screen.headerHeight,
    screen.footerHeight,
    screen.orientation,
    selectedTool,
    floatingPasteId,
    toolDockHidden,
  ]);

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

  // Restore saved multi-layer bones whenever switching/copying/undoing frames or re-entering Bone/IK tools
  useEffect(() => {
    if (boneInertiaRafRef.current !== null) {
      window.cancelAnimationFrame(boneInertiaRafRef.current);
      boneInertiaRafRef.current = null;
    }
    bonePhysicsMemRef.current = createBonePhysicsMemory();
    if (skipNextRigSyncRef.current) {
      skipNextRigSyncRef.current = false;
      return;
    }
    const f = project.frames[currentFrameIndex];
    if (f?.rigBones && f.rigBones.length > 0) {
      const clonedBones = f.rigBones.map((b) => ({ ...b }));
      const layerIds =
        f.rigLayerIds && f.rigLayerIds.length > 0
          ? [...f.rigLayerIds]
          : Array.from(
              new Set(clonedBones.map((b) => b.layerId).filter((x): x is string => Boolean(x)))
            );
      setBones(clonedBones);
      setAnchoredRigLayerIds(layerIds);

      const isBoneTool =
        selectedTool === 'bone-puppet' ||
        selectedTool === 'bone-deformer' ||
        selectedTool === 'inverse-kinematics' ||
        selectedTool === 'mesh-scissor';
      if (isBoneTool) {
        let meshes = captureMultiLayerPuppetMeshes(
          project,
          currentFrameIndex,
          layerIds.length > 0 ? layerIds : [activeLayerIdRef.current]
        );
        if (meshes.length === 0) {
          const single = captureLayerPuppetMesh(
            project,
            currentFrameIndex,
            activeLayerIdRef.current
          );
          if (single) meshes = [single];
        }
        setPuppetMeshes(meshes);
        setPuppetMesh(meshes[0] || null);
        setBoneMode(meshes.length > 0 ? 'animate' : 'place');
      } else {
        setPuppetMeshes([]);
        setPuppetMesh(null);
      }
    } else {
      setBones([]);
      setAnchoredRigLayerIds([]);
      setSelectedBoneId(null);
      setBoneMode('place');
      const isBoneOrScissorTool =
        selectedTool === 'bone-puppet' ||
        selectedTool === 'bone-deformer' ||
        selectedTool === 'inverse-kinematics' ||
        selectedTool === 'mesh-scissor';
      if (isBoneOrScissorTool) {
        const single = captureLayerPuppetMesh(
          project,
          currentFrameIndex,
          activeLayerIdRef.current
        );
        setPuppetMeshes(single ? [single] : []);
        setPuppetMesh(single || null);
      } else {
        setPuppetMeshes([]);
        setPuppetMesh(null);
      }
    }
  }, [
    currentFrameIndex,
    project.id,
    project.frames[currentFrameIndex]?.rigBones,
    project.frames[currentFrameIndex]?.rigLayerIds,
    project.frames[currentFrameIndex]?.rigCutLinesByLayer,
    selectedTool,
    activeLayerId,
  ]);

  useEffect(() => {
    setPlaybackSpeed(clampGlobalSpeedMultiplier(project.playbackSpeedMultiplier ?? 1));
  }, [project.id, project.playbackSpeedMultiplier]);

  const frameExposureSignature = useMemo(
    () => project.frames.map((f) => f.exposure ?? 1).join(','),
    [project.frames]
  );

  useEffect(() => {
    if (!isPlaying || isDrawingOnly) {
      if (audioElRef.current && !audioElRef.current.paused) {
        audioElRef.current.pause();
      }
      return;
    }

    const audio = project.audio;
    const audioEl = audioElRef.current;
    const totalFrames = Math.max(1, project.frames.length);
    const startFrame = currentFrameIndex >= totalFrames - 1 ? 0 : currentFrameIndex;

    if (audio?.dataUrl && audio.syncToAudio && audioEl) {
      const baseTiming = computeTimelineTiming(project.frames, project.fps, 1);
      const offset = Math.max(0, audio.offsetSeconds || 0);
      const startTimeSec = baseTiming.frameStartTimesSec[startFrame] ?? 0;
      const safeAudioRate = Math.max(0.25, Math.min(4, playbackSpeed));
      try {
        audioEl.playbackRate = safeAudioRate;
        audioEl.currentTime = offset + startTimeSec;
        audioEl.play().catch(() => {});
      } catch {
        // ignore seek error
      }

      let rafId = 0;
      let fallbackStart = performance.now() - (startTimeSec / playbackSpeed) * 1000;
      let lastIdx = startFrame;

      const tick = () => {
        const elapsed =
          !audioEl.paused && Number.isFinite(audioEl.currentTime)
            ? Math.max(0, audioEl.currentTime - offset)
            : Math.max(0, ((performance.now() - fallbackStart) / 1000) * playbackSpeed);

        if (elapsed >= baseTiming.totalDurationSec) {
          if (isLooping) {
            try {
              audioEl.currentTime = offset;
              if (audioEl.paused) audioEl.play().catch(() => {});
            } catch {
              // ignore
            }
            fallbackStart = performance.now();
            if (lastIdx !== 0) {
              lastIdx = 0;
              setCurrentFrameIndex(0);
            }
          } else {
            audioEl.pause();
            if (lastIdx !== totalFrames - 1) {
              lastIdx = totalFrames - 1;
              setCurrentFrameIndex(totalFrames - 1);
            }
            setIsPlaying(false);
            return;
          }
        } else {
          const target = findFrameIndexAtTime(baseTiming, elapsed);
          if (target !== lastIdx) {
            lastIdx = target;
            setCurrentFrameIndex(target);
          }
        }
        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(rafId);
        audioEl.pause();
      };
    }

    const timing = computeTimelineTiming(project.frames, project.fps, playbackSpeed);
    const totalDur = Math.max(0.01, timing.totalDurationSec);
    const startSec = timing.frameStartTimesSec[startFrame] ?? 0;
    let startWall = performance.now() - startSec * 1000;
    let lastIdx = startFrame;
    let rafId = 0;

    const tick = () => {
      const elapsedSec = Math.max(0, (performance.now() - startWall) / 1000);
      if (elapsedSec >= totalDur) {
        if (isLooping) {
          const wrapped = elapsedSec % totalDur;
          startWall = performance.now() - wrapped * 1000;
          const target = findFrameIndexAtTime(timing, wrapped);
          if (target !== lastIdx) {
            lastIdx = target;
            setCurrentFrameIndex(target);
          }
        } else {
          if (lastIdx !== totalFrames - 1) {
            lastIdx = totalFrames - 1;
            setCurrentFrameIndex(totalFrames - 1);
          }
          setIsPlaying(false);
          return;
        }
      } else {
        const target = findFrameIndexAtTime(timing, elapsedSec);
        if (target !== lastIdx) {
          lastIdx = target;
          setCurrentFrameIndex(target);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    isDrawingOnly,
    project.fps,
    playbackSpeed,
    project.frames.length,
    frameExposureSignature,
    project.audio?.dataUrl,
    project.audio?.syncToAudio,
    project.audio?.offsetSeconds,
    isLooping,
  ]);

  const baseScale = useMemo(() => {
    const padX = screen.canvasPadding + (rightPanelOpen && !isFullscreen && screen.isMobile ? 28 : 0);
    const padY = screen.canvasPadding;
    const availW = Math.max(120, viewportSize.width - padX);
    const availH = Math.max(120, viewportSize.height - padY);
    return Math.min(availW / project.width, availH / project.height);
  }, [viewportSize, project.width, project.height, screen.canvasPadding, screen.isMobile, rightPanelOpen, isFullscreen]);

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

  const morphPreviewElements = useMemo(() => {
    if (isPlaying || isDrawingOnly || project.frames.length < 2) return null;
    if (selectedTool === 'morphing' && morphPreviewOn) {
      const fA = project.frames[currentFrameIndex];
      const safeB = Math.max(0, Math.min(project.frames.length - 1, morphTargetIdx));
      const fB = project.frames[safeB];
      if (!fA || !fB || safeB === currentFrameIndex) return null;
      return morphFrameElementsAtT(fA.elements, fB.elements, morphRatio, activeLayerId);
    }
    if (selectedTool === 'breakdown-assistant' && breakdownPreviewOn) {
      const safeA = Math.max(0, Math.min(project.frames.length - 1, breakdownPrevIdx));
      const safeB = Math.max(0, Math.min(project.frames.length - 1, breakdownNextIdx));
      const fA = project.frames[safeA];
      const fB = project.frames[safeB];
      if (!fA || !fB || safeA === safeB) return null;
      return morphFrameElementsAtT(
        fA.elements,
        fB.elements,
        breakdownPercent / 100,
        activeLayerId
      );
    }
    return null;
  }, [
    isPlaying,
    isDrawingOnly,
    selectedTool,
    morphPreviewOn,
    morphTargetIdx,
    morphRatio,
    breakdownPreviewOn,
    breakdownPrevIdx,
    breakdownNextIdx,
    breakdownPercent,
    project.frames,
    currentFrameIndex,
    activeLayerId,
  ]);

  const resolvedPencilEditorTarget = useMemo(() => {
    if (selectedTool !== 'pencil-editor' || !pencilEditorTarget) return null;
    const frame = project.frames[currentFrameIndex];
    const el = frame?.elements.find((item) => item.id === pencilEditorTarget.id);
    if (!el) return null;
    return { element: el, selectedNodeIdx: pencilEditorTarget.nodeIndex };
  }, [selectedTool, pencilEditorTarget, project.frames, currentFrameIndex]);

  const computeSymmetryStrokes = (
    pts: Point[],
    mode: SymmetryMode,
    radialCount: number,
    axis: Point,
    kaleidoscope: boolean = false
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
    const count = Math.max(3, Math.min(16, radialCount));
    const out: Point[][] = [];
    for (let k = 0; k < count; k++) {
      const ang = (k * 2 * Math.PI) / count;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      if (k > 0) {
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
      if (kaleidoscope) {
        out.push(
          pts.map((p) => {
            const dx = p.x - axis.x;
            const dy = -(p.y - axis.y);
            return {
              x: axis.x + dx * cos - dy * sin,
              y: axis.y + dx * sin + dy * cos,
            };
          })
        );
      }
    }
    return out;
  };

  // Render composite canvas (supports imperative RAF ticks without React re-renders)
  useEffect(() => {
    const drawCompositeFrame = (timeSecOverride?: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const tSec = timeSecOverride ?? liveTimeSecRef.current;
      const showPuppet =
        (selectedTool === 'bone-puppet' ||
          selectedTool === 'bone-deformer' ||
          selectedTool === 'inverse-kinematics' ||
          selectedTool === 'mesh-scissor') &&
        !isPlaying;
      const showBodyMotion = selectedTool === 'body-motion' && !isPlaying && bodyRig !== null;
      const showMeshWarp = selectedTool === 'mesh-warp' && !isPlaying && meshWarpSession !== null;
      const showTransform = selectedTool === 'transform' && !isPlaying && transformSession !== null;
      const showRotate3D2D = selectedTool === 'rotate-3d-2d' && !isPlaying && rotate3D2DSession !== null;
      const showMotion = selectedTool === 'motion-path' && !isPlaying && motionPath !== null;
      const showSmartLight = selectedTool === 'smart-light' && !isPlaying && smartLightSession !== null;
      const showEffects = selectedTool === 'effects' && !isPlaying && effectsSession !== null;
      const showAutoFill = selectedTool === 'auto-fill' && !isPlaying && autoFillSession !== null;

      if (
        showEffects &&
        effectsSession &&
        hasAnyLoopingEffect(effectsSession.config) &&
        !effectsLoopPaused
      ) {
        getEffectsSessionLoopFrame(effectsSession, tSec);
      }

      let moveObjectOverlay: Parameters<typeof renderCompositeCanvas>[3]['moveObjectOverlay'] = null;
      if (selectedTool === 'move-object' && !isPlaying) {
        const currLayer = project.layers.find((l) => l.id === activeLayerId);
        const currLayerEls = (project.frames[currentFrameIndex]?.elements || []).filter(
          (el) => el.layerId === activeLayerId
        );
        const bounds = computeLayerElementsBounds(project.width, project.height, currLayerEls) || {
          x: project.width * 0.25,
          y: project.height * 0.25,
          width: project.width * 0.5,
          height: project.height * 0.5,
        };
        const lt = currLayer?.liveTransform || createDefaultLayerLiveTransform();
        moveObjectOverlay = {
          bounds,
          evalTransform: evaluateLayerLiveTransform(lt, tSec),
          loopEnabled: Boolean(lt.motionLoop?.enabled),
          loopMode: lt.motionLoop?.mode || 'none',
          amplitudeX: lt.motionLoop?.amplitudeX ?? 32,
          amplitudeY: lt.motionLoop?.amplitudeY ?? 36,
          activeHandle: moveObjectHandle,
        };
      }

    const isSymmetryActive =
      selectedTool === 'symmetry' ||
      (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'symmetry');
    const isPerspectiveActive =
      selectedTool === 'perspective-grid' ||
      (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'perspective');

    const extraActiveStrokes =
      isSymmetryActive && activeStroke && activeStroke.points.length > 0
        ? computeSymmetryStrokes(
            activeStroke.points,
            symmetryMode,
            symmetryRadialCount,
            symmetryAxis,
            symmetryKaleidoscope
          ).map((pts) => ({
            ...activeStroke,
            points: pts,
            pointWidths: activeStroke.pointWidths,
          }))
        : selectedTool === 'kaleidoscope-draw' && activeStroke && activeStroke.points.length > 0
        ? computeKaleidoscopeStrokes(
            activeStroke.points,
            kaleidoscopeCenter,
            kaleidoscopeSectors,
            kaleidoscopeMirror
          ).map((pts) => ({
            ...activeStroke,
            points: pts,
            pointWidths: activeStroke.pointWidths,
          }))
        : selectedTool === 'ribbon-parallel-3' && activeStroke && activeStroke.points.length > 1
        ? buildTripleParallelPaths(activeStroke.points, ribbonSpacing)
            .slice(1)
            .map((pts) => ({
              ...activeStroke,
              points: pts,
              pointWidths: activeStroke.pointWidths,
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
      paperCheckerboard: Boolean(project.paperCheckerboard || project.paperColor === 'transparent'),
      layers: project.layers,
      frames: project.frames,
      currentFrameIndex,
      onionSkin: onionSkin && !isPlaying && !isDrawingOnly,
      showGrid,
      gridSize: project.gridSize,
      gridOpacity: project.gridOpacity,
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
      puppetMeshes:
        !showBodyMotion && showPuppet
          ? puppetMeshes.length > 0
            ? puppetMeshes
            : puppetMesh
            ? [puppetMesh]
            : null
          : null,
      puppetBones: showBodyMotion
        ? bodyPosedBones
        : showPuppet
        ? bones
        : undefined,
      puppetFalloff: showBodyMotion ? { pad: 14, power: 2.5 } : undefined,
      selectedBoneId: showBodyMotion ? selectedBodyJointId : selectedBoneId,
      showBonesOverlay: showBodyMotion ? bodyShowBones : showPuppet,
      showBoneMesh: showPuppet && showBoneMesh,
      scissorCutPreview: showPuppet ? scissorCutPreview : null,
      meshWarpSession: showMeshWarp ? meshWarpSession : null,
      activeMeshVertex: showMeshWarp ? activeMeshVertex : null,
      meshPushCursor: showMeshWarp ? meshPushCursor : null,
      transformSession: showTransform ? transformSession : null,
      activeTransformHandle: showTransform ? activeTransformHandle : null,
      rotate3D2DSession: showRotate3D2D ? rotate3D2DSession : null,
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
      trajectoryTracerOverlay:
        selectedTool === 'trajectory-tracer' && !isPlaying && trajectorySession
          ? {
              session: trajectorySession,
              activeStroke: trajectoryActiveStroke,
            }
          : null,
      smartLightSession: showSmartLight ? smartLightSession : null,
      activeLightHandle: showSmartLight ? activeLightHandle : null,
      effectsSession: showEffects ? effectsSession : null,
      autoFillSession: showAutoFill ? autoFillSession : null,
      symmetryOverlay:
        isSymmetryActive && !isPlaying
          ? {
              mode: symmetryMode,
              axisX: symmetryAxis.x,
              axisY: symmetryAxis.y,
              radialCount: symmetryRadialCount,
              kaleidoscope: symmetryKaleidoscope,
            }
          : null,
      wetMixerPreview:
        !isPlaying && wetMixerSessionRef.current
          ? {
              layerId: activeLayerId,
              canvas: wetMixerSessionRef.current.strokeCanvas,
              opacity: brushOpacity,
            }
          : null,
      ellipseGuideOverlay:
        !isPlaying && ellipseGuide?.enabled
          ? {
              guide: ellipseGuide,
              showHandles: selectedTool === 'ellipse-guide',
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
        isPerspectiveActive && !isPlaying ? perspectiveSession : null,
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
      liveTimeSec: tSec,
      liveFast: true,
      moveObjectOverlay,
      modernLayerOverride:
        !isPlaying
          ? selectedTool === 'chroma-key' && chromaKeySession
            ? { layerId: chromaKeySession.layerId, canvas: chromaKeySession.outputCanvas }
            : selectedTool === 'auto-rim-outline' && autoOutlineSession
            ? { layerId: autoOutlineSession.layerId, canvas: autoOutlineSession.outputCanvas }
            : selectedTool === 'palette-recolor' && recolorSession
            ? { layerId: recolorSession.layerId, canvas: recolorSession.outputCanvas }
            : selectedTool === 'squash-stretch' && squashStretchSession
            ? { layerId: squashStretchSession.layerId, canvas: squashStretchSession.outputCanvas }
            : selectedTool === 'halftone-shader' && halftoneSession
            ? { layerId: halftoneSession.layerId, canvas: halftoneSession.outputCanvas }
            : selectedTool === 'smart-cutout-rect' && cutoutRectSession
            ? { layerId: cutoutRectSession.layerId, canvas: cutoutRectSession.outputCanvas }
            : selectedTool === 'auto-shadow-drop' && groundShadowSession
            ? { layerId: groundShadowSession.layerId, canvas: groundShadowSession.outputCanvas }
            : selectedTool === 'motion-smear' && motionSmearSession
            ? { layerId: motionSmearSession.layerId, canvas: motionSmearSession.outputCanvas }
            : selectedTool === 'background-sky-gen' && skyBgSession
            ? { layerId: skyBgSession.layerId, canvas: skyBgSession.outputCanvas }
            : selectedTool === 'pixel-clean-defringe' && defringeSession
            ? { layerId: defringeSession.layerId, canvas: defringeSession.outputCanvas }
            : null
          : null,
      shiftTraceSession:
        !isPlaying && (selectedTool === 'frame-shift' || shiftTracePinned)
          ? shiftTraceSession
          : null,
      shiftTraceActive: selectedTool === 'frame-shift',
      arcTrackerSession:
        !isPlaying && (selectedTool === 'arc-tracker' || arcTrackerPinned)
          ? arcTrackerSession
          : null,
      squashStretchSession:
        !isPlaying && selectedTool === 'squash-stretch' ? squashStretchSession : null,
      halftoneCursor:
        !isPlaying && selectedTool === 'halftone-shader' ? halftoneCursor : null,
      halftoneBrushRadius: halftoneSession?.brushRadius,
      vectorCleanCursor:
        !isPlaying && selectedTool === 'magic-vector-clean' ? vectorCleanCursor : null,
      vectorCleanRadius:
        selectedTool === 'magic-vector-clean' ? vectorCleanRadius : undefined,
      customGhostSession:
        !isPlaying && (selectedTool === 'frame-onion-custom' || customGhostSession?.pinned)
          ? customGhostSession
          : null,
      splitWipeSession:
        !isPlaying && selectedTool === 'split-wipe-compare' ? splitWipeSession : null,
      cutoutRectSession:
        !isPlaying && selectedTool === 'smart-cutout-rect' ? cutoutRectSession : null,
      motionSmearSession:
        !isPlaying && selectedTool === 'motion-smear' ? motionSmearSession : null,
      sfxStampOverlay:
        !isPlaying && selectedTool === 'speech-sfx-stamp' && sfxCursor
          ? { cursor: sfxCursor, config: sfxConfig }
          : null,
      loopSeamConfig:
        !isPlaying && selectedTool === 'loop-seam-helper' ? loopSeamConfig : null,
      curveDeformerSession:
        !isPlaying && selectedTool === 'curve-deformer' ? curveDeformerSession : null,
      activeCurveHandle:
        !isPlaying && selectedTool === 'curve-deformer' ? activeCurveHandle : null,
      envelopeDeformerSession:
        !isPlaying && selectedTool === 'envelope-deformer' ? envelopeDeformerSession : null,
      activeEnvelopeHandle:
        !isPlaying && selectedTool === 'envelope-deformer' ? activeEnvelopeHandle : null,
      pencilEditorTarget: !isPlaying ? resolvedPencilEditorTarget : null,
      compositorNodes: project.compositorNodes,
      multiplaneCamera: project.multiplaneCamera,
      dynamicBackground: project.dynamicBackground,
      showInvisibleStrokes:
        !isPlaying &&
        (showInvisibleStrokes ||
          selectedTool === 'invisible-stroke' ||
          selectedTool === 'close-gap' ||
          selectedTool === 'create-color-art' ||
          selectedTool === 'paint-unpainted' ||
          selectedTool === 'repaint' ||
          selectedTool === 'sublayer-art'),
      morphPreviewElements,
      activeSubLayer,
      isInvisibleStrokeActive: selectedTool === 'invisible-stroke',
      activeSwatchId,
      ikMode: selectedTool === 'inverse-kinematics',
      chainMode: boneChainMode,
      pegOverlay:
        selectedTool === 'pegs' && !isPlaying
          ? {
              activeLayerId,
              mode: pegMode,
              activeHandle: pegActiveHandle,
            }
          : null,
    });
    };

    renderCompositeNowRef.current = drawCompositeFrame;
    drawCompositeFrame(liveTimeSecRef.current);
    return () => {
      if (renderCompositeNowRef.current === drawCompositeFrame) {
        renderCompositeNowRef.current = null;
      }
    };
  }, [
    isDrawingOnly,
    project.width,
    project.height,
    project.paperColor,
    project.paperCheckerboard,
    project.dynamicBackground,
    project.gridSize,
    project.gridOpacity,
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
    puppetMeshes,
    anchoredRigLayerIds,
    bones,
    selectedBoneId,
    showBoneMesh,
    scissorCutPreview,
    meshWarpSession,
    activeMeshVertex,
    meshPushCursor,
    bodyRig,
    bodyPosedBones,
    bodyShowBones,
    selectedBodyJointId,
    transformSession,
    activeTransformHandle,
    rotate3D2DSession,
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
    symmetryKaleidoscope,
    symmetryAxis,
    tubeInnerColor,
    wetMixerTick,
    ellipseGuide,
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
    shiftTraceSession,
    shiftTracePinned,
    shiftTraceTick,
    arcTrackerSession,
    arcTrackerPinned,
    arcTrackerTick,
    vectorCleanCursor,
    vectorCleanRadius,
    chromaKeySession,
    chromaKeyTick,
    autoOutlineSession,
    autoOutlineTick,
    recolorSession,
    recolorTick,
    squashStretchSession,
    squashStretchTick,
    halftoneSession,
    halftoneCursor,
    halftoneTick,
    customGhostSession,
    customGhostTick,
    splitWipeSession,
    splitWipeTick,
    cutoutRectSession,
    cutoutRectTick,
    groundShadowSession,
    groundShadowTick,
    motionSmearSession,
    motionSmearTick,
    sfxCursor,
    sfxConfig,
    skyBgSession,
    skyBgTick,
    defringeSession,
    defringeTick,
    loopSeamConfig,
    effectsLoopPaused,
    activeLayerId,
    moveObjectHandle,
    activeSubLayer,
    showInvisibleStrokes,
    resolvedPencilEditorTarget,
    curveDeformerSession,
    activeCurveHandle,
    envelopeDeformerSession,
    activeEnvelopeHandle,
    morphPreviewElements,
    project.compositorNodes,
    project.multiplaneCamera,
    project.dynamicSwatches,
    activeSwatchId,
    guideComboMode,
    ikPinRoot,
    boneChainMode,
    pegMode,
    pegActiveHandle,
    trajectorySession,
    trajectoryActiveStroke,
    kaleidoscopeSectors,
    kaleidoscopeMirror,
    kaleidoscopeCenter,
    ribbonSpacing,
  ]);

  const pushHistorySnapshot = (
    proj: Project,
    frameIdx: number = currentFrameIndexRef.current,
    layerId: string = activeLayerIdRef.current
  ) => {
    const snap = createHistorySnapshot(proj, frameIdx, layerId);
    const sliced = historyRef.current.slice(0, historyIndexRef.current + 1);
    const nextHist = [...sliced, snap].slice(-60);
    const nextIdx = nextHist.length - 1;
    historyRef.current = nextHist;
    historyIndexRef.current = nextIdx;
    setHistory(nextHist);
    setHistoryIndex(nextIdx);
  };

  const commitProjectChange = (
    updatedProj: Project,
    opts?: { frameIndex?: number; activeLayerId?: string }
  ) => {
    const nextFrameIdx = opts?.frameIndex ?? currentFrameIndexRef.current;
    const nextLayerId = opts?.activeLayerId ?? activeLayerIdRef.current;
    projectRef.current = updatedProj;
    if (opts?.frameIndex !== undefined) {
      currentFrameIndexRef.current = opts.frameIndex;
      setCurrentFrameIndex(opts.frameIndex);
    }
    if (opts?.activeLayerId !== undefined) {
      activeLayerIdRef.current = opts.activeLayerId;
      setActiveLayerId(opts.activeLayerId);
    }
    onUpdateProject(updatedProj);
    pushHistorySnapshot(updatedProj, nextFrameIdx, nextLayerId);
  };

  const commitLiveStateSnapshot = () => {
    const latest = projectRef.current;
    const curSnap = historyRef.current[historyIndexRef.current];
    if (
      curSnap &&
      curSnap.layers === latest.layers &&
      curSnap.frames === latest.frames &&
      curSnap.paperColor === latest.paperColor &&
      curSnap.fps === latest.fps &&
      curSnap.width === latest.width &&
      curSnap.height === latest.height &&
      curSnap.cameraKeyframes === latest.cameraKeyframes &&
      curSnap.cameraEnabled === latest.cameraEnabled &&
      curSnap.dynamicBackground === latest.dynamicBackground
    ) {
      return;
    }
    pushHistorySnapshot(latest, currentFrameIndexRef.current, activeLayerIdRef.current);
  };

  const commitFrames = (newFrames: Frame[]) => {
    const latest = projectRef.current;
    const updatedProj: Project = {
      ...latest,
      frames: newFrames,
      updatedAt: Date.now(),
    };
    commitProjectChange(updatedProj);
  };

  const applyHistorySnapshot = (snap: HistorySnapshot, targetIdx: number) => {
    const latest = projectRef.current;
    const layerStillExists = snap.layers.some((l) => l.id === snap.activeLayerId);
    const fallbackLayerId =
      snap.layers[snap.layers.length - 1]?.id || snap.layers[0]?.id || 'layer-1';
    const nextLayerId = layerStillExists ? snap.activeLayerId : fallbackLayerId;
    const clampedFrameIdx = Math.max(
      0,
      Math.min(snap.currentFrameIndex, Math.max(0, snap.frames.length - 1))
    );

    historyIndexRef.current = targetIdx;
    setHistoryIndex(targetIdx);

    const restoredProj: Project = {
      ...latest,
      frames: snap.frames,
      layers: snap.layers,
      paperColor: snap.paperColor,
      fps: snap.fps,
      width: snap.width,
      height: snap.height,
      mode: snap.mode,
      audio: snap.audio ?? null,
      cameraEnabled: snap.cameraEnabled,
      cameraKeyframes: snap.cameraKeyframes,
      stylePresetId: snap.stylePresetId,
      guideOverlay: snap.guideOverlay,
      onionSkinConfig: snap.onionSkinConfig,
      dynamicSwatches: snap.dynamicSwatches,
      compositorNodes: snap.compositorNodes,
      multiplaneCamera: snap.multiplaneCamera,
      masterControllers: snap.masterControllers,
      dynamicBackground: snap.dynamicBackground ?? null,
      updatedAt: Date.now(),
    };

    projectRef.current = restoredProj;
    currentFrameIndexRef.current = clampedFrameIdx;
    activeLayerIdRef.current = nextLayerId;

    onUpdateProject(restoredProj);
    setCurrentFrameIndex(clampedFrameIdx);
    setActiveLayerId(nextLayerId);
    if (snap.onionSkinConfig) setOnionSkinConfig(snap.onionSkinConfig);
    if (snap.guideOverlay) setGuideOverlay(snap.guideOverlay);
    if (snap.stylePresetId) setActiveStyleId(snap.stylePresetId);

    setFloatingPasteId(null);
    setSelection(null);
    setTransformSession(null);
    setMeshWarpSession(null);
    setEffectsSession(null);
    setSmartLightSession(null);
    setAutoFillSession(null);
  };

  const handleUndo = () => {
    if (historyIndexRef.current > 0) {
      const prevIdx = historyIndexRef.current - 1;
      applyHistorySnapshot(historyRef.current[prevIdx], prevIdx);
    }
  };

  const handleRedo = () => {
    if (historyIndexRef.current < historyRef.current.length - 1) {
      const nextIdx = historyIndexRef.current + 1;
      applyHistorySnapshot(historyRef.current[nextIdx], nextIdx);
    }
  };

  const keyboardActionsRef = useRef<{
    executeAction: (action: KeybindAction) => void;
    executeCommand: (cmd: StudioKeybindCommand) => void;
    selectTool: (t: ToolType) => void;
  }>({
    executeAction: () => {},
    executeCommand: () => {},
    selectTool: () => {},
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isCapturingKeybindRef.current) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const combo = normalizeKeyboardEventToCombo(e);
      if (!combo) return;

      const matched = keybindsRef.current.filter(
        (kb) => kb.enabled && kb.keyCombo === combo && kb.actions.length > 0
      );
      if (matched.length === 0) return;

      e.preventDefault();
      const allActions = matched.flatMap((kb) => kb.actions);
      if (allActions.length === 0) return;

      keyboardActionsRef.current.executeAction(allActions[0]);
      if (allActions.length > 1) {
        allActions.slice(1).forEach((act, idx) => {
          window.setTimeout(() => {
            keyboardActionsRef.current.executeAction(act);
          }, (idx + 1) * 24);
        });
        showToastMsg(
          `Macro [${formatKeyComboDisplay(combo)}]: ${matched.map((m) => m.name).join(' + ')}`
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleResetView = () => {
    const resetPan = { x: 0, y: 0 };
    viewRef.current = { zoom: 1, rotation: 0, pan: resetPan };
    setPan(resetPan);
    setZoom(1);
    setRotation(0);
    setFlipX(false);
  };

  const handleFitCanvasToScreen = () => {
    handleResetView();
    showToastMsg('Vista encajada al 100% en pantalla');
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
    const latest = projectRef.current;
    if (mode === 'drawing') {
      setIsPlaying(false);
      setMotionPath(null);
      setAutoFillSession(null);
      if (selectedTool === 'motion-path' || selectedTool === 'auto-fill' || selectedTool === 'camera') {
        setSelectedTool('pencil');
      }
      const keptFrame = latest.frames[currentFrameIndexRef.current] || latest.frames[0];
      const singleFrames = keptFrame
        ? [keptFrame]
        : [{ id: `f-${Date.now()}`, elements: [] }];
      commitProjectChange(
        { ...latest, mode: 'drawing', frames: singleFrames, updatedAt: Date.now() },
        { frameIndex: 0 }
      );
      showToastMsg('Modo Solo Dibujo activado');
    } else {
      commitProjectChange({ ...latest, mode: 'animation', updatedAt: Date.now() });
      showToastMsg('Modo Animación 2D activado');
    }
  };

  // Audio Import & Sync Handlers
  const handleUploadAudio = async (file: File) => {
    try {
      showToastMsg('Analizando audio...');
      const info = await analyzeAudioFile(file);
      const latest = projectRef.current;
      let nextFps = latest.fps;
      let targetCount = Math.round(info.duration * nextFps);
      if (targetCount > 240) {
        targetCount = Math.min(240, Math.max(latest.frames.length, 120));
        nextFps = computeTargetFpsForAudio(info.duration, 0, targetCount);
      }
      targetCount = Math.max(2, targetCount);

      const nextFrames: Frame[] = Array.from({ length: targetCount }, (_, i) =>
        latest.frames[i]
          ? latest.frames[i]
          : { id: `f-${Date.now()}-${i}`, elements: [] }
      );

      commitProjectChange({
        ...latest,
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
      showToastMsg(
        `Audio "${info.name}" sincronizado · ${targetCount} fot. a ${nextFps} FPS`
      );
    } catch {
      showToastMsg('No se pudo cargar el archivo de audio');
    }
  };

  const handleUpdateAudio = (patch: Partial<ProjectAudioConfig>) => {
    const latest = projectRef.current;
    if (!latest.audio) return;
    commitProjectChange({
      ...latest,
      audio: { ...latest.audio, ...patch },
      updatedAt: Date.now(),
    });
  };

  const handleRemoveAudio = () => {
    const latest = projectRef.current;
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
    }
    commitProjectChange({
      ...latest,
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
    const clampedIdx =
      currentFrameIndex >= targetCount ? targetCount - 1 : currentFrameIndexRef.current;
    commitProjectChange(
      { ...projectRef.current, frames: nextFrames, updatedAt: Date.now() },
      { frameIndex: clampedIdx }
    );
    showToastMsg(`Fotogramas ajustados al audio (${targetCount} fot.)`);
  };

  const handleFitFpsToAudio = () => {
    const latest = projectRef.current;
    if (!latest.audio) return;
    const targetFps = computeTargetFpsForAudio(
      latest.audio.duration,
      latest.audio.offsetSeconds,
      latest.frames.length
    );
    commitProjectChange({
      ...latest,
      fps: targetFps,
      updatedAt: Date.now(),
    });
    showToastMsg(`FPS ajustado al audio (${targetFps} FPS)`);
  };

  // 2D Camera Keyframe Helpers
  const upsertCameraKeyframe = (patch: Partial<CameraKeyframe>, commit = true) => {
    const latest = projectRef.current;
    const fIdx = currentFrameIndexRef.current;
    const base = evaluateCameraAtFrame(latest, fIdx);
    const nextKf: CameraKeyframe = {
      frameIndex: fIdx,
      x: patch.x ?? base.x,
      y: patch.y ?? base.y,
      zoom: patch.zoom ?? base.zoom,
      rotation: patch.rotation ?? base.rotation,
      shake: patch.shake ?? base.shake,
    };
    const existing = (latest.cameraKeyframes || []).filter(
      (k) => k.frameIndex !== fIdx
    );
    const updatedProj: Project = {
      ...latest,
      cameraEnabled: true,
      cameraKeyframes: [...existing, nextKf].sort((a, b) => a.frameIndex - b.frameIndex),
      updatedAt: Date.now(),
    };
    if (commit) {
      commitProjectChange(updatedProj);
    } else {
      projectRef.current = updatedProj;
      onUpdateProject(updatedProj);
    }
  };

  const removeCameraKeyframeAtCurrent = () => {
    const latest = projectRef.current;
    const fIdx = currentFrameIndexRef.current;
    const next = (latest.cameraKeyframes || []).filter(
      (k) => k.frameIndex !== fIdx
    );
    commitProjectChange({
      ...latest,
      cameraKeyframes: next,
      updatedAt: Date.now(),
    });
    showToastMsg(`Keyframe de cámara quitado en F${fIdx + 1}`);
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

  const getEffectiveAnchoredLayerIds = (
    boneList: BoneNode[] = bones,
    explicitIds: string[] = anchoredRigLayerIds
  ): string[] => {
    const set = new Set<string>(explicitIds);
    for (const b of boneList) {
      if (b.layerId) set.add(b.layerId);
    }
    if (set.size === 0) set.add(activeLayerId);
    return Array.from(set);
  };

  const persistCurrentFrameRig = (
    nextBones: BoneNode[],
    nextLayerIds: string[],
    opts?: {
      bakePose?: boolean;
      meshesToBake?: PuppetMeshData[];
      keepStateUncaptured?: boolean;
      cutLinesByLayerOverride?: Record<string, MeshCutLine[]> | null;
    }
  ) => {
    const latest = projectRef.current;
    const fIdx = currentFrameIndexRef.current;
    const currFrame = latest.frames[fIdx];
    if (!currFrame) return;

    const uniqueLayerIds = Array.from(new Set(nextLayerIds));
    const shouldBake = Boolean(opts?.bakePose && opts.meshesToBake && opts.meshesToBake.length > 0);
    const now = Date.now();
    const bakedByLayer = new Map<string, CanvasElement>();

    if (shouldBake && opts?.meshesToBake) {
      opts.meshesToBake.forEach((m, idx) => {
        const { dataUrl, canvas } = bakePuppetToCanvas(latest, m, nextBones);
        registerBitmapCanvas(dataUrl, canvas);
        bakedByLayer.set(m.layerId, {
          id: `puppet-${now}-${idx}`,
          layerId: m.layerId,
          type: 'bitmap',
          x: 0,
          y: 0,
          width: latest.width,
          height: latest.height,
          dataUrl,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
        });
      });
    }

    const savedBones: BoneNode[] = nextBones.map((b) =>
      shouldBake
        ? { ...b, restX: b.x, restY: b.y }
        : { ...b }
    );

    const nextElements =
      shouldBake && bakedByLayer.size > 0
        ? [
            ...currFrame.elements.filter((el) => !bakedByLayer.has(el.layerId)),
            ...Array.from(bakedByLayer.values()),
          ]
        : currFrame.elements;

    const nextCutLines =
      opts?.cutLinesByLayerOverride !== undefined
        ? opts.cutLinesByLayerOverride && Object.keys(opts.cutLinesByLayerOverride).length > 0
          ? opts.cutLinesByLayerOverride
          : undefined
        : currFrame.rigCutLinesByLayer;

    const nextFrames = latest.frames.map((f, idx) =>
      idx === fIdx
        ? {
            ...f,
            elements: nextElements,
            rigBones: savedBones.length > 0 ? savedBones : undefined,
            rigLayerIds:
              savedBones.length > 0 || uniqueLayerIds.length > 0 ? uniqueLayerIds : undefined,
            rigCutLinesByLayer: nextCutLines,
          }
        : f
    );

    if (opts?.keepStateUncaptured !== false) {
      skipNextRigSyncRef.current = true;
    }
    commitFrames(nextFrames);
  };

  const clearCurrentFrameRig = () => {
    setBones([]);
    setAnchoredRigLayerIds([]);
    setSelectedBoneId(null);
    setBoneMode('place');
    const latest = projectRef.current;
    const fIdx = currentFrameIndexRef.current;
    const currFrame = latest.frames[fIdx];
    const isBoneTool =
      selectedTool === 'bone-puppet' ||
      selectedTool === 'bone-deformer' ||
      selectedTool === 'inverse-kinematics' ||
      selectedTool === 'mesh-scissor';
    const previewMesh = isBoneTool
      ? captureLayerPuppetMesh(latest, fIdx, activeLayerIdRef.current)
      : null;
    setPuppetMesh(previewMesh);
    setPuppetMeshes(previewMesh ? [previewMesh] : []);
    if (currFrame && (currFrame.rigBones || currFrame.rigLayerIds)) {
      skipNextRigSyncRef.current = true;
      const nextFrames = latest.frames.map((f, idx) =>
        idx === fIdx
          ? {
              ...f,
              rigBones: undefined,
              rigLayerIds: undefined,
            }
          : f
      );
      commitFrames(nextFrames);
    }
  };

  const handleApplyScissorCut = (start: Point, end: Point): boolean => {
    if (Math.hypot(end.x - start.x, end.y - start.y) < 10) return false;
    stopBoneInertiaSettle();
    bonePhysicsMemRef.current = createBonePhysicsMemory();

    const latest = projectRef.current;
    const fIdx = currentFrameIndexRef.current;
    const currFrame = latest.frames[fIdx];
    if (!currFrame) return false;

    let workingMeshes = puppetMeshesRef.current;
    if (workingMeshes.length === 0) {
      const effIds = getEffectiveAnchoredLayerIds(bonesRef.current, anchoredRigLayerIdsRef.current);
      workingMeshes = captureMultiLayerPuppetMeshes(latest, fIdx, effIds);
      if (workingMeshes.length === 0) {
        const single = captureLayerPuppetMesh(latest, fIdx, activeLayerIdRef.current);
        if (single) workingMeshes = [single];
      }
    }
    if (workingMeshes.length === 0) {
      showToastMsg('Dibuja o selecciona un objeto para cortar su malla');
      return false;
    }

    const cutId = `cut-${Date.now()}`;
    let didAnySlice = false;
    let firstCutA = start;
    let firstCutB = end;
    const nextMeshes: PuppetMeshData[] = [];
    const nextCutMap: Record<string, MeshCutLine[]> = {
      ...(currFrame.rigCutLinesByLayer || {}),
    };

    for (const m of workingMeshes) {
      const sliced = slicePuppetMeshWithLine(m, start, end, bonesRef.current, cutId);
      nextMeshes.push(sliced.mesh);
      if (sliced.didSlice) {
        if (!didAnySlice) {
          firstCutA = sliced.restCutA;
          firstCutB = sliced.restCutB;
        }
        didAnySlice = true;
        if (sliced.mesh.cutLines && sliced.mesh.cutLines.length > 0) {
          nextCutMap[sliced.mesh.layerId] = sliced.mesh.cutLines;
        }
      }
    }

    if (!didAnySlice) {
      showToastMsg('Traza la línea de tijera cruzando la malla del objeto');
      return false;
    }

    const prevBones = bonesRef.current;
    const nextBones = splitBonesAcrossCutLine(prevBones, nextMeshes, firstCutA, firstCutB);
    const nextLayerIds = getEffectiveAnchoredLayerIds(
      nextBones,
      nextMeshes.map((m) => m.layerId)
    );

    bonesRef.current = nextBones;
    setBones(nextBones);
    setPuppetMeshes(nextMeshes);
    setPuppetMesh(nextMeshes[0] || null);
    setAnchoredRigLayerIds(nextLayerIds);
    setBoneMode('animate');
    setShowBoneMesh(true);
    if (nextBones.length > prevBones.length) {
      setSelectedBoneId(nextBones[nextBones.length - 1].id);
    }

    persistCurrentFrameRig(nextBones, nextLayerIds, {
      bakePose: false,
      cutLinesByLayerOverride: nextCutMap,
    });

    const totalParts = nextMeshes.reduce((acc, m) => Math.max(acc, m.regionCount || 1), 1);
    showToastMsg(
      totalParts > 1
        ? `Malla dividida en ${totalParts} partes independientes · Arrastra cada parte`
        : 'Corte parcial aplicado a la malla'
    );
    return true;
  };

  const handleClearMeshCuts = () => {
    stopBoneInertiaSettle();
    bonePhysicsMemRef.current = createBonePhysicsMemory();
    const latest = projectRef.current;
    const fIdx = currentFrameIndexRef.current;
    const currFrame = latest.frames[fIdx];
    if (!currFrame) return;

    const cleanedBones = bonesRef.current.map((b) => {
      const rest = { ...b };
      delete rest.regionId;
      return rest;
    });
    const effIds = getEffectiveAnchoredLayerIds(cleanedBones, anchoredRigLayerIdsRef.current);

    skipNextRigSyncRef.current = true;
    const nextFrames = latest.frames.map((f, idx) =>
      idx === fIdx
        ? {
            ...f,
            rigBones: cleanedBones.length > 0 ? cleanedBones : undefined,
            rigLayerIds: cleanedBones.length > 0 || effIds.length > 0 ? effIds : undefined,
            rigCutLinesByLayer: undefined,
          }
        : f
    );
    const nextProject: Project = { ...latest, frames: nextFrames, updatedAt: Date.now() };
    commitProjectChange(nextProject);

    let refreshed = captureMultiLayerPuppetMeshes(nextProject, fIdx, effIds);
    if (refreshed.length === 0) {
      const single = captureLayerPuppetMesh(nextProject, fIdx, activeLayerIdRef.current);
      if (single) refreshed = [single];
    }
    bonesRef.current = cleanedBones;
    setBones(cleanedBones);
    setPuppetMeshes(refreshed);
    setPuppetMesh(refreshed[0] || null);
    showToastMsg('Cortes de malla eliminados');
  };

  const handleSeparateCutLayers = () => {
    const splitMesh = puppetMeshesRef.current.find((m) => (m.regionCount || 1) > 1);
    if (!splitMesh) {
      showToastMsg('Primero divide la malla con la tijera en al menos 2 partes');
      return;
    }
    stopBoneInertiaSettle();
    const latest = projectRef.current;
    const fIdx = currentFrameIndexRef.current;
    const res = bakeMeshRegionsToSeparateLayers(latest, fIdx, splitMesh, bonesRef.current);
    if (!res) return;

    const nextFrames = latest.frames.map((f, idx) =>
      idx === fIdx ? res.nextFrame : f
    );
    const nextProj: Project = {
      ...latest,
      layers: res.nextLayers,
      frames: nextFrames,
      updatedAt: Date.now(),
    };
    const allLayerIds = Array.from(
      new Set([...anchoredRigLayerIdsRef.current, ...res.createdLayerIds])
    );
    skipNextRigSyncRef.current = true;
    commitProjectChange(nextProj);

    bonesRef.current = res.updatedBones;
    setBones(res.updatedBones);
    setAnchoredRigLayerIds(allLayerIds);
    const nextMeshes = captureMultiLayerPuppetMeshes(nextProj, fIdx, allLayerIds);
    setPuppetMeshes(nextMeshes);
    setPuppetMesh(nextMeshes[0] || null);
    setBoneMode('animate');
    showToastMsg(`${res.createdLayerIds.length} partes convertidas en capas independientes`);
  };

  const handleToggleAnchorCurrentLayer = () => {
    const currIds = getEffectiveAnchoredLayerIds();
    const curLayerName = project.layers.find((l) => l.id === activeLayerId)?.name || 'Capa';
    if (currIds.includes(activeLayerId)) {
      if (currIds.length <= 1) {
        showToastMsg('Debe haber al menos 1 capa anclada al esqueleto');
        return;
      }
      const nextAnchored = currIds.filter((id) => id !== activeLayerId);
      const nextBones = bones.map((b) =>
        b.layerId === activeLayerId ? { ...b, layerId: undefined } : b
      );
      setAnchoredRigLayerIds(nextAnchored);
      setBones(nextBones);
      setPuppetMeshes((prev) => {
        const next = prev.filter((m) => m.layerId !== activeLayerId);
        if (puppetMesh?.layerId === activeLayerId) {
          setPuppetMesh(next[0] || null);
        }
        return next;
      });
      if (nextBones.length > 0) {
        persistCurrentFrameRig(nextBones, nextAnchored, { bakePose: false });
      }
      showToastMsg(`"${curLayerName}" desanclada (${nextAnchored.length} restantes)`);
      return;
    }

    const captured = captureExactLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
    if (!captured) {
      showToastMsg(`La capa "${curLayerName}" no tiene dibujo en este fotograma`);
      return;
    }
    const nextAnchored = [...currIds, activeLayerId];
    setAnchoredRigLayerIds(nextAnchored);
    setPuppetMeshes((prev) => [...prev.filter((m) => m.layerId !== activeLayerId), captured]);
    if (!puppetMesh) setPuppetMesh(captured);
    if (bones.length > 0) {
      persistCurrentFrameRig(bones, nextAnchored, { bakePose: false });
    }
    showToastMsg(`"${curLayerName}" anclada al mismo esqueleto (${nextAnchored.length} capas)`);
  };

  // Bone Puppet Actions
  const handleEnterBoneAnimateMode = () => {
    if (bones.length === 0) {
      showToastMsg('Toca el dibujo para colocar puntos primero');
      return;
    }
    const targetIds = getEffectiveAnchoredLayerIds();
    let meshes = captureMultiLayerPuppetMeshes(project, currentFrameIndex, targetIds);
    if (meshes.length === 0) {
      const fallback = captureLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
      if (fallback) meshes = [fallback];
    }
    if (meshes.length === 0) {
      showToastMsg('No se detectó dibujo o relleno en las capas seleccionadas');
      return;
    }
    setPuppetMeshes(meshes);
    setPuppetMesh(meshes[0]);
    setBoneMode('animate');
    persistCurrentFrameRig(bones, targetIds, { bakePose: false });
    showToastMsg(
      meshes.length > 1
        ? `${meshes.length} capas ancladas bajo el mismo esqueleto · Arrastra los huesos`
        : 'Dibujo detectado: arrastra los puntos para animar'
    );
  };

  const handleApplyBonePuppet = () => {
    if (bones.length === 0) return;

    const effectiveIds = getEffectiveAnchoredLayerIds();
    const savedBones = bones.map((b) => ({ ...b }));
    persistCurrentFrameRig(savedBones, effectiveIds, {
      bakePose: false,
    });

    if (puppetMeshes.length === 0) {
      const refreshed = captureMultiLayerPuppetMeshes(
        projectRef.current,
        currentFrameIndexRef.current,
        effectiveIds
      );
      setPuppetMeshes(refreshed);
      setPuppetMesh(refreshed[0] || null);
    }
    showToastMsg(
      effectiveIds.length > 1
        ? `Pose guardada sin pérdida de calidad (${effectiveIds.length} capas con huesos activos)`
        : 'Pose guardada sin pérdida de calidad con huesos activos'
    );
  };

  const handleNextBonePuppetFrame = () => {
    if (bones.length === 0) return;
    const savedLayerIds = getEffectiveAnchoredLayerIds();
    let activeMeshes =
      puppetMeshes.length > 0 ? puppetMeshes : puppetMesh ? [puppetMesh] : [];
    if (activeMeshes.length === 0) {
      activeMeshes = captureMultiLayerPuppetMeshes(
        project,
        currentFrameIndex,
        savedLayerIds
      );
      if (activeMeshes.length === 0) {
        const fallback = captureLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
        if (fallback) activeMeshes = [fallback];
      }
    }
    if (activeMeshes.length === 0) {
      showToastMsg('No hay dibujo detectado para animar');
      return;
    }

    const now = Date.now();
    const preservedBones = bones.map((b) => ({ ...b }));
    const currFrame = project.frames[currentFrameIndex];

    const copiedCutLines = currFrame?.rigCutLinesByLayer
      ? (JSON.parse(JSON.stringify(currFrame.rigCutLinesByLayer)) as Record<string, MeshCutLine[]>)
      : undefined;

    const updatedCurrent: Frame = {
      ...currFrame,
      rigBones: preservedBones.map((b) => ({ ...b })),
      rigLayerIds: [...savedLayerIds],
      rigCutLinesByLayer: copiedCutLines,
    };
    const nextFrame: Frame = {
      id: `f-${now}`,
      elements: JSON.parse(JSON.stringify(currFrame?.elements || [])),
      pegPoses: currFrame?.pegPoses ? JSON.parse(JSON.stringify(currFrame.pegPoses)) : undefined,
      rigBones: preservedBones.map((b) => ({ ...b })),
      rigLayerIds: [...savedLayerIds],
      rigCutLinesByLayer: copiedCutLines
        ? (JSON.parse(JSON.stringify(copiedCutLines)) as Record<string, MeshCutLine[]>)
        : undefined,
    };

    const nextFrames = [...project.frames];
    nextFrames[currentFrameIndex] = updatedCurrent;
    nextFrames.splice(currentFrameIndex + 1, 0, nextFrame);

    const nextIdx = currentFrameIndex + 1;
    const updatedProj: Project = {
      ...projectRef.current,
      frames: nextFrames,
      updatedAt: Date.now(),
    };
    skipNextRigSyncRef.current = true;
    commitProjectChange(updatedProj, { frameIndex: nextIdx });

    setBones(preservedBones);
    setPuppetMeshes(activeMeshes);
    setPuppetMesh(activeMeshes[0] || null);
    setBoneMode('animate');
    showToastMsg(`Fotograma ${nextIdx + 1} creado · Misma calidad y huesos activos`);
  };

  const stopBoneInertiaSettle = () => {
    if (boneInertiaRafRef.current !== null) {
      window.cancelAnimationFrame(boneInertiaRafRef.current);
      boneInertiaRafRef.current = null;
    }
  };

  const startBoneInertiaSettle = (heldBoneId: string | null) => {
    if (boneInertiaRafRef.current !== null) return;
    const tick = () => {
      if (!chainConfigRef.current.enabled || bonesRef.current.length < 2) {
        boneInertiaRafRef.current = null;
        return;
      }
      const activeHeld = draggingBoneIdRef.current ?? heldBoneId;
      const { bones: nextBones, settled } = stepBoneInertiaSettle(
        bonesRef.current,
        activeHeld,
        chainConfigRef.current,
        bonePhysicsMemRef.current
      );
      bonesRef.current = nextBones;
      setBones(nextBones);
      if (settled) {
        boneInertiaRafRef.current = null;
        if (!draggingBoneIdRef.current && nextBones.length > 0) {
          const effLayerIds = getEffectiveAnchoredLayerIds(
            nextBones,
            anchoredRigLayerIdsRef.current
          );
          persistCurrentFrameRig(nextBones, effLayerIds, { bakePose: false });
        }
        return;
      }
      boneInertiaRafRef.current = window.requestAnimationFrame(tick);
    };
    boneInertiaRafRef.current = window.requestAnimationFrame(tick);
  };

  const handleAutoDetectIkBones = () => {
    const detected = detectDrawnBody(project, currentFrameIndex, activeLayerId);
    if (!detected) {
      showToastMsg('No se detectó un cuerpo claro en esta capa; toca el lienzo para colocar huesos');
      return;
    }
    const stampedBones = detected.restBones.map((b) => ({
      ...b,
      layerId: detected.mesh.layerId,
      label: BODY_JOINT_LABELS[b.id] || b.id,
    }));
    setBones(stampedBones);
    setPuppetMesh(detected.mesh);
    setPuppetMeshes([detected.mesh]);
    setAnchoredRigLayerIds([detected.mesh.layerId]);
    setSelectedBoneId(stampedBones[0]?.id || null);
    setBoneMode('animate');
    persistCurrentFrameRig(stampedBones, [detected.mesh.layerId], { bakePose: false });
    showToastMsg(
      boneChainMode
        ? 'Esqueleto de 13 juntas detectado · Arrastra cualquier extremidad con inercia en cadena'
        : 'Esqueleto de 13 articulaciones detectado · Arrastra manos o pies para IK'
    );
  };

  const handleResetIkPose = () => {
    if (bones.length === 0) return;
    stopBoneInertiaSettle();
    bonePhysicsMemRef.current = createBonePhysicsMemory();
    const resetBones = bones.map((b) => ({ ...b, x: b.restX, y: b.restY }));
    setBones(resetBones);
    persistCurrentFrameRig(resetBones, getEffectiveAnchoredLayerIds(resetBones), {
      bakePose: false,
    });
    showToastMsg('Pose IK / Cadena restablecida');
  };

  const handleAutoAssembleRig = (
    style: AutoRigStyle = 'auto',
    chainLinks?: number,
    anchorAllVisible?: boolean
  ) => {
    stopBoneInertiaSettle();
    const res = assembleAutoRigForLayer(
      projectRef.current,
      currentFrameIndexRef.current,
      activeLayerIdRef.current,
      style,
      { chainLinks, anchorAllVisibleLayers: anchorAllVisible }
    );
    if (!res) {
      showToastMsg('Dibuja o selecciona una capa con arte para ensamblar huesos automáticamente');
      return;
    }
    bonePhysicsMemRef.current = createBonePhysicsMemory();
    let finalBones = res.bones;
    for (const m of res.meshes) {
      if (m.cutLines && m.cutLines.length > 0) {
        for (const cl of m.cutLines) {
          finalBones = splitBonesAcrossCutLine(finalBones, res.meshes, cl.a, cl.b);
        }
      }
    }
    bonesRef.current = finalBones;
    setBones(finalBones);
    setPuppetMeshes(res.meshes);
    setPuppetMesh(res.meshes[0] || null);
    setAnchoredRigLayerIds(res.layerIds);
    setSelectedBoneId(finalBones[finalBones.length - 1]?.id || finalBones[0]?.id || null);
    setBoneMode('animate');
    setBoneChainMode(true);
    setBoneScissorMode(false);
    if (
      selectedTool !== 'bone-puppet' &&
      selectedTool !== 'bone-deformer' &&
      selectedTool !== 'inverse-kinematics'
    ) {
      setSelectedTool('bone-puppet');
    }
    persistCurrentFrameRig(finalBones, res.layerIds, { bakePose: false });
    showToastMsg(`${res.summary} · Arrastra cualquier hueso en cadena`);
  };



  const appendRigKeyframesSequence = (
    framesBoneList: BoneNode[][],
    layerIds: string[],
    toastLabel: string
  ) => {
    const latest = projectRef.current;
    const fIdx = currentFrameIndexRef.current;
    const currFrame = latest.frames[fIdx];
    if (!currFrame || framesBoneList.length === 0) return;

    const firstPose = framesBoneList[0].map((b) => ({ ...b }));
    if (latest.mode === 'drawing' || framesBoneList.length === 1) {
      bonesRef.current = firstPose;
      setBones(firstPose);
      persistCurrentFrameRig(firstPose, layerIds, { bakePose: false });
      showToastMsg(toastLabel);
      return;
    }

    const now = Date.now();
    const copiedCutLines = currFrame.rigCutLinesByLayer
      ? (JSON.parse(JSON.stringify(currFrame.rigCutLinesByLayer)) as Record<string, MeshCutLine[]>)
      : undefined;
    const updatedCurrent: Frame = {
      ...currFrame,
      rigBones: firstPose,
      rigLayerIds: [...layerIds],
      rigCutLinesByLayer: copiedCutLines,
    };

    const generatedFrames: Frame[] = framesBoneList.slice(1).map((pose, idx) => ({
      id: `f-rig-${now}-${idx}`,
      elements: JSON.parse(JSON.stringify(currFrame.elements || [])),
      pegPoses: currFrame.pegPoses ? JSON.parse(JSON.stringify(currFrame.pegPoses)) : undefined,
      rigBones: pose.map((b) => ({ ...b })),
      rigLayerIds: [...layerIds],
      rigCutLinesByLayer: copiedCutLines
        ? (JSON.parse(JSON.stringify(copiedCutLines)) as Record<string, MeshCutLine[]>)
        : undefined,
    }));

    const nextFrames = [...latest.frames];
    nextFrames[fIdx] = updatedCurrent;
    nextFrames.splice(fIdx + 1, 0, ...generatedFrames);

    const endPose = framesBoneList[framesBoneList.length - 1].map((b) => ({ ...b }));
    const targetIdx = fIdx + generatedFrames.length;
    skipNextRigSyncRef.current = true;
    commitProjectChange(
      { ...latest, frames: nextFrames, updatedAt: now },
      { frameIndex: targetIdx }
    );
    bonesRef.current = endPose;
    setBones(endPose);
    setBoneMode('animate');
    showToastMsg(toastLabel);
  };

  const handleGenerateInertiaSequenceFromRig = (frameCount = 5) => {
    let workingBones = bonesRef.current;
    let workingLayerIds = getEffectiveAnchoredLayerIds(workingBones, anchoredRigLayerIdsRef.current);
    if (workingBones.length < 2) {
      const assembled = assembleAutoRigForLayer(
        projectRef.current,
        currentFrameIndexRef.current,
        activeLayerIdRef.current,
        'auto'
      );
      if (!assembled) {
        showToastMsg('Coloca al menos 2 huesos o dibuja un personaje primero');
        return;
      }
      workingBones = assembled.bones;
      workingLayerIds = assembled.layerIds;
      setPuppetMeshes(assembled.meshes);
      setPuppetMesh(assembled.meshes[0] || null);
      setAnchoredRigLayerIds(workingLayerIds);
    }

    const mem = bonePhysicsMemRef.current;
    const target =
      (mem.lastTargetId && workingBones.find((b) => b.id === mem.lastTargetId)) ||
      (selectedBoneId && workingBones.find((b) => b.id === selectedBoneId)) ||
      resolveTargetBoneByQuery(workingBones, 'brazo derecho') ||
      workingBones[workingBones.length - 1];

    const hasLastDelta =
      Math.hypot(mem.lastDragDelta.dx, mem.lastDragDelta.dy) > 4;
    const dx = hasLastDelta ? mem.lastDragDelta.dx * 3.5 : 85;
    const dy = hasLastDelta ? mem.lastDragDelta.dy * 3.5 : -55;

    const seq = generateChainInertiaKeyframes(
      workingBones,
      target.id,
      dx,
      dy,
      frameCount,
      { ...chainConfigRef.current, enabled: true }
    );
    appendRigKeyframesSequence(
      seq,
      workingLayerIds,
      `${seq.length} fotogramas de arrastre en cadena e inercia creados`
    );
  };

  const handleExecuteRigInterpreter = (rawPrompt: string): boolean => {
    const plan = interpretRigCommand(rawPrompt, bonesRef.current);
    if (!plan.understood) {
      showToastMsg(plan.detail);
      return false;
    }

    const act = plan.actions;
    if (act.clearRig) {
      clearCurrentFrameRig();
      showToastMsg('Esqueleto limpiado del fotograma');
      return true;
    }
    if (act.resetPose) {
      handleResetIkPose();
      return true;
    }

    const nextChainEnabled = act.enableChainDrag ?? boneChainMode;
    const nextInertia = act.inertiaStrength ?? boneInertiaStrength;
    const nextStiffness = act.stiffness ?? boneStiffness;
    const nextAnchor = act.anchorPinMode ?? boneAnchorMode;

    setBoneChainMode(nextChainEnabled);
    if (act.inertiaStrength !== undefined) setBoneInertiaStrength(nextInertia);
    if (act.stiffness !== undefined) setBoneStiffness(nextStiffness);
    if (act.anchorPinMode !== undefined) setBoneAnchorMode(nextAnchor);

    const activeCfg: ChainInertiaConfig = {
      enabled: nextChainEnabled,
      inertia: nextInertia,
      stiffness: nextStiffness,
      damping: 0.82,
      anchorMode: nextAnchor,
    };
    chainConfigRef.current = activeCfg;

    let workingBones = bonesRef.current;
    let workingLayerIds = getEffectiveAnchoredLayerIds(workingBones, anchoredRigLayerIdsRef.current);

    if (act.assembleStyle || act.anchorAllVisibleLayers || workingBones.length === 0) {
      const assembled = assembleAutoRigForLayer(
        projectRef.current,
        currentFrameIndexRef.current,
        activeLayerIdRef.current,
        act.assembleStyle || 'auto',
        {
          chainLinks: act.chainLinkCount,
          anchorAllVisibleLayers: act.anchorAllVisibleLayers,
        }
      );
      if (!assembled) {
        showToastMsg('No hay dibujo visible para ensamblar el rig automáticamente');
        return false;
      }
      workingBones = assembled.bones;
      workingLayerIds = assembled.layerIds;
      setPuppetMeshes(assembled.meshes);
      setPuppetMesh(assembled.meshes[0] || null);
      setAnchoredRigLayerIds(workingLayerIds);
      bonesRef.current = workingBones;
      setBones(workingBones);
      setBoneMode('animate');
    } else if (puppetMeshesRef.current.length === 0) {
      const meshes = captureMultiLayerPuppetMeshes(
        projectRef.current,
        currentFrameIndexRef.current,
        workingLayerIds
      );
      if (meshes.length > 0) {
        setPuppetMeshes(meshes);
        setPuppetMesh(meshes[0]);
      }
      setBoneMode('animate');
    }

    if (
      selectedTool !== 'bone-puppet' &&
      selectedTool !== 'bone-deformer' &&
      selectedTool !== 'inverse-kinematics'
    ) {
      setSelectedTool('bone-puppet');
    }

    if (act.bodyPreset) {
      const count = act.generateFramesCount ?? 6;
      const seq = generateBodyActionFramesForRig(workingBones, act.bodyPreset, count);
      appendRigKeyframesSequence(seq, workingLayerIds, `Intérprete: ${plan.title}`);
      return true;
    }

    if (act.dragBoneQuery && act.dragDelta) {
      const target = resolveTargetBoneByQuery(workingBones, act.dragBoneQuery);
      if (target) {
        setSelectedBoneId(target.id);
        if (act.generateFramesCount && projectRef.current.mode !== 'drawing') {
          const seq = generateChainInertiaKeyframes(
            workingBones,
            target.id,
            act.dragDelta.dx,
            act.dragDelta.dy,
            act.generateFramesCount,
            activeCfg
          );
          appendRigKeyframesSequence(seq, workingLayerIds, `Intérprete: ${plan.title}`);
          return true;
        }
        // Single-pose real-time chain drag + settle
        const steps = 6;
        const sx = target.x;
        const sy = target.y;
        let cur = workingBones.map((b) => ({ ...b }));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          cur = solveChainInertiaDrag(
            cur,
            target.id,
            sx + act.dragDelta.dx * t,
            sy + act.dragDelta.dy * t,
            activeCfg,
            bonePhysicsMemRef.current
          );
        }
        bonesRef.current = cur;
        setBones(cur);
        setBoneMode('animate');
        persistCurrentFrameRig(cur, workingLayerIds, { bakePose: false });
        startBoneInertiaSettle(null);
        showToastMsg(`Intérprete: ${plan.title}`);
        return true;
      }
    }

    if (act.generateFramesCount && projectRef.current.mode !== 'drawing') {
      handleGenerateInertiaSequenceFromRig(act.generateFramesCount);
      return true;
    }

    persistCurrentFrameRig(workingBones, workingLayerIds, { bakePose: false });
    showToastMsg(`Intérprete: ${plan.title}`);
    return true;
  };

  const wouldCreatePegCycle = (
    layers: LayerMeta[],
    childId: string,
    candidateParentId: string | null
  ): boolean => {
    if (!candidateParentId) return false;
    if (candidateParentId === childId) return true;
    const map = new Map<string, LayerMeta>();
    for (const l of layers) map.set(l.id, l);
    let curr: string | null | undefined = candidateParentId;
    const visited = new Set<string>();
    while (curr && !visited.has(curr)) {
      if (curr === childId) return true;
      visited.add(curr);
      curr = map.get(curr)?.peg?.parentLayerId ?? null;
    }
    return false;
  };

  const updateActiveLayerPegPose = (
    updater: (eff: LayerPegTransform, defPivot: Point) => Partial<LayerPegTransform>,
    commitSnapshot = false,
    targetLayerIdOverride?: string
  ) => {
    const latest = projectRef.current;
    const fIdx = currentFrameIndexRef.current;
    const lId = targetLayerIdOverride ?? activeLayerIdRef.current;
    const layer = latest.layers.find((l) => l.id === lId);
    const frame = latest.frames[fIdx];
    if (!layer || !frame) return;

    const eff = getEffectiveLayerPeg(layer, frame.pegPoses);
    const defPivot = getLayerDefaultPivot(latest.width, latest.height, frame.elements, lId);
    const patch = updater(eff, defPivot);
    const merged: LayerPegTransform = { ...eff, ...patch };

    const updateLayerStructural =
      'parentLayerId' in patch ||
      'pivotX' in patch ||
      'pivotY' in patch ||
      latest.mode === 'drawing';

    const nextLayers = updateLayerStructural
      ? latest.layers.map((l) => {
          if (l.id !== lId) return l;
          const prevPeg: LayerPegTransform = l.peg || {
            parentLayerId: null,
            offsetX: 0,
            offsetY: 0,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
          };
          return {
            ...l,
            peg: {
              ...prevPeg,
              parentLayerId: merged.parentLayerId ?? null,
              pivotX: merged.pivotX,
              pivotY: merged.pivotY,
              ...(latest.mode === 'drawing'
                ? {
                    offsetX: merged.offsetX,
                    offsetY: merged.offsetY,
                    rotation: merged.rotation,
                    scaleX: merged.scaleX,
                    scaleY: merged.scaleY,
                  }
                : {}),
            },
          };
        })
      : latest.layers;

    const hasPosePatch =
      'offsetX' in patch ||
      'offsetY' in patch ||
      'rotation' in patch ||
      'scaleX' in patch ||
      'scaleY' in patch;

    const nextFrames =
      latest.mode !== 'drawing' && hasPosePatch
        ? latest.frames.map((f, idx) =>
            idx === fIdx
              ? {
                  ...f,
                  pegPoses: {
                    ...(f.pegPoses || {}),
                    [lId]: {
                      offsetX: merged.offsetX,
                      offsetY: merged.offsetY,
                      rotation: merged.rotation,
                      scaleX: merged.scaleX,
                      scaleY: merged.scaleY,
                    },
                  },
                }
              : f
          )
        : latest.frames;

    const updatedProj: Project = {
      ...latest,
      layers: nextLayers,
      frames: nextFrames,
      updatedAt: Date.now(),
    };
    projectRef.current = updatedProj;
    onUpdateProject(updatedProj);
    if (commitSnapshot) {
      pushHistorySnapshot(updatedProj, fIdx, lId);
    }
  };

  const handleSetLayerPegParent = (parentId: string | null) => {
    const latest = projectRef.current;
    const lId = activeLayerIdRef.current;
    if (wouldCreatePegCycle(latest.layers, lId, parentId)) {
      showToastMsg('No se puede crear una jerarquía circular entre capas');
      return;
    }
    updateActiveLayerPegPose(() => ({ parentLayerId: parentId }), true, lId);
    const parentName = parentId ? latest.layers.find((l) => l.id === parentId)?.name : null;
    showToastMsg(parentName ? `Capa vinculada al padre "${parentName}"` : 'Capa desvinculada (Raíz)');
  };

  const handleResetActivePeg = () => {
    updateActiveLayerPegPose(
      () => ({
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
      }),
      true
    );
    showToastMsg('Transformación del Peg restablecida en este fotograma');
  };

  const handleNextPegFrame = () => {
    const latest = projectRef.current;
    const curIdx = currentFrameIndexRef.current;
    const curr = latest.frames[curIdx];
    if (!curr) return;
    const dup: Frame = {
      id: `f-${Date.now()}`,
      elements: JSON.parse(JSON.stringify(curr.elements)),
      pegPoses: curr.pegPoses ? JSON.parse(JSON.stringify(curr.pegPoses)) : undefined,
    };
    const nextFrames = [...latest.frames];
    nextFrames.splice(curIdx + 1, 0, dup);
    commitProjectChange(
      { ...latest, frames: nextFrames, updatedAt: Date.now() },
      { frameIndex: curIdx + 1 }
    );
    showToastMsg(`Fotograma F${curIdx + 2} listo · Ajusta el Peg`);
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
      pegPoses: curr.pegPoses ? JSON.parse(JSON.stringify(curr.pegPoses)) : undefined,
      rigBones: curr.rigBones ? curr.rigBones.map((b) => ({ ...b })) : undefined,
      rigLayerIds: curr.rigLayerIds ? [...curr.rigLayerIds] : undefined,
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
      pegPoses: curr.pegPoses ? JSON.parse(JSON.stringify(curr.pegPoses)) : undefined,
      rigBones: curr.rigBones ? curr.rigBones.map((b) => ({ ...b })) : undefined,
      rigLayerIds: curr.rigLayerIds ? [...curr.rigLayerIds] : undefined,
    }));
    const nextFrames = [...project.frames];
    nextFrames.splice(currentFrameIndex + 1, 0, ...dups);
    commitFrames(nextFrames);
    setCurrentFrameIndex(currentFrameIndex + extraCopies);
    showToastMsg(`Exposición en ${count}s aplicada (+${extraCopies} copias)`);
  };

  const handleChangePlaybackSpeed = (nextSpeed: number) => {
    const clamped = clampGlobalSpeedMultiplier(nextSpeed);
    setPlaybackSpeed(clamped);
    commitProjectChange({
      ...projectRef.current,
      playbackSpeedMultiplier: clamped,
      updatedAt: Date.now(),
    });
  };

  const handleUpdateProjectSpeed = (patch: {
    frames?: Frame[];
    fps?: number;
    playbackSpeedMultiplier?: number;
    speedCurvePreset?: SpeedCurvePresetId;
  }) => {
    const latest = projectRef.current;
    const nextMultiplier =
      patch.playbackSpeedMultiplier !== undefined
        ? clampGlobalSpeedMultiplier(patch.playbackSpeedMultiplier)
        : latest.playbackSpeedMultiplier;
    if (nextMultiplier !== undefined) {
      setPlaybackSpeed(nextMultiplier);
    }
    commitProjectChange({
      ...latest,
      ...(patch.frames ? { frames: patch.frames } : {}),
      ...(patch.fps !== undefined ? { fps: patch.fps } : {}),
      ...(nextMultiplier !== undefined ? { playbackSpeedMultiplier: nextMultiplier } : {}),
      ...(patch.speedCurvePreset !== undefined ? { speedCurvePreset: patch.speedCurvePreset } : {}),
      updatedAt: Date.now(),
    });
  };

  const handleUpdateOnionSkinConfig = (patch: Partial<OnionSkinConfig>) => {
    const next = { ...onionSkinConfig, ...patch };
    setOnionSkinConfig(next);
    commitProjectChange({ ...projectRef.current, onionSkinConfig: next, updatedAt: Date.now() });
  };

  const handleChangeGuideOverlay = (g: GuideOverlayType) => {
    setGuideOverlay(g);
    commitProjectChange({ ...projectRef.current, guideOverlay: g, updatedAt: Date.now() });
  };

  const handleChangePaperColor = (color: string) => {
    commitProjectChange({ ...projectRef.current, paperColor: color, updatedAt: Date.now() });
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
    commitProjectChange({
      ...projectRef.current,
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
    const nextIdx = Math.max(0, currentFrameIndex - 1);
    commitProjectChange(
      { ...projectRef.current, frames: nextFrames, updatedAt: Date.now() },
      { frameIndex: nextIdx }
    );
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

  // Layer operations (Full stack order + undoable)
  const handleAddLayer = () => {
    const latest = projectRef.current;
    const newLayerId = `layer-${Date.now()}`;
    const nextLayers = [
      ...latest.layers,
      { id: newLayerId, name: `Capa ${latest.layers.length + 1}`, visible: true, opacity: 1 },
    ];
    commitProjectChange(
      { ...latest, layers: nextLayers, updatedAt: Date.now() },
      { activeLayerId: newLayerId }
    );
  };

  const handleDeleteLayer = (id: string) => {
    const latest = projectRef.current;
    if (latest.layers.length <= 1) return;
    const nextLayers = latest.layers.filter((l) => l.id !== id);
    const nextFrames = latest.frames.map((f) => ({
      ...f,
      elements: f.elements.filter((el) => el.layerId !== id),
    }));
    const nextActive =
      activeLayerIdRef.current === id
        ? nextLayers[nextLayers.length - 1].id
        : activeLayerIdRef.current;
    commitProjectChange(
      { ...latest, layers: nextLayers, frames: nextFrames, updatedAt: Date.now() },
      { activeLayerId: nextActive }
    );
  };

  const handleToggleLayerVisible = (id: string) => {
    const latest = projectRef.current;
    const nextLayers = latest.layers.map((l) =>
      l.id === id ? { ...l, visible: !l.visible } : l
    );
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
  };

  const handleChangeLayerOpacity = (id: string, opacity: number) => {
    const latest = projectRef.current;
    const nextLayers = latest.layers.map((l) =>
      l.id === id ? { ...l, opacity } : l
    );
    const updatedProj = { ...latest, layers: nextLayers, updatedAt: Date.now() };
    projectRef.current = updatedProj;
    onUpdateProject(updatedProj);
  };

  const handleCommitLayerOpacity = () => {
    commitLiveStateSnapshot();
  };

  const handleMoveLayer = (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => {
    const latest = projectRef.current;
    const idx = latest.layers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    let targetIdx = idx;
    if (direction === 'up') targetIdx = Math.min(latest.layers.length - 1, idx + 1);
    else if (direction === 'down') targetIdx = Math.max(0, idx - 1);
    else if (direction === 'top') targetIdx = latest.layers.length - 1;
    else if (direction === 'bottom') targetIdx = 0;

    if (targetIdx === idx) return;
    const nextLayers = [...latest.layers];
    const [moved] = nextLayers.splice(idx, 1);
    nextLayers.splice(targetIdx, 0, moved);
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
  };

  const handleReorderLayer = (fromIndex: number, toIndex: number) => {
    const latest = projectRef.current;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= latest.layers.length ||
      toIndex >= latest.layers.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const nextLayers = [...latest.layers];
    const [moved] = nextLayers.splice(fromIndex, 1);
    nextLayers.splice(toIndex, 0, moved);
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
  };

  const handleRenameLayer = (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const latest = projectRef.current;
    const current = latest.layers.find((l) => l.id === id);
    if (!current || current.name === trimmed) return;
    const nextLayers = latest.layers.map((l) =>
      l.id === id ? { ...l, name: trimmed } : l
    );
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
  };

  const handleDuplicateLayer = (id: string) => {
    const latest = projectRef.current;
    const res = duplicateLayerInFrames(latest.layers, latest.frames, id);
    if (!res) return;
    commitProjectChange(
      { ...latest, layers: res.nextLayers, frames: res.nextFrames, updatedAt: Date.now() },
      { activeLayerId: res.nextActiveLayerId }
    );
    showToastMsg('Capa duplicada');
  };

  const handleClearLayer = (id: string, allFrames: boolean) => {
    const latest = projectRef.current;
    const nextFrames = clearLayerInFrames(
      latest.frames,
      id,
      allFrames ? 'all' : currentFrameIndexRef.current
    );
    commitFrames(nextFrames);
    showToastMsg(allFrames ? 'Capa limpiada en todo el proyecto' : 'Capa limpiada');
  };

  const handleToggleLayerLocked = (id: string) => {
    const latest = projectRef.current;
    const target = latest.layers.find((l) => l.id === id);
    if (!target) return;
    const nextLocked = !target.locked;
    const nextLayers = latest.layers.map((l) =>
      l.id === id ? { ...l, locked: nextLocked } : l
    );
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
    showToastMsg(nextLocked ? `Capa "${target.name}" bloqueada` : `Capa "${target.name}" desbloqueada`);
  };

  const handleToggleLayerAlphaLock = (id: string) => {
    const latest = projectRef.current;
    const target = latest.layers.find((l) => l.id === id);
    if (!target) return;
    const nextAlphaLock = !target.alphaLock;
    const nextLayers = latest.layers.map((l) =>
      l.id === id ? { ...l, alphaLock: nextAlphaLock } : l
    );
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
    showToastMsg(nextAlphaLock ? `Bloqueo Alfa ON en "${target.name}"` : `Bloqueo Alfa OFF en "${target.name}"`);
  };

  const handleChangeLayerBlendMode = (id: string, blendMode: LayerBlendMode) => {
    const latest = projectRef.current;
    const nextLayers = latest.layers.map((l) =>
      l.id === id ? { ...l, blendMode } : l
    );
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
  };

  const handleUpdateLayerMeta = (id: string, patch: Partial<LayerMeta>) => {
    const latest = projectRef.current;
    const nextLayers = latest.layers.map((l) => (l.id === id ? { ...l, ...patch } : l));
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
  };

  // --- New Layer Presets & Batch Controls ---
  const handleAddBackgroundLayer = () => {
    const latest = projectRef.current;
    const newLayerId = `layer-bg-${Date.now().toString(36)}`;
    const nextLayers: LayerMeta[] = [
      { id: newLayerId, name: 'Fondo', visible: true, opacity: 1, zDepth: -120 },
      ...latest.layers,
    ];
    commitProjectChange(
      { ...latest, layers: nextLayers, updatedAt: Date.now() },
      { activeLayerId: newLayerId }
    );
    showToastMsg('Capa de fondo creada atrás');
  };

  const handleAddGlowLayer = () => {
    const latest = projectRef.current;
    const newLayerId = `layer-fx-${Date.now().toString(36)}`;
    const nextLayers: LayerMeta[] = [
      ...latest.layers,
      { id: newLayerId, name: 'Luz FX', visible: true, opacity: 0.8, blendMode: 'screen' },
    ];
    commitProjectChange(
      { ...latest, layers: nextLayers, updatedAt: Date.now() },
      { activeLayerId: newLayerId }
    );
    showToastMsg('Capa Luz FX (Screen) creada');
  };

  const handleAddShadowLayer = () => {
    const latest = projectRef.current;
    const newLayerId = `layer-sh-${Date.now().toString(36)}`;
    const nextLayers: LayerMeta[] = [
      ...latest.layers,
      { id: newLayerId, name: 'Sombra', visible: true, opacity: 0.45, blendMode: 'multiply' },
    ];
    commitProjectChange(
      { ...latest, layers: nextLayers, updatedAt: Date.now() },
      { activeLayerId: newLayerId }
    );
    showToastMsg('Capa Sombra (Multiply) creada');
  };

  const handleToggleSoloLayer = (id: string) => {
    const latest = projectRef.current;
    const saved = soloRestoreVisibilityRef.current;
    if (saved) {
      const restored = latest.layers.map((l) => ({
        ...l,
        visible: saved[l.id] !== undefined ? saved[l.id] : true,
      }));
      soloRestoreVisibilityRef.current = null;
      commitProjectChange({ ...latest, layers: restored, updatedAt: Date.now() });
      showToastMsg('Modo Solo desactivado');
      return;
    }
    const visMap: Record<string, boolean> = {};
    latest.layers.forEach((l) => {
      visMap[l.id] = l.visible;
    });
    soloRestoreVisibilityRef.current = visMap;
    const soloLayers = latest.layers.map((l) => ({ ...l, visible: l.id === id }));
    commitProjectChange({ ...latest, layers: soloLayers, updatedAt: Date.now() });
    showToastMsg('Solo capa activa visible');
  };

  const handleShowAllLayers = () => {
    const latest = projectRef.current;
    soloRestoreVisibilityRef.current = null;
    const nextLayers = latest.layers.map((l) => ({ ...l, visible: true }));
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
    showToastMsg('Todas las capas visibles');
  };

  const handleLockOtherLayers = (id: string) => {
    const latest = projectRef.current;
    const nextLayers = latest.layers.map((l) => ({ ...l, locked: l.id !== id }));
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
    showToastMsg('Otras capas bloqueadas');
  };

  // --- New Timeline, Breakdown, Export & Cache Handlers ---
  const handleReverseFrames = () => {
    const latest = projectRef.current;
    if (latest.frames.length < 2) {
      showToastMsg('Se necesitan al menos 2 fotogramas para invertir');
      return;
    }
    const nextFrames = reverseTimelineFrames(latest.frames);
    commitFrames(nextFrames);
    showToastMsg('Orden de fotogramas invertido');
  };

  const handleCreatePingPongLoop = () => {
    const latest = projectRef.current;
    if (latest.frames.length < 2) {
      showToastMsg('Se necesitan al menos 2 fotogramas para Ping-Pong');
      return;
    }
    const nextFrames = appendPingPongFrames(latest.frames);
    commitFrames(nextFrames);
    showToastMsg(`Ciclo Ping-Pong creado (${nextFrames.length}f)`);
  };

  const handleConvertAllFramesToTwos = () => {
    const latest = projectRef.current;
    if (latest.frames.length === 0) return;
    const nextFrames = applyDopeSheetAllHold(latest.frames, 2);
    commitFrames(nextFrames);
    showToastMsg(`Línea de tiempo convertida a 2s (${nextFrames.length}f)`);
  };

  const handleRemoveEmptyFrames = () => {
    const latest = projectRef.current;
    const nonEmpty = latest.frames.filter((f) => f.elements.length > 0);
    if (nonEmpty.length === latest.frames.length) {
      showToastMsg('No hay fotogramas vacíos que limpiar');
      return;
    }
    const kept = nonEmpty.length > 0 ? nonEmpty : [latest.frames[0]];
    const removed = latest.frames.length - kept.length;
    const nextIdx = Math.min(currentFrameIndexRef.current, kept.length - 1);
    commitProjectChange(
      { ...latest, frames: kept, updatedAt: Date.now() },
      { frameIndex: Math.max(0, nextIdx) }
    );
    showToastMsg(`${removed} fotograma(s) vacío(s) eliminados`);
  };

  const handleInsertAutoBreakdownFrame = () => {
    const latest = projectRef.current;
    if (latest.frames.length < 2) {
      showToastMsg('Crea al menos 2 fotogramas para generar una pose intermedia');
      return;
    }
    const curIdx = currentFrameIndexRef.current;
    const idxA = curIdx < latest.frames.length - 1 ? curIdx : curIdx - 1;
    const idxB = idxA + 1;
    const frameA = latest.frames[idxA];
    const frameB = latest.frames[idxB];
    let morphed = morphFrameElementsAtT(frameA.elements, frameB.elements, 0.5);
    if (morphed.length === 0) {
      const tweened = computeInbetweenFrames(frameA, frameB, 1, 'easeInOut');
      morphed = tweened[0]?.elements || JSON.parse(JSON.stringify(frameA.elements));
    }
    const newFrame: Frame = {
      id: `bd-auto-${Date.now().toString(36)}`,
      elements: morphed,
    };
    const nextFrames = [...latest.frames];
    nextFrames.splice(idxA + 1, 0, newFrame);
    commitProjectChange(
      { ...latest, frames: nextFrames, updatedAt: Date.now() },
      { frameIndex: idxA + 1 }
    );
    showToastMsg(`Pose intermedia insertada en F${idxA + 2}`);
  };

  const handleDuplicateFrameToEnd = () => {
    const latest = projectRef.current;
    const curIdx = currentFrameIndexRef.current;
    const curr = latest.frames[curIdx];
    if (!curr) return;
    const clone: Frame = {
      id: `f-end-${Date.now().toString(36)}`,
      elements: JSON.parse(JSON.stringify(curr.elements)).map((el: CanvasElement, idx: number) => ({
        ...el,
        id: `${el.id}-end-${idx}-${Date.now().toString(36).slice(-3)}`,
      })),
      pegPoses: curr.pegPoses ? JSON.parse(JSON.stringify(curr.pegPoses)) : undefined,
      rigBones: curr.rigBones ? curr.rigBones.map((b) => ({ ...b })) : undefined,
      rigLayerIds: curr.rigLayerIds ? [...curr.rigLayerIds] : undefined,
    };
    const nextFrames = [...latest.frames, clone];
    commitProjectChange(
      { ...latest, frames: nextFrames, updatedAt: Date.now() },
      { frameIndex: nextFrames.length - 1 }
    );
    showToastMsg(`Fotograma duplicado al final (F${nextFrames.length})`);
  };

  const handleExportSvg = () => {
    const ok = exportFrameSvg(projectRef.current, currentFrameIndexRef.current);
    showToastMsg(
      ok
        ? 'Fotograma vectorial (.svg) descargado'
        : 'No se pudo exportar el fotograma SVG'
    );
  };

  const handleClearRenderCache = () => {
    const count = clearAllBitmapCaches();
    clearLiveLayerEffectsCache();
    showToastMsg(`Caché de render limpiado (${count} entradas liberadas)`);
  };

  // Toon Pro Studio Helpers
  const handleRunCreateColorArtFromLineArt = () => {
    const frame = projectRef.current.frames[currentFrameIndex];
    if (!frame) return;
    const res = createColorArtFromLineArt(frame.elements, activeLayerId);
    if (res.createdCount === 0) {
      showToastMsg('No hay trazos en Line Art de esta capa para convertir');
      return;
    }
    const nextFrames = projectRef.current.frames.map((f, idx) =>
      idx === currentFrameIndex ? { ...f, elements: res.newElements } : f
    );
    commitFrames(nextFrames);
    setActiveSubLayer('color-art');
    showToastMsg(`Color Art creado (${res.createdCount} trazos guía)`);
  };

  const handleAutoCloseGaps = () => {
    const frame = projectRef.current.frames[currentFrameIndex];
    if (!frame) return;
    const res = autoCloseGapsOnLayer(
      frame.elements,
      activeLayerId,
      activeSubLayer,
      closeGapRadius
    );
    if (res.closedCount === 0) {
      showToastMsg('No se encontraron brechas abiertas dentro del radio');
      return;
    }
    const nextFrames = projectRef.current.frames.map((f, idx) =>
      idx === currentFrameIndex ? { ...f, elements: res.newElements } : f
    );
    commitFrames(nextFrames);
    showToastMsg(`${res.closedCount} huecos cerrados automáticamente`);
  };

  const handleApplyCurveDeformer = () => {
    if (!curveDeformerSession) return;
    const { dataUrl } = bakeCurveDeformerSession(project, curveDeformerSession);
    const bakedEl: CanvasElement = {
      id: `curve-${Date.now()}`,
      layerId: curveDeformerSession.layerId,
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
      if (curveDeformerSession.hadSelection && curveDeformerSession.selection) {
        return {
          ...f,
          elements: [
            ...f.elements,
            createEraseMaskElement(curveDeformerSession.layerId, curveDeformerSession.selection),
            bakedEl,
          ],
        };
      }
      return {
        ...f,
        elements: [
          ...f.elements.filter((el) => el.layerId !== curveDeformerSession.layerId),
          bakedEl,
        ],
      };
    });
    commitFrames(nextFrames);
    setCurveDeformerSession(null);
    setSelectedTool('pencil');
    showToastMsg('Curve Deformer aplicado');
  };

  const handleApplyEnvelopeDeformer = () => {
    if (!envelopeDeformerSession) return;
    const { dataUrl } = bakeEnvelopeDeformerSession(project, envelopeDeformerSession);
    const bakedEl: CanvasElement = {
      id: `env-${Date.now()}`,
      layerId: envelopeDeformerSession.layerId,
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
      if (envelopeDeformerSession.hadSelection && envelopeDeformerSession.selection) {
        return {
          ...f,
          elements: [
            ...f.elements,
            createEraseMaskElement(envelopeDeformerSession.layerId, envelopeDeformerSession.selection),
            bakedEl,
          ],
        };
      }
      return {
        ...f,
        elements: [
          ...f.elements.filter((el) => el.layerId !== envelopeDeformerSession.layerId),
          bakedEl,
        ],
      };
    });
    commitFrames(nextFrames);
    setEnvelopeDeformerSession(null);
    setSelectedTool('pencil');
    showToastMsg('Envelope Deformer aplicado');
  };

  const handleApplyMorphing = () => {
    if (project.frames.length < 2) {
      showToastMsg('Se necesitan al menos 2 fotogramas para hacer Morphing');
      return;
    }
    const idxA = currentFrameIndex;
    const idxB = Math.max(0, Math.min(project.frames.length - 1, morphTargetIdx));
    if (idxA === idxB) {
      showToastMsg('Elige un fotograma destino distinto');
      return;
    }
    const startIdx = Math.min(idxA, idxB);
    const endIdx = Math.max(idxA, idxB);
    const frameA = project.frames[startIdx];
    const frameB = project.frames[endIdx];
    const generated: Frame[] = [];
    for (let s = 1; s <= morphSteps; s++) {
      const t = s / (morphSteps + 1);
      generated.push({
        id: `morph-${Date.now()}-${s}`,
        elements: morphFrameElementsAtT(frameA.elements, frameB.elements, t),
      });
    }
    const nextFrames = [
      ...project.frames.slice(0, startIdx + 1),
      ...generated,
      ...project.frames.slice(startIdx + 1),
    ];
    commitFrames(nextFrames);
    setCurrentFrameIndex(startIdx + 1);
    setSelectedTool('pencil');
    showToastMsg(`Morphing generado (+${generated.length} fotogramas)`);
  };

  const handleApplyBreakdown = () => {
    if (project.frames.length < 2) return;
    const safeA = Math.max(0, Math.min(project.frames.length - 1, breakdownPrevIdx));
    const safeB = Math.max(0, Math.min(project.frames.length - 1, breakdownNextIdx));
    if (safeA === safeB) {
      showToastMsg('Selecciona dos fotogramas distintos');
      return;
    }
    const fA = project.frames[safeA];
    const fB = project.frames[safeB];
    const t = breakdownPercent / 100;
    const insertAt = Math.min(safeA, safeB) + 1;
    const newFrame: Frame = {
      id: `bd-${Date.now()}`,
      elements: morphFrameElementsAtT(fA.elements, fB.elements, t),
    };
    const nextFrames = [...project.frames];
    nextFrames.splice(insertAt, 0, newFrame);
    commitFrames(nextFrames);
    setCurrentFrameIndex(insertAt);
    showToastMsg(`Breakdown (${breakdownPercent}%) insertado en F${insertAt + 1}`);
  };

  const handleCreateDynamicSwatch = (name: string, color: string) => {
    const cleanName = name.trim() || `Muestra ${(project.dynamicSwatches?.length || 0) + 1}`;
    const id = `sw-${Date.now()}`;
    const nextSwatches: DynamicColorSwatch[] = [
      ...(projectRef.current.dynamicSwatches || []),
      { id, name: cleanName, color },
    ];
    commitProjectChange({
      ...projectRef.current,
      dynamicSwatches: nextSwatches,
      updatedAt: Date.now(),
    });
    setActiveSwatchId(id);
    setBrushColor(color);
    showToastMsg(`Muestra "${cleanName}" creada`);
  };

  const handleUpdateDynamicSwatchColor = (swatchId: string, newColor: string) => {
    const latest = projectRef.current;
    const nextSwatches = (latest.dynamicSwatches || []).map((s) =>
      s.id === swatchId ? { ...s, color: newColor } : s
    );
    const nextFrames = applyDynamicSwatchColorToFrames(latest.frames, swatchId, newColor);
    const updatedProj: Project = {
      ...latest,
      dynamicSwatches: nextSwatches,
      frames: nextFrames,
      updatedAt: Date.now(),
    };
    projectRef.current = updatedProj;
    onUpdateProject(updatedProj);
    if (activeSwatchId === swatchId) {
      setBrushColor(newColor);
    }
  };

  const handleLinkLayerColorToSwatch = (swatchId: string) => {
    const latest = projectRef.current;
    const sw = (latest.dynamicSwatches || []).find((s) => s.id === swatchId);
    const frame = latest.frames[currentFrameIndex];
    if (!sw || !frame) return;
    const res = linkMatchingElementsToSwatch(
      frame.elements,
      activeLayerId,
      brushColor,
      sw.id,
      sw.color
    );
    if (res.linkedCount === 0) {
      showToastMsg('No se hallaron trazos cercanos al color actual en esta capa');
      return;
    }
    const nextFrames = latest.frames.map((f, idx) =>
      idx === currentFrameIndex ? { ...f, elements: res.elements } : f
    );
    commitFrames(nextFrames);
    setActiveSwatchId(sw.id);
    showToastMsg(`${res.linkedCount} elementos vinculados a "${sw.name}"`);
  };

  const handleAddCompositorPresetNode = (kind: CompositorNodeKind) => {
    const latest = projectRef.current;
    const existing = latest.compositorNodes || [];
    const fallbackMatte =
      latest.layers.find((l) => l.id !== activeLayerId)?.id || activeLayerId;
    const newNode: CompositorNode = {
      id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      kind,
      name:
        kind === 'cutter'
          ? 'Cutter Mate'
          : kind === 'auto-patch'
          ? 'Auto-Patch'
          : kind.charAt(0).toUpperCase() + kind.slice(1),
      targetLayerId: activeLayerId,
      matteLayerId: kind === 'cutter' ? fallbackMatte : undefined,
      enabled: true,
      intensity: kind === 'glow' || kind === 'bloom' ? 0.65 : 0.45,
      radius: kind === 'bloom' ? 18 : 12,
      color: kind === 'tone' ? '#1e293b' : kind === 'highlight' ? '#fef08a' : undefined,
      invertMatte: false,
      x: 80 + (existing.length % 3) * 180,
      y: 70 + Math.floor(existing.length / 3) * 120,
    };
    commitProjectChange({
      ...latest,
      compositorNodes: [...existing, newNode],
      updatedAt: Date.now(),
    });
  };

  const handleUpdateMultiplaneCamera = (
    patch: Partial<MultiplaneCameraConfig>,
    commit = true
  ) => {
    const latest = projectRef.current;
    const curr: MultiplaneCameraConfig = latest.multiplaneCamera || {
      enabled: true,
      camX: 0,
      camY: 0,
      camZ: 0,
      focalLength: 1000,
      dofBlur: 0,
    };
    const nextProj: Project = {
      ...latest,
      multiplaneCamera: { ...curr, ...patch },
      updatedAt: Date.now(),
    };
    if (commit) {
      commitProjectChange(nextProj);
    } else {
      projectRef.current = nextProj;
      onUpdateProject(nextProj);
    }
  };

  const handleCaptureMasterPose = (slot: 'A' | 'B') => {
    const latest = projectRef.current;
    const frame = latest.frames[currentFrameIndex];
    if (!frame) return;
    const list = latest.masterControllers ? [...latest.masterControllers] : [];
    const active: MasterControllerPreset = list[masterControllerIdx]
      ? { ...list[masterControllerIdx], frameIndices: [...list[masterControllerIdx].frameIndices] }
      : {
          id: `mc-${Date.now()}`,
          name: `Control ${list.length + 1}`,
          mode: '1d',
          frameIndices: [
            currentFrameIndex,
            Math.min(latest.frames.length - 1, currentFrameIndex + 1),
          ],
          valueX: 0.5,
          valueY: 0.5,
        };
    if (slot === 'A') {
      active.frameIndices[0] = currentFrameIndex;
      if (active.frameIndices[1] === undefined) {
        active.frameIndices[1] = Math.min(latest.frames.length - 1, currentFrameIndex + 1);
      }
    } else {
      if (active.frameIndices[0] === undefined) {
        active.frameIndices[0] = 0;
      }
      active.frameIndices[1] = currentFrameIndex;
    }
    if (list[masterControllerIdx]) list[masterControllerIdx] = active;
    else list.push(active);
    commitProjectChange({ ...latest, masterControllers: list, updatedAt: Date.now() });
    showToastMsg(`Pose ${slot} vinculada a F${currentFrameIndex + 1}`);
  };

  const handleApplyMasterBlendToCurrent = (ratio: number) => {
    const latest = projectRef.current;
    const ctrl = latest.masterControllers?.[masterControllerIdx];
    const idxA = ctrl?.frameIndices?.[0] ?? 0;
    const idxB = ctrl?.frameIndices?.[1] ?? Math.min(latest.frames.length - 1, 1);
    const fA = latest.frames[idxA];
    const fB = latest.frames[idxB];
    if (!fA || !fB) return;
    const blended = morphFrameElementsAtT(fA.elements, fB.elements, ratio, activeLayerId);
    const nextFrames = latest.frames.map((f, idx) =>
      idx === currentFrameIndex
        ? {
            ...f,
            elements: [...f.elements.filter((el) => el.layerId !== activeLayerId), ...blended],
          }
        : f
    );
    commitFrames(nextFrames);
    showToastMsg(`Pose combinada (${Math.round(ratio * 100)}%) aplicada en F${currentFrameIndex + 1}`);
  };

  const getGyxCanvasPreviewDataUrl = (): string | null => {
    try {
      const c = canvasRef.current;
      if (!c || c.width === 0 || c.height === 0) return null;
      const maxDim = 512;
      if (c.width <= maxDim && c.height <= maxDim) {
        return c.toDataURL('image/jpeg', 0.68);
      }
      const scale = Math.min(maxDim / c.width, maxDim / c.height);
      const tmp = document.createElement('canvas');
      tmp.width = Math.max(64, Math.round(c.width * scale));
      tmp.height = Math.max(64, Math.round(c.height * scale));
      const tCtx = tmp.getContext('2d');
      if (!tCtx) return c.toDataURL('image/jpeg', 0.65);
      tCtx.drawImage(c, 0, 0, tmp.width, tmp.height);
      return tmp.toDataURL('image/jpeg', 0.65);
    } catch {
      return null;
    }
  };

  const handleApplyGyxPlan = (
    plan: GyxDirectionPlan,
    settings?: GyxDirectorSettings
  ) => {
    const latest = projectRef.current;
    const result = applyGyxDirectionToProject(latest, plan, activeLayerIdRef.current, {
      currentFrameIndex: currentFrameIndexRef.current,
      settings,
    });
    const targetFrameIdx =
      result.createdElementsCount > 0
        ? result.firstPopulatedFrameIndex
        : Math.min(currentFrameIndexRef.current, Math.max(0, result.nextProject.frames.length - 1));

    commitProjectChange(result.nextProject, {
      frameIndex: targetFrameIdx,
      activeLayerId: result.targetActiveLayerId || activeLayerIdRef.current,
    });
    setBitmapTick((t) => t + 1);

    if (result.createdElementsCount > 0) {
      showToastMsg(
        `Gyx Ai dibujó ${result.createdElementsCount} trazos en ${result.createdFramesCount} fot.`
      );
    } else if (result.createdNodesCount > 0 || result.createdCameraKeysCount > 0) {
      showToastMsg(`Gyx Ai aplicó dirección en "${plan.sceneTitle || 'Escena'}"`);
    } else {
      showToastMsg(`Gyx Ai: "${plan.sceneTitle || 'Nota de dirección'}"`);
    }
    return result;
  };

  const handleApplyNovelMechanic = (
    mechanicId: NovelMechanicId,
    params: NovelMechanicParams
  ) => {
    const latest = projectRef.current;
    const result = applyNovelMechanic(
      latest,
      mechanicId,
      currentFrameIndexRef.current,
      activeLayerIdRef.current,
      params
    );
    if (result.nextProject !== latest) {
      commitProjectChange(result.nextProject, {
        frameIndex:
          typeof result.nextFrameIndex === 'number'
            ? result.nextFrameIndex
            : currentFrameIndexRef.current,
        activeLayerId: result.nextActiveLayerId || activeLayerIdRef.current,
      });
      setBitmapTick((t) => t + 1);
    }
    showToastMsg(result.toast);
  };

  const handleRenameProject = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    commitProjectChange({ ...projectRef.current, name: trimmed, updatedAt: Date.now() });
    showToastMsg('Proyecto renombrado');
  };

  const handleResizeCanvas = (width: number, height: number) => {
    const w = Math.max(256, Math.min(4096, Math.round(width)));
    const h = Math.max(256, Math.min(4096, Math.round(height)));
    commitProjectChange({ ...projectRef.current, width: w, height: h, updatedAt: Date.now() });
    showToastMsg(`Lienzo redimensionado a ${w}×${h} px`);
  };

  const handleUpdateGridConfig = (patch: {
    gridSize?: number;
    gridOpacity?: number;
    snapToGrid?: boolean;
    paperCheckerboard?: boolean;
  }) => {
    const latest = projectRef.current;
    commitProjectChange({ ...latest, ...patch, updatedAt: Date.now() });
  };

  const handleUpdateStudioSettings = (patch: Partial<StudioInteractionSettings>) => {
    setStudioSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleExportProjectJson = () => {
    const latest = projectRef.current;
    const blob = new Blob([JSON.stringify(latest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${latest.name.replace(/[^a-z0-9-_]+/gi, '_') || 'proyecto'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToastMsg('Copia .json guardada');
  };

  const handleImportProjectJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const textContent = String(ev.target?.result || '');
        const existingMats = (await loadMaterialsFromDevice()) || [];
        const result = parseAndImportJdFile(textContent, existingMats);

        if (result.importedMaterials.length > 0) {
          const mergedMats = [...existingMats];
          for (const im of result.importedMaterials) {
            if (!mergedMats.some((m) => m.id === im.id || m.dataUrl === im.dataUrl)) {
              mergedMats.unshift(im);
            }
          }
          await saveMaterialsToDevice(mergedMats);
          setMaterials(mergedMats);
        }

        if (result.importedBrushes.length > 0 && result.project.customBrushes) {
          setCustomBrushes(result.project.customBrushes);
        }

        const imported: Project = {
          ...result.project,
          id: projectRef.current.id,
          updatedAt: Date.now(),
        };

        commitProjectChange(imported, {
          frameIndex: 0,
          activeLayerId: imported.layers[imported.layers.length - 1]?.id || imported.layers[0]?.id || 'layer-1',
        });
        showToastMsg(result.summaryMessage);
      } catch (err: any) {
        showToastMsg(err?.message || 'Error al leer archivo .jd / .json');
      }
    };
    reader.readAsText(file);
  };

  const appendElementsToActiveLayer = (newElements: CanvasElement[]) => {
    if (newElements.length === 0) return;
    const latest = projectRef.current;
    const fIdx = currentFrameIndexRef.current;
    const lId = activeLayerIdRef.current;
    const activeLayerMeta = latest.layers.find((l) => l.id === lId);
    const curFrame = latest.frames[fIdx];
    if (!curFrame) return;

    const taggedElements = newElements.map((el) => ({
      ...el,
      subLayer: el.subLayer || activeSubLayer,
      ...(activeSwatchId && !el.swatchId && !el.isEraser && !el.isInvisibleStroke
        ? { swatchId: activeSwatchId }
        : {}),
    }));

    if (activeLayerMeta?.alphaLock) {
      const existingLayerEls = curFrame.elements.filter((el) => el.layerId === lId);
      if (existingLayerEls.length === 0) {
        showToastMsg('Bloqueo Alfa activo: dibuja una base primero o desactiva α');
        return;
      }
      const baked = bakeElementsWithAlphaLock(
        latest.width,
        latest.height,
        lId,
        existingLayerEls,
        taggedElements
      );
      if (baked) {
        const nextFrames = latest.frames.map((frame, idx) =>
          idx === fIdx
            ? {
                ...frame,
                elements: [...frame.elements.filter((el) => el.layerId !== lId), baked],
              }
            : frame
        );
        commitFrames(nextFrames);
        return;
      }
    }

    const nextFrames = latest.frames.map((frame, idx) =>
      idx === fIdx
        ? { ...frame, elements: [...frame.elements, ...taggedElements] }
        : frame
    );
    commitFrames(nextFrames);
  };

  const snapPtIfGrid = (pt: Point): Point => {
    const latest = projectRef.current;
    if (!latest.snapToGrid || !showGrid) return pt;
    const step = Math.max(8, latest.gridSize || 40);
    return {
      x: Math.max(0, Math.min(latest.width, Math.round(pt.x / step) * step)),
      y: Math.max(0, Math.min(latest.height, Math.round(pt.y / step) * step)),
    };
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

  const handleFlipSelectionHorizontal = () => {
    if (!selection) return;
    const ok = buildFlippedSelectionElements(
      project,
      currentFrameIndex,
      activeLayerId,
      selection,
      (els) => {
        appendElementsToActiveLayer(els);
        showToastMsg('Selección volteada horizontalmente');
      }
    );
    if (!ok) showToastMsg('No hay contenido en la selección');
  };

  const handleDuplicateSelectionInPlace = () => {
    if (!selection) return;
    const copied = copyFromActiveLayer(project, currentFrameIndex, activeLayerId, selection);
    if (!copied) {
      showToastMsg('La selección está vacía');
      return;
    }
    const id = `dup-sel-${Date.now()}`;
    const dupEl: CanvasElement = {
      id,
      layerId: activeLayerId,
      type: 'bitmap',
      x: Math.min(project.width - copied.width, copied.x + 18),
      y: Math.min(project.height - copied.height, copied.y + 18),
      width: copied.width,
      height: copied.height,
      dataUrl: copied.dataUrl,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    };
    appendElementsToActiveLayer([dupEl]);
    setSelection(null);
    setFloatingPasteId(id);
    setPasteScale(1);
    setPasteOpacity(1);
    pasteBaseSizeRef.current = { width: copied.width, height: copied.height };
    showToastMsg('Selección duplicada: arrastra para mover');
  };

  const handleQuickShadowSelection = () => {
    if (!selection) return;
    const ok = buildQuickShadowForSelection(
      project,
      currentFrameIndex,
      activeLayerId,
      selection,
      brushColor,
      (shadowEl) => {
        const nextFrames = projectRef.current.frames.map((f, idx) => {
          if (idx !== currentFrameIndex) return f;
          const firstLayerIdx = f.elements.findIndex((el) => el.layerId === activeLayerId);
          if (firstLayerIdx === -1) {
            return { ...f, elements: [shadowEl, ...f.elements] };
          }
          const copyEls = [...f.elements];
          copyEls.splice(firstLayerIdx, 0, shadowEl);
          return { ...f, elements: copyEls };
        });
        commitFrames(nextFrames);
        showToastMsg('Sombra rápida aplicada debajo de la selección');
      }
    );
    if (!ok) showToastMsg('La selección está vacía');
  };

  // Materials Library actions
  const handlePreviewMaterialCapture = (scope: 'active' | 'visible' = 'active') => {
    return copyFromActiveLayer(project, currentFrameIndex, activeLayerId, selection, {
      sourceScope: scope,
      fallbackToVisible: Boolean(selection),
      trimAlpha: true,
    });
  };

  const handleSaveMaterial = (
    name: string,
    category: MaterialCategory,
    scope: 'active' | 'visible' = 'active'
  ): boolean => {
    const captured = copyFromActiveLayer(project, currentFrameIndex, activeLayerId, selection, {
      sourceScope: scope,
      fallbackToVisible: Boolean(selection),
      trimAlpha: true,
    });
    if (!captured) {
      showToastMsg(
        selection
          ? 'El área seleccionada está vacía'
          : 'No hay trazos o selección en la capa actual'
      );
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

  const handleApplyDynamicBackground = (presetId: DynamicBackgroundId) => {
    const presetMeta = DYNAMIC_BACKGROUND_PRESETS.find((p) => p.id === presetId);
    const prev = projectRef.current.dynamicBackground;
    const nextConfig: DynamicBackgroundConfig = {
      enabled: true,
      presetId,
      speed: prev?.speed ?? presetMeta?.defaultSpeed ?? 2.0,
      direction: prev?.direction ?? 1,
      opacity: prev?.opacity ?? 1,
      motionBlurLines: prev?.motionBlurLines ?? true,
    };
    commitProjectChange({
      ...projectRef.current,
      dynamicBackground: nextConfig,
      updatedAt: Date.now(),
    });
    showToastMsg(`Fondo en vivo "${presetMeta?.name || presetId}" activado`);
  };

  const handleUpdateDynamicBackground = (updates: Partial<DynamicBackgroundConfig>) => {
    const latest = projectRef.current;
    if (!latest.dynamicBackground) return;
    const nextConfig: DynamicBackgroundConfig = {
      ...latest.dynamicBackground,
      ...updates,
    };
    const updatedProj: Project = {
      ...latest,
      dynamicBackground: nextConfig,
      updatedAt: Date.now(),
    };
    projectRef.current = updatedProj;
    onUpdateProject(updatedProj);
  };

  const handleApplyCustomDynamicBackground = (
    item: MaterialItem,
    overrides?: { speed?: number; motionBlurLines?: boolean }
  ) => {
    if (!item.customDynamicBackground) return;
    const prev = projectRef.current.dynamicBackground;
    const nextConfig: DynamicBackgroundConfig = {
      enabled: true,
      presetId: 'custom-image',
      speed: overrides?.speed ?? prev?.speed ?? 2.0,
      direction: prev?.direction ?? 1,
      opacity: prev?.opacity ?? 1,
      motionBlurLines: overrides?.motionBlurLines ?? prev?.motionBlurLines ?? true,
      materialId: item.id,
      customName: item.name,
      customMeta: { ...item.customDynamicBackground },
    };
    commitProjectChange({
      ...projectRef.current,
      dynamicBackground: nextConfig,
      updatedAt: Date.now(),
    });
    showToastMsg(`Fondo en vivo "${item.name}" activado`);
  };

  const handleSaveCustomDynamicBackgroundMaterial = (
    item: MaterialItem,
    speed: number,
    motionBlurLines: boolean
  ) => {
    setMaterials((prev) => [item, ...prev]);
    handleApplyCustomDynamicBackground(item, { speed, motionBlurLines });
  };

  const handleClearDynamicBackground = () => {
    commitProjectChange({
      ...projectRef.current,
      dynamicBackground: null,
      updatedAt: Date.now(),
    });
    showToastMsg('Fondo dinámico desactivado');
  };

  const handleInsertMaterial = (item: MaterialItem) => {
    if (item.dynamicBackgroundId) {
      handleApplyDynamicBackground(item.dynamicBackgroundId);
      return;
    }
    if (item.customDynamicBackground) {
      handleApplyCustomDynamicBackground(item);
      return;
    }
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

  const handleReplaceMaterial = (item: MaterialItem, allFrames: boolean = false) => {
    if (item.dynamicBackgroundId) {
      handleApplyDynamicBackground(item.dynamicBackgroundId);
      return;
    }
    if (item.customDynamicBackground) {
      handleApplyCustomDynamicBackground(item);
      return;
    }
    const targetLayerId = activeLayerId || project.layers[0]?.id;
    if (!targetLayerId) {
      handleInsertMaterial(item);
      return;
    }

    const targetFrameIndices = allFrames
      ? project.frames.map((_, i) => i)
      : [currentFrameIndex];

    const { nextProject } = replaceLayerMaterial({
      project,
      targetFrameIndices,
      layerId: targetLayerId,
      newMaterial: item,
      preserveBoundsScale: true,
    });

    commitProjectChange(nextProject);
    setSelection(null);
    setFloatingPasteId(null);
    const scopeLabel = allFrames
      ? 'todos los fotogramas'
      : `fotograma ${currentFrameIndex + 1}`;
    showToastMsg(`"${item.name}" sustituido en ${scopeLabel}`);
  };

  const handleCenterFramePivot = (allFrames: boolean = true) => {
    const w = project.width;
    const h = project.height;
    const targetCenterX = w / 2;
    const targetCenterY = h / 2;

    const frameIndices = allFrames
      ? project.frames.map((_, i) => i)
      : [currentFrameIndex];

    const nextFrames = project.frames.map((frame, fIdx) => {
      if (!frameIndices.includes(fIdx)) return frame;

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      let count = 0;

      for (const el of frame.elements) {
        if (Array.isArray(el.points) && el.points.length > 0) {
          for (const pt of el.points) {
            if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
              minX = Math.min(minX, pt.x);
              maxX = Math.max(maxX, pt.x);
              minY = Math.min(minY, pt.y);
              maxY = Math.max(maxY, pt.y);
              count++;
            }
          }
        } else if (el.type === 'circle' || el.type === 'star') {
          const r = Math.max(4, el.radius || 20);
          minX = Math.min(minX, el.x - r);
          maxX = Math.max(maxX, el.x + r);
          minY = Math.min(minY, el.y - r);
          maxY = Math.max(maxY, el.y + r);
          count++;
        } else if (el.type === 'rect' || el.type === 'bitmap') {
          const bw = el.width || 40;
          const bh = el.height || 40;
          minX = Math.min(minX, el.x);
          maxX = Math.max(maxX, el.x + bw);
          minY = Math.min(minY, el.y);
          maxY = Math.max(maxY, el.y + bh);
          count++;
        } else if (el.type === 'line') {
          const ex = el.endX ?? el.x;
          const ey = el.endY ?? el.y;
          minX = Math.min(minX, el.x, ex);
          maxX = Math.max(maxX, el.x, ex);
          minY = Math.min(minY, el.y, ey);
          maxY = Math.max(maxY, el.y, ey);
          count++;
        } else {
          minX = Math.min(minX, el.x);
          maxX = Math.max(maxX, el.x + 20);
          minY = Math.min(minY, el.y);
          maxY = Math.max(maxY, el.y + 20);
          count++;
        }
      }

      if (count === 0 || !Number.isFinite(minX) || !Number.isFinite(maxX)) {
        return frame;
      }

      const curCx = (minX + maxX) / 2;
      const curCy = (minY + maxY) / 2;
      const shiftX = Math.round(targetCenterX - curCx);
      const shiftY = Math.round(targetCenterY - curCy);

      if (shiftX === 0 && shiftY === 0) return frame;

      const shiftedElements = frame.elements.map((el) => {
        const nextEl = { ...el, x: el.x + shiftX, y: el.y + shiftY };
        if (nextEl.endX !== undefined) nextEl.endX += shiftX;
        if (nextEl.endY !== undefined) nextEl.endY += shiftY;
        if (Array.isArray(nextEl.points)) {
          nextEl.points = nextEl.points.map((p) => ({
            ...p,
            x: p.x + shiftX,
            y: p.y + shiftY,
          }));
        }
        return nextEl;
      });

      return {
        ...frame,
        elements: shiftedElements,
      };
    });

    const resetLayers = project.layers.map((l) => ({
      ...l,
      peg: {
        parentLayerId: l.peg?.parentLayerId ?? null,
        pivotX: Math.round(w / 2),
        pivotY: Math.round(h / 2),
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
      },
    }));

    const nextProject: Project = {
      ...project,
      frames: nextFrames,
      layers: resetLayers,
      cameraEnabled: false,
      cameraKeyframes: [],
      updatedAt: Date.now(),
    };

    commitProjectChange(nextProject);
    handleResetView();
    showToastMsg(
      allFrames
        ? 'Todos los fotogramas y pivotes centrados en el lienzo'
        : 'Fotograma actual y pivote centrados en el lienzo'
    );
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

      const latest = projectRef.current;
      const frameIdx = currentFrameIndexRef.current;
      let targetLayerId = activeLayerIdRef.current;
      let nextLayers = latest.layers;
      if (opts.createNewLayer) {
        const layerId = `layer-img-${Date.now()}`;
        const cleanName = (name || 'Imagen').slice(0, 20);
        nextLayers = [
          ...latest.layers,
          { id: layerId, name: `Img: ${cleanName}`, visible: true, opacity: 1 },
        ];
        targetLayerId = layerId;
      }

      const id = `img-el-${Date.now()}`;
      const imgEl: CanvasElement = {
        id,
        layerId: targetLayerId,
        type: 'bitmap',
        x: Math.round((latest.width - w) / 2),
        y: Math.round((latest.height - h) / 2),
        width: w,
        height: h,
        dataUrl,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: Math.max(0.1, Math.min(1, opts.opacity)),
      };

      const nextFrames = latest.frames.map((f, idx) =>
        idx === frameIdx ? { ...f, elements: [...f.elements, imgEl] } : f
      );
      commitProjectChange(
        {
          ...latest,
          layers: nextLayers,
          frames: nextFrames,
          updatedAt: Date.now(),
        },
        { activeLayerId: targetLayerId }
      );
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
      const latest = projectRef.current;
      const frameIdx = currentFrameIndexRef.current;
      const refLayerId = `layer-3d-${Date.now()}`;
      const cleanName = (label || 'Ref3D').slice(0, 14);
      const nextLayers = [
        ...latest.layers,
        { id: refLayerId, name: `3D: ${cleanName}`, visible: true, opacity: 0.55 },
      ];

      const totalNeeded = frameIdx + loaded.length;
      const workingFrames: Frame[] = [...latest.frames];
      while (workingFrames.length < totalNeeded) {
        workingFrames.push({
          id: `f-${Date.now()}-${workingFrames.length}`,
          elements: [],
        });
      }

      const nextFrames = workingFrames.map((f, idx) => {
        const rel = idx - frameIdx;
        if (rel < 0 || rel >= loaded.length) return f;
        const item = loaded[rel];
        const fitFactor = Math.min(
          (latest.width * 0.84) / item.w,
          (latest.height * 0.84) / item.h,
          2.5
        );
        const w = Math.max(24, Math.round(item.w * fitFactor));
        const h = Math.max(24, Math.round(item.h * fitFactor));
        const el: CanvasElement = {
          id: `ref3d-${Date.now()}-${rel}`,
          layerId: refLayerId,
          type: 'bitmap',
          x: Math.round((latest.width - w) / 2),
          y: Math.round((latest.height - h) / 2),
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

      commitProjectChange(
        {
          ...latest,
          layers: nextLayers,
          frames: nextFrames,
          updatedAt: Date.now(),
        },
        { activeLayerId: refLayerId }
      );
      showToastMsg(`${loaded.length} poses 3D transferidas a fotogramas 2D`);
    });
  };

  const handleApply3DPoseTo2DPuppet = (bones2D: BoneNode[]) => {
    const mesh = captureLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
    if (!mesh) {
      showToastMsg('Dibuja primero un personaje en la capa 2D para aplicarle el esqueleto 3D');
      return;
    }
    const stampedBones = bones2D.map((b) => ({ ...b, layerId: mesh.layerId }));
    setPuppetMesh(mesh);
    setPuppetMeshes([mesh]);
    setAnchoredRigLayerIds([mesh.layerId]);
    setBones(stampedBones);
    setBoneMode('animate');
    setSelectedBoneId(stampedBones[0]?.id || null);
    setSelectedTool('bone-puppet');
    setStudio3DOpen(false);
    persistCurrentFrameRig(stampedBones, [mesh.layerId], { bakePose: false });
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
    const latest = projectRef.current;
    const frameIdx = currentFrameIndexRef.current;

    const nextFrames = latest.frames.map((f, idx) =>
      idx === frameIdx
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
    const updatedProj = { ...latest, frames: nextFrames, updatedAt: Date.now() };
    projectRef.current = updatedProj;
    onUpdateProject(updatedProj);
  };

  const handleOpacityFloatingPaste = (nextOpacity: number) => {
    if (!floatingPasteId) return;
    setPasteOpacity(nextOpacity);
    const latest = projectRef.current;
    const frameIdx = currentFrameIndexRef.current;
    const nextFrames = latest.frames.map((f, idx) =>
      idx === frameIdx
        ? {
            ...f,
            elements: f.elements.map((el) =>
              el.id === floatingPasteId ? { ...el, opacity: nextOpacity } : el
            ),
          }
        : f
    );
    const updatedProj = { ...latest, frames: nextFrames, updatedAt: Date.now() };
    projectRef.current = updatedProj;
    onUpdateProject(updatedProj);
  };

  // Transform Tool Actions
  const activateTransformTool = (mode: TransformMode = 'uniform') => {
    lastTransformModeRef.current = mode;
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
    lastTransformModeRef.current = mode;
    if (!transformSession) {
      activateTransformTool(mode);
      return;
    }
    setTransformSession((prev) => {
      if (!prev) return null;
      if (mode === 'uniform') {
        const aspect = prev.sourceWidth / Math.max(1, prev.sourceHeight);
        return {
          ...prev,
          mode,
          corners: normalizeUniformQuad(prev.corners, aspect),
        };
      }
      return { ...prev, mode };
    });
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

  // 3D-to-2D Rotation Tool Actions (Rotar 3D -> 2D)
  const activateRotate3D2DTool = () => {
    const session = createRotate3D2DSession(
      project,
      currentFrameIndex,
      activeLayerId,
      selection
    );
    setFloatingPasteId(null);
    if (!session) {
      setRotate3D2DSession(null);
      setSelectedTool('pencil');
      showToastMsg('Dibuja o selecciona algo primero para rotar en 3D → 2D');
      return;
    }
    setRotate3D2DSession(session);
    setSelectedTool('rotate-3d-2d');
  };

  const handleApplyRotate3D2D = () => {
    if (!rotate3D2DSession) return;
    const { dataUrl } = bakeRotate3D2DSession(project, rotate3D2DSession);
    const bakedEl: CanvasElement = {
      id: `rot3d-${Date.now()}`,
      layerId: rotate3D2DSession.layerId,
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
      if (rotate3D2DSession.hadSelection && rotate3D2DSession.selection) {
        return {
          ...f,
          elements: [
            ...f.elements,
            createEraseMaskElement(rotate3D2DSession.layerId, rotate3D2DSession.selection),
            bakedEl,
          ],
        };
      }
      return {
        ...f,
        elements: [
          ...f.elements.filter((el) => el.layerId !== rotate3D2DSession.layerId),
          bakedEl,
        ],
      };
    });
    commitFrames(nextFrames);
    setRotate3D2DSession(null);
    setSelection(null);
    setSelectedTool('pencil');
    showToastMsg('Rotación 3D → 2D aplicada');
  };

  const handleGenerateRotate3D2DSequence = () => {
    if (!rotate3D2DSession || isDrawingOnly) return;
    const bakedSeq = bakeRotate3D2DSequence(project, rotate3D2DSession, rotate3DSeqCount);
    const nextFrames = [...project.frames];
    while (nextFrames.length < currentFrameIndex + bakedSeq.length) {
      nextFrames.push({
        id: `f-${Date.now()}-${nextFrames.length}`,
        elements: [],
      });
    }
    for (let i = 0; i < bakedSeq.length; i++) {
      const fIdx = currentFrameIndex + i;
      const existing = nextFrames[fIdx];
      const bakedEl: CanvasElement = {
        id: `rot3dseq-${Date.now()}-${i}`,
        layerId: rotate3D2DSession.layerId,
        type: 'bitmap',
        x: 0,
        y: 0,
        width: project.width,
        height: project.height,
        dataUrl: bakedSeq[i].dataUrl,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
      };
      nextFrames[fIdx] = {
        ...existing,
        elements: [
          ...existing.elements.filter((el) => el.layerId !== rotate3D2DSession.layerId),
          bakedEl,
        ],
      };
    }
    commitFrames(nextFrames);
    setRotate3D2DSession(null);
    setSelection(null);
    setSelectedTool('pencil');
    showToastMsg(`Secuencia 3D → 2D de ${bakedSeq.length} fotogramas creada`);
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

  // Trajectory Tracer Tool Actions (Herramienta de trazador de trayectorias)
  const activateTrajectoryTracerTool = () => {
    setSelectedTool('trajectory-tracer');
    setFloatingPasteId(null);
    trajectoryDrawPtsRef.current = [];
    setTrajectoryActiveStroke(null);
    const detected = detectObjectAndNearbyStroke(
      project,
      currentFrameIndex,
      activeLayerId,
      selection
    );
    if (!detected) {
      setTrajectorySession(null);
      showToastMsg('Dibuja un objeto o inserta un material en la capa primero');
      return;
    }
    const sess = createInitialTrajectorySession(
      detected.artwork,
      detected.nearbyStrokeCandidate
    );
    setTrajectorySession(sess);
    if (detected.nearbyStrokeCandidate) {
      showToastMsg('Objeto y trazo cercano detectados: dibuja un nuevo trazo o usa el trazo al lado');
    } else {
      showToastMsg('Objeto detectado: dibuja un trazo y su forma al lado para darle trayectoria');
    }
  };

  const handleAdoptNearbyStroke = () => {
    if (!trajectorySession || !trajectorySession.nearbyStrokeCandidate) return;
    const cand = trajectorySession.nearbyStrokeCandidate;
    const updatedSess = applyStrokeToTrajectorySession(
      { ...trajectorySession, nearbyStrokeCandidate: null },
      cand.points
    );
    setTrajectorySession(updatedSess);
    // Remove the guide stroke element from current frame so it cleanly becomes the trajectory
    const nextFrames = project.frames.map((f, idx) =>
      idx === currentFrameIndex
        ? { ...f, elements: f.elements.filter((el) => el.id !== cand.elementId) }
        : f
    );
    commitFrames(nextFrames);
    showToastMsg(`Forma "${updatedSess.detectedShapeLabel}" detectada como trayectoria`);
  };

  const handleApplyTrajectoryLiveLoop = () => {
    if (!trajectorySession || trajectorySession.exactPath.length < 2) {
      showToastMsg('Dibuja primero un trazo al lado del objeto detectado');
      return;
    }
    const worldPts = getTrajectoryWorldPoints(trajectorySession);
    if (worldPts.length < 2) return;
    const { center, layerId } = trajectorySession.artwork;
    const customPath = worldPts.map((p) => ({
      x: Math.round((p.x - center.x) * 100) / 100,
      y: Math.round((p.y - center.y) * 100) / 100,
    }));

    const nextLayers = project.layers.map((l) => {
      if (l.id !== layerId) return l;
      const base = l.liveTransform || createDefaultLayerLiveTransform();
      return {
        ...l,
        liveTransform: {
          ...base,
          motionLoop: {
            ...base.motionLoop,
            enabled: true,
            mode: 'custom-path' as LayerObjectMotionMode,
            speed: trajectorySession.speed,
            customPath,
            customPathPivot: { x: center.x, y: center.y },
            autoRotate: trajectorySession.autoRotate,
            pingPong: trajectorySession.loopMode === 'pingpong',
          },
        },
      };
    });

    commitProjectChange({ ...project, layers: nextLayers, updatedAt: Date.now() });
    setTrajectorySession(null);
    setTrajectoryActiveStroke(null);
    setSelection(null);
    setSelectedTool('pencil');
    showToastMsg(`Trayectoria "${trajectorySession.detectedShapeLabel}" aplicada en vivo a la capa`);
  };

  const handleBakeTrajectoryFrames = () => {
    if (isDrawingOnly) {
      handleApplyTrajectoryLiveLoop();
      return;
    }
    if (!trajectorySession || trajectorySession.exactPath.length < 2) {
      showToastMsg('Dibuja primero un trazo al lado del objeto detectado');
      return;
    }
    const samples = getTrajectoryFrameSamples(trajectorySession);
    if (samples.length < 2) return;

    const { artwork, autoRotate, steps } = trajectorySession;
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

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let movingEl: CanvasElement;

      if (autoRotate && Math.abs(s.angleDeg) > 0.25) {
        const rad = (s.angleDeg * Math.PI) / 180;
        const cos = Math.abs(Math.cos(rad));
        const sin = Math.abs(Math.sin(rad));
        const rotW = Math.max(4, Math.ceil(artwork.bounds.width * cos + artwork.bounds.height * sin) + 4);
        const rotH = Math.max(4, Math.ceil(artwork.bounds.width * sin + artwork.bounds.height * cos) + 4);
        const rotCanvas = document.createElement('canvas');
        rotCanvas.width = rotW;
        rotCanvas.height = rotH;
        const rCtx = rotCanvas.getContext('2d');
        if (rCtx) {
          rCtx.translate(rotW / 2, rotH / 2);
          rCtx.rotate(rad);
          rCtx.drawImage(
            artwork.canvas,
            -artwork.bounds.width / 2,
            -artwork.bounds.height / 2,
            artwork.bounds.width,
            artwork.bounds.height
          );
        }
        const rotUrl = rotCanvas.toDataURL('image/png');
        registerBitmapCanvas(rotUrl, rotCanvas);
        movingEl = {
          id: `traj-${Date.now()}-${i}`,
          layerId: artwork.layerId,
          type: 'bitmap',
          x: Math.round(s.point.x - rotW / 2),
          y: Math.round(s.point.y - rotH / 2),
          width: rotW,
          height: rotH,
          dataUrl: rotUrl,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
        };
      } else {
        movingEl = {
          id: `traj-${Date.now()}-${i}`,
          layerId: artwork.layerId,
          type: 'bitmap',
          x: Math.round(s.point.x - artwork.bounds.width / 2),
          y: Math.round(s.point.y - artwork.bounds.height / 2),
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
          JSON.stringify(existingOther.length > 0 ? existingOther : baseOtherLayers)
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
          id: `f-traj-${Date.now()}-${i}`,
          elements: [...clonedOther, ...targetStaticCopy, movingEl],
        });
      }
    }

    commitFrames(nextFrames);
    setTrajectorySession(null);
    setTrajectoryActiveStroke(null);
    setSelection(null);
    setSelectedTool('pencil');
    setIsPlaying(true);
    showToastMsg(`Trayectoria "${trajectorySession.detectedShapeLabel}" animada en ${steps} fotogramas`);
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
    const currFrame = project.frames[currentFrameIndex];
    const activeLayer = project.layers.find((l) => l.id === activeLayerId);
    const initialFx =
      currFrame?.liveEffectsByLayer?.[activeLayerId] !== undefined
        ? currFrame.liveEffectsByLayer[activeLayerId]
        : activeLayer?.liveEffects || undefined;

    const session = createEffectsSession(
      project,
      currentFrameIndex,
      activeLayerId,
      selection,
      initialFx || undefined
    );
    if (!session) {
      setEffectsSession(null);
      setSelectedTool('pencil');
      showToastMsg('Dibuja primero en la capa para aplicar efectos');
      return;
    }
    if (hasAnyLoopingEffect(session.config) && !effectsLoopPaused) {
      getEffectsSessionLoopFrame(session, liveTimeSecRef.current);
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
      if (hasAnyLoopingEffect(nextConfig)) {
        getEffectsSessionLoopFrame(next, liveTimeSecRef.current);
      } else {
        renderEffectsPreview(next, {
          timeSec: undefined,
          fastLive: false,
        });
      }
      return next;
    });
    setEffectsTick((t) => t + 1);
  };

  const handleActivateLiveEffects = () => {
    if (!effectsSession) return;
    const latest = projectRef.current;
    const { layerId, config } = effectsSession;
    const enabled = hasAnyEnabledEffect(config);
    const targetIndices = new Set(
      resolveTargetFrameIndices(fxScopeMode, fxScopeCount, fxCustomFrames)
    );

    let nextLayers = latest.layers;
    const isApplyingAll = fxScopeMode === 'all' && fxCustomFrames.length === 0;

    if (isApplyingAll && enabled) {
      nextLayers = latest.layers.map((l) =>
        l.id === layerId ? { ...l, liveEffects: JSON.parse(JSON.stringify(config)) } : l
      );
    }

    const nextFrames = latest.frames.map((frame, idx) => {
      const existingMap = frame.liveEffectsByLayer ? { ...frame.liveEffectsByLayer } : {};
      if (targetIndices.has(idx)) {
        if (enabled) {
          existingMap[layerId] = JSON.parse(JSON.stringify(config));
        } else {
          existingMap[layerId] = null;
        }
      } else if (isApplyingAll && enabled) {
        existingMap[layerId] = null;
      }
      return {
        ...frame,
        liveEffectsByLayer: Object.keys(existingMap).length > 0 ? existingMap : undefined,
      };
    });

    if (isApplyingAll && enabled) {
      nextLayers = nextLayers.map((l) => (l.id === layerId ? { ...l, liveEffects: null } : l));
    }

    commitProjectChange({
      ...latest,
      layers: nextLayers,
      frames: nextFrames,
      updatedAt: Date.now(),
    });
    setEffectsSession(null);
    setSelection(null);
    setSelectedTool('pencil');
    showToastMsg(
      enabled
        ? `Efectos en vivo aplicados (${scopeSummaryLabel(fxScopeMode, targetIndices.size, project.frames.length)}) · Usa "Mover Objeto"`
        : 'Efectos en tiempo real desactivados'
    );
  };

  const handleClearLiveEffects = () => {
    const latest = projectRef.current;
    const targetLayerId = effectsSession?.layerId || activeLayerIdRef.current;
    const targetIndices = new Set(
      resolveTargetFrameIndices(fxScopeMode, fxScopeCount, fxCustomFrames)
    );
    const isClearingAll = fxScopeMode === 'all';

    const nextLayers = latest.layers.map((l) =>
      l.id === targetLayerId && isClearingAll ? { ...l, liveEffects: null } : l
    );

    const nextFrames = latest.frames.map((frame, idx) => {
      if (!frame.liveEffectsByLayer) return frame;
      const existingMap = { ...frame.liveEffectsByLayer };
      if (isClearingAll || targetIndices.has(idx)) {
        delete existingMap[targetLayerId];
      }
      return {
        ...frame,
        liveEffectsByLayer: Object.keys(existingMap).length > 0 ? existingMap : undefined,
      };
    });

    commitProjectChange({
      ...latest,
      layers: nextLayers,
      frames: nextFrames,
      updatedAt: Date.now(),
    });
    setEffectsSession(null);
    setSelectedTool('pencil');
    showToastMsg('Efectos en tiempo real quitados de la capa');
  };

  const scopeSummaryLabel = (mode: FrameScopeMode, count: number, maxFrames: number) => {
    if (mode === 'all') return `Todos (${maxFrames} keyframes)`;
    if (mode === 'current') return 'Solo 1 keyframe';
    if (mode === 'count') return `${count} keyframes`;
    return `${count} keyframes elegidos`;
  };

  // Move Object (Mover Objeto + Rotación + Bucle Automático)
  const getActiveLayerLiveTransform = (): LayerLiveTransform => {
    const curr = project.layers.find((l) => l.id === activeLayerId);
    return curr?.liveTransform || createDefaultLayerLiveTransform();
  };

  const updateActiveLayerLiveTransform = (
    updater: (curr: LayerLiveTransform) => LayerLiveTransform,
    commitSnapshot = false
  ) => {
    const latestProject = projectRef.current;
    const latestLayerId = activeLayerIdRef.current;
    const nextLayers = latestProject.layers.map((l) => {
      if (l.id !== latestLayerId) return l;
      const base = l.liveTransform || createDefaultLayerLiveTransform();
      return { ...l, liveTransform: updater(base) };
    });
    const updatedProj = { ...latestProject, layers: nextLayers, updatedAt: Date.now() };
    projectRef.current = updatedProj;
    onUpdateProject(updatedProj);
    if (commitSnapshot) {
      pushHistorySnapshot(updatedProj, currentFrameIndexRef.current, latestLayerId);
    }
  };

  const stopMoveRepeat = (shouldCommit = true) => {
    if (moveRepeatTimerRef.current !== null) {
      window.clearInterval(moveRepeatTimerRef.current);
      moveRepeatTimerRef.current = null;
    }
    if (shouldCommit && moveRepeatMovedRef.current) {
      moveRepeatMovedRef.current = false;
      commitLiveStateSnapshot();
    } else {
      moveRepeatMovedRef.current = false;
    }
  };

  useEffect(() => {
    return () => stopMoveRepeat(false);
  }, []);

  const startMoveRepeat = (dx: number, dy: number) => {
    stopMoveRepeat(false);
    moveRepeatMovedRef.current = true;
    updateActiveLayerLiveTransform((curr) => ({
      ...curr,
      offsetX: Math.round(curr.offsetX + dx),
      offsetY: Math.round(curr.offsetY + dy),
    }));
    moveRepeatTimerRef.current = window.setInterval(() => {
      moveRepeatMovedRef.current = true;
      updateActiveLayerLiveTransform((curr) => ({
        ...curr,
        offsetX: Math.round(curr.offsetX + dx * 1.5),
        offsetY: Math.round(curr.offsetY + dy * 1.5),
      }));
    }, 55);
  };

  const handleResetMoveObject = () => {
    const latest = projectRef.current;
    const nextLayers = latest.layers.map((l) =>
      l.id === activeLayerIdRef.current ? { ...l, liveTransform: null } : l
    );
    commitProjectChange({ ...latest, layers: nextLayers, updatedAt: Date.now() });
    showToastMsg('Posición, rotación y bucle restablecidos');
  };

  const handleBakeMoveObjectPosition = () => {
    const latest = projectRef.current;
    const layer = latest.layers.find((l) => l.id === activeLayerIdRef.current);
    const frame = latest.frames[currentFrameIndexRef.current];
    if (!layer || !frame) return;
    const layerEls = frame.elements.filter((el) => el.layerId === activeLayerIdRef.current);
    if (layerEls.length === 0) return;

    const cx = latest.width / 2;
    const cy = latest.height / 2;
    const evalT = evaluateLayerLiveTransform(layer.liveTransform, liveTimeSecRef.current);

    const bakedCanvas = document.createElement('canvas');
    bakedCanvas.width = latest.width;
    bakedCanvas.height = latest.height;
    const bCtx = bakedCanvas.getContext('2d');
    if (!bCtx) return;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = latest.width;
    tempCanvas.height = latest.height;
    const tCtx = tempCanvas.getContext('2d');
    if (!tCtx) return;

    const captured = captureLayerArtwork(
      latest,
      currentFrameIndexRef.current,
      activeLayerIdRef.current,
      null
    );
    if (!captured) return;
    tCtx.drawImage(captured.canvas, captured.bounds.x, captured.bounds.y);

    bCtx.save();
    bCtx.translate(cx + evalT.offsetX, cy + evalT.offsetY);
    bCtx.rotate((evalT.rotation * Math.PI) / 180);
    bCtx.scale(evalT.scale, evalT.scale);
    bCtx.translate(-cx, -cy);
    bCtx.drawImage(tempCanvas, 0, 0);
    bCtx.restore();

    const dataUrl = bakedCanvas.toDataURL('image/png');
    registerBitmapCanvas(dataUrl, bakedCanvas);
    const bakedEl: CanvasElement = {
      id: `moveobj-${Date.now()}`,
      layerId: activeLayerIdRef.current,
      type: 'bitmap',
      x: 0,
      y: 0,
      width: latest.width,
      height: latest.height,
      dataUrl,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    };

    const nextFrames = latest.frames.map((f, idx) =>
      idx === currentFrameIndexRef.current
        ? {
            ...f,
            elements: [
              ...f.elements.filter((el) => el.layerId !== activeLayerIdRef.current),
              bakedEl,
            ],
          }
        : f
    );
    const nextLayers = latest.layers.map((l) =>
      l.id === activeLayerIdRef.current ? { ...l, liveTransform: null } : l
    );
    commitProjectChange({
      ...latest,
      layers: nextLayers,
      frames: nextFrames,
      updatedAt: Date.now(),
    });
    showToastMsg(`Posición fijada en F${currentFrameIndexRef.current + 1}`);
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
    const latest = projectRef.current;
    const shiftedFrames = latest.frames.map((frame) => ({
      ...frame,
      elements: shiftElementsForCrop(frame.elements, dx, dy),
    }));
    commitProjectChange({
      ...latest,
      width: nw,
      height: nh,
      frames: shiftedFrames,
      updatedAt: Date.now(),
    });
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

  const replaceActiveLayerElementsWithElement = (baked: CanvasElement, toastMsg: string) => {
    const nextFrames = project.frames.map((frame, idx) =>
      idx === currentFrameIndex
        ? {
            ...frame,
            elements: [
              ...frame.elements.filter((el) => el.layerId !== activeLayerId),
              baked,
            ],
          }
        : frame
    );
    commitFrames(nextFrames);
    showToastMsg(toastMsg);
  };

  const handleApplyChromaKey = () => {
    if (!chromaKeySession) return;
    const baked = bakeChromaKeySession(chromaKeySession);
    replaceActiveLayerElementsWithElement(baked, 'Fondo eliminado de la capa actual');
    setChromaKeySession(null);
    setSelectedTool('pencil');
  };

  const handleApplyAutoOutline = (allFrames = false) => {
    if (!autoOutlineSession) return;
    if (!allFrames) {
      const baked = bakeAutoOutlineSession(autoOutlineSession);
      replaceActiveLayerElementsWithElement(baked, 'Contorno/sombra aplicado a la capa');
      setAutoOutlineSession(null);
      setSelectedTool('pencil');
      return;
    }
    const { mode, color, thickness, offsetX, offsetY, opacity } = autoOutlineSession;
    const nextFrames = project.frames.map((frame) => {
      const layerEls = frame.elements.filter((el) => el.layerId === activeLayerId);
      if (layerEls.length === 0) return frame;
      const sess = createAutoOutlineSession(project.width, project.height, activeLayerId, frame.elements);
      sess.mode = mode;
      sess.color = color;
      sess.thickness = thickness;
      sess.offsetX = offsetX;
      sess.offsetY = offsetY;
      sess.opacity = opacity;
      renderAutoOutlinePreview(sess);
      const baked = bakeAutoOutlineSession(sess);
      return {
        ...frame,
        elements: [...frame.elements.filter((el) => el.layerId !== activeLayerId), baked],
      };
    });
    commitFrames(nextFrames);
    setAutoOutlineSession(null);
    setSelectedTool('pencil');
    showToastMsg('Contorno/sombra aplicado en toda la animación');
  };

  const handleApplyRecolor = (allFrames = false) => {
    if (!recolorSession) return;
    if (!allFrames) {
      const baked = bakeRecolorSingleFrame(recolorSession);
      replaceActiveLayerElementsWithElement(baked, 'Paleta recoloreada en este fotograma');
      setRecolorSession(null);
      setSelectedTool('pencil');
      return;
    }
    const { sourceHex, targetHex, tolerance } = recolorSession;
    const nextFrames = project.frames.map((frame) => {
      const layerEls = frame.elements.filter((el) => el.layerId === activeLayerId);
      if (layerEls.length === 0) return frame;
      const sess = createRecolorSession(
        project.width,
        project.height,
        activeLayerId,
        frame.elements,
        targetHex
      );
      sess.sourceHex = sourceHex;
      sess.targetHex = targetHex;
      sess.tolerance = tolerance;
      renderRecolorPreview(sess);
      const baked = bakeRecolorSingleFrame(sess);
      return {
        ...frame,
        elements: [...frame.elements.filter((el) => el.layerId !== activeLayerId), baked],
      };
    });
    commitFrames(nextFrames);
    setRecolorSession(null);
    setSelectedTool('pencil');
    showToastMsg('Color reemplazado en toda la animación');
  };

  const handleApplySquashStretch = (generateBounce = false) => {
    if (!squashStretchSession) return;
    if (!generateBounce) {
      const baked = bakeSquashStretchSession(squashStretchSession);
      replaceActiveLayerElementsWithElement(baked, 'Squash & Stretch aplicado');
      setSquashStretchSession(null);
      setSelectedTool('pencil');
      return;
    }
    const fSquash = bakeSquashStretchSession(squashStretchSession, -0.32);
    const fStretch = bakeSquashStretchSession(squashStretchSession, 0.38);
    const fRest = bakeSquashStretchSession(squashStretchSession, 0);
    const baseFrame = project.frames[currentFrameIndex];
    const otherEls = baseFrame ? baseFrame.elements.filter((el) => el.layerId !== activeLayerId) : [];
    const stamp = Date.now();
    const nextFrames = [...project.frames];
    nextFrames.splice(
      currentFrameIndex + 1,
      0,
      { id: `sq-1-${stamp}`, elements: [...otherEls.map((e) => ({ ...e })), fSquash] },
      { id: `sq-2-${stamp}`, elements: [...otherEls.map((e) => ({ ...e })), fStretch] },
      { id: `sq-3-${stamp}`, elements: [...otherEls.map((e) => ({ ...e })), fRest] }
    );
    commitFrames(nextFrames);
    setSquashStretchSession(null);
    setSelectedTool('pencil');
    showToastMsg('Secuencia Squash -> Stretch -> Reposo generada (3f)');
  };

  const handleApplyHalftone = () => {
    if (!halftoneSession) return;
    const baked = bakeHalftoneBrushSession(halftoneSession);
    replaceActiveLayerElementsWithElement(baked, 'Trama Cómic aplicada');
    setHalftoneSession(null);
    setHalftoneCursor(null);
    setSelectedTool('pencil');
  };

  const handleApplyBezierEasing = () => {
    if (project.frames.length < 2) {
      showToastMsg('Se necesitan al menos 2 fotogramas');
      return;
    }
    const idxA = currentFrameIndex < project.frames.length - 1 ? currentFrameIndex : currentFrameIndex - 1;
    const idxB = idxA + 1;
    const generated = generateBezierEasedFrames(
      project.frames[idxA],
      project.frames[idxB],
      project.layers,
      easingSession
    );
    const nextFrames = [...project.frames];
    nextFrames.splice(idxA + 1, 0, ...generated);
    commitFrames(nextFrames);
    showToastMsg(`${generated.length} fotogramas generados con Curva Easing`);
  };

  const handleCleanAllLayerVectors = () => {
    const curFrame = project.frames[currentFrameIndex];
    if (!curFrame) return;
    const res = cleanLayerVectorElements(
      curFrame.elements,
      activeLayerId,
      vectorCleanEps,
      vectorCleanSmooth,
      vectorCleanTaper
    );
    if (res.cleanedCount === 0) {
      showToastMsg('No hay trazos vectoriales en esta capa para suavizar');
      return;
    }
    const nextFrames = project.frames.map((frame, idx) =>
      idx === currentFrameIndex ? { ...frame, elements: res.elements } : frame
    );
    commitFrames(nextFrames);
    showToastMsg(`${res.cleanedCount} trazos suavizados y limpiados`);
  };

  // --- 15 Super Pro Tool Action Handlers ---
  const handleBakeCutoutRect = () => {
    if (!cutoutRectSession || !cutoutRectSession.rect) {
      showToastMsg('Arrastra primero un rectángulo sobre el lienzo');
      return;
    }
    const baked = bakeCutoutRectSession(cutoutRectSession);
    replaceActiveLayerElementsWithElement(baked, 'Recorte Rápido aplicado');
    setCutoutRectSession(null);
    setSelectedTool('pencil');
  };

  const handleApplyQuickLayerTransform = (op: QuickLayerTransformOp) => {
    const nextFrames = project.frames.map((frame, idx) => {
      if (!quickTransformAllFrames && idx !== currentFrameIndex) return frame;
      return {
        ...frame,
        elements: transformLayerElements(
          project.width,
          project.height,
          activeLayerId,
          frame.elements,
          op
        ),
      };
    });
    commitFrames(nextFrames);
    showToastMsg(
      quickTransformAllFrames
        ? 'Transformación aplicada en todos los fotogramas'
        : 'Transformación aplicada en la capa actual'
    );
  };

  const handleBakeGroundShadow = () => {
    if (!groundShadowSession) return;
    const baked = bakeGroundShadowSession(groundShadowSession);
    replaceActiveLayerElementsWithElement(baked, 'Sombra de suelo aplicada');
    setGroundShadowSession(null);
    setSelectedTool('pencil');
  };

  const handleBakeMotionSmear = () => {
    if (!motionSmearSession) return;
    const latest = projectRef.current;
    const { layerId } = motionSmearSession;
    const targetIndices = new Set(
      resolveTargetFrameIndices(smearScopeMode, smearScopeCount, smearCustomFrames)
    );
    let appliedCount = 0;

    const nextFrames = latest.frames.map((frame, idx) => {
      if (!targetIndices.has(idx)) return frame;

      let bakedEl: CanvasElement;
      if (idx === currentFrameIndex) {
        bakedEl = bakeMotionSmearSession(motionSmearSession);
      } else {
        const frameEls = frame.elements.filter((el) => el.layerId === layerId);
        if (frameEls.length === 0) return frame;
        const frameSession = createMotionSmearSession(
          latest.width,
          latest.height,
          layerId,
          frameEls
        );
        if (!frameSession) return frame;
        frameSession.angleDeg = motionSmearSession.angleDeg;
        frameSession.length = motionSmearSession.length;
        frameSession.copies = motionSmearSession.copies;
        frameSession.opacity = motionSmearSession.opacity;
        frameSession.tintMix = motionSmearSession.tintMix;
        frameSession.tintColor = motionSmearSession.tintColor;
        renderMotionSmearPreview(frameSession);
        bakedEl = bakeMotionSmearSession(frameSession);
      }

      appliedCount++;
      const otherLayerEls = frame.elements.filter((el) => el.layerId !== layerId);
      return {
        ...frame,
        elements: [...otherLayerEls, bakedEl],
      };
    });

    if (appliedCount > 0) {
      commitFrames(nextFrames);
    }
    setMotionSmearSession(null);
    setSelectedTool('pencil');
    showToastMsg(
      appliedCount > 1
        ? `Smear de acción aplicado en ${appliedCount} fotogramas`
        : 'Smear de acción aplicado'
    );
  };

  const handleApplyCameraShake = () => {
    const nextKfs = generateCameraShakeKeyframes(
      project.cameraKeyframes,
      currentFrameIndex,
      shakeDuration,
      shakeIntensity,
      project.frames.length,
      shakeStyle
    );
    commitProjectChange({
      ...projectRef.current,
      cameraEnabled: true,
      cameraKeyframes: nextKfs,
      updatedAt: Date.now(),
    });
    showToastMsg(`Temblor de cámara aplicado (${shakeDuration}f)`);
  };

  const handleMergeLayerDown = (allFrames: boolean) => {
    const cur = projectRef.current;
    const res = mergeLayerDownInFrames(
      cur.width,
      cur.height,
      cur.layers,
      cur.frames,
      activeLayerIdRef.current,
      allFrames ? 'all' : currentFrameIndexRef.current
    );
    if (!res) {
      showToastMsg('No hay una capa inferior para fusionar');
      return;
    }
    commitProjectChange(
      {
        ...cur,
        layers: res.nextLayers,
        frames: res.nextFrames,
        updatedAt: Date.now(),
      },
      { activeLayerId: res.nextActiveLayerId }
    );
    showToastMsg('Capas fusionadas en una sola capa');
  };

  const handleMergeLayerUp = (allFrames: boolean) => {
    const cur = projectRef.current;
    const res = mergeLayerUpInFrames(
      cur.width,
      cur.height,
      cur.layers,
      cur.frames,
      activeLayerIdRef.current,
      allFrames ? 'all' : currentFrameIndexRef.current
    );
    if (!res) {
      showToastMsg('No hay una capa superior para fusionar');
      return;
    }
    commitProjectChange(
      {
        ...cur,
        layers: res.nextLayers,
        frames: res.nextFrames,
        updatedAt: Date.now(),
      },
      { activeLayerId: res.nextActiveLayerId }
    );
    showToastMsg('Capas fusionadas en una sola capa');
  };

  const handleFlattenLayers = (allFrames: boolean) => {
    const cur = projectRef.current;
    const res = flattenVisibleLayersInFrames(
      cur.width,
      cur.height,
      cur.layers,
      cur.frames,
      allFrames ? 'all' : currentFrameIndexRef.current
    );
    commitProjectChange(
      {
        ...cur,
        layers: res.nextLayers,
        frames: res.nextFrames,
        updatedAt: Date.now(),
      },
      { activeLayerId: res.nextActiveLayerId }
    );
    showToastMsg('Capas visibles aplanadas en una sola');
  };

  const handleTapTempoBpm = () => {
    const now = performance.now();
    const recent = [...bpmTapTimesRef.current.filter((t) => now - t < 2500), now];
    bpmTapTimesRef.current = recent;
    if (recent.length >= 2) {
      let sum = 0;
      for (let i = 1; i < recent.length; i++) sum += recent[i] - recent[i - 1];
      const avgMs = sum / (recent.length - 1);
      if (avgMs > 180) {
        setBpmValue(Math.max(40, Math.min(240, Math.round(60000 / avgMs))));
      }
    }
  };

  const handleApplyBpmHolds = () => {
    const fpb = computeFramesPerBeat(project.fps, bpmValue);
    if (fpb <= 1) {
      showToastMsg(`Con ${bpmValue} BPM y ${project.fps} FPS ya es 1 frame/golpe`);
      return;
    }
    const nextFrames = applyBpmBeatHoldsToFrames(project.frames, fpb);
    commitFrames(nextFrames);
    showToastMsg(`Exposición ajustada a ${fpb}f por golpe (${bpmValue} BPM)`);
  };

  const handleApplyBatchFrames = () => {
    const nextFrames = applyBatchFrameOperation(
      project.width,
      project.height,
      project.frames,
      activeLayerId,
      batchStartFrame,
      batchEndFrame,
      batchOp,
      { dx: batchDx, dy: batchDy, scale: batchScale }
    );
    commitFrames(nextFrames);
    showToastMsg(`Lote aplicado en F${batchStartFrame + 1}..F${batchEndFrame + 1}`);
  };

  const handleBakeSkyBg = () => {
    if (!skyBgSession) return;
    const el = bakeSkyBgSession(skyBgSession);
    const nextFrames = project.frames.map((frame, idx) =>
      idx === currentFrameIndex ? { ...frame, elements: [el, ...frame.elements] } : frame
    );
    commitFrames(nextFrames);
    setSkyBgSession(null);
    setSelectedTool('pencil');
    showToastMsg('Fondo generado en la capa actual');
  };

  const handleBakeDefringe = () => {
    if (!defringeSession) return;
    const baked = bakeDefringeSession(defringeSession);
    replaceActiveLayerElementsWithElement(baked, 'Halos limpiados');
    setDefringeSession(null);
    setSelectedTool('pencil');
  };

  const handleBlendLoopSeam = () => {
    if (project.frames.length < 3) {
      showToastMsg('Se necesitan al menos 3 fotogramas para mezclar el cierre');
      return;
    }
    const nextFrames = blendLastFramesIntoFirst(
      project.width,
      project.height,
      project.frames,
      activeLayerId,
      loopSeamConfig.blendCount
    );
    commitFrames(nextFrames);
    showToastMsg(`Últimos ${loopSeamConfig.blendCount}f suavizados hacia F1`);
  };

  const handleSelectToolUnified = (t: ToolType) => {
    if (
      isDrawingOnly &&
      (t === 'motion-path' ||
        t === 'auto-fill' ||
        t === 'camera' ||
        t === 'inbetween' ||
        t === 'frame-shift' ||
        t === 'arc-tracker' ||
        t === 'dope-sheet' ||
        t === 'keyframe-easing' ||
        t === 'frame-onion-custom' ||
        t === 'split-wipe-compare' ||
        t === 'camera-shake-fx' ||
        t === 'frame-pace-timer' ||
        t === 'batch-frame-edit' ||
        t === 'loop-seam-helper' ||
        t === 'morphing' ||
        t === 'breakdown-assistant' ||
        t === 'master-controllers')
    ) {
      showToastMsg('Esta herramienta solo está disponible en modo Animación 2D');
      return;
    }
    setOpenPopover('none');
    setToolDockHidden(false);
    setFloatingPasteId(null);
    if (t !== 'transform') setTransformSession(null);
    if (t !== 'rotate-3d-2d') setRotate3D2DSession(null);
    if (t !== 'mesh-warp') setMeshWarpSession(null);
    if (t !== 'body-motion') setBodyRig(null);
    if (t !== 'motion-path') setMotionPath(null);
    if (t !== 'trajectory-tracer') {
      setTrajectorySession(null);
      setTrajectoryActiveStroke(null);
      trajectoryDrawPtsRef.current = [];
    }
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
    if (t !== 'chroma-key') setChromaKeySession(null);
    if (t !== 'auto-rim-outline') setAutoOutlineSession(null);
    if (t !== 'palette-recolor') setRecolorSession(null);
    if (t !== 'squash-stretch') setSquashStretchSession(null);
    if (t !== 'halftone-shader') {
      setHalftoneSession(null);
      setHalftoneCursor(null);
    }
    if (t !== 'magic-vector-clean') setVectorCleanCursor(null);
    if (t !== 'frame-shift' && !shiftTracePinned) setShiftTraceSession(null);
    if (t !== 'arc-tracker' && !arcTrackerPinned) setArcTrackerSession(null);
    if (t !== 'frame-onion-custom' && !customGhostSession?.pinned) setCustomGhostSession(null);
    if (t !== 'split-wipe-compare') setSplitWipeSession(null);
    if (t !== 'smart-cutout-rect') setCutoutRectSession(null);
    if (t !== 'auto-shadow-drop') setGroundShadowSession(null);
    if (t !== 'motion-smear') setMotionSmearSession(null);
    if (t !== 'speech-sfx-stamp') setSfxCursor(null);
    if (t !== 'background-sky-gen') setSkyBgSession(null);
    if (t !== 'pixel-clean-defringe') setDefringeSession(null);
    if (t !== 'curve-deformer') setCurveDeformerSession(null);
    if (t !== 'envelope-deformer') setEnvelopeDeformerSession(null);
    if (t !== 'pencil-editor') setPencilEditorTarget(null);
    if (t !== 'mesh-scissor') {
      setBoneScissorMode(false);
      scissorCutRef.current = null;
      setScissorCutPreview(null);
    }

    if (t === 'transform') {
      activateTransformTool('uniform');
      return;
    }
    if (t === 'rotate-3d-2d') {
      activateRotate3D2DTool();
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
    if (t === 'trajectory-tracer') {
      activateTrajectoryTracerTool();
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
    if (t === 'ellipse-guide') {
      setEllipseGuide((prev) =>
        prev && prev.enabled ? prev : createDefaultEllipseGuide(project.width, project.height)
      );
      setSelectedTool('ellipse-guide');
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
    if (t === 'frame-shift') {
      setShiftTraceSession((prev) =>
        prev || createShiftTraceSession(currentFrameIndex, project.frames.length)
      );
      setSelectedTool('frame-shift');
      return;
    }
    if (t === 'arc-tracker') {
      setArcTrackerSession((prev) =>
        prev || createArcTrackerSession(project, activeLayerId)
      );
      setSelectedTool('arc-tracker');
      return;
    }
    if (t === 'keyframe-easing') {
      if (project.frames.length < 2) {
        showToastMsg('Crea al menos 2 fotogramas para usar Curva Easing');
        return;
      }
      setSelectedTool('keyframe-easing');
      return;
    }
    if (t === 'chroma-key') {
      const curEls = project.frames[currentFrameIndex]?.elements || [];
      if (!curEls.some((el) => el.layerId === activeLayerId)) {
        showToastMsg('La capa actual está vacía');
        return;
      }
      setChromaKeySession(
        createChromaKeySession(project.width, project.height, activeLayerId, curEls)
      );
      setSelectedTool('chroma-key');
      return;
    }
    if (t === 'auto-rim-outline') {
      const curEls = project.frames[currentFrameIndex]?.elements || [];
      if (!curEls.some((el) => el.layerId === activeLayerId)) {
        showToastMsg('Dibuja primero en la capa actual para generar contorno');
        return;
      }
      setAutoOutlineSession(
        createAutoOutlineSession(project.width, project.height, activeLayerId, curEls)
      );
      setSelectedTool('auto-rim-outline');
      return;
    }
    if (t === 'palette-recolor') {
      const curEls = project.frames[currentFrameIndex]?.elements || [];
      if (!curEls.some((el) => el.layerId === activeLayerId)) {
        showToastMsg('La capa actual está vacía');
        return;
      }
      setRecolorSession(
        createRecolorSession(project.width, project.height, activeLayerId, curEls, brushColor)
      );
      setSelectedTool('palette-recolor');
      return;
    }
    if (t === 'squash-stretch') {
      const curEls = project.frames[currentFrameIndex]?.elements || [];
      if (!curEls.some((el) => el.layerId === activeLayerId)) {
        showToastMsg('La capa actual está vacía');
        return;
      }
      setSquashStretchSession(
        createSquashStretchSession(project.width, project.height, activeLayerId, curEls)
      );
      setSelectedTool('squash-stretch');
      return;
    }
    if (t === 'halftone-shader') {
      const curEls = project.frames[currentFrameIndex]?.elements || [];
      setHalftoneSession(
        createHalftoneBrushSession(project.width, project.height, activeLayerId, curEls, brushColor)
      );
      setSelectedTool('halftone-shader');
      return;
    }
    if (t === 'frame-onion-custom') {
      setCustomGhostSession((prev) =>
        prev || createCustomGhostSession(currentFrameIndex, project.frames.length)
      );
      setSelectedTool('frame-onion-custom');
      return;
    }
    if (t === 'split-wipe-compare') {
      if (project.frames.length < 2) {
        showToastMsg('Crea al menos 2 fotogramas para comparar');
        return;
      }
      setSplitWipeSession(createSplitWipeSession(currentFrameIndex, project.frames.length));
      setSelectedTool('split-wipe-compare');
      return;
    }
    if (t === 'smart-cutout-rect') {
      const curEls = project.frames[currentFrameIndex]?.elements || [];
      if (!curEls.some((el) => el.layerId === activeLayerId)) {
        showToastMsg('La capa actual está vacía');
        return;
      }
      setCutoutRectSession(
        createCutoutRectSession(project.width, project.height, activeLayerId, curEls)
      );
      setSelectedTool('smart-cutout-rect');
      return;
    }
    if (t === 'auto-shadow-drop') {
      const curEls = project.frames[currentFrameIndex]?.elements || [];
      if (!curEls.some((el) => el.layerId === activeLayerId)) {
        showToastMsg('La capa actual está vacía');
        return;
      }
      setGroundShadowSession(
        createGroundShadowSession(project.width, project.height, activeLayerId, curEls)
      );
      setSelectedTool('auto-shadow-drop');
      return;
    }
    if (t === 'motion-smear') {
      const curEls = project.frames[currentFrameIndex]?.elements || [];
      if (!curEls.some((el) => el.layerId === activeLayerId)) {
        showToastMsg('La capa actual está vacía');
        return;
      }
      setSmearScopeMode('current');
      setSmearScopeCount(Math.min(3, Math.max(1, project.frames.length - currentFrameIndex)));
      setSmearCustomFrames([currentFrameIndex]);
      setSmearScopeOpen(false);
      setMotionSmearSession(
        createMotionSmearSession(project.width, project.height, activeLayerId, curEls)
      );
      setSelectedTool('motion-smear');
      return;
    }
    if (t === 'batch-frame-edit') {
      setBatchStartFrame(0);
      setBatchEndFrame(Math.max(0, project.frames.length - 1));
      setSelectedTool('batch-frame-edit');
      return;
    }
    if (t === 'speech-sfx-stamp') {
      setSfxCursor({ x: project.width / 2, y: project.height / 2 });
      setSelectedTool('speech-sfx-stamp');
      return;
    }
    if (t === 'background-sky-gen') {
      setSkyBgSession(createSkyBgSession(project.width, project.height, activeLayerId));
      setSelectedTool('background-sky-gen');
      return;
    }
    if (t === 'pixel-clean-defringe') {
      const curEls = project.frames[currentFrameIndex]?.elements || [];
      if (!curEls.some((el) => el.layerId === activeLayerId)) {
        showToastMsg('La capa actual está vacía');
        return;
      }
      setDefringeSession(
        createDefringeSession(project.width, project.height, activeLayerId, curEls)
      );
      setSelectedTool('pixel-clean-defringe');
      return;
    }
    if (t === 'loop-seam-helper') {
      setSelectedTool('loop-seam-helper');
      return;
    }
    if (t === 'pencil-editor') {
      const curEls = project.frames[currentFrameIndex]?.elements || [];
      const lastPath = [...curEls]
        .reverse()
        .find((el) => el.layerId === activeLayerId && el.type === 'path' && (el.points?.length || 0) >= 2);
      setPencilEditorTarget(
        lastPath ? { id: lastPath.id, nodeIndex: Math.floor((lastPath.points?.length || 2) / 2), mode: 'width' } : null
      );
      setSelectedTool('pencil-editor');
      return;
    }
    if (t === 'create-color-art') {
      setSelectedTool('create-color-art');
      return;
    }
    if (t === 'sublayer-art' || t === 'invisible-stroke' || t === 'close-gap' || t === 'paint-unpainted' || t === 'repaint' || t === 'vector-pencil' || t === 'dynamic-palettes') {
      if (t === 'paint-unpainted' || t === 'repaint') {
        setActiveSubLayer('color-art');
      }
      if (t === 'dynamic-palettes' && (!project.dynamicSwatches || project.dynamicSwatches.length === 0)) {
        const initId = `sw-${Date.now()}`;
        commitProjectChange({
          ...projectRef.current,
          dynamicSwatches: [{ id: initId, name: 'Color Base', color: brushColor }],
          updatedAt: Date.now(),
        });
        setActiveSwatchId(initId);
      }
      setSelectedTool(t);
      return;
    }
    if (t === 'symmetry-perspective-guides') {
      if (!perspectiveSession) {
        setPerspectiveSession(createDefaultPerspectiveSession(project.width, project.height));
      }
      setSelectedTool('symmetry-perspective-guides');
      return;
    }
    if (t === 'advanced-onion') {
      if (!onionSkin) setOnionSkin(true);
      setSelectedTool('advanced-onion');
      return;
    }
    if (t === 'morphing') {
      if (project.frames.length < 2) {
        showToastMsg('Crea al menos 2 fotogramas para usar Morphing');
        return;
      }
      const nextTarget =
        currentFrameIndex < project.frames.length - 1
          ? currentFrameIndex + 1
          : Math.max(0, currentFrameIndex - 1);
      setMorphTargetIdx(nextTarget);
      setSelectedTool('morphing');
      return;
    }
    if (t === 'curve-deformer') {
      const sess = createCurveDeformerSession(project, currentFrameIndex, activeLayerId, selection);
      if (!sess) {
        showToastMsg('Dibuja o selecciona algo primero en la capa actual');
        return;
      }
      setCurveDeformerSession(sess);
      setSelectedTool('curve-deformer');
      return;
    }
    if (t === 'envelope-deformer') {
      const sess = createEnvelopeDeformerSession(project, currentFrameIndex, activeLayerId, selection);
      if (!sess) {
        showToastMsg('Dibuja o selecciona algo primero en la capa actual');
        return;
      }
      setEnvelopeDeformerSession(sess);
      setSelectedTool('envelope-deformer');
      return;
    }
    if (t === 'breakdown-assistant') {
      if (project.frames.length < 2) {
        showToastMsg('Crea al menos 2 fotogramas para usar Breakdown Assistant');
        return;
      }
      const prevI = Math.max(0, currentFrameIndex - 1);
      const nextI = prevI === currentFrameIndex ? Math.min(project.frames.length - 1, currentFrameIndex + 1) : currentFrameIndex;
      setBreakdownPrevIdx(Math.min(prevI, nextI));
      setBreakdownNextIdx(Math.max(prevI, nextI));
      setSelectedTool('breakdown-assistant');
      return;
    }
    if (t === 'master-controllers') {
      if (project.frames.length < 2) {
        showToastMsg('Crea al menos 2 poses/fotogramas para interpolar con Master Controllers');
        return;
      }
      if (!project.masterControllers || project.masterControllers.length === 0) {
        commitProjectChange({
          ...projectRef.current,
          masterControllers: [
            {
              id: `mc-${Date.now()}`,
              name: 'Giro Cabeza / Pose',
              mode: '1d',
              frameIndices: [0, Math.min(project.frames.length - 1, 1)],
              valueX: 0.5,
              valueY: 0.5,
            },
          ],
          updatedAt: Date.now(),
        });
      }
      setSelectedTool('master-controllers');
      return;
    }
    if (t === 'node-view') {
      setSelectedTool('node-view');
      setNodeViewOpen(true);
      return;
    }
    if (t === 'node-cutter' || t === 'node-autopatch' || t === 'node-fx-pack') {
      const targetKind: CompositorNodeKind =
        t === 'node-cutter' ? 'cutter' : t === 'node-autopatch' ? 'auto-patch' : 'glow';
      if (!(project.compositorNodes || []).some((n) => n.kind === targetKind)) {
        handleAddCompositorPresetNode(targetKind);
      }
      setSelectedTool(t);
      setNodeViewOpen(true);
      return;
    }
    if (t === 'x-sheet') {
      setSelectedTool('x-sheet');
      setXSheetOpen(true);
      return;
    }
    if (t === 'drawing-sub') {
      setSelectedTool('drawing-sub');
      setDrawingSubOpen(true);
      return;
    }
    if (t === 'graph-editor') {
      setSelectedTool('graph-editor');
      setGraphEditorOpen(true);
      return;
    }
    if (t === 'asset-library') {
      setSelectedTool('asset-library');
      setAssetLibraryOpen(true);
      return;
    }
    if (t === 'render-passes') {
      setSelectedTool('render-passes');
      setRenderPassesOpen(true);
      return;
    }
    if (t === 'pegs') {
      setSelectedTool('pegs');
      setPegActiveHandle(null);
      pegActiveHandleRef.current = null;
      pegDragRef.current = null;
      return;
    }
    if (t === 'inverse-kinematics') {
      setSelectedTool('inverse-kinematics');
      setBoneScissorMode(false);
      setShowBoneMesh(true);
      if (bones.length > 0) {
        if (puppetMeshes.length === 0) {
          const captured = captureMultiLayerPuppetMeshes(
            project,
            currentFrameIndex,
            getEffectiveAnchoredLayerIds()
          );
          if (captured.length > 0) {
            setPuppetMeshes(captured);
            setPuppetMesh(captured[0]);
          } else if (!puppetMesh) {
            const single = captureLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
            if (single) {
              setPuppetMesh(single);
              setPuppetMeshes([single]);
            }
          }
        }
        setBoneMode('animate');
      } else {
        setBoneMode('place');
      }
      return;
    }
    if (
      t === 'lasso-fill' ||
      t === 'reference-layer' ||
      t === 'stabilizer' ||
      t === 'canvas-rotation-safe' ||
      t === 'mesh-liquify' ||
      t === 'audio-scrub' ||
      t === 'auto-lipsync'
    ) {
      setSelectedTool(t);
      if (t === 'auto-lipsync') {
        showToastMsg(`Lip-Sync automático generado para ${project.frames.length} fotogramas`);
      }
      return;
    }
    if (t === 'gyx-ai') {
      setGyxAiOpen(true);
      return;
    }
    if (t === 'smart-shape') {
      setSmartShapeEnabled((prev) => {
        const next = !prev;
        showToastMsg(
          next
            ? smartShapeSphereMode
              ? 'Forma Inteligente ON (Esfera 3D / Formas)'
              : 'Forma Inteligente ON (Figuras Geométricas)'
            : 'Forma Inteligente desactivada'
        );
        return next;
      });
      if (
        selectedTool !== 'pencil' &&
        selectedTool !== 'vector-pencil' &&
        selectedTool !== 'sublayer-art'
      ) {
        setSelectedTool('pencil');
      }
      return;
    }
    if (
      t === 'tool-mirror-draw-flip' ||
      t === 'tool-vertical-flip-layer' ||
      t === 'tool-center-layer-art' ||
      t === 'tool-fit-layer-canvas' ||
      t === 'tool-auto-ink-thicken' ||
      t === 'tool-auto-ink-thin' ||
      t === 'tool-smooth-all-strokes' ||
      t === 'tool-convert-to-colorart' ||
      t === 'tool-extract-silhouette' ||
      t === 'tool-random-palette-cycle' ||
      t === 'tool-simplify-vectors' ||
      t === 'tool-dashed-ink' ||
      t === 'tool-double-outline' ||
      t === 'tool-close-open-paths' ||
      t === 'tool-warm-tint-shift' ||
      t === 'tool-cool-tint-shift' ||
      t === 'tool-boost-saturation' ||
      t === 'tool-pastel-soften' ||
      t === 'tool-rotate-layer-90cw' ||
      t === 'tool-rotate-layer-90ccw' ||
      t === 'tool-split-line-color' ||
      t === 'tool-rasterize-layer' ||
      t === 'tool-clone-to-next-frame' ||
      t === 'tool-propagate-layer-all' ||
      t === 'tool-micro-jitter-frame' ||
      t === 'tool-cel-highlight-band' ||
      t === 'tool-chromatic-outline' ||
      t === 'tool-sketch-clean-merge' ||
      t === 'tool-halftone-shadow-auto' ||
      t === 'tool-perspective-extrude-2d' ||
      t === 'tool-auto-color-harmonize' ||
      t === 'tool-sketch-symmetry-bake'
    ) {
      const latest = projectRef.current;
      const curIdx = currentFrameIndexRef.current;
      const curFrame = latest.frames[curIdx];
      const targetLayer = latest.layers.find((l) => l.id === activeLayerId);
      if (!curFrame) return;
      if (targetLayer?.locked) {
        showToastMsg(`La capa "${targetLayer.name}" está bloqueada`);
        return;
      }
      const hasLayerArt = curFrame.elements.some((el) => el.layerId === activeLayerId);
      if (!hasLayerArt) {
        showToastMsg('La capa actual no tiene trazos en este fotograma');
        return;
      }

      if (t === 'tool-clone-to-next-frame') {
        if (latest.mode === 'drawing') {
          showToastMsg('Disponible en modo Animación 2D');
          return;
        }
        const now = Date.now();
        const clonedLayerEls = curFrame.elements
          .filter((el) => el.layerId === activeLayerId)
          .map((el, idx) => ({
            ...el,
            id: `clone-${now}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
            points: el.points ? el.points.map((p) => ({ ...p })) : undefined,
            pointWidths: el.pointWidths ? [...el.pointWidths] : undefined,
          }));
        const nextIdx = curIdx + 1;
        const nextFrames = [...latest.frames];
        if (nextIdx < nextFrames.length) {
          nextFrames[nextIdx] = {
            ...nextFrames[nextIdx],
            elements: [
              ...nextFrames[nextIdx].elements.filter((el) => el.layerId !== activeLayerId),
              ...clonedLayerEls,
            ],
          };
        } else {
          nextFrames.push({
            id: `frame-${now}`,
            elements: clonedLayerEls,
          });
        }
        commitProjectChange(
          { ...latest, frames: nextFrames, updatedAt: now },
          { frameIndex: nextIdx }
        );
        showToastMsg(`Capa clonada al fotograma F${nextIdx + 1}`);
        return;
      }

      if (t === 'tool-propagate-layer-all') {
        if (latest.frames.length < 2) {
          showToastMsg('Crea al menos 2 fotogramas para propagar la capa');
          return;
        }
        const now = Date.now();
        const srcLayerEls = curFrame.elements.filter((el) => el.layerId === activeLayerId);
        const nextFrames = latest.frames.map((frame, idx) => {
          if (idx === curIdx) return frame;
          const stamped = srcLayerEls.map((el, elIdx) => ({
            ...el,
            id: `prop-${now}-${idx}-${elIdx}-${Math.random().toString(36).slice(2, 5)}`,
            points: el.points ? el.points.map((p) => ({ ...p })) : undefined,
            pointWidths: el.pointWidths ? [...el.pointWidths] : undefined,
          }));
          return {
            ...frame,
            elements: [
              ...frame.elements.filter((el) => el.layerId !== activeLayerId),
              ...stamped,
            ],
          };
        });
        commitFrames(nextFrames);
        showToastMsg(`Capa propagada a los ${latest.frames.length} fotogramas`);
        return;
      }

      if (t === 'tool-extract-silhouette') {
        const silLayerId = `layer-sil-${Date.now().toString(36)}`;
        const silElements = createLayerSilhouetteElements(
          latest.width,
          latest.height,
          activeLayerId,
          silLayerId,
          curFrame.elements,
          brushColor
        );
        if (silElements.length === 0) {
          showToastMsg('No se pudo extraer silueta de la capa');
          return;
        }
        const activePos = Math.max(0, latest.layers.findIndex((l) => l.id === activeLayerId));
        const nextLayers = [...latest.layers];
        nextLayers.splice(activePos, 0, {
          id: silLayerId,
          name: `Silueta (${targetLayer?.name || 'Capa'})`,
          visible: true,
          opacity: 0.9,
        });
        const nextFrames = latest.frames.map((f, idx) =>
          idx === curIdx ? { ...f, elements: [...f.elements, ...silElements] } : f
        );
        commitProjectChange(
          { ...latest, layers: nextLayers, frames: nextFrames, updatedAt: Date.now() },
          { activeLayerId: silLayerId }
        );
        showToastMsg('Silueta de pose extraída en nueva capa');
        return;
      }

      let updatedElements = curFrame.elements;
      let toastMessage = '';
      if (t === 'tool-mirror-draw-flip') {
        updatedElements = flipLayerAroundBBox(latest.width, latest.height, activeLayerId, curFrame.elements, 'horizontal');
        toastMessage = 'Arte de capa volteado horizontalmente';
      } else if (t === 'tool-vertical-flip-layer') {
        updatedElements = flipLayerAroundBBox(latest.width, latest.height, activeLayerId, curFrame.elements, 'vertical');
        toastMessage = 'Arte de capa volteado verticalmente';
      } else if (t === 'tool-center-layer-art') {
        updatedElements = centerLayerArtOnCanvas(latest.width, latest.height, activeLayerId, curFrame.elements);
        toastMessage = 'Arte centrado en el lienzo';
      } else if (t === 'tool-fit-layer-canvas') {
        updatedElements = fitLayerArtToCanvas(latest.width, latest.height, activeLayerId, curFrame.elements);
        toastMessage = 'Arte ajustado proporcionalmente al lienzo';
      } else if (t === 'tool-auto-ink-thicken') {
        updatedElements = scaleLayerStrokeWidth(activeLayerId, curFrame.elements, 1.25);
        toastMessage = 'Grosor de tinta aumentado (+25%)';
      } else if (t === 'tool-auto-ink-thin') {
        updatedElements = scaleLayerStrokeWidth(activeLayerId, curFrame.elements, 0.8);
        toastMessage = 'Grosor de tinta afinado (-20%)';
      } else if (t === 'tool-smooth-all-strokes') {
        updatedElements = smoothAllLayerVectorStrokes(activeLayerId, curFrame.elements);
        toastMessage = 'Trazos vectoriales suavizados en la capa';
      } else if (t === 'tool-convert-to-colorart') {
        updatedElements = moveLayerElementsSubLayer(activeLayerId, curFrame.elements, 'color-art');
        setActiveSubLayer('color-art');
        toastMessage = 'Elementos enviados a subcapa Color Art';
      } else if (t === 'tool-random-palette-cycle') {
        updatedElements = cycleLayerPaletteHues(
          activeLayerId,
          curFrame.elements,
          latest.dynamicSwatches?.map((s) => s.color)
        );
        toastMessage = 'Colores de capa rotados en paleta';
      } else if (t === 'tool-simplify-vectors') {
        updatedElements = simplifyLayerVectorStrokes(activeLayerId, curFrame.elements);
        toastMessage = 'Vectores simplificados manteniendo la curva';
      } else if (t === 'tool-dashed-ink') {
        updatedElements = convertLayerStrokesToDashed(activeLayerId, curFrame.elements);
        toastMessage = 'Trazos convertidos a línea discontinua';
      } else if (t === 'tool-double-outline') {
        updatedElements = duplicateLayerDoubleOutline(latest.width, latest.height, activeLayerId, curFrame.elements);
        toastMessage = 'Doble contorno aplicado en la capa';
      } else if (t === 'tool-close-open-paths') {
        updatedElements = closeOpenVectorPathsOnLayer(activeLayerId, curFrame.elements);
        toastMessage = 'Extremos abiertos cerrados para relleno limpio';
      } else if (t === 'tool-warm-tint-shift') {
        updatedElements = shiftLayerColorTemperature(latest.width, latest.height, activeLayerId, curFrame.elements, 'warm');
        toastMessage = 'Tinte cálido (+15%) aplicado';
      } else if (t === 'tool-cool-tint-shift') {
        updatedElements = shiftLayerColorTemperature(latest.width, latest.height, activeLayerId, curFrame.elements, 'cool');
        toastMessage = 'Tinte frío (+15%) aplicado';
      } else if (t === 'tool-boost-saturation') {
        updatedElements = adjustLayerColorVibrance(latest.width, latest.height, activeLayerId, curFrame.elements, 'saturate');
        toastMessage = 'Saturación de color avivada';
      } else if (t === 'tool-pastel-soften') {
        updatedElements = adjustLayerColorVibrance(latest.width, latest.height, activeLayerId, curFrame.elements, 'pastel');
        toastMessage = 'Colores suavizados a paleta pastel';
      } else if (t === 'tool-rotate-layer-90cw') {
        updatedElements = rotateLayerArt90(latest.width, latest.height, activeLayerId, curFrame.elements, 'cw');
        toastMessage = 'Capa rotada 90° en sentido horario';
      } else if (t === 'tool-rotate-layer-90ccw') {
        updatedElements = rotateLayerArt90(latest.width, latest.height, activeLayerId, curFrame.elements, 'ccw');
        toastMessage = 'Capa rotada -90° en sentido antihorario';
      } else if (t === 'tool-split-line-color') {
        updatedElements = autoSplitLineAndColorSubLayers(activeLayerId, curFrame.elements);
        toastMessage = 'Trazos separados automáticamente entre Line Art y Color Art';
      } else if (t === 'tool-rasterize-layer') {
        updatedElements = rasterizeLayerToBitmap(latest.width, latest.height, activeLayerId, curFrame.elements);
        toastMessage = 'Capa rasterizada en mapa de bits nítido';
      } else if (t === 'tool-micro-jitter-frame') {
        updatedElements = applyMicroJitterToLayer(activeLayerId, curFrame.elements);
        toastMessage = 'Vibración orgánica añadida al trazado';
      } else if (t === 'tool-cel-highlight-band') {
        updatedElements = applyCelHighlightBandToLayer(latest.width, latest.height, activeLayerId, curFrame.elements, brushColor);
        toastMessage = 'Banda de brillo Cel Shading aplicada';
      } else if (t === 'tool-chromatic-outline') {
        updatedElements = applyChromaticOutlineToLayer(latest.width, latest.height, activeLayerId, curFrame.elements);
        toastMessage = 'Aura cromática RGB aplicada';
      } else if (t === 'tool-sketch-clean-merge') {
        updatedElements = cleanAndMergeSketchStrokes(activeLayerId, curFrame.elements);
        toastMessage = 'Bocetos limpiados a tinta nítida';
      } else if (t === 'tool-halftone-shadow-auto') {
        updatedElements = applyHalftoneShadowToLayer(latest.width, latest.height, activeLayerId, curFrame.elements, brushColor);
        toastMessage = 'Sombra de semitonos manga generada';
      } else if (t === 'tool-perspective-extrude-2d') {
        updatedElements = applyPerspectiveExtrude2DToLayer(latest.width, latest.height, activeLayerId, curFrame.elements, brushColor);
        toastMessage = 'Extrusión sólida 2.5D generada';
      } else if (t === 'tool-auto-color-harmonize') {
        updatedElements = harmonizeLayerColorsToAnchor(activeLayerId, curFrame.elements, brushColor);
        toastMessage = 'Paleta de la capa armonizada';
      } else if (t === 'tool-sketch-symmetry-bake') {
        updatedElements = bakeVerticalSymmetryOnLayer(latest.width, latest.height, activeLayerId, curFrame.elements);
        toastMessage = 'Simetría horizontal completada en la capa';
      }

      const nextFrames = latest.frames.map((f, idx) =>
        idx === curIdx ? { ...f, elements: updatedElements } : f
      );
      commitFrames(nextFrames);
      setBitmapTick((bt) => bt + 1);
      showToastMsg(toastMessage);
      return;
    }
    if (t === 'multiplane-3d') {
      if (!project.multiplaneCamera?.enabled) {
        handleUpdateMultiplaneCamera({ enabled: true });
      }
      setSelectedTool('multiplane-3d');
      return;
    }
    setSelectedTool(t);
    if (t === 'bone-puppet' || t === 'bone-deformer') {
      const savedRig = projectRef.current.frames[currentFrameIndexRef.current]?.rigBones;
      setBoneMode(savedRig && savedRig.length > 0 ? 'animate' : 'place');
      setBoneScissorMode(false);
      setShowBoneMesh(true);
    } else if (t === 'mesh-scissor') {
      setBoneScissorMode(true);
      setShowBoneMesh(true);
    }
    if (t === 'camera' && !project.cameraEnabled) {
      commitProjectChange({
        ...projectRef.current,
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
    const clamped = Math.max(1, Math.min(1500, Math.round(newSize)));
    if (selectedTool === 'eraser') {
      setEraserSize(clamped);
    } else {
      setBrushSize(clamped);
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

    if (e.pointerType === 'touch') {
      if (count === 1 && !touchTapRef.current) {
        const origins = new Map<number, { x: number; y: number }>();
        origins.set(e.pointerId, { x: e.clientX, y: e.clientY });
        touchTapRef.current = {
          maxPointers: 1,
          startTime: performance.now(),
          maxMove: 0,
          origins,
        };
      } else if (touchTapRef.current) {
        touchTapRef.current.maxPointers = Math.max(touchTapRef.current.maxPointers, count);
        touchTapRef.current.origins.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
    }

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
      trajectoryDrawPtsRef.current = [];
      setTrajectoryActiveStroke(null);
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

    if (e.pointerType === 'touch' && studioSettings.palmRejection) {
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

    if (selectedTool === 'rotate-3d-2d') {
      if (!rotate3D2DSession) {
        activateRotate3D2DTool();
        return;
      }
      rotate3DDragRef.current = {
        startScreen: { x: e.clientX, y: e.clientY },
        startPitch: rotate3D2DSession.pitchDeg,
        startYaw: rotate3D2DSession.yawDeg,
        startRoll: rotate3D2DSession.rollDeg,
      };
      return;
    }

    // Move Object Tool interaction (Mover Objeto + Rotar)
    if (selectedTool === 'move-object') {
      const currLayerEls = (project.frames[currentFrameIndex]?.elements || []).filter(
        (el) => el.layerId === activeLayerId
      );
      const bounds = computeLayerElementsBounds(project.width, project.height, currLayerEls) || {
        x: project.width * 0.25,
        y: project.height * 0.25,
        width: project.width * 0.5,
        height: project.height * 0.5,
      };
      const lt = getActiveLayerLiveTransform();
      const evalT = evaluateLayerLiveTransform(lt, liveTimeSecRef.current);
      const cx = project.width / 2 + evalT.offsetX;
      const cy = project.height / 2 + evalT.offsetY;
      const stalk = Math.max(28, project.width / 22);
      const relY = bounds.y - project.height / 2;
      const topReach = Math.min(-40, Math.min(relY, -bounds.height / 2));
      const localY = topReach * evalT.scale - stalk;
      const rad = (evalT.rotation * Math.PI) / 180;
      const rotHandle = { x: cx - localY * Math.sin(rad), y: cy + localY * Math.cos(rad) };
      const hitRadius = Math.max(28, 44 / (baseScale * zoom));

      if (Math.hypot(rotHandle.x - pt.x, rotHandle.y - pt.y) <= hitRadius) {
        moveObjectHandleRef.current = 'rotate';
        setMoveObjectHandle('rotate');
      } else {
        moveObjectHandleRef.current = 'move';
        setMoveObjectHandle('move');
      }
      moveObjectLastPtRef.current = pt;
      return;
    }

    // Transform Tool interaction
    if (selectedTool === 'transform') {
      if (!transformSession) {
        activateTransformTool('uniform');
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

    // Trajectory Tracer Tool interaction (draw freehand shape next to detected object)
    if (selectedTool === 'trajectory-tracer') {
      if (!trajectorySession) {
        activateTrajectoryTracerTool();
        return;
      }
      isDrawingRef.current = true;
      trajectoryDrawPtsRef.current = [pt];
      setTrajectoryActiveStroke([pt]);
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

    // Hierarchical Layer Pegs interaction
    if (selectedTool === 'pegs') {
      const currFrame = project.frames[currentFrameIndex];
      const currEls = currFrame?.elements || [];
      const framePegPoses = currFrame?.pegPoses;
      const hitRadius = Math.max(26, 40 / (baseScale * zoom));

      const activeInfo = getLayerWorldPegInfo(
        activeLayerId,
        project.layers,
        currEls,
        project.width,
        project.height,
        framePegPoses
      );

      let targetLayerId = activeLayerId;
      let dragMode: 'move' | 'rotate' | 'pivot' | null = null;

      if (Math.hypot(activeInfo.rotHandleWorld.x - pt.x, activeInfo.rotHandleWorld.y - pt.y) <= hitRadius) {
        dragMode = 'rotate';
      } else if (Math.hypot(activeInfo.worldPivot.x - pt.x, activeInfo.worldPivot.y - pt.y) <= hitRadius) {
        dragMode = 'pivot';
      } else {
        // Allow tapping another visible layer's pivot dot to switch layers quickly
        for (const layer of project.layers) {
          if (!layer.visible || layer.id === activeLayerId) continue;
          const otherInfo = getLayerWorldPegInfo(
            layer.id,
            project.layers,
            currEls,
            project.width,
            project.height,
            framePegPoses
          );
          if (Math.hypot(otherInfo.worldPivot.x - pt.x, otherInfo.worldPivot.y - pt.y) <= hitRadius * 0.85) {
            targetLayerId = layer.id;
            setActiveLayerId(layer.id);
            activeLayerIdRef.current = layer.id;
            dragMode = pegMode === 'pivot' ? 'pivot' : 'move';
            break;
          }
        }
        if (!dragMode) {
          dragMode = pegMode === 'pivot' ? 'pivot' : 'move';
        }
      }

      const targetLayer = project.layers.find((l) => l.id === targetLayerId);
      if (!targetLayer) return;
      if (targetLayer.locked) {
        showToastMsg(`La capa "${targetLayer.name}" está bloqueada`);
        return;
      }

      const targetInfo =
        targetLayerId === activeLayerId
          ? activeInfo
          : getLayerWorldPegInfo(
              targetLayerId,
              project.layers,
              currEls,
              project.width,
              project.height,
              framePegPoses
            );
      const eff = getEffectiveLayerPeg(targetLayer, framePegPoses);

      pegDragRef.current = {
        layerId: targetLayerId,
        mode: dragMode,
        startPt: pt,
        initEff: eff,
        initPivot: targetInfo.localPivot,
        invParentMatrix: invertAffine2D(targetInfo.parentMatrix),
        invWorldMatrix: invertAffine2D(targetInfo.matrix),
        worldPivot: targetInfo.worldPivot,
        startAngleRad: Math.atan2(pt.y - targetInfo.worldPivot.y, pt.x - targetInfo.worldPivot.x),
      };
      pegActiveHandleRef.current = dragMode;
      setPegActiveHandle(dragMode);
      return;
    }

    // Bone Puppet / Bone Deformer / Inverse Kinematics / Mesh Scissor interaction
    if (
      selectedTool === 'bone-puppet' ||
      selectedTool === 'bone-deformer' ||
      selectedTool === 'inverse-kinematics' ||
      selectedTool === 'mesh-scissor'
    ) {
      if (selectedTool === 'mesh-scissor' || boneScissorMode) {
        const line = { start: { x: pt.x, y: pt.y }, end: { x: pt.x, y: pt.y } };
        scissorCutRef.current = line;
        setScissorCutPreview(line);
        return;
      }

      const hitRadius = Math.max(24, 34 / (baseScale * zoom));
      const hit = bones.find((b) => Math.hypot(b.x - pt.x, b.y - pt.y) <= hitRadius);

      if (boneMode === 'animate') {
        if (hit) {
          setSelectedBoneId(hit.id);
          draggingBoneIdRef.current = hit.id;
        }
        return;
      }

      // Place mode: grab existing node or create new node anchored to nearest node (supports cross-layer anchoring)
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
          layerId: activeLayerId,
        };
        const nextBones = [...bones, newNode];
        setBones(nextBones);
        setSelectedBoneId(newNode.id);

        const nextAnchored = Array.from(new Set([...anchoredRigLayerIds, activeLayerId]));
        setAnchoredRigLayerIds(nextAnchored);

        const exactMesh = captureExactLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
        if (exactMesh) {
          setPuppetMeshes((prev) => [
            ...prev.filter((m) => m.layerId !== activeLayerId),
            exactMesh,
          ]);
          if (!puppetMesh) setPuppetMesh(exactMesh);
        } else if (!puppetMesh) {
          const captured = captureLayerPuppetMesh(project, currentFrameIndex, activeLayerId);
          if (captured) {
            setPuppetMesh(captured);
            setPuppetMeshes((prev) =>
              prev.some((m) => m.layerId === captured.layerId) ? prev : [...prev, captured]
            );
          }
        }

        persistCurrentFrameRig(nextBones, nextAnchored, { bakePose: false });

        if (nearest && nearest.layerId && nearest.layerId !== activeLayerId) {
          const prevName = project.layers.find((l) => l.id === nearest.layerId)?.name || 'Capa anterior';
          const curName = project.layers.find((l) => l.id === activeLayerId)?.name || 'Capa actual';
          showToastMsg(`Material de "${curName}" anclado con "${prevName}" (${nextAnchored.length} capas)`);
        }
      }
      return;
    }

    // Curve Deformer interaction
    if (selectedTool === 'curve-deformer') {
      if (!curveDeformerSession) return;
      const hitRadius = Math.max(24, 38 / (baseScale * zoom));
      let bestIdx = -1;
      let bestD = hitRadius;
      curveDeformerSession.handles.forEach((hPt, idx) => {
        const d = Math.hypot(hPt.x - pt.x, hPt.y - pt.y);
        if (d <= bestD) {
          bestD = d;
          bestIdx = idx;
        }
      });
      if (bestIdx >= 0) {
        activeCurveHandleRef.current = bestIdx;
        setActiveCurveHandle(bestIdx);
      }
      return;
    }

    // Envelope Deformer interaction
    if (selectedTool === 'envelope-deformer') {
      if (!envelopeDeformerSession) return;
      const hitRadius = Math.max(24, 38 / (baseScale * zoom));
      let bestIdx = -1;
      let bestD = hitRadius;
      envelopeDeformerSession.nodes.forEach((nPt, idx) => {
        const d = Math.hypot(nPt.x - pt.x, nPt.y - pt.y);
        if (d <= bestD) {
          bestD = d;
          bestIdx = idx;
        }
      });
      if (bestIdx >= 0) {
        activeEnvelopeHandleRef.current = bestIdx;
        setActiveEnvelopeHandle(bestIdx);
      }
      return;
    }

    // Multiplane 3D Camera Pan
    if (selectedTool === 'multiplane-3d') {
      multiplaneDragLastRef.current = pt;
      return;
    }

    // Pencil Editor interaction
    if (selectedTool === 'pencil-editor') {
      const frame = project.frames[currentFrameIndex];
      if (!frame) return;
      const hitRadius = Math.max(28, 42 / (baseScale * zoom));
      const found = findClosestPathElement(frame.elements, activeLayerId, pt, hitRadius);
      if (found) {
        const mode = pencilEditorTarget?.mode || 'width';
        const widths = found.element.pointWidths;
        const baseW =
          widths && widths[found.nodeIndex] !== undefined
            ? widths[found.nodeIndex]
            : found.element.strokeWidth || 6;
        setPencilEditorTarget({ id: found.element.id, nodeIndex: found.nodeIndex, mode });
        pencilEditorDragRef.current = { startY: pt.y, startWidth: baseW, moved: false };
      }
      return;
    }

    if (selectedTool === 'eyedropper') {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        eyedropperDraggingRef.current = true;
        const loupe = sampleEyedropperLoupe(
          ctx,
          project.width,
          project.height,
          pt.x,
          pt.y,
          e.clientX,
          e.clientY,
          brushColor
        );
        setEyedropperLoupe(loupe);
      }
      return;
    }

    const layer = project.layers.find((l) => l.id === activeLayerId);
    if (layer && !layer.visible) {
      showToastMsg('La capa actual está oculta');
      return;
    }
    if (
      layer &&
      layer.locked &&
      !['hand', 'eyedropper', 'wand', 'lasso', 'marquee', 'ruler', 'ellipse-guide', 'camera'].includes(selectedTool)
    ) {
      showToastMsg('La capa actual está bloqueada');
      return;
    }

    if (selectedTool === 'fill') {
      const sess = createLiveFillSession(
        project,
        currentFrameIndex,
        activeLayerId,
        pt.x,
        pt.y,
        e.clientX,
        brushColor,
        brushOpacity,
        fillTolerance,
        fillDilation
      );
      if (sess) {
        liveFillSessionRef.current = sess;
        setLiveFillTolerance(fillTolerance);
        setPreviewShape(sess.previewElement);
        return;
      }
      const fillEl = performFloodFill(
        project,
        currentFrameIndex,
        activeLayerId,
        pt.x,
        pt.y,
        brushColor,
        brushOpacity,
        fillTolerance,
        fillDilation
      );
      if (fillEl) {
        appendElementsToActiveLayer([{ ...fillEl, subLayer: activeSubLayer }]);
      }
      return;
    }

    if (selectedTool === 'paint-unpainted' || selectedTool === 'repaint') {
      const res = performSmartPaintMode(
        project,
        currentFrameIndex,
        activeLayerId,
        activeSubLayer,
        pt.x,
        pt.y,
        brushColor,
        brushOpacity,
        selectedTool,
        activeSwatchId
      );
      if (res.element) {
        appendElementsToActiveLayer([res.element]);
      } else if (res.reason) {
        showToastMsg(res.reason);
      }
      return;
    }

    if (selectedTool === 'close-gap') {
      isDrawingRef.current = true;
      closeGapStartRef.current = pt;
      setPreviewShape({
        id: '__preview_gap__',
        layerId: activeLayerId,
        type: 'line',
        x: pt.x,
        y: pt.y,
        endX: pt.x,
        endY: pt.y,
        fill: 'transparent',
        stroke: '#38bdf8',
        strokeWidth: 2,
        opacity: 0.9,
        subLayer: activeSubLayer,
        isInvisibleStroke: true,
      });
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

    if (selectedTool === 'lasso-fill' || selectedTool === 'mirror-lasso-fill') {
      drawPointsRef.current = [pt];
      setLassoFillPreview({
        points: [pt],
        color: brushColor,
        opacity: brushOpacity,
        layerId: activeLayerId,
      });
      return;
    }

    if (selectedTool === 'magic-eraser-color') {
      isDrawingRef.current = false;
      const maskEl = performMagicColorErase(
        project,
        currentFrameIndex,
        activeLayerId,
        pt.x,
        pt.y,
        42
      );
      if (maskEl) {
        appendElementsToActiveLayer([maskEl]);
        showToastMsg('Color contiguo borrado');
      } else {
        showToastMsg('No hay color pintado bajo ese punto');
      }
      return;
    }

    if (selectedTool === 'pixel-mosaic-brush') {
      const gx = Math.floor(pt.x / mosaicCellSize);
      const gy = Math.floor(pt.y / mosaicCellSize);
      const key = `${gx},${gy}`;
      mosaicCellsSetRef.current = new Set([key]);
      const initCell: MosaicCell = {
        gx,
        gy,
        color: pickMosaicCellColor(brushColor, gx, gy),
      };
      mosaicCellsRef.current = [initCell];
      setMosaicPreviewCells([initCell]);
      return;
    }

    if (selectedTool === 'spatter-mask-sprayer') {
      const sess = createSpatterSpraySession(
        project.width,
        project.height,
        activeLayerId,
        activeSubLayer
      );
      if (sess) {
        spatterSessionRef.current = sess;
        stepSpatterSpray(sess, pt, brushSize, brushColor, brushOpacity);
        spatterLastUrlRef.current = performance.now();
        setSpatterPreviewUrl(sess.canvas.toDataURL('image/png'));
      }
      return;
    }

    if (
      selectedTool === 'shape-triangle-tool' ||
      selectedTool === 'shape-arrow-tool' ||
      selectedTool === 'shape-speech-cloud'
    ) {
      const sPt = snapPtIfGrid(pt);
      shapeStartRef.current = sPt;
      const kind =
        selectedTool === 'shape-triangle-tool'
          ? 'triangle'
          : selectedTool === 'shape-arrow-tool'
          ? 'arrow'
          : 'cloud';
      setShapeDragPreview({ kind, start: sPt, end: sPt });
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

    if (
      selectedTool === 'symmetry' ||
      (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'symmetry')
    ) {
      const hitRadius = Math.max(20, 32 / (baseScale * zoom));
      if (Math.hypot(pt.x - symmetryAxis.x, pt.y - symmetryAxis.y) <= hitRadius) {
        draggingSymmetryCenterRef.current = true;
        return;
      }
      const symStartPt =
        ellipseGuide?.enabled && ellipseGuide.snapEnabled
          ? snapPointToEllipseGuide(pt, ellipseGuide)
          : pt;
      isDrawingRef.current = true;
      smoothPointRef.current = symStartPt;
      drawPointsRef.current = [symStartPt];
      const initSymW = symmetryEraser ? eraserSize : brushSize;
      smoothWidthRef.current = initSymW;
      drawPointWidthsRef.current = [initSymW];
      setActiveStroke({
        points: [symStartPt],
        pointWidths: [initSymW],
        color: brushColor,
        secondaryColor:
          !symmetryEraser && brushStyle === 'filled-outline-tube' ? tubeInnerColor : undefined,
        width: initSymW,
        opacity: brushOpacity,
        brushStyle,
        taperStart,
        taperEnd,
        isEraser: symmetryEraser,
        layerId: activeLayerId,
      });
      return;
    }

    if (
      selectedTool === 'perspective-grid' ||
      (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'perspective')
    ) {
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
      smoothWidthRef.current = brushSize;
      drawPointWidthsRef.current = [brushSize];
      setActiveStroke({
        points: [pt],
        pointWidths: [brushSize],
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

    if (selectedTool === 'ellipse-guide') {
      isDrawingRef.current = false;
      const guide = ellipseGuide || createDefaultEllipseGuide(project.width, project.height);
      const hitRadius = Math.max(26, 42 / (baseScale * zoom));
      const hit = hitTestEllipseGuideHandle(pt, guide, hitRadius);
      if (hit === 'move') {
        ellipseDragLastRef.current = pt;
        setEllipseGuide({ ...guide, enabled: true, activeHandle: 'move' });
      } else if (hit) {
        setEllipseGuide({ ...guide, enabled: true, activeHandle: hit });
      } else {
        ellipseDragLastRef.current = pt;
        setEllipseGuide({ ...guide, enabled: true, cx: pt.x, cy: pt.y, activeHandle: 'move' });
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

    if (selectedTool === 'frame-shift' && shiftTraceSession) {
      isDrawingRef.current = true;
      shiftDragLastRef.current = pt;
      return;
    }

    if (selectedTool === 'arc-tracker' && arcTrackerSession) {
      isDrawingRef.current = false;
      if (arcTrackerSession.mode === 'manual') {
        setArcTrackerSession((prev) =>
          prev ? { ...prev, manualPoints: [...prev.manualPoints, pt] } : null
        );
      }
      return;
    }

    if (selectedTool === 'dope-sheet' || selectedTool === 'keyframe-easing' || selectedTool === 'auto-rim-outline') {
      isDrawingRef.current = false;
      return;
    }

    if (selectedTool === 'magic-vector-clean') {
      isDrawingRef.current = true;
      setVectorCleanCursor(pt);
      const curFrame = project.frames[currentFrameIndex];
      if (curFrame) {
        const res = cleanLayerVectorElements(
          curFrame.elements,
          activeLayerId,
          vectorCleanEps,
          vectorCleanSmooth,
          vectorCleanTaper,
          { pt, radius: vectorCleanRadius }
        );
        if (res.cleanedCount > 0) {
          commitFrames(
            project.frames.map((f, idx) =>
              idx === currentFrameIndex ? { ...f, elements: res.elements } : f
            )
          );
        }
      }
      return;
    }

    if (selectedTool === 'chroma-key' && chromaKeySession) {
      isDrawingRef.current = false;
      if (pickChromaColorFromCanvas(chromaKeySession, pt)) {
        setChromaKeyTick((t) => t + 1);
        showToastMsg('Color clave seleccionado');
      }
      return;
    }

    if (selectedTool === 'palette-recolor' && recolorSession) {
      isDrawingRef.current = false;
      if (pickRecolorSourceAtPoint(recolorSession, pt)) {
        setRecolorTick((t) => t + 1);
        showToastMsg(`Color origen: ${recolorSession.sourceHex}`);
      }
      return;
    }

    if (selectedTool === 'squash-stretch' && squashStretchSession) {
      isDrawingRef.current = true;
      squashDragStartRef.current = { pt, startAmount: squashStretchSession.amount };
      return;
    }

    if (selectedTool === 'halftone-shader' && halftoneSession) {
      isDrawingRef.current = true;
      halftoneLastPtRef.current = pt;
      stepHalftoneBrushStroke(halftoneSession, pt, pt, halftoneEraser);
      setHalftoneCursor(pt);
      setHalftoneTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'split-wipe-compare' && splitWipeSession) {
      isDrawingRef.current = true;
      splitWipeDraggingRef.current = true;
      splitWipeSession.splitRatio = Math.max(0.05, Math.min(0.95, pt.x / project.width));
      setSplitWipeTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'smart-cutout-rect' && cutoutRectSession) {
      isDrawingRef.current = true;
      cutoutStartRef.current = pt;
      cutoutRectSession.rect = { x: pt.x, y: pt.y, width: 2, height: 2 };
      renderCutoutRectPreview(cutoutRectSession);
      setCutoutRectTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'motion-smear' && motionSmearSession) {
      isDrawingRef.current = true;
      smearDraggingRef.current = true;
      const cx = project.width / 2;
      const cy = project.height / 2;
      motionSmearSession.angleDeg = Math.round((Math.atan2(pt.y - cy, pt.x - cx) * 180) / Math.PI);
      motionSmearSession.length = Math.max(
        10,
        Math.min(160, Math.round(Math.hypot(pt.x - cx, pt.y - cy) * 0.65))
      );
      renderMotionSmearPreview(motionSmearSession);
      setMotionSmearTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'speech-sfx-stamp') {
      isDrawingRef.current = false;
      setSfxCursor(pt);
      const stamped = bakeSfxStampElement(
        project.width,
        project.height,
        activeLayerId,
        pt.x,
        pt.y,
        sfxConfig
      );
      appendElementsToActiveLayer([stamped]);
      showToastMsg(`Onomatopeya "${sfxConfig.text}" estampada`);
      return;
    }

    if (selectedTool === 'kaleidoscope-draw') {
      const hitDist = Math.hypot(pt.x - kaleidoscopeCenter.x, pt.y - kaleidoscopeCenter.y);
      if (hitDist <= 28 / Math.max(0.25, zoom)) {
        draggingKaleidoCenterRef.current = true;
        return;
      }
    }

    if (selectedTool === 'radial-focus-ruler') {
      const hitDist = Math.hypot(pt.x - radialFocusPoint.x, pt.y - radialFocusPoint.y);
      if (hitDist <= 28 / Math.max(0.25, zoom)) {
        draggingRadialFocusRef.current = true;
        return;
      }
    }

    if (
      selectedTool === 'pencil' ||
      selectedTool === 'vector-pencil' ||
      selectedTool === 'invisible-stroke' ||
      selectedTool === 'sublayer-art' ||
      selectedTool === 'eraser' ||
      selectedTool === 'kaleidoscope-draw' ||
      selectedTool === 'parallel-hatch-ruler' ||
      selectedTool === 'radial-focus-ruler' ||
      selectedTool === 'gradient-stroke-pen' ||
      selectedTool === 'ribbon-parallel-3'
    ) {
      const isEr = selectedTool === 'eraser';
      const isInv = selectedTool === 'invisible-stroke';
      let startPt = !isEr ? snapPtIfGrid(pt) : pt;
      if (ellipseGuide?.enabled && ellipseGuide.snapEnabled) {
        startPt = snapPointToEllipseGuide(startPt, ellipseGuide);
      }
      if (selectedTool === 'parallel-hatch-ruler') {
        parallelOriginRef.current = startPt;
      } else if (selectedTool === 'radial-focus-ruler') {
        radialOriginRef.current = startPt;
      }

      if (
        !isEr &&
        !isInv &&
        (selectedTool === 'pencil' || selectedTool === 'sublayer-art') &&
        brushStyle === 'wet-mixer-brush'
      ) {
        const wetSess = createWetMixerSession(
          project,
          currentFrameIndex,
          activeLayerId,
          startPt,
          brushColor,
          activeToolSize
        );
        if (wetSess) {
          wetMixerSessionRef.current = wetSess;
          wetMixerLastPtRef.current = startPt;
          setWetMixerTick((t) => t + 1);
          setPointerCircle({
            screenX: e.clientX - vpRect.left,
            screenY: e.clientY - vpRect.top,
            rawX: e.clientX - vpRect.left,
            rawY: e.clientY - vpRect.top,
            visible: true,
          });
          return;
        }
      }

      const initW = isInv ? 2 : activeToolSize;
      smoothPointRef.current = startPt;
      drawPointsRef.current = [startPt];
      smoothWidthRef.current = initW;
      drawPointWidthsRef.current = [initW];
      setActiveStroke({
        points: [startPt],
        pointWidths: [initW],
        color: isInv ? '#94a3b8' : brushColor,
        secondaryColor:
          !isEr && !isInv && brushStyle === 'filled-outline-tube' ? tubeInnerColor : undefined,
        width: initW,
        opacity: isInv ? 0.9 : brushOpacity,
        brushStyle:
          selectedTool === 'vector-pencil'
            ? 'gpen'
            : selectedTool === 'gradient-stroke-pen' || selectedTool === 'ribbon-parallel-3'
            ? 'anime-lineart'
            : brushStyle,
        taperStart: selectedTool === 'vector-pencil' ? 0.85 : taperStart,
        taperEnd: selectedTool === 'vector-pencil' ? 0.85 : taperEnd,
        isEraser: isEr,
        layerId: activeLayerId,
      });

      setPointerCircle({
        screenX: e.clientX - vpRect.left,
        screenY: e.clientY - vpRect.top,
        rawX: e.clientX - vpRect.left,
        rawY: e.clientY - vpRect.top,
        visible: true,
      });
    } else if (
      selectedTool === 'line' ||
      selectedTool === 'rect' ||
      selectedTool === 'circle' ||
      selectedTool === 'star'
    ) {
      shapeStartRef.current = snapPtIfGrid(pt);
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const vpRect = viewportRef.current?.getBoundingClientRect();

    if (
      vpRect &&
      activePointersRef.current.size === 0 &&
      (selectedTool === 'pencil' ||
        selectedTool === 'vector-pencil' ||
        selectedTool === 'invisible-stroke' ||
        selectedTool === 'sublayer-art' ||
        selectedTool === 'eraser') &&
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

    if (e.pointerType === 'touch' && touchTapRef.current) {
      const origin = touchTapRef.current.origins.get(e.pointerId);
      if (origin) {
        const distMove = Math.hypot(e.clientX - origin.x, e.clientY - origin.y);
        if (distMove > touchTapRef.current.maxMove) {
          touchTapRef.current.maxMove = distMove;
        }
      }
    }

    if (activePointersRef.current.size === 2 && gestureRef.current?.active) {
      const pts = Array.from(activePointersRef.current.values());
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const dist = Math.hypot(dx, dy) || 1;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

      const g = gestureRef.current;
      const nextZoom = clampZoom(g.startZoom * (dist / g.startDist));
      let nextRot = g.startRotation;
      if (!studioSettings.lockCanvasRotation) {
        const deltaAngle = normalizeAngleDelta(angle - g.startAngle);
        nextRot = normalizeAngleDelta(g.startRotation + deltaAngle);
        for (const snap of [0, 90, -90, 180, -180]) {
          if (Math.abs(nextRot - snap) < 2.2) {
            nextRot = snap === -180 ? 180 : snap;
            break;
          }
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

    if (e.pointerType === 'touch' && studioSettings.palmRejection) {
      return;
    }

    if (selectedTool === 'rotate-3d-2d' && rotate3DDragRef.current && rotate3D2DSession) {
      const d = rotate3DDragRef.current;
      const dx = e.clientX - d.startScreen.x;
      const dy = e.clientY - d.startScreen.y;
      if (e.shiftKey) {
        let nextRoll = d.startRoll + dx * 0.55;
        while (nextRoll > 180) nextRoll -= 360;
        while (nextRoll < -180) nextRoll += 360;
        setRotate3D2DSession((prev) => (prev ? { ...prev, rollDeg: Math.round(nextRoll) } : null));
      } else {
        let nextYaw = d.startYaw + dx * 0.55;
        while (nextYaw > 180) nextYaw -= 360;
        while (nextYaw < -180) nextYaw += 360;
        const nextPitch = Math.max(-85, Math.min(85, d.startPitch - dy * 0.45));
        setRotate3D2DSession((prev) =>
          prev ? { ...prev, yawDeg: Math.round(nextYaw), pitchDeg: Math.round(nextPitch) } : null
        );
      }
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

    if (selectedTool === 'eyedropper' && eyedropperDraggingRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        const loupe = sampleEyedropperLoupe(
          ctx,
          project.width,
          project.height,
          pt.x,
          pt.y,
          e.clientX,
          e.clientY,
          brushColor
        );
        setEyedropperLoupe(loupe);
      }
      return;
    }

    if (selectedTool === 'fill' && liveFillSessionRef.current) {
      const sess = liveFillSessionRef.current;
      const deltaX = e.clientX - sess.startClientX;
      const nextTol = Math.max(4, Math.min(125, Math.round(sess.baseTolerance + deltaX * 0.45)));
      if (Math.abs(nextTol - sess.tolerance) >= 2) {
        sess.tolerance = nextTol;
        setLiveFillTolerance(nextTol);
        const previewEl = runFloodFillFromBuffer(
          sess.srcData,
          sess.width,
          sess.height,
          activeLayerId,
          sess.startX,
          sess.startY,
          sess.fillHex,
          sess.opacity,
          nextTol,
          sess.dilation
        );
        sess.previewElement = previewEl;
        setPreviewShape(previewEl);
      }
      return;
    }

    if (selectedTool === 'move-object' && moveObjectHandleRef.current) {
      const lastPt = moveObjectLastPtRef.current || pt;
      moveObjectLastPtRef.current = pt;

      if (moveObjectHandleRef.current === 'move') {
        const dx = pt.x - lastPt.x;
        const dy = pt.y - lastPt.y;
        updateActiveLayerLiveTransform((curr) => ({
          ...curr,
          offsetX: Math.round((curr.offsetX + dx) * 10) / 10,
          offsetY: Math.round((curr.offsetY + dy) * 10) / 10,
        }));
      } else if (moveObjectHandleRef.current === 'rotate') {
        const currLayerEls = (project.frames[currentFrameIndex]?.elements || []).filter(
          (el) => el.layerId === activeLayerId
        );
        const bounds = computeLayerElementsBounds(project.width, project.height, currLayerEls) || {
          x: project.width * 0.25,
          y: project.height * 0.25,
          width: project.width * 0.5,
          height: project.height * 0.5,
        };
        const lt = getActiveLayerLiveTransform();
        const evalT = evaluateLayerLiveTransform(lt, liveTimeSecRef.current);
        const cx = project.width / 2 + evalT.offsetX;
        const cy = project.height / 2 + evalT.offsetY;
        const a0 = Math.atan2(lastPt.y - cy, lastPt.x - cx);
        const a1 = Math.atan2(pt.y - cy, pt.x - cx);
        let dDeg = ((a1 - a0) * 180) / Math.PI;
        if (dDeg > 180) dDeg -= 360;
        if (dDeg < -180) dDeg += 360;
        updateActiveLayerLiveTransform((curr) => {
          let nextRot = (curr.rotation || 0) + dDeg;
          while (nextRot > 180) nextRot -= 360;
          while (nextRot < -180) nextRot += 360;
          return { ...curr, rotation: Math.round(nextRot * 10) / 10 };
        });
      }
      return;
    }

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
          if (prev.mode === 'uniform') {
            return {
              ...prev,
              corners: scaleQuadUniformFromCorner(prev.corners, handle, pt),
            };
          }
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

    if (selectedTool === 'trajectory-tracer' && trajectorySession && isDrawingRef.current) {
      const pts = trajectoryDrawPtsRef.current;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 3) {
        const nextPts = [...pts, pt];
        trajectoryDrawPtsRef.current = nextPts;
        setTrajectoryActiveStroke(nextPts);
      }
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

    if (selectedTool === 'pegs' && pegDragRef.current) {
      const d = pegDragRef.current;
      if (d.mode === 'move') {
        const dx = pt.x - d.startPt.x;
        const dy = pt.y - d.startPt.y;
        const ldx = d.invParentMatrix[0] * dx + d.invParentMatrix[2] * dy;
        const ldy = d.invParentMatrix[1] * dx + d.invParentMatrix[3] * dy;
        updateActiveLayerPegPose(
          () => ({
            offsetX: Math.round((d.initEff.offsetX + ldx) * 10) / 10,
            offsetY: Math.round((d.initEff.offsetY + ldy) * 10) / 10,
          }),
          false,
          d.layerId
        );
      } else if (d.mode === 'rotate') {
        const ang = Math.atan2(pt.y - d.worldPivot.y, pt.x - d.worldPivot.x);
        let dDeg = ((ang - d.startAngleRad) * 180) / Math.PI;
        while (dDeg > 180) dDeg -= 360;
        while (dDeg < -180) dDeg += 360;
        let nextRot = d.initEff.rotation + dDeg;
        while (nextRot > 180) nextRot -= 360;
        while (nextRot < -180) nextRot += 360;
        updateActiveLayerPegPose(
          () => ({
            rotation: Math.round(nextRot * 10) / 10,
          }),
          false,
          d.layerId
        );
      } else if (d.mode === 'pivot') {
        const newPiv = applyAffine2DPoint(d.invWorldMatrix, pt.x, pt.y);
        const mLocalInit = makeLocalPegMatrix(d.initEff, d.initPivot);
        const currInParent = applyAffine2DPoint(mLocalInit, newPiv.x, newPiv.y);
        const newOffsetX = currInParent.x - newPiv.x;
        const newOffsetY = currInParent.y - newPiv.y;
        updateActiveLayerPegPose(
          () => ({
            pivotX: Math.round(newPiv.x * 10) / 10,
            pivotY: Math.round(newPiv.y * 10) / 10,
            offsetX: Math.round(newOffsetX * 10) / 10,
            offsetY: Math.round(newOffsetY * 10) / 10,
          }),
          false,
          d.layerId
        );
      }
      return;
    }

    if (
      (selectedTool === 'bone-puppet' ||
        selectedTool === 'bone-deformer' ||
        selectedTool === 'inverse-kinematics' ||
        selectedTool === 'mesh-scissor') &&
      scissorCutRef.current
    ) {
      const nextLine = { start: scissorCutRef.current.start, end: { x: pt.x, y: pt.y } };
      scissorCutRef.current = nextLine;
      setScissorCutPreview(nextLine);
      return;
    }

    if (
      (selectedTool === 'bone-puppet' ||
        selectedTool === 'bone-deformer' ||
        selectedTool === 'inverse-kinematics') &&
      draggingBoneIdRef.current
    ) {
      const targetId = draggingBoneIdRef.current;
      if (boneMode === 'animate' && boneChainMode) {
        const solved = solveChainInertiaDrag(
          bonesRef.current,
          targetId,
          pt.x,
          pt.y,
          chainConfigRef.current,
          bonePhysicsMemRef.current
        );
        bonesRef.current = solved;
        setBones(solved);
        startBoneInertiaSettle(targetId);
      } else if (selectedTool === 'inverse-kinematics' && boneMode === 'animate') {
        setBones((prev) => solveBoneIK(prev, targetId, pt.x, pt.y, ikPinRoot));
      } else {
        setBones((prev) =>
          prev.map((b) =>
            b.id === targetId
              ? boneMode === 'place'
                ? { ...b, restX: pt.x, restY: pt.y, x: pt.x, y: pt.y }
                : { ...b, x: pt.x, y: pt.y }
              : b
          )
        );
      }
      return;
    }

    if (
      selectedTool === 'curve-deformer' &&
      curveDeformerSession &&
      activeCurveHandleRef.current !== null
    ) {
      const idx = activeCurveHandleRef.current;
      setCurveDeformerSession((prev) =>
        prev
          ? {
              ...prev,
              handles: prev.handles.map((h, i) => (i === idx ? pt : h)) as [
                Point,
                Point,
                Point,
                Point
              ],
            }
          : null
      );
      return;
    }

    if (
      selectedTool === 'envelope-deformer' &&
      envelopeDeformerSession &&
      activeEnvelopeHandleRef.current !== null
    ) {
      const idx = activeEnvelopeHandleRef.current;
      setEnvelopeDeformerSession((prev) =>
        prev
          ? {
              ...prev,
              nodes: prev.nodes.map((n, i) => (i === idx ? pt : n)),
            }
          : null
      );
      return;
    }

    if (selectedTool === 'multiplane-3d' && multiplaneDragLastRef.current) {
      const dx = pt.x - multiplaneDragLastRef.current.x;
      const dy = pt.y - multiplaneDragLastRef.current.y;
      multiplaneDragLastRef.current = pt;
      const cam = projectRef.current.multiplaneCamera || {
        enabled: true,
        camX: 0,
        camY: 0,
        camZ: 0,
        focalLength: 1000,
        dofBlur: 0,
      };
      handleUpdateMultiplaneCamera(
        { camX: Math.round(cam.camX - dx), camY: Math.round(cam.camY - dy) },
        false
      );
      return;
    }

    if (
      selectedTool === 'pencil-editor' &&
      pencilEditorTarget &&
      pencilEditorTarget.nodeIndex !== null &&
      pencilEditorDragRef.current
    ) {
      const drag = pencilEditorDragRef.current;
      drag.moved = true;
      const nIdx = pencilEditorTarget.nodeIndex;
      const latest = projectRef.current;
      const frame = latest.frames[currentFrameIndex];
      if (!frame) return;
      const nextFrames = latest.frames.map((f, idx) => {
        if (idx !== currentFrameIndex) return f;
        return {
          ...f,
          elements: f.elements.map((el) => {
            if (el.id !== pencilEditorTarget.id) return el;
            if (pencilEditorTarget.mode === 'move') {
              return movePencilCenterlineNode(el, nIdx, pt, 2);
            }
            const nextW = Math.max(1, Math.min(72, drag.startWidth + (drag.startY - pt.y) * 0.25));
            return applyLocalPencilWidth(el, nIdx, nextW, 4);
          }),
        };
      });
      const updated = { ...latest, frames: nextFrames, updatedAt: Date.now() };
      projectRef.current = updated;
      onUpdateProject(updated);
      return;
    }

    if (selectedTool === 'close-gap' && closeGapStartRef.current) {
      const s = closeGapStartRef.current;
      setPreviewShape({
        id: '__preview_gap__',
        layerId: activeLayerId,
        type: 'line',
        x: s.x,
        y: s.y,
        endX: pt.x,
        endY: pt.y,
        fill: 'transparent',
        stroke: '#38bdf8',
        strokeWidth: 2,
        opacity: 0.9,
        subLayer: activeSubLayer,
        isInvisibleStroke: true,
      });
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

    if (
      (selectedTool === 'perspective-grid' ||
        (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'perspective')) &&
      perspectiveSession?.activeHandle
    ) {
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

    if (selectedTool === 'ellipse-guide' && ellipseGuide?.activeHandle) {
      const h = ellipseGuide.activeHandle;
      if (h === 'move') {
        const last = ellipseDragLastRef.current || pt;
        const dx = pt.x - last.x;
        const dy = pt.y - last.y;
        ellipseDragLastRef.current = pt;
        setEllipseGuide((prev) =>
          prev
            ? {
                ...prev,
                cx: Math.max(0, Math.min(project.width, prev.cx + dx)),
                cy: Math.max(0, Math.min(project.height, prev.cy + dy)),
              }
            : null
        );
      } else if (h === 'rx') {
        setEllipseGuide((prev) =>
          prev
            ? { ...prev, rx: Math.max(18, Math.round(Math.hypot(pt.x - prev.cx, pt.y - prev.cy))) }
            : null
        );
      } else if (h === 'ry') {
        setEllipseGuide((prev) =>
          prev
            ? { ...prev, ry: Math.max(18, Math.round(Math.hypot(pt.x - prev.cx, pt.y - prev.cy))) }
            : null
        );
      } else if (h === 'rotate') {
        setEllipseGuide((prev) => {
          if (!prev) return null;
          const deg = Math.round(((Math.atan2(pt.x - prev.cx, -(pt.y - prev.cy)) * 180) / Math.PI) * 10) / 10;
          return { ...prev, rotationDeg: deg };
        });
      }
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

    if (selectedTool === 'frame-shift' && shiftDragLastRef.current && shiftTraceSession) {
      const dx = pt.x - shiftDragLastRef.current.x;
      const dy = pt.y - shiftDragLastRef.current.y;
      shiftDragLastRef.current = pt;
      setShiftTraceSession((prev) =>
        prev ? { ...prev, offsetX: prev.offsetX + dx, offsetY: prev.offsetY + dy } : null
      );
      return;
    }

    if (selectedTool === 'magic-vector-clean') {
      setVectorCleanCursor(pt);
      const curFrame = project.frames[currentFrameIndex];
      if (curFrame) {
        const res = cleanLayerVectorElements(
          curFrame.elements,
          activeLayerId,
          vectorCleanEps,
          vectorCleanSmooth,
          vectorCleanTaper,
          { pt, radius: vectorCleanRadius }
        );
        if (res.cleanedCount > 0) {
          commitFrames(
            project.frames.map((f, idx) =>
              idx === currentFrameIndex ? { ...f, elements: res.elements } : f
            )
          );
        }
      }
      return;
    }

    if (selectedTool === 'squash-stretch' && squashDragStartRef.current && squashStretchSession) {
      const dy = squashDragStartRef.current.pt.y - pt.y;
      const denom = Math.max(80, squashStretchSession.bounds.height * 0.7);
      const deltaAmt = dy / denom;
      squashStretchSession.amount = Math.max(
        -0.55,
        Math.min(0.75, squashDragStartRef.current.startAmount + deltaAmt)
      );
      renderSquashStretchPreview(squashStretchSession);
      setSquashStretchTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'halftone-shader' && halftoneSession) {
      const prevPt = halftoneLastPtRef.current || pt;
      stepHalftoneBrushStroke(halftoneSession, prevPt, pt, halftoneEraser);
      halftoneLastPtRef.current = pt;
      setHalftoneCursor(pt);
      setHalftoneTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'split-wipe-compare' && splitWipeDraggingRef.current && splitWipeSession) {
      splitWipeSession.splitRatio = Math.max(0.05, Math.min(0.95, pt.x / project.width));
      setSplitWipeTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'smart-cutout-rect' && cutoutStartRef.current && cutoutRectSession) {
      const s = cutoutStartRef.current;
      cutoutRectSession.rect = {
        x: Math.min(s.x, pt.x),
        y: Math.min(s.y, pt.y),
        width: Math.max(4, Math.abs(pt.x - s.x)),
        height: Math.max(4, Math.abs(pt.y - s.y)),
      };
      renderCutoutRectPreview(cutoutRectSession);
      setCutoutRectTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'motion-smear' && smearDraggingRef.current && motionSmearSession) {
      const cx = project.width / 2;
      const cy = project.height / 2;
      motionSmearSession.angleDeg = Math.round((Math.atan2(pt.y - cy, pt.x - cx) * 180) / Math.PI);
      motionSmearSession.length = Math.max(
        10,
        Math.min(160, Math.round(Math.hypot(pt.x - cx, pt.y - cy) * 0.65))
      );
      renderMotionSmearPreview(motionSmearSession);
      setMotionSmearTick((t) => t + 1);
      return;
    }

    if (selectedTool === 'speech-sfx-stamp') {
      setSfxCursor(pt);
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

    if (selectedTool === 'lasso-fill' || selectedTool === 'mirror-lasso-fill') {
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

    if (selectedTool === 'pixel-mosaic-brush') {
      const gx = Math.floor(pt.x / mosaicCellSize);
      const gy = Math.floor(pt.y / mosaicCellSize);
      const key = `${gx},${gy}`;
      if (!mosaicCellsSetRef.current.has(key)) {
        mosaicCellsSetRef.current.add(key);
        const cell: MosaicCell = {
          gx,
          gy,
          color: pickMosaicCellColor(brushColor, gx, gy),
        };
        const next = [...mosaicCellsRef.current, cell];
        mosaicCellsRef.current = next;
        setMosaicPreviewCells(next);
      }
      return;
    }

    if (selectedTool === 'spatter-mask-sprayer' && spatterSessionRef.current) {
      stepSpatterSpray(spatterSessionRef.current, pt, brushSize, brushColor, brushOpacity);
      const now = performance.now();
      if (now - spatterLastUrlRef.current > 36) {
        spatterLastUrlRef.current = now;
        setSpatterPreviewUrl(spatterSessionRef.current.canvas.toDataURL('image/png'));
      }
      return;
    }

    if (
      (selectedTool === 'shape-triangle-tool' ||
        selectedTool === 'shape-arrow-tool' ||
        selectedTool === 'shape-speech-cloud') &&
      shapeStartRef.current
    ) {
      const sPt = snapPtIfGrid(pt);
      setShapeDragPreview({
        kind:
          selectedTool === 'shape-triangle-tool'
            ? 'triangle'
            : selectedTool === 'shape-arrow-tool'
            ? 'arrow'
            : 'cloud',
        start: shapeStartRef.current,
        end: sPt,
      });
      return;
    }

    if (selectedTool === 'kaleidoscope-draw' && draggingKaleidoCenterRef.current) {
      setKaleidoscopeCenter({
        x: Math.max(0, Math.min(project.width, pt.x)),
        y: Math.max(0, Math.min(project.height, pt.y)),
      });
      return;
    }

    if (selectedTool === 'radial-focus-ruler' && draggingRadialFocusRef.current) {
      setRadialFocusPoint({
        x: Math.max(0, Math.min(project.width, pt.x)),
        y: Math.max(0, Math.min(project.height, pt.y)),
      });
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

    if (
      (selectedTool === 'symmetry' ||
        (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'symmetry')) &&
      draggingSymmetryCenterRef.current
    ) {
      setSymmetryAxis({
        x: Math.max(0, Math.min(project.width, pt.x)),
        y: Math.max(0, Math.min(project.height, pt.y)),
      });
      return;
    }

    if (
      selectedTool === 'pencil' ||
      selectedTool === 'vector-pencil' ||
      selectedTool === 'invisible-stroke' ||
      selectedTool === 'sublayer-art' ||
      selectedTool === 'eraser' ||
      selectedTool === 'symmetry' ||
      selectedTool === 'perspective-grid' ||
      selectedTool === 'symmetry-perspective-guides' ||
      selectedTool === 'kaleidoscope-draw' ||
      selectedTool === 'parallel-hatch-ruler' ||
      selectedTool === 'radial-focus-ruler' ||
      selectedTool === 'gradient-stroke-pen' ||
      selectedTool === 'ribbon-parallel-3'
    ) {
      const isEr = selectedTool === 'eraser';
      const basePt = !isEr ? snapPtIfGrid(pt) : pt;
      let nextPt = basePt;
      const perspOn =
        selectedTool === 'perspective-grid' ||
        (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'perspective');
      if (ellipseGuide?.enabled && ellipseGuide.snapEnabled) {
        nextPt = snapPointToEllipseGuide(pt, ellipseGuide);
      } else if (
        perspOn &&
        perspectiveSession &&
        perspectiveSnapOriginRef.current
      ) {
        nextPt = snapPointToPerspective(
          perspectiveSnapOriginRef.current,
          pt,
          perspectiveSession
        );
      } else if (
        selectedTool === 'parallel-hatch-ruler' &&
        parallelOriginRef.current
      ) {
        nextPt = snapPointToParallelAngle(
          parallelOriginRef.current,
          pt,
          parallelHatchAngle
        );
      } else if (
        selectedTool === 'radial-focus-ruler' &&
        radialOriginRef.current
      ) {
        nextPt = snapPointToRadialFocus(
          radialOriginRef.current,
          pt,
          radialFocusPoint
        );
      } else if (stabilizer > 0 && smoothPointRef.current) {
        const distStep = Math.hypot(basePt.x - smoothPointRef.current.x, basePt.y - smoothPointRef.current.y);
        const velBoost = studioSettings.velocityDynamics ? Math.min(0.32, distStep / 95) : 0;
        const alpha = Math.min(0.95, 1 - stabilizer / 11.4 + velBoost);
        nextPt = {
          x: smoothPointRef.current.x + (basePt.x - smoothPointRef.current.x) * alpha,
          y: smoothPointRef.current.y + (basePt.y - smoothPointRef.current.y) * alpha,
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

      if (
        !isEr &&
        (selectedTool === 'pencil' || selectedTool === 'sublayer-art') &&
        brushStyle === 'wet-mixer-brush' &&
        wetMixerSessionRef.current
      ) {
        const prevPt = wetMixerLastPtRef.current || nextPt;
        stepWetMixerStroke(wetMixerSessionRef.current, prevPt, nextPt);
        wetMixerLastPtRef.current = nextPt;
        setWetMixerTick((t) => t + 1);
        return;
      }

      const pts = drawPointsRef.current;
      const last = pts[pts.length - 1];
      const spacingMin = Math.max(0.5, studioSettings.brushSpacing);
      const stepDist = last ? Math.hypot(nextPt.x - last.x, nextPt.y - last.y) : 0;
      if (!last || stepDist >= spacingMin) {
        const nextPts = [...pts, nextPt];
        drawPointsRef.current = nextPts;
        const baseW = selectedTool === 'invisible-stroke' ? 2 : activeToolSize;
        let targetW = baseW;
        if (e.pointerType === 'pen' && e.pressure > 0 && studioSettings.pressureSensitivity > 0) {
          targetW = Math.max(
            0.6,
            baseW *
              (1 -
                studioSettings.pressureSensitivity * 0.55 +
                studioSettings.pressureSensitivity * 1.05 * e.pressure)
          );
        } else if (
          studioSettings.velocityDynamics &&
          !isEr &&
          selectedTool !== 'invisible-stroke' &&
          last
        ) {
          const speedRatio = Math.min(1, stepDist / Math.max(18, baseW * 2.2 + 12));
          const velFactor = Math.max(0.56, Math.min(1.14, 1.12 - speedRatio * 0.52));
          targetW = Math.max(0.7, baseW * velFactor);
        }
        const damp = Math.min(0.84, 0.64 + stabilizer * 0.018);
        smoothWidthRef.current = smoothWidthRef.current * damp + targetW * (1 - damp);
        const nextWidths = [...drawPointWidthsRef.current, smoothWidthRef.current];
        drawPointWidthsRef.current = nextWidths;
        setActiveStroke((prev) =>
          prev
            ? {
                ...prev,
                points: nextPts,
                pointWidths: nextWidths,
                width: baseW,
              }
            : null
        );
      }
    } else if (shapeStartRef.current) {
      const start = shapeStartRef.current;
      const sPt = snapPtIfGrid(pt);
      const id = '__preview_shape__';
      if (selectedTool === 'rect') {
        setPreviewShape({
          id,
          layerId: activeLayerId,
          type: 'rect',
          x: Math.min(start.x, sPt.x),
          y: Math.min(start.y, sPt.y),
          width: Math.abs(sPt.x - start.x),
          height: Math.abs(sPt.y - start.y),
          fill: 'transparent',
          stroke: brushColor,
          strokeWidth: brushSize,
          opacity: brushOpacity,
        });
      } else if (selectedTool === 'circle') {
        const radius = Math.hypot(sPt.x - start.x, sPt.y - start.y);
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
          endX: sPt.x,
          endY: sPt.y,
          fill: 'transparent',
          stroke: brushColor,
          strokeWidth: brushSize,
          opacity: brushOpacity,
        });
      } else if (selectedTool === 'star') {
        const radius = Math.max(18, Math.hypot(sPt.x - start.x, sPt.y - start.y));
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
    if (e.pointerType === 'touch' && touchTapRef.current && activePointersRef.current.size === 0) {
      const tap = touchTapRef.current;
      touchTapRef.current = null;
      const elapsed = performance.now() - tap.startTime;
      if (elapsed < 280 && tap.maxMove < 14) {
        if (tap.maxPointers === 2 && studioSettings.twoFingerUndo) {
          handleUndo();
          showToastMsg('Deshacer (2 dedos)');
        } else if (tap.maxPointers >= 3 && studioSettings.threeFingerRedo) {
          handleRedo();
          showToastMsg('Rehacer (3 dedos)');
        }
      }
    }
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

    if (selectedTool === 'eyedropper' && eyedropperDraggingRef.current) {
      eyedropperDraggingRef.current = false;
      const picked = eyedropperLoupe?.hex;
      setEyedropperLoupe(null);
      if (picked) {
        setBrushColor(picked);
        setSelectedTool('pencil');
        showToastMsg(`Color tomado: ${picked.toUpperCase()}`);
      }
      return;
    }

    if (selectedTool === 'fill' && liveFillSessionRef.current) {
      const sess = liveFillSessionRef.current;
      liveFillSessionRef.current = null;
      setLiveFillTolerance(null);
      setPreviewShape(null);
      if (sess.previewElement) {
        appendElementsToActiveLayer([{ ...sess.previewElement, subLayer: activeSubLayer }]);
      }
      return;
    }

    if (selectedTool === 'rotate-3d-2d') {
      rotate3DDragRef.current = null;
      return;
    }

    if (selectedTool === 'move-object') {
      const hadHandle = moveObjectHandleRef.current !== null;
      moveObjectHandleRef.current = null;
      moveObjectLastPtRef.current = null;
      setMoveObjectHandle(null);
      if (hadHandle) {
        commitLiveStateSnapshot();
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

    if (selectedTool === 'trajectory-tracer') {
      isDrawingRef.current = false;
      const pts = trajectoryDrawPtsRef.current;
      trajectoryDrawPtsRef.current = [];
      setTrajectoryActiveStroke(null);
      if (pts.length >= 2 && trajectorySession) {
        let len = 0;
        for (let i = 1; i < pts.length; i++) {
          len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        }
        if (len >= 16) {
          const updated = applyStrokeToTrajectorySession(trajectorySession, pts);
          setTrajectorySession(updated);
          showToastMsg(`Forma "${updated.detectedShapeLabel}" detectada → trayectoria adquirida`);
        } else {
          showToastMsg('Trazo demasiado corto: dibuja una forma más larga al lado del objeto');
        }
      }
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

    if (selectedTool === 'pegs') {
      const hadPegDrag = pegDragRef.current !== null;
      pegDragRef.current = null;
      pegActiveHandleRef.current = null;
      setPegActiveHandle(null);
      if (hadPegDrag) {
        commitLiveStateSnapshot();
      }
      return;
    }

    if (
      selectedTool === 'bone-puppet' ||
      selectedTool === 'bone-deformer' ||
      selectedTool === 'inverse-kinematics' ||
      selectedTool === 'mesh-scissor'
    ) {
      if (scissorCutRef.current) {
        const cut = scissorCutRef.current;
        scissorCutRef.current = null;
        setScissorCutPreview(null);
        const didSplit = handleApplyScissorCut(cut.start, cut.end);
        if (didSplit && selectedTool !== 'mesh-scissor') {
          setBoneScissorMode(false);
        }
        return;
      }

      const draggedId = draggingBoneIdRef.current;
      draggingBoneIdRef.current = null;
      if (draggedId && bonesRef.current.length > 0) {
        const effLayerIds = getEffectiveAnchoredLayerIds(
          bonesRef.current,
          anchoredRigLayerIdsRef.current
        );
        persistCurrentFrameRig(bonesRef.current, effLayerIds, { bakePose: false });
        if (boneModeRef.current === 'animate' && boneChainMode && bonesRef.current.length > 1) {
          startBoneInertiaSettle(null);
        }
      }
      return;
    }

    if (selectedTool === 'curve-deformer') {
      activeCurveHandleRef.current = null;
      setActiveCurveHandle(null);
      return;
    }

    if (selectedTool === 'envelope-deformer') {
      activeEnvelopeHandleRef.current = null;
      setActiveEnvelopeHandle(null);
      return;
    }

    if (selectedTool === 'multiplane-3d') {
      if (multiplaneDragLastRef.current) {
        multiplaneDragLastRef.current = null;
        commitLiveStateSnapshot();
      }
      return;
    }

    if (selectedTool === 'pencil-editor') {
      if (pencilEditorDragRef.current?.moved) {
        commitLiveStateSnapshot();
      }
      pencilEditorDragRef.current = null;
      return;
    }

    if (floatingPasteId && pasteDragLastRef.current) {
      pasteDragLastRef.current = null;
      commitLiveStateSnapshot();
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

    if (
      (selectedTool === 'symmetry' ||
        (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'symmetry')) &&
      draggingSymmetryCenterRef.current
    ) {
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

    if (
      (selectedTool === 'perspective-grid' ||
        (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'perspective')) &&
      perspectiveSession?.activeHandle
    ) {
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

    if (selectedTool === 'ellipse-guide') {
      ellipseDragLastRef.current = null;
      setEllipseGuide((prev) => (prev ? { ...prev, activeHandle: null } : null));
      return;
    }

    if (wetMixerSessionRef.current) {
      isDrawingRef.current = false;
      const sess = wetMixerSessionRef.current;
      wetMixerSessionRef.current = null;
      wetMixerLastPtRef.current = null;
      smoothPointRef.current = null;
      setWetMixerTick((t) => t + 1);
      const baked = bakeWetMixerSession(sess, activeLayerId, brushOpacity);
      if (baked) {
        appendElementsToActiveLayer([{ ...baked, subLayer: activeSubLayer }]);
      }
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
        appendElementsToActiveLayer(els);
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
          appendElementsToActiveLayer([baked]);
        }
      }
      return;
    }

    if (selectedTool === 'scatter') {
      if (scatterSession) {
        const baked = bakeScatterSession(scatterSession);
        setScatterSession(null);
        appendElementsToActiveLayer([baked]);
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

    if (selectedTool === 'frame-shift') {
      shiftDragLastRef.current = null;
      return;
    }

    if (selectedTool === 'magic-vector-clean') {
      setVectorCleanCursor(null);
      return;
    }

    if (selectedTool === 'squash-stretch') {
      squashDragStartRef.current = null;
      return;
    }

    if (selectedTool === 'halftone-shader') {
      halftoneLastPtRef.current = null;
      return;
    }

    if (selectedTool === 'split-wipe-compare') {
      splitWipeDraggingRef.current = false;
      return;
    }

    if (selectedTool === 'smart-cutout-rect') {
      cutoutStartRef.current = null;
      return;
    }

    if (selectedTool === 'motion-smear') {
      smearDraggingRef.current = false;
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

    if (selectedTool === 'lasso-fill' || selectedTool === 'mirror-lasso-fill') {
      const poly = drawPointsRef.current;
      drawPointsRef.current = [];
      setLassoFillPreview(null);
      if (poly.length > 2) {
        const baseId = `lfill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const outEls: CanvasElement[] = [
          {
            id: baseId,
            layerId: activeLayerId,
            type: 'lasso-fill',
            x: 0,
            y: 0,
            points: poly,
            fill: brushColor,
            stroke: 'transparent',
            strokeWidth: 0,
            opacity: brushOpacity,
            subLayer: activeSubLayer,
          },
        ];
        if (selectedTool === 'mirror-lasso-fill') {
          const mirrors = computeMirrorLassoPolygons(
            poly,
            project.width / 2,
            project.height / 2,
            mirrorLassoMode
          );
          mirrors.forEach((mPoly, idx) => {
            outEls.push({
              id: `${baseId}-m-${idx}`,
              layerId: activeLayerId,
              type: 'lasso-fill',
              x: 0,
              y: 0,
              points: mPoly,
              fill: brushColor,
              stroke: 'transparent',
              strokeWidth: 0,
              opacity: brushOpacity,
              subLayer: activeSubLayer,
            });
          });
        }
        appendElementsToActiveLayer(outEls);
      }
      return;
    }

    if (selectedTool === 'pixel-mosaic-brush') {
      const cells = mosaicCellsRef.current;
      mosaicCellsRef.current = [];
      mosaicCellsSetRef.current.clear();
      setMosaicPreviewCells([]);
      const mosaicEl = bakePixelMosaicElement(
        cells,
        mosaicCellSize,
        project.width,
        project.height,
        activeLayerId,
        activeSubLayer,
        brushOpacity
      );
      if (mosaicEl) appendElementsToActiveLayer([mosaicEl]);
      return;
    }

    if (selectedTool === 'spatter-mask-sprayer') {
      const sess = spatterSessionRef.current;
      spatterSessionRef.current = null;
      setSpatterPreviewUrl(null);
      if (sess) {
        const spatterEl = bakeSpatterSpray(sess);
        if (spatterEl) appendElementsToActiveLayer([spatterEl]);
      }
      return;
    }

    if (
      selectedTool === 'shape-triangle-tool' ||
      selectedTool === 'shape-arrow-tool' ||
      selectedTool === 'shape-speech-cloud'
    ) {
      const start = shapeStartRef.current;
      const preview = shapeDragPreview;
      shapeStartRef.current = null;
      setShapeDragPreview(null);
      if (start && preview && Math.hypot(preview.end.x - start.x, preview.end.y - start.y) > 8) {
        if (preview.kind === 'triangle') {
          appendElementsToActiveLayer([
            buildTriangleShapeElement(
              start,
              preview.end,
              activeLayerId,
              activeSubLayer,
              brushColor,
              brushSize,
              brushOpacity,
              brushStyle
            ),
          ]);
        } else if (preview.kind === 'arrow') {
          appendElementsToActiveLayer(
            buildVectorArrowElements(
              start,
              preview.end,
              activeLayerId,
              activeSubLayer,
              brushColor,
              brushSize,
              brushOpacity,
              brushStyle
            )
          );
        } else {
          appendElementsToActiveLayer([
            buildSpeechCloudElement(
              start,
              preview.end,
              activeLayerId,
              activeSubLayer,
              brushColor,
              brushSize,
              brushOpacity,
              brushStyle
            ),
          ]);
        }
      }
      return;
    }

    if (selectedTool === 'kaleidoscope-draw' && draggingKaleidoCenterRef.current) {
      draggingKaleidoCenterRef.current = false;
      return;
    }

    if (selectedTool === 'radial-focus-ruler' && draggingRadialFocusRef.current) {
      draggingRadialFocusRef.current = false;
      return;
    }

    let newEl: CanvasElement | null = null;
    const extraElements: CanvasElement[] = [];
    const id = `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (selectedTool === 'close-gap') {
      const start = closeGapStartRef.current;
      closeGapStartRef.current = null;
      if (previewShape && start && Math.hypot((previewShape.endX || start.x) - start.x, (previewShape.endY || start.y) - start.y) > 4) {
        appendElementsToActiveLayer([
          {
            id,
            layerId: activeLayerId,
            type: 'path',
            x: 0,
            y: 0,
            points: [start, { x: previewShape.endX || start.x, y: previewShape.endY || start.y }],
            fill: 'transparent',
            stroke: '#94a3b8',
            strokeWidth: 2,
            opacity: 1,
            subLayer: activeSubLayer,
            isInvisibleStroke: true,
          },
        ]);
      }
      setPreviewShape(null);
      return;
    }

    if (
      selectedTool === 'symmetry' ||
      (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'symmetry')
    ) {
      const pts = drawPointsRef.current;
      const widths =
        drawPointWidthsRef.current.length >= 2 ? [...drawPointWidthsRef.current] : undefined;
      if (pts.length > 0) {
        const symWidth = symmetryEraser ? eraserSize : brushSize;
        const symFill =
          !symmetryEraser && brushStyle === 'filled-outline-tube' ? tubeInnerColor : 'transparent';
        newEl = {
          id,
          layerId: activeLayerId,
          type: 'path',
          x: 0,
          y: 0,
          points: pts,
          pointWidths: widths,
          fill: symFill,
          stroke: brushColor,
          strokeWidth: symWidth,
          opacity: brushOpacity,
          brushStyle,
          taperStart,
          taperEnd,
          isEraser: symmetryEraser,
          subLayer: activeSubLayer,
        };
        const mirrored = computeSymmetryStrokes(
          pts,
          symmetryMode,
          symmetryRadialCount,
          symmetryAxis,
          symmetryKaleidoscope
        );
        mirrored.forEach((mPts, idx) => {
          extraElements.push({
            id: `${id}-sym-${idx}`,
            layerId: activeLayerId,
            type: 'path',
            x: 0,
            y: 0,
            points: mPts,
            pointWidths: widths,
            fill: symFill,
            stroke: brushColor,
            strokeWidth: symWidth,
            opacity: brushOpacity,
            brushStyle,
            taperStart,
            taperEnd,
            isEraser: symmetryEraser,
            subLayer: activeSubLayer,
          });
        });
      }
      drawPointsRef.current = [];
      drawPointWidthsRef.current = [];
      smoothPointRef.current = null;
      setActiveStroke(null);
    } else if (selectedTool === 'kaleidoscope-draw') {
      const pts = drawPointsRef.current;
      const widths =
        drawPointWidthsRef.current.length >= 2 ? [...drawPointWidthsRef.current] : undefined;
      if (pts.length > 0) {
        newEl = {
          id,
          layerId: activeLayerId,
          type: 'path',
          x: 0,
          y: 0,
          points: pts,
          pointWidths: widths,
          fill: 'transparent',
          stroke: brushColor,
          strokeWidth: brushSize,
          opacity: brushOpacity,
          brushStyle,
          taperStart,
          taperEnd,
          subLayer: activeSubLayer,
        };
        const rotated = computeKaleidoscopeStrokes(
          pts,
          kaleidoscopeCenter,
          kaleidoscopeSectors,
          kaleidoscopeMirror
        );
        rotated.forEach((rPts, idx) => {
          extraElements.push({
            id: `${id}-kal-${idx}`,
            layerId: activeLayerId,
            type: 'path',
            x: 0,
            y: 0,
            points: rPts,
            pointWidths: widths,
            fill: 'transparent',
            stroke: brushColor,
            strokeWidth: brushSize,
            opacity: brushOpacity,
            brushStyle,
            taperStart,
            taperEnd,
            subLayer: activeSubLayer,
          });
        });
      }
      drawPointsRef.current = [];
      drawPointWidthsRef.current = [];
      smoothPointRef.current = null;
      setActiveStroke(null);
    } else if (selectedTool === 'gradient-stroke-pen') {
      const pts = drawPointsRef.current;
      drawPointsRef.current = [];
      drawPointWidthsRef.current = [];
      smoothPointRef.current = null;
      setActiveStroke(null);
      if (pts.length > 0) {
        const gradEl = bakeGradientStrokeElement(
          project.width,
          project.height,
          activeLayerId,
          activeSubLayer,
          pts,
          brushColor,
          gradientStrokeEndColor,
          brushSize,
          brushOpacity
        );
        if (gradEl) appendElementsToActiveLayer([gradEl]);
      }
      return;
    } else if (selectedTool === 'ribbon-parallel-3') {
      const pts = drawPointsRef.current;
      const widths =
        drawPointWidthsRef.current.length >= 2 ? [...drawPointWidthsRef.current] : undefined;
      drawPointsRef.current = [];
      drawPointWidthsRef.current = [];
      smoothPointRef.current = null;
      setActiveStroke(null);
      if (pts.length > 1) {
        const paths = buildTripleParallelPaths(pts, ribbonSpacing);
        const ribEls: CanvasElement[] = paths
          .filter((p) => p.length > 1)
          .map((rPts, idx) => ({
            id: `${id}-rib-${idx}`,
            layerId: activeLayerId,
            type: 'path',
            x: 0,
            y: 0,
            points: rPts,
            pointWidths: widths,
            fill: 'transparent',
            stroke: brushColor,
            strokeWidth: idx === 0 ? brushSize : Math.max(1.5, brushSize * 0.72),
            opacity: idx === 0 ? brushOpacity : Math.max(0.3, brushOpacity * 0.85),
            brushStyle: 'anime-lineart',
            taperStart,
            taperEnd,
            subLayer: activeSubLayer,
          }));
        if (ribEls.length > 0) appendElementsToActiveLayer(ribEls);
      }
      return;
    } else if (
      selectedTool === 'pencil' ||
      selectedTool === 'vector-pencil' ||
      selectedTool === 'invisible-stroke' ||
      selectedTool === 'sublayer-art' ||
      selectedTool === 'eraser' ||
      selectedTool === 'perspective-grid' ||
      selectedTool === 'parallel-hatch-ruler' ||
      selectedTool === 'radial-focus-ruler' ||
      (selectedTool === 'symmetry-perspective-guides' && guideComboMode === 'perspective')
    ) {
      const isInv = selectedTool === 'invisible-stroke';
      const isEr = selectedTool === 'eraser';
      const pts = drawPointsRef.current;
      const widths =
        drawPointWidthsRef.current.length >= 2 ? [...drawPointWidthsRef.current] : undefined;
      const effectiveStyle = selectedTool === 'vector-pencil' ? 'gpen' : brushStyle;

      if (
        smartShapeEnabled &&
        !isInv &&
        !isEr &&
        selectedTool !== 'parallel-hatch-ruler' &&
        selectedTool !== 'radial-focus-ruler' &&
        pts.length >= 6
      ) {
        const detected = detectSmartShape(pts, {
          layerId: activeLayerId,
          subLayer: activeSubLayer,
          strokeColor: brushColor,
          strokeWidth: brushSize,
          opacity: brushOpacity,
          brushStyle: effectiveStyle,
          taperStart: selectedTool === 'vector-pencil' ? 0.85 : taperStart,
          taperEnd: selectedTool === 'vector-pencil' ? 0.85 : taperEnd,
          circleAsSphere: smartShapeSphereMode,
        });
        if (detected && detected.elements.length > 0) {
          drawPointsRef.current = [];
          drawPointWidthsRef.current = [];
          smoothPointRef.current = null;
          perspectiveSnapOriginRef.current = null;
          parallelOriginRef.current = null;
          radialOriginRef.current = null;
          setActiveStroke(null);
          appendElementsToActiveLayer(detected.elements);
          showToastMsg(`Forma inteligente: ${detected.label}`);
          return;
        }
      }

      if (pts.length > 0) {
        newEl = {
          id,
          layerId: activeLayerId,
          type: 'path',
          x: 0,
          y: 0,
          points: pts,
          pointWidths: widths,
          fill: !isEr && !isInv && brushStyle === 'filled-outline-tube' ? tubeInnerColor : 'transparent',
          stroke: isInv ? '#94a3b8' : brushColor,
          strokeWidth: isEr ? eraserSize : isInv ? 2 : brushSize,
          opacity: isInv ? 1 : brushOpacity,
          brushStyle: effectiveStyle,
          taperStart: selectedTool === 'vector-pencil' ? 0.85 : taperStart,
          taperEnd: selectedTool === 'vector-pencil' ? 0.85 : taperEnd,
          isEraser: isEr,
          subLayer: activeSubLayer,
          isInvisibleStroke: isInv,
        };
      }
      drawPointsRef.current = [];
      drawPointWidthsRef.current = [];
      smoothPointRef.current = null;
      perspectiveSnapOriginRef.current = null;
      parallelOriginRef.current = null;
      radialOriginRef.current = null;
      setActiveStroke(null);
    } else if (previewShape) {
      newEl = { ...previewShape, id };
      setPreviewShape(null);
      shapeStartRef.current = null;
    }

    if (newEl) {
      appendElementsToActiveLayer([newEl, ...extraElements]);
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
        icon: <Plus className="w-6 h-6 icon-anim-plus" />,
        title: 'Añadir fotograma rápido',
        className: 'bg-neutral-700 hover:bg-neutral-700 text-white border-2 border-neutral-400/80 shadow-black/40',
      };
    }
    if (id === 'del-frame') {
      return {
        icon: <Minus className="w-6 h-6" />,
        title: 'Eliminar fotograma actual',
        className: 'bg-neutral-900 hover:bg-neutral-800 text-neutral-100 border-2 border-neutral-600',
      };
    }
    if (id === 'materials') {
      return {
        icon: <Package className="w-5 h-5 icon-anim-spark" />,
        title: 'Materiales (caras, ojos, bocas, cuerpos)',
        className: 'bg-neutral-900/95 hover:bg-neutral-800 text-neutral-300 border-2 border-neutral-500/75',
      };
    }
    if (id === 'undo') {
      return {
        icon: <Undo2 className="w-5 h-5 icon-anim-undo" />,
        title: 'Deshacer',
        className: 'bg-neutral-900/95 hover:bg-neutral-800 text-neutral-200 border-2 border-neutral-700',
      };
    }
    if (id === 'redo') {
      return {
        icon: <Redo2 className="w-5 h-5 icon-anim-redo" />,
        title: 'Rehacer',
        className: 'bg-neutral-900/95 hover:bg-neutral-800 text-neutral-200 border-2 border-neutral-700',
      };
    }
    const toolId = id.replace('tool:', '') as ToolType;
    const isActive = selectedTool === toolId;
    const baseCls = isActive
      ? 'bg-neutral-700 text-white border-2 border-neutral-400 shadow-black/40'
      : 'bg-neutral-900/90 hover:bg-neutral-800 text-neutral-200 border-2 border-neutral-700';

    const iconMap: Record<ToolType, React.ReactNode> = {
      pencil: <Pencil className="w-5 h-5" />,
      eraser: <Eraser className="w-5 h-5" />,
      fill: <PaintBucket className="w-5 h-5" />,
      'auto-fill': <PaintRoller className="w-5 h-5" />,
      'lasso-fill': <Highlighter className="w-5 h-5" />,
      transform: <Maximize2 className="w-5 h-5" />,
      'rotate-3d-2d': <Rotate3d className="w-5 h-5" />,
      'mesh-warp': <Grid3x3 className="w-5 h-5" />,
      'body-motion': <PersonStanding className="w-5 h-5" />,
      'motion-path': <MoveRight className="w-5 h-5" />,
      'trajectory-tracer': <Route className="w-5 h-5" />,
      'smart-light': <Lightbulb className="w-5 h-5" />,
      effects: <Sparkles className="w-5 h-5" />,
      'bone-puppet': <Bone className="w-5 h-5" />,
      'mesh-scissor': <Scissors className="w-5 h-5" />,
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
      'ellipse-guide': <Orbit className="w-5 h-5" />,
      polygon: <Hexagon className="w-5 h-5" />,
      polyline: <Waypoints className="w-5 h-5" />,
      pixel: <Grid2x2 className="w-5 h-5" />,
      scatter: <SprayCan className="w-5 h-5" />,
      'color-adjust': <SlidersHorizontal className="w-5 h-5" />,
      'ref-3d': <Box className="w-5 h-5" />,
      speedlines: <Zap className="w-5 h-5" />,
      'cel-shade': <SunMedium className="w-5 h-5" />,
      'move-object': <Move className="w-5 h-5" />,
      'frame-shift': <Ghost className="w-5 h-5" />,
      'arc-tracker': <Orbit className="w-5 h-5" />,
      'dope-sheet': <Table2 className="w-5 h-5" />,
      'magic-vector-clean': <Wand2 className="w-5 h-5" />,
      'keyframe-easing': <TrendingUp className="w-5 h-5" />,
      'chroma-key': <Scissors className="w-5 h-5" />,
      'auto-rim-outline': <Layers className="w-5 h-5" />,
      'palette-recolor': <Palette className="w-5 h-5" />,
      'squash-stretch': <Maximize className="w-5 h-5" />,
      'halftone-shader': <Disc className="w-5 h-5" />,
      'frame-onion-custom': <Ghost className="w-5 h-5" />,
      'split-wipe-compare': <SplitSquareVertical className="w-5 h-5" />,
      'smart-cutout-rect': <Crop className="w-5 h-5" />,
      'flip-rotate-layer': <FlipHorizontal className="w-5 h-5" />,
      'flip-reverse-h': <FlipHorizontal2 className="w-5 h-5" />,
      'flip-reverse-v': <ArrowUp className="w-5 h-5" />,
      'auto-shadow-drop': <CloudSun className="w-5 h-5" />,
      'motion-smear': <Activity className="w-5 h-5" />,
      'camera-shake-fx': <Camera className="w-5 h-5" />,
      'layer-merge-flatten': <Merge className="w-5 h-5" />,
      'frame-pace-timer': <Timer className="w-5 h-5" />,
      'color-harmony-wheel': <SwatchBook className="w-5 h-5" />,
      'batch-frame-edit': <ListChecks className="w-5 h-5" />,
      'speech-sfx-stamp': <MessageSquarePlus className="w-5 h-5" />,
      'background-sky-gen': <Sparkle className="w-5 h-5" />,
      'pixel-clean-defringe': <Eraser className="w-5 h-5" />,
      'loop-seam-helper': <Repeat className="w-5 h-5" />,
      'canvas-grid-isometric': <Grid3x3 className="w-5 h-5" />,
      'canvas-rulers-guides': <Ruler className="w-5 h-5" />,
      'canvas-snap-grid': <Compass className="w-5 h-5" />,
      'canvas-perspective-guide': <Grid className="w-5 h-5" />,
      'canvas-safe-zone': <Monitor className="w-5 h-5" />,
      'canvas-mirror-axis': <FlipHorizontal2 className="w-5 h-5" />,
      'canvas-center-cross': <Circle className="w-5 h-5" />,
      'canvas-auto-contrast': <Contrast className="w-5 h-5" />,
      'canvas-desaturate-art': <SlidersHorizontal className="w-5 h-5" />,
      'canvas-invert-colors': <ShieldAlert className="w-5 h-5" />,
      'canvas-sepia-tone': <Award className="w-5 h-5" />,
      'canvas-sharpen-edges': <Sparkle className="w-5 h-5" />,
      'canvas-normalize-layer': <SunMedium className="w-5 h-5" />,
      'canvas-trim-alpha': <Eraser className="w-5 h-5" />,
      'canvas-fill-pattern': <PaintRoller className="w-5 h-5" />,
      'canvas-gradient-map': <Palette className="w-5 h-5" />,
      'canvas-posterize-tones': <Layers className="w-5 h-5" />,
      'canvas-vignette-frame': <Moon className="w-5 h-5" />,
      'canvas-film-grain': <Film className="w-5 h-5" />,
      'canvas-soft-glow': <Sparkles className="w-5 h-5" />,
      'vector-pencil': <Pencil className="w-5 h-5" />,
      'pencil-editor': <Spline className="w-5 h-5" />,
      'sublayer-art': <Layers className="w-5 h-5" />,
      'create-color-art': <PaintRoller className="w-5 h-5" />,
      'invisible-stroke': <Minus className="w-5 h-5" />,
      'close-gap': <Wand2 className="w-5 h-5" />,
      'paint-unpainted': <PaintBucket className="w-5 h-5" />,
      repaint: <PaintRoller className="w-5 h-5" />,
      'symmetry-perspective-guides': <Compass className="w-5 h-5" />,
      'advanced-onion': <Ghost className="w-5 h-5" />,
      morphing: <ArrowLeftRight className="w-5 h-5" />,
      'bone-deformer': <Bone className="w-5 h-5" />,
      'curve-deformer': <Spline className="w-5 h-5" />,
      'envelope-deformer': <BoxSelect className="w-5 h-5" />,
      'master-controllers': <SlidersHorizontal className="w-5 h-5" />,
      'breakdown-assistant': <TrendingUp className="w-5 h-5" />,
      'dynamic-palettes': <Palette className="w-5 h-5" />,
      'node-view': <Waypoints className="w-5 h-5" />,
      'node-cutter': <Scissors className="w-5 h-5" />,
      'node-autopatch': <Layers className="w-5 h-5" />,
      'node-fx-pack': <Sparkles className="w-5 h-5" />,
      'multiplane-3d': <Box className="w-5 h-5" />,
      'x-sheet': <Table2 className="w-5 h-5" />,
      'drawing-sub': <CopyPlus className="w-5 h-5" />,
      'graph-editor': <TrendingUp className="w-5 h-5" />,
      'reference-layer': <Layers className="w-5 h-5" />,
      'stabilizer': <SlidersHorizontal className="w-5 h-5" />,
      'canvas-rotation-safe': <Compass className="w-5 h-5" />,
      'pegs': <Orbit className="w-5 h-5" />,
      'inverse-kinematics': <Bone className="w-5 h-5" />,
      'mesh-liquify': <Grid3x3 className="w-5 h-5" />,
      'audio-scrub': <Volume2 className="w-5 h-5" />,
      'auto-lipsync': <MessageSquarePlus className="w-5 h-5" />,
      'asset-library': <SwatchBook className="w-5 h-5" />,
      'render-passes': <SplitSquareVertical className="w-5 h-5" />,
      'tool-mirror-draw-flip': <FlipHorizontal2 className="w-5 h-5" />,
      'tool-vertical-flip-layer': <FlipHorizontal2 className="w-5 h-5 rotate-90" />,
      'tool-center-layer-art': <Maximize2 className="w-5 h-5" />,
      'tool-fit-layer-canvas': <Expand className="w-5 h-5" />,
      'tool-auto-ink-thicken': <Plus className="w-5 h-5" />,
      'tool-auto-ink-thin': <Minus className="w-5 h-5" />,
      'tool-smooth-all-strokes': <Spline className="w-5 h-5" />,
      'tool-convert-to-colorart': <PaintRoller className="w-5 h-5" />,
      'tool-extract-silhouette': <Ghost className="w-5 h-5" />,
      'tool-random-palette-cycle': <Palette className="w-5 h-5" />,
      'tool-simplify-vectors': <Spline className="w-5 h-5" />,
      'tool-dashed-ink': <Minus className="w-5 h-5" />,
      'tool-double-outline': <CopyPlus className="w-5 h-5" />,
      'tool-close-open-paths': <Circle className="w-5 h-5" />,
      'tool-warm-tint-shift': <SunMedium className="w-5 h-5" />,
      'tool-cool-tint-shift': <Moon className="w-5 h-5" />,
      'tool-boost-saturation': <Sparkles className="w-5 h-5" />,
      'tool-pastel-soften': <Palette className="w-5 h-5" />,
      'tool-rotate-layer-90cw': <RotateCw className="w-5 h-5" />,
      'tool-rotate-layer-90ccw': <RotateCcw className="w-5 h-5" />,
      'tool-split-line-color': <Layers className="w-5 h-5" />,
      'tool-rasterize-layer': <ImageIcon className="w-5 h-5" />,
      'tool-clone-to-next-frame': <CopyPlus className="w-5 h-5" />,
      'tool-propagate-layer-all': <Repeat className="w-5 h-5" />,
      'tool-micro-jitter-frame': <Activity className="w-5 h-5" />,
      'smart-shape': <CircleDot className="w-5 h-5" />,
      'kaleidoscope-draw': <Sparkles className="w-5 h-5" />,
      'parallel-hatch-ruler': <Ruler className="w-5 h-5" />,
      'radial-focus-ruler': <SunMedium className="w-5 h-5" />,
      'mirror-lasso-fill': <FlipHorizontal2 className="w-5 h-5" />,
      'magic-eraser-color': <Eraser className="w-5 h-5" />,
      'gradient-stroke-pen': <Contrast className="w-5 h-5" />,
      'ribbon-parallel-3': <Waves className="w-5 h-5" />,
      'pixel-mosaic-brush': <Grid3x3 className="w-5 h-5" />,
      'spatter-mask-sprayer': <SprayCan className="w-5 h-5" />,
      'shape-triangle-tool': <Triangle className="w-5 h-5" />,
      'shape-arrow-tool': <ArrowUpRight className="w-5 h-5" />,
      'shape-speech-cloud': <Cloud className="w-5 h-5" />,
      'tool-cel-highlight-band': <SunMedium className="w-5 h-5" />,
      'tool-chromatic-outline': <Sparkles className="w-5 h-5" />,
      'tool-sketch-clean-merge': <Spline className="w-5 h-5" />,
      'tool-halftone-shadow-auto': <Disc className="w-5 h-5" />,
      'tool-perspective-extrude-2d': <Box className="w-5 h-5" />,
      'tool-auto-color-harmonize': <Palette className="w-5 h-5" />,
      'tool-sketch-symmetry-bake': <FlipHorizontal2 className="w-5 h-5" />,
      'gyx-ai': (
        <img
          src={GYX_AI_ICON_SRC}
          alt="Gyx Ai"
          className="w-6 h-6 rounded-full object-cover"
        />
      ),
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
      id !== 'tool:inbetween' &&
      id !== 'tool:frame-shift' &&
      id !== 'tool:arc-tracker' &&
      id !== 'tool:dope-sheet' &&
      id !== 'tool:keyframe-easing' &&
      id !== 'tool:frame-onion-custom' &&
      id !== 'tool:split-wipe-compare' &&
      id !== 'tool:camera-shake-fx' &&
      id !== 'tool:frame-pace-timer' &&
      id !== 'tool:batch-frame-edit' &&
      id !== 'tool:loop-seam-helper');

  const handleColorCirclePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    const startX = e.clientX;
    const startY = e.clientY;
    const dragColor = brushColor;
    let dragging = false;

    const hitCanvasAtClient = (cx: number, cy: number): { over: boolean; canvasPt: Point | null } => {
      const vpRect = viewportRef.current?.getBoundingClientRect();
      if (!vpRect) return { over: false, canvasPt: null };
      if (cx < vpRect.left || cx > vpRect.right || cy < vpRect.top || cy > vpRect.bottom) {
        return { over: false, canvasPt: null };
      }
      const projNow = projectRef.current;
      const pt = screenToCanvas(cx, cy, vpRect, projNow.width, projNow.height, viewportTransform);
      const inside = pt.x >= 0 && pt.x < projNow.width && pt.y >= 0 && pt.y < projNow.height;
      return { over: inside, canvasPt: inside ? pt : null };
    };

    const onMove = (me: PointerEvent) => {
      const dist = Math.hypot(me.clientX - startX, me.clientY - startY);
      if (!dragging && dist >= 8) {
        dragging = true;
        setOpenPopover('none');
      }
      if (dragging) {
        const hit = hitCanvasAtClient(me.clientX, me.clientY);
        setColorDropDrag({
          clientX: me.clientX,
          clientY: me.clientY,
          overCanvas: hit.over,
          color: dragColor,
        });
      }
    };

    const onUp = (ue: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setColorDropDrag(null);

      if (!dragging) {
        setColorBtnBounceKey((k) => k + 1);
        setOpenPopover((p) => (p === 'color' ? 'none' : 'color'));
        return;
      }

      const hit = hitCanvasAtClient(ue.clientX, ue.clientY);
      if (!hit.over || !hit.canvasPt) return;

      const projNow = projectRef.current;
      const frameIdx = currentFrameIndexRef.current;
      const layerIdNow = activeLayerIdRef.current;
      const layerObj = projNow.layers.find((l) => l.id === layerIdNow);
      if (layerObj && !layerObj.visible) {
        showToastMsg('La capa actual está oculta');
        return;
      }
      if (layerObj && layerObj.locked) {
        showToastMsg('La capa actual está bloqueada');
        return;
      }

      const fillEl = performFloodFill(
        projNow,
        frameIdx,
        layerIdNow,
        hit.canvasPt.x,
        hit.canvasPt.y,
        dragColor,
        brushOpacity,
        fillTolerance,
        fillDilation
      );
      if (fillEl) {
        appendElementsToActiveLayer([{ ...fillEl, subLayer: activeSubLayer }]);
        const splashKey = Date.now();
        setColorDropSplash({
          key: splashKey,
          x: hit.canvasPt.x,
          y: hit.canvasPt.y,
          color: dragColor,
        });
        setColorBtnBounceKey((k) => k + 1);
        window.setTimeout(() => {
          setColorDropSplash((prev) => (prev && prev.key === splashKey ? null : prev));
        }, 620);
        showToastMsg('ColorDrop rellenado');
      } else {
        showToastMsg('No se pudo rellenar en ese punto');
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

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
      case 'trajectory-tracer':
        return <Route className="w-4 h-4" />;
      case 'smart-light':
        return <Lightbulb className="w-4 h-4" />;
      case 'effects':
        return <Sparkles className="w-4 h-4" />;
      case 'bone-puppet':
        return <Bone className="w-4 h-4" />;
      case 'mesh-scissor':
        return <Scissors className="w-4 h-4" />;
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
      case 'ellipse-guide':
        return <Orbit className="w-4 h-4" />;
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
      case 'move-object':
        return <Move className="w-4 h-4" />;
      case 'frame-shift':
        return <Ghost className="w-4 h-4" />;
      case 'arc-tracker':
        return <Orbit className="w-4 h-4" />;
      case 'dope-sheet':
        return <Table2 className="w-4 h-4" />;
      case 'magic-vector-clean':
        return <Wand2 className="w-4 h-4" />;
      case 'keyframe-easing':
        return <TrendingUp className="w-4 h-4" />;
      case 'chroma-key':
        return <Scissors className="w-4 h-4" />;
      case 'auto-rim-outline':
        return <Layers className="w-4 h-4" />;
      case 'palette-recolor':
        return <Palette className="w-4 h-4" />;
      case 'squash-stretch':
        return <Maximize className="w-4 h-4" />;
      case 'halftone-shader':
        return <Disc className="w-4 h-4" />;
      case 'frame-onion-custom':
        return <Ghost className="w-4 h-4" />;
      case 'split-wipe-compare':
        return <SplitSquareVertical className="w-4 h-4" />;
      case 'smart-cutout-rect':
        return <Crop className="w-4 h-4" />;
      case 'flip-rotate-layer':
        return <FlipHorizontal className="w-4 h-4" />;
      case 'auto-shadow-drop':
        return <CloudSun className="w-4 h-4" />;
      case 'motion-smear':
        return <Activity className="w-4 h-4" />;
      case 'camera-shake-fx':
        return <Camera className="w-4 h-4" />;
      case 'layer-merge-flatten':
        return <Merge className="w-4 h-4" />;
      case 'frame-pace-timer':
        return <Timer className="w-4 h-4" />;
      case 'color-harmony-wheel':
        return <SwatchBook className="w-4 h-4" />;
      case 'batch-frame-edit':
        return <ListChecks className="w-4 h-4" />;
      case 'speech-sfx-stamp':
        return <MessageSquarePlus className="w-4 h-4" />;
      case 'background-sky-gen':
        return <Sparkle className="w-4 h-4" />;
      case 'pixel-clean-defringe':
        return <Eraser className="w-4 h-4" />;
      case 'loop-seam-helper':
        return <Repeat className="w-4 h-4" />;
      case 'rotate-3d-2d':
        return <Rotate3d className="w-4 h-4" />;
      case 'vector-pencil':
        return <Pencil className="w-4 h-4" />;
      case 'pencil-editor':
        return <Spline className="w-4 h-4" />;
      case 'sublayer-art':
        return <Layers className="w-4 h-4" />;
      case 'create-color-art':
        return <PaintRoller className="w-4 h-4" />;
      case 'invisible-stroke':
        return <Minus className="w-4 h-4" />;
      case 'close-gap':
        return <Wand2 className="w-4 h-4" />;
      case 'paint-unpainted':
        return <PaintBucket className="w-4 h-4" />;
      case 'repaint':
        return <PaintRoller className="w-4 h-4" />;
      case 'symmetry-perspective-guides':
        return <Compass className="w-4 h-4" />;
      case 'advanced-onion':
        return <Ghost className="w-4 h-4" />;
      case 'morphing':
        return <ArrowLeftRight className="w-4 h-4" />;
      case 'bone-deformer':
        return <Bone className="w-4 h-4" />;
      case 'curve-deformer':
        return <Spline className="w-4 h-4" />;
      case 'envelope-deformer':
        return <BoxSelect className="w-4 h-4" />;
      case 'master-controllers':
        return <SlidersHorizontal className="w-4 h-4" />;
      case 'breakdown-assistant':
        return <TrendingUp className="w-4 h-4" />;
      case 'dynamic-palettes':
        return <Palette className="w-4 h-4" />;
      case 'node-view':
        return <Waypoints className="w-4 h-4" />;
      case 'node-cutter':
        return <Scissors className="w-4 h-4" />;
      case 'node-autopatch':
        return <Layers className="w-4 h-4" />;
      case 'node-fx-pack':
        return <Sparkles className="w-4 h-4" />;
      case 'multiplane-3d':
        return <Box className="w-4 h-4" />;
      case 'smart-shape':
        return <CircleDot className="w-4 h-4" />;
      case 'kaleidoscope-draw':
        return <Sparkles className="w-4 h-4" />;
      case 'parallel-hatch-ruler':
        return <Ruler className="w-4 h-4" />;
      case 'radial-focus-ruler':
        return <SunMedium className="w-4 h-4" />;
      case 'mirror-lasso-fill':
        return <FlipHorizontal2 className="w-4 h-4" />;
      case 'magic-eraser-color':
        return <Eraser className="w-4 h-4" />;
      case 'gradient-stroke-pen':
        return <Contrast className="w-4 h-4" />;
      case 'ribbon-parallel-3':
        return <Waves className="w-4 h-4" />;
      case 'pixel-mosaic-brush':
        return <Grid3x3 className="w-4 h-4" />;
      case 'spatter-mask-sprayer':
        return <SprayCan className="w-4 h-4" />;
      case 'shape-triangle-tool':
        return <Triangle className="w-4 h-4" />;
      case 'shape-arrow-tool':
        return <ArrowUpRight className="w-4 h-4" />;
      case 'shape-speech-cloud':
        return <Cloud className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const executeKeybindCommand = (cmd: StudioKeybindCommand) => {
    switch (cmd) {
      case 'undo':
        handleUndo();
        break;
      case 'redo':
        handleRedo();
        break;
      case 'copy':
        handleCopy();
        break;
      case 'paste':
        handlePaste();
        break;
      case 'cut-selection':
        handleCutSelection();
        break;
      case 'deselect':
        setSelection(null);
        break;
      case 'toggle-play':
        if (!isDrawingOnly && project.frames.length > 1) {
          setIsPlaying((p) => !p);
        }
        break;
      case 'prev-frame':
        if (!isDrawingOnly && project.frames.length > 1) {
          setCurrentFrameIndex((idx) => Math.max(0, idx - 1));
        }
        break;
      case 'next-frame':
        if (!isDrawingOnly && project.frames.length > 1) {
          setCurrentFrameIndex((idx) =>
            Math.min(project.frames.length - 1, idx + 1)
          );
        }
        break;
      case 'add-frame':
        if (!isDrawingOnly) handleAddFrame();
        break;
      case 'duplicate-frame':
        if (!isDrawingOnly) handleDuplicateFrame();
        break;
      case 'delete-frame':
        if (!isDrawingOnly) handleDeleteFrame();
        break;
      case 'clear-frame':
        handleClearFrame();
        break;
      case 'hold-2':
        if (!isDrawingOnly) handleHoldDuplicateFrame(2);
        break;
      case 'hold-3':
        if (!isDrawingOnly) handleHoldDuplicateFrame(3);
        break;
      case 'add-layer':
        handleAddLayer();
        break;
      case 'duplicate-layer':
        handleDuplicateLayer(activeLayerId);
        break;
      case 'clear-layer':
        handleClearLayer(activeLayerId, false);
        break;
      case 'toggle-layer-visible':
        handleToggleLayerVisible(activeLayerId);
        break;
      case 'toggle-solo-layer':
        handleToggleSoloLayer(activeLayerId);
        break;
      case 'toggle-onion-skin':
        setOnionSkin((o) => !o);
        break;
      case 'toggle-grid':
        setShowGrid((g) => !g);
        break;
      case 'toggle-flip-x':
        setFlipX((f) => !f);
        break;
      case 'toggle-loop':
        setIsLooping((l) => !l);
        break;
      case 'toggle-fullscreen':
        handleToggleFullscreen();
        break;
      case 'toggle-grayscale':
        setValueCheckGrayscale((v) => !v);
        break;
      case 'reset-view':
        handleResetView();
        break;
      case 'zoom-in':
        applySyncedView(
          Math.min(8, +(viewRef.current.zoom * 1.2).toFixed(2)),
          viewRef.current.rotation
        );
        break;
      case 'zoom-out':
        applySyncedView(
          Math.max(0.15, +(viewRef.current.zoom / 1.2).toFixed(2)),
          viewRef.current.rotation
        );
        break;
      case 'rotate-cw':
        applySyncedView(viewRef.current.zoom, viewRef.current.rotation + 15);
        break;
      case 'rotate-ccw':
        applySyncedView(viewRef.current.zoom, viewRef.current.rotation - 15);
        break;
      case 'brush-size-up':
        updateActiveToolSize(Math.max(1, Math.min(1500, activeToolSize + 4)));
        break;
      case 'brush-size-down':
        updateActiveToolSize(Math.max(1, Math.min(1500, activeToolSize - 4)));
        break;
      case 'brush-size-up-big':
        updateActiveToolSize(Math.max(1, Math.min(1500, activeToolSize + 16)));
        break;
      case 'brush-size-down-big':
        updateActiveToolSize(Math.max(1, Math.min(1500, activeToolSize - 16)));
        break;
      case 'opacity-up':
        setBrushOpacity((o) => Math.min(1, +(o + 0.1).toFixed(2)));
        break;
      case 'opacity-down':
        setBrushOpacity((o) => Math.max(0.05, +(o - 0.1).toFixed(2)));
        break;
      case 'export-png':
        exportFramePng(project, currentFrameIndex);
        showToastMsg('Fotograma PNG descargado');
        break;
      case 'open-materials':
        setMaterialsOpen(true);
        break;
      case 'open-gyx-ai':
        setGyxAiOpen(true);
        break;
      case 'open-3d-studio':
        setStudio3DOpen(true);
        break;
      case 'open-rigging-pro':
        setRiggingProOpen(true);
        break;
      case 'open-novel-mechanics':
        setNovelMechanicsOpen(true);
        break;
    }
  };

  keyboardActionsRef.current = {
    selectTool: handleSelectToolUnified,
    executeCommand: executeKeybindCommand,
    executeAction: (action: KeybindAction) => {
      if (action.kind === 'tool' && action.tool) {
        handleSelectToolUnified(action.tool);
      } else if (action.kind === 'command' && action.command) {
        executeKeybindCommand(action.command);
      }
    },
  };

  return (
    <div
      style={{ height: 'var(--app-vh, 100dvh)' }}
      className="flex flex-col w-full max-w-full bg-neutral-950 text-neutral-100 select-none overflow-hidden relative"
    >
      {/* SLIM TOP STATUS STRIP (hidden in Fullscreen) */}
      {!isFullscreen && (
        <header
          style={{ minHeight: `${screen.headerHeight}px` }}
          className="px-2 sm:px-4 md:px-5 bg-neutral-900/95 border-b border-neutral-800/90 flex items-center justify-between gap-1.5 sm:gap-2 z-30 shrink-0 safe-pt"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!privateVaultInfo?.isExiting) {
                  onGoHome();
                }
              }}
              disabled={Boolean(privateVaultInfo?.isExiting)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl hover:bg-neutral-800 text-neutral-300 hover:text-white disabled:opacity-60 flex items-center justify-center shrink-0 studio-interactive"
              title={
                privateVaultInfo?.isExiting
                  ? 'Guardando cambios y volviendo al inicio...'
                  : 'Volver al Inicio (JD studio)'
              }
            >
              {privateVaultInfo?.isExiting ? (
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
              ) : (
                <Home className="w-4 h-4 icon-anim-home" />
              )}
            </button>
            <div className="w-8 h-8 rounded-xl bg-black border border-white/20 overflow-hidden hidden md:flex items-center justify-center shrink-0 studio-logo-badge">
              <img
                src="/assets/aistudio/file_00000000b7fc820ea3d3c6a18e969435_f86926f9.png"
                alt="JD studio"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="hidden lg:inline text-sm font-semibold text-white truncate max-w-[180px]">
              {project.name}
            </span>
            {glassMode === 'newyear2027' && (
              <span
                className="px-1.5 py-0.5 rounded-md text-[10px] font-black tracking-wider bg-amber-400/20 border border-amber-300/60 text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.4)] shrink-0"
                title="Año Nuevo 2027"
              >
                2027
              </span>
            )}
            {glassMode === 'christmas' && (
              <span
                className="hidden sm:inline-flex px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-red-600/35 border border-white/55 text-white shrink-0"
                title="Navidad Nevada"
              >
                Navidad
              </span>
            )}
            {privateVaultInfo && (
              <span
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold shrink-0"
                title={`Proyecto remoto cifrado (${privateVaultInfo.publicName}). Al volver a Inicio requiere contraseña para acceder.`}
              >
                <Lock className="w-3 h-3 shrink-0" />
                <span className="hidden sm:inline max-w-[115px] truncate">
                  {privateVaultInfo.isExiting
                    ? 'Guardando...'
                    : privateVaultInfo.isSaving
                    ? 'Cifrando...'
                    : 'Remoto Cifrado'}
                </span>
              </span>
            )}
          </div>

          <div className="flex items-center justify-between flex-1 min-w-0 gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {!isDrawingOnly ? (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => setIsPlaying((p) => !p)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[36px] shrink-0 studio-interactive studio-sheen-btn ${
                    isPlaying ? 'bg-neutral-600 text-white' : 'bg-neutral-700 hover:bg-neutral-600 text-white'
                  }`}
                  title="Reproducir o pausar animación"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5 icon-anim-play" /> : <Play className="w-3.5 h-3.5 icon-anim-play" />}
                  <span className="font-mono tabular-nums">
                    {currentFrameIndex + 1}/{project.frames.length}
                  </span>
                </button>

                <button
                  onClick={() => setTimelineVisible((v) => !v)}
                  className={`w-9 h-9 rounded-xl text-xs font-medium flex items-center justify-center shrink-0 studio-interactive ${
                    timelineVisible
                      ? 'bg-neutral-800 text-neutral-300'
                      : 'bg-neutral-800/50 text-neutral-400 hover:text-white'
                  }`}
                  title="Mostrar u ocultar línea de tiempo"
                >
                  <Film className="w-4 h-4 icon-anim-spark" />
                </button>

                <button
                  onClick={() => setSpeedEditorOpen(true)}
                  className={`px-2.5 h-9 rounded-xl text-xs font-mono tabular-nums font-semibold flex items-center gap-1.5 shrink-0 border studio-interactive ${
                    Math.abs(playbackSpeed - 1) > 0.01 ||
                    project.frames.some((f) => Math.abs(clampFrameExposure(f.exposure) - 1) > 0.01)
                      ? 'bg-amber-400/15 border-amber-400/50 text-amber-200 hover:bg-amber-400/25'
                      : 'bg-neutral-800/80 border-neutral-700/80 text-neutral-300 hover:text-white hover:bg-neutral-700'
                  }`}
                  title="Abrir Editor de Velocidad, Curvas y Exposición por Fotograma"
                >
                  <Gauge className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="hidden sm:inline">
                    {Math.abs(playbackSpeed - 1) > 0.01 ? `${playbackSpeed.toFixed(1)}×` : `${project.fps}fps`}
                  </span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => openGearModal()}
                  className="p-2 rounded-xl text-neutral-300 hover:text-white bg-neutral-800/80 hover:bg-neutral-700 studio-interactive"
                  title="Acciones (Wrench)"
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedTool('effects')}
                  className={`p-2 rounded-xl studio-interactive ${selectedTool === 'effects' ? 'text-amber-400 bg-neutral-700' : 'text-neutral-300 hover:text-white bg-neutral-800/80'}`}
                  title="Ajustes y Efectos (Wand)"
                >
                  <Wand2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleSelectToolUnified('lasso')}
                  className={`p-2 rounded-xl studio-interactive ${selectedTool === 'lasso' ? 'text-amber-400 bg-neutral-700' : 'text-neutral-300 hover:text-white bg-neutral-800/80'}`}
                  title="Selección"
                >
                  <Lasso className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleSelectToolUnified('hand')}
                  className={`p-2 rounded-xl studio-interactive ${selectedTool === 'hand' ? 'text-amber-400 bg-neutral-700' : 'text-neutral-300 hover:text-white bg-neutral-800/80'}`}
                  title="Transformar"
                >
                  <Move className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleSelectToolUnified('pencil')}
                  className={`p-2 rounded-xl studio-interactive ${selectedTool === 'pencil' ? 'text-amber-400 bg-neutral-700' : 'text-neutral-300 hover:text-white bg-neutral-800/80'}`}
                  title="Pincel"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleSelectToolUnified('smudge')}
                  className={`p-2 rounded-xl studio-interactive ${selectedTool === 'smudge' ? 'text-amber-400 bg-neutral-700' : 'text-neutral-300 hover:text-white bg-neutral-800/80'}`}
                  title="Difuminador / Smudge"
                >
                  <SprayCan className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleSelectToolUnified('eraser')}
                  className={`p-2 rounded-xl studio-interactive ${selectedTool === 'eraser' ? 'text-amber-400 bg-neutral-700' : 'text-neutral-300 hover:text-white bg-neutral-800/80'}`}
                  title="Borrador"
                >
                  <Eraser className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setOpenPopover((p) => (p === 'layers' ? 'none' : 'layers'))}
                  className={`p-2 rounded-xl studio-interactive ${openPopover === 'layers' ? 'text-amber-400 bg-neutral-700' : 'text-neutral-300 hover:text-white bg-neutral-800/80'}`}
                  title="Capas"
                >
                  <Layers className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1 shrink-0 ml-auto">
              <button
                onClick={() => applySyncedView(viewRef.current.zoom * 0.8, viewRef.current.rotation)}
                className="hidden md:flex p-1.5 rounded-xl bg-neutral-800/70 hover:bg-neutral-700 text-neutral-300 min-h-[36px] min-w-[32px] items-center justify-center studio-interactive"
                title="Alejar zoom"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setOpenPopover((p) => (p === 'view' ? 'none' : 'view'))}
                className={`px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] font-mono tabular-nums flex items-center gap-1 min-h-[36px] shrink-0 studio-interactive ${
                  openPopover === 'view' || viewModified
                    ? 'bg-neutral-800/20 text-neutral-300 border border-neutral-500/40'
                    : 'bg-neutral-800/70 text-neutral-400 hover:text-white'
                }`}
                title="Ajustar Zoom (hasta 1600%), Rotación e Importar Imagen"
              >
                <span>{Math.round(zoom * 100)}%</span>
                <span aria-hidden="true">·</span>
                <span>{Math.round(rotation)}°</span>
              </button>
              <button
                onClick={() => applySyncedView(viewRef.current.zoom * 1.25, viewRef.current.rotation)}
                className="hidden md:flex p-1.5 rounded-xl bg-neutral-800/70 hover:bg-neutral-700 text-neutral-300 min-h-[36px] min-w-[32px] items-center justify-center studio-interactive"
                title="Acercar zoom (hasta 1600%)"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              {viewModified && (
                <button
                  onClick={handleResetView}
                  className="w-8 h-9 rounded-xl bg-neutral-800/70 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center shrink-0 studio-interactive"
                  title="Restablecer vista (100% · 0°)"
                >
                  <RefreshCw className="w-3.5 h-3.5 icon-anim-gear" />
                </button>
              )}

              <button
                onClick={() => handleCenterFramePivot(true)}
                className="hidden sm:flex px-2 py-1.5 rounded-xl bg-neutral-800/70 hover:bg-neutral-700 text-neutral-300 hover:text-white border border-neutral-700/60 min-h-[36px] items-center gap-1 text-[11px] font-semibold studio-interactive"
                title="Centrar todo el cuadro y el pivote en el lienzo (elimina descolocamientos)"
              >
                <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden lg:inline">Centrar Pivote</span>
              </button>

              <button
                onClick={() => setGyxAiOpen((v) => !v)}
                className={`px-2 py-1 rounded-xl border min-h-[36px] flex items-center gap-1.5 text-xs font-semibold studio-interactive studio-sheen-btn shrink-0 ${
                  gyxAiOpen
                    ? 'bg-neutral-700 border-neutral-400 text-white'
                    : 'bg-neutral-800/40 hover:bg-neutral-800 border-neutral-600/60 text-neutral-200'
                }`}
                title="Gyx Ai — Directora y Productora de Animación"
              >
                <img
                  src={GYX_AI_ICON_SRC}
                  alt="Gyx Ai"
                  className="w-5 h-5 rounded-md object-cover shrink-0 icon-anim-spark"
                />
                <span className="hidden sm:inline">Gyx Ai</span>
              </button>

              <button
                onClick={() => setStudio3DOpen(true)}
                className="px-2 py-1.5 rounded-xl bg-neutral-800/25 hover:bg-neutral-800/40 border border-neutral-500/50 text-neutral-200 min-h-[36px] flex items-center gap-1 text-xs font-semibold studio-interactive shrink-0"
                title="Referencia 3D Articulable (.glb, .fbx, .obj, .stl...)"
              >
                <Box className="w-3.5 h-3.5 icon-anim-spark" />
                <span className="hidden sm:inline">3D</span>
              </button>

              <button
                onClick={handleToggleFullscreen}
                className="w-9 h-9 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-200 flex items-center justify-center shrink-0 studio-interactive"
                title="Modo Pantalla Completa (ocultar iconos)"
              >
                <Expand className="w-4 h-4 icon-anim-spark" />
              </button>
            </div>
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
        className="flex-1 relative overflow-hidden bg-neutral-950 studio-canvas-desk flex items-center justify-center"
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage: 'radial-gradient(rgba(148,163,184,0.35) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <SeasonalThemeOverlay glassMode={glassMode} inStudio />

        {/* PROCREATE-STYLE COLLAPSIBLE LEFT VERTICAL SIZE & OPACITY SLIDER BAR IN DRAWING MODE */}
        {isDrawingOnly && selectedTool !== 'effects' && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            className="absolute left-0 top-4 z-20 pointer-events-none"
          >
            {/* Collapsed left-edge tab (slides in when bar is hidden) */}
            <div
              aria-hidden={sizeOpacityBarOpen}
              className={`absolute left-0 top-0 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                sizeOpacityBarOpen
                  ? '-translate-x-full opacity-0 pointer-events-none'
                  : 'translate-x-0 opacity-100 pointer-events-auto'
              }`}
            >
              <button
                type="button"
                onClick={() => setSizeOpacityBarOpen(true)}
                tabIndex={sizeOpacityBarOpen ? -1 : 0}
                className="w-10 min-h-[58px] rounded-r-2xl frosted-matte hover:bg-white/15 border border-l-0 border-white/15 text-neutral-200 shadow-2xl flex flex-col items-center justify-center gap-1 studio-interactive"
                title="Mostrar barra de tamaño y opacidad"
              >
                <PanelLeftOpen className="w-4 h-4 text-neutral-300 icon-anim-spark" />
                <span className="text-[10px] font-mono tabular-nums text-neutral-400">
                  {activeToolSize}
                </span>
              </button>
            </div>

            {/* Expanded vertical Size & Opacity bar (slides left to hide) */}
            <div
              aria-hidden={!sizeOpacityBarOpen}
              className={`ml-2 sm:ml-3 flex flex-col items-center gap-2.5 frosted-matte bg-neutral-900/90 backdrop-blur-md p-2 rounded-2xl border border-white/15 shadow-2xl transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                sizeOpacityBarOpen
                  ? 'translate-x-0 opacity-100 pointer-events-auto'
                  : '-translate-x-[calc(100%+20px)] opacity-0 pointer-events-none'
              }`}
            >
              <button
                type="button"
                onClick={() => setSizeOpacityBarOpen(false)}
                tabIndex={sizeOpacityBarOpen ? 0 : -1}
                className="w-9 h-8 rounded-xl bg-neutral-800/90 hover:bg-neutral-700 text-neutral-200 flex items-center justify-center studio-interactive"
                title="Ocultar barra de tamaño y opacidad"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
              <div className="w-full h-px bg-white/10" />
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[9px] font-mono text-neutral-400">Tamaño</span>
                <input
                  type="range"
                  min={0}
                  max={1000}
                  step={1}
                  value={brushSizeToSliderPos(Math.min(300, activeToolSize), 300, 2.0)}
                  tabIndex={sizeOpacityBarOpen ? 0 : -1}
                  onPointerDown={() => setIsAdjustingSize(true)}
                  onPointerUp={() => setIsAdjustingSize(false)}
                  onPointerCancel={() => setIsAdjustingSize(false)}
                  onChange={(e) =>
                    updateActiveToolSize(sliderPosToBrushSize(Number(e.target.value), 300, 2.0))
                  }
                  className="h-24 sm:h-28 [writing-mode:vertical-lr] [direction:rtl] accent-amber-500 cursor-pointer studio-slider"
                  title={`Tamaño: ${activeToolSize}px`}
                />
                <EditableNumericBadge
                  compact
                  value={activeToolSize}
                  min={1}
                  max={1500}
                  suffix="px"
                  ariaLabel="Tamaño del pincel"
                  tabIndex={sizeOpacityBarOpen ? 0 : -1}
                  onChange={updateActiveToolSize}
                  onInteractStart={() => setIsAdjustingSize(true)}
                  onInteractEnd={() => setIsAdjustingSize(false)}
                />
              </div>
              <div className="w-full h-px bg-white/10" />
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[9px] font-mono text-neutral-400">Opacidad</span>
                <input
                  type="range"
                  min={0.01}
                  max={1}
                  step={0.01}
                  value={brushOpacity}
                  tabIndex={sizeOpacityBarOpen ? 0 : -1}
                  onChange={(e) => setBrushOpacity(Number(e.target.value))}
                  className="h-24 sm:h-28 [writing-mode:vertical-lr] [direction:rtl] accent-amber-500 cursor-pointer studio-slider"
                  title={`Opacidad: ${Math.round(brushOpacity * 100)}%`}
                />
                <EditableNumericBadge
                  compact
                  value={Math.round(brushOpacity * 100)}
                  min={1}
                  max={100}
                  suffix="%"
                  ariaLabel="Opacidad del pincel"
                  tabIndex={sizeOpacityBarOpen ? 0 : -1}
                  onChange={(pct) => setBrushOpacity(Math.max(0.01, Math.min(1, pct / 100)))}
                />
              </div>
            </div>
          </div>
        )}

        {/* Transformed Paper Canvas */}
        <div
          style={{
            width: project.width * baseScale,
            height: project.height * baseScale,
            transform: `translate(${pan.x}px, ${pan.y}px) rotate(${rotation}deg) scale(${zoom}) scaleX(${flipX ? -1 : 1})`,
            transformOrigin: 'center center',
            filter: valueCheckGrayscale ? 'grayscale(100%) contrast(1.06)' : undefined,
          }}
          className="relative z-[5] shadow-[0_12px_48px_rgba(0,0,0,0.65)] ring-1 ring-neutral-700/60 bg-white pointer-events-none"
        >
          <canvas
            ref={canvasRef}
            width={project.width}
            height={project.height}
            className="w-full h-full block"
          />

          {spatterPreviewUrl && (
            <img
              src={spatterPreviewUrl}
              alt=""
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
          )}

          {!isPlaying &&
            (selectedTool === 'kaleidoscope-draw' ||
              selectedTool === 'radial-focus-ruler' ||
              selectedTool === 'parallel-hatch-ruler' ||
              selectedTool === 'mirror-lasso-fill' ||
              mosaicPreviewCells.length > 0 ||
              shapeDragPreview !== null ||
              colorDropSplash !== null) && (
              <svg
                viewBox={`0 0 ${project.width} ${project.height}`}
                className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
              >
                {selectedTool === 'kaleidoscope-draw' && (
                  <g>
                    {Array.from({ length: kaleidoscopeSectors }).map((_, i) => {
                      const a = (i * Math.PI * 2) / kaleidoscopeSectors;
                      const rad = Math.max(project.width, project.height);
                      return (
                        <line
                          key={i}
                          x1={kaleidoscopeCenter.x}
                          y1={kaleidoscopeCenter.y}
                          x2={kaleidoscopeCenter.x + Math.cos(a) * rad}
                          y2={kaleidoscopeCenter.y + Math.sin(a) * rad}
                          stroke="rgba(56, 189, 248, 0.45)"
                          strokeWidth={1.6 / Math.max(0.25, zoom)}
                          strokeDasharray={`${6 / Math.max(0.25, zoom)} ${6 / Math.max(0.25, zoom)}`}
                        />
                      );
                    })}
                    <circle
                      cx={kaleidoscopeCenter.x}
                      cy={kaleidoscopeCenter.y}
                      r={14 / Math.max(0.3, zoom)}
                      fill="rgba(56, 189, 248, 0.25)"
                      stroke="#38bdf8"
                      strokeWidth={2.5 / Math.max(0.3, zoom)}
                    />
                  </g>
                )}

                {selectedTool === 'radial-focus-ruler' && (
                  <g>
                    {Array.from({ length: 16 }).map((_, i) => {
                      const a = (i * Math.PI * 2) / 16;
                      const rad = Math.max(project.width, project.height);
                      return (
                        <line
                          key={i}
                          x1={radialFocusPoint.x}
                          y1={radialFocusPoint.y}
                          x2={radialFocusPoint.x + Math.cos(a) * rad}
                          y2={radialFocusPoint.y + Math.sin(a) * rad}
                          stroke="rgba(251, 191, 36, 0.35)"
                          strokeWidth={1.4 / Math.max(0.25, zoom)}
                          strokeDasharray={`${5 / Math.max(0.25, zoom)} ${7 / Math.max(0.25, zoom)}`}
                        />
                      );
                    })}
                    <circle
                      cx={radialFocusPoint.x}
                      cy={radialFocusPoint.y}
                      r={14 / Math.max(0.3, zoom)}
                      fill="rgba(251, 191, 36, 0.25)"
                      stroke="#fbbf24"
                      strokeWidth={2.5 / Math.max(0.3, zoom)}
                    />
                  </g>
                )}

                {selectedTool === 'parallel-hatch-ruler' && (
                  <g opacity={0.45}>
                    {[-2, -1, 0, 1, 2].map((offset) => {
                      const rad = (parallelHatchAngle * Math.PI) / 180;
                      const nx = -Math.sin(rad) * offset * 90;
                      const ny = Math.cos(rad) * offset * 90;
                      const cx = project.width / 2 + nx;
                      const cy = project.height / 2 + ny;
                      const len = Math.max(project.width, project.height);
                      return (
                        <line
                          key={offset}
                          x1={cx - Math.cos(rad) * len}
                          y1={cy - Math.sin(rad) * len}
                          x2={cx + Math.cos(rad) * len}
                          y2={cy + Math.sin(rad) * len}
                          stroke="#38bdf8"
                          strokeWidth={1.4 / Math.max(0.25, zoom)}
                          strokeDasharray={`${8 / Math.max(0.25, zoom)} ${6 / Math.max(0.25, zoom)}`}
                        />
                      );
                    })}
                  </g>
                )}

                {selectedTool === 'mirror-lasso-fill' && (
                  <g>
                    {(mirrorLassoMode === 'horizontal' || mirrorLassoMode === 'quad') && (
                      <line
                        x1={project.width / 2}
                        y1={0}
                        x2={project.width / 2}
                        y2={project.height}
                        stroke="rgba(167, 139, 250, 0.65)"
                        strokeWidth={2 / Math.max(0.25, zoom)}
                        strokeDasharray={`${8 / Math.max(0.25, zoom)} ${6 / Math.max(0.25, zoom)}`}
                      />
                    )}
                    {(mirrorLassoMode === 'vertical' || mirrorLassoMode === 'quad') && (
                      <line
                        x1={0}
                        y1={project.height / 2}
                        x2={project.width}
                        y2={project.height / 2}
                        stroke="rgba(167, 139, 250, 0.65)"
                        strokeWidth={2 / Math.max(0.25, zoom)}
                        strokeDasharray={`${8 / Math.max(0.25, zoom)} ${6 / Math.max(0.25, zoom)}`}
                      />
                    )}
                  </g>
                )}

                {mosaicPreviewCells.map((c, idx) => (
                  <rect
                    key={`${c.gx}-${c.gy}-${idx}`}
                    x={c.gx * mosaicCellSize}
                    y={c.gy * mosaicCellSize}
                    width={mosaicCellSize}
                    height={mosaicCellSize}
                    fill={c.color}
                    fillOpacity={brushOpacity}
                  />
                ))}

                {shapeDragPreview && shapeDragPreview.kind === 'triangle' && (() => {
                  const { start, end } = shapeDragPreview;
                  const minX = Math.min(start.x, end.x);
                  const maxX = Math.max(start.x, end.x);
                  const minY = Math.min(start.y, end.y);
                  const maxY = Math.max(start.y, end.y);
                  const pts = `${(minX + maxX) / 2},${minY} ${maxX},${maxY} ${minX},${maxY}`;
                  return (
                    <polygon
                      points={pts}
                      fill="none"
                      stroke={brushColor}
                      strokeWidth={Math.max(2, brushSize)}
                      strokeLinejoin="round"
                      opacity={brushOpacity}
                    />
                  );
                })()}

                {shapeDragPreview && shapeDragPreview.kind === 'arrow' && (() => {
                  const { start, end } = shapeDragPreview;
                  const dx = end.x - start.x;
                  const dy = end.y - start.y;
                  const len = Math.hypot(dx, dy);
                  const ang = Math.atan2(dy, dx);
                  const hLen = Math.max(14, Math.min(54, len * 0.28));
                  const w1x = end.x - Math.cos(ang - 0.5) * hLen;
                  const w1y = end.y - Math.sin(ang - 0.5) * hLen;
                  const w2x = end.x - Math.cos(ang + 0.5) * hLen;
                  const w2y = end.y - Math.sin(ang + 0.5) * hLen;
                  return (
                    <g stroke={brushColor} strokeWidth={Math.max(2, brushSize)} strokeLinecap="round" fill="none" opacity={brushOpacity}>
                      <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
                      <polyline points={`${w1x},${w1y} ${end.x},${end.y} ${w2x},${w2y}`} strokeLinejoin="round" />
                    </g>
                  );
                })()}

                {shapeDragPreview && shapeDragPreview.kind === 'cloud' && (() => {
                  const { start, end } = shapeDragPreview;
                  const cx = (start.x + end.x) / 2;
                  const cy = (start.y + end.y) / 2;
                  const rx = Math.max(24, Math.abs(end.x - start.x) / 2);
                  const ry = Math.max(18, Math.abs(end.y - start.y) / 2);
                  return (
                    <ellipse
                      cx={cx}
                      cy={cy}
                      rx={rx}
                      ry={ry}
                      fill="none"
                      stroke={brushColor}
                      strokeWidth={Math.max(2, brushSize)}
                      strokeDasharray="10 6"
                      opacity={brushOpacity}
                    />
                  );
                })()}
              </svg>
            )}

          {colorDropSplash && (
            <div
              key={colorDropSplash.key}
              style={{
                left: `${(colorDropSplash.x / project.width) * 100}%`,
                top: `${(colorDropSplash.y / project.height) * 100}%`,
              }}
              className="absolute pointer-events-none z-20"
            >
              <div
                style={{ backgroundColor: colorDropSplash.color }}
                className="w-24 h-24 rounded-full opacity-80 color-drop-splash"
              />
              <div
                style={{ borderColor: colorDropSplash.color }}
                className="w-28 h-28 rounded-full border-4 color-drop-ripple"
              />
            </div>
          )}
        </div>

        {/* FLOATING QUICK TOGGLE CHIP FOR "FORMA INTELIGENTE" */}
        {!isPlaying && !isFullscreen && selectedTool !== 'effects' && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-3 z-30 flex items-center gap-1"
          >
            <button
              type="button"
              onClick={() => handleSelectToolUnified('smart-shape')}
              className={`px-2.5 py-1.5 min-h-[36px] rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 backdrop-blur-md shadow-xl studio-interactive ${
                smartShapeEnabled
                  ? 'bg-sky-500/85 border-sky-300 text-white'
                  : 'frosted-matte border-white/15 text-neutral-300 hover:text-white'
              }`}
              title="Activar/Desactivar Detector de Formas Geométricas (Forma Inteligente)"
            >
              <CircleDot className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xs:inline">Forma inteligente</span>
              <span className="font-mono text-[10px] opacity-90">
                {smartShapeEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
            {smartShapeEnabled && (
              <button
                type="button"
                onClick={() => {
                  setSmartShapeSphereMode((s) => {
                    const next = !s;
                    showToastMsg(next ? 'Círculo → Esfera 3D sombreada' : 'Círculo → Círculo geométrico');
                    return next;
                  });
                }}
                className={`px-2 py-1.5 min-h-[36px] rounded-xl border text-[10px] font-semibold backdrop-blur-md shadow-xl studio-interactive ${
                  smartShapeSphereMode
                    ? 'bg-indigo-500/85 border-indigo-300 text-white'
                    : 'frosted-matte border-white/15 text-neutral-300 hover:text-white'
                }`}
                title="Cambiar entre Esfera 3D o Círculo 2D al detectar círculos"
              >
                {smartShapeSphereMode ? 'Esfera 3D' : 'Círculo 2D'}
              </button>
            )}
          </div>
        )}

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
                className="rounded-full border-2 border-neutral-900 shadow-[0_0_0_2px_rgba(255,255,255,0.9)] transition-[width,height] duration-75"
              />
              <div className="absolute -bottom-8 whitespace-nowrap bg-neutral-900/90 border border-neutral-700 text-white text-xs font-mono tabular-nums px-2.5 py-0.5 rounded-lg shadow">
                {selectedTool === 'eraser' ? 'Goma' : currentBrushName}: {activeToolSize} px
              </div>
            </div>
          </div>
        )}

        {/* LIVE TOUCH / CURSOR SIZE RING + STABILIZER TETHER */}
        {pointerCircle?.visible &&
          (selectedTool === 'pencil' ||
            selectedTool === 'vector-pencil' ||
            selectedTool === 'invisible-stroke' ||
            selectedTool === 'sublayer-art' ||
            selectedTool === 'eraser') && (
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
              className="absolute top-0 left-0 rounded-full border border-neutral-900/80 shadow-[0_0_0_1px_rgba(255,255,255,0.85)] pointer-events-none z-20"
            />
          </>
        )}

        {/* PRECISION EYEDROPPER 9x9 LOUPE */}
        {eyedropperLoupe && (
          <div
            style={{
              left: Math.max(76, Math.min(window.innerWidth - 76, eyedropperLoupe.clientX)),
              top: Math.max(96, eyedropperLoupe.clientY - 120),
            }}
            className="fixed -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none flex flex-col items-center gap-1.5"
          >
            <div className="relative w-24 h-24 rounded-full overflow-hidden border-[3px] border-white shadow-[0_10px_30px_rgba(0,0,0,0.85)] ring-2 ring-neutral-900">
              <div className="grid grid-cols-9 grid-rows-9 w-full h-full">
                {eyedropperLoupe.gridColors.map((c, idx) => (
                  <div
                    key={idx}
                    style={{ backgroundColor: c }}
                    className={
                      idx === 40 ? 'ring-2 ring-inset ring-white shadow-inner' : ''
                    }
                  />
                ))}
              </div>
              <div className="absolute inset-x-0 top-0 h-2.5 flex">
                <div className="flex-1" style={{ backgroundColor: eyedropperLoupe.prevHex }} />
                <div className="flex-1" style={{ backgroundColor: eyedropperLoupe.hex }} />
              </div>
            </div>
            <div className="px-2.5 py-0.5 rounded-lg bg-neutral-950/95 border border-neutral-700 text-[11px] font-mono text-white shadow flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/40"
                style={{ backgroundColor: eyedropperLoupe.hex }}
              />
              {eyedropperLoupe.hex.toUpperCase()}
            </div>
          </div>
        )}

        {/* LIVE SLIDE-TO-FILL TOLERANCE PILL */}
        {liveFillTolerance !== null && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 pointer-events-none bg-neutral-950/95 border border-sky-400/70 text-white rounded-2xl px-3.5 py-1.5 shadow-2xl flex items-center gap-2.5">
            <PaintBucket className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-semibold tabular-nums">
              Tolerancia: {liveFillTolerance} · Dilatación: {fillDilation}px
            </span>
            <span className="text-[11px] text-neutral-400">Desliza izq / der y suelta</span>
          </div>
        )}

        {/* REFERENCE WINDOW FLOATING OVERLAY */}
        {referenceWindow.open && referenceWindow.dataUrl && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            style={{
              transform: `translate(${referenceWindow.x}px, ${referenceWindow.y}px)`,
              width: referenceWindow.width,
              height: referenceWindow.height,
              opacity: referenceWindow.opacity,
            }}
            className="absolute top-0 left-0 z-25 frosted-matte border-2 border-white/20 rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
          >
            <div
              className="flex items-center justify-between px-3 py-1.5 bg-neutral-800 cursor-move"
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
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 relative overflow-hidden bg-black/40">
              <img src={referenceWindow.dataUrl} alt="Referencia" className="w-full h-full object-contain pointer-events-none" />
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1 bg-neutral-900/95 border-t border-neutral-800">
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
                className="w-5 h-5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center cursor-nwse-resize shrink-0"
                title="Redimensionar ventana"
              >
                <Maximize2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* PANEL DE EFECTOS (Movable, Collapsible, Frosted Glass) */}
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
            hasLiveOnLayer={Boolean(
              project.layers.find((l) => l.id === effectsSession.layerId)?.liveEffects
            )}
            isLoopPreviewPlaying={!effectsLoopPaused}
            onToggleLoopPreview={() => setEffectsLoopPaused((p) => !p)}
            onActivateLive={handleActivateLiveEffects}
            onClearLive={handleClearLiveEffects}
          />
        )}

        {/* MOVABLE, HIDEABLE & TOUCH-SCROLLABLE TOOL DOCK FOR ALL ACTIVE TOOLBARS */}
        <div
          style={{
            top: `${screen.isLandscapeMobile ? 6 : 10}px`,
          }}
          className="absolute inset-x-2 z-30 hidden has-[.tool-bar-slot:not(:empty)]:flex flex-col items-center pointer-events-none"
        >
          <div
            ref={toolDockInnerRef}
            style={{
              transform: `translate3d(${toolDockOffset.x}px, ${toolDockOffset.y}px, 0)`,
            }}
            className="w-full flex flex-col items-center pointer-events-none"
          >
            <div
              onPointerDown={handleToolDockDragStart}
              onDoubleClick={() => setToolDockOffset({ x: 0, y: 0 })}
              onWheel={(e) => e.stopPropagation()}
              style={{ touchAction: 'none' }}
              className="pointer-events-auto frosted-matte border border-white/20 rounded-full px-2.5 py-1 mb-1.5 flex items-center gap-2 text-[11px] text-white shadow-xl cursor-grab active:cursor-grabbing select-none"
            >
              <GripHorizontal className="w-3.5 h-3.5 text-neutral-200 shrink-0" />
              <span className="text-[10px] font-medium text-neutral-200 hidden xs:inline">
                Mover panel
              </span>
              {(Math.abs(toolDockOffset.x) > 4 || Math.abs(toolDockOffset.y) > 4) && (
                <button
                  type="button"
                  onClick={() => setToolDockOffset({ x: 0, y: 0 })}
                  className="px-1.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[10px] font-semibold studio-interactive"
                  title="Centrar panel arriba"
                >
                  Centrar
                </button>
              )}
              <button
                type="button"
                onClick={() => setToolDockHidden((h) => !h)}
                className="px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[10px] font-semibold flex items-center gap-1 studio-interactive"
                title={toolDockHidden ? 'Mostrar barra de herramientas' : 'Ocultar para ver más lienzo'}
              >
                {toolDockHidden ? (
                  <>
                    <Eye className="w-3 h-3" /> Mostrar
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3 h-3" /> Ocultar
                  </>
                )}
              </button>
            </div>
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onWheel={(e) => e.stopPropagation()}
              className={toolDockHidden ? 'tool-bar-slot hidden' : 'tool-bar-slot'}
            >
        {/* BONE PUPPET / BONE DEFORMER FLOATING CONTROL BAR */}
        {(selectedTool === 'bone-puppet' || selectedTool === 'bone-deformer') && !isPlaying && (() => {
          const anchoredIds = getEffectiveAnchoredLayerIds();
          const isCurrentAnchored = anchoredIds.includes(activeLayerId);
          const nextAnchorMode: AnchorPinMode =
            boneAnchorMode === 'free' ? 'hip' : boneAnchorMode === 'hip' ? 'feet' : 'free';
          const anchorLabel =
            boneAnchorMode === 'free' ? 'Libre' : boneAnchorMode === 'hip' ? 'Cadera' : 'Pies';
          const splitPartsCount = puppetMeshes.reduce(
            (acc, m) => Math.max(acc, m.regionCount || 1),
            1
          );
          const hasAnyCuts =
            splitPartsCount > 1 ||
            puppetMeshes.some((m) => (m.cutLines?.length || 0) > 0);
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[95vw] bg-neutral-900/95 border border-neutral-500/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
            >
              <select
                value={activeLayerId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setActiveLayerId(nextId);
                  activeLayerIdRef.current = nextId;
                }}
                className="bg-neutral-800 text-neutral-100 text-xs rounded-xl px-2 py-1.5 border border-neutral-700 min-h-[36px] max-w-[120px]"
                title="Cambiar capa activa para colocar el siguiente hueso"
              >
                {[...project.layers].reverse().map((l) => (
                  <option key={l.id} value={l.id}>
                    {anchoredIds.includes(l.id) ? `● ${l.name}` : l.name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleToggleAnchorCurrentLayer}
                className={`px-2 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                  isCurrentAnchored
                    ? 'bg-emerald-600/80 text-white'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-emerald-300'
                }`}
                title="Anclar la capa seleccionada al mismo esqueleto para mover varias capas juntas"
              >
                {isCurrentAnchored ? `Capas (${anchoredIds.length})` : '+ Capa'}
              </button>
              <button
                onClick={() => handleAutoAssembleRig('auto')}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-amber-200 whitespace-nowrap min-h-[36px]"
                title="Detectar y ensamblar automáticamente huesos en el personaje"
              >
                Auto-Rig
              </button>
              <button
                onClick={() => {
                  setBoneScissorMode(false);
                  setBoneMode('place');
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                  boneMode === 'place' && !boneScissorMode
                    ? 'bg-neutral-700 text-white'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                + Huesos ({bones.length})
              </button>
              <button
                onClick={() => {
                  setBoneScissorMode(false);
                  handleEnterBoneAnimateMode();
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                  boneMode === 'animate' && !boneScissorMode
                    ? 'bg-neutral-700 text-white'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                Mover
              </button>
              <button
                onClick={() => setShowBoneMesh((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1 ${
                  showBoneMesh
                    ? 'bg-sky-600/85 text-white'
                    : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                }`}
                title="Mostrar u ocultar la malla visual adaptada al objeto"
              >
                <Grid3x3 className="w-3.5 h-3.5" />
                <span>Malla</span>
              </button>
              <button
                onClick={() => {
                  setShowBoneMesh(true);
                  setBoneScissorMode((v) => !v);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1 ${
                  boneScissorMode
                    ? 'bg-rose-600 text-white shadow'
                    : 'bg-neutral-800 text-rose-200 hover:bg-neutral-700'
                }`}
                title="Traza una línea de tijera para dividir la malla en partes independientes"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Tijera</span>
              </button>
              {splitPartsCount > 1 && (
                <>
                  <span className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-200 text-[11px] font-semibold whitespace-nowrap">
                    Partes: {splitPartsCount}
                  </span>
                  <button
                    onClick={handleSeparateCutLayers}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600/85 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[36px]"
                    title="Convertir cada parte cortada en su propia capa independiente"
                  >
                    Separar Capas
                  </button>
                </>
              )}
              {hasAnyCuts && (
                <button
                  onClick={handleClearMeshCuts}
                  className="px-2 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-rose-300 whitespace-nowrap min-h-[36px]"
                  title="Eliminar líneas de corte y unir la malla"
                >
                  Unir
                </button>
              )}
              <button
                onClick={() => {
                  setBoneChainMode((v) => !v);
                  if (boneMode === 'place' && bones.length > 1) {
                    handleEnterBoneAnimateMode();
                  }
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1 ${
                  boneChainMode
                    ? 'bg-amber-600 text-white shadow'
                    : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                }`}
                title="Movimiento en cadena y arrastre por inercia (el cuerpo sigue al miembro arrastrado)"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Cadena</span>
              </button>
              {boneChainMode && (
                <>
                  <button
                    onClick={() => setBoneAnchorMode(nextAnchorMode)}
                    className="px-2 py-1.5 rounded-xl text-[11px] font-semibold bg-neutral-800 hover:bg-neutral-700 text-amber-300 whitespace-nowrap min-h-[36px]"
                    title="Anclaje al arrastrar: Libre / Cadera / Pies"
                  >
                    {anchorLabel}
                  </button>
                  <div
                    className="flex items-center gap-1 bg-neutral-800/80 px-2 py-1 rounded-xl min-h-[36px]"
                    title="Inercia y seguimiento en cadena"
                  >
                    <span className="text-[10px] text-neutral-400">Inercia</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={boneInertiaStrength}
                      onChange={(e) => setBoneInertiaStrength(Number(e.target.value))}
                      className="w-14 studio-slider"
                    />
                  </div>
                </>
              )}
              <button
                onClick={() => setRigInterpreterOpen((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1 ${
                  rigInterpreterOpen
                    ? 'bg-amber-500 text-black'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-amber-200'
                }`}
                title="Intérprete automático de comandos para Rig y Bones"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Intérprete</span>
              </button>
              {bones.length > 0 && (
                <>
                  {!isDrawingOnly && (
                    <button
                      onClick={() => handleGenerateInertiaSequenceFromRig(5)}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-600/85 hover:bg-amber-500 text-white whitespace-nowrap min-h-[36px]"
                      title="Generar 5 fotogramas secuenciales con seguimiento en cadena e inercia"
                    >
                      + Inercia (5F)
                    </button>
                  )}
                  {!isDrawingOnly && (
                    <button
                      onClick={handleNextBonePuppetFrame}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 hover:bg-neutral-600 text-white whitespace-nowrap min-h-[36px]"
                      title="Guardar pose y animar siguiente fotograma"
                    >
                      + Fotograma
                    </button>
                  )}
                  {boneMode === 'animate' && (
                    <button
                      onClick={handleApplyBonePuppet}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-white whitespace-nowrap min-h-[36px]"
                    >
                      Aplicar
                    </button>
                  )}
                  <button
                    onClick={clearCurrentFrameRig}
                    className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center"
                    title="Limpiar huesos del fotograma"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          );
        })()}

        {/* DEDICATED MESH SCISSOR FLOATING CONTROL BAR */}
        {selectedTool === 'mesh-scissor' && !isPlaying && (() => {
          const splitPartsCount = puppetMeshes.reduce(
            (acc, m) => Math.max(acc, m.regionCount || 1),
            1
          );
          const hasAnyCuts =
            splitPartsCount > 1 ||
            puppetMeshes.some((m) => (m.cutLines?.length || 0) > 0);
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[95vw] bg-neutral-900/95 border border-rose-500/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
            >
              <span className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-200 text-[11px] font-bold whitespace-nowrap flex items-center gap-1">
                <Scissors className="w-3.5 h-3.5" />
                Tijera de Malla
              </span>
              <select
                value={activeLayerId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setActiveLayerId(nextId);
                  activeLayerIdRef.current = nextId;
                }}
                className="bg-neutral-800 text-neutral-100 text-xs rounded-xl px-2 py-1.5 border border-neutral-700 min-h-[36px] max-w-[120px]"
                title="Capa a cortar"
              >
                {[...project.layers].reverse().map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
              <span className="text-[11px] text-neutral-300 whitespace-nowrap hidden sm:inline">
                Traza una línea sobre el objeto
              </span>
              <button
                onClick={() => setShowBoneMesh((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1 ${
                  showBoneMesh
                    ? 'bg-sky-600/85 text-white'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5" />
                <span>Malla</span>
              </button>
              {splitPartsCount > 1 && (
                <>
                  <span className="px-2 py-1 rounded-lg bg-rose-500/25 text-rose-100 text-[11px] font-semibold whitespace-nowrap">
                    Partes: {splitPartsCount}
                  </span>
                  <button
                    onClick={() => {
                      setBoneScissorMode(false);
                      setSelectedTool('bone-puppet');
                      setBoneMode('animate');
                    }}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white whitespace-nowrap min-h-[36px]"
                  >
                    Mover Partes
                  </button>
                  <button
                    onClick={handleSeparateCutLayers}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[36px]"
                  >
                    Separar Capas
                  </button>
                </>
              )}
              {hasAnyCuts && (
                <button
                  onClick={handleClearMeshCuts}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-rose-300 whitespace-nowrap min-h-[36px]"
                >
                  Quitar Cortes
                </button>
              )}
            </div>
          );
        })()}

        {/* INVERSE KINEMATICS (FABRIK IK + CHAIN INERTIA) FLOATING CONTROL BAR */}
        {selectedTool === 'inverse-kinematics' && !isPlaying && (() => {
          const anchoredIds = getEffectiveAnchoredLayerIds();
          const isCurrentAnchored = anchoredIds.includes(activeLayerId);
          const nextAnchorMode: AnchorPinMode =
            boneAnchorMode === 'free' ? 'hip' : boneAnchorMode === 'hip' ? 'feet' : 'free';
          const anchorLabel =
            boneAnchorMode === 'free' ? 'Libre' : boneAnchorMode === 'hip' ? 'Cadera' : 'Pies';
          const splitPartsCount = puppetMeshes.reduce(
            (acc, m) => Math.max(acc, m.regionCount || 1),
            1
          );
          const hasAnyCuts =
            splitPartsCount > 1 ||
            puppetMeshes.some((m) => (m.cutLines?.length || 0) > 0);
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[95vw] bg-neutral-900/95 border border-cyan-500/40 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
            >
              <span className="px-2 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 text-[11px] font-bold whitespace-nowrap">
                IK
              </span>
              <select
                value={activeLayerId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setActiveLayerId(nextId);
                  activeLayerIdRef.current = nextId;
                }}
                className="bg-neutral-800 text-neutral-100 text-xs rounded-xl px-2 py-1.5 border border-neutral-700 min-h-[36px] max-w-[120px]"
                title="Cambiar capa activa para colocar el siguiente hueso"
              >
                {[...project.layers].reverse().map((l) => (
                  <option key={l.id} value={l.id}>
                    {anchoredIds.includes(l.id) ? `● ${l.name}` : l.name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleToggleAnchorCurrentLayer}
                className={`px-2 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                  isCurrentAnchored
                    ? 'bg-emerald-600/80 text-white'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-emerald-300'
                }`}
                title="Anclar la capa seleccionada al mismo esqueleto IK"
              >
                {isCurrentAnchored ? `Capas (${anchoredIds.length})` : '+ Capa'}
              </button>
              <button
                onClick={() => {
                  setBoneScissorMode(false);
                  setBoneMode('place');
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                  boneMode === 'place' && !boneScissorMode
                    ? 'bg-cyan-600 text-white'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                + Huesos ({bones.length})
              </button>
              <button
                onClick={handleAutoDetectIkBones}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-cyan-200 whitespace-nowrap min-h-[36px]"
                title="Detectar automáticamente 13 articulaciones del personaje"
              >
                Detectar 13 Juntas
              </button>
              <button
                onClick={() => {
                  setBoneScissorMode(false);
                  handleEnterBoneAnimateMode();
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                  boneMode === 'animate' && !boneScissorMode
                    ? 'bg-cyan-600 text-white'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                Mover IK
              </button>
              <button
                onClick={() => setShowBoneMesh((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1 ${
                  showBoneMesh
                    ? 'bg-sky-600/85 text-white'
                    : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                }`}
                title="Mostrar u ocultar la malla adaptada al objeto"
              >
                <Grid3x3 className="w-3.5 h-3.5" />
                <span>Malla</span>
              </button>
              <button
                onClick={() => {
                  setShowBoneMesh(true);
                  setBoneScissorMode((v) => !v);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1 ${
                  boneScissorMode
                    ? 'bg-rose-600 text-white shadow'
                    : 'bg-neutral-800 text-rose-200 hover:bg-neutral-700'
                }`}
                title="Dividir la malla con una línea de tijera"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Tijera</span>
              </button>
              {splitPartsCount > 1 && (
                <button
                  onClick={handleSeparateCutLayers}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600/85 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[36px]"
                >
                  Separar Capas
                </button>
              )}
              {hasAnyCuts && (
                <button
                  onClick={handleClearMeshCuts}
                  className="px-2 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-rose-300 whitespace-nowrap min-h-[36px]"
                >
                  Unir
                </button>
              )}
              <button
                onClick={() => setBoneChainMode((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1 ${
                  boneChainMode
                    ? 'bg-amber-600 text-white shadow'
                    : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                }`}
                title="Activar movimiento en cadena e inercia al arrastrar"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Cadena</span>
              </button>
              {boneChainMode ? (
                <button
                  onClick={() => setBoneAnchorMode(nextAnchorMode)}
                  className="px-2 py-1.5 rounded-xl text-[11px] font-semibold bg-neutral-800 hover:bg-neutral-700 text-amber-300 whitespace-nowrap min-h-[36px]"
                  title="Anclaje en modo Cadena: Libre / Cadera / Pies"
                >
                  {anchorLabel}
                </button>
              ) : (
                <button
                  onClick={() => setIkPinRoot((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                    ikPinRoot
                      ? 'bg-emerald-600/80 text-white'
                      : 'bg-neutral-800 text-neutral-300'
                  }`}
                  title="Anclar articulación raíz al arrastrar extremidades"
                >
                  {ikPinRoot ? 'Raíz Fija' : 'Raíz Libre'}
                </button>
              )}
              <button
                onClick={() => setRigInterpreterOpen((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1 ${
                  rigInterpreterOpen
                    ? 'bg-amber-500 text-black'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-amber-200'
                }`}
                title="Intérprete automático de comandos para Rig y Bones"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Intérprete</span>
              </button>
              {bones.length > 0 && (
                <>
                  <button
                    onClick={handleResetIkPose}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 whitespace-nowrap min-h-[36px]"
                  >
                    Restaurar Pose
                  </button>
                  {!isDrawingOnly && (
                    <button
                      onClick={handleNextBonePuppetFrame}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white whitespace-nowrap min-h-[36px]"
                    >
                      + Fotograma
                    </button>
                  )}
                  {boneMode === 'animate' && (
                    <button
                      onClick={handleApplyBonePuppet}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[36px]"
                    >
                      Aplicar
                    </button>
                  )}
                  <button
                    onClick={clearCurrentFrameRig}
                    className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 min-h-[36px] min-w-[36px] flex items-center justify-center"
                    title="Limpiar esqueleto IK del fotograma"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          );
        })()}

        {/* FLOATING AUTOMATIC RIG & BONES INTERPRETER DRAWER */}
        {rigInterpreterOpen &&
          (selectedTool === 'bone-puppet' ||
            selectedTool === 'bone-deformer' ||
            selectedTool === 'inverse-kinematics' ||
            selectedTool === 'mesh-scissor') &&
          !isPlaying &&
          (() => {
            const livePlan = interpretRigCommand(rigInterpreterPrompt, bones);
            return (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute top-16 left-1/2 -translate-x-1/2 w-[92vw] max-w-md bg-neutral-950/95 border border-amber-400/50 rounded-2xl p-3 shadow-2xl z-30 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <Sparkles className="w-4 h-4" />
                    <span>Intérprete Automático Rig y Bones</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRigInterpreterOpen(false)}
                    className="p-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={rigInterpreterPrompt}
                    onChange={(e) => setRigInterpreterPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleExecuteRigInterpreter(rigInterpreterPrompt);
                    }}
                    placeholder='Ej: "Arrastra por el brazo derecho con inercia"'
                    className="flex-1 bg-neutral-900 border border-neutral-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    disabled={!livePlan.understood}
                    onClick={() => handleExecuteRigInterpreter(rigInterpreterPrompt)}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-xs font-semibold"
                  >
                    Aplicar
                  </button>
                </div>

                <div className="px-2.5 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 text-[11px] flex items-center justify-between gap-2">
                  <span className={livePlan.understood ? 'text-emerald-300 font-medium' : 'text-neutral-400'}>
                    {livePlan.title}
                  </span>
                  {livePlan.understood && (
                    <span className="font-mono text-amber-300 shrink-0">{livePlan.confidence}%</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Ensamblar Bípedo', cmd: 'Ensambla huesos al personaje con cadena e inercia' },
                    { label: 'Cadena 6 Huesos', cmd: 'Crea una cadena de 6 huesos con inercia alta' },
                    { label: 'Arrastrar Brazo Der', cmd: 'Arrastra por el brazo derecho con inercia alta' },
                    { label: 'Pies Fijos + Jalar', cmd: 'Pon pies fijos y jala el brazo izquierdo hacia arriba' },
                    { label: '+ 6 Frames Inercia', cmd: 'Arrastra por el brazo derecho y genera 6 fotogramas de seguimiento' },
                    { label: 'Saludar', cmd: 'Haz que el personaje salude en cadena' },
                  ].map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => {
                        setRigInterpreterPrompt(q.cmd);
                        handleExecuteRigInterpreter(q.cmd);
                      }}
                      className="px-2 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] font-medium text-neutral-300"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

        {/* HIERARCHICAL LAYER PEGS FLOATING CONTROL BAR */}
        {selectedTool === 'pegs' && !isPlaying && (() => {
          const activeLayer = project.layers.find((l) => l.id === activeLayerId);
          const currFrame = project.frames[currentFrameIndex];
          const effPeg = activeLayer ? getEffectiveLayerPeg(activeLayer, currFrame?.pegPoses) : null;
          const validParents = project.layers.filter(
            (l) => l.id !== activeLayerId && !wouldCreatePegCycle(project.layers, activeLayerId, l.id)
          );
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[95vw] bg-neutral-900/95 border border-emerald-500/40 rounded-2xl px-2.5 py-1.5 flex items-center gap-2 shadow-2xl z-30 overflow-x-auto"
            >
              <span className="px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-bold whitespace-nowrap">
                Peg · {activeLayer?.name || 'Capa'}
              </span>
              <select
                value={activeLayer?.peg?.parentLayerId || ''}
                onChange={(e) => handleSetLayerPegParent(e.target.value || null)}
                className="bg-neutral-800 text-neutral-100 text-xs rounded-xl px-2 py-1.5 border border-neutral-700 min-h-[34px] max-w-[140px]"
                title="Capa padre en jerarquía Peg"
              >
                <option value="">Sin padre (Raíz)</option>
                {validParents.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    Padre: {pl.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setPegMode('transform')}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[34px] ${
                  pegMode === 'transform'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                Mover / Rotar
              </button>
              <button
                onClick={() => setPegMode('pivot')}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[34px] ${
                  pegMode === 'pivot'
                    ? 'bg-amber-600 text-white'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                Pivote
              </button>
              {effPeg && (
                <label className="flex items-center gap-1.5 text-[11px] text-neutral-300 whitespace-nowrap bg-neutral-800/80 px-2 py-1 rounded-xl">
                  <span>Escala</span>
                  <input
                    type="range"
                    min={0.3}
                    max={2.5}
                    step={0.05}
                    value={effPeg.scaleX}
                    onChange={(e) => {
                      const s = parseFloat(e.target.value) || 1;
                      updateActiveLayerPegPose(() => ({ scaleX: s, scaleY: s }), false);
                    }}
                    onPointerUp={() => commitLiveStateSnapshot()}
                    className="w-16 accent-emerald-400"
                  />
                  <span className="tabular-nums w-8 text-right">{effPeg.scaleX.toFixed(2)}x</span>
                </label>
              )}
              <button
                onClick={handleResetActivePeg}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 whitespace-nowrap min-h-[34px]"
              >
                Restaurar
              </button>
              {!isDrawingOnly && (
                <button
                  onClick={handleNextPegFrame}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white whitespace-nowrap min-h-[34px]"
                  title="Duplicar pose de Pegs al siguiente fotograma"
                >
                  + Fotograma
                </button>
              )}
              <button
                onClick={() => setSelectedTool('pencil')}
                className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 min-h-[34px] min-w-[34px] flex items-center justify-center"
                title="Salir de Pegs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })()}

        {/* Floating Selection Action Strip */}
        {selection &&
          selectedTool !== 'marquee' &&
          selectedTool !== 'transform' &&
          selectedTool !== 'mesh-warp' &&
          selectedTool !== 'body-motion' &&
          selectedTool !== 'motion-path' &&
          selectedTool !== 'trajectory-tracer' &&
          selectedTool !== 'smart-light' &&
          selectedTool !== 'effects' &&
          selectedTool !== 'auto-fill' &&
          !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[95vw] bg-neutral-900/95 border border-neutral-700 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[36px] whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5 text-neutral-300" /> Copiar
            </button>
            <button
              onClick={handleDuplicateSelectionInPlace}
              className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[36px] whitespace-nowrap shrink-0"
              title="Duplicar selección en su sitio y mover"
            >
              <CopyPlus className="w-3.5 h-3.5 text-sky-300" /> Duplicar
            </button>
            <button
              onClick={handleFlipSelectionHorizontal}
              className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[36px] whitespace-nowrap shrink-0"
              title="Voltear selección horizontalmente"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5 text-amber-300" /> Voltear H
            </button>
            <button
              onClick={handleQuickShadowSelection}
              className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[36px] whitespace-nowrap shrink-0"
              title="Añadir sombra rápida debajo de la selección"
            >
              <CloudSun className="w-3.5 h-3.5 text-purple-300" /> Sombra
            </button>
            {clipboard && (
              <button
                onClick={handlePaste}
                className="px-3 py-1.5 bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[36px] whitespace-nowrap shrink-0"
              >
                <ClipboardPaste className="w-3.5 h-3.5" /> Pegar
              </button>
            )}
            <button
              onClick={() => setMaterialsOpen(true)}
              className="px-3 py-1.5 bg-neutral-700 hover:bg-neutral-600 border border-neutral-500/60 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 min-h-[36px] whitespace-nowrap shrink-0 studio-interactive"
              title="Guardar selección como material"
            >
              <Package className="w-3.5 h-3.5 text-neutral-200" /> Guardar Material
            </button>
            <button
              onClick={handleCutSelection}
              className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[36px] whitespace-nowrap shrink-0"
            >
              <Scissors className="w-3.5 h-3.5" /> Borrar
            </button>
            <button
              onClick={() => setSelection(null)}
              className="p-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-xl min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[95vw] bg-neutral-900/95 border border-neutral-500/60 text-white rounded-2xl px-3 py-1.5 flex items-center gap-2.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="text-xs font-medium whitespace-nowrap hidden md:inline">Arrastra para mover</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-mono text-neutral-300 tabular-nums">
                Esc {Math.round(pasteScale * 100)}%
              </span>
              <input
                type="range"
                min={0.1}
                max={3.5}
                step={0.05}
                value={pasteScale}
                onChange={(e) => handleScaleFloatingPaste(Number(e.target.value))}
                onPointerUp={commitLiveStateSnapshot}
                onPointerCancel={commitLiveStateSnapshot}
                className="w-20 sm:w-24 studio-slider"
                title="Escalar elemento"
              />
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-mono text-neutral-300 tabular-nums">
                Op {Math.round(pasteOpacity * 100)}%
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={pasteOpacity}
                onChange={(e) => handleOpacityFloatingPaste(Number(e.target.value))}
                onPointerUp={commitLiveStateSnapshot}
                onPointerCancel={commitLiveStateSnapshot}
                className="w-16 sm:w-20 studio-slider"
                title="Opacidad del elemento"
              />
            </div>
            <button
              onClick={() => {
                commitLiveStateSnapshot();
                activateTransformTool('uniform');
              }}
              className="px-2.5 py-1 bg-neutral-800/80 hover:bg-neutral-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[34px] whitespace-nowrap shrink-0"
              title="Girar, inclinar o deformar en 3D"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Rotar/3D
            </button>
            <button
              onClick={() => {
                setFloatingPasteId(null);
                commitLiveStateSnapshot();
              }}
              className="px-3 py-1 bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold rounded-xl flex items-center gap-1 min-h-[34px] whitespace-nowrap shrink-0"
            >
              <Check className="w-3.5 h-3.5" /> Fijar
            </button>
          </div>
        )}

        {/* MOVER OBJETO FLOATING CONTROL BAR (Arriba/Abajo, Izq/Der, Rotación y Bucle Automático) */}
        {(selectedTool === 'move-object' || moveObjectPinned) && !isPlaying && (() => {
          const lt = getActiveLayerLiveTransform();
          const activeLayerObj = project.layers.find((l) => l.id === activeLayerId);
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 w-[96vw] max-w-xl bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl p-2.5 shadow-2xl z-30 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Move className="w-4 h-4 text-neutral-300 shrink-0" />
                  <span className="text-xs font-bold text-white truncate">
                    Mover Objeto · {activeLayerObj?.name || 'Capa'} (F{currentFrameIndex + 1})
                  </span>
                  <button
                    onClick={() => setMoveObjectPanelExpanded((v) => !v)}
                    className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] font-semibold text-neutral-300"
                  >
                    {moveObjectPanelExpanded ? 'Ocultar' : 'Controles'}
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {selectedTool !== 'move-object' && (
                    <button
                      onClick={() => handleSelectToolUnified('move-object')}
                      className="px-2 py-1 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-[11px] font-semibold min-h-[34px] flex items-center gap-1"
                      title="Activar arrastre directo en el lienzo"
                    >
                      <Move className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Arrastrar</span>
                    </button>
                  )}
                  <button
                    onClick={() => setMoveObjectPinned((p) => !p)}
                    className={`px-2 py-1 rounded-xl border text-[11px] font-semibold min-h-[34px] flex items-center gap-1 ${
                      moveObjectPinned
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-300'
                    }`}
                    title="Mantener este panel fijo en todos los fotogramas aunque cambies de herramienta"
                  >
                    {moveObjectPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{moveObjectPinned ? 'Fijado' : 'Fijar Panel'}</span>
                  </button>
                  <button
                    onClick={handleResetMoveObject}
                    className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px] min-w-[34px] flex items-center justify-center"
                    title="Restablecer posición, rotación y bucle"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleBakeMoveObjectPosition}
                    className="px-2.5 py-1 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold min-h-[34px] flex items-center gap-1"
                    title="Fijar posición actual en el fotograma"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Fijar</span>
                  </button>
                  <button
                    onClick={() => {
                      setMoveObjectPinned(false);
                      if (selectedTool === 'move-object') setSelectedTool('pencil');
                    }}
                    className="px-2.5 py-1 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold min-h-[34px]"
                    title="Cerrar panel de Mover Objeto y volver al pincel"
                  >
                    Listo
                  </button>
                </div>
              </div>

              {moveObjectPanelExpanded && (
                <div className="space-y-2 pt-1 border-t border-neutral-800">
                  {/* Directional D-Pad + Rotation + Scale */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                      <button
                        onPointerDown={() => startMoveRepeat(-6, 0)}
                        onPointerUp={() => stopMoveRepeat(true)}
                        onPointerLeave={() => stopMoveRepeat(true)}
                        onPointerCancel={() => stopMoveRepeat(true)}
                        className="w-9 h-9 rounded-lg bg-neutral-800 hover:bg-neutral-800/40 active:bg-neutral-700 text-white flex items-center justify-center"
                        title="Mover izquierda"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        onPointerDown={() => startMoveRepeat(0, -6)}
                        onPointerUp={() => stopMoveRepeat(true)}
                        onPointerLeave={() => stopMoveRepeat(true)}
                        onPointerCancel={() => stopMoveRepeat(true)}
                        className="w-9 h-9 rounded-lg bg-neutral-800 hover:bg-neutral-800/40 active:bg-neutral-700 text-white flex items-center justify-center"
                        title="Mover arriba"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        onPointerDown={() => startMoveRepeat(0, 6)}
                        onPointerUp={() => stopMoveRepeat(true)}
                        onPointerLeave={() => stopMoveRepeat(true)}
                        onPointerCancel={() => stopMoveRepeat(true)}
                        className="w-9 h-9 rounded-lg bg-neutral-800 hover:bg-neutral-800/40 active:bg-neutral-700 text-white flex items-center justify-center"
                        title="Mover abajo"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        onPointerDown={() => startMoveRepeat(6, 0)}
                        onPointerUp={() => stopMoveRepeat(true)}
                        onPointerLeave={() => stopMoveRepeat(true)}
                        onPointerCancel={() => stopMoveRepeat(true)}
                        className="w-9 h-9 rounded-lg bg-neutral-800 hover:bg-neutral-800/40 active:bg-neutral-700 text-white flex items-center justify-center"
                        title="Mover derecha"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex-1 min-w-[170px] bg-neutral-950 px-2.5 py-1.5 rounded-xl border border-neutral-800 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-neutral-300 flex items-center gap-1">
                          <RotateCw className="w-3 h-3 text-neutral-300" /> Rotación
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() =>
                              updateActiveLayerLiveTransform(
                                (c) => ({
                                  ...c,
                                  rotation: Math.max(-180, Math.round(c.rotation - 15)),
                                }),
                                true
                              )
                            }
                            className="px-1.5 py-0.5 rounded bg-neutral-800 text-[10px] font-mono text-neutral-200"
                          >
                            -15°
                          </button>
                          <span className="font-mono tabular-nums text-neutral-300 w-10 text-center">
                            {Math.round(lt.rotation)}°
                          </span>
                          <button
                            onClick={() =>
                              updateActiveLayerLiveTransform(
                                (c) => ({
                                  ...c,
                                  rotation: Math.min(180, Math.round(c.rotation + 15)),
                                }),
                                true
                              )
                            }
                            className="px-1.5 py-0.5 rounded bg-neutral-800 text-[10px] font-mono text-neutral-200"
                          >
                            +15°
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={1}
                        value={lt.rotation}
                        onChange={(e) =>
                          updateActiveLayerLiveTransform((c) => ({
                            ...c,
                            rotation: Number(e.target.value),
                          }))
                        }
                        onPointerUp={commitLiveStateSnapshot}
                        onPointerCancel={commitLiveStateSnapshot}
                        className="w-full studio-slider"
                      />
                    </div>

                    <div className="w-32 bg-neutral-950 px-2.5 py-1.5 rounded-xl border border-neutral-800 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-neutral-300">Escala</span>
                        <span className="font-mono tabular-nums text-neutral-300">
                          {Math.round((lt.scale || 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.25}
                        max={2.5}
                        step={0.05}
                        value={lt.scale || 1}
                        onChange={(e) =>
                          updateActiveLayerLiveTransform((c) => ({
                            ...c,
                            scale: Number(e.target.value),
                          }))
                        }
                        onPointerUp={commitLiveStateSnapshot}
                        onPointerCancel={commitLiveStateSnapshot}
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>

                  {/* Autonomous Real-Time Loop Motion */}
                  <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-2 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() =>
                          updateActiveLayerLiveTransform(
                            (c) => ({
                              ...c,
                              motionLoop: {
                                ...c.motionLoop,
                                enabled: !c.motionLoop.enabled,
                                mode:
                                  c.motionLoop.mode === 'none'
                                    ? 'vertical'
                                    : c.motionLoop.mode,
                              },
                            }),
                            true
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border ${
                          lt.motionLoop?.enabled
                            ? 'bg-neutral-700 border-neutral-400 text-white'
                            : 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:bg-neutral-800'
                        }`}
                      >
                        <InfinityIcon className="w-3.5 h-3.5" />
                        <span>
                          {lt.motionLoop?.enabled
                            ? 'Bucle Movimiento: ON'
                            : 'Activar Bucle Automático'}
                        </span>
                      </button>

                      <span className="text-[10px] font-mono text-neutral-400">
                        X:{Math.round(lt.offsetX)} Y:{Math.round(lt.offsetY)}
                      </span>
                    </div>

                    {lt.motionLoop?.enabled && (
                      <>
                        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                          {(
                            [
                              { id: 'vertical', label: 'Arriba/Abajo' },
                              { id: 'horizontal', label: 'Izq/Der' },
                              { id: 'circle', label: 'Órbita' },
                              { id: 'figure8', label: 'Figura 8' },
                              { id: 'rotate', label: 'Rotar 360°' },
                              { id: 'swing', label: 'Vaivén' },
                              ...(lt.motionLoop.customPath && lt.motionLoop.customPath.length >= 2
                                ? [{ id: 'custom-path' as LayerObjectMotionMode, label: 'Trazo Propio' }]
                                : []),
                            ] as { id: LayerObjectMotionMode; label: string }[]
                          ).map((m) => (
                            <button
                              key={m.id}
                              onClick={() =>
                                updateActiveLayerLiveTransform(
                                  (c) => ({
                                    ...c,
                                    motionLoop: { ...c.motionLoop, enabled: true, mode: m.id },
                                  }),
                                  true
                                )
                              }
                              className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                                lt.motionLoop.mode === m.id
                                  ? 'bg-neutral-700 text-white'
                                  : 'bg-neutral-800 text-neutral-300 hover:text-white'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {lt.motionLoop.mode === 'swing' ? (
                            <div>
                              <div className="flex justify-between text-[10px] mb-0.5">
                                <span className="text-neutral-300">Ángulo Vaivén</span>
                                <span className="font-mono text-neutral-300">
                                  {lt.motionLoop.rotateAngle}°
                                </span>
                              </div>
                              <input
                                type="range"
                                min={4}
                                max={90}
                                value={lt.motionLoop.rotateAngle}
                                onChange={(e) =>
                                  updateActiveLayerLiveTransform((c) => ({
                                    ...c,
                                    motionLoop: {
                                      ...c.motionLoop,
                                      rotateAngle: Number(e.target.value),
                                    },
                                  }))
                                }
                                onPointerUp={commitLiveStateSnapshot}
                                onPointerCancel={commitLiveStateSnapshot}
                                className="w-full studio-slider"
                              />
                            </div>
                          ) : lt.motionLoop.mode !== 'rotate' ? (
                            <div>
                              <div className="flex justify-between text-[10px] mb-0.5">
                                <span className="text-neutral-300">Rango / Amplitud</span>
                                <span className="font-mono text-neutral-300">
                                  {lt.motionLoop.mode === 'horizontal'
                                    ? lt.motionLoop.amplitudeX
                                    : lt.motionLoop.amplitudeY}
                                  px
                                </span>
                              </div>
                              <input
                                type="range"
                                min={4}
                                max={180}
                                value={
                                  lt.motionLoop.mode === 'horizontal'
                                    ? lt.motionLoop.amplitudeX
                                    : lt.motionLoop.amplitudeY
                                }
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  updateActiveLayerLiveTransform((c) => ({
                                    ...c,
                                    motionLoop: {
                                      ...c.motionLoop,
                                      amplitudeX:
                                        c.motionLoop.mode === 'vertical'
                                          ? c.motionLoop.amplitudeX
                                          : v,
                                      amplitudeY:
                                        c.motionLoop.mode === 'horizontal'
                                          ? c.motionLoop.amplitudeY
                                          : v,
                                    },
                                  }));
                                }}
                                onPointerUp={commitLiveStateSnapshot}
                                onPointerCancel={commitLiveStateSnapshot}
                                className="w-full studio-slider"
                              />
                            </div>
                          ) : (
                            <div className="text-[10px] text-neutral-400 flex items-center">
                              Rotación continua 360° en tiempo real
                            </div>
                          )}

                          <div>
                            <div className="flex justify-between text-[10px] mb-0.5">
                              <span className="text-neutral-300">Velocidad</span>
                              <span className="font-mono text-neutral-300">
                                {lt.motionLoop.speed.toFixed(1)}x
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.2}
                              max={3}
                              step={0.1}
                              value={lt.motionLoop.speed}
                              onChange={(e) =>
                                updateActiveLayerLiveTransform((c) => ({
                                  ...c,
                                  motionLoop: {
                                    ...c.motionLoop,
                                    speed: Number(e.target.value),
                                  },
                                }))
                              }
                              onPointerUp={commitLiveStateSnapshot}
                              onPointerCancel={commitLiveStateSnapshot}
                              className="w-full studio-slider"
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* TRANSFORM FLOATING CONTROL BAR */}
        {selectedTool === 'transform' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[95vw] bg-neutral-900/95 border border-neutral-500/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            {([
              { id: 'uniform', label: 'Fijo (Escala+Giro)' },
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
                      ? 'bg-neutral-700 text-white'
                      : m.id === 'building' || m.id === 'tube' || m.id === 'planet'
                      ? 'bg-neutral-700 text-white'
                      : 'bg-neutral-700 text-white'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {m.label}
              </button>
            ))}
            {transformSession ? (
              <>
                <button
                  onClick={handleResetTransform}
                  className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
                  title="Restablecer malla"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={handleApplyTransform}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 hover:bg-neutral-600 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar
                </button>
              </>
            ) : (
              <span className="px-2 py-1 text-[11px] text-neutral-400 whitespace-nowrap shrink-0">
                F{currentFrameIndex + 1} · Sin trazos en capa
              </span>
            )}
            <button
              onClick={() => {
                setTransformSession(null);
                setSelectedTool('pencil');
              }}
              className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
              title="Cancelar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ROTATE 3D -> 2D INTERPRETER FLOATING CONTROL BAR */}
        {selectedTool === 'rotate-3d-2d' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-700 rounded-2xl px-3 py-2 flex flex-col gap-2 shadow-2xl z-30"
          >
            {rotate3D2DSession && (
              <>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-200 whitespace-nowrap">
                    <Rotate3d className="w-4 h-4" />
                    Rotar 3D → 2D
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {[
                      { label: 'Frontal', pitch: 0, yaw: 0, roll: 0 },
                      { label: '3/4 Der', pitch: -10, yaw: 34, roll: 0 },
                      { label: '3/4 Izq', pitch: -10, yaw: -34, roll: 0 },
                      { label: 'Picado', pitch: 38, yaw: 18, roll: 0 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setRotate3D2DSession((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  pitchDeg: preset.pitch,
                                  yawDeg: preset.yaw,
                                  rollDeg: preset.roll,
                                }
                              : null
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] font-semibold text-neutral-200 min-h-[30px]"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setRotate3D2DSession((prev) =>
                        prev ? { ...prev, showWireframe: !prev.showWireframe } : null
                      )
                    }
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[30px] ${
                      rotate3D2DSession.showWireframe
                        ? 'bg-neutral-700 text-white'
                        : 'bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    Malla 3D
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRotate3D2DSession((prev) =>
                        prev
                          ? {
                              ...prev,
                              pitchDeg: 0,
                              yawDeg: 0,
                              rollDeg: 0,
                              perspective: 45,
                              scale: 1,
                              offsetX: 0,
                              offsetY: 0,
                              extrudeDepth: 0,
                            }
                          : null
                      )
                    }
                    className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px] min-w-[34px] flex items-center justify-center"
                    title="Restablecer rotación 3D"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyRotate3D2D}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 hover:bg-neutral-600 text-white whitespace-nowrap min-h-[34px] flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Aplicar 1F
                  </button>
                  {!isDrawingOnly && (
                    <div className="flex items-center gap-1 bg-neutral-950 border border-neutral-800 rounded-xl px-1.5 py-0.5">
                      <select
                        value={rotate3DSeqCount}
                        onChange={(e) => setRotate3DSeqCount(Number(e.target.value))}
                        className="bg-transparent text-[11px] font-mono text-neutral-200 outline-none py-1"
                        title="Fotogramas de secuencia 3D"
                      >
                        {[4, 6, 8, 12, 16, 24].map((n) => (
                          <option key={n} value={n} className="bg-neutral-900">
                            {n}F
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleGenerateRotate3D2DSequence}
                        className="px-2 py-1 rounded-lg bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[30px]"
                      >
                        Secuencia 3D
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setRotate3D2DSession(null);
                      setSelectedTool('pencil');
                    }}
                    className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 min-h-[34px] min-w-[34px] flex items-center justify-center"
                    title="Cancelar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[10px]">
                  <label className="flex flex-col gap-0.5 bg-neutral-950 border border-neutral-800 rounded-xl px-2 py-1.5">
                    <span className="flex justify-between text-neutral-300">
                      <span>Pitch X</span>
                      <span className="font-mono tabular-nums">{rotate3D2DSession.pitchDeg}°</span>
                    </span>
                    <input
                      type="range"
                      min={-85}
                      max={85}
                      step={1}
                      value={rotate3D2DSession.pitchDeg}
                      onChange={(e) =>
                        setRotate3D2DSession((p) => (p ? { ...p, pitchDeg: Number(e.target.value) } : null))
                      }
                      className="w-full studio-slider"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 bg-neutral-950 border border-neutral-800 rounded-xl px-2 py-1.5">
                    <span className="flex justify-between text-neutral-300">
                      <span>Yaw Y</span>
                      <span className="font-mono tabular-nums">{rotate3D2DSession.yawDeg}°</span>
                    </span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={rotate3D2DSession.yawDeg}
                      onChange={(e) =>
                        setRotate3D2DSession((p) => (p ? { ...p, yawDeg: Number(e.target.value) } : null))
                      }
                      className="w-full studio-slider"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 bg-neutral-950 border border-neutral-800 rounded-xl px-2 py-1.5">
                    <span className="flex justify-between text-neutral-300">
                      <span>Roll Z</span>
                      <span className="font-mono tabular-nums">{rotate3D2DSession.rollDeg}°</span>
                    </span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={rotate3D2DSession.rollDeg}
                      onChange={(e) =>
                        setRotate3D2DSession((p) => (p ? { ...p, rollDeg: Number(e.target.value) } : null))
                      }
                      className="w-full studio-slider"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 bg-neutral-950 border border-neutral-800 rounded-xl px-2 py-1.5">
                    <span className="flex justify-between text-neutral-300">
                      <span>Persp. FOV</span>
                      <span className="font-mono tabular-nums">{rotate3D2DSession.perspective}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={rotate3D2DSession.perspective}
                      onChange={(e) =>
                        setRotate3D2DSession((p) => (p ? { ...p, perspective: Number(e.target.value) } : null))
                      }
                      className="w-full studio-slider"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 bg-neutral-950 border border-neutral-800 rounded-xl px-2 py-1.5 col-span-2 sm:col-span-1">
                    <span className="flex justify-between text-neutral-300">
                      <span>Grosor 2.5D</span>
                      <span className="font-mono tabular-nums">{rotate3D2DSession.extrudeDepth}px</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      value={rotate3D2DSession.extrudeDepth}
                      onChange={(e) =>
                        setRotate3D2DSession((p) => (p ? { ...p, extrudeDepth: Number(e.target.value) } : null))
                      }
                      className="w-full studio-slider"
                    />
                  </label>
                </div>
              </>
            )}
          </div>
        )}

        {/* MOTION PATH (MOVIMIENTO AUTOMÁTICO) FLOATING CONTROL BAR */}
        {selectedTool === 'motion-path' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            {motionPath ? (
              <>
                <div className="flex items-center gap-1 bg-neutral-950 rounded-xl p-1 border border-neutral-800 shrink-0">
                  <button
                    onClick={() =>
                      setMotionPath((p) => (p ? { ...p, motionMode: 'move' } : null))
                    }
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap min-h-[34px] ${
                      motionPath.motionMode === 'move'
                        ? 'bg-neutral-700 text-white'
                        : 'text-neutral-300 hover:bg-neutral-800'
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
                        ? 'bg-neutral-700 text-white'
                        : 'text-neutral-300 hover:bg-neutral-800'
                    }`}
                    title="Ondeo automático de capa o bandera"
                  >
                    <Wind className="w-3.5 h-3.5" />
                    <span>Capa/Bandera</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 bg-neutral-950 rounded-xl p-1 border border-neutral-800 shrink-0">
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
                          active ? 'bg-neutral-700 text-white' : 'text-neutral-300 hover:bg-neutral-800'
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
                  <div className="flex items-center gap-1 bg-neutral-950 rounded-xl p-1 border border-neutral-500/40 shrink-0">
                    <button
                      onClick={handleAddCurveControlPoint}
                      disabled={motionPath.controlPoints.length >= 5}
                      className="px-2 py-1 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 disabled:opacity-40 text-white text-[11px] font-semibold whitespace-nowrap min-h-[32px]"
                      title="Añadir nodo deformable"
                    >
                      +Nodo
                    </button>
                    {motionPath.controlPoints.length > 1 && (
                      <button
                        onClick={handleRemoveCurveControlPoint}
                        className="px-2 py-1 rounded-lg bg-neutral-800 text-neutral-300 text-[11px] font-semibold min-h-[32px]"
                        title="Quitar último nodo"
                      >
                        -
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1 bg-neutral-950 rounded-xl p-1 border border-neutral-800 shrink-0">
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
                    className="w-7 h-7 rounded-lg bg-neutral-800 text-neutral-200 flex items-center justify-center text-xs font-bold"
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
                    className="w-7 h-7 rounded-lg bg-neutral-800 text-neutral-200 flex items-center justify-center text-xs font-bold"
                  >
                    +
                  </button>
                </div>

                {motionPath.selectedFrameSlot !== null && (
                  <span className="px-2 py-1 rounded-lg bg-neutral-800/20 border border-neutral-400/50 text-neutral-300 text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0">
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
                    className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 min-h-[34px] min-w-[34px] flex items-center justify-center shrink-0"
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
                  className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 text-neutral-200 whitespace-nowrap min-h-[36px]"
                >
                  {motionPath.easing === 'linear' ? 'Lineal' : 'Suave'}
                </button>

                <button
                  onClick={handleGenerateMotionFrames}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 hover:bg-neutral-600 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" /> Animar
                </button>
              </>
            ) : (
              <button
                onClick={() => activateMotionPathTool()}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 text-white whitespace-nowrap min-h-[36px]"
              >
                Detectar dibujo
              </button>
            )}
            <button
              onClick={() => {
                setMotionPath(null);
                setSelectedTool('pencil');
              }}
              className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
              title="Salir de movimiento automático"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TRAJECTORY TRACER (HERRAMIENTA DE TRAZADOR DE TRAYECTORIAS) FLOATING CONTROL BAR */}
        {selectedTool === 'trajectory-tracer' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 border border-cyan-500/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            {trajectorySession ? (
              <>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-cyan-950/70 border border-cyan-500/40 text-cyan-200 text-[11px] font-semibold whitespace-nowrap shrink-0">
                  <Route className="w-3.5 h-3.5 text-cyan-300" />
                  <span>{trajectorySession.detectedShapeLabel}</span>
                </div>

                {trajectorySession.nearbyStrokeCandidate && (
                  <button
                    onClick={handleAdoptNearbyStroke}
                    className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-violet-600 hover:bg-violet-500 text-white whitespace-nowrap min-h-[34px] shrink-0"
                    title="Detectar la forma del trazo ya dibujado al lado del objeto"
                  >
                    Usar trazo al lado
                  </button>
                )}

                {trajectorySession.exactPath.length >= 2 && (
                  <>
                    <div className="flex items-center gap-1 bg-neutral-950 rounded-xl p-1 border border-neutral-800 shrink-0">
                      <button
                        onClick={() =>
                          setTrajectorySession((p) =>
                            p
                              ? {
                                  ...p,
                                  anchorMode:
                                    p.anchorMode === 'from-object' ? 'on-stroke' : 'from-object',
                                }
                              : null
                          )
                        }
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 whitespace-nowrap min-h-[30px]"
                        title="Cambiar si la trayectoria empieza desde el objeto o sobre las coordenadas del trazo"
                      >
                        {trajectorySession.anchorMode === 'from-object'
                          ? 'Desde objeto'
                          : 'Sobre trazo'}
                      </button>
                      <button
                        onClick={() =>
                          setTrajectorySession((p) =>
                            p ? { ...p, useGeometricSnap: !p.useGeometricSnap } : null
                          )
                        }
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[30px] ${
                          trajectorySession.useGeometricSnap
                            ? 'bg-cyan-700 text-white'
                            : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                        }`}
                        title="Alternar entre forma exacta suavizada o forma geométrica ajustada"
                      >
                        {trajectorySession.useGeometricSnap ? 'Geométrica' : 'Exacta'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1 bg-neutral-950 rounded-xl p-1 border border-neutral-800 shrink-0">
                      {(
                        [
                          { id: 'once', label: 'Normal' },
                          { id: 'loop', label: 'Bucle' },
                          { id: 'pingpong', label: 'Ida/Vuelta' },
                        ] as { id: 'once' | 'loop' | 'pingpong'; label: string }[]
                      ).map((m) => (
                        <button
                          key={m.id}
                          onClick={() =>
                            setTrajectorySession((p) => (p ? { ...p, loopMode: m.id } : null))
                          }
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[30px] ${
                            trajectorySession.loopMode === m.id
                              ? 'bg-neutral-700 text-white'
                              : 'text-neutral-300 hover:bg-neutral-800'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() =>
                        setTrajectorySession((p) =>
                          p ? { ...p, autoRotate: !p.autoRotate } : null
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap min-h-[34px] shrink-0 border ${
                        trajectorySession.autoRotate
                          ? 'bg-cyan-700/80 border-cyan-400 text-white'
                          : 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:bg-neutral-700'
                      }`}
                      title="Rotar el objeto siguiendo la dirección de la trayectoria"
                    >
                      Auto-Rotar
                    </button>

                    <div className="flex items-center gap-1 bg-neutral-950 rounded-xl p-1 border border-neutral-800 shrink-0">
                      <button
                        onClick={() =>
                          setTrajectorySession((p) =>
                            p ? { ...p, steps: Math.max(2, p.steps - 2) } : null
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-neutral-800 text-neutral-200 flex items-center justify-center text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="px-1.5 text-xs font-mono tabular-nums text-white whitespace-nowrap">
                        {trajectorySession.steps}f
                      </span>
                      <button
                        onClick={() =>
                          setTrajectorySession((p) =>
                            p ? { ...p, steps: Math.min(48, p.steps + 2) } : null
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-neutral-800 text-neutral-200 flex items-center justify-center text-xs font-bold"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() =>
                        setTrajectorySession((p) =>
                          p ? { ...p, easing: p.easing === 'linear' ? 'smooth' : 'linear' } : null
                        )
                      }
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 text-neutral-200 whitespace-nowrap min-h-[34px] shrink-0"
                    >
                      {trajectorySession.easing === 'linear' ? 'Lineal' : 'Suave'}
                    </button>

                    <button
                      onClick={handleApplyTrajectoryLiveLoop}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap min-h-[34px] flex items-center gap-1 shrink-0"
                      title="Aplicar esta trayectoria como bucle vivo continuo en la capa"
                    >
                      <Repeat className="w-3.5 h-3.5" /> En Capa
                    </button>

                    {!isDrawingOnly && (
                      <button
                        onClick={handleBakeTrajectoryFrames}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white whitespace-nowrap min-h-[34px] flex items-center gap-1 shrink-0"
                        title="Generar la animación cuadro por cuadro en la línea de tiempo"
                      >
                        <Play className="w-3.5 h-3.5" /> Animar
                      </button>
                    )}

                    <button
                      onClick={() =>
                        setTrajectorySession((p) =>
                          p
                            ? createInitialTrajectorySession(p.artwork, p.nearbyStrokeCandidate)
                            : null
                        )
                      }
                      className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 min-h-[34px] min-w-[34px] flex items-center justify-center shrink-0"
                      title="Limpiar trazo para dibujar otro"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </>
            ) : (
              <button
                onClick={activateTrajectoryTracerTool}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-700 hover:bg-cyan-600 text-white whitespace-nowrap min-h-[34px]"
              >
                Detectar objeto en capa
              </button>
            )}
            <button
              onClick={() => {
                setTrajectorySession(null);
                setTrajectoryActiveStroke(null);
                setSelectedTool('pencil');
              }}
              className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white min-h-[34px] min-w-[34px] flex items-center justify-center shrink-0"
              title="Salir del trazador de trayectorias"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* SMART LIGHTING (FOQUITO) FLOATING CONTROL BAR */}
        {selectedTool === 'smart-light' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-2 shadow-2xl z-30 overflow-x-auto"
          >
            {smartLightSession ? (
              <>
                <div className="flex items-center gap-1 bg-neutral-950 rounded-xl p-1 border border-neutral-800 shrink-0">
                  {(['soft', 'cel'] as SmartLightMode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() =>
                        updateSmartLightSession((prev) => ({ ...prev, mode: m }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap min-h-[34px] ${
                        smartLightSession.mode === m
                          ? 'bg-neutral-700 text-neutral-950'
                          : 'text-neutral-300 hover:bg-neutral-800'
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
                          active ? 'border-neutral-400 scale-110' : 'border-neutral-700'
                        }`}
                        title="Color de luz"
                      />
                    );
                  })}
                </div>

                {/* Shadow depth slider */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] font-medium text-neutral-300 hidden sm:inline">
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
                    className="px-2.5 py-1.5 rounded-xl bg-neutral-800/20 border border-neutral-500/50 text-neutral-300 text-xs font-semibold whitespace-nowrap min-h-[36px] flex items-center gap-1"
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
                    className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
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
                        ? 'bg-neutral-800/20 border-neutral-400 text-neutral-200'
                        : 'bg-neutral-800 border-neutral-700 text-neutral-200'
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
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 hover:bg-neutral-600 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar
                </button>
              </>
            ) : (
              <button
                onClick={activateSmartLightTool}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 text-neutral-950 whitespace-nowrap min-h-[36px]"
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
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white text-xs font-semibold min-h-[36px] flex items-center gap-1 shrink-0"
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
              className="absolute top-16 left-1/2 -translate-x-1/2 w-[92vw] max-w-md bg-neutral-900/95 backdrop-blur-md border border-neutral-500/50 rounded-2xl p-3 shadow-2xl z-30 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-200">
                  Aplicar foquito en fotogramas
                </span>
                <button
                  onClick={() => setLightScopeOpen(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-white"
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
                        ? 'bg-neutral-700 text-neutral-950'
                        : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {lightScopeMode === 'count' && (
                <div className="flex items-center justify-between bg-neutral-950 rounded-xl px-3 py-1.5 border border-neutral-800">
                  <span className="text-xs text-neutral-300">
                    Desde F{currentFrameIndex + 1} hasta F
                    {Math.min(project.frames.length, currentFrameIndex + lightScopeCount)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setLightScopeCount((c) => Math.max(1, c - 1))}
                      className="w-8 h-8 rounded-lg bg-neutral-800 text-white font-bold"
                    >
                      -
                    </button>
                    <span className="text-xs font-mono tabular-nums text-neutral-300 w-8 text-center">
                      {lightScopeCount}
                    </span>
                    <button
                      onClick={() =>
                        setLightScopeCount((c) =>
                          Math.min(project.frames.length - currentFrameIndex, c + 1)
                        )
                      }
                      className="w-8 h-8 rounded-lg bg-neutral-800 text-white font-bold"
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
                            ? 'bg-neutral-700 border-neutral-400 text-neutral-950'
                            : 'bg-neutral-950 border-neutral-700 text-neutral-400'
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Grid3x3 className="w-4 h-4" />
              <span className="hidden sm:inline">Malla</span>
            </span>

            {meshWarpSession ? (
              <>
                <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
                  {([3, 4, 5, 6] as MeshGridSize[]).map((sz) => (
                    <button
                      key={sz}
                      onClick={() => handleChangeMeshGridSize(sz)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold whitespace-nowrap min-h-[32px] ${
                        meshWarpSession.gridSize === sz
                          ? 'bg-neutral-700 text-white'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                      title={`Malla ${sz}×${sz} puntos`}
                    >
                      {sz}×{sz}
                    </button>
                  ))}
                </div>

                <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                          ? 'bg-neutral-700 text-white'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {meshWarpSession.interactionMode === 'push' && (
                  <div className="flex items-center gap-1.5 shrink-0 px-1">
                    <span className="text-[11px] text-neutral-300 hidden sm:inline">Radio</span>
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
                  className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
                  title="Restablecer malla"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  onClick={handleApplyMeshWarp}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 hover:bg-neutral-600 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar
                </button>
              </>
            ) : (
              <button
                onClick={() => activateMeshWarpTool()}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 text-white whitespace-nowrap min-h-[36px]"
              >
                Capturar dibujo
              </button>
            )}

            <button
              onClick={() => {
                setMeshWarpSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white text-xs font-semibold min-h-[36px] flex items-center gap-1 shrink-0"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 w-[95vw] max-w-2xl bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl p-2.5 shadow-2xl z-30 space-y-2"
          >
            {bodyRig ? (
              <>
                {/* Row 1: Detection summary + Playback & Calibration controls */}
                <div className="flex items-center justify-between gap-1.5 overflow-x-auto pb-0.5">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <PersonStanding className="w-4 h-4 text-neutral-300 shrink-0" />
                    <span className="text-xs font-semibold text-white whitespace-nowrap">
                      {bodyRig.summary}
                    </span>
                    <button
                      onClick={activateBodyMotionTool}
                      className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 min-h-[32px] min-w-[32px] flex items-center justify-center"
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
                            ? 'bg-neutral-700 text-white'
                            : 'bg-neutral-700 text-white'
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
                          ? 'bg-neutral-800/20 border-neutral-400 text-neutral-200'
                          : 'bg-neutral-800 border-neutral-700 text-neutral-200'
                      }`}
                      title="Arrastra las articulaciones sobre tu dibujo para afinar el esqueleto"
                    >
                      Ajustar juntas
                    </button>

                    <button
                      onClick={() => setBodyDirection((d) => (d === 1 ? -1 : 1))}
                      className="px-2.5 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-semibold min-h-[32px] whitespace-nowrap"
                      title="Invertir dirección del movimiento"
                    >
                      {bodyDirection === 1 ? 'Der →' : '← Izq'}
                    </button>

                    <button
                      onClick={() => setBodyShowBones((s) => !s)}
                      className={`px-2 py-1 rounded-xl text-xs font-semibold min-h-[32px] whitespace-nowrap border ${
                        bodyShowBones
                          ? 'bg-neutral-800 border-neutral-700 text-neutral-200'
                          : 'bg-neutral-950 border-neutral-800 text-neutral-500'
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
                            ? 'bg-neutral-700 text-white shadow-md shadow-black/40'
                            : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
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
                    <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800">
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
                              ? 'bg-neutral-700 text-white'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>

                    {!isDrawingOnly && (
                      <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800">
                        {[6, 8, 12].map((cnt) => (
                          <button
                            key={cnt}
                            onClick={() => setBodyFrameCount(cnt)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-mono tabular-nums font-semibold whitespace-nowrap min-h-[30px] ${
                              bodyFrameCount === cnt
                                ? 'bg-neutral-700 text-white'
                                : 'text-neutral-400 hover:text-white'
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
                        <span className="text-[11px] text-neutral-300 whitespace-nowrap">Pose</span>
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
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-white whitespace-nowrap min-h-[36px]"
                      title="Aplicar solo esta pose al fotograma actual"
                    >
                      Solo pose
                    </button>

                    {!isDrawingOnly && (
                      <button
                        onClick={() => handleApplyBodyMotion(true)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 hover:bg-neutral-600 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Animar {bodyFrameCount} fot.
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setBodyRig(null);
                        setSelectedTool('pencil');
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white text-xs font-semibold min-h-[36px] flex items-center gap-1"
                      title="Cancelar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-neutral-300">
                  Dibuja un cuerpo o stickman para detectar sus articulaciones.
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={activateBodyMotionTool}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 text-white min-h-[36px]"
                  >
                    Detectar cuerpo
                  </button>
                  <button
                    onClick={() => setSelectedTool('pencil')}
                    className="px-2.5 py-1.5 rounded-xl bg-neutral-800 text-neutral-200 min-h-[36px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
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
                className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-mono tabular-nums whitespace-nowrap min-h-[36px]"
                title="Cambiar fotograma de referencia"
              >
                Ref: F{autoFillSourceIdx + 1}
              </button>
            )}

            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
              {[0, 2, 5].map((gap) => (
                <button
                  key={gap}
                  onClick={() => {
                    setAutoFillGapClose(gap);
                    runAutoFillAnalysis(autoFillSourceIdx, gap);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    autoFillGapClose === gap
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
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
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-200 whitespace-nowrap min-h-[36px] flex items-center gap-1.5"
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

                <span className="text-[11px] font-mono tabular-nums text-neutral-300 px-1 whitespace-nowrap">
                  {autoFillSession.regions.filter((r) => r.enabled).length}/
                  {autoFillSession.regions.length}
                </span>

                <button
                  onClick={() => handleApplyAutoFill(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 hover:bg-neutral-600 text-white whitespace-nowrap min-h-[36px] flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar
                </button>

                {currentFrameIndex < project.frames.length - 1 && (
                  <button
                    onClick={() => handleApplyAutoFill(true)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 hover:bg-neutral-600 text-white whitespace-nowrap min-h-[36px]"
                    title="Aplicar aquí y propagar automáticamente al resto de fotogramas siguientes"
                  >
                    Cascada F{currentFrameIndex + 1}→{project.frames.length}
                  </button>
                )}
              </>
            ) : (
              <button
                onClick={() => runAutoFillAnalysis(autoFillSourceIdx, autoFillGapClose)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-700 hover:bg-neutral-600 text-white whitespace-nowrap min-h-[36px]"
              >
                Reanalizar
              </button>
            )}

            <button
              onClick={() => {
                setAutoFillSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white text-xs font-semibold min-h-[36px] flex items-center gap-1 shrink-0"
              title="Cancelar relleno automático"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cancelar</span>
            </button>
          </div>
        )}


        {/* HERRAMIENTA 1: SIMETRÍA (Espejo / Caleidoscopio en tiempo real) */}
        {selectedTool === 'symmetry' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <FlipHorizontal2 className="w-4 h-4" />
              <span className="hidden sm:inline">Simetría</span>
            </span>

            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {symmetryMode === 'radial' && (
              <div className="flex items-center gap-1.5 bg-neutral-950 px-2.5 py-1 rounded-xl border border-neutral-800 shrink-0">
                <span className="text-[11px] text-neutral-300">Ramas</span>
                <input
                  type="range"
                  min={3}
                  max={16}
                  step={1}
                  value={symmetryRadialCount}
                  onChange={(e) => setSymmetryRadialCount(Number(e.target.value))}
                  className="w-16 studio-slider"
                />
                <span className="text-[11px] font-mono text-neutral-300 w-4">{symmetryRadialCount}</span>
                <button
                  onClick={() => setSymmetryKaleidoscope((v) => !v)}
                  className={`ml-1 px-2 py-1 rounded-lg text-[10px] font-semibold border whitespace-nowrap ${
                    symmetryKaleidoscope
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-neutral-900 border-neutral-700 text-neutral-300'
                  }`}
                  title="Espejo caleidoscópico dentro de cada sector radial"
                >
                  Caleidoscopio
                </button>
              </div>
            )}

            <button
              onClick={() => setSymmetryEraser((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap min-h-[34px] flex items-center gap-1 ${
                symmetryEraser
                  ? 'bg-neutral-800/25 border-neutral-500 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-200'
              }`}
            >
              {symmetryEraser ? <Eraser className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
              <span>{symmetryEraser ? 'Goma' : 'Pincel'}</span>
            </button>

            <button
              onClick={() => setSymmetryAxis({ x: project.width / 2, y: project.height / 2 })}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              title="Centrar eje de simetría"
            >
              Centrar
            </button>

            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Spline className="w-4 h-4" />
              <span className="hidden sm:inline">Curva Vector</span>
            </span>

            <span className="text-[11px] font-mono text-neutral-300 bg-neutral-950 px-2 py-1 rounded-lg border border-neutral-800 whitespace-nowrap">
              {bezierAnchors.length} pts
            </span>

            <div className="flex items-center gap-1.5 bg-neutral-950 px-2.5 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Tensión</span>
              <input
                type="range"
                min={0.1}
                max={1.1}
                step={0.05}
                value={bezierTension}
                onChange={(e) => setBezierTension(Number(e.target.value))}
                className="w-16 studio-slider"
              />
              <span className="text-[11px] font-mono text-neutral-300">{bezierTension.toFixed(2)}</span>
            </div>

            <button
              onClick={() => setBezierClosed((c) => !c)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                bezierClosed
                  ? 'bg-neutral-800/25 border-neutral-500 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              {bezierClosed ? 'Cerrada' : 'Abierta'}
            </button>

            {bezierClosed && (
              <button
                onClick={() => setBezierFillClosed((f) => !f)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                  bezierFillClosed
                    ? 'bg-neutral-800/25 border-neutral-500 text-neutral-200'
                    : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                }`}
              >
                Rellenar
              </button>
            )}

            <button
              onClick={() => setBezierAnchors((prev) => prev.slice(0, -1))}
              disabled={bezierAnchors.length === 0}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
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
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Limpiar
            </button>

            <button
              onClick={handleBakeBezierCurve}
              disabled={bezierAnchors.length < 2}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-700 disabled:opacity-40 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Trazar
            </button>

            <button
              onClick={() => {
                setBezierAnchors([]);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
            >
              <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
                <Video className="w-4 h-4" />
                <span className="hidden sm:inline">Cámara 2D</span>
              </span>

              <button
                onClick={() =>
                  commitProjectChange({
                    ...projectRef.current,
                    cameraEnabled: !projectRef.current.cameraEnabled,
                    updatedAt: Date.now(),
                  })
                }
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                  project.cameraEnabled
                    ? 'bg-neutral-800/25 border-neutral-400 text-neutral-200'
                    : 'bg-neutral-800 border-neutral-700 text-neutral-400'
                }`}
              >
                {project.cameraEnabled ? 'Activa' : 'Pausada'}
              </button>

              <div className="flex items-center gap-1.5 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                <span className="text-[11px] text-neutral-300">Zoom</span>
                <input
                  type="range"
                  min={0.4}
                  max={3.0}
                  step={0.05}
                  value={cam.zoom}
                  onChange={(e) => upsertCameraKeyframe({ zoom: Number(e.target.value) }, false)}
                  onPointerUp={commitLiveStateSnapshot}
                  onPointerCancel={commitLiveStateSnapshot}
                  className="w-16 studio-slider"
                />
                <span className="text-[11px] font-mono text-neutral-300 w-9">{cam.zoom.toFixed(2)}x</span>
              </div>

              <div className="flex items-center gap-1.5 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                <span className="text-[11px] text-neutral-300">Rot</span>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  step={1}
                  value={Math.round(cam.rotation)}
                  onChange={(e) => upsertCameraKeyframe({ rotation: Number(e.target.value) }, false)}
                  onPointerUp={commitLiveStateSnapshot}
                  onPointerCancel={commitLiveStateSnapshot}
                  className="w-14 studio-slider"
                />
                <span className="text-[11px] font-mono text-neutral-300 w-8">{Math.round(cam.rotation)}°</span>
              </div>

              <div className="flex items-center gap-1.5 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                <span className="text-[11px] text-neutral-300">Temblor</span>
                <input
                  type="range"
                  min={0}
                  max={30}
                  step={1}
                  value={Math.round(cam.shake)}
                  onChange={(e) => upsertCameraKeyframe({ shake: Number(e.target.value) }, false)}
                  onPointerUp={commitLiveStateSnapshot}
                  onPointerCancel={commitLiveStateSnapshot}
                  className="w-12 studio-slider"
                />
                <span className="text-[11px] font-mono text-neutral-300 w-6">{Math.round(cam.shake)}</span>
              </div>

              {hasKf ? (
                <button
                  onClick={removeCameraKeyframeAtCurrent}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-800/25 border border-neutral-500/60 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                  title="Quitar keyframe de cámara en este fotograma"
                >
                  Quitar Key F{currentFrameIndex + 1}
                </button>
              ) : (
                <button
                  onClick={() => upsertCameraKeyframe({})}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  + Keyframe F{currentFrameIndex + 1}
                </button>
              )}

              <button
                onClick={() => setCameraPreviewActive((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                  cameraPreviewActive
                    ? 'bg-neutral-700 border-neutral-400 text-white'
                    : 'bg-neutral-800 border-neutral-700 text-neutral-200'
                }`}
              >
                {cameraPreviewActive ? 'Encuadre Real' : 'Vista Previa'}
              </button>

              <button
                onClick={() => upsertCameraKeyframe({ x: 0, y: 0, zoom: 1, rotation: 0, shake: 0 })}
                className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              >
                Reset
              </button>

              <button
                onClick={() => {
                  setCameraPreviewActive(false);
                  setSelectedTool('pencil');
                }}
                className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Compass className="w-4 h-4" />
              <span className="hidden sm:inline">Perspectiva</span>
            </span>

            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
              {(['1pt', '2pt', '3pt'] as PerspectiveMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() =>
                    setPerspectiveSession((p) => (p ? { ...p, mode: m } : null))
                  }
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    perspectiveSession.mode === m
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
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
                  ? 'bg-neutral-800/25 border-neutral-500 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-400'
              }`}
            >
              {perspectiveSession.snapEnabled ? 'Imán ON' : 'Imán OFF'}
            </button>

            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Guías</span>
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
                className="px-2.5 py-1.5 rounded-xl bg-neutral-800/25 hover:bg-neutral-800/40 border border-neutral-500/50 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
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
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Reset
            </button>

            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Droplet className="w-4 h-4" />
              <span className="hidden sm:inline">Licuar</span>
            </span>

            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Radio</span>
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
              <span className="text-[11px] font-mono text-neutral-300 w-7">
                {liquifySession.radius}
              </span>
            </div>

            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Fuerza</span>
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
              <span className="text-[11px] font-mono text-neutral-300 w-8">
                {Math.round(liquifySession.strength * 100)}%
              </span>
            </div>

            <button
              onClick={() => {
                resetLiquifySession(liquifySession);
                setLiquifyTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Restaurar
            </button>

            <button
              onClick={handleApplyLiquify}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>

            <button
              onClick={() => {
                setLiquifySession(null);
                setLiquifyCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Contrast className="w-4 h-4" />
              <span className="hidden sm:inline">Degradado</span>
            </span>

            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {m === 'linear' ? 'Lineal' : 'Radial'}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 cursor-pointer shrink-0">
              <span className="text-[11px] text-neutral-300">A</span>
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
                  ? 'bg-neutral-800 border-neutral-700 text-neutral-300'
                  : 'bg-neutral-800/20 border-neutral-500 text-neutral-200'
              }`}
            >
              {gradientSession.colorBTransparent ? 'Fin: Transp.' : 'Fin: Color'}
            </button>

            {!gradientSession.colorBTransparent && (
              <label className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 cursor-pointer shrink-0">
                <span className="text-[11px] text-neutral-300">B</span>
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
                  ? 'bg-neutral-800/30 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
              title="Recorta el degradado solo dentro del dibujo existente en la capa"
            >
              {gradientSession.clipToAlpha ? 'Recortado' : 'Lienzo lleno'}
            </button>

            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Opac</span>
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
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>

            <button
              onClick={() => {
                setGradientSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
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
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-mono whitespace-nowrap min-h-[34px]"
              title="Cambiar fotograma destino"
            >
              F{currentFrameIndex + 1} → F{inbetweenTargetIdx + 1}
            </button>

            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Pasos</span>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={inbetweenSteps}
                onChange={(e) => setInbetweenSteps(Number(e.target.value))}
                className="w-16 studio-slider"
              />
              <span className="text-[11px] font-mono text-neutral-300 w-4">{inbetweenSteps}</span>
            </div>

            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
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
                  ? 'bg-neutral-800/25 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-400'
              }`}
            >
              Fantasma
            </button>

            <button
              onClick={handleApplyInbetween}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Generar +{inbetweenSteps}
            </button>

            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Type className="w-4 h-4" />
            </span>

            <input
              type="text"
              value={textConfig.text}
              onChange={(e) =>
                setTextConfig((prev) => ({ ...prev, text: e.target.value }))
              }
              placeholder="Escribe tu texto..."
              className="w-32 sm:w-44 bg-neutral-950 border border-neutral-700 rounded-xl px-2.5 py-1 text-xs text-white focus:outline-none focus:border-neutral-400 shrink-0"
            />

            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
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
              className="px-2 py-1.5 rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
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
                  ? 'bg-neutral-800/25 border-neutral-500 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-400'
              }`}
            >
              B
            </button>

            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Tam</span>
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

            <label className="flex items-center gap-1 bg-neutral-950 px-1.5 py-1 rounded-xl border border-neutral-800 cursor-pointer shrink-0">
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
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Colocar
            </button>

            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <BoxSelect className="w-4 h-4" />
              <span className="hidden sm:inline">Marco</span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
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
                  ? 'bg-neutral-800/25 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              1:1
            </button>
            {selection && (
              <>
                <button
                  onClick={handleCopy}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  Copiar
                </button>
                <button
                  onClick={handleDuplicateSelectionInPlace}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-sky-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  Duplicar
                </button>
                <button
                  onClick={handleFlipSelectionHorizontal}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-amber-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  Voltear H
                </button>
                <button
                  onClick={handleQuickShadowSelection}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-purple-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  Sombra
                </button>
                {clipboard && (
                  <button
                    onClick={handlePaste}
                    className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                  >
                    Pegar
                  </button>
                )}
                <button
                  onClick={() => setMaterialsOpen(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 border border-neutral-500/60 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1 studio-interactive"
                  title="Guardar área seleccionada como material"
                >
                  <Package className="w-3.5 h-3.5" /> Guardar Material
                </button>
                <button
                  onClick={handleCutSelection}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-800/20 hover:bg-neutral-800/35 border border-neutral-500/40 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  Borrar área
                </button>
                <button
                  onClick={() => setSelection(null)}
                  className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                >
                  Deselec.
                </button>
              </>
            )}
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Fingerprint className="w-4 h-4" />
              <span className="hidden sm:inline">Difuminar</span>
            </span>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Radio</span>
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
              <span className="text-[11px] font-mono text-neutral-300 w-7">{smudgeSession.radius}</span>
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Fuerza</span>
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
              <span className="text-[11px] font-mono text-neutral-300 w-8">
                {Math.round(smudgeSession.strength * 100)}%
              </span>
            </div>
            <button
              onClick={() => {
                resetSmudgeSession(smudgeSession);
                setSmudgeTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Restaurar
            </button>
            <button
              onClick={handleApplySmudge}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setSmudgeSession(null);
                setSmudgeCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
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
                  ? 'bg-neutral-700 text-white border-neutral-400'
                  : 'bg-neutral-800 text-neutral-200 border-neutral-700'
              }`}
            >
              {cloneSession.pickingSource ? 'Toca origen...' : 'Fijar origen'}
            </button>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Radio</span>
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
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Opac</span>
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
                  ? 'bg-neutral-800/25 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              {cloneSession.aligned ? 'Alineado' : 'Fijo'}
            </button>
            <button
              onClick={() => {
                resetCloneSession(cloneSession);
                setCloneTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Restaurar
            </button>
            <button
              onClick={handleApplyClone}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setCloneSession(null);
                setCloneCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Crop className="w-4 h-4" />
              <span className="hidden sm:inline">Recortar</span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {a === 'free' ? 'Libre' : a}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono text-neutral-300 whitespace-nowrap px-1">
              {Math.round(cropSession.width)}×{Math.round(cropSession.height)}
            </span>
            <button
              onClick={handleApplyCrop}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Recortar
            </button>
            <button
              onClick={() => {
                setCropSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
            >
              <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
                <Ruler className="w-4 h-4" />
                <span className="hidden sm:inline">Regla</span>
              </span>
              <span className="text-xs font-mono text-neutral-200 bg-neutral-950 px-2.5 py-1 rounded-xl border border-neutral-800 whitespace-nowrap">
                {Math.round(metrics.length)} px · {metrics.angleDeg.toFixed(1)}°
              </span>
              <button
                onClick={() =>
                  setRulerSession((p) => (p ? { ...p, snap15: !p.snap15 } : null))
                }
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                  rulerSession.snap15
                    ? 'bg-neutral-800/25 border-neutral-400 text-neutral-200'
                    : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                }`}
              >
                {rulerSession.snap15 ? 'Imán 15° ON' : 'Imán 15°'}
              </button>
              <button
                onClick={handleStampRulerLine}
                className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Trazar línea
              </button>
              <button
                onClick={() => setSelectedTool('pencil')}
                className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
                title="Salir de Regla"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })()}

        {/* GUÍA MAGNÉTICA DE ELIPSE Y CURVA FRANCESA */}
        {selectedTool === 'ellipse-guide' && ellipseGuide && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-sky-500/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-sky-300 whitespace-nowrap px-1">
              <Orbit className="w-4 h-4" />
              <span className="hidden sm:inline">Guía Elipse</span>
            </span>
            <button
              onClick={() =>
                setEllipseGuide((p) => (p ? { ...p, snapEnabled: !p.snapEnabled } : null))
              }
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                ellipseGuide.snapEnabled
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              {ellipseGuide.snapEnabled ? 'Imán ON' : 'Imán OFF'}
            </button>
            <button
              onClick={() =>
                setEllipseGuide((p) => (p ? { ...p, ry: p.rx, rotationDeg: 0 } : null))
              }
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Círculo 1:1
            </button>
            <button
              onClick={() => {
                setEllipseGuide((p) => (p ? { ...p, enabled: true, snapEnabled: true } : null));
                setSelectedTool('pencil');
                showToastMsg('Dibuja con Pincel imantado a la elipse');
              }}
              className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Pencil className="w-3.5 h-3.5" /> Trazar con Pincel
            </button>
            <button
              onClick={() => {
                setEllipseGuide(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
              title="Quitar Guía Elipse"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {ellipseGuide?.enabled && selectedTool !== 'ellipse-guide' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-3 z-25 bg-neutral-900/90 border border-sky-500/40 rounded-xl px-2.5 py-1 flex items-center gap-2 shadow-lg"
          >
            <Orbit className="w-3.5 h-3.5 text-sky-400" />
            <button
              onClick={() =>
                setEllipseGuide((p) => (p ? { ...p, snapEnabled: !p.snapEnabled } : null))
              }
              className={`text-[11px] font-semibold ${
                ellipseGuide.snapEnabled ? 'text-sky-300' : 'text-neutral-400'
              }`}
            >
              {ellipseGuide.snapEnabled ? 'Imán Elipse ON' : 'Imán OFF'}
            </button>
            <button
              onClick={() => setSelectedTool('ellipse-guide')}
              className="text-[11px] text-neutral-300 hover:text-white underline"
            >
              Mover
            </button>
            <button
              onClick={() => setEllipseGuide(null)}
              className="text-neutral-400 hover:text-white"
              title="Ocultar guía"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HERRAMIENTA ESENCIAL 6: POLÍGONO REGULAR (3..16 LADOS) */}
        {selectedTool === 'polygon' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Hexagon className="w-4 h-4" />
              <span className="hidden sm:inline">Polígono</span>
            </span>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Lados</span>
              <input
                type="range"
                min={3}
                max={16}
                step={1}
                value={polygonSides}
                onChange={(e) => setPolygonSides(Number(e.target.value))}
                className="w-16 studio-slider"
              />
              <span className="text-[11px] font-mono text-neutral-300 w-5">{polygonSides}</span>
            </div>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Waypoints className="w-4 h-4" />
              <span className="hidden sm:inline">Polilínea</span>
            </span>
            <span className="text-[11px] font-mono text-neutral-300 px-1">
              {polylinePoints.length} ptos
            </span>
            <button
              onClick={() => setPolylineClosed((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                polylineClosed
                  ? 'bg-neutral-800/25 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              Cerrar
            </button>
            {polylineClosed && (
              <button
                onClick={() => setPolylineFillClosed((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                  polylineFillClosed
                    ? 'bg-neutral-800/25 border-neutral-400 text-neutral-200'
                    : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                }`}
              >
                Rellenar
              </button>
            )}
            <button
              onClick={() => setPolylinePoints((prev) => prev.slice(0, -1))}
              disabled={polylinePoints.length === 0}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Deshacer pto
            </button>
            <button
              onClick={handleApplyPolyline}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setPolylinePoints([]);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Grid2x2 className="w-4 h-4" />
              <span className="hidden sm:inline">Pixel Art</span>
            </span>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Celda</span>
              <input
                type="range"
                min={4}
                max={32}
                step={2}
                value={pixelSize}
                onChange={(e) => setPixelSize(Number(e.target.value))}
                className="w-16 studio-slider"
              />
              <span className="text-[11px] font-mono text-neutral-300 w-7">{pixelSize}px</span>
            </div>
            <button
              onClick={() => setPixelEraser((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                pixelEraser
                  ? 'bg-neutral-800/30 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              {pixelEraser ? 'Goma Pixel' : 'Pincel Pixel'}
            </button>
            <button
              onClick={() => setPixelShowGrid((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                pixelShowGrid
                  ? 'bg-neutral-800/25 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              Cuadrícula
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <SprayCan className="w-4 h-4" />
              <span className="hidden sm:inline">Partículas</span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Radio</span>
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
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Dens</span>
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
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Tam</span>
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
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Color HSL</span>
            </span>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Tono</span>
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
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Sat</span>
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
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Brillo</span>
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
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Contr</span>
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
                  ? 'bg-neutral-800/30 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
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
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Reset
            </button>
            <button
              onClick={handleApplyColorAdjust}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setColorAdjustSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Zap className="w-4 h-4" />
              <span className="hidden sm:inline">Líneas Acción</span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Dens</span>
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
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Gros</span>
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
              <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                <span className="text-[11px] text-neutral-300">Áng</span>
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
              <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                <span className="text-[11px] text-neutral-300">Hueco</span>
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
                  ? 'bg-neutral-800/30 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
              title="Puntas angulares estilo Acción Manga / Impacto"
            >
              Impacto
            </button>
            <button
              onClick={() =>
                setSpeedlinesSession((p) => (p ? { ...p, seed: p.seed + 1 } : null))
              }
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              title="Variar trazos"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            {!isDrawingOnly && (
              <button
                onClick={() => handleAnimateSpeedlines(4)}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
                title="Generar 4 fotogramas animados de líneas de acción"
              >
                Animar 4f
              </button>
            )}
            <button
              onClick={handleApplySpeedlines}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setSpeedlinesSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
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
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <SunMedium className="w-4 h-4" />
              <span className="hidden sm:inline">Sombra Cel</span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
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
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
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
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800/25 hover:bg-neutral-800/35 border border-neutral-500/50 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              title="Generar sombra Cel automática en el borde opuesto a la luz"
            >
              Auto Cel ↘
            </button>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Tam</span>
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
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Opac</span>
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
                  ? 'bg-neutral-800/30 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              {celShadeEraser ? 'Borrador' : 'Pintar'}
            </button>
            <button
              onClick={() => {
                clearCelShadeSession(celShadeSession);
                setCelShadeTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Limpiar
            </button>
            <button
              onClick={handleApplyCelShade}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
              <button
              onClick={() => {
                setCelShadeSession(null);
                setCelShadeCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
              title="Cancelar Sombra Cel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 1. SHIFT & TRACE · CALCO PRO */}
        {selectedTool === 'frame-shift' && shiftTraceSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Ghost className="w-4 h-4" />
              <span className="hidden sm:inline">Shift & Trace</span>
            </span>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-400">Calco F</span>
              <select
                value={shiftTraceSession.sourceFrameIndex}
                onChange={(e) =>
                  setShiftTraceSession((prev) =>
                    prev ? { ...prev, sourceFrameIndex: Number(e.target.value) } : null
                  )
                }
                className="bg-transparent text-xs font-semibold text-white outline-none"
              >
                {project.frames.map((f, idx) => (
                  <option key={f.id} value={idx} className="bg-neutral-900">
                    #{idx + 1}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Rot</span>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={shiftTraceSession.rotationDeg}
                onChange={(e) =>
                  setShiftTraceSession((prev) =>
                    prev ? { ...prev, rotationDeg: Number(e.target.value) } : null
                  )
                }
                className="w-16 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Esc</span>
              <input
                type="range"
                min={0.3}
                max={2.2}
                step={0.05}
                value={shiftTraceSession.scale || 1}
                onChange={(e) =>
                  setShiftTraceSession((prev) =>
                    prev ? { ...prev, scale: Number(e.target.value) } : null
                  )
                }
                className="w-14 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Opac</span>
              <input
                type="range"
                min={0.1}
                max={0.85}
                step={0.05}
                value={shiftTraceSession.opacity}
                onChange={(e) =>
                  setShiftTraceSession((prev) =>
                    prev ? { ...prev, opacity: Number(e.target.value) } : null
                  )
                }
                className="w-14 studio-slider"
              />
            </div>
            <button
              onClick={() =>
                setShiftTraceSession((prev) =>
                  prev ? { ...prev, offsetX: 0, offsetY: 0, rotationDeg: 0, scale: 1 } : null
                )
              }
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Centrar
            </button>
            <button
              onClick={() => setShiftTracePinned((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] flex items-center gap-1 ${
                shiftTracePinned
                  ? 'bg-neutral-700 text-white border-neutral-400'
                  : 'bg-neutral-800 text-neutral-200 border-neutral-700'
              }`}
              title="Fijar calco visible mientras dibujas con el pincel"
            >
              {shiftTracePinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
              {shiftTracePinned ? 'Fijado' : 'Fijar al Dibujar'}
            </button>
            <button
              onClick={() => {
                setShiftTracePinned(false);
                setShiftTraceSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 2. ARCOS DE MOVIMIENTO */}
        {selectedTool === 'arc-tracker' && arcTrackerSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Orbit className="w-4 h-4" />
              <span className="hidden sm:inline">Arcos Mov.</span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
              {(['auto', 'manual'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setArcTrackerSession((prev) =>
                      prev
                        ? {
                            ...prev,
                            mode: m,
                            points:
                              m === 'auto'
                                ? computeLayerArcPath(project, activeLayerId)
                                : prev.points,
                          }
                        : null
                    );
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                    arcTrackerSession.mode === m
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {m === 'auto' ? 'Auto Centro' : 'Tocar Puntos'}
                </button>
              ))}
            </div>
            {arcTrackerSession.mode === 'manual' ? (
              <button
                onClick={() =>
                  setArcTrackerSession((prev) =>
                    prev ? { ...prev, manualPoints: [] } : null
                  )
                }
                className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold min-h-[34px]"
              >
                Limpiar Puntos
              </button>
            ) : (
              <button
                onClick={() => {
                  setArcTrackerSession((prev) =>
                    prev
                      ? { ...prev, points: computeLayerArcPath(project, activeLayerId) }
                      : null
                  );
                  setArcTrackerTick((t) => t + 1);
                }}
                className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold min-h-[34px]"
              >
                Recalcular
              </button>
            )}
            <button
              onClick={() => setArcTrackerPinned((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] flex items-center gap-1 ${
                arcTrackerPinned
                  ? 'bg-neutral-700 text-white border-neutral-400'
                  : 'bg-neutral-800 text-neutral-200 border-neutral-700'
              }`}
            >
              {arcTrackerPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
              {arcTrackerPinned ? 'Visible' : 'Fijar'}
            </button>
            <button
              onClick={() => {
                setArcTrackerPinned(false);
                setArcTrackerSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 3. CARTA X-SHEET / EXPOSICIÓN */}
        {selectedTool === 'dope-sheet' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Table2 className="w-4 h-4" />
              <span className="hidden sm:inline">X-Sheet ({project.frames.length}f)</span>
            </span>
            <button
              onClick={() => {
                commitFrames(applyDopeSheetHoldFrame(project.frames, currentFrameIndex, 2));
                showToastMsg('Fotograma extendido a 2s');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Hold 2s
            </button>
            <button
              onClick={() => {
                commitFrames(applyDopeSheetHoldFrame(project.frames, currentFrameIndex, 3));
                showToastMsg('Fotograma extendido a 3s');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Hold 3s
            </button>
            <button
              onClick={() => {
                commitFrames(applyDopeSheetAllHold(project.frames, 2));
                showToastMsg('Toda la escena convertida a 2s');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Todo en 2s
            </button>
            <button
              onClick={() => {
                commitFrames(reverseTimelineFrames(project.frames));
                showToastMsg('Orden de fotogramas invertido');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Invertir ⇄
            </button>
            <button
              onClick={() => {
                commitFrames(appendPingPongFrames(project.frames));
                showToastMsg('Bucle Ping-Pong añadido');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Ping-Pong
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 4. LIMPIADOR / SUAVIZADOR TINTA VECTOR */}
        {selectedTool === 'magic-vector-clean' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Wand2 className="w-4 h-4" />
              <span className="hidden sm:inline">Suavizar Tinta</span>
            </span>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Suav</span>
              <input
                type="range"
                min={1}
                max={4}
                step={1}
                value={vectorCleanSmooth}
                onChange={(e) => setVectorCleanSmooth(Number(e.target.value))}
                className="w-12 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Limp</span>
              <input
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={vectorCleanEps}
                onChange={(e) => setVectorCleanEps(Number(e.target.value))}
                className="w-14 studio-slider"
              />
            </div>
            <button
              onClick={() => setVectorCleanTaper((v) => !v)}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                vectorCleanTaper
                  ? 'bg-neutral-800/30 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              Punta Fina
            </button>
            <button
              onClick={handleCleanAllLayerVectors}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px]"
            >
              Limpiar Capa
            </button>
            <button
              onClick={() => {
                setVectorCleanCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 5. CURVA EASING BEZIER */}
        {selectedTool === 'keyframe-easing' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <TrendingUp className="w-4 h-4" />
              <span className="hidden sm:inline">Curva Easing</span>
            </span>
            <svg width="36" height="28" viewBox="0 0 36 28" className="bg-neutral-950 rounded-lg border border-neutral-800 shrink-0">
              <path
                d={`M 3 25 C ${3 + easingSession.p1x * 30} ${25 - easingSession.p1y * 22}, ${3 + easingSession.p2x * 30} ${25 - easingSession.p2y * 22}, 33 3`}
                fill="none"
                stroke="#a78bfa"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
              {(
                [
                  { id: 'easeIn', label: 'Acel.' },
                  { id: 'easeOut', label: 'Freno' },
                  { id: 'easeInOut', label: 'Suave' },
                  { id: 'overshoot', label: 'Rebote' },
                ] as { id: EasingPresetId; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  onClick={() =>
                    setEasingSession((prev) => ({
                      ...prev,
                      preset: p.id,
                      ...getEasingPresetHandles(p.id),
                    }))
                  }
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                    easingSession.preset === p.id
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Frames</span>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={easingSession.count}
                onChange={(e) =>
                  setEasingSession((prev) => ({ ...prev, count: Number(e.target.value) }))
                }
                className="w-12 studio-slider"
              />
              <span className="text-[11px] font-bold text-white w-4">{easingSession.count}</span>
            </div>
            <button
              onClick={handleApplyBezierEasing}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Intercalar
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 6. QUITAR FONDO / CHROMA KEY */}
        {selectedTool === 'chroma-key' && chromaKeySession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Scissors className="w-4 h-4" />
              <span className="hidden sm:inline">Quitar Fondo</span>
            </span>
            <button
              onClick={() => {
                chromaKeySession.targetRgb = [255, 255, 255];
                renderChromaKeyPreview(chromaKeySession);
                setChromaKeyTick((t) => t + 1);
              }}
              className="px-2 py-1 rounded-xl bg-neutral-800 text-neutral-100 text-[11px] font-semibold border border-neutral-700 min-h-[32px]"
            >
              Blanco
            </button>
            <button
              onClick={() => {
                chromaKeySession.targetRgb = [0, 255, 0];
                renderChromaKeyPreview(chromaKeySession);
                setChromaKeyTick((t) => t + 1);
              }}
              className="px-2 py-1 rounded-xl bg-neutral-900 text-neutral-300 text-[11px] font-semibold border border-neutral-800 min-h-[32px]"
            >
              Verde
            </button>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Tol</span>
              <input
                type="range"
                min={6}
                max={130}
                step={2}
                value={chromaKeySession.tolerance}
                onChange={(e) => {
                  chromaKeySession.tolerance = Number(e.target.value);
                  renderChromaKeyPreview(chromaKeySession);
                  setChromaKeyTick((t) => t + 1);
                }}
                className="w-16 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Borde</span>
              <input
                type="range"
                min={0}
                max={50}
                step={2}
                value={chromaKeySession.feather}
                onChange={(e) => {
                  chromaKeySession.feather = Number(e.target.value);
                  renderChromaKeyPreview(chromaKeySession);
                  setChromaKeyTick((t) => t + 1);
                }}
                className="w-12 studio-slider"
              />
            </div>
            <button
              onClick={handleApplyChromaKey}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setChromaKeySession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 7. CONTORNO & SOMBRA AUTO */}
        {selectedTool === 'auto-rim-outline' && autoOutlineSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Layers className="w-4 h-4" />
              <span className="hidden sm:inline">Contorno Auto</span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
              {(
                [
                  { id: 'outline', label: 'Contorno' },
                  { id: 'shadow', label: 'Sombra' },
                  { id: 'rim', label: 'Rim Luz' },
                ] as { id: AutoOutlineMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    autoOutlineSession.mode = m.id;
                    if (m.id === 'rim') autoOutlineSession.color = '#fef08a';
                    else autoOutlineSession.color = brushColor;
                    renderAutoOutlinePreview(autoOutlineSession);
                    setAutoOutlineTick((t) => t + 1);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                    autoOutlineSession.mode === m.id
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <input
              type="color"
              value={autoOutlineSession.color}
              onChange={(e) => {
                autoOutlineSession.color = e.target.value;
                renderAutoOutlinePreview(autoOutlineSession);
                setAutoOutlineTick((t) => t + 1);
              }}
              className="w-7 h-7 rounded-lg bg-transparent cursor-pointer border border-neutral-700 shrink-0"
              title="Color"
            />
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Grosor</span>
              <input
                type="range"
                min={2}
                max={26}
                step={1}
                value={autoOutlineSession.thickness}
                onChange={(e) => {
                  autoOutlineSession.thickness = Number(e.target.value);
                  renderAutoOutlinePreview(autoOutlineSession);
                  setAutoOutlineTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <button
              onClick={() => handleApplyAutoOutline(false)}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px]"
            >
              1 Frame
            </button>
            {!isDrawingOnly && project.frames.length > 1 && (
              <button
                onClick={() => handleApplyAutoOutline(true)}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px]"
              >
                Todos ({project.frames.length})
              </button>
            )}
            <button
              onClick={() => {
                setAutoOutlineSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 8. RECOLOREAR PALETA */}
        {selectedTool === 'palette-recolor' && recolorSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Palette className="w-4 h-4" />
              <span className="hidden sm:inline">Recolorear</span>
            </span>
            <div className="flex items-center gap-1 bg-neutral-950 px-1.5 py-1 rounded-xl border border-neutral-800 shrink-0">
              {recolorSession.palette.slice(0, 6).map((hex) => (
                <button
                  key={hex}
                  onClick={() => {
                    recolorSession.sourceHex = hex;
                    renderRecolorPreview(recolorSession);
                    setRecolorTick((t) => t + 1);
                  }}
                  className={`w-5 h-5 rounded-full border-2 ${
                    recolorSession.sourceHex === hex ? 'border-white scale-110' : 'border-neutral-700'
                  }`}
                  style={{ backgroundColor: hex }}
                  title={`Origen ${hex}`}
                />
              ))}
            </div>
            <span className="text-xs text-neutral-400">→</span>
            <input
              type="color"
              value={recolorSession.targetHex}
              onChange={(e) => {
                recolorSession.targetHex = e.target.value;
                renderRecolorPreview(recolorSession);
                setRecolorTick((t) => t + 1);
              }}
              className="w-7 h-7 rounded-lg bg-transparent cursor-pointer border border-neutral-700 shrink-0"
              title="Nuevo color"
            />
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Tol</span>
              <input
                type="range"
                min={10}
                max={105}
                step={2}
                value={recolorSession.tolerance}
                onChange={(e) => {
                  recolorSession.tolerance = Number(e.target.value);
                  renderRecolorPreview(recolorSession);
                  setRecolorTick((t) => t + 1);
                }}
                className="w-12 studio-slider"
              />
            </div>
            <button
              onClick={() => handleApplyRecolor(false)}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px]"
            >
              1 Frame
            </button>
            {!isDrawingOnly && project.frames.length > 1 && (
              <button
                onClick={() => handleApplyRecolor(true)}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px]"
              >
                Todos
              </button>
            )}
            <button
              onClick={() => {
                setRecolorSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 9. SQUASH & STRETCH PRO */}
        {selectedTool === 'squash-stretch' && squashStretchSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Maximize className="w-4 h-4" />
              <span className="hidden sm:inline">Squash Pro</span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
              {(
                [
                  { id: 'bottom', label: 'Base' },
                  { id: 'center', label: 'Centro' },
                  { id: 'top', label: 'Arriba' },
                ] as { id: SquashPivot; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    squashStretchSession.pivot = p.id;
                    renderSquashStretchPreview(squashStretchSession);
                    setSquashStretchTick((t) => t + 1);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                    squashStretchSession.pivot === p.id
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Def</span>
              <input
                type="range"
                min={-0.5}
                max={0.7}
                step={0.02}
                value={squashStretchSession.amount}
                onChange={(e) => {
                  squashStretchSession.amount = Number(e.target.value);
                  renderSquashStretchPreview(squashStretchSession);
                  setSquashStretchTick((t) => t + 1);
                }}
                className="w-16 studio-slider"
              />
            </div>
            <button
              onClick={() => handleApplySquashStretch(false)}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px]"
            >
              Aplicar
            </button>
            {!isDrawingOnly && (
              <button
                onClick={() => handleApplySquashStretch(true)}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px]"
                title="Genera 3 fotogramas automáticos de Squash -> Stretch -> Reposo"
              >
                Rebote 3f
              </button>
            )}
            <button
              onClick={() => {
                setSquashStretchSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 10. TRAMA CÓMIC PRO */}
        {selectedTool === 'halftone-shader' && halftoneSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Disc className="w-4 h-4" />
              <span className="hidden sm:inline">Trama Cómic</span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
              {(
                [
                  { id: 'dots', label: 'Puntos' },
                  { id: 'lines', label: 'Líneas' },
                  { id: 'cross', label: 'Cruz' },
                  { id: 'diamond', label: 'Rombo' },
                ] as { id: HalftonePatternKind; label: string }[]
              ).map((k) => (
                <button
                  key={k.id}
                  onClick={() => {
                    halftoneSession.patternKind = k.id;
                    refreshHalftonePattern(halftoneSession);
                    setHalftoneTick((t) => t + 1);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                    halftoneSession.patternKind === k.id
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Paso</span>
              <input
                type="range"
                min={6}
                max={24}
                step={1}
                value={halftoneSession.spacing}
                onChange={(e) => {
                  halftoneSession.spacing = Number(e.target.value);
                  refreshHalftonePattern(halftoneSession);
                  setHalftoneTick((t) => t + 1);
                }}
                className="w-12 studio-slider"
              />
            </div>
            <button
              onClick={() => setHalftoneEraser((v) => !v)}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                halftoneEraser
                  ? 'bg-neutral-800/30 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              {halftoneEraser ? 'Borrador' : 'Pintar'}
            </button>
            <button
              onClick={() => {
                fillHalftoneWholeLayer(halftoneSession);
                setHalftoneTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Llenar
            </button>
            <button
              onClick={() => {
                clearHalftoneBrushSession(halftoneSession);
                setHalftoneTick((t) => t + 1);
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Limpiar
            </button>
            <button
              onClick={handleApplyHalftone}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setHalftoneSession(null);
                setHalftoneCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 15 SUPER PRO TOOLS FLOATING BARS */}
        {/* 11. FANTASMA LIBRE */}
        {selectedTool === 'frame-onion-custom' && customGhostSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Ghost className="w-4 h-4" />
              <span className="hidden sm:inline">Fantasma Libre</span>
            </span>
            <button
              onClick={() => {
                customGhostSession.frameIndex = Math.max(0, customGhostSession.frameIndex - 1);
                setCustomGhostTick((t) => t + 1);
              }}
              className="w-7 h-7 rounded-lg bg-neutral-800 text-white font-bold text-xs"
            >
              -
            </button>
            <span className="text-xs font-mono text-neutral-300 whitespace-nowrap">
              F{customGhostSession.frameIndex + 1}
            </span>
            <button
              onClick={() => {
                customGhostSession.frameIndex = Math.min(
                  project.frames.length - 1,
                  customGhostSession.frameIndex + 1
                );
                setCustomGhostTick((t) => t + 1);
              }}
              className="w-7 h-7 rounded-lg bg-neutral-800 text-white font-bold text-xs"
            >
              +
            </button>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Opac</span>
              <input
                type="range"
                min={0.1}
                max={0.85}
                step={0.05}
                value={customGhostSession.opacity}
                onChange={(e) => {
                  customGhostSession.opacity = Number(e.target.value);
                  setCustomGhostTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <input
              type="color"
              value={customGhostSession.tintColor}
              onChange={(e) => {
                customGhostSession.tintColor = e.target.value;
                setCustomGhostTick((t) => t + 1);
              }}
              className="w-7 h-7 rounded bg-transparent border border-neutral-700 cursor-pointer shrink-0"
            />
            <button
              onClick={() => {
                customGhostSession.pinned = !customGhostSession.pinned;
                setCustomGhostTick((t) => t + 1);
              }}
              className={`px-2 py-1 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[32px] flex items-center gap-1 ${
                customGhostSession.pinned
                  ? 'bg-neutral-800/30 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              <Pin className="w-3 h-3" /> {customGhostSession.pinned ? 'Fijado' : 'Fijar'}
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold min-h-[34px]"
            >
              Dibujar
            </button>
            <button
              onClick={() => {
                setCustomGhostSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 12. COMPARAR SPLIT */}
        {selectedTool === 'split-wipe-compare' && splitWipeSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <SplitSquareVertical className="w-4 h-4" />
              <span className="hidden sm:inline">Comparar Split</span>
            </span>
            <button
              onClick={() => {
                splitWipeSession.compareFrameIndex = Math.max(0, splitWipeSession.compareFrameIndex - 1);
                setSplitWipeTick((t) => t + 1);
              }}
              className="w-7 h-7 rounded-lg bg-neutral-800 text-white text-xs font-bold"
            >
              -
            </button>
            <span className="text-xs font-mono text-neutral-300 whitespace-nowrap">
              F{splitWipeSession.compareFrameIndex + 1} vs F{currentFrameIndex + 1}
            </span>
            <button
              onClick={() => {
                splitWipeSession.compareFrameIndex = Math.min(
                  project.frames.length - 1,
                  splitWipeSession.compareFrameIndex + 1
                );
                setSplitWipeTick((t) => t + 1);
              }}
              className="w-7 h-7 rounded-lg bg-neutral-800 text-white text-xs font-bold"
            >
              +
            </button>
            <input
              type="range"
              min={0.05}
              max={0.95}
              step={0.02}
              value={splitWipeSession.splitRatio}
              onChange={(e) => {
                splitWipeSession.splitRatio = Number(e.target.value);
                setSplitWipeTick((t) => t + 1);
              }}
              className="w-20 studio-slider"
            />
            <button
              onClick={() => {
                setSplitWipeSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 13. RECORTE RÁPIDO */}
        {selectedTool === 'smart-cutout-rect' && cutoutRectSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Crop className="w-4 h-4" />
              <span className="hidden sm:inline">Recorte Rápido</span>
            </span>
            <button
              onClick={() => {
                cutoutRectSession.mode = 'keep-inside';
                renderCutoutRectPreview(cutoutRectSession);
                setCutoutRectTick((t) => t + 1);
              }}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] whitespace-nowrap ${
                cutoutRectSession.mode === 'keep-inside' ? 'bg-neutral-700 text-white' : 'bg-neutral-800 text-neutral-300'
              }`}
            >
              Aislar Dentro
            </button>
            <button
              onClick={() => {
                cutoutRectSession.mode = 'erase-inside';
                renderCutoutRectPreview(cutoutRectSession);
                setCutoutRectTick((t) => t + 1);
              }}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] whitespace-nowrap ${
                cutoutRectSession.mode === 'erase-inside' ? 'bg-neutral-700 text-white' : 'bg-neutral-800 text-neutral-300'
              }`}
            >
              Borrar Dentro
            </button>
            <button
              onClick={handleBakeCutoutRect}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold min-h-[34px] flex items-center gap-1 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setCutoutRectSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 14. ESPEJO Y GIRO DE CAPA */}
        {selectedTool === 'flip-rotate-layer' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <FlipHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Espejo y Giro</span>
            </span>
            {(
              [
                { op: 'flipH', label: 'Espejo H' },
                { op: 'flipV', label: 'Espejo V' },
                { op: 'rotNeg90', label: '-90°' },
                { op: 'rot90', label: '+90°' },
                { op: 'rotNeg15', label: '-15°' },
                { op: 'rot15', label: '+15°' },
                { op: 'center', label: 'Centrar' },
              ] as { op: QuickLayerTransformOp; label: string }[]
            ).map((btn) => (
              <button
                key={btn.op}
                onClick={() => handleApplyQuickLayerTransform(btn.op)}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
              >
                {btn.label}
              </button>
            ))}
            <button
              onClick={() => setQuickTransformAllFrames((v) => !v)}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[34px] ${
                quickTransformAllFrames
                  ? 'bg-neutral-800/30 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              {quickTransformAllFrames ? 'Todos F' : 'Solo 1F'}
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 15. SOMBRA DE SUELO */}
        {selectedTool === 'auto-shadow-drop' && groundShadowSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <CloudSun className="w-4 h-4" />
              <span className="hidden sm:inline">Sombra Suelo</span>
            </span>
            <input
              type="color"
              value={groundShadowSession.color}
              onChange={(e) => {
                groundShadowSession.color = e.target.value;
                renderGroundShadowPreview(groundShadowSession);
                setGroundShadowTick((t) => t + 1);
              }}
              className="w-7 h-7 rounded bg-transparent border border-neutral-700 cursor-pointer shrink-0"
            />
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Áng</span>
              <input
                type="range"
                min={-65}
                max={65}
                value={groundShadowSession.angleDeg}
                onChange={(e) => {
                  groundShadowSession.angleDeg = Number(e.target.value);
                  renderGroundShadowPreview(groundShadowSession);
                  setGroundShadowTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Aplast</span>
              <input
                type="range"
                min={0.15}
                max={0.85}
                step={0.05}
                value={groundShadowSession.squash}
                onChange={(e) => {
                  groundShadowSession.squash = Number(e.target.value);
                  renderGroundShadowPreview(groundShadowSession);
                  setGroundShadowTick((t) => t + 1);
                }}
                className="w-12 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Opac</span>
              <input
                type="range"
                min={0.1}
                max={0.85}
                step={0.05}
                value={groundShadowSession.opacity}
                onChange={(e) => {
                  groundShadowSession.opacity = Number(e.target.value);
                  renderGroundShadowPreview(groundShadowSession);
                  setGroundShadowTick((t) => t + 1);
                }}
                className="w-12 studio-slider"
              />
            </div>
            <button
              onClick={handleBakeGroundShadow}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setGroundShadowSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 16. SMEAR DE ACCIÓN */}
        {selectedTool === 'motion-smear' && motionSmearSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Activity className="w-4 h-4" />
              <span className="hidden sm:inline">Smear Acción</span>
            </span>
            <input
              type="color"
              value={motionSmearSession.tintColor}
              onChange={(e) => {
                motionSmearSession.tintColor = e.target.value;
                renderMotionSmearPreview(motionSmearSession);
                setMotionSmearTick((t) => t + 1);
              }}
              className="w-7 h-7 rounded bg-transparent border border-neutral-700 cursor-pointer shrink-0"
            />
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Largo</span>
              <input
                type="range"
                min={10}
                max={160}
                value={motionSmearSession.length}
                onChange={(e) => {
                  motionSmearSession.length = Number(e.target.value);
                  renderMotionSmearPreview(motionSmearSession);
                  setMotionSmearTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Estelas</span>
              <input
                type="range"
                min={3}
                max={14}
                value={motionSmearSession.copies}
                onChange={(e) => {
                  motionSmearSession.copies = Number(e.target.value);
                  renderMotionSmearPreview(motionSmearSession);
                  setMotionSmearTick((t) => t + 1);
                }}
                className="w-12 studio-slider"
              />
            </div>
            {project.frames.length > 1 && (
              <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                <Film className="w-3.5 h-3.5 text-neutral-400" />
                <select
                  value={smearScopeMode}
                  onChange={(e) => setSmearScopeMode(e.target.value as FrameScopeMode)}
                  className="bg-transparent text-xs text-neutral-200 outline-none font-semibold cursor-pointer"
                >
                  <option value="current" className="bg-neutral-900 text-white">Solo F{currentFrameIndex + 1}</option>
                  <option value="count" className="bg-neutral-900 text-white">Algunos ({smearScopeCount})</option>
                  <option value="custom" className="bg-neutral-900 text-white">Elegir ({smearCustomFrames.length})</option>
                  <option value="all" className="bg-neutral-900 text-white">Todos ({project.frames.length})</option>
                </select>
              </div>
            )}
            {smearScopeMode === 'count' && project.frames.length > 1 && (
              <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                <span className="text-[11px] text-neutral-300">Cant:</span>
                <input
                  type="number"
                  min={1}
                  max={project.frames.length - currentFrameIndex}
                  value={smearScopeCount}
                  onChange={(e) => setSmearScopeCount(Math.max(1, Number(e.target.value)))}
                  className="w-12 bg-neutral-900 text-xs text-white font-mono px-1.5 py-0.5 rounded border border-neutral-800 text-center"
                />
              </div>
            )}
            <button
              onClick={handleBakeMotionSmear}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setMotionSmearSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 17. TEMBLOR DE CÁMARA */}
        {selectedTool === 'camera-shake-fx' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">Temblor Cámara</span>
            </span>
            {(
              [
                { id: 'impact', label: 'Impacto' },
                { id: 'rumble', label: 'Sismo' },
                { id: 'vertical-slam', label: 'Golpe V' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                onClick={() => setShakeStyle(st.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] whitespace-nowrap ${
                  shakeStyle === st.id ? 'bg-neutral-700 text-white' : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {st.label}
              </button>
            ))}
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Fuerza</span>
              <input
                type="range"
                min={6}
                max={60}
                value={shakeIntensity}
                onChange={(e) => setShakeIntensity(Number(e.target.value))}
                className="w-12 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">{shakeDuration}f</span>
              <input
                type="range"
                min={3}
                max={16}
                value={shakeDuration}
                onChange={(e) => setShakeDuration(Number(e.target.value))}
                className="w-12 studio-slider"
              />
            </div>
            <button
              onClick={handleApplyCameraShake}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar F{currentFrameIndex + 1}
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 18. FUSIONAR Y APLANAR CAPAS */}
        {selectedTool === 'layer-merge-flatten' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Merge className="w-4 h-4" />
              <span className="hidden sm:inline">Fusionar Capas</span>
            </span>
            <button
              onClick={() => handleMergeLayerUp(false)}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Unir Arriba (1F)
            </button>
            <button
              onClick={() => handleMergeLayerUp(true)}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Unir Arriba (Todos)
            </button>
            <button
              onClick={() => handleMergeLayerDown(false)}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Unir Abajo (1F)
            </button>
            <button
              onClick={() => handleMergeLayerDown(true)}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Unir Abajo (Todos)
            </button>
            <button
              onClick={() => handleFlattenLayers(false)}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Aplanar 1F
            </button>
            <button
              onClick={() => handleFlattenLayers(true)}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Aplanar Todo
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 19. RITMO BPM */}
        {selectedTool === 'frame-pace-timer' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Timer className="w-4 h-4" />
              <span className="hidden sm:inline">Ritmo BPM</span>
            </span>
            <button
              onClick={handleTapTempoBpm}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-bold whitespace-nowrap min-h-[34px]"
            >
              TAP Ritmo
            </button>
            <input
              type="range"
              min={40}
              max={220}
              value={bpmValue}
              onChange={(e) => setBpmValue(Number(e.target.value))}
              className="w-20 studio-slider"
            />
            <span className="text-xs font-mono text-neutral-200 whitespace-nowrap">
              {bpmValue} BPM ({computeFramesPerBeat(project.fps, bpmValue)}f/beat)
            </span>
            <button
              onClick={handleApplyBpmHolds}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Ajustar Frames
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 20. RUEDA DE ARMONÍA DE COLOR */}
        {selectedTool === 'color-harmony-wheel' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <SwatchBook className="w-4 h-4" />
              <span className="hidden sm:inline">Armonía</span>
            </span>
            <select
              value={harmonyMode}
              onChange={(e) => setHarmonyMode(e.target.value as ColorHarmonyMode)}
              className="bg-neutral-950 border border-neutral-700 rounded-xl px-2 py-1 text-[11px] text-white outline-none min-h-[32px]"
            >
              <option value="complementary">Complementaria</option>
              <option value="triadic">Triádica</option>
              <option value="analogous">Análoga</option>
              <option value="split-comp">Dividida</option>
              <option value="monochromatic">Monocroma</option>
            </select>
            <div className="flex items-center gap-1 shrink-0">
              {computeColorHarmonySwatches(brushColor, harmonyMode).map((hex, i) => (
                <button
                  key={`${hex}-${i}`}
                  onClick={() => {
                    setBrushColor(hex);
                    showToastMsg(`Color elegido: ${hex}`);
                  }}
                  style={{ backgroundColor: hex }}
                  className={`w-7 h-7 rounded-full border-2 shrink-0 ${
                    brushColor.toLowerCase() === hex.toLowerCase()
                      ? 'border-white scale-110'
                      : 'border-neutral-700'
                  }`}
                  title={`Elegir ${hex}`}
                />
              ))}
            </div>
            <button
              onClick={() => {
                const curEls = project.frames[currentFrameIndex]?.elements || [];
                const nextEls = applyColorTintToLayerElements(
                  project.width,
                  project.height,
                  activeLayerId,
                  curEls,
                  brushColor,
                  harmonyTintStrength
                );
                const nextFrames = project.frames.map((f, idx) =>
                  idx === currentFrameIndex ? { ...f, elements: nextEls } : f
                );
                commitFrames(nextFrames);
                showToastMsg('Capa teñida con color seleccionado');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[34px]"
            >
              Teñir Capa
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 21. EDICIÓN EN LOTE DE FRAMES */}
        {selectedTool === 'batch-frame-edit' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <ListChecks className="w-4 h-4" />
              <span className="hidden sm:inline">Lote Frames</span>
            </span>
            <span className="text-[11px] font-mono text-neutral-300 whitespace-nowrap">
              F{batchStartFrame + 1}–F{batchEndFrame + 1}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(0, project.frames.length - 1)}
              value={batchStartFrame}
              onChange={(e) => setBatchStartFrame(Math.min(batchEndFrame, Number(e.target.value)))}
              className="w-12 studio-slider"
              title="Inicio rango"
            />
            <input
              type="range"
              min={0}
              max={Math.max(0, project.frames.length - 1)}
              value={batchEndFrame}
              onChange={(e) => setBatchEndFrame(Math.max(batchStartFrame, Number(e.target.value)))}
              className="w-12 studio-slider"
              title="Fin rango"
            />
            <select
              value={batchOp}
              onChange={(e) => setBatchOp(e.target.value as BatchFrameOp)}
              className="bg-neutral-950 border border-neutral-700 rounded-xl px-2 py-1 text-[11px] text-white outline-none min-h-[32px]"
            >
              <option value="shift">Mover X/Y</option>
              <option value="scale">Escalar</option>
              <option value="fade-in">Fade In</option>
              <option value="fade-out">Fade Out</option>
              <option value="clear">Limpiar Capa</option>
            </select>
            {batchOp === 'shift' && (
              <>
                <input
                  type="number"
                  value={batchDx}
                  onChange={(e) => setBatchDx(Number(e.target.value))}
                  className="w-12 bg-neutral-950 border border-neutral-700 rounded-lg px-1.5 py-1 text-[11px] text-white"
                  title="Desplazamiento X"
                />
                <input
                  type="number"
                  value={batchDy}
                  onChange={(e) => setBatchDy(Number(e.target.value))}
                  className="w-12 bg-neutral-950 border border-neutral-700 rounded-lg px-1.5 py-1 text-[11px] text-white"
                  title="Desplazamiento Y"
                />
              </>
            )}
            {batchOp === 'scale' && (
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.05}
                value={batchScale}
                onChange={(e) => setBatchScale(Number(e.target.value))}
                className="w-14 studio-slider"
              />
            )}
            <button
              onClick={handleApplyBatchFrames}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 22. ONOMATOPEYAS CÓMIC / MANGA */}
        {selectedTool === 'speech-sfx-stamp' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <MessageSquarePlus className="w-4 h-4" />
              <span className="hidden sm:inline">Onomatopeya</span>
            </span>
            <input
              type="text"
              value={sfxConfig.text}
              onChange={(e) => setSfxConfig((c) => ({ ...c, text: e.target.value }))}
              className="w-24 bg-neutral-950 border border-neutral-700 rounded-xl px-2 py-1 text-xs text-white outline-none"
              placeholder="¡BAM!"
            />
            <div className="flex items-center gap-1 shrink-0">
              {SFX_PRESET_LABELS.slice(0, 4).map((lbl) => (
                <button
                  key={lbl}
                  onClick={() => setSfxConfig((c) => ({ ...c, text: lbl }))}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap ${
                    sfxConfig.text === lbl ? 'bg-neutral-700 text-neutral-950' : 'bg-neutral-800 text-neutral-200'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <input
              type="color"
              value={sfxConfig.fillColor}
              onChange={(e) => setSfxConfig((c) => ({ ...c, fillColor: e.target.value }))}
              className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer shrink-0"
            />
            <input
              type="range"
              min={0.5}
              max={2.2}
              step={0.1}
              value={sfxConfig.scale}
              onChange={(e) => setSfxConfig((c) => ({ ...c, scale: Number(e.target.value) }))}
              className="w-14 studio-slider"
              title="Escala"
            />
            <button
              onClick={() => setSfxConfig((c) => ({ ...c, showBurst: !c.showBurst }))}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                sfxConfig.showBurst ? 'bg-neutral-800/35 border border-neutral-400 text-neutral-200' : 'bg-neutral-800 text-neutral-300'
              }`}
            >
              Explosión
            </button>
            <button
              onClick={() => {
                setSfxCursor(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 23. GENERADOR DE CIELO / FONDO */}
        {selectedTool === 'background-sky-gen' && skyBgSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Sparkle className="w-4 h-4" />
              <span className="hidden sm:inline">Fondo Anime</span>
            </span>
            {(
              [
                { id: 'sunset', label: 'Ocaso' },
                { id: 'cosmos', label: 'Cosmos' },
                { id: 'action-radial', label: 'Acción' },
                { id: 'pastel-clouds', label: 'Nubes' },
                { id: 'cyber-grid', label: 'Cyber' },
              ] as { id: SkyBgPreset; label: string }[]
            ).map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  const defs = getSkyBgDefaults(p.id);
                  skyBgSession.preset = p.id;
                  skyBgSession.colorA = defs.colorA;
                  skyBgSession.colorB = defs.colorB;
                  skyBgSession.accentColor = defs.accentColor;
                  renderSkyBgPreview(skyBgSession);
                  setSkyBgTick((t) => t + 1);
                }}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] whitespace-nowrap ${
                  skyBgSession.preset === p.id ? 'bg-neutral-700 text-white' : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {p.label}
              </button>
            ))}
            <input
              type="color"
              value={skyBgSession.colorA}
              onChange={(e) => {
                skyBgSession.colorA = e.target.value;
                renderSkyBgPreview(skyBgSession);
                setSkyBgTick((t) => t + 1);
              }}
              className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer shrink-0"
            />
            <input
              type="color"
              value={skyBgSession.colorB}
              onChange={(e) => {
                skyBgSession.colorB = e.target.value;
                renderSkyBgPreview(skyBgSession);
                setSkyBgTick((t) => t + 1);
              }}
              className="w-6 h-6 rounded bg-transparent border border-neutral-700 cursor-pointer shrink-0"
            />
            <button
              onClick={handleBakeSkyBg}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setSkyBgSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 24. LIMPIAR HALOS / DEFRINGE */}
        {selectedTool === 'pixel-clean-defringe' && defringeSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Eraser className="w-4 h-4" />
              <span className="hidden sm:inline">Limpiar Halos</span>
            </span>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Radio {defringeSession.erodePx}px</span>
              <input
                type="range"
                min={1}
                max={4}
                step={1}
                value={defringeSession.erodePx}
                onChange={(e) => {
                  defringeSession.erodePx = Number(e.target.value);
                  renderDefringePreview(defringeSession);
                  setDefringeTick((t) => t + 1);
                }}
                className="w-12 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Corte</span>
              <input
                type="range"
                min={10}
                max={160}
                step={5}
                value={defringeSession.alphaCutoff}
                onChange={(e) => {
                  defringeSession.alphaCutoff = Number(e.target.value);
                  renderDefringePreview(defringeSession);
                  setDefringeTick((t) => t + 1);
                }}
                className="w-14 studio-slider"
              />
            </div>
            <button
              onClick={handleBakeDefringe}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setDefringeSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 25. BUCLE PERFECTO */}
        {selectedTool === 'loop-seam-helper' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-500/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-300 whitespace-nowrap px-1">
              <Repeat className="w-4 h-4" />
              <span className="hidden sm:inline">Bucle Perfecto</span>
            </span>
            <button
              onClick={() =>
                setLoopSeamConfig((c) => ({ ...c, showFirstFrameGhost: !c.showFirstFrameGhost }))
              }
              className={`px-2 py-1 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[32px] ${
                loopSeamConfig.showFirstFrameGhost
                  ? 'bg-neutral-800/30 border-neutral-400 text-neutral-200'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-300'
              }`}
            >
              Guía F1 {loopSeamConfig.showFirstFrameGhost ? 'ON' : 'OFF'}
            </button>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Mezclar {loopSeamConfig.blendCount}f</span>
              <input
                type="range"
                min={1}
                max={6}
                value={loopSeamConfig.blendCount}
                onChange={(e) =>
                  setLoopSeamConfig((c) => ({ ...c, blendCount: Number(e.target.value) }))
                }
                className="w-12 studio-slider"
              />
            </div>
            <button
              onClick={handleBlendLoopSeam}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Unir Final → F1
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 26. LÁPIZ VECTORIAL + SUBCAPAS LINE/COLOR ART */}
        {(selectedTool === 'vector-pencil' || selectedTool === 'sublayer-art') && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
              <Pencil className="w-4 h-4 text-neutral-300" />
              <span className="hidden sm:inline">
                {selectedTool === 'vector-pencil' ? 'Lápiz Vector' : 'Subcapas Arte'}
              </span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
              {(['line-art', 'color-art'] as ArtSubLayer[]).map((sl) => (
                <button
                  key={sl}
                  onClick={() => setActiveSubLayer(sl)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap min-h-[32px] ${
                    activeSubLayer === sl ? 'bg-neutral-700 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {sl === 'line-art' ? 'Line Art' : 'Color Art'}
                </button>
              ))}
            </div>
            <button
              onClick={handleRunCreateColorArtFromLineArt}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[32px]"
            >
              Line → Color Art
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 27. EDITOR DE LÁPIZ (GROSOR Y NODOS CENTRALES) */}
        {selectedTool === 'pencil-editor' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
              <Spline className="w-4 h-4 text-neutral-300" />
              <span className="hidden sm:inline">Editor Lápiz</span>
            </span>
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
              {(['width', 'move'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() =>
                    setPencilEditorTarget((prev) =>
                      prev ? { ...prev, mode: m } : prev
                    )
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                    (pencilEditorTarget?.mode || 'width') === m
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {m === 'width' ? 'Grosor Nodo' : 'Mover Nodo'}
                </button>
              ))}
            </div>
            {(['fine-tips', 'bold-center', 'uniform'] as const).map((preset) => (
              <button
                key={preset}
                disabled={!pencilEditorTarget}
                onClick={() => {
                  if (!pencilEditorTarget) return;
                  const nextFrames = project.frames.map((f, idx) =>
                    idx !== currentFrameIndex
                      ? f
                      : {
                          ...f,
                          elements: f.elements.map((el) =>
                            el.id === pencilEditorTarget.id
                              ? applyPencilTaperPreset(el, preset)
                              : el
                          ),
                        }
                  );
                  commitFrames(nextFrames);
                }}
                className="px-2 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[32px]"
              >
                {preset === 'fine-tips' ? 'Puntas Finas' : preset === 'bold-center' ? 'Centro Grueso' : 'Uniforme'}
              </button>
            ))}
            <button
              disabled={!pencilEditorTarget}
              onClick={() => {
                if (!pencilEditorTarget) return;
                const nextFrames = project.frames.map((f, idx) =>
                  idx !== currentFrameIndex
                    ? f
                    : {
                        ...f,
                        elements: f.elements.map((el) =>
                          el.id === pencilEditorTarget.id ? smoothPencilElement(el) : el
                        ),
                      }
                );
                commitFrames(nextFrames);
              }}
              className="px-2.5 py-1 rounded-xl bg-neutral-700 hover:bg-neutral-600 disabled:opacity-40 text-white text-[11px] font-semibold min-h-[32px]"
            >
              Suavizar
            </button>
            <button
              onClick={() => {
                setPencilEditorTarget(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 28. CREATE COLOUR ART FROM LINE ART */}
        {selectedTool === 'create-color-art' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-2 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap">
              Create Colour Art from Line Art
            </span>
            <button
              onClick={handleRunCreateColorArtFromLineArt}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Extraer a Color Art
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 29. STROKE INVISIBLE / CLOSE GAP / PAINT UNPAINTED / REPAINT */}
        {(selectedTool === 'invisible-stroke' ||
          selectedTool === 'close-gap' ||
          selectedTool === 'paint-unpainted' ||
          selectedTool === 'repaint') &&
          !isPlaying && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
            >
              <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
                {selectedTool === 'invisible-stroke'
                  ? 'Stroke (Trazo Invisible)'
                  : selectedTool === 'close-gap'
                  ? 'Close Gap'
                  : selectedTool === 'paint-unpainted'
                  ? 'Paint Unpainted'
                  : 'Repaint'}
              </span>
              <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
                {(['line-art', 'color-art'] as ArtSubLayer[]).map((sl) => (
                  <button
                    key={sl}
                    onClick={() => setActiveSubLayer(sl)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold ${
                      activeSubLayer === sl ? 'bg-neutral-700 text-white' : 'text-neutral-400'
                    }`}
                  >
                    {sl === 'line-art' ? 'Line' : 'Color'}
                  </button>
                ))}
              </div>
              {selectedTool === 'close-gap' && (
                <>
                  <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                    <span className="text-[11px] text-neutral-300">Radio {closeGapRadius}px</span>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      step={2}
                      value={closeGapRadius}
                      onChange={(e) => setCloseGapRadius(Number(e.target.value))}
                      className="w-16 studio-slider"
                    />
                  </div>
                  <button
                    onClick={handleAutoCloseGaps}
                    className="px-2.5 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px]"
                  >
                    Auto-Cerrar
                  </button>
                </>
              )}
              <button
                onClick={() => setShowInvisibleStrokes((v) => !v)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border whitespace-nowrap min-h-[32px] ${
                  showInvisibleStrokes
                    ? 'bg-neutral-700 border-neutral-500 text-white'
                    : 'bg-neutral-800 border-neutral-700 text-neutral-400'
                }`}
              >
                Guías {showInvisibleStrokes ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={() => setSelectedTool('pencil')}
                className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

        {/* 30. GUÍAS UNIFICADAS DE SIMETRÍA Y PERSPECTIVA */}
        {selectedTool === 'symmetry-perspective-guides' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
              <button
                onClick={() => setGuideComboMode('symmetry')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                  guideComboMode === 'symmetry' ? 'bg-neutral-700 text-white' : 'text-neutral-400'
                }`}
              >
                Simetría
              </button>
              <button
                onClick={() => setGuideComboMode('perspective')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                  guideComboMode === 'perspective' ? 'bg-neutral-700 text-white' : 'text-neutral-400'
                }`}
              >
                Perspectiva
              </button>
            </div>
            {guideComboMode === 'symmetry' ? (
              <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
                {(['vertical', 'horizontal', 'quad', 'radial'] as SymmetryMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => setSymmetryMode(m)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold ${
                      symmetryMode === m ? 'bg-neutral-700 text-white' : 'text-neutral-400'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            ) : (
              perspectiveSession && (
                <div className="flex items-center bg-neutral-950 rounded-xl p-0.5 border border-neutral-800 shrink-0">
                  {(['1pt', '2pt', '3pt'] as PerspectiveMode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() =>
                        setPerspectiveSession((p) => (p ? { ...p, mode: m } : null))
                      }
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold ${
                        perspectiveSession.mode === m
                          ? 'bg-neutral-700 text-white'
                          : 'text-neutral-400'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )
            )}
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 31. PAPEL CEBOLLA AVANZADO */}
        {selectedTool === 'advanced-onion' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="flex items-center gap-1 text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
              <Ghost className="w-4 h-4 text-neutral-300" />
              <span className="hidden sm:inline">Papel Cebolla</span>
            </span>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Prev {onionSkinConfig.prevCount}</span>
              <input
                type="range"
                min={0}
                max={5}
                step={1}
                value={onionSkinConfig.prevCount}
                onChange={(e) =>
                  handleUpdateOnionSkinConfig({ prevCount: Number(e.target.value) })
                }
                className="w-14 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Sig {onionSkinConfig.nextCount}</span>
              <input
                type="range"
                min={0}
                max={5}
                step={1}
                value={onionSkinConfig.nextCount}
                onChange={(e) =>
                  handleUpdateOnionSkinConfig({ nextCount: Number(e.target.value) })
                }
                className="w-14 studio-slider"
              />
            </div>
            <button
              onClick={() =>
                handleUpdateOnionSkinConfig({
                  colorMode: onionSkinConfig.colorMode === 'original' ? 'tint' : 'original',
                })
              }
              className="px-2 py-1 rounded-xl bg-neutral-800 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[32px]"
            >
              {onionSkinConfig.colorMode === 'original' ? 'Color Orig.' : 'Tinte R/B'}
            </button>
            <button
              onClick={() => handleSelectToolUnified('frame-shift')}
              className="px-2.5 py-1 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[32px]"
            >
              Mover y Trazar
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 32. MORPHING VECTORIAL */}
        {selectedTool === 'morphing' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
              Morphing F{currentFrameIndex + 1}→F{morphTargetIdx + 1}
            </span>
            <button
              onClick={() => {
                const cands = project.frames.map((_, i) => i).filter((i) => i !== currentFrameIndex);
                if (cands.length === 0) return;
                const pos = cands.indexOf(morphTargetIdx);
                setMorphTargetIdx(cands[(pos + 1) % cands.length]);
              }}
              className="px-2 py-1 rounded-xl bg-neutral-800 text-neutral-200 text-[11px] font-semibold min-h-[32px]"
            >
              Destino
            </button>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">Pasos {morphSteps}</span>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={morphSteps}
                onChange={(e) => setMorphSteps(Number(e.target.value))}
                className="w-14 studio-slider"
              />
            </div>
            <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
              <span className="text-[11px] text-neutral-300">T {Math.round(morphRatio * 100)}%</span>
              <input
                type="range"
                min={0.05}
                max={0.95}
                step={0.05}
                value={morphRatio}
                onChange={(e) => setMorphRatio(Number(e.target.value))}
                className="w-14 studio-slider"
              />
            </div>
            <button
              onClick={() => setMorphPreviewOn((v) => !v)}
              className={`px-2 py-1 rounded-xl text-[11px] font-semibold border min-h-[32px] ${
                morphPreviewOn ? 'bg-neutral-700 border-neutral-500 text-white' : 'bg-neutral-800 border-neutral-700 text-neutral-400'
              }`}
            >
              Vista
            </button>
            <button
              onClick={handleApplyMorphing}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Generar +{morphSteps}
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 33. CURVE DEFORMER */}
        {selectedTool === 'curve-deformer' && curveDeformerSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
              Curve Deformer (4 nodos)
            </span>
            <button
              onClick={() =>
                setCurveDeformerSession((prev) =>
                  prev
                    ? { ...prev, handles: prev.restHandles.map((p) => ({ ...p })) as [Point, Point, Point, Point] }
                    : null
                )
              }
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold min-h-[34px]"
            >
              Restaurar
            </button>
            <button
              onClick={handleApplyCurveDeformer}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setCurveDeformerSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 34. ENVELOPE DEFORMER */}
        {selectedTool === 'envelope-deformer' && envelopeDeformerSession && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
              Envelope Deformer (8 nodos)
            </span>
            <button
              onClick={() =>
                setEnvelopeDeformerSession((prev) =>
                  prev ? { ...prev, nodes: prev.restNodes.map((p) => ({ ...p })) } : null
                )
              }
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold min-h-[34px]"
            >
              Restaurar
            </button>
            <button
              onClick={handleApplyEnvelopeDeformer}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar
            </button>
            <button
              onClick={() => {
                setEnvelopeDeformerSession(null);
                setSelectedTool('pencil');
              }}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[34px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 35. MASTER CONTROLLERS */}
        {selectedTool === 'master-controllers' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
              Master Controller
            </span>
            <button
              onClick={() => handleCaptureMasterPose('A')}
              className="px-2 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[32px]"
            >
              Pose A (F{(project.masterControllers?.[masterControllerIdx]?.frameIndices?.[0] ?? 0) + 1})
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={masterBlendX}
              onChange={(e) => setMasterBlendX(Number(e.target.value))}
              className="w-24 studio-slider"
            />
            <span className="text-[11px] font-mono text-neutral-300 w-9">
              {Math.round(masterBlendX * 100)}%
            </span>
            <button
              onClick={() => handleCaptureMasterPose('B')}
              className="px-2 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold whitespace-nowrap min-h-[32px]"
            >
              Pose B (F{(project.masterControllers?.[masterControllerIdx]?.frameIndices?.[1] ?? 1) + 1})
            </button>
            <button
              onClick={() => handleApplyMasterBlendToCurrent(masterBlendX)}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Aplicar Pose
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 36. BREAKDOWN ASSISTANT */}
        {selectedTool === 'breakdown-assistant' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
              Breakdown F{breakdownPrevIdx + 1}↔F{breakdownNextIdx + 1}
            </span>
            {[25, 33, 50, 67, 75].map((pct) => (
              <button
                key={pct}
                onClick={() => setBreakdownPercent(pct)}
                className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold min-h-[32px] ${
                  breakdownPercent === pct ? 'bg-neutral-700 text-white' : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {pct}%
              </button>
            ))}
            <input
              type="range"
              min={10}
              max={90}
              step={5}
              value={breakdownPercent}
              onChange={(e) => setBreakdownPercent(Number(e.target.value))}
              className="w-20 studio-slider"
            />
            <button
              onClick={() => setBreakdownPreviewOn((v) => !v)}
              className={`px-2 py-1 rounded-xl text-[11px] font-semibold border min-h-[32px] ${
                breakdownPreviewOn ? 'bg-neutral-700 border-neutral-500 text-white' : 'bg-neutral-800 border-neutral-700 text-neutral-400'
              }`}
            >
              Vista
            </button>
            <button
              onClick={handleApplyBreakdown}
              className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold whitespace-nowrap min-h-[34px] flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Insertar
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 37. PALETAS DE COLOR DINÁMICAS */}
        {selectedTool === 'dynamic-palettes' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
          >
            <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
              Paleta Dinámica
            </span>
            {(project.dynamicSwatches || []).map((sw) => (
              <div
                key={sw.id}
                className={`flex items-center gap-1 px-1.5 py-1 rounded-xl border shrink-0 ${
                  activeSwatchId === sw.id
                    ? 'bg-neutral-800 border-neutral-400'
                    : 'bg-neutral-950 border-neutral-800'
                }`}
              >
                <input
                  type="color"
                  value={sw.color}
                  onChange={(e) => handleUpdateDynamicSwatchColor(sw.id, e.target.value)}
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                  title="Editar color en todos los fotogramas"
                />
                <button
                  onClick={() => {
                    setActiveSwatchId(sw.id);
                    setBrushColor(sw.color);
                  }}
                  className="text-[11px] font-semibold text-neutral-200 whitespace-nowrap"
                >
                  {sw.name}
                </button>
                <button
                  onClick={() => handleLinkLayerColorToSwatch(sw.id)}
                  className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-[10px] text-neutral-300"
                  title="Vincular trazos similares de la capa actual"
                >
                  Vincular
                </button>
              </div>
            ))}
            <input
              type="text"
              value={newSwatchName}
              onChange={(e) => setNewSwatchName(e.target.value)}
              className="w-20 bg-neutral-950 border border-neutral-800 rounded-lg px-2 py-1 text-[11px] text-white outline-none"
              placeholder="Nombre"
            />
            <button
              onClick={() => handleCreateDynamicSwatch(newSwatchName, brushColor)}
              className="px-2.5 py-1 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-[11px] font-semibold whitespace-nowrap min-h-[32px]"
            >
              + Muestra
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 38. VISTA DE NODOS ACCESO RÁPIDO */}
        {(selectedTool === 'node-view' ||
          selectedTool === 'node-cutter' ||
          selectedTool === 'node-autopatch' ||
          selectedTool === 'node-fx-pack') &&
          !nodeViewOpen &&
          !isPlaying && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-3 py-1.5 flex items-center gap-2 shadow-2xl z-30"
            >
              <span className="text-xs font-semibold text-neutral-200">
                Nodos ({project.compositorNodes?.length || 0})
              </span>
              <button
                onClick={() => setNodeViewOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold"
              >
                Abrir Vista de Nodos
              </button>
              <button
                onClick={() => setSelectedTool('pencil')}
                className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

        {/* 39. CÁMARA MULTIPLANO EN ESPACIO 3D */}
        {selectedTool === 'multiplane-3d' && !isPlaying && (() => {
          const cam = project.multiplaneCamera || {
            enabled: true,
            camX: 0,
            camY: 0,
            camZ: 0,
            focalLength: 1000,
            dofBlur: 0,
          };
          const activeLayer = project.layers.find((l) => l.id === activeLayerId);
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[96vw] bg-neutral-900/95 backdrop-blur-md border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-30 overflow-x-auto"
            >
              <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap px-1">
                Cámara 3D Multiplano
              </span>
              <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                <span className="text-[11px] text-neutral-300">CamZ {cam.camZ}</span>
                <input
                  type="range"
                  min={-500}
                  max={500}
                  step={10}
                  value={cam.camZ}
                  onChange={(e) =>
                    handleUpdateMultiplaneCamera({ camZ: Number(e.target.value) }, false)
                  }
                  onPointerUp={commitLiveStateSnapshot}
                  className="w-16 studio-slider"
                />
              </div>
              <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                <span className="text-[11px] text-neutral-300">
                  Z Capa {activeLayer?.zDepth ?? 0}
                </span>
                <input
                  type="range"
                  min={-400}
                  max={400}
                  step={10}
                  value={activeLayer?.zDepth ?? 0}
                  onChange={(e) =>
                    handleUpdateLayerMeta(activeLayerId, { zDepth: Number(e.target.value) })
                  }
                  className="w-16 studio-slider"
                />
              </div>
              <div className="flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800 shrink-0">
                <span className="text-[11px] text-neutral-300">DOF {cam.dofBlur || 0}</span>
                <input
                  type="range"
                  min={0}
                  max={8}
                  step={0.5}
                  value={cam.dofBlur || 0}
                  onChange={(e) =>
                    handleUpdateMultiplaneCamera({ dofBlur: Number(e.target.value) }, false)
                  }
                  onPointerUp={commitLiveStateSnapshot}
                  className="w-12 studio-slider"
                />
              </div>
              <button
                onClick={() =>
                  handleUpdateMultiplaneCamera({ camX: 0, camY: 0, camZ: 0, dofBlur: 0 })
                }
                className="px-2 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold min-h-[32px]"
              >
                Reset
              </button>
              <button
                onClick={() => setSelectedTool('pencil')}
                className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })()}

        {/* NEW NOVEL TOOLS FLOATING CONTROLS */}
        {selectedTool === 'kaleidoscope-draw' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="bg-neutral-900/95 border border-sky-400/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl overflow-x-auto"
          >
            <span className="text-xs font-semibold text-sky-300 whitespace-nowrap">Caleidoscopio</span>
            {[4, 6, 8, 12, 16].map((n) => (
              <button
                key={n}
                onClick={() => setKaleidoscopeSectors(n)}
                className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold min-h-[32px] ${
                  kaleidoscopeSectors === n ? 'bg-sky-600 text-white' : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {n}x
              </button>
            ))}
            <button
              onClick={() => setKaleidoscopeMirror((m) => !m)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                kaleidoscopeMirror ? 'bg-sky-600 text-white' : 'bg-neutral-800 text-neutral-300'
              }`}
            >
              Espejo {kaleidoscopeMirror ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => setKaleidoscopeCenter({ x: project.width / 2, y: project.height / 2 })}
              className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold min-h-[32px]"
            >
              Centrar
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedTool === 'parallel-hatch-ruler' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="bg-neutral-900/95 border border-sky-400/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl overflow-x-auto"
          >
            <span className="text-xs font-semibold text-sky-300 whitespace-nowrap">Regla Paralela</span>
            {[0, 30, 45, 90, 135].map((ang) => (
              <button
                key={ang}
                onClick={() => setParallelHatchAngle(ang)}
                className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold min-h-[32px] ${
                  parallelHatchAngle === ang ? 'bg-sky-600 text-white' : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {ang}°
              </button>
            ))}
            <input
              type="range"
              min={0}
              max={179}
              step={1}
              value={parallelHatchAngle}
              onChange={(e) => setParallelHatchAngle(Number(e.target.value))}
              className="w-20 studio-slider"
            />
            <span className="text-[11px] font-mono text-neutral-300 w-9">{parallelHatchAngle}°</span>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedTool === 'radial-focus-ruler' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="bg-neutral-900/95 border border-amber-400/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-2 shadow-2xl overflow-x-auto"
          >
            <span className="text-xs font-semibold text-amber-300 whitespace-nowrap">
              Foco Radial (arrastra el punto amarillo)
            </span>
            <button
              onClick={() => setRadialFocusPoint({ x: project.width / 2, y: project.height / 2 })}
              className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold min-h-[32px]"
            >
              Centrar
            </button>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedTool === 'mirror-lasso-fill' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="bg-neutral-900/95 border border-violet-400/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl overflow-x-auto"
          >
            <span className="text-xs font-semibold text-violet-300 whitespace-nowrap">Relleno Lazo Espejo</span>
            {(
              [
                { id: 'horizontal', label: 'Horizontal' },
                { id: 'vertical', label: 'Vertical' },
                { id: 'quad', label: 'Cuádruple' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => setMirrorLassoMode(m.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold min-h-[32px] ${
                  mirrorLassoMode === m.id ? 'bg-violet-600 text-white' : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {m.label}
              </button>
            ))}
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedTool === 'fill' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="bg-neutral-900/95 border border-sky-400/50 rounded-2xl px-3 py-1.5 flex items-center gap-3 shadow-2xl overflow-x-auto"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300 whitespace-nowrap">
              <PaintBucket className="w-3.5 h-3.5" />
              <span>Relleno</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-neutral-300 whitespace-nowrap">Tolerancia</span>
              <input
                type="range"
                min={4}
                max={125}
                step={1}
                value={fillTolerance}
                onChange={(e) => setFillTolerance(Number(e.target.value))}
                className="w-20 studio-slider"
                title="Tolerancia de relleno"
              />
              <span className="text-[11px] font-mono text-white w-7 tabular-nums">{fillTolerance}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-neutral-300 whitespace-nowrap">Dilatación</span>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                value={fillDilation}
                onChange={(e) => setFillDilation(Number(e.target.value))}
                className="w-20 studio-slider"
                title="Expansión o dilatación del borde de relleno"
              />
              <span className="text-[11px] font-mono text-white w-8 tabular-nums">{fillDilation}px</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setFillTolerance(38);
                setFillDilation(1);
              }}
              className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold min-h-[30px] whitespace-nowrap"
              title="Restablecer valores por defecto"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedTool === 'gradient-stroke-pen' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="bg-neutral-900/95 border border-rose-400/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-2 shadow-2xl overflow-x-auto"
          >
            <span className="text-xs font-semibold text-rose-300 whitespace-nowrap">Pluma Degradada</span>
            <span className="w-4 h-4 rounded-full border border-white/40" style={{ backgroundColor: brushColor }} />
            <span className="text-xs text-neutral-400">→</span>
            <input
              type="color"
              value={gradientStrokeEndColor}
              onChange={(e) => setGradientStrokeEndColor(e.target.value)}
              className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border border-neutral-600"
              title="Color final del trazo degradado"
            />
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedTool === 'ribbon-parallel-3' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="bg-neutral-900/95 border border-cyan-400/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-2 shadow-2xl overflow-x-auto"
          >
            <span className="text-xs font-semibold text-cyan-300 whitespace-nowrap">Cinta Triple</span>
            <input
              type="range"
              min={6}
              max={40}
              step={1}
              value={ribbonSpacing}
              onChange={(e) => setRibbonSpacing(Number(e.target.value))}
              className="w-20 studio-slider"
            />
            <span className="text-[11px] font-mono text-neutral-300">{ribbonSpacing}px</span>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedTool === 'pixel-mosaic-brush' && !isPlaying && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="bg-neutral-900/95 border border-emerald-400/50 rounded-2xl px-2.5 py-1.5 flex items-center gap-2 shadow-2xl overflow-x-auto"
          >
            <span className="text-xs font-semibold text-emerald-300 whitespace-nowrap">Mosaico Pixel</span>
            <input
              type="range"
              min={8}
              max={48}
              step={2}
              value={mosaicCellSize}
              onChange={(e) => setMosaicCellSize(Number(e.target.value))}
              className="w-20 studio-slider"
            />
            <span className="text-[11px] font-mono text-neutral-300">{mosaicCellSize}px</span>
            <button
              onClick={() => setSelectedTool('pencil')}
              className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {(selectedTool === 'spatter-mask-sprayer' ||
          selectedTool === 'magic-eraser-color' ||
          selectedTool === 'shape-triangle-tool' ||
          selectedTool === 'shape-arrow-tool' ||
          selectedTool === 'shape-speech-cloud') &&
          !isPlaying && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="bg-neutral-900/95 border border-neutral-600/60 rounded-2xl px-2.5 py-1.5 flex items-center gap-2 shadow-2xl overflow-x-auto"
            >
              <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap">
                {selectedTool === 'spatter-mask-sprayer'
                  ? 'Spray Salpicadura: desliza para rociar partículas'
                  : selectedTool === 'magic-eraser-color'
                  ? 'Borrador Mágico: toca un color contiguo para borrarlo'
                  : selectedTool === 'shape-triangle-tool'
                  ? 'Triángulo: arrastra sobre el lienzo'
                  : selectedTool === 'shape-arrow-tool'
                  ? 'Flecha: arrastra desde el inicio hasta la punta'
                  : 'Nube Cómic: arrastra para crear globo festoneado'}
              </span>
              <button
                onClick={() => setSelectedTool('pencil')}
                className="px-2 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[32px]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          </div>
          </div>
        </div>

        {/* RIGHT-SIDE COLLAPSIBLE ANCHOR PANEL (hidden in Fullscreen) */}
        {dragHoverRightEdge && !isFullscreen && (
          <div className="absolute right-0 top-12 bottom-12 w-14 bg-neutral-800/20 border-l-2 border-neutral-400 pointer-events-none z-20 flex items-center justify-center">
            <Pin className="w-5 h-5 text-neutral-300" />
          </div>
        )}

        {!isPlaying && !isFullscreen && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-30 flex items-center justify-end pointer-events-none"
          >
            {/* Collapsed right-edge strip (slides in from right when dock is hidden) */}
            <div
              aria-hidden={rightPanelOpen}
              className={`absolute right-0 top-1/2 -translate-y-1/2 flex flex-col items-end gap-1.5 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                rightPanelOpen
                  ? 'translate-x-full opacity-0 pointer-events-none'
                  : 'translate-x-0 opacity-100 pointer-events-auto'
              }`}
            >
              {gearDocked && selectedTool !== 'effects' && (
                <button
                  onClick={openGearModal}
                  tabIndex={rightPanelOpen ? -1 : 0}
                  className="w-10 h-11 rounded-l-2xl frosted-matte hover:bg-white/15 border border-r-0 border-white/15 text-neutral-200 shadow-2xl flex items-center justify-center studio-interactive"
                  title="Abrir panel de herramientas y ajustes"
                >
                  <Settings
                    style={{ transform: `rotate(${gearSpinDeg}deg)` }}
                    className="w-5 h-5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </button>
              )}
              {selectedTool !== 'effects' && (
                <button
                  onClick={() => setNovelMechanicsOpen(true)}
                  tabIndex={rightPanelOpen ? -1 : 0}
                  className="w-10 h-11 rounded-l-2xl frosted-matte hover:bg-white/15 border border-r-0 border-white/15 text-neutral-100 shadow-2xl flex items-center justify-center studio-interactive"
                  title="30 Mecánicas Inéditas de Animación"
                >
                  <Wand2 className="w-4 h-4 icon-anim-spark" />
                </button>
              )}
              <button
                onClick={() => setRightPanelOpen(true)}
                tabIndex={rightPanelOpen ? -1 : 0}
                className="w-10 min-h-[58px] rounded-l-2xl frosted-matte hover:bg-white/15 border border-r-0 border-white/15 text-neutral-200 shadow-2xl flex flex-col items-center justify-center gap-1 studio-interactive"
                title="Mostrar panel derecho de iconos anclados"
              >
                <PanelRightOpen className="w-4 h-4 text-neutral-300 icon-anim-spark" />
                {(floatingButtons.some(
                  (b) => b.enabled && b.docked && isFloatingActionAllowed(b.id)
                ) || gearDocked) && (
                  <span className="text-[10px] font-mono tabular-nums text-neutral-400">
                    {floatingButtons.filter(
                      (b) => b.enabled && b.docked && isFloatingActionAllowed(b.id)
                    ).length + (gearDocked ? 1 : 0)}
                  </span>
                )}
              </button>
            </div>

            {/* Expanded scrollable docked icons panel (slides right to hide) */}
            <div
              aria-hidden={!rightPanelOpen}
              style={{ maxHeight: `${screen.maxDockHeightPx}px` }}
              className={`mr-1.5 sm:mr-2 frosted-matte border border-white/20 rounded-2xl p-1 sm:p-1.5 shadow-2xl flex flex-col items-center gap-1 sm:gap-1.5 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                rightPanelOpen
                  ? 'translate-x-0 opacity-100 pointer-events-auto'
                  : 'translate-x-[calc(100%+20px)] opacity-0 pointer-events-none'
              }`}
            >
              <div className="flex flex-col items-center gap-1 pb-1 border-b border-white/10 w-full shrink-0">
                <button
                  onClick={() => setRightPanelOpen(false)}
                  tabIndex={rightPanelOpen ? 0 : -1}
                  className={`${screen.isCompactWidth || screen.isShortHeight ? 'w-9 h-8' : 'w-10 h-9'} rounded-xl bg-neutral-800/90 hover:bg-neutral-700 text-neutral-200 flex items-center justify-center`}
                  title="Ocultar panel derecho"
                >
                  <PanelRightClose className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setRightPanelEditMode((m) => !m)}
                  tabIndex={rightPanelOpen ? 0 : -1}
                  className={`${screen.isCompactWidth || screen.isShortHeight ? 'w-9 h-7' : 'w-10 h-8'} rounded-xl flex items-center justify-center text-[10px] font-semibold transition-colors ${
                    rightPanelEditMode
                      ? 'bg-neutral-700 text-white'
                      : 'bg-neutral-950 text-neutral-300 hover:text-white'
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

              <div className="flex flex-col items-center gap-1 sm:gap-1.5 flex-1 min-h-0 touch-scroll-y py-0.5 px-0.5">
                {gearDocked && selectedTool !== 'effects' && (
                  <button
                    onClick={() => {
                      if (rightPanelEditMode) {
                        handleToggleGearDock();
                      } else {
                        openGearModal();
                      }
                    }}
                    tabIndex={rightPanelOpen ? 0 : -1}
                    className={`relative w-11 h-11 rounded-xl shadow flex items-center justify-center active:scale-95 transition-all shrink-0 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border-2 ${
                      rightPanelEditMode ? 'ring-2 ring-neutral-400/80 border-neutral-400' : 'border-neutral-500/70'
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
                    tabIndex={rightPanelOpen ? 0 : -1}
                    className="w-11 h-11 rounded-xl border border-dashed border-neutral-700 text-neutral-500 hover:text-neutral-300 flex items-center justify-center"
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
                          tabIndex={rightPanelOpen ? 0 : -1}
                          className={`relative w-11 h-11 rounded-xl shadow flex items-center justify-center active:scale-95 transition-all shrink-0 ${
                            rightPanelEditMode ? 'ring-2 ring-neutral-400/80' : ''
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
          </div>
        )}

        {/* Toast Feedback */}
        {toast && (
          <div className="absolute bottom-3 inset-x-3 flex justify-center pointer-events-none z-30">
            <div className="bg-neutral-900/95 border border-neutral-700 text-white text-xs font-medium px-4 py-2 rounded-xl shadow-xl max-w-full truncate">
              {toast}
            </div>
          </div>
        )}
      </div>

      {/* COLLAPSIBLE COMPACT TIMELINE STRIP (hidden in Solo Dibujo, Fullscreen, and Effects) */}
      {timelineVisible && !isFullscreen && !isDrawingOnly && selectedTool !== 'effects' && (
        <div className="bg-neutral-900/95 border-t border-neutral-800 px-2 sm:px-3 py-1 sm:py-1.5 flex flex-col gap-1 sm:gap-1.5 z-30 shrink-0">
          {/* Compact Audio Sync Strip */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 text-[11px]">
            {!project.audio ? (
              <label className="px-2.5 py-1 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 border border-neutral-600/50 text-neutral-200 font-semibold cursor-pointer flex items-center gap-1.5 shrink-0">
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
                <span className="px-2 py-0.5 rounded-lg bg-neutral-800/20 border border-neutral-500/40 text-neutral-300 font-semibold flex items-center gap-1.5 max-w-[140px] truncate shrink-0">
                  <Music className="w-3 h-3 shrink-0" />
                  <span className="truncate">{project.audio.name}</span>
                </span>
                <div className="flex-1 h-5 bg-neutral-950 border border-neutral-800 rounded-lg px-1.5 flex items-center gap-[2px] overflow-hidden relative">
                  {(project.audio.peaks.length > 0 ? project.audio.peaks : [0.3, 0.7, 0.4, 0.8]).slice(0, 64).map((p, i) => (
                    <div
                      key={i}
                      style={{ height: `${Math.max(18, Math.round(p * 100))}%` }}
                      className="flex-1 bg-neutral-700/70 rounded-full min-w-[2px]"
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
                    className="absolute top-0 bottom-0 w-0.5 bg-neutral-700 pointer-events-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleUpdateAudio({ syncToAudio: !project.audio?.syncToAudio })}
                  className={`px-2 py-0.5 rounded-lg border font-semibold shrink-0 ${
                    project.audio.syncToAudio
                      ? 'bg-neutral-800/25 border-neutral-500/60 text-neutral-200'
                      : 'bg-neutral-800 border-neutral-700 text-neutral-400'
                  }`}
                >
                  {project.audio.syncToAudio ? 'Sync ON' : 'Sync OFF'}
                </button>
                <button
                  type="button"
                  onClick={handleFitFramesToAudio}
                  className="px-2 py-0.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-500/50 text-neutral-200 font-semibold shrink-0"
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
              className="p-2 rounded-xl bg-neutral-800 text-neutral-300 disabled:opacity-30 min-h-[40px] min-w-[36px] flex items-center justify-center shrink-0 studio-interactive"
              title="Fotograma anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto py-0.5">
              {project.frames.map((frame, idx) => {
                const active = idx === currentFrameIndex;
                const hasCamKf = project.cameraKeyframes?.some((k) => k.frameIndex === idx);
                const exp = clampFrameExposure(frame.exposure);
                const hasCustomExp = Math.abs(exp - 1) > 0.02;
                return (
                  <button
                    key={frame.id}
                    onClick={() => setCurrentFrameIndex(idx)}
                    className={`relative min-w-[44px] h-[40px] px-2.5 rounded-xl border text-xs font-mono tabular-nums font-semibold shrink-0 flex flex-col items-center justify-center leading-tight studio-interactive ${
                      active
                        ? 'bg-neutral-700 border-neutral-400 text-white shadow-md shadow-black/40'
                        : hasCustomExp
                        ? 'bg-neutral-950 border-amber-400/40 text-amber-200 hover:text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
                    }`}
                    title={
                      hasCustomExp
                        ? `Fotograma ${idx + 1} · Exposición ${exp.toFixed(2)}f`
                        : `Fotograma ${idx + 1}`
                    }
                  >
                    <span>{idx + 1}</span>
                    {hasCustomExp && (
                      <span className="text-[9px] font-mono tabular-nums text-amber-300 leading-none">
                        {exp.toFixed(1)}f
                      </span>
                    )}
                    {hasCamKf && (
                      <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-neutral-700" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setCurrentFrameIndex((i) => Math.min(project.frames.length - 1, i + 1))}
                disabled={currentFrameIndex >= project.frames.length - 1}
                className="p-2 rounded-xl bg-neutral-800 text-neutral-300 disabled:opacity-30 min-h-[40px] min-w-[36px] flex items-center justify-center studio-interactive"
                title="Fotograma siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSpeedEditorOpen(true)}
                className="px-2.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-amber-400/35 text-amber-200 text-[11px] font-semibold min-h-[40px] flex items-center justify-center gap-1 studio-interactive"
                title="Editor de Velocidad y Curvas"
              >
                <Gauge className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Velocidad</span>
              </button>
              <button
                onClick={() => handleHoldDuplicateFrame(2)}
                className="px-2 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-mono font-bold min-h-[40px] flex items-center justify-center studio-interactive"
                title="Exponer en 2s (duplicar fotograma para ritmo clásico)"
              >
                2s
              </button>
              <button
                onClick={handleDuplicateFrame}
                className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 min-h-[40px] min-w-[40px] flex items-center justify-center studio-interactive"
                title="Duplicar fotograma"
              >
                <Copy className="w-4 h-4 icon-anim-spark" />
              </button>
              <button
                onClick={handleAddFrame}
                className="px-3 py-2 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold min-h-[40px] flex items-center gap-1 studio-interactive studio-sheen-btn"
                title="Nuevo fotograma"
              >
                <Plus className="w-4 h-4 icon-anim-plus" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPOVERS (DRAGGABLE, SCROLLABLE, MATTE FROSTED GLASS) */}
      {openPopover !== 'none' && (
        <div
          style={{
            transform: `translate(${popoverOffset.x}px, ${popoverOffset.y}px)`,
          }}
          className={`fixed ${
            openPopover === 'view' || isFullscreen
              ? 'top-14 right-3 left-3 sm:left-auto sm:w-80'
              : 'bottom-[78px] left-3 right-3 sm:left-auto sm:right-6 sm:w-80'
          } frosted-matte border border-white/15 rounded-2xl shadow-2xl z-40 max-h-[75dvh] flex flex-col overflow-hidden`}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
        >
          <div
            onPointerDown={handlePopoverDragStart}
            style={{ touchAction: 'none' }}
            className="px-3.5 py-2 border-b border-white/10 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none shrink-0 bg-black/20"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-200">
              <GripHorizontal className="w-3.5 h-3.5 text-neutral-400" />
              <span>
                {openPopover === 'view'
                  ? 'Vista'
                  : openPopover === 'color'
                  ? 'Color'
                  : openPopover === 'brush'
                  ? 'Pincel'
                  : 'Capas'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpenPopover('none')}
              className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-neutral-200 studio-interactive"
              title="Ocultar panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-4 flex-1 min-h-0 touch-scroll-y">
          {openPopover === 'view' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ZoomIn className="w-4 h-4 text-neutral-300" />
                  Vista y Lienzo Sincronizados
                </span>
                <button
                  onClick={() => {
                    handleResetView();
                    setOpenPopover('none');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-300 flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Restablecer
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-neutral-300">Zoom (15% – 1600%)</span>
                  <span className="font-mono tabular-nums text-neutral-300">{Math.round(zoom * 100)}%</span>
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
                          ? 'bg-neutral-700 border-neutral-400 text-white'
                          : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                      }`}
                    >
                      {z * 100}%
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-neutral-300 flex items-center gap-1">
                    <RotateCw className="w-3.5 h-3.5 text-neutral-300" /> Rotación
                  </span>
                  <span className="font-mono tabular-nums text-neutral-300">{Math.round(rotation)}°</span>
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
                      className="py-1.5 rounded-lg text-[10px] font-mono font-semibold bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200"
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
                      ? 'bg-neutral-800/25 border-neutral-500 text-white'
                      : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" /> Espejo
                </button>
                <label className="py-2 px-3 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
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

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setValueCheckGrayscale((v) => !v)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                    valueCheckGrayscale
                      ? 'bg-neutral-700 border-neutral-400 text-white'
                      : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                  }`}
                >
                  <Contrast className="w-3.5 h-3.5" /> Valor B&N
                </button>
                <button
                  type="button"
                  onClick={handleFitCanvasToScreen}
                  className="py-2 px-3 rounded-xl border bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Maximize className="w-3.5 h-3.5" /> Encajar 100%
                </button>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                    Centrado de Cuadro y Pivote
                  </span>
                  <span className="text-[10px] text-neutral-400 font-mono">Sin descolocamientos</span>
                </div>
                <p className="text-[11px] text-neutral-400">
                  Bloquea el pivote y centra el dibujo en (w/2, h/2). Elimina sacudidas, offsets de peg y desviaciones de cámara al reproducir en bucle.
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      handleCenterFramePivot(false);
                      setOpenPopover('none');
                    }}
                    className="py-1.5 px-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold border border-neutral-700 flex items-center justify-center gap-1 studio-interactive"
                  >
                    Fotograma actual
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleCenterFramePivot(true);
                      setOpenPopover('none');
                    }}
                    className="py-1.5 px-2 rounded-lg bg-emerald-600/80 hover:bg-emerald-600 text-white text-xs font-semibold border border-emerald-500/50 flex items-center justify-center gap-1 studio-interactive"
                  >
                    Todos los fotogramas
                  </button>
                </div>
              </div>

              <div className="border-t border-neutral-800 pt-2.5">
                <span className="block text-[11px] font-semibold text-neutral-300 mb-1.5">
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
                      { id: 'golden-ratio', label: 'φ Áurea' },
                    ] as { id: GuideOverlayType; label: string }[]
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleChangeGuideOverlay(g.id)}
                      className={`py-1.5 rounded-lg text-[10px] font-semibold border ${
                        guideOverlay === g.id
                          ? 'bg-neutral-700 border-neutral-400 text-white'
                          : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/10 pt-2.5 space-y-2.5">
                <span className="block text-[11px] font-semibold text-neutral-300">
                  Aspecto de la UI (Temas / Vidrio)
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {UI_GLASS_MODES.map((g) => {
                    const previewStyle = getGlassModePreviewStyle(g.id, glassColor, glassBlur);
                    const isActive = glassMode === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setGlassMode(g.id)}
                        title={g.description}
                        className={`py-1.5 px-1.5 rounded-lg text-[10px] font-semibold border studio-interactive flex items-center gap-1.5 justify-center ${
                          isActive
                            ? 'bg-neutral-200 border-white text-neutral-950'
                            : 'bg-black/30 border-white/15 text-neutral-300 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border shrink-0"
                          style={previewStyle}
                        />
                        <span className="truncate">{g.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>

                {!isFlatUiGlassMode(glassMode) && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-neutral-300">
                      <span>Difuminado</span>
                      <span className="font-mono tabular-nums">{glassBlur} px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={48}
                      step={1}
                      value={glassBlur}
                      onChange={(e) => setGlassBlur(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-neutral-300">
                    <span>{isFlatUiGlassMode(glassMode) ? 'Color base' : 'Color vidrio'}</span>
                    <div className="flex items-center gap-1">
                      {glassColor !== DEFAULT_UI_GLASS_COLOR && (
                        <button
                          type="button"
                          onClick={() => setGlassColor(DEFAULT_UI_GLASS_COLOR)}
                          className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-neutral-200 border border-white/15"
                        >
                          Gris
                        </button>
                      )}
                      <input
                        type="color"
                        value={glassColor}
                        onChange={(e) => setGlassColor(e.target.value)}
                        className="w-5 h-5 rounded border border-white/25 bg-transparent cursor-pointer"
                        title="Color personalizado"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {UI_GLASS_COLOR_PRESETS.slice(0, 5).map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => setGlassColor(preset.hex)}
                        title={preset.label}
                        className={`h-5 rounded border ${
                          glassColor.toLowerCase() === preset.hex.toLowerCase()
                            ? 'border-white ring-1 ring-white/50'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: preset.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {openPopover === 'color' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-200">Color y Paletas</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedTool('eyedropper');
                      setOpenPopover('none');
                      showToastMsg('Toca el lienzo para copiar un color');
                    }}
                    className="px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 rounded-lg text-xs text-neutral-200 flex items-center gap-1"
                  >
                    <Pipette className="w-3.5 h-3.5" /> Gotero
                  </button>
                  <input
                    type="color"
                    value={brushColor}
                    onChange={(e) => setBrushColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border border-neutral-600"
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
                      ? 'bg-neutral-700 border-neutral-400 text-white'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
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
                        ? 'bg-neutral-700 border-neutral-400 text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {preset.id === 'simpsons'
                      ? 'TV 90s'
                      : preset.id === 'total-drama'
                      ? 'Cut-Out'
                      : preset.id === 'dragon-ball'
                      ? 'Acción'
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
                        selectedTool === 'trajectory-tracer' ||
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
                        ? 'border-neutral-500 scale-105'
                        : 'border-neutral-700'
                    }`}
                    title={hex}
                  />
                ))}
              </div>

              {/* Fill Settings for ColorDrop & Paint Bucket */}
              <div className="pt-2.5 border-t border-neutral-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-neutral-200 flex items-center gap-1.5">
                    <PaintBucket className="w-3.5 h-3.5 text-sky-400" />
                    Ajustes de Relleno (ColorDrop y Cubeta)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFillTolerance(38);
                      setFillDilation(1);
                    }}
                    className="px-2 py-0.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-[10px] font-semibold text-neutral-300"
                  >
                    Restablecer
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-400">Tolerancia</span>
                    <span className="font-mono text-white tabular-nums">{fillTolerance}</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={125}
                    step={1}
                    value={fillTolerance}
                    onChange={(e) => setFillTolerance(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-400">Dilatación (expansión de borde)</span>
                    <span className="font-mono text-white tabular-nums">{fillDilation} px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    step={1}
                    value={fillDilation}
                    onChange={(e) => setFillDilation(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </div>
          )}

          {openPopover === 'brush' && (
            <div className="space-y-3.5">
              <div className="flex items-center gap-3">
                <div className="w-24 h-12 rounded-xl border border-neutral-700 shrink-0 overflow-hidden">
                  <BrushStrokePreview
                    live
                    brushStyle={brushStyle}
                    color={brushColor}
                    secondaryColor={tubeInnerColor}
                    strokeWidth={activeToolSize}
                    opacity={brushOpacity}
                    taperStart={taperStart}
                    taperEnd={taperEnd}
                    isEraser={selectedTool === 'eraser'}
                    width={96}
                    height={48}
                    className="w-full h-full"
                  />
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-semibold text-neutral-200 truncate">
                      {selectedTool === 'eraser' ? 'Tamaño de goma' : currentBrushName}
                    </span>
                    <EditableNumericBadge
                      value={activeToolSize}
                      min={1}
                      max={1500}
                      suffix="px"
                      showSteppers
                      ariaLabel={selectedTool === 'eraser' ? 'Tamaño de goma' : 'Tamaño de pincel'}
                      onChange={updateActiveToolSize}
                      onInteractStart={() => setIsAdjustingSize(true)}
                      onInteractEnd={() => setIsAdjustingSize(false)}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1000}
                    step={1}
                    value={brushSizeToSliderPos(activeToolSize, 1500, 2.4)}
                    onPointerDown={() => setIsAdjustingSize(true)}
                    onPointerUp={() => setIsAdjustingSize(false)}
                    onPointerCancel={() => setIsAdjustingSize(false)}
                    onChange={(e) =>
                      updateActiveToolSize(sliderPosToBrushSize(Number(e.target.value), 1500, 2.4))
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              {brushStyle === 'filled-outline-tube' && selectedTool !== 'eraser' && (
                <div className="flex items-center justify-between gap-2 bg-neutral-950 border border-neutral-800 rounded-xl px-2.5 py-2">
                  <span className="text-[11px] font-semibold text-sky-300">Relleno interior</span>
                  <div className="flex items-center gap-1.5">
                    {['#38bdf8', '#facc15', '#fb7185', '#4ade80', '#ffffff'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setTubeInnerColor(hex)}
                        style={{ backgroundColor: hex }}
                        className={`w-5 h-5 rounded-md border ${
                          tubeInnerColor.toLowerCase() === hex.toLowerCase()
                            ? 'border-white scale-110'
                            : 'border-neutral-700'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={tubeInnerColor}
                      onChange={(e) => setTubeInnerColor(e.target.value)}
                      className="w-6 h-6 rounded cursor-pointer bg-transparent border border-neutral-700"
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-neutral-200">Espaciado de trazo</span>
                  <span className="font-mono tabular-nums text-neutral-300">
                    {studioSettings.brushSpacing.toFixed(2)} px
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={8}
                  step={0.2}
                  value={studioSettings.brushSpacing}
                  onChange={(e) =>
                    setStudioSettings((prev) => ({
                      ...prev,
                      brushSpacing: Number(e.target.value),
                    }))
                  }
                  className="w-full studio-slider"
                  title="Separar o unir los trazos y sellos del pincel"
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
                    onChange={(pct) => setBrushOpacity(Math.max(0.01, Math.min(1, pct / 100)))}
                  />
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={1}
                  step={0.01}
                  value={brushOpacity}
                  onChange={(e) => setBrushOpacity(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-neutral-300">Inicio</span>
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
                    onChange={(e) => setTaperStart(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-neutral-300">Fin</span>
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
                    onChange={(e) => setTaperEnd(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-neutral-200">Estabilizador</span>
                  <span className="font-mono tabular-nums text-neutral-300">
                    {stabilizer === 0 ? 'Off' : `Nivel ${stabilizer}`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={stabilizer}
                  onChange={(e) => setStabilizer(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>

              {selectedTool !== 'eraser' && (
                <div className="border-t border-neutral-800 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-neutral-300">
                      Cambiar Pincel ({BRUSH_PRESETS.length})
                    </span>
                    <span className="text-neutral-300 font-medium truncate max-w-[140px]">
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
                        'Aerógrafos',
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setQuickBrushCat(cat)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap border ${
                          quickBrushCat === cat
                            ? 'bg-neutral-700 border-neutral-400 text-white'
                            : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {cat === 'Todas'
                          ? 'Todos'
                          : cat === 'Anime y Caricatura'
                          ? 'Anime/Toon'
                          : cat === 'Aerógrafos'
                          ? 'Aerógrafos'
                          : cat.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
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
                          className={`p-1.5 rounded-xl border text-[11px] font-medium text-left flex flex-col gap-1 studio-interactive studio-card-hover ${
                            active
                              ? 'bg-neutral-800/25 border-neutral-500 text-white'
                              : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                          }`}
                        >
                          <BrushStrokePreview
                            brushStyle={b.id}
                            color={brushColor}
                            secondaryColor={b.id === 'filled-outline-tube' ? tubeInnerColor : undefined}
                            strokeWidth={10}
                            opacity={1}
                            taperStart={b.defaultTaperStart}
                            taperEnd={b.defaultTaperEnd}
                            width={120}
                            height={26}
                            className="w-full h-6 rounded-md border border-neutral-700/70"
                          />
                          <span className="truncate leading-tight">{b.name}</span>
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
                            className={`px-2 py-1.5 rounded-xl border text-[11px] font-medium text-left truncate flex items-center gap-1.5 ${
                              active
                                ? 'bg-neutral-800/25 border-neutral-500 text-white'
                                : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                            }`}
                          >
                            <img src={cb.dataUrl} alt={cb.name} className="w-4 h-4 rounded object-cover bg-white shrink-0" />
                            <span className="truncate">{cb.name}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}

          {openPopover === 'layers' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-neutral-300" />
                    Orden y Capas ({project.layers.length})
                  </span>
                  <span className="text-[10px] text-neutral-400">
                    Arriba = Frente / Encima · Abajo = Fondo / Detrás
                  </span>
                </div>
                <button
                  onClick={handleAddLayer}
                  className="px-2.5 py-1.5 rounded-lg bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Nueva
                </button>
              </div>

              <div className="flex items-center justify-between gap-1.5 bg-neutral-950 border border-neutral-800 rounded-xl p-1">
                <span className="text-[10px] font-semibold text-neutral-400 px-1.5">Subcapa activa:</span>
                <div className="flex items-center gap-1">
                  {(['line-art', 'color-art'] as ArtSubLayer[]).map((sl) => (
                    <button
                      key={sl}
                      type="button"
                      onClick={() => setActiveSubLayer(sl)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold ${
                        activeSubLayer === sl
                          ? 'bg-neutral-700 text-white'
                          : 'bg-neutral-900 text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {sl === 'line-art' ? 'Line Art' : 'Color Art'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => handleMergeLayerUp(true)}
                  className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] font-semibold text-neutral-200 flex items-center justify-center gap-1"
                  title="Fusionar con capa superior en una sola"
                >
                  <Merge className="w-3 h-3" /> ↑
                </button>
                <button
                  type="button"
                  onClick={() => handleMergeLayerDown(true)}
                  className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] font-semibold text-neutral-200 flex items-center justify-center gap-1"
                  title="Fusionar con capa inferior en una sola"
                >
                  <Merge className="w-3 h-3 rotate-180" /> ↓
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateLayer(activeLayerId)}
                  className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] font-semibold text-neutral-200 flex items-center justify-center gap-1"
                  title="Duplicar capa actual"
                >
                  <CopyPlus className="w-3 h-3" /> Dup
                </button>
                <button
                  type="button"
                  onClick={() => handleClearLayer(activeLayerId, false)}
                  className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] font-semibold text-neutral-200 flex items-center justify-center gap-1"
                  title="Limpiar capa actual"
                >
                  <Eraser className="w-3 h-3" /> Limp
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={handleAddBackgroundLayer}
                  className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] font-semibold text-neutral-200"
                  title="Crear capa de fondo atrás"
                >
                  + Fondo
                </button>
                <button
                  type="button"
                  onClick={handleAddGlowLayer}
                  className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] font-semibold text-neutral-200"
                  title="Crear capa Luz FX (Screen)"
                >
                  + Luz FX
                </button>
                <button
                  type="button"
                  onClick={handleAddShadowLayer}
                  className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] font-semibold text-neutral-200"
                  title="Crear capa Sombra (Multiply)"
                >
                  + Sombra
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSoloLayer(activeLayerId)}
                  className={`py-1.5 px-1 rounded-lg border text-[10px] font-semibold ${
                    soloRestoreVisibilityRef.current
                      ? 'bg-neutral-700 border-neutral-400 text-white'
                      : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
                  }`}
                  title="Ver solo capa activa"
                >
                  Solo
                </button>
                <button
                  type="button"
                  onClick={handleShowAllLayers}
                  className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] font-semibold text-neutral-200"
                  title="Mostrar todas las capas"
                >
                  Todas ON
                </button>
                <button
                  type="button"
                  onClick={() => handleLockOtherLayers(activeLayerId)}
                  className="py-1.5 px-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] font-semibold text-neutral-200"
                  title="Bloquear demás capas"
                >
                  Bloq. Otras
                </button>
              </div>

              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                {[...project.layers].reverse().map((layer, revIdx) => {
                  const actualIdx = project.layers.length - 1 - revIdx;
                  const isTop = actualIdx === project.layers.length - 1;
                  const isBottom = actualIdx === 0;
                  const active = layer.id === activeLayerId;
                  return (
                    <div
                      key={layer.id}
                      onClick={() => setActiveLayerId(layer.id)}
                      className={`p-2 rounded-xl border cursor-pointer transition-colors flex items-center gap-1.5 ${
                        active
                          ? 'bg-neutral-800/20 border-neutral-500'
                          : 'bg-neutral-950 border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleLayerVisible(layer.id);
                        }}
                        className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 shrink-0"
                        title={layer.visible ? 'Ocultar capa' : 'Mostrar capa'}
                      >
                        {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-neutral-500" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-semibold text-white truncate">
                            {layer.name}
                          </span>
                          <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-neutral-800 text-neutral-400 shrink-0">
                            {isTop ? 'Frente' : isBottom ? 'Fondo' : `#${actualIdx + 1}`}
                          </span>
                        </div>
                        <span className="text-[10px] text-neutral-400">
                          Opacidad {Math.round(layer.opacity * 100)}%
                          {layer.blendMode && layer.blendMode !== 'source-over' ? ` · ${layer.blendMode}` : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleToggleLayerAlphaLock(layer.id)}
                          className={`px-1.5 py-1 rounded-lg text-[10px] font-bold ${
                            layer.alphaLock ? 'bg-neutral-700 text-white' : 'bg-neutral-800 text-neutral-300'
                          }`}
                          title="Bloqueo Alfa"
                        >
                          α
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleLayerLocked(layer.id)}
                          className={`p-1.5 rounded-lg ${
                            layer.locked ? 'bg-neutral-700 text-white' : 'bg-neutral-800 text-neutral-300'
                          }`}
                          title={layer.locked ? 'Desbloquear' : 'Bloquear'}
                        >
                          {layer.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          disabled={isTop}
                          onClick={() => handleMoveLayer(layer.id, 'up')}
                          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 disabled:opacity-30"
                          title="Subir capa (poner delante)"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBottom}
                          onClick={() => handleMoveLayer(layer.id, 'down')}
                          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 disabled:opacity-30"
                          title="Bajar capa (poner detrás)"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {(() => {
                const activeObj = project.layers.find((l) => l.id === activeLayerId);
                if (!activeObj) return null;
                return (
                  <div className="pt-2 border-t border-neutral-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-neutral-300">Fusión:</span>
                      <select
                        value={activeObj.blendMode || 'source-over'}
                        onChange={(e) =>
                          handleChangeLayerBlendMode(activeObj.id, e.target.value as LayerBlendMode)
                        }
                        className="flex-1 bg-neutral-900 border border-neutral-700 rounded-lg px-2 py-1 text-[11px] text-neutral-200 outline-none"
                      >
                        <option value="source-over">Normal</option>
                        <option value="multiply">Multiplicar</option>
                        <option value="screen">Trama</option>
                        <option value="overlay">Superponer</option>
                        <option value="darken">Oscurecer</option>
                        <option value="lighten">Aclarar</option>
                        <option value="color-dodge">Sobreexponer</option>
                        <option value="color-burn">Subexponer</option>
                        <option value="hard-light">Luz fuerte</option>
                        <option value="soft-light">Luz suave</option>
                        <option value="difference">Diferencia</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-neutral-300 truncate">
                        Opacidad de {activeObj.name}
                      </span>
                      <span className="font-mono text-neutral-300">
                        {Math.round(activeObj.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={activeObj.opacity}
                      onChange={(e) =>
                        handleChangeLayerOpacity(activeObj.id, Number(e.target.value))
                      }
                      onPointerUp={handleCommitLayerOpacity}
                      onPointerCancel={handleCommitLayerOpacity}
                      className="w-full studio-slider"
                    />
                  </div>
                );
              })()}
            </div>
          )}
          </div>
        </div>
      )}

      {/* MINIMAL DISTRACTION-FREE CORNER BAR IN FULLSCREEN */}
      {isFullscreen && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-3 right-3 z-40 flex items-center gap-1 bg-neutral-900/75 hover:bg-neutral-900/95 backdrop-blur-md border border-neutral-700/80 rounded-2xl p-1 shadow-2xl"
        >
          <button
            onClick={handleUndo}
            disabled={!canUndo}
            className="w-10 h-10 rounded-xl hover:bg-neutral-800 text-neutral-200 flex items-center justify-center disabled:opacity-35 studio-interactive"
            title="Deshacer"
          >
            <Undo2 className="w-4 h-4 icon-anim-undo" />
          </button>
          <button
            onClick={() => handleSelectToolUnified(selectedTool === 'eraser' ? 'pencil' : 'eraser')}
            className={`w-10 h-10 rounded-xl flex items-center justify-center studio-interactive ${
              selectedTool === 'eraser' ? 'bg-neutral-700 text-white' : 'hover:bg-neutral-800 text-neutral-200'
            }`}
            title={selectedTool === 'eraser' ? 'Cambiar a Pincel' : 'Cambiar a Goma'}
          >
            {selectedTool === 'eraser' ? <Eraser className="w-4 h-4 icon-anim-brush" /> : <Pencil className="w-4 h-4 icon-anim-brush" />}
          </button>
          <button
            type="button"
            onPointerDown={handleColorCirclePointerDown}
            style={{ touchAction: 'none' }}
            className="w-10 h-10 rounded-xl hover:bg-neutral-800 flex items-center justify-center studio-interactive cursor-grab active:cursor-grabbing"
            title="Toca para elegir color · Arrastra al lienzo para rellenar (ColorDrop)"
          >
            <span
              key={colorBtnBounceKey}
              className={`w-5 h-5 rounded-full border border-white/40 transition-opacity ${
                colorBtnBounceKey > 0 ? 'color-btn-bounce' : ''
              } ${colorDropDrag ? 'opacity-25 border-dashed' : 'opacity-100'}`}
              style={{ backgroundColor: brushColor }}
            />
          </button>
          <button
            onClick={() => setOpenPopover((p) => (p === 'brush' ? 'none' : 'brush'))}
            className="w-10 h-10 rounded-xl hover:bg-neutral-800 text-neutral-200 flex items-center justify-center studio-interactive"
            title="Tamaño y opacidad"
          >
            <SlidersHorizontal className="w-4 h-4 icon-anim-spark" />
          </button>
          <button
            onClick={() => setGyxAiOpen((v) => !v)}
            className={`w-10 h-10 rounded-xl flex items-center justify-center studio-interactive ${
              gyxAiOpen ? 'bg-neutral-700 ring-1 ring-neutral-400' : 'hover:bg-neutral-800'
            }`}
            title="Gyx Ai Directora"
          >
            <img
              src={GYX_AI_ICON_SRC}
              alt="Gyx Ai"
              className="w-6 h-6 rounded-md object-cover icon-anim-spark"
            />
          </button>
          <button
            onClick={() => setGearOpen(true)}
            className="w-10 h-10 rounded-xl hover:bg-neutral-800 text-neutral-300 flex items-center justify-center studio-interactive"
            title="Herramientas y opciones"
          >
            <Settings className="w-4 h-4 icon-anim-gear" />
          </button>
          <button
            onClick={handleToggleFullscreen}
            className="w-10 h-10 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white flex items-center justify-center studio-interactive"
            title="Salir de Pantalla Completa"
          >
            <Minimize2 className="w-4 h-4 icon-anim-spark" />
          </button>
        </div>
      )}

      {/* BOTTOM CLIP STUDIO SIMPLE MODE DOCK (hidden in Fullscreen and Effects) */}
      {!isFullscreen && selectedTool !== 'effects' && (
      <footer
        style={{ minHeight: `${screen.footerHeight}px` }}
        className="bg-neutral-900/95 backdrop-blur-md border-t border-neutral-800 px-1.5 sm:px-6 py-1 flex items-center justify-between gap-1 sm:gap-1.5 z-40 shrink-0 safe-pb"
      >
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handleUndo}
            disabled={!canUndo}
            className={`${screen.isCompactWidth ? 'w-9 h-10' : 'w-11 h-11'} rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 flex items-center justify-center disabled:opacity-35 studio-interactive`}
            title="Deshacer"
          >
            <Undo2 className="w-4 h-4 sm:w-5 sm:h-5 icon-anim-undo" />
          </button>
          <button
            onClick={handleRedo}
            disabled={!canRedo}
            className={`${screen.isCompactWidth ? 'w-9 h-10' : 'w-11 h-11'} rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 flex items-center justify-center disabled:opacity-35 studio-interactive`}
            title="Rehacer"
          >
            <Redo2 className="w-4 h-4 sm:w-5 sm:h-5 icon-anim-redo" />
          </button>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 bg-neutral-950/90 p-1 rounded-2xl border border-neutral-800 min-w-0">
          <button
            onClick={() => {
              handleSelectToolUnified('pencil');
            }}
            className={`${screen.isCompactWidth ? 'px-2.5' : 'px-3'} py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[38px] sm:min-h-[40px] studio-interactive studio-sheen-btn ${
              selectedTool === 'pencil'
                ? 'bg-neutral-700 text-white shadow'
                : 'text-neutral-300 hover:text-white'
            }`}
            title="Pincel"
          >
            <Pencil className="w-4 h-4 icon-anim-brush" />
            <span className="hidden sm:inline">{currentBrushName}</span>
          </button>
          <button
            onClick={() => {
              handleSelectToolUnified('eraser');
            }}
            className={`${screen.isCompactWidth ? 'px-2.5' : 'px-3'} py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[38px] sm:min-h-[40px] studio-interactive ${
              selectedTool === 'eraser'
                ? 'bg-neutral-700 text-white shadow'
                : 'text-neutral-300 hover:text-white'
            }`}
            title="Goma de borrado"
          >
            <Eraser className="w-4 h-4 icon-anim-brush" />
            <span className="hidden sm:inline">Goma</span>
          </button>
          <button
            onClick={() => {
              handleSelectToolUnified(selectedTool === 'move-object' ? 'pencil' : 'move-object');
            }}
            className={`${screen.isCompactWidth ? 'px-2' : 'px-2.5'} py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[38px] sm:min-h-[40px] studio-interactive ${
              selectedTool === 'move-object'
                ? 'bg-neutral-700 text-white shadow'
                : 'text-neutral-300 hover:text-white hover:bg-neutral-800/80'
            }`}
            title="Mover Objeto (Arriba/Abajo, Izq/Der, Rotar y Bucle)"
          >
            <Move className="w-4 h-4 icon-anim-spark" />
            <span className="hidden md:inline">Mover Obj.</span>
          </button>
          {extraToolIcon() && selectedTool !== 'move-object' && (
            <button
              onClick={() => setGearOpen(true)}
              className="px-2 py-2 rounded-xl text-xs font-semibold bg-neutral-800/80 hover:bg-neutral-700 text-neutral-200 border border-neutral-600/50 min-h-[38px] sm:min-h-[40px] flex items-center justify-center studio-interactive"
              title="Herramienta activa (toca para cambiar)"
            >
              {extraToolIcon()}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            onClick={() => setOpenPopover((p) => (p === 'layers' ? 'none' : 'layers'))}
            className={`${screen.isCompactWidth ? 'px-2 h-10' : 'px-2.5 h-11'} rounded-2xl border flex items-center gap-1 sm:gap-1.5 text-xs font-semibold studio-interactive ${
              openPopover === 'layers'
                ? 'bg-neutral-700 border-neutral-400 text-white'
                : 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700'
            }`}
            title="Posición y orden de capas"
          >
            <Layers className="w-4 h-4 text-neutral-200 icon-anim-spark" />
            <span className="hidden sm:inline">Capas</span>
            <span className="font-mono text-[11px] text-neutral-300">{project.layers.length}</span>
          </button>

          <button
            type="button"
            onPointerDown={handleColorCirclePointerDown}
            style={{ touchAction: 'none' }}
            className={`${screen.isCompactWidth ? 'w-10 h-10' : 'w-11 h-11'} rounded-2xl border-2 flex items-center justify-center studio-interactive cursor-grab active:cursor-grabbing ${
              openPopover === 'color' ? 'border-neutral-400' : 'border-neutral-700 bg-neutral-800'
            }`}
            title="Toca para elegir color · Arrastra al lienzo para rellenar (ColorDrop)"
          >
            <span
              key={colorBtnBounceKey}
              className={`${screen.isCompactWidth ? 'w-6 h-6' : 'w-7 h-7'} rounded-full border border-white/30 shadow-inner transition-opacity ${
                colorBtnBounceKey > 0 ? 'color-btn-bounce' : ''
              } ${colorDropDrag ? 'opacity-25 border-dashed' : 'opacity-100'}`}
              style={{ backgroundColor: brushColor }}
            />
          </button>

          <button
            onClick={() => setOpenPopover((p) => (p === 'brush' ? 'none' : 'brush'))}
            className={`${screen.isCompactWidth ? 'px-2 h-10' : 'px-2.5 h-11'} rounded-2xl border flex items-center gap-1 sm:gap-1.5 text-xs font-mono tabular-nums studio-interactive ${
              openPopover === 'brush'
                ? 'bg-neutral-700 border-neutral-400 text-white'
                : 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700'
            }`}
            title="Tamaño, Opacidad, Inicio/Fin y Estabilizador"
          >
            <SlidersHorizontal className="w-4 h-4 icon-anim-spark" />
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
          className="fixed top-0 left-0 z-40 w-14 h-14 rounded-full bg-neutral-900/90 hover:bg-neutral-800 text-white border-2 border-neutral-500/70 shadow-2xl flex items-center justify-center cursor-grab active:cursor-grabbing backdrop-blur-md transition-[background-color,box-shadow] duration-200"
          title="Tocar para desplegar menú, arrastrar para mover o llevar al borde derecho para anclar"
        >
          <Settings
            style={{ transform: `rotate(${gearSpinDeg + (gearPressed ? 24 : 0)}deg)` }}
            className="w-6 h-6 text-neutral-300 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
        </button>
      )}

      {/* MATERIALS LIBRARY MODAL */}
      <MaterialsModal
        open={materialsOpen}
        onClose={() => setMaterialsOpen(false)}
        materials={materials}
        selection={selection}
        project={project}
        currentFrameIndex={currentFrameIndex}
        activeLayerId={activeLayerId}
        onSelectLayer={(lId) => setActiveLayerId(lId)}
        onPreviewMaterialCapture={handlePreviewMaterialCapture}
        onSaveMaterial={handleSaveMaterial}
        onInsertMaterial={handleInsertMaterial}
        onReplaceMaterial={handleReplaceMaterial}
        onDeleteMaterial={handleDeleteMaterial}
        onApplyDynamicBackground={handleApplyDynamicBackground}
        onApplyCustomDynamicBackground={handleApplyCustomDynamicBackground}
        onSaveCustomDynamicBackgroundMaterial={handleSaveCustomDynamicBackgroundMaterial}
        onUpdateDynamicBackground={handleUpdateDynamicBackground}
        onClearDynamicBackground={handleClearDynamicBackground}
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
        onChangeFps={(fps) =>
          commitProjectChange({ ...projectRef.current, fps, updatedAt: Date.now() })
        }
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
        brushColor={brushColor}
        tubeInnerColor={tubeInnerColor}
        onChangeTubeInnerColor={setTubeInnerColor}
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
        onCommitLayerOpacity={handleCommitLayerOpacity}
        onMoveLayer={handleMoveLayer}
        onReorderLayer={handleReorderLayer}
        onRenameLayer={handleRenameLayer}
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
        onExportWebM={async (opts) => {
          const controller = new AbortController();
          videoExportAbortRef.current = controller;
          setVideoExportProgress({
            percent: 0,
            renderedFrames: 0,
            totalFrames: Math.max(1, project.frames.length),
            etaSeconds: null,
            stage: 'preparing',
            resolutionLabel: opts?.resolution ?? '1080p',
            fps: opts?.fps === 'project' ? Math.max(1, project.fps || 12) : opts?.fps ?? 60,
          });
          setIsExportingVideo(true);
          try {
            const ok = await exportAnimationWebM(project, {
              resolution: opts?.resolution ?? '1080p',
              fps: opts?.fps ?? 60,
              signal: controller.signal,
              onProgress: (p) => setVideoExportProgress(p),
            });
            if (controller.signal.aborted) {
              showToastMsg('Exportación cancelada');
            } else {
              showToastMsg(
                ok
                  ? 'Video WebM exportado correctamente'
                  : 'Tu navegador no soporta grabación WebM directa'
              );
            }
          } finally {
            videoExportAbortRef.current = null;
            setIsExportingVideo(false);
            setVideoExportProgress(null);
          }
        }}
        isDrawingOnly={isDrawingOnly}
        onChangeProjectMode={handleChangeProjectMode}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        isExportingVideo={isExportingVideo}
        videoExportProgress={videoExportProgress}
        onCancelExportVideo={() => videoExportAbortRef.current?.abort()}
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
        onMergeLayerUp={handleMergeLayerUp}
        onMergeLayerDown={handleMergeLayerDown}
        onFlattenLayers={handleFlattenLayers}
        onDuplicateLayer={handleDuplicateLayer}
        onClearLayer={handleClearLayer}
        onToggleLayerLocked={handleToggleLayerLocked}
        onToggleLayerAlphaLock={handleToggleLayerAlphaLock}
        onChangeLayerBlendMode={handleChangeLayerBlendMode}
        onRenameProject={handleRenameProject}
        onResizeCanvas={handleResizeCanvas}
        onUpdateGridConfig={handleUpdateGridConfig}
        studioSettings={studioSettings}
        onUpdateStudioSettings={handleUpdateStudioSettings}
        onExportProjectJson={handleExportProjectJson}
        onImportProjectJson={handleImportProjectJson}
        onUpdateLayerMeta={handleUpdateLayerMeta}
        onOpenGyxAi={() => setGyxAiOpen(true)}
        playbackSpeed={playbackSpeed}
        onChangePlaybackSpeed={handleChangePlaybackSpeed}
        onOpenSpeedEditor={() => {
          setGearOpen(false);
          setSpeedEditorOpen(true);
        }}
        valueCheckGrayscale={valueCheckGrayscale}
        onToggleValueCheckGrayscale={() => setValueCheckGrayscale((v) => !v)}
        onFitCanvasToScreen={handleFitCanvasToScreen}
        onExportSvg={handleExportSvg}
        onClearRenderCache={handleClearRenderCache}
        onAddBackgroundLayer={handleAddBackgroundLayer}
        onAddGlowLayer={handleAddGlowLayer}
        onAddShadowLayer={handleAddShadowLayer}
        onToggleSoloLayer={handleToggleSoloLayer}
        isSoloLayerActive={Boolean(soloRestoreVisibilityRef.current)}
        onShowAllLayers={handleShowAllLayers}
        onLockOtherLayers={handleLockOtherLayers}
        onReverseFrames={handleReverseFrames}
        onCreatePingPongLoop={handleCreatePingPongLoop}
        onConvertFramesToTwos={handleConvertAllFramesToTwos}
        onRemoveEmptyFrames={handleRemoveEmptyFrames}
        onInsertAutoBreakdown={handleInsertAutoBreakdownFrame}
        onDuplicateFrameToEnd={handleDuplicateFrameToEnd}
        onOpenNovelMechanics={() => setNovelMechanicsOpen(true)}
        onOpenRiggingPro={() => setRiggingProOpen(true)}
        keybinds={keybinds}
        onUpdateKeybinds={handleUpdateKeybinds}
        onResetKeybinds={handleResetKeybinds}
        onKeybindCaptureChange={(capturing) => {
          isCapturingKeybindRef.current = capturing;
        }}
      />

      {/* ANIMATION SPEED & CURVE EDITOR MODAL */}
      <AnimationSpeedEditorModal
        open={speedEditorOpen}
        onClose={() => setSpeedEditorOpen(false)}
        project={project}
        currentFrameIndex={currentFrameIndex}
        onSelectFrame={setCurrentFrameIndex}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        isLooping={isLooping}
        onToggleLoop={() => setIsLooping((l) => !l)}
        playbackSpeed={playbackSpeed}
        onChangePlaybackSpeed={handleChangePlaybackSpeed}
        onChangeFps={(fps) =>
          commitProjectChange({ ...projectRef.current, fps, updatedAt: Date.now() })
        }
        onUpdateProjectSpeed={handleUpdateProjectSpeed}
      />

      {/* 30 NOVEL ANIMATION MECHANICS MODAL */}
      <NovelMechanicsModal
        open={novelMechanicsOpen}
        onClose={() => setNovelMechanicsOpen(false)}
        activeLayerName={
          project.layers.find((l) => l.id === activeLayerId)?.name || 'Capa actual'
        }
        currentFrameIndex={currentFrameIndex}
        totalFrames={project.frames.length}
        isDrawingOnly={isDrawingOnly}
        defaultColor={brushColor}
        onApplyMechanic={handleApplyNovelMechanic}
      />

      {/* RIGGING PRO STUDIO MODAL */}
      <RiggingProModal
        open={riggingProOpen}
        onClose={() => setRiggingProOpen(false)}
        project={project}
        currentFrameIndex={currentFrameIndex}
        activeLayerId={activeLayerId}
        onSelectTool={handleSelectToolUnified}
        showToastMsg={showToastMsg}
        bonesCount={bones.length}
        chainMode={boneChainMode}
        onToggleChainMode={setBoneChainMode}
        inertiaStrength={boneInertiaStrength}
        onChangeInertiaStrength={setBoneInertiaStrength}
        stiffness={boneStiffness}
        onChangeStiffness={setBoneStiffness}
        anchorMode={boneAnchorMode}
        onChangeAnchorMode={setBoneAnchorMode}
        onAutoAssembleRig={handleAutoAssembleRig}
        onExecuteRigInterpreter={handleExecuteRigInterpreter}

      />



      {/* NODE VIEW COMPOSITOR OVERLAY */}
      <NodeViewOverlay
        open={nodeViewOpen}
        onClose={() => setNodeViewOpen(false)}
        layers={project.layers}
        nodes={project.compositorNodes || []}
        activeLayerId={activeLayerId}
        onChangeNodes={(nextNodes) =>
          commitProjectChange({
            ...projectRef.current,
            compositorNodes: nextNodes,
            updatedAt: Date.now(),
          })
        }
        onAddPresetNode={handleAddCompositorPresetNode}
      />

      {/* X-SHEET MODAL */}
      {xSheetOpen && (
        <div onWheel={(e) => e.stopPropagation()} className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="frosted-matte border border-white/15 rounded-2xl w-full max-w-2xl max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Table2 className="w-5 h-5 text-neutral-300" />
                <h3 className="text-base font-semibold text-neutral-100">Carta de Rodaje (X-Sheet)</h3>
              </div>
              <button onClick={() => setXSheetOpen(false)} className="p-1.5 rounded-xl hover:bg-neutral-800 text-neutral-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 touch-scroll-y flex-1 min-h-0 space-y-3">
              <p className="text-xs text-neutral-400">Tabla vertical de tiempos, exposiciones y columnas por capa para controlar el ritmo de la animación.</p>
              <div className="border border-white/10 rounded-xl overflow-x-auto touch-scroll-x">
                <table className="w-full text-left text-xs min-w-[360px]">
                  <thead className="bg-neutral-800/90 text-neutral-300">
                    <tr>
                      <th className="p-2.5 border-r border-neutral-700 whitespace-nowrap">Fotograma</th>
                      {project.layers.map((l) => (
                        <th key={l.id} className="p-2.5 border-r border-neutral-700 whitespace-nowrap">{l.name}</th>
                      ))}
                      <th className="p-2.5 whitespace-nowrap">Audio / Cues</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800 text-neutral-200">
                    {project.frames.map((f, idx) => (
                      <tr key={f.id} className={idx === currentFrameIndex ? 'bg-neutral-800/60 font-semibold' : 'hover:bg-neutral-800/40'}>
                        <td className="p-2.5 border-r border-neutral-800 font-mono text-neutral-400">F{idx + 1}</td>
                        {project.layers.map((l) => {
                          const hasEl = f.elements.some((el) => el.layerId === l.id);
                          return (
                            <td key={l.id} className="p-2.5 border-r border-neutral-800">
                              <span className={`px-2 py-0.5 rounded text-[11px] ${hasEl ? 'bg-neutral-700 text-white' : 'text-neutral-500'}`}>
                                {hasEl ? `Dibujo #${idx + 1}` : '—'}
                              </span>
                            </td>
                          );
                        })}
                        <td className="p-2.5 text-neutral-400">{idx === 0 ? 'Inicio / Audio Sync' : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-white/10 flex justify-end gap-2 shrink-0">
              <button onClick={() => setXSheetOpen(false)} className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold">Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWING SUBSTITUTION & MATERIAL REPLACER MODAL */}
      {drawingSubOpen && (() => {
        const detected = detectLayerMaterial(project, currentFrameIndex, activeLayerId, materials);
        const effectiveCategory =
          drawingSubCategory !== 'Todos'
            ? drawingSubCategory
            : detected.hasArtwork && detected.inferredCategory !== 'Otros'
            ? detected.inferredCategory
            : 'Todos';

        const filteredMaterials =
          effectiveCategory === 'Todos'
            ? materials
            : materials.filter((m) => m.category === effectiveCategory);

        return (
          <div onWheel={(e) => e.stopPropagation()} className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="frosted-matte border border-white/15 rounded-t-3xl sm:rounded-2xl w-full max-w-xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden safe-pb">
              {/* Header */}
              <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-neutral-200 shrink-0">
                    <CopyPlus className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-neutral-100 truncate">
                      Sustitución de Dibujos & Reemplazo en Capa
                    </h3>
                    <p className="text-[11px] text-neutral-400 truncate">
                      Cambia bocas, ojos o expresiones conservando centro y escala
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setDrawingSubOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-300 studio-interactive shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Frame Stepper + Layer Selector Ribbon */}
              <div className="px-5 py-2.5 bg-neutral-950/80 border-b border-neutral-800/80 flex items-center justify-between gap-2 flex-wrap shrink-0">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentFrameIndex((i) => Math.max(0, i - 1))}
                    disabled={currentFrameIndex === 0}
                    className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-40 text-neutral-200 border border-neutral-700/60 studio-interactive"
                    title="Fotograma anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono font-bold text-white px-2 py-1 rounded-lg bg-neutral-900 border border-neutral-700/60">
                    F{currentFrameIndex + 1} / {project.frames.length}
                  </span>
                  <button
                    onClick={() => setCurrentFrameIndex((i) => Math.min(project.frames.length - 1, i + 1))}
                    disabled={currentFrameIndex >= project.frames.length - 1}
                    className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-40 text-neutral-200 border border-neutral-700/60 studio-interactive"
                    title="Fotograma siguiente"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-neutral-400">Capa:</span>
                  <select
                    value={activeLayerId}
                    onChange={(e) => setActiveLayerId(e.target.value)}
                    className="bg-neutral-900 border border-neutral-700 text-neutral-200 text-xs rounded-xl px-2.5 py-1 outline-none min-h-[30px]"
                  >
                    {project.layers.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Detected Material Banner */}
              <div className="px-5 pt-3 pb-1 shrink-0">
                <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-2.5 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-white border border-neutral-700 flex items-center justify-center p-1 shrink-0 overflow-hidden shadow-inner">
                    {detected.matchedMaterial ? (
                      <img
                        src={detected.matchedMaterial.dataUrl}
                        alt={detected.matchedMaterial.name}
                        className="max-w-full max-h-full object-contain pointer-events-none"
                      />
                    ) : (
                      <Sparkles className="w-5 h-5 text-neutral-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white truncate">
                        {detected.hasArtwork
                          ? detected.matchedMaterial?.name || `Material en "${detected.layerName}"`
                          : `Capa "${detected.layerName}" sin material en F${currentFrameIndex + 1}`}
                      </span>
                      {detected.hasArtwork && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30 shrink-0">
                          Detectado
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-neutral-400 flex items-center gap-1.5 mt-0.5">
                      <span>Centro: X:{detected.bounds.cx}, Y:{detected.bounds.cy}</span>
                      <span>·</span>
                      <span>{detected.bounds.width}×{detected.bounds.height}px</span>
                      <span>·</span>
                      <span className="text-neutral-300 font-medium">Categoría: {detected.inferredCategory}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Category Filter Tabs */}
              <div className="px-5 pt-2 pb-1 shrink-0">
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {(['Todos', 'Bocas', 'Ojos', 'Caras', 'Cuerpos', 'Fondos Dinámicos', 'Otros'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDrawingSubCategory(cat)}
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                        effectiveCategory === cat
                          ? 'bg-neutral-700 border-neutral-400 text-white'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Material Variants Grid */}
              <div className="p-5 flex-1 min-h-0 touch-scroll-y">
                {filteredMaterials.length === 0 ? (
                  <div className="text-center py-8 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-400">
                    No hay materiales en esta categoría. Puedes guardar bocas u ojos desde la Biblioteca de Materiales.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {filteredMaterials.map((item) => {
                      const isDyn = Boolean(item.dynamicBackgroundId || item.customDynamicBackground);
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleReplaceMaterial(item, false)}
                          className="bg-neutral-950 border border-neutral-800 hover:border-neutral-500 rounded-xl p-2 flex flex-col gap-1.5 cursor-pointer transition-all group relative studio-card-hover"
                          title={
                            isDyn
                              ? `Tocar para activar "${item.name}" en vivo`
                              : `Tocar para sustituir "${item.name}" en F${currentFrameIndex + 1}`
                          }
                        >
                          <div
                            className={`aspect-square rounded-lg border flex items-center justify-center overflow-hidden shadow-inner relative ${
                              isDyn
                                ? 'bg-neutral-900 border-neutral-700 p-0'
                                : 'bg-white border-neutral-700/60 p-1.5'
                            }`}
                          >
                            <img
                              src={item.dataUrl}
                              alt={item.name}
                              className={`pointer-events-none ${
                                isDyn ? 'w-full h-full object-cover' : 'max-w-full max-h-full object-contain'
                              }`}
                            />
                            {isDyn && (
                              <span className="absolute top-1 left-1 text-[8px] px-1 py-0.5 rounded bg-neutral-950/80 text-sky-300 font-bold border border-sky-400/40">
                                EN VIVO
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-white truncate text-center">
                              {item.name}
                            </div>
                            <div className="text-[9px] text-neutral-400 text-center truncate">
                              {isDyn ? 'Bucle rápido' : item.category}
                            </div>
                          </div>
                          {!isDyn && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReplaceMaterial(item, true);
                              }}
                              className="w-full mt-0.5 py-0.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700/60 text-[9px] text-neutral-300 hover:text-white flex items-center justify-center gap-1"
                              title="Sustituir en todos los fotogramas"
                            >
                              <RefreshCw className="w-2.5 h-2.5 text-emerald-400" />
                              <span>Todos</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-3 border-t border-white/10 flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setDrawingSubOpen(false);
                    setMaterialsOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Biblioteca Completa</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCenterFramePivot(false)}
                    className="px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1"
                    title="Centrar dibujo y pivote en el lienzo"
                  >
                    <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Centrar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawingSubOpen(false)}
                    className="px-4 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold"
                  >
                    Listo
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* GRAPH EDITOR MODAL */}
      {graphEditorOpen && (
        <div onWheel={(e) => e.stopPropagation()} className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="frosted-matte border border-white/15 rounded-2xl w-full max-w-lg max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-neutral-300" />
                <h3 className="text-base font-semibold text-neutral-100">Editor de Curvas (Graph Editor)</h3>
              </div>
              <button onClick={() => setGraphEditorOpen(false)} className="p-1.5 rounded-xl hover:bg-neutral-800 text-neutral-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 flex-1 min-h-0 touch-scroll-y">
              <p className="text-xs text-neutral-400">Controla la aceleración y desaceleración (ease-in / ease-out) del movimiento y las curvas de velocidad.</p>
              <div className="h-44 bg-neutral-950 border border-neutral-800 rounded-xl relative flex items-center justify-center p-4">
                <svg className="w-full h-full text-neutral-200" viewBox="0 0 200 100" fill="none">
                  <path d="M 10 90 Q 100 90 190 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="100" cy="50" r="5" fill="#ffffff" />
                </svg>
              </div>
              <div className="flex flex-wrap gap-2">
                {['Ease In', 'Ease Out', 'Ease In-Out', 'Lineal', 'Rebote'].map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      showToastMsg(`Curva ${preset} aplicada`);
                      setGraphEditorOpen(false);
                    }}
                    className="flex-1 min-w-[80px] py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
            <div className="px-5 py-3 border-t border-white/10 flex justify-end shrink-0">
              <button onClick={() => setGraphEditorOpen(false)} className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold">Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* ASSET LIBRARY MODAL */}
      {assetLibraryOpen && (
        <div onWheel={(e) => e.stopPropagation()} className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="frosted-matte border border-white/15 rounded-2xl w-full max-w-lg max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <SwatchBook className="w-5 h-5 text-neutral-300" />
                <h3 className="text-base font-semibold text-neutral-100">Bibliotecas de Activos</h3>
              </div>
              <button onClick={() => setAssetLibraryOpen(false)} className="p-1.5 rounded-xl hover:bg-neutral-800 text-neutral-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 flex-1 min-h-0 touch-scroll-y">
              <p className="text-xs text-neutral-400">Guarda o inserta ciclos de caminata, giros de cabeza y fondos reutilizables en cualquier escena.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {['Ciclo Caminata 8f', 'Giro Cabeza 360', 'Fondo Cielo Nublado', 'Efecto Explosión FX'].map((asset, i) => (
                  <div key={i} className="p-3 bg-neutral-800/80 border border-neutral-700 rounded-xl flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-neutral-200 truncate">{asset}</div>
                      <div className="text-[10px] text-neutral-400">Vectorial / Reutilizable</div>
                    </div>
                    <button
                      onClick={() => {
                        showToastMsg(`Activo "${asset}" insertado`);
                        setAssetLibraryOpen(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-medium shrink-0"
                    >
                      Insertar
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-5 py-3 border-t border-white/10 flex justify-end shrink-0">
              <button onClick={() => setAssetLibraryOpen(false)} className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold">Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* RENDER PASSES MODAL */}
      {renderPassesOpen && (
        <div onWheel={(e) => e.stopPropagation()} className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="frosted-matte border border-white/15 rounded-2xl w-full max-w-md max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <SplitSquareVertical className="w-5 h-5 text-neutral-300" />
                <h3 className="text-base font-semibold text-neutral-100">Exportación por Pases (Render Passes)</h3>
              </div>
              <button onClick={() => setRenderPassesOpen(false)} className="p-1.5 rounded-xl hover:bg-neutral-800 text-neutral-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 flex-1 min-h-0 touch-scroll-y">
              <p className="text-xs text-neutral-400">Exporta líneas, colores, iluminación y sombras por separado para posproducción en After Effects o Premiere.</p>
              <div className="space-y-2">
                {['Pase de Tinta / Línea (Line Art)', 'Pase de Color Base (Color Art)', 'Pase de Iluminación y Glow (FX)', 'Pase Compuesto (Composite)'].map((pass, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      exportFramePng(project, currentFrameIndex);
                      showToastMsg(`Exportando ${pass}`);
                      setRenderPassesOpen(false);
                    }}
                    className="w-full p-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold rounded-xl flex items-center justify-between border border-neutral-700/60"
                  >
                    <span>{pass}</span>
                    <Download className="w-4 h-4 text-neutral-400" />
                  </button>
                ))}
              </div>
            </div>
            <div className="px-5 py-3 border-t border-white/10 flex justify-end shrink-0">
              <button onClick={() => setRenderPassesOpen(false)} className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold">Cerrar</button>
            </div>
          </div>
        </div>
      )}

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

      {/* GYX AI DIRECTOR PANEL (Movable & Hideable) */}
      <GyxDirectorPanel
        open={gyxAiOpen}
        onClose={() => setGyxAiOpen(false)}
        project={project}
        currentFrameIndex={currentFrameIndex}
        activeLayerId={activeLayerId}
        getCanvasPreviewDataUrl={getGyxCanvasPreviewDataUrl}
        onApplyPlan={handleApplyGyxPlan}
        onPlayAnimation={() => {
          if (!isPlaying) setIsPlaying(true);
        }}
      />

      {/* VIDEO RENDERING LOADING OVERLAY */}
      {isExportingVideo && (
        <div
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-neutral-950 border border-neutral-800 rounded-2xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0">
                <Loader2 className="w-6 h-6 text-white animate-spin" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-white truncate">
                  {videoExportProgress?.stage === 'preparing'
                    ? 'Preparando animación...'
                    : videoExportProgress?.stage === 'audio'
                    ? 'Procesando audio...'
                    : videoExportProgress?.stage === 'finalizing'
                    ? 'Finalizando archivo WebM...'
                    : 'Renderizando video...'}
                </h4>
                <p className="text-xs text-neutral-400 tabular-nums mt-0.5">
                  {videoExportProgress?.resolutionLabel || '1080p'} • {videoExportProgress?.fps || 60} FPS
                </p>
              </div>
              <div className="text-lg font-bold text-white tabular-nums shrink-0">
                {videoExportProgress?.percent ?? 0}%
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="w-full h-2.5 rounded-full bg-neutral-900 border border-neutral-800 overflow-hidden">
                <div
                  className="h-full bg-white transition-all duration-150"
                  style={{ width: `${Math.max(3, videoExportProgress?.percent ?? 0)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-neutral-400 tabular-nums">
                <span>
                  Fotograma {videoExportProgress?.renderedFrames ?? 0} de {videoExportProgress?.totalFrames ?? 0}
                </span>
                <span>
                  {videoExportProgress?.etaSeconds != null && videoExportProgress.etaSeconds > 0
                    ? `Faltan ~${videoExportProgress.etaSeconds}s`
                    : 'Calculando tiempo...'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => videoExportAbortRef.current?.abort()}
              className="w-full py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-red-400 hover:text-red-300 text-xs font-semibold transition-colors"
            >
              Cancelar exportación
            </button>
          </div>
        </div>
      )}

      {/* PROCREATE-STYLE FLOATING COLORDROP DROPLET */}
      {colorDropDrag && (
        <div
          style={{
            left: colorDropDrag.clientX,
            top: colorDropDrag.clientY,
          }}
          className="fixed z-[90] pointer-events-none color-droplet-float"
        >
          <div className="relative flex items-center justify-center">
            <div
              className={`w-12 h-12 rounded-full border-2 transition-transform duration-150 ${
                colorDropDrag.overCanvas
                  ? 'border-white scale-115 shadow-[0_0_24px_rgba(255,255,255,0.65)]'
                  : 'border-white/50 scale-95 opacity-80'
              }`}
              style={{ backgroundColor: colorDropDrag.color }}
            >
              <div className="w-3.5 h-3.5 rounded-full bg-white/45 absolute top-1.5 left-2 blur-[0.5px]" />
            </div>
            {colorDropDrag.overCanvas && (
              <div className="absolute inset-0 rounded-full ring-4 ring-sky-400/70 animate-ping" />
            )}
          </div>
          {colorDropDrag.overCanvas && (
            <div className="mt-1.5 -translate-x-1/2 left-1/2 relative px-2 py-0.5 rounded-md bg-neutral-950/95 border border-white/20 text-[10px] font-mono text-white whitespace-nowrap shadow">
              Tol {fillTolerance} · Dil {fillDilation}px
            </div>
          )}
        </div>
      )}
    </div>
  );
};
