import { CanvasElement, MaterialCategory, MaterialItem, Project } from '../types/animation';

export interface DetectedLayerMaterial {
  layerId: string;
  layerName: string;
  frameIndex: number;
  hasArtwork: boolean;
  matchedMaterial?: MaterialItem;
  inferredCategory: MaterialCategory;
  bounds: {
    x: number;
    y: number;
    width: number;
    height: number;
    cx: number;
    cy: number;
  };
  elementIds: string[];
  previewDataUrl?: string;
}

export interface ElementBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

export function inferCategoryFromLayerName(layerName: string): MaterialCategory {
  const lower = (layerName || '').toLowerCase().trim();
  if (lower.includes('boca') || lower.includes('mouth') || lower.includes('lip')) return 'Bocas';
  if (lower.includes('ojo') || lower.includes('eye') || lower.includes('pupil') || lower.includes('mirad')) return 'Ojos';
  if (lower.includes('cara') || lower.includes('face') || lower.includes('head') || lower.includes('cabeza')) return 'Caras';
  if (lower.includes('cuerpo') || lower.includes('body') || lower.includes('torso') || lower.includes('pierna') || lower.includes('brazo')) return 'Cuerpos';
  return 'Otros';
}

/**
 * Computes accurate visible bounding box for a group of canvas elements,
 * including fills, bitmaps, rects, shapes, lines, and strokes with strokeWidth padding.
 */
export function computeElementsBounds(elements: CanvasElement[]): ElementBounds | null {
  if (!elements || elements.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of elements) {
    if (el.type === 'circle' || el.type === 'star') {
      const r = Math.max(4, el.radius || 20);
      minX = Math.min(minX, el.x - r);
      maxX = Math.max(maxX, el.x + r);
      minY = Math.min(minY, el.y - r);
      maxY = Math.max(maxY, el.y + r);
    } else if (el.type === 'rect' || el.type === 'bitmap' || el.type === 'fill') {
      const w = Math.max(1, el.width ?? 50);
      const h = Math.max(1, el.height ?? 50);
      minX = Math.min(minX, el.x);
      maxX = Math.max(maxX, el.x + w);
      minY = Math.min(minY, el.y);
      maxY = Math.max(maxY, el.y + h);
    } else if (el.type === 'line') {
      const halfStroke = Math.max(0, (el.strokeWidth || 0) / 2);
      minX = Math.min(minX, el.x - halfStroke, (el.endX ?? el.x) - halfStroke);
      maxX = Math.max(maxX, el.x + halfStroke, (el.endX ?? el.x) + halfStroke);
      minY = Math.min(minY, el.y - halfStroke, (el.endY ?? el.y) - halfStroke);
      maxY = Math.max(maxY, el.y + halfStroke, (el.endY ?? el.y) + halfStroke);
    } else if (Array.isArray(el.points) && el.points.length > 0) {
      const halfStroke = Math.max(0, (el.strokeWidth || 0) / 2);
      for (const p of el.points) {
        if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
          minX = Math.min(minX, p.x - halfStroke);
          maxX = Math.max(maxX, p.x + halfStroke);
          minY = Math.min(minY, p.y - halfStroke);
          maxY = Math.max(maxY, p.y + halfStroke);
        }
      }
    } else if (Number.isFinite(el.x) && Number.isFinite(el.y)) {
      const w = Math.max(1, el.width ?? 20);
      const h = Math.max(1, el.height ?? 20);
      minX = Math.min(minX, el.x);
      maxX = Math.max(maxX, el.x + w);
      minY = Math.min(minY, el.y);
      maxY = Math.max(maxY, el.y + h);
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
    return null;
  }

  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    cx: Math.round((minX + maxX) / 2),
    cy: Math.round((minY + maxY) / 2),
  };
}

/**
 * Fits source dimensions strictly inside target bounds while preserving exact aspect ratio.
 * Never falls back to raw 1:1 scale when scale ratio is very small or very large.
 */
export function computeProportionalFitSize(
  sourceWidth: number,
  sourceHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  const srcW = Math.max(1, Number(sourceWidth) || 1);
  const srcH = Math.max(1, Number(sourceHeight) || 1);
  const boundW = Math.max(1, Number(maxWidth) || 1);
  const boundH = Math.max(1, Number(maxHeight) || 1);

  const scale = Math.min(boundW / srcW, boundH / srcH);
  return {
    width: Math.max(1, Math.round(srcW * scale)),
    height: Math.max(1, Math.round(srcH * scale)),
  };
}

