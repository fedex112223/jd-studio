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

export function applyGyxDirectionToProject(
  project: Project,
  plan: GyxDirectionPlan,
  fallbackLayerId: string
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
  const normalizedMergeMode = normalizeGyxMergeMode(plan.mergeMode);

  // 1. Ensure layers (and ensure any layer Gyx touches is visible!)
  const nextLayers: LayerMeta[] = project.layers.map((l) => ({ ...l }));
  const layerMapByName = new Map<string, LayerMeta>();
  for (const l of nextLayers) {
    layerMapByName.set(l.name.toLowerCase(), l);
  }

  let targetActiveLayerId = fallbackLayerId || nextLayers[0]?.id || 'layer-1';
  if (Array.isArray(plan.layersToEnsure)) {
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
        };
        nextLayers.push(newLayer);
        layerMapByName.set(cleanName.toLowerCase(), newLayer);
        targetActiveLayerId = newLayer.id;
      }
    }
  }

  const resolveLayerId = (name?: string): string => {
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

  // 2. Normalize frameIndex (detect 1-based indexing if 0 is absent)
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
      normalizedIndex: Math.max(0, rawIdx),
    };
  });

  const maxPlannedIdx = plannedFrames.reduce(
    (acc, f) => Math.max(acc, f.normalizedIndex),
    0
  );
  const desiredCount = Math.max(
    project.frames.length,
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

  for (const pf of plannedFrames) {
    const idx = clamp(pf.normalizedIndex, 0, nextFrames.length - 1);
    const frameObj = nextFrames[idx];
    if (!frameObj || !Array.isArray(pf.elements) || pf.elements.length === 0) continue;

    let addedInFrame = 0;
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

      const cx = clamp(Number(pe.x) || w / 2, -w * 0.25, w * 1.25);
      const cy = clamp(Number(pe.y) || h / 2, -h * 0.25, h * 1.25);

      let cleanPoints: Point[] | undefined = Array.isArray(pe.points)
        ? pe.points
            .filter((p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)))
            .map((p) => ({
              x: clamp(Number(p.x), -w * 0.25, w * 1.25),
              y: clamp(Number(p.y), -h * 0.25, h * 1.25),
            }))
        : undefined;

      // Fallback if the AI omitted points on a path or lasso-fill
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
        cleanPoints = [
          p0,
          { x: p1.x, y: p0.y },
          p1,
          { x: p0.x, y: p1.y },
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
      let strokeWidth = clamp(Number(pe.strokeWidth) || 0, 0, 48);

      // Guarantee visibility so nothing renders blank
      if (elType === 'path' || elType === 'line') {
        if (stroke === 'transparent') {
          stroke = fill !== 'transparent' ? fill : '#111827';
        }
        if (strokeWidth <= 0) strokeWidth = 4;
        if (elType === 'path') fill = 'transparent';
      } else if (elType === 'lasso-fill') {
        if (fill === 'transparent') {
          fill = stroke !== 'transparent' ? stroke : '#cbd5e1';
        }
      } else {
        if (fill === 'transparent' && strokeWidth <= 0) {
          strokeWidth = 3;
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
        brushStyle: pe.brushStyle || 'gpen',
        subLayer,
      };

      frameObj.elements.push(element);
      createdElementsCount++;
      addedInFrame++;
    }

    if (addedInFrame > 0) {
      populatedFramesCount++;
      if (firstPopulatedFrameIndex === -1) {
        firstPopulatedFrameIndex = idx;
      }
    }
  }

  // 4. Camera keyframes
  let nextCameraKeyframes = project.cameraKeyframes ? [...project.cameraKeyframes] : [];
  let createdCameraKeysCount = 0;
  if (Array.isArray(plan.cameraKeyframes) && plan.cameraKeyframes.length > 0) {
    const camIndices = plan.cameraKeyframes.map((k) => Math.round(Number(k.frameIndex) || 0));
    const camHasZero = camIndices.some((i) => i === 0);
    const camMin = Math.min(...camIndices);
    const camOffset = !camHasZero && camMin >= 1 && frameIndexOffset === 1 ? 1 : 0;

    const keyMap = new Map<number, CameraKeyframe>();
    for (const k of nextCameraKeyframes) {
      keyMap.set(k.frameIndex, k);
    }
    for (const ck of plan.cameraKeyframes) {
      const fIdx = clamp(Math.round(Number(ck.frameIndex) || 0) - camOffset, 0, nextFrames.length - 1);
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
  if (Array.isArray(plan.compositorNodes) && plan.compositorNodes.length > 0) {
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
    typeof plan.recommendedFps === 'number' && Number.isFinite(plan.recommendedFps)
      ? clamp(Math.round(plan.recommendedFps), 4, 60)
      : project.fps;

  const nextPaperColor =
    typeof plan.recommendedPaperColor === 'string' &&
    /^#[0-9a-fA-F]{6}$/.test(plan.recommendedPaperColor.trim())
      ? plan.recommendedPaperColor.trim()
      : project.paperColor;

  const nextProject: Project = {
    ...project,
    fps: nextFps,
    paperColor: nextPaperColor,
    layers: nextLayers,
    frames: nextFrames,
    cameraEnabled:
      typeof plan.enableCamera === 'boolean'
        ? plan.enableCamera
        : nextCameraKeyframes.length > 0
        ? true
        : project.cameraEnabled,
    cameraKeyframes: nextCameraKeyframes,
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
