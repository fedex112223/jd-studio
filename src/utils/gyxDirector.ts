/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ArtSubLayer,
  CameraKeyframe,
  CanvasElement,
  CompositorNode,
  CompositorNodeKind,
  Frame,
  LayerBlendMode,
  LayerMeta,
  Point,
  Project,
} from '../types/animation';

export const GYX_AI_ICON_SRC =
  '/assets/aistudio/31_sin_t_tulo_20261130075547_1__e32e2c91.png';

export type GyxDirectorMode =
  | 'produce'
  | 'continue'
  | 'camera_timing'
  | 'fx_color'
  | 'critique';

export type GyxTargetFrameCount = 'auto' | 4 | 6 | 8 | 12 | 16;
export type GyxTargetFps = 'auto' | 8 | 12 | 16 | 24;
export type GyxApplyScope = 'auto' | 'replace_active' | 'append' | 'from_current';
export type GyxLayerTarget = 'auto' | 'active_only' | 'separate_line_color';
export type GyxArtStyle = 'balanced' | 'sketch' | 'ink_sakuga' | 'vector_geo';
export type GyxDetailLevel = 'simple' | 'medium' | 'detailed';
export type GyxFocusRegion = 'full' | 'center' | 'closeup' | 'background' | 'ground_stage';
export type GyxTriToggle = 'auto' | 'yes' | 'no';
export type GyxCognitionDepth = 'fast' | 'deep' | 'director_pro';
export type GyxMotionCurve =
  | 'auto'
  | 'linear'
  | 'ease_in_out'
  | 'anticipate_snap'
  | 'elastic_bounce'
  | 'float_wave';
export type GyxAnimationPrinciple =
  | 'auto'
  | 'squash_stretch'
  | 'arcs_followthrough'
  | 'smear_impact'
  | 'silhouette_pose';

export interface GyxDirectorSettings {
  targetFrameCount: GyxTargetFrameCount;
  targetFps: GyxTargetFps;
  applyScope: GyxApplyScope;
  layerTarget: GyxLayerTarget;
  artStyle: GyxArtStyle;
  detailLevel: GyxDetailLevel;
  focusRegion: GyxFocusRegion;
  includeCamera: GyxTriToggle;
  includeFx: GyxTriToggle;
  preservePalette: boolean;
  cognitionDepth: GyxCognitionDepth;
  motionCurve: GyxMotionCurve;
  animationPrinciple: GyxAnimationPrinciple;
  autoRepairGeometry: boolean;
}

export const DEFAULT_GYX_DIRECTOR_SETTINGS: GyxDirectorSettings = {
  targetFrameCount: 'auto',
  targetFps: 'auto',
  applyScope: 'auto',
  layerTarget: 'auto',
  artStyle: 'balanced',
  detailLevel: 'medium',
  focusRegion: 'full',
  includeCamera: 'no',
  includeFx: 'auto',
  preservePalette: false,
  cognitionDepth: 'deep',
  motionCurve: 'auto',
  animationPrinciple: 'auto',
  autoRepairGeometry: true,
};

export interface GyxApplyOptions {
  currentFrameIndex?: number;
  settings?: Partial<GyxDirectorSettings>;
}

export interface GyxCognitiveAnalysis {
  sceneIntent: string;
  silhouetteCheck: string;
  motionPhysicsArc: string;
  timingBreakdown: string;
  spatialAnchorSummary: string;
  lightingMood: string;
}

export interface GyxSpatialLayerDigest {
  name: string;
  elementCount: number;
  lineArtCount: number;
  colorArtCount: number;
  zDepth: number;
  visible: boolean;
}

export interface GyxSpatialDigest {
  activeFrameIndex: number;
  totalElementsInActiveFrame: number;
  hasExistingArtwork: boolean;
  bbox: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    cx: number;
    cy: number;
    width: number;
    height: number;
    coveragePercent: number;
  } | null;
  dominantColors: string[];
  adjacentFramesPopulated: { prev: number; next: number };
  layerBreakdown: GyxSpatialLayerDigest[];
  cameraKeyframesCount: number;
  compositorNodesCount: number;
}

export interface GyxPlannedElement {
  layerName?: string;
  subLayer?: string;
  type: 'path' | 'lasso-fill' | 'circle' | 'rect' | 'line' | 'star';
  x: number;
  y: number;
  width?: number;
  height?: number;
  endX?: number;
  endY?: number;
  radius?: number;
  points?: Point[];
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity?: number;
  brushStyle?: string;
}

export interface GyxPlannedFrame {
  frameIndex: number;
  actionLabel?: string;
  elements: GyxPlannedElement[];
}

export interface GyxPlannedNode {
  kind: string;
  name: string;
  targetLayerName: string;
  color?: string;
  radius?: number;
  intensity?: number;
}

export interface GyxPlannedLayer {
  name: string;
  zDepth?: number;
  blendMode?: string;
}

