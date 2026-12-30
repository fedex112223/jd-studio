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
  | 'cel-shade'
  | 'move-object'
  | 'frame-shift'
  | 'arc-tracker'
  | 'dope-sheet'
  | 'magic-vector-clean'
  | 'keyframe-easing'
  | 'chroma-key'
  | 'auto-rim-outline'
  | 'palette-recolor'
  | 'squash-stretch'
  | 'halftone-shader'
  | 'frame-onion-custom'
  | 'split-wipe-compare'
  | 'smart-cutout-rect'
  | 'flip-rotate-layer'
  | 'auto-shadow-drop'
  | 'motion-smear'
  | 'camera-shake-fx'
  | 'layer-merge-flatten'
  | 'frame-pace-timer'
  | 'color-harmony-wheel'
  | 'batch-frame-edit'
  | 'speech-sfx-stamp'
  | 'background-sky-gen'
  | 'pixel-clean-defringe'
  | 'loop-seam-helper'
  | 'canvas-grid-isometric'
  | 'canvas-rulers-guides'
  | 'canvas-snap-grid'
  | 'canvas-perspective-guide'
  | 'canvas-safe-zone'
  | 'canvas-mirror-axis'
  | 'canvas-center-cross'
  | 'canvas-auto-contrast'
  | 'canvas-desaturate-art'
  | 'canvas-invert-colors'
  | 'canvas-sepia-tone'
  | 'canvas-sharpen-edges'
  | 'canvas-normalize-layer'
  | 'canvas-trim-alpha'
  | 'canvas-fill-pattern'
  | 'canvas-gradient-map'
  | 'canvas-posterize-tones'
  | 'canvas-vignette-frame'
  | 'canvas-film-grain'
  | 'canvas-soft-glow'
  | 'flip-reverse-h'
  | 'flip-reverse-v'
  | 'rotate-3d-2d'
  | 'vector-pencil'
  | 'pencil-editor'
  | 'sublayer-art'
  | 'create-color-art'
  | 'invisible-stroke'
  | 'close-gap'
  | 'paint-unpainted'
  | 'repaint'
  | 'symmetry-perspective-guides'
  | 'advanced-onion'
  | 'morphing'
  | 'bone-deformer'
  | 'curve-deformer'
  | 'envelope-deformer'
  | 'master-controllers'
  | 'breakdown-assistant'
  | 'dynamic-palettes'
  | 'node-view'
  | 'node-cutter'
  | 'node-autopatch'
  | 'node-fx-pack'
  | 'multiplane-3d'
  | 'x-sheet'
  | 'drawing-sub'
  | 'graph-editor'
  | 'lasso-fill'
  | 'reference-layer'
  | 'stabilizer'
  | 'canvas-rotation-safe'
  | 'pegs'
  | 'layer-pin'
  | 'inverse-kinematics'
  | 'live-rig-capture'
  | 'mesh-liquify'
  | 'audio-scrub'
  | 'auto-lipsync'
  | 'asset-library'
  | 'render-passes'
  | 'gyx-ai'
  | 'tool-mirror-draw-flip'
  | 'tool-vertical-flip-layer'
  | 'tool-center-layer-art'
  | 'tool-fit-layer-canvas'
  | 'tool-auto-ink-thicken'
  | 'tool-auto-ink-thin'
  | 'tool-smooth-all-strokes'
  | 'tool-convert-to-colorart'
  | 'tool-extract-silhouette'
  | 'tool-random-palette-cycle'
  | 'tool-simplify-vectors'
  | 'tool-dashed-ink'
  | 'tool-double-outline'
  | 'tool-close-open-paths'
  | 'tool-warm-tint-shift'
  | 'tool-cool-tint-shift'
  | 'tool-boost-saturation'
  | 'tool-pastel-soften'
  | 'tool-rotate-layer-90cw'
  | 'tool-rotate-layer-90ccw'
  | 'tool-split-line-color'
  | 'tool-rasterize-layer'
  | 'tool-clone-to-next-frame'
  | 'tool-propagate-layer-all'
  | 'tool-micro-jitter-frame'
  | 'ellipse-guide'
  | 'trajectory-tracer'
  | 'smart-shape'
  | 'kaleidoscope-draw'
  | 'parallel-hatch-ruler'
  | 'radial-focus-ruler'
  | 'mirror-lasso-fill'
  | 'magic-eraser-color'
  | 'gradient-stroke-pen'
  | 'ribbon-parallel-3'
  | 'pixel-mosaic-brush'
  | 'spatter-mask-sprayer'
  | 'shape-triangle-tool'
  | 'shape-arrow-tool'
  | 'shape-speech-cloud'
  | 'tool-cel-highlight-band'
  | 'tool-chromatic-outline'
  | 'tool-sketch-clean-merge'
  | 'tool-halftone-shadow-auto'
  | 'tool-perspective-extrude-2d'
  | 'tool-auto-color-harmonize'
  | 'tool-sketch-symmetry-bake'
  | 'mesh-scissor';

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
export type SmartLightMode = 'soft' | 'cel' | 'cinematic';
export type SmartLightShadowTint = 'auto' | 'cool' | 'warm' | 'neutral';
export type PerspectiveShadowDirection = 'back' | 'front' | 'wall';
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