/**
 * Computes replacement dimensions matching the reference visual span (max(refW, refH))
 * so sequential swaps across varying aspect ratios (e.g. closed smile <-> open mouth <-> tall expression)
 * never shrink progressively.
 */
export function computeSameScaleMatchSize(
  sourceWidth: number,
  sourceHeight: number,
  referenceSpan: number,
  maxCanvasWidth?: number,
  maxCanvasHeight?: number
): { width: number; height: number } {
  const srcW = Math.max(1, Number(sourceWidth) || 1);
  const srcH = Math.max(1, Number(sourceHeight) || 1);
  const refSpan = Math.max(1, Number(referenceSpan) || 1);
  const srcSpan = Math.max(srcW, srcH);

  let scale = refSpan / srcSpan;
  if (
    typeof maxCanvasWidth === 'number' &&
    maxCanvasWidth > 0 &&
    typeof maxCanvasHeight === 'number' &&
    maxCanvasHeight > 0
  ) {
    scale = Math.min(scale, maxCanvasWidth / srcW, maxCanvasHeight / srcH);
  }

  return {
    width: Math.max(1, Math.round(srcW * scale)),
    height: Math.max(1, Math.round(srcH * scale)),
  };
}

/**
 * Detects materials and artwork bounds on a specific layer and frame.
 */
export function detectLayerMaterial(
  project: Project,
  frameIndex: number,
  layerId: string,
  materials: MaterialItem[]
): DetectedLayerMaterial {
  const safeFrameIdx = Math.max(0, Math.min(project.frames.length - 1, frameIndex));
  const frame = project.frames[safeFrameIdx];
  const layer = project.layers.find((l) => l.id === layerId) || project.layers[0];
  const layerName = layer?.name || 'Capa';

  const defaultResult: DetectedLayerMaterial = {
    layerId: layer?.id || layerId,
    layerName,
    frameIndex: safeFrameIdx,
    hasArtwork: false,
    inferredCategory: inferCategoryFromLayerName(layerName),
    bounds: {
      x: Math.round(project.width * 0.35),
      y: Math.round(project.height * 0.35),
      width: Math.round(project.width * 0.3),
      height: Math.round(project.height * 0.3),
      cx: Math.round(project.width / 2),
      cy: Math.round(project.height / 2),
    },
    elementIds: [],
  };

  if (!frame) return defaultResult;

  let layerEls = frame.elements.filter((e) => e.layerId === layerId);
  let effectiveFrameIdx = safeFrameIdx;
  if (
    layerEls.length === 0 &&
    layer?.attachment?.enabled &&
    layer.attachment.holdFromRefFrame !== false
  ) {
    const refIdx = layer.attachment.refFrameIndex;
    const candidateIndices: number[] = [];
    if (refIdx >= 0 && refIdx < project.frames.length && refIdx !== safeFrameIdx) {
      candidateIndices.push(refIdx);
    }
    for (let i = Math.min(safeFrameIdx - 1, project.frames.length - 1); i >= 0; i--) {
      if (i !== refIdx) candidateIndices.push(i);
    }
    for (let i = Math.max(0, safeFrameIdx + 1); i < project.frames.length; i++) {
      if (i !== refIdx) candidateIndices.push(i);
    }
    for (const idx of candidateIndices) {
      const candidateEls = project.frames[idx]?.elements.filter((e) => e.layerId === layerId) || [];
      if (candidateEls.length > 0) {
        layerEls = candidateEls;
        effectiveFrameIdx = idx;
        break;
      }
    }
  }
  if (layerEls.length === 0) return defaultResult;

  const elementIds: string[] = [];
  let matchedMaterial: MaterialItem | undefined;

  for (const el of layerEls) {
    elementIds.push(el.id);

    // Check if this element is directly from a material
    if (!matchedMaterial && el.dataUrl) {
      matchedMaterial = materials.find((m) => m.dataUrl === el.dataUrl);
    }
  }

  const measured = computeElementsBounds(layerEls);
  const bX = measured ? Math.max(0, Math.floor(measured.minX)) : Math.round(project.width * 0.35);
  const bY = measured ? Math.max(0, Math.floor(measured.minY)) : Math.round(project.height * 0.35);
  const bW = measured ? Math.max(8, Math.ceil(measured.width)) : Math.round(project.width * 0.3);
  const bH = measured ? Math.max(8, Math.ceil(measured.height)) : Math.round(project.height * 0.3);

  const inferredCategory = matchedMaterial
    ? matchedMaterial.category
    : inferCategoryFromLayerName(layerName);

  return {
    layerId,
    layerName,
    frameIndex: effectiveFrameIdx,
    hasArtwork: true,
    matchedMaterial,
    inferredCategory,
    bounds: {
      x: bX,
      y: bY,
      width: bW,
      height: bH,
      cx: Math.round(bX + bW / 2),
      cy: Math.round(bY + bH / 2),
    },
    elementIds,
    previewDataUrl: matchedMaterial?.dataUrl,
  };
}

