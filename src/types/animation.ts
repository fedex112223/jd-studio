export type ToolType =
  | 'pencil'
  | 'eraser'
  | 'fill'
  | 'lasso-fill'
  | 'lasso'
  | 'wand'
  | 'bone-puppet'
  | 'mesh-warp'
  | 'body-motion'
  | 'transform'
  | 'motion-path'
  | 'smart-light'
  | 'effects'
  | 'auto-fill'
  | 'hand'
  | 'rect'
  | 'circle'
  | 'line'
  | 'star'
  | 'eyedropper'
  | 'symmetry'
  | 'bezier'
  | 'camera'
  | 'perspective-grid'
  | 'liquify'
  | 'gradient'
  | 'inbetween'
  | 'text'
  | 'marquee'
  | 'smudge'
  | 'clone'
  | 'crop'
  | 'ruler'
  | 'polygon'
  | 'polyline'
  | 'pixel'
  | 'scatter'
  | 'color-adjust'
  | 'ref-3d'
  | 'speedlines'
  | 'cel-shade';

export type PerspectiveMode = '1pt' | '2pt' | '3pt';
export type LiquifyMode = 'push' | 'bloat' | 'pinch' | 'twirl';
export type GradientMode = 'linear' | 'radial';
export type TweenEasing = 'linear' | 'easeInOut' | 'easeIn' | 'easeOut';
export type TextBubbleStyle = 'none' | 'speech' | 'thought' | 'shout' | 'box';
export type MarqueeShape = 'rect' | 'ellipse';
export type CropAspectPreset = 'free' | '1:1' | '16:9' | '9:16' | '4:3';
export type PolygonFillMode = 'stroke' | 'fill' | 'both';
export type ScatterKind = 'sparks' | 'stars' | 'bubbles' | 'snow' | 'confetti';

export type MotionPathShape =
  | 'line'
  | 'curve'
  | 'circle'
  | 'square'
  | 'spiral'
  | 'helix'
  | 'figure8'
  | 'bounce'
  | 'zigzag'
  | 'star';
export type MotionPathMode = 'move' | 'cloth';
export type SmartLightMode = 'soft' | 'cel';
export type ProjectMode = 'animation' | 'drawing';
export type FrameScopeMode = 'current' | 'count' | 'all' | 'custom';
export type BodyPresetId =
  | 'walk'
  | 'run'
  | 'punch'
  | 'crouch'
  | 'wave'
  | 'jump'
  | 'kick'
  | 'dance';