export interface EffectLoopConfig {
  enabled: boolean;
  speed: number;
}

export type AtmosphereFilterPresetId =
  | 'nocturno'
  | 'diurno'
  | 'amanecer'
  | 'manana'
  | 'mediodia'
  | 'tarde'
  | 'atardecer'
  | 'crepusculo'
  | 'medianoche'
  | 'nublado';

export interface PerspectiveShadowConfig {
  enabled: boolean;
  color: string;
  direction: PerspectiveShadowDirection;
  angle: number;
  length: number;
  perspective: number;
  offsetX: number;
  offsetY: number;
  blur: number;
  opacity: number;
  distanceFade: number;
  loop?: EffectLoopConfig;
}

export interface LayerEffectsConfig {
  outerGlow: {
    enabled: boolean;
    color: string;
    radius: number;
    intensity: number;
    loop?: EffectLoopConfig;
  };
  innerGlow: {
    enabled: boolean;
    color: string;
    radius: number;
    intensity: number;
    loop?: EffectLoopConfig;
  };
  dropShadow: {
    enabled: boolean;
    color: string;
    blur: number;
    offsetX: number;
    offsetY: number;
    opacity: number;
    loop?: EffectLoopConfig;
  };
  outline: {
    enabled: boolean;
    color: string;
    width: number;
    loop?: EffectLoopConfig;
  };
  chromatic: {
    enabled: boolean;
    shift: number;
    loop?: EffectLoopConfig;
  };
  bloom: {
    enabled: boolean;
    radius: number;
    intensity: number;
    loop?: EffectLoopConfig;
  };
  blur: {
    enabled: boolean;
    radius: number;
    loop?: EffectLoopConfig;
  };
  pixelate: {
    enabled: boolean;
    size: number;
    loop?: EffectLoopConfig;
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
    loop?: EffectLoopConfig;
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
    loop?: EffectLoopConfig;
  };
  halftone: {
    enabled: boolean;
    dotSize: number;
    angle: number;
    contrast: number;
    color: string;
    mix: number;
    loop?: EffectLoopConfig;
  };
  posterize: {
    enabled: boolean;
    levels: number;
    saturation: number;
    contrast: number;
    loop?: EffectLoopConfig;
  };
  duotone: {
    enabled: boolean;
    shadowColor: string;
    highlightColor: string;
    intensity: number;
    loop?: EffectLoopConfig;
  };
  glitchScan: {
    enabled: boolean;
    intensity: number;
    sliceHeight: number;
    rgbSplit: number;
    scanlines: number;
    seed: number;
    loop?: EffectLoopConfig;
  };
  motionBlur: {
    enabled: boolean;
    angle: number;
    distance: number;
    samples: number;
    loop?: EffectLoopConfig;
  };
  radialSpeed: {
    enabled: boolean;
    intensity: number;
    radius: number;
    centerX: number;
    centerY: number;
    loop?: EffectLoopConfig;
  };
  bevelEmboss: {
    enabled: boolean;
    depth: number;
    angle: number;
    highlightOpacity: number;
    shadowOpacity: number;
    loop?: EffectLoopConfig;
  };
  sketchContour: {
    enabled: boolean;
    threshold: number;
    edgeStrength: number;
    inkColor: string;
    paperBlend: number;
    loop?: EffectLoopConfig;
  };
  crtRetro: {
    enabled: boolean;
    scanlineOpacity: number;
    phosphorGlow: number;
    vhsNoise: number;
    seed: number;
    loop?: EffectLoopConfig;
  };
  starSparkle: {
    enabled: boolean;
    count: number;
    size: number;
    brightness: number;
    color: string;
    seed: number;
    loop?: EffectLoopConfig;
  };
  vortexSwirl: {
    enabled: boolean;
    angle: number;
    radius: number;
    centerX: number;
    centerY: number;
    loop?: EffectLoopConfig;
  };
  waveDistort: {
    enabled: boolean;
    amplitude: number;
    frequency: number;
    phase: number;
    axis: 'horizontal' | 'vertical' | 'both';
    loop?: EffectLoopConfig;
  };
  heatWave: {
    enabled: boolean;
    intensity: number;
    frequency: number;
    turbulence: number;
    seed: number;
    loop?: EffectLoopConfig;
  };
  frostedGlass: {
    enabled: boolean;
    amount: number;
    scale: number;
    seed: number;
    loop?: EffectLoopConfig;
  };
  gradientOverlay: {
    enabled: boolean;
    startColor: string;
    endColor: string;
    angle: number;
    opacity: number;
    blendMode: 'source-atop' | 'multiply' | 'screen' | 'overlay';
    loop?: EffectLoopConfig;
  };
  kaiokenAura: {
    enabled: boolean;
    outerColor: string;
    innerColor: string;
    spread: number;
    turbulence: number;
    intensity: number;
    particles: number;
    seed: number;
    loop?: EffectLoopConfig;
  };
  roseFlameAura: {
    enabled: boolean;
    color: string;
    haloColor: string;
    height: number;
    detail: number;
    intensity: number;
    seed: number;
    loop?: EffectLoopConfig;
  };
  ultraInstinctAura: {
    enabled: boolean;
    coreColor: string;
    energyColor: string;
    outerColor: string;
    spread: number;
    intensity: number;
    particles: number;
    darkSparks: boolean;
    seed: number;
    loop?: EffectLoopConfig;
  };
  glitchRgbBlocks: {
    enabled: boolean;
    intensity: number;
    blockSize: number;
    seed: number;
    loop?: EffectLoopConfig;
  };
  prismRefraction: {
    enabled: boolean;
    spread: number;
    angle: number;
    opacity: number;
    loop?: EffectLoopConfig;
  };
  mirrorEcho: {
    enabled: boolean;
    copies: number;
    offsetX: number;
    offsetY: number;
    opacity: number;
    tintColor: string;
    loop?: EffectLoopConfig;
  };
  neonEdgeTrace: {
    enabled: boolean;
    color: string;
    thickness: number;
    glow: number;
    loop?: EffectLoopConfig;
  };
  vignetteDramatic: {
    enabled: boolean;
    intensity: number;
    radius: number;
    color: string;
    loop?: EffectLoopConfig;
  };
  filmGrainCinema: {
    enabled: boolean;
    amount: number;
    warmth: number;
    seed: number;
    loop?: EffectLoopConfig;
  };
  sepiaVintage: {
    enabled: boolean;
    intensity: number;
    fade: number;
    loop?: EffectLoopConfig;
  };
  thermalVision: {
    enabled: boolean;
    intensity: number;
    shift: number;
    loop?: EffectLoopConfig;
  };
  negativeInvert: {
    enabled: boolean;
    intensity: number;
    solarize: number;
    loop?: EffectLoopConfig;
  };
  rainStreaks: {
    enabled: boolean;
    count: number;
    angle: number;
    opacity: number;
    color: string;
    seed: number;
    loop?: EffectLoopConfig;
  };
  snowfallSoft: {
    enabled: boolean;
    count: number;
    size: number;
    opacity: number;
    seed: number;
    loop?: EffectLoopConfig;
  };
  godRays: {
    enabled: boolean;
    intensity: number;
    angle: number;
    color: string;
    spread: number;
    loop?: EffectLoopConfig;
  };
  watercolorEdge: {
    enabled: boolean;
    bleed: number;
    darkness: number;
    seed: number;
    loop?: EffectLoopConfig;
  };
  goldFoil: {
    enabled: boolean;
    shine: number;
    contrast: number;
    hue: number;
    loop?: EffectLoopConfig;
  };
  kaleidoMirror: {
    enabled: boolean;
    segments: number;
    rotation: number;
    mix: number;
    loop?: EffectLoopConfig;
  };
  atmosphereFilter?: {
    enabled: boolean;
    preset: AtmosphereFilterPresetId;
    intensity: number;
    brightness: number;
    saturation: number;
    tintStrength: number;
    loop?: EffectLoopConfig;
  };
  perspectiveShadow?: PerspectiveShadowConfig;
}