export interface ReplaceMaterialOptions {
  project: Project;
  targetFrameIndices: number[];
  layerId: string;
  newMaterial: MaterialItem;
  targetElementIds?: string[];
  preserveBoundsScale?: boolean;
  referenceFrameIndex?: number;
  actualSourceSize?: { width: number; height: number };
}

/**
 * Replaces the detected material on a layer across specified frame(s).
 * Retains exact center coordinates (cx, cy), scales strictly inside the existing
 * material bounds while keeping aspect ratio, and preserves full-resolution dataUrl.
 */
export function replaceLayerMaterial({
  project,
  targetFrameIndices,
  layerId,
  newMaterial,
  targetElementIds,
  preserveBoundsScale = true,
  referenceFrameIndex,
  actualSourceSize,
}: ReplaceMaterialOptions): {
  nextProject: Project;
  replacedFramesCount: number;
  newElementId: string;
} {
  const targetFrames = new Set(targetFrameIndices);
  let replacedFramesCount = 0;
  let lastNewElementId = '';

  const srcW = Math.max(1, Number(actualSourceSize?.width ?? newMaterial.width) || 1);
  const srcH = Math.max(1, Number(actualSourceSize?.height ?? newMaterial.height) || 1);

  const refIdx =
    typeof referenceFrameIndex === 'number' &&
    referenceFrameIndex >= 0 &&
    referenceFrameIndex < project.frames.length
      ? referenceFrameIndex
      : targetFrameIndices[0] ?? 0;
  const refFrame = project.frames[refIdx];
  const refLayerEls = refFrame ? refFrame.elements.filter((e) => e.layerId === layerId) : [];
  const refActiveGroup =
    targetElementIds && targetElementIds.length > 0
      ? refLayerEls.filter((e) => targetElementIds.includes(e.id))
      : refLayerEls;
  const resolvedRefGroup = refActiveGroup.length > 0 ? refActiveGroup : refLayerEls;
  const refBounds = computeElementsBounds(resolvedRefGroup);

  const resolveEffectiveRefSpan = (
    group: CanvasElement[],
    bounds: ElementBounds | null
  ): number | undefined => {
    if (!bounds) return undefined;
    const primary = group[0];
    if (
      primary &&
      typeof primary.materialRefSpan === 'number' &&
      primary.materialRefSpan > 0 &&
      typeof primary.materialLastFittedWidth === 'number' &&
      typeof primary.materialLastFittedHeight === 'number' &&
      Math.abs(bounds.width - primary.materialLastFittedWidth) <= 2 &&
      Math.abs(bounds.height - primary.materialLastFittedHeight) <= 2
    ) {
      return primary.materialRefSpan;
    }
    return Math.max(bounds.width, bounds.height);
  };

  const resolveEffectiveRefCenter = (
    group: CanvasElement[],
    bounds: ElementBounds | null
  ): { cx: number; cy: number } | undefined => {
    if (!bounds) return undefined;
    const primary = group[0];
    if (
      group.length === 1 &&
      primary &&
      typeof primary.materialRefCx === 'number' &&
      typeof primary.materialRefCy === 'number' &&
      typeof primary.materialLastFittedX === 'number' &&
      typeof primary.materialLastFittedY === 'number' &&
      typeof primary.materialLastFittedWidth === 'number' &&
      typeof primary.materialLastFittedHeight === 'number' &&
      Math.abs((primary.x ?? bounds.minX) - primary.materialLastFittedX) <= 2 &&
      Math.abs((primary.y ?? bounds.minY) - primary.materialLastFittedY) <= 2 &&
      Math.abs(bounds.width - primary.materialLastFittedWidth) <= 2 &&
      Math.abs(bounds.height - primary.materialLastFittedHeight) <= 2
    ) {
      return { cx: primary.materialRefCx, cy: primary.materialRefCy };
    }
    return { cx: bounds.cx, cy: bounds.cy };
  };

  const refFrameSpan = resolveEffectiveRefSpan(resolvedRefGroup, refBounds);
  const refFrameCenter = resolveEffectiveRefCenter(resolvedRefGroup, refBounds);
  const maxCanvasW = Math.max(48, project.width * 0.92);
  const maxCanvasH = Math.max(48, project.height * 0.92);

  const emptyCanvasMaxDim = Math.max(48, Math.min(project.width, project.height) * 0.45);
  const fallbackFit = computeProportionalFitSize(srcW, srcH, emptyCanvasMaxDim, emptyCanvasMaxDim);

  const nextFrames = project.frames.map((frame, fIdx) => {
    if (!targetFrames.has(fIdx)) return frame;

    const layerEls = frame.elements.filter((e) => e.layerId === layerId);
    const elementsToRemove = new Set<string>();

    let cx = Math.round(project.width / 2);
    let cy = Math.round(project.height / 2);
    let targetW = fallbackFit.width;
    let targetH = fallbackFit.height;
    let chosenRefSpan: number | undefined;
    let opacity = 1;

    if (layerEls.length > 0) {
      const elsToMeasure =
        targetElementIds && targetElementIds.length > 0
          ? layerEls.filter((e) => targetElementIds.includes(e.id))
          : layerEls;

      const activeGroup = elsToMeasure.length > 0 ? elsToMeasure : layerEls;
      for (const el of activeGroup) {
        elementsToRemove.add(el.id);
      }

      if (activeGroup.length === 1 && typeof activeGroup[0].opacity === 'number') {
        opacity = activeGroup[0].opacity;
      }

      const measuredDirect = computeElementsBounds(activeGroup);
      const measured = measuredDirect ?? refBounds;
      if (measured) {
        const directCenter = measuredDirect
          ? resolveEffectiveRefCenter(activeGroup, measuredDirect)
          : refFrameCenter;
        cx = directCenter?.cx ?? measured.cx;
        cy = directCenter?.cy ?? measured.cy;

        if (preserveBoundsScale) {
          const span =
            (measuredDirect
              ? resolveEffectiveRefSpan(activeGroup, measuredDirect)
              : refFrameSpan) ?? Math.max(measured.width, measured.height);
          chosenRefSpan = span;
          const fitted = computeSameScaleMatchSize(srcW, srcH, span, maxCanvasW, maxCanvasH);
          targetW = fitted.width;
          targetH = fitted.height;
        } else {
          targetW = fallbackFit.width;
          targetH = fallbackFit.height;
        }
      }
    } else if (refBounds) {
      cx = refFrameCenter?.cx ?? refBounds.cx;
      cy = refFrameCenter?.cy ?? refBounds.cy;
      if (preserveBoundsScale) {
        const span = refFrameSpan ?? Math.max(refBounds.width, refBounds.height);
        chosenRefSpan = span;
        const fitted = computeSameScaleMatchSize(srcW, srcH, span, maxCanvasW, maxCanvasH);
        targetW = fitted.width;
        targetH = fitted.height;
      }
    }

    const newX = Math.round(cx - targetW / 2);
    const newY = Math.round(cy - targetH / 2);

    const newElId = `mat-el-${Date.now()}-${fIdx}-${Math.random().toString(36).slice(2, 6)}`;
    lastNewElementId = newElId;

    const newElement: CanvasElement = {
      id: newElId,
      layerId,
      type: 'bitmap',
      x: newX,
      y: newY,
      width: targetW,
      height: targetH,
      dataUrl: newMaterial.dataUrl,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity,
      ...(typeof chosenRefSpan === 'number'
        ? {
            materialRefSpan: chosenRefSpan,
            materialRefCx: cx,
            materialRefCy: cy,
            materialLastFittedX: newX,
            materialLastFittedY: newY,
            materialLastFittedWidth: targetW,
            materialLastFittedHeight: targetH,
          }
        : {}),
    };

    // Keep other layer elements intact, only replace the target layer's old material elements
    const keptElements = frame.elements.filter((e) => !elementsToRemove.has(e.id));
    replacedFramesCount++;

    return {
      ...frame,
      elements: [...keptElements, newElement],
    };
  });

  return {
    nextProject: {
      ...project,
      frames: nextFrames,
      updatedAt: Date.now(),
    },
    replacedFramesCount,
    newElementId: lastNewElementId,
  };
}