export interface GyxDirectionPlan {
  sceneTitle: string;
  reply: string;
  directorNotes: string[];
  cognitiveAnalysis?: GyxCognitiveAnalysis;
  mergeMode: 'replace_active' | 'append' | 'none' | string;
  recommendedFps?: number;
  recommendedPaperColor?: string;
  recommendedFrameCount?: number;
  enableCamera?: boolean;
  layersToEnsure?: GyxPlannedLayer[];
  cameraKeyframes?: CameraKeyframe[];
  compositorNodes?: GyxPlannedNode[];
  frames?: GyxPlannedFrame[];
}

export interface GyxDirectorMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  mode?: GyxDirectorMode;
  plan?: GyxDirectionPlan;
  applied?: boolean;
  timestamp: number;
}

const VALID_BLENDS: LayerBlendMode[] = [
  'source-over',
  'multiply',
  'screen',
  'overlay',
  'darken',
  'lighten',
  'color-dodge',
];

const VALID_NODES: CompositorNodeKind[] = [
  'cutter',
  'auto-patch',
  'glow',
  'bloom',
  'tone',
  'highlight',
];

function safeColor(c: unknown, fallback: string): string {
  if (typeof c === 'string') {
    const trimmed = c.trim();
    const lower = trimmed.toLowerCase();
    if (!lower || lower === 'none' || lower === 'null' || lower === 'transparent') {
      return lower === 'transparent' || lower === 'none' ? 'transparent' : fallback;
    }
    if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed) || /^rgba?\(/i.test(trimmed)) {
      return trimmed;
    }
  }
  return fallback;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function normalizeGyxMergeMode(rawMode: unknown): 'replace_active' | 'append' | 'none' {
  const m = String(rawMode || '').trim().toLowerCase();
  if (m === 'none' || m === 'critique' || m === 'advice') return 'none';
  if (m.includes('append') || m === 'add' || m.includes('añadir') || m.includes('agregar')) {
    return 'append';
  }
  if (m.includes('replace') || m.includes('reemplaz') || m === 'new' || m === 'produce') {
    return 'replace_active';
  }
  return 'append';
}

export function computeCurveProgress(t: number, curve: GyxMotionCurve = 'auto'): number {
  const u = clamp(t, 0, 1);
  switch (curve) {
    case 'linear':
      return u;
    case 'ease_in_out':
      return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    case 'anticipate_snap': {
      // Slight pullback in first 20%, strong snap after
      if (u < 0.22) {
        const local = u / 0.22;
        return -0.14 * Math.sin(local * Math.PI);
      }
      const s = (u - 0.22) / 0.78;
      return 1 - Math.pow(1 - s, 3);
    }
    case 'elastic_bounce': {
      if (u === 0 || u === 1) return u;
      const p = 0.4;
      return Math.pow(2, -8 * u) * Math.sin(((u - p / 4) * (2 * Math.PI)) / p) + 1;
    }
    case 'float_wave':
      return 0.5 - 0.5 * Math.cos(u * Math.PI);
    case 'auto':
    default:
      return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  }
}