export type BrushStyle =
  | 'gpen'
  | 'dbz-hair-spike'
  | 'aura-kaioken-mist'
  | 'aura-rose-flame'
  | 'aura-ultra-instinct'
  | 'aura-cosmic-particles'
  | 'pencil'
  | 'mechanical'
  | 'marker'
  | 'airbrush'
  | 'watercolor'
  | 'calligraphy'
  | 'ink'
  | 'charcoal'
  | 'spray'
  | 'sakura-petals'
  | 'chain-links'
  | 'manga-speed-brush'
  | 'anime-cloud-puff'
  | 'neon-laser-double'
  | 'oil-pastel-textured'
  | 'stipple-engraving'
  | 'wet-ink-bleed'
  | 'ribbon-fold-brush'
  | 'glitter-shimmer'
  | 'filled-outline-tube'
  | 'wet-mixer-brush'
  | 'multi-strand-fur'
  | 'foliage-cluster'
  | 'fractal-crack-bolt'
  | 'chrome-highlight'
  | 'airbrush-soft-pro'
  | 'airbrush-hard-edge'
  | 'airbrush-stipple-noise'
  | 'airbrush-spatter-mist'
  | 'airbrush-neon-bloom'
  | 'airbrush-dual-gradient'
  | 'airbrush-velvet-shader'
  | 'airbrush-stencil-crisp'
  | 'airbrush-starlight-dust'
  | 'airbrush-graffiti-cap'
  | 'airbrush-directional-fan'
  | 'wc-cold-press-wash'
  | 'wc-pigment-bloom'
  | 'wc-granulation-mineral'
  | 'wc-dry-paper-drag'
  | 'wc-soft-glaze'
  | 'wc-wet-edge-pool'
  | 'wc-salt-crystal'
  | 'wc-rough-cotton'
  | 'wc-bleed-feather'
  | 'wc-ink-wash-sumi'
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
  | 'Aerógrafos'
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