export interface LayerEffectsConfig {
  outerGlow: {
    enabled: boolean;
    color: string;
    radius: number;
    intensity: number;
  };
  innerGlow: {
    enabled: boolean;
    color: string;
    radius: number;
    intensity: number;
  };
  dropShadow: {
    enabled: boolean;
    color: string;
    blur: number;
    offsetX: number;
    offsetY: number;
    opacity: number;
  };
  outline: {
    enabled: boolean;
    color: string;
    width: number;
  };
  chromatic: {
    enabled: boolean;
    shift: number;
  };
  bloom: {
    enabled: boolean;
    radius: number;
    intensity: number;
  };
  blur: {
    enabled: boolean;
    radius: number;
  };
  pixelate: {
    enabled: boolean;
    size: number;
  };
  electricAura: {
    enabled: boolean;
    color: string;
    magnitude: number;
    distortion: number;
    light: number;
    density: number;
    thickness: number;
    seed: number;
  };
  fireAura: {
    enabled: boolean;
    color: string;
    innerColor: string;
    height: number;
    turbulence: number;
    intensity: number;
    density: number;
    seed: number;
  };
  halftone: {
    enabled: boolean;
    dotSize: number;
    angle: number;
    contrast: number;
    color: string;
    mix: number;
  };
  posterize: {
    enabled: boolean;
    levels: number;
    saturation: number;
    contrast: number;
  };
  duotone: {
    enabled: boolean;
    shadowColor: string;
    highlightColor: string;
    intensity: number;
  };
  glitchScan: {
    enabled: boolean;
    intensity: number;
    sliceHeight: number;
    rgbSplit: number;
    scanlines: number;
    seed: number;
  };
  motionBlur: {
    enabled: boolean;
    angle: number;
    distance: number;
    samples: number;
  };
  radialSpeed: {
    enabled: boolean;
    intensity: number;
    radius: number;
    centerX: number;
    centerY: number;
  };
  bevelEmboss: {
    enabled: boolean;
    depth: number;
    angle: number;
    highlightOpacity: number;
    shadowOpacity: number;
  };
  sketchContour: {
    enabled: boolean;
    threshold: number;
    edgeStrength: number;
    inkColor: string;
    paperBlend: number;
  };
  crtRetro: {
    enabled: boolean;
    scanlineOpacity: number;
    phosphorGlow: number;
    vhsNoise: number;
    seed: number;
  };
  starSparkle: {
    enabled: boolean;
    count: number;
    size: number;
    brightness: number;
    color: string;
    seed: number;
  };
  vortexSwirl: {
    enabled: boolean;
    angle: number;
    radius: number;
    centerX: number;
    centerY: number;
  };
  waveDistort: {
    enabled: boolean;
    amplitude: number;
    frequency: number;
    phase: number;
    axis: 'horizontal' | 'vertical' | 'both';
  };
  heatWave: {
    enabled: boolean;
    intensity: number;
    frequency: number;
    turbulence: number;
    seed: number;
  };
  frostedGlass: {
    enabled: boolean;
    amount: number;
    scale: number;
    seed: number;
  };
  gradientOverlay: {
    enabled: boolean;
    startColor: string;
    endColor: string;
    angle: number;
    opacity: number;
    blendMode: 'source-atop' | 'multiply' | 'screen' | 'overlay';
  };
}

export type BrushStyle =
  | 'gpen'
  | 'pencil'
  | 'mechanical'
  | 'marker'
  | 'airbrush'
  | 'watercolor'
  | 'calligraphy'
  | 'ink'
  | 'charcoal'
  | 'spray'
  | (string & {});

export interface CustomBrush {
  id: string;
  name: string;
  dataUrl: string;
  spacing: number;
}

export interface ReferenceWindowConfig {
  open: boolean;
  dataUrl: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
}

export type UiLayoutMode = 'phone' | 'pc';

export type BrushCategory =
  | 'Anime y Caricatura'
  | 'Tinta y Cómic'
  | 'Lápices y Carboncillo'
  | 'Pintura y Acuarela'
  | 'Marcadores y Caligrafía'
  | 'Texturas y Efectos';