export function extractCanvasSpatialDigest(
  project: Project,
  currentFrameIndex: number,
  activeLayerId?: string
): GyxSpatialDigest {
  const safeFrameIdx = clamp(currentFrameIndex, 0, Math.max(0, project.frames.length - 1));
  const frame = project.frames[safeFrameIdx];
  const prevFrame = safeFrameIdx > 0 ? project.frames[safeFrameIdx - 1] : undefined;
  const nextFrame =
    safeFrameIdx < project.frames.length - 1 ? project.frames[safeFrameIdx + 1] : undefined;

  const elements = frame?.elements || [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const colorCounts = new Map<string, number>();

  const registerPoint = (px: number, py: number) => {
    if (!Number.isFinite(px) || !Number.isFinite(py)) return;
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
  };

  for (const el of elements) {
    if (el.fill && el.fill !== 'transparent') {
      colorCounts.set(el.fill, (colorCounts.get(el.fill) || 0) + 1);
    }
    if (el.stroke && el.stroke !== 'transparent') {
      colorCounts.set(el.stroke, (colorCounts.get(el.stroke) || 0) + 1);
    }

    if (el.type === 'circle' || el.type === 'star') {
      const r = Math.max(4, el.radius || 20);
      registerPoint(el.x - r, el.y - r);
      registerPoint(el.x + r, el.y + r);
    } else if (el.type === 'rect' || el.type === 'bitmap') {
      const w = el.width || 40;
      const h = el.height || 40;
      registerPoint(el.x, el.y);
      registerPoint(el.x + w, el.y + h);
    } else if (el.type === 'line') {
      registerPoint(el.x, el.y);
      registerPoint(el.endX ?? el.x, el.endY ?? el.y);
    } else if (Array.isArray(el.points) && el.points.length > 0) {
      for (const pt of el.points) {
        registerPoint(pt.x, pt.y);
      }
    } else {
      registerPoint(el.x, el.y);
    }
  }

  const hasBbox = Number.isFinite(minX) && Number.isFinite(maxX);
  const clampedMinX = hasBbox ? clamp(Math.round(minX), 0, project.width) : 0;
  const clampedMinY = hasBbox ? clamp(Math.round(minY), 0, project.height) : 0;
  const clampedMaxX = hasBbox ? clamp(Math.round(maxX), 0, project.width) : 0;
  const clampedMaxY = hasBbox ? clamp(Math.round(maxY), 0, project.height) : 0;
  const boxW = Math.max(0, clampedMaxX - clampedMinX);
  const boxH = Math.max(0, clampedMaxY - clampedMinY);
  const canvasArea = Math.max(1, project.width * project.height);

  const layerBreakdown: GyxSpatialLayerDigest[] = project.layers.map((layer) => {
    const layerEls = elements.filter((e) => e.layerId === layer.id);
    const lineCount = layerEls.filter((e) => e.subLayer !== 'color-art').length;
    const colorCount = layerEls.filter((e) => e.subLayer === 'color-art').length;
    return {
      name:
        layer.id === activeLayerId ? `${layer.name} (ACTIVA)` : layer.name,
      elementCount: layerEls.length,
      lineArtCount: lineCount,
      colorArtCount: colorCount,
      zDepth: layer.zDepth ?? 0,
      visible: layer.visible,
    };
  });

  const dominantColors = Array.from(colorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([col]) => col);

  return {
    activeFrameIndex: safeFrameIdx,
    totalElementsInActiveFrame: elements.length,
    hasExistingArtwork: elements.length > 0,
    bbox: hasBbox
      ? {
          minX: clampedMinX,
          minY: clampedMinY,
          maxX: clampedMaxX,
          maxY: clampedMaxY,
          cx: Math.round((clampedMinX + clampedMaxX) / 2),
          cy: Math.round((clampedMinY + clampedMaxY) / 2),
          width: boxW,
          height: boxH,
          coveragePercent: Math.round(((boxW * boxH) / canvasArea) * 100),
        }
      : null,
    dominantColors,
    adjacentFramesPopulated: {
      prev: prevFrame?.elements.length || 0,
      next: nextFrame?.elements.length || 0,
    },
    layerBreakdown,
    cameraKeyframesCount: project.cameraKeyframes?.length || 0,
    compositorNodesCount: project.compositorNodes?.length || 0,
  };
}

function makeEllipsePoints(cx: number, cy: number, rx: number, ry: number, steps = 12): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push({
      x: cx + Math.cos(a) * rx,
      y: cy + Math.sin(a) * ry,
    });
  }
  return pts;
}