export interface MeshCutLine {
  id: string;
  a: Point;
  b: Point;
}

export interface BoneNode {
  id: string;
  parentId: string | null;
  restX: number;
  restY: number;
  x: number;
  y: number;
  layerId?: string;
  label?: string;
  regionId?: number;
}

export type ArtSubLayer = 'line-art' | 'color-art';

export type AnimatedColorPattern =
  | 'flow'
  | 'pulse-wave'
  | 'chase-bands'
  | 'ping-pong'
  | 'rainbow-cycle'
  | 'neon-strobe';

export interface AnimatedColorConfig {
  stops: string[];
  pattern: AnimatedColorPattern;
  speed: number;
  frequency: number;
  direction: 1 | -1;
  blend: 'smooth' | 'crisp';
  dynamicPulse?: boolean;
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
  pointWidths?: number[];
  dataUrl?: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  brushStyle?: BrushStyle;
  taperStart?: number;
  taperEnd?: number;
  isEraser?: boolean;
  subLayer?: ArtSubLayer | 'all';
  isInvisibleStroke?: boolean;
  swatchId?: string;
  gradientStops?: string[];
  gradientMode?: 'along-stroke' | 'linear' | 'radial';
  gradientAngle?: number;
  animatedColor?: AnimatedColorConfig | null;
  materialRefSpan?: number;
  materialRefCx?: number;
  materialRefCy?: number;
  materialLastFittedX?: number;
  materialLastFittedY?: number;
  materialLastFittedWidth?: number;
  materialLastFittedHeight?: number;
}