export interface BrushPresetInfo {
  id: BrushStyle;
  name: string;
  category?: BrushCategory;
  defaultTaperStart: number;
  defaultTaperEnd: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface BoneNode {
  id: string;
  parentId: string | null;
  restX: number;
  restY: number;
  x: number;
  y: number;
}

export interface CanvasElement {
  id: string;
  layerId: string;
  type:
    | 'path'
    | 'rect'
    | 'circle'
    | 'line'
    | 'star'
    | 'fill'
    | 'lasso-fill'
    | 'bitmap'
    | 'erase-mask';
  x: number;
  y: number;
  width?: number;
  height?: number;
  endX?: number;
  endY?: number;
  radius?: number;
  points?: Point[];
  dataUrl?: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  brushStyle?: BrushStyle;
  taperStart?: number;
  taperEnd?: number;
  isEraser?: boolean;
}

export interface LayerMeta {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
}

export interface Frame {
  id: string;
  elements: CanvasElement[];
}

export interface ProjectAudioConfig {
  dataUrl: string;
  name: string;
  duration: number;
  volume: number;
  offsetSeconds: number;
  syncToAudio: boolean;
  peaks: number[];
}

export interface CameraKeyframe {
  frameIndex: number;
  x: number; // offset X in canvas px from center
  y: number; // offset Y in canvas px from center
  zoom: number; // 0.4..3.5
  rotation: number; // degrees -45..45
  shake: number; // 0..30 px
}

export type SymmetryMode = 'vertical' | 'horizontal' | 'quad' | 'radial';

export type GuideOverlayType =
  | 'none'
  | 'thirds'
  | 'tv-safe'
  | 'center-cross'
  | 'turnaround';

export interface OnionSkinConfig {
  prevCount: 1 | 2 | 3;
  nextCount: 1 | 2 | 3;
  prevColor: string;
  nextColor: string;
  opacity: number;
}

export type AnimationStyleId =
  | 'anime-sakuga'
  | 'dragon-ball'
  | 'simpsons'
  | 'total-drama'
  | 'genga-paper';

export interface AnimationStylePreset {
  id: AnimationStyleId;
  name: string;
  subtitle: string;
  badgeColor: string;
  recommendedBrush: BrushStyle;
  brushSize: number;
  taperStart: number;
  taperEnd: number;
  stabilizer: number;
  fps: number;
  exposureStep: 1 | 2 | 3;
  paperColor: string;
  inkColor: string;
  palette: string[];
}

export interface Project {
  id: string;
  name: string;
  mode?: ProjectMode;
  width: number;
  height: number;
  dpi: number;
  fps: number;
  paperColor: string;
  updatedAt: number;
  layers: LayerMeta[];
  frames: Frame[];
  customBrushes?: CustomBrush[];
  audio?: ProjectAudioConfig | null;
  cameraEnabled?: boolean;
  cameraKeyframes?: CameraKeyframe[];
  onionSkinConfig?: OnionSkinConfig;
  guideOverlay?: GuideOverlayType;
  stylePresetId?: AnimationStyleId;
}

export interface CanvasPreset {
  id: string;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  dpi: number;
  aspectLabel: string;
}

export interface SelectionState {
  type: 'lasso' | 'wand';
  bounds: { x: number; y: number; width: number; height: number };
  polygon?: Point[];
  maskDataUrl?: string;
}

export interface ClipboardData {
  dataUrl: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type MaterialCategory = 'Caras' | 'Ojos' | 'Bocas' | 'Cuerpos' | 'Otros';

export interface MaterialItem {
  id: string;
  name: string;
  category: MaterialCategory;
  dataUrl: string;
  width: number;
  height: number;
  createdAt: number;
}

export type FloatingActionId =
  | 'add-frame'
  | 'del-frame'
  | 'materials'
  | 'undo'
  | 'redo'
  | `tool:${ToolType}`;

export interface FloatingButtonConfig {
  id: FloatingActionId;
  x: number;
  y: number;
  enabled: boolean;
  docked?: boolean;
}

export interface StoryboardFrame {
  frameNumber: number;
  title: string;
  description: string;
  actionNotes: string;
  suggestedColor: string;
}

export interface StoryboardResult {
  title: string;
  description: string;
  timingTips: string;
  frames: StoryboardFrame[];
}

export type ThreeDJointId =
  | 'hip'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | 'lShoulder'
  | 'lElbow'
  | 'lHand'
  | 'rShoulder'
  | 'rElbow'
  | 'rHand'
  | 'lHip'
  | 'lKnee'
  | 'lFoot'
  | 'rHip'
  | 'rKnee'
  | 'rFoot';

export type ThreeDSculptMode = 'none' | 'grab' | 'inflate' | 'pinch' | 'smooth';
export type ThreeDRenderStyle = 'studio' | 'cel' | 'silhouette' | 'wireframe';

export interface ThreeDRegionProportions {
  headScale: number;
  chestWidth: number;
  waistWidth: number;
  armThickness: number;
  legThickness: number;
  heightScale: number;
}