function lerpNumber(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolateElement(a: CanvasElement, b: CanvasElement | undefined, t: number): CanvasElement {
  const clone: CanvasElement = {
    ...a,
    id: `gyx-tween-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  };
  if (!b || a.type !== b.type) {
    return clone;
  }
  clone.x = lerpNumber(a.x, b.x, t);
  clone.y = lerpNumber(a.y, b.y, t);
  if (a.width !== undefined && b.width !== undefined) {
    clone.width = lerpNumber(a.width, b.width, t);
  }
  if (a.height !== undefined && b.height !== undefined) {
    clone.height = lerpNumber(a.height, b.height, t);
  }
  if (a.endX !== undefined && b.endX !== undefined) {
    clone.endX = lerpNumber(a.endX, b.endX, t);
  }
  if (a.endY !== undefined && b.endY !== undefined) {
    clone.endY = lerpNumber(a.endY, b.endY, t);
  }
  if (a.radius !== undefined && b.radius !== undefined) {
    clone.radius = lerpNumber(a.radius, b.radius, t);
  }
  if (a.opacity !== undefined && b.opacity !== undefined) {
    clone.opacity = clamp(lerpNumber(a.opacity, b.opacity, t), 0.08, 1);
  }
  if (Array.isArray(a.points) && Array.isArray(b.points) && a.points.length > 0 && b.points.length > 0) {
    const count = Math.max(a.points.length, b.points.length);
    const pts: Point[] = [];
    for (let i = 0; i < count; i++) {
      const pa = a.points[Math.min(a.points.length - 1, Math.round((i / Math.max(1, count - 1)) * (a.points.length - 1)))];
      const pb = b.points[Math.min(b.points.length - 1, Math.round((i / Math.max(1, count - 1)) * (b.points.length - 1)))];
      pts.push({
        x: lerpNumber(pa.x, pb.x, t),
        y: lerpNumber(pa.y, pb.y, t),
      });
    }
    clone.points = pts;
  }
  return clone;
}

export function applyGyxDirectionToProject(
  project: Project,
  plan: GyxDirectionPlan,
  fallbackLayerId: string,
  options?: GyxApplyOptions
): {
  nextProject: Project;
  createdFramesCount: number;
  createdElementsCount: number;
  createdNodesCount: number;
  createdCameraKeysCount: number;
  targetActiveLayerId: string;
  firstPopulatedFrameIndex: number;
  normalizedMergeMode: 'replace_active' | 'append' | 'none';
} {
  const now = Date.now();
  const w = project.width;
  const h = project.height;
  const minStrokeReadable = Math.max(2, Math.round(Math.min(w, h) * 0.0025));
  const settings: GyxDirectorSettings = {
    ...DEFAULT_GYX_DIRECTOR_SETTINGS,
    ...(options?.settings || {}),
  };

  let normalizedMergeMode = normalizeGyxMergeMode(plan.mergeMode);
  let frameStartShift = 0;

  if (normalizedMergeMode !== 'none') {
    if (settings.applyScope === 'replace_active') {
      normalizedMergeMode = 'replace_active';
    } else if (settings.applyScope === 'append') {
      normalizedMergeMode = 'append';
    } else if (settings.applyScope === 'from_current') {
      normalizedMergeMode = 'append';
      frameStartShift = clamp(
        Math.round(options?.currentFrameIndex ?? 0),
        0,
        Math.max(0, project.frames.length - 1)
      );
    }
  }

  // 1. Ensure layers (and ensure any layer Gyx touches is visible!)
  const nextLayers: LayerMeta[] = project.layers.map((l) => ({ ...l }));
  const layerMapByName = new Map<string, LayerMeta>();
  for (const l of nextLayers) {
    layerMapByName.set(l.name.toLowerCase(), l);
  }

  const forceActiveLayerOnly = settings.layerTarget === 'active_only';
  let targetActiveLayerId = fallbackLayerId || nextLayers[0]?.id || 'layer-1';

  if (!forceActiveLayerOnly && Array.isArray(plan.layersToEnsure)) {
    for (const reqLayer of plan.layersToEnsure) {
      const cleanName = String(reqLayer.name || '').trim();
      if (!cleanName) continue;
      const existing = layerMapByName.get(cleanName.toLowerCase());
      const blendMode = VALID_BLENDS.includes(reqLayer.blendMode as LayerBlendMode)
        ? (reqLayer.blendMode as LayerBlendMode)
        : undefined;
      if (existing) {
        existing.visible = true;
        if (existing.opacity < 0.1) existing.opacity = 1;
        existing.lineArtVisible = true;
        existing.colorArtVisible = true;
        if (typeof reqLayer.zDepth === 'number' && Number.isFinite(reqLayer.zDepth)) {
          existing.zDepth = clamp(reqLayer.zDepth, -400, 400);
        }
        if (blendMode) {
          existing.blendMode = blendMode;
        }
        targetActiveLayerId = existing.id;
      } else {
        const newLayer: LayerMeta = {
          id: `layer-gyx-${now}-${Math.random().toString(36).slice(2, 6)}`,
          name: cleanName,
          visible: true,
          opacity: 1,
          lineArtVisible: true,
          colorArtVisible: true,
          zDepth:
            typeof reqLayer.zDepth === 'number' && Number.isFinite(reqLayer.zDepth)
              ? clamp(reqLayer.zDepth, -400, 400)
              : 0,
          blendMode: blendMode || 'source-over',
          peg: {
            parentLayerId: null,
            pivotX: Math.round(w / 2),
            pivotY: Math.round(h / 2),
            offsetX: 0,
            offsetY: 0,
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
          },
        };
        nextLayers.push(newLayer);
        layerMapByName.set(cleanName.toLowerCase(), newLayer);
        targetActiveLayerId = newLayer.id;
      }
    }
  }

  const resolveLayerId = (name?: string): string => {
    if (forceActiveLayerOnly) {
      const activeMeta = nextLayers.find((l) => l.id === fallbackLayerId) || nextLayers[0];
      if (activeMeta) {
        activeMeta.visible = true;
        if (activeMeta.opacity < 0.1) activeMeta.opacity = 1;
        activeMeta.lineArtVisible = true;
        activeMeta.colorArtVisible = true;
        return activeMeta.id;
      }
      return fallbackLayerId;
    }

    if (name && name.trim()) {
      const found = layerMapByName.get(name.trim().toLowerCase());
      if (found) {
        found.visible = true;
        if (found.opacity < 0.1) found.opacity = 1;
        found.lineArtVisible = true;
        found.colorArtVisible = true;
        return found.id;
      }
      const newLayer: LayerMeta = {
        id: `layer-gyx-${now}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        visible: true,
        opacity: 1,
        lineArtVisible: true,
        colorArtVisible: true,
        peg: {
          parentLayerId: null,
          pivotX: Math.round(w / 2),
          pivotY: Math.round(h / 2),
          offsetX: 0,
          offsetY: 0,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
        },
      };
      nextLayers.push(newLayer);
      layerMapByName.set(newLayer.name.toLowerCase(), newLayer);
      return newLayer.id;
    }
    const fallbackMeta = nextLayers.find((l) => l.id === targetActiveLayerId) || nextLayers[0];
    if (fallbackMeta) {
      fallbackMeta.visible = true;
      if (fallbackMeta.opacity < 0.1) fallbackMeta.opacity = 1;
      fallbackMeta.lineArtVisible = true;
      fallbackMeta.colorArtVisible = true;
      return fallbackMeta.id;
    }
    return fallbackLayerId;
  };

  // 2. Normalize frameIndex (detect 1-based indexing if 0 is absent) + apply from_current offset
  const rawPlannedFrames = Array.isArray(plan.frames) ? plan.frames : [];
  const rawIndices = rawPlannedFrames.map((f) => Math.round(Number(f.frameIndex) || 0));
  const hasZeroFrame = rawIndices.some((i) => i === 0);
  const minRawIdx = rawIndices.length > 0 ? Math.min(...rawIndices) : 0;
  const frameIndexOffset = rawPlannedFrames.length > 0 && !hasZeroFrame && minRawIdx >= 1 ? 1 : 0;

  const plannedFrames = rawPlannedFrames.map((pf, orderIdx) => {
    const rawIdx = Number.isFinite(Number(pf.frameIndex))
      ? Math.round(Number(pf.frameIndex)) - frameIndexOffset
      : orderIdx;
    return {
      ...pf,
      normalizedIndex: Math.max(0, rawIdx) + frameStartShift,
    };
  });

  const maxPlannedIdx = plannedFrames.reduce(
    (acc, f) => Math.max(acc, f.normalizedIndex),
    0
  );
  const requestedFrameSpan =
    typeof settings.targetFrameCount === 'number'
      ? frameStartShift + settings.targetFrameCount
      : 0;
  const desiredCount = Math.max(
    project.frames.length,
    requestedFrameSpan,
    Number(plan.recommendedFrameCount) || 0,
    plannedFrames.length > 0 ? maxPlannedIdx + 1 : 0
  );
  const clampedCount = clamp(desiredCount, 1, 60);

  const hasDrawableElements = plannedFrames.some(
    (pf) => Array.isArray(pf.elements) && pf.elements.length > 0
  );

  const nextFrames: Frame[] = project.frames.map((f) => ({
    ...f,
    elements:
      normalizedMergeMode === 'replace_active' && hasDrawableElements
        ? []
        : [...f.elements],
  }));

  while (nextFrames.length < clampedCount) {
    nextFrames.push({
      id: `f-gyx-${now}-${nextFrames.length}-${Math.random().toString(36).slice(2, 5)}`,
      elements: [],
    });
  }

  // 3. Populate vector elements per frame
  let createdElementsCount = 0;
  let populatedFramesCount = 0;
  let firstPopulatedFrameIndex = -1;
  let lastTouchedLayerId = targetActiveLayerId;
  const plannedIndicesCreated = new Map<number, CanvasElement[]>();

  for (const pf of plannedFrames) {
    const idx = clamp(pf.normalizedIndex, 0, nextFrames.length - 1);
    const frameObj = nextFrames[idx];
    if (!frameObj || !Array.isArray(pf.elements) || pf.elements.length === 0) continue;

    let addedInFrame = 0;
    const frameNewElements: CanvasElement[] = [];

    for (const pe of pf.elements) {
      const layerId = resolveLayerId(pe.layerName);
      lastTouchedLayerId = layerId;

      const rawType = String(pe.type || 'path').trim().toLowerCase();
      const elType: CanvasElement['type'] =
        rawType === 'circle' ||
        rawType === 'rect' ||
        rawType === 'line' ||
        rawType === 'star' ||
        rawType === 'lasso-fill'
          ? rawType
          : 'path';

      const cx = clamp(Number(pe.x) || w / 2, 20, w - 20);
      const cy = clamp(Number(pe.y) || h / 2, 20, h - 20);

      let cleanPoints: Point[] | undefined = Array.isArray(pe.points)
        ? pe.points
            .filter((p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)))
            .map((p) => ({
              x: clamp(Number(p.x), 0, w),
              y: clamp(Number(p.y), 0, h),
            }))
        : undefined;

      // Fallback & auto-repair if the AI omitted points or created degenerate geometry
      if ((elType === 'path' || elType === 'lasso-fill') && (!cleanPoints || cleanPoints.length < 2)) {
        if (pe.endX !== undefined && pe.endY !== undefined) {
          cleanPoints = [
            { x: cx, y: cy },
            {
              x: clamp(Number(pe.endX) || cx + 40, -w * 0.25, w * 1.25),
              y: clamp(Number(pe.endY) || cy, -h * 0.25, h * 1.25),
            },
          ];
        } else {
          const rx = clamp(Number(pe.radius) || (Number(pe.width) ? Number(pe.width) / 2 : 28), 6, w * 0.45);
          const ry = clamp(Number(pe.radius) || (Number(pe.height) ? Number(pe.height) / 2 : 28), 6, h * 0.45);
          cleanPoints = makeEllipsePoints(cx, cy, rx, ry, 12);
        }
      }

      if (elType === 'lasso-fill' && cleanPoints && cleanPoints.length === 2) {
        const p0 = cleanPoints[0];
        const p1 = cleanPoints[1];
        const dx = Math.abs(p1.x - p0.x) < 4 ? 16 : 0;
        const dy = Math.abs(p1.y - p0.y) < 4 ? 16 : 0;
        cleanPoints = [
          p0,
          { x: p1.x + dx, y: p0.y },
          { x: p1.x + dx, y: p1.y + dy },
          { x: p0.x, y: p1.y + dy },
        ];
      }

      const subLayer: ArtSubLayer =
        pe.subLayer === 'color-art' ? 'color-art' : 'line-art';

      let fill = safeColor(
        pe.fill,
        elType === 'path' || elType === 'line' ? 'transparent' : '#e2e8f0'
      );
      let stroke = safeColor(
        pe.stroke,
        elType === 'lasso-fill' ? 'transparent' : '#111827'
      );
      let strokeWidth = clamp(Number(pe.strokeWidth) || 0, 0, 56);

      // Guarantee visibility & resolution-aware stroke thickness
      if (elType === 'path' || elType === 'line') {
        if (stroke === 'transparent') {
          stroke = fill !== 'transparent' ? fill : '#111827';
        }
        const minLineW = settings.autoRepairGeometry ? minStrokeReadable : 2;
        if (strokeWidth < minLineW) strokeWidth = Math.max(4, minLineW);
        if (elType === 'path') fill = 'transparent';
      } else if (elType === 'lasso-fill') {
        if (fill === 'transparent') {
          fill = stroke !== 'transparent' ? stroke : '#cbd5e1';
        }
      } else {
        if (fill === 'transparent' && strokeWidth <= 0) {
          strokeWidth = Math.max(3, minStrokeReadable);
        }
        if (strokeWidth > 0 && stroke === 'transparent') {
          stroke = '#111827';
        }
        if (fill === 'transparent' && stroke === 'transparent') {
          fill = '#cbd5e1';
        }
      }

      const derivedWidth =
        pe.width !== undefined
          ? clamp(Number(pe.width) || 40, 4, w * 1.5)
          : elType === 'rect'
          ? 64
          : undefined;
      const derivedHeight =
        pe.height !== undefined
          ? clamp(Number(pe.height) || 40, 4, h * 1.5)
          : elType === 'rect'
          ? 64
          : undefined;

      const derivedRadius =
        elType === 'circle' || elType === 'star'
          ? clamp(
              Number(pe.radius) ||
                (derivedWidth && derivedHeight
                  ? (derivedWidth + derivedHeight) / 4
                  : 32),
              4,
              Math.max(w, h)
            )
          : pe.radius !== undefined
          ? clamp(Number(pe.radius) || 24, 4, Math.max(w, h))
          : undefined;

      const derivedEndX =
        elType === 'line'
          ? clamp(
              pe.endX !== undefined ? Number(pe.endX) : cx + (derivedWidth ?? 80),
              -w * 0.25,
              w * 1.25
            )
          : pe.endX !== undefined
          ? clamp(Number(pe.endX) || cx, -w * 0.25, w * 1.25)
          : undefined;

      const derivedEndY =
        elType === 'line'
          ? clamp(
              pe.endY !== undefined ? Number(pe.endY) : cy + (derivedHeight ?? 0),
              -h * 0.25,
              h * 1.25
            )
          : pe.endY !== undefined
          ? clamp(Number(pe.endY) || cy, -h * 0.25, h * 1.25)
          : undefined;

      const preferredBrush =
        settings.artStyle === 'sketch'
          ? 'pencil'
          : settings.artStyle === 'vector_geo'
          ? 'monoline'
          : settings.artStyle === 'ink_sakuga'
          ? 'gpen'
          : pe.brushStyle || 'gpen';

      const element: CanvasElement = {
        id: `gyx-el-${now}-${idx}-${createdElementsCount}-${Math.random().toString(36).slice(2, 5)}`,
        layerId,
        type: elType,
        x: cx,
        y: cy,
        width: derivedWidth,
        height: derivedHeight,
        endX: derivedEndX,
        endY: derivedEndY,
        radius: derivedRadius,
        points: cleanPoints,
        fill,
        stroke,
        strokeWidth,
        opacity: clamp(pe.opacity !== undefined ? Number(pe.opacity) : 1, 0.08, 1),
        brushStyle: pe.brushStyle || preferredBrush,
        subLayer,
      };

      frameObj.elements.push(element);
      frameNewElements.push(element);
      createdElementsCount++;
      addedInFrame++;
    }

    if (addedInFrame > 0) {
      plannedIndicesCreated.set(idx, frameNewElements);
      populatedFramesCount++;
      if (firstPopulatedFrameIndex === -1) {
        firstPopulatedFrameIndex = idx;
      }
    }
  }

  // 3b. Auto-fill skipped/missing intermediate frames within the requested span using motionCurve
  if (settings.autoRepairGeometry && plannedIndicesCreated.size >= 1) {
    const sortedKeys = Array.from(plannedIndicesCreated.keys()).sort((a, b) => a - b);
    const spanEnd =
      typeof settings.targetFrameCount === 'number'
        ? clamp(frameStartShift + settings.targetFrameCount - 1, 0, nextFrames.length - 1)
        : sortedKeys[sortedKeys.length - 1];
    const spanStart = sortedKeys[0];

    for (let fIdx = spanStart; fIdx <= spanEnd; fIdx++) {
      if (plannedIndicesCreated.has(fIdx)) continue;
      // Find nearest prev and next planned keyframe
      let prevKey = sortedKeys[0];
      let nextKey = sortedKeys[sortedKeys.length - 1];
      for (const k of sortedKeys) {
        if (k < fIdx) prevKey = k;
        if (k > fIdx) {
          nextKey = k;
          break;
        }
      }
      const prevEls = plannedIndicesCreated.get(prevKey) || [];
      const nextEls = plannedIndicesCreated.get(nextKey) || prevEls;
      if (prevEls.length === 0) continue;

      const rawT = nextKey > prevKey ? (fIdx - prevKey) / (nextKey - prevKey) : 0;
      const easedT = computeCurveProgress(rawT, settings.motionCurve);

      const tweened = prevEls.map((elA, idxEl) =>
        interpolateElement(elA, nextEls[idxEl], easedT)
      );
      nextFrames[fIdx].elements.push(...tweened);
      plannedIndicesCreated.set(fIdx, tweened);
      createdElementsCount += tweened.length;
      populatedFramesCount++;
    }
  }

  // 3c. Auto-centering & canvas frame-fitting: Keep all generated animation frames strictly centered at (w/2, h/2)
  if (plannedIndicesCreated.size > 0) {
    let globalMinX = Infinity;
    let globalMaxX = -Infinity;
    let globalMinY = Infinity;
    let globalMaxY = -Infinity;
    let totalSamples = 0;

    for (const els of plannedIndicesCreated.values()) {
      for (const el of els) {
        if (Array.isArray(el.points) && el.points.length > 0) {
          for (const pt of el.points) {
            if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
              if (pt.x < globalMinX) globalMinX = pt.x;
              if (pt.x > globalMaxX) globalMaxX = pt.x;
              if (pt.y < globalMinY) globalMinY = pt.y;
              if (pt.y > globalMaxY) globalMaxY = pt.y;
              totalSamples++;
            }
          }
        } else if (el.type === 'circle' || el.type === 'star') {
          const r = Math.max(4, el.radius || 20);
          globalMinX = Math.min(globalMinX, el.x - r);
          globalMaxX = Math.max(globalMaxX, el.x + r);
          globalMinY = Math.min(globalMinY, el.y - r);
          globalMaxY = Math.max(globalMaxY, el.y + r);
          totalSamples++;
        } else if (el.type === 'rect' || el.type === 'bitmap') {
          const bw = el.width || 50;
          const bh = el.height || 50;
          globalMinX = Math.min(globalMinX, el.x);
          globalMaxX = Math.max(globalMaxX, el.x + bw);
          globalMinY = Math.min(globalMinY, el.y);
          globalMaxY = Math.max(globalMaxY, el.y + bh);
          totalSamples++;
        } else if (el.type === 'line') {
          const ex = el.endX ?? el.x;
          const ey = el.endY ?? el.y;
          globalMinX = Math.min(globalMinX, el.x, ex);
          globalMaxX = Math.max(globalMaxX, el.x, ex);
          globalMinY = Math.min(globalMinY, el.y, ey);
          globalMaxY = Math.max(globalMaxY, el.y, ey);
          totalSamples++;
        } else {
          globalMinX = Math.min(globalMinX, el.x);
          globalMaxX = Math.max(globalMaxX, el.x + 20);
          globalMinY = Math.min(globalMinY, el.y);
          globalMaxY = Math.max(globalMaxY, el.y + 20);
          totalSamples++;
        }
      }
    }

    if (
      totalSamples > 0 &&
      Number.isFinite(globalMinX) &&
      Number.isFinite(globalMaxX) &&
      globalMaxX > globalMinX
    ) {
      const animCenterX = (globalMinX + globalMaxX) / 2;
      const animCenterY = (globalMinY + globalMaxY) / 2;
      const targetCenterX = w / 2;
      const targetCenterY = h / 2;

      const animSpanW = globalMaxX - globalMinX;
      const animSpanH = globalMaxY - globalMinY;
      const maxAllowedW = w * 0.82;
      const maxAllowedH = h * 0.82;

      const scaleFit = Math.min(
        1,
        animSpanW > maxAllowedW ? maxAllowedW / animSpanW : 1,
        animSpanH > maxAllowedH ? maxAllowedH / animSpanH : 1
      );

      const shiftX = targetCenterX - animCenterX * scaleFit;
      const shiftY = targetCenterY - animCenterY * scaleFit;

      for (const els of plannedIndicesCreated.values()) {
        for (const el of els) {
          el.x = Math.round(el.x * scaleFit + shiftX);
          el.y = Math.round(el.y * scaleFit + shiftY);
          if (el.endX !== undefined) {
            el.endX = Math.round(el.endX * scaleFit + shiftX);
          }
          if (el.endY !== undefined) {
            el.endY = Math.round(el.endY * scaleFit + shiftY);
          }
          if (el.width !== undefined) {
            el.width = Math.round(el.width * scaleFit);
          }
          if (el.height !== undefined) {
            el.height = Math.round(el.height * scaleFit);
          }
          if (el.radius !== undefined) {
            el.radius = Math.round(el.radius * scaleFit);
          }
          if (Array.isArray(el.points)) {
            for (const pt of el.points) {
              pt.x = Math.round(pt.x * scaleFit + shiftX);
              pt.y = Math.round(pt.y * scaleFit + shiftY);
            }
          }
        }
      }
    }
  }

  // 4. Camera keyframes
  let nextCameraKeyframes = project.cameraKeyframes ? [...project.cameraKeyframes] : [];
  let createdCameraKeysCount = 0;
  if (
    settings.includeCamera !== 'no' &&
    Array.isArray(plan.cameraKeyframes) &&
    plan.cameraKeyframes.length > 0
  ) {
    const camIndices = plan.cameraKeyframes.map((k) => Math.round(Number(k.frameIndex) || 0));
    const camHasZero = camIndices.some((i) => i === 0);
    const camMin = Math.min(...camIndices);
    const camOffset = !camHasZero && camMin >= 1 && frameIndexOffset === 1 ? 1 : 0;

    const keyMap = new Map<number, CameraKeyframe>();
    for (const k of nextCameraKeyframes) {
      keyMap.set(k.frameIndex, k);
    }
    for (const ck of plan.cameraKeyframes) {
      const fIdx = clamp(
        Math.round(Number(ck.frameIndex) || 0) - camOffset + frameStartShift,
        0,
        nextFrames.length - 1
      );
      keyMap.set(fIdx, {
        frameIndex: fIdx,
        x: clamp(Number(ck.x) || 0, -w * 0.5, w * 0.5),
        y: clamp(Number(ck.y) || 0, -h * 0.5, h * 0.5),
        zoom: clamp(Number(ck.zoom) || 1, 0.4, 3.2),
        rotation: clamp(Number(ck.rotation) || 0, -45, 45),
        shake: clamp(Number(ck.shake) || 0, 0, 30),
      });
      createdCameraKeysCount++;
    }
    nextCameraKeyframes = Array.from(keyMap.values()).sort(
      (a, b) => a.frameIndex - b.frameIndex
    );
  }

  // 5. Compositor Nodes
  const nextNodes: CompositorNode[] = project.compositorNodes
    ? [...project.compositorNodes]
    : [];
  let createdNodesCount = 0;
  if (
    settings.includeFx !== 'no' &&
    Array.isArray(plan.compositorNodes) &&
    plan.compositorNodes.length > 0
  ) {
    for (const pn of plan.compositorNodes) {
      const kind = VALID_NODES.includes(pn.kind as CompositorNodeKind)
        ? (pn.kind as CompositorNodeKind)
        : 'glow';
      const nodeLayerId = resolveLayerId(pn.targetLayerName);
      nextNodes.push({
        id: `gyx-node-${now}-${createdNodesCount}-${Math.random().toString(36).slice(2, 5)}`,
        kind,
        name: String(pn.name || `Gyx ${kind}`).slice(0, 32),
        targetLayerId: nodeLayerId,
        enabled: true,
        x: 90 + ((nextNodes.length) % 3) * 185,
        y: 80 + Math.floor(nextNodes.length / 3) * 120,
        color: pn.color ? safeColor(pn.color, '#fef08a') : undefined,
        radius: clamp(Number(pn.radius) || 14, 2, 48),
        intensity: clamp(Number(pn.intensity) || 0.65, 0.1, 1.5),
      });
      createdNodesCount++;
    }
  }

  const nextFps =
    typeof settings.targetFps === 'number'
      ? clamp(Math.round(settings.targetFps), 4, 60)
      : typeof plan.recommendedFps === 'number' && Number.isFinite(plan.recommendedFps)
      ? clamp(Math.round(plan.recommendedFps), 4, 60)
      : project.fps;

  const nextPaperColor =
    typeof plan.recommendedPaperColor === 'string' &&
    /^#[0-9a-fA-F]{6}$/.test(plan.recommendedPaperColor.trim())
      ? plan.recommendedPaperColor.trim()
      : project.paperColor;

  const centeredLayers = nextLayers.map((l) => ({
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
    fps: nextFps,
    paperColor: nextPaperColor,
    layers: centeredLayers,
    frames: nextFrames,
    cameraEnabled:
      settings.includeCamera === 'no'
        ? false
        : typeof plan.enableCamera === 'boolean'
        ? plan.enableCamera
        : nextCameraKeyframes.length > 0
        ? true
        : false,
    cameraKeyframes: settings.includeCamera === 'no' ? [] : nextCameraKeyframes,
    compositorNodes: nextNodes,
    updatedAt: now,
  };

  return {
    nextProject,
    createdFramesCount: populatedFramesCount || plannedFrames.length,
    createdElementsCount,
    createdNodesCount,
    createdCameraKeysCount,
    targetActiveLayerId: lastTouchedLayerId || targetActiveLayerId,
    firstPopulatedFrameIndex: firstPopulatedFrameIndex >= 0 ? firstPopulatedFrameIndex : 0,
    normalizedMergeMode,
  };
}