export type LayerObjectMotionMode =
  | 'none'
  | 'vertical'
  | 'horizontal'
  | 'circle'
  | 'figure8'
  | 'rotate'
  | 'swing'
  | 'custom-path';

export interface LayerObjectMotionLoop {
  enabled: boolean;
  mode: LayerObjectMotionMode;
  amplitudeX: number;
  amplitudeY: number;
  rotateAngle: number;
  speed: number;
  customPath?: Point[];
  customPathPivot?: Point;
  autoRotate?: boolean;
  pingPong?: boolean;
}

export interface LayerLiveTransform {
  offsetX: number;
  offsetY: number;
  rotation: number;
  scale: number;
  scaleX?: number;
  scaleY?: number;
  motionLoop: LayerObjectMotionLoop;
}

export type LayerBlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge';

export interface LayerPegTransform {
  parentLayerId?: string | null;
  pivotX?: number;
  pivotY?: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

export interface FramePegPose {
  offsetX: number;
  offsetY: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

export interface LayerAttachmentConfig {
  enabled: boolean;
  targetLayerId: string;
  targetLocalX: number;
  targetLocalY: number;
  refTargetCenterX: number;
  refTargetCenterY: number;
  refWorldCenterX?: number;
  refWorldCenterY?: number;
  refTargetRotDeg?: number;
  refTargetScaleX?: number;
  refTargetScaleY?: number;
  refAnchorWorldX?: number;
  refAnchorWorldY?: number;
  refAnchorRotDeg?: number;
  refAnchorScaleX?: number;
  refAnchorScaleY?: number;
  refFrameIndex: number;
  refLiveTimeSec?: number;
  followPosition: boolean;
  followRotation: boolean;
  followScale: boolean;
  preserveAspect?: boolean;
  holdFromRefFrame?: boolean;
  moveTogether?: boolean;
  offsetX?: number;
  offsetY?: number;
}

export interface LayerMeta {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  locked?: boolean;
  alphaLock?: boolean;
  blendMode?: LayerBlendMode;
  lineArtVisible?: boolean;
  colorArtVisible?: boolean;
  zDepth?: number;
  liveEffects?: LayerEffectsConfig | null;
  liveTransform?: LayerLiveTransform | null;
  peg?: LayerPegTransform | null;
  attachment?: LayerAttachmentConfig | null;
}

export interface DynamicColorSwatch {
  id: string;
  name: string;
  color: string;
}

export type CompositorNodeKind =
  | 'cutter'
  | 'auto-patch'
  | 'glow'
  | 'bloom'
  | 'tone'
  | 'highlight';

export interface CompositorNode {
  id: string;
  kind: CompositorNodeKind;
  name: string;
  targetLayerId: string;
  matteLayerId?: string;
  enabled: boolean;
  x: number;
  y: number;
  invertMatte?: boolean;
  color?: string;
  radius?: number;
  intensity?: number;
  offsetX?: number;
  offsetY?: number;
}

export interface MultiplaneCameraConfig {
  enabled: boolean;
  camX: number;
  camY: number;
  camZ: number;
  focalLength: number;
  dofBlur: number;
  preview3DAngle?: boolean;
}

export interface MasterControllerPreset {
  id: string;
  name: string;
  mode: '1d' | '2d';
  frameIndices: number[];
  valueX: number;
  valueY: number;
}

export type SpeedCurvePresetId =
  | 'constant'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'impact-hitstop'
  | 'flash-burst'
  | 'pulse'
  | 'twos'
  | 'alternating-1-2'
  | 'custom';

export interface Frame {
  id: string;
  elements: CanvasElement[];
  pegPoses?: Record<string, FramePegPose>;
  rigBones?: BoneNode[];
  rigLayerIds?: string[];
  rigCutLinesByLayer?: Record<string, MeshCutLine[]>;
  liveEffectsByLayer?: Record<string, LayerEffectsConfig | null>;
  frameTransformDeltaByLayer?: Record<string, { rotDeg: number; scale: number }>;
  /** Relative frame exposure units (1 = normal 1s, 2 = 2s hold, 0.5 = 2x faster). */
  exposure?: number;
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
  | 'turnaround'
  | 'golden-ratio';

export interface OnionSkinConfig {
  prevCount: number;
  nextCount: number;
  prevColor: string;
  nextColor: string;
  opacity: number;
  falloff?: number;
  colorMode?: 'tint' | 'original';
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

export interface ProjectFolder {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  updatedAt: number;
}

export type DynamicBackgroundId =
  | 'beach-highway'
  | 'desert-highway'
  | 'city-highway'
  | 'valley-highway'
  | 'mountain-highway'
  | 'custom-image';

export type DynamicBackgroundSeamMode = 'mirror' | 'crossfade' | 'direct';
export type DynamicBackgroundAxis = 'horizontal' | 'vertical';

export interface CustomDynamicBackgroundMeta {
  imageDataUrl: string;
  seamMode: DynamicBackgroundSeamMode;
  axis: DynamicBackgroundAxis;
  parallaxBands: boolean;
  horizonRatio: number; // 0.12 .. 0.65
  groundRatio: number; // 0.45 .. 0.90
  bandSpeeds: [number, number, number]; // [top/sky, middle, bottom/ground]
}

export interface DynamicBackgroundConfig {
  enabled: boolean;
  presetId: DynamicBackgroundId;
  speed: number; // 0.4 .. 4.0 (default 2.0)
  direction: 1 | -1; // 1 = background moves left (or down), -1 = background moves right (or up)
  opacity: number; // 0.2 .. 1.0
  motionBlurLines?: boolean;
  materialId?: string;
  customName?: string;
  customMeta?: CustomDynamicBackgroundMeta;
}

export type ObjectNodeKind = 'layer' | 'material' | 'traced-object';

export type ObjectNodePartRole =
  | 'root'
  | 'head'
  | 'neck'
  | 'torso'
  | 'arm-l'
  | 'arm-r'
  | 'hand-l'
  | 'hand-r'
  | 'leg-l'
  | 'leg-r'
  | 'foot-l'
  | 'foot-r'
  | 'tail'
  | 'prop'
  | 'custom';

export interface ObjectNodeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ObjectNodeItem {
  id: string;
  label: string;
  kind: ObjectNodeKind;
  role: ObjectNodePartRole;
  layerId: string;
  materialId?: string;
  thumbnailUrl?: string;
  x: number;
  y: number;
  pivotX: number;
  pivotY: number;
  bounds?: ObjectNodeBounds;
  followRotation: boolean;
  followScale: boolean;
  angleMin: number;
  angleMax: number;
  springWeight: number;
  customTypeLabel?: string;
}

export interface ObjectNodeLink {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  jointLabel?: string;
  strength: number;
}

export interface ObjectNodeGraph {
  version: 1;
  nodes: ObjectNodeItem[];
  links: ObjectNodeLink[];
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  mode?: ProjectMode;
  folderId?: string | null;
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
  gridSize?: number;
  gridOpacity?: number;
  snapToGrid?: boolean;
  paperCheckerboard?: boolean;
  dynamicSwatches?: DynamicColorSwatch[];
  compositorNodes?: CompositorNode[];
  objectNodeGraph?: ObjectNodeGraph;
  multiplaneCamera?: MultiplaneCameraConfig;
  masterControllers?: MasterControllerPreset[];
  dynamicBackground?: DynamicBackgroundConfig | null;
  playbackSpeedMultiplier?: number;
  speedCurvePreset?: SpeedCurvePresetId;
}

export interface StudioInteractionSettings {
  palmRejection: boolean;
  twoFingerUndo: boolean;
  threeFingerRedo: boolean;
  lockCanvasRotation: boolean;
  velocityDynamics: boolean;
  brushSpacing: number;
  pressureSensitivity: number;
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

export type MaterialCategory =
  | 'Caras'
  | 'Ojos'
  | 'Bocas'
  | 'Cuerpos'
  | 'Fondos Dinámicos'
  | 'Otros';

export interface MaterialItem {
  id: string;
  name: string;
  category: MaterialCategory;
  dataUrl: string;
  width: number;
  height: number;
  createdAt: number;
  dynamicBackgroundId?: DynamicBackgroundId;
  customDynamicBackground?: CustomDynamicBackgroundMeta;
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

export interface PrivateVaultCryptoPayload {
  algorithm: 'AES-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
  wrappedDek?: string;
  keyVersion?: number;
}

export interface PrivateProjectPublicSummary {
  id: string;
  publicName: string;
  ownerAlias?: string;
  ownerUid?: string;
  mode: ProjectMode;
  width: number;
  height: number;
  fps: number;
  frameCount: number;
  layerCount: number;
  authSalt: string;
  createdAt: number;
  updatedAt: number;
  chunkCount?: number;
  algorithm?: 'AES-GCM';
  kdf?: 'PBKDF2-SHA256';
  iterations?: number;
  saltBase64?: string;
  ivBase64?: string;
  wrappedDek?: string;
  keyVersion?: number;
  source?: 'cloud' | 'server' | 'local';
}

export interface PrivateProjectVaultRecord extends PrivateProjectPublicSummary {
  crypto: PrivateVaultCryptoPayload;
  localAuthHash?: string;
  pendingCloudSync?: boolean;
  dekBase64?: string;
  createdByMe?: boolean;
}

export interface UnlockedPrivateSession {
  vaultId: string;
  publicName: string;
  ownerAlias?: string;
  ownerUid?: string;
  password: string;
  authSalt: string;
  authProof: string;
  dekBase64?: string;
  wrappedDek?: string;
  saltBase64?: string;
  iterations?: number;
  keyVersion?: number;
  createdByMe?: boolean;
  openedByCreator?: boolean;
  project: Project;
}

export type StudioKeybindCommand =
  | 'undo'
  | 'redo'
  | 'copy'
  | 'paste'
  | 'cut-selection'
  | 'deselect'
  | 'toggle-play'
  | 'prev-frame'
  | 'next-frame'
  | 'add-frame'
  | 'duplicate-frame'
  | 'delete-frame'
  | 'clear-frame'
  | 'hold-2'
  | 'hold-3'
  | 'add-layer'
  | 'duplicate-layer'
  | 'clear-layer'
  | 'toggle-layer-visible'
  | 'toggle-solo-layer'
  | 'toggle-onion-skin'
  | 'toggle-grid'
  | 'toggle-flip-x'
  | 'toggle-loop'
  | 'toggle-fullscreen'
  | 'toggle-grayscale'
  | 'reset-view'
  | 'zoom-in'
  | 'zoom-out'
  | 'rotate-cw'
  | 'rotate-ccw'
  | 'brush-size-up'
  | 'brush-size-down'
  | 'brush-size-up-big'
  | 'brush-size-down-big'
  | 'opacity-up'
  | 'opacity-down'
  | 'export-png'
  | 'open-materials'
  | 'open-gyx-ai'
  | 'open-3d-studio'
  | 'open-rigging-pro'
  | 'open-novel-mechanics';

export interface KeybindAction {
  id: string;
  kind: 'command' | 'tool';
  command?: StudioKeybindCommand;
  tool?: ToolType;
}

export interface StudioKeybind {
  id: string;
  name: string;
  keyCombo: string;
  enabled: boolean;
  actions: KeybindAction[];
}

