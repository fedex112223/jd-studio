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
  | 'eyedropper';

export type MotionPathShape = 'line' | 'curve' | 'circle' | 'square';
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

export interface BrushPresetInfo {
  id: BrushStyle;
  name: string;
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
