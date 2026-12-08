import { CanvasElement, MaterialCategory, MaterialItem, Project } from '../types/animation';
import { registerBitmapCanvas } from './canvasRenderer';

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

export function inferCategoryFromLayerName(layerName: string): MaterialCategory {
  const lower = (layerName || '').toLowerCase().trim();
  if (lower.includes('boca') || lower.includes('mouth') || lower.includes('lip')) return 'Bocas';
  if (lower.includes('ojo') || lower.includes('eye') || lower.includes('pupil') || lower.includes('mirad')) return 'Ojos';
  if (lower.includes('cara') || lower.includes('face') || lower.includes('head') || lower.includes('cabeza')) return 'Caras';
  if (lower.includes('cuerpo') || lower.includes('body') || lower.includes('torso') || lower.includes('pierna') || lower.includes('brazo')) return 'Cuerpos';
  return 'Otros';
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

  const layerEls = frame.elements.filter((e) => e.layerId === layerId);
  if (layerEls.length === 0) return defaultResult;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const elementIds: string[] = [];
  let matchedMaterial: MaterialItem | undefined;

  for (const el of layerEls) {
    elementIds.push(el.id);

    // Check if this element is directly from a material
    if (!matchedMaterial && el.dataUrl) {
      matchedMaterial = materials.find((m) => m.dataUrl === el.dataUrl);
    }

    if (el.type === 'circle' || el.type === 'star') {
      const r = Math.max(4, el.radius || 20);
      minX = Math.min(minX, el.x - r);
      maxX = Math.max(maxX, el.x + r);
      minY = Math.min(minY, el.y - r);
      maxY = Math.max(maxY, el.y + r);
    } else if (el.type === 'rect' || el.type === 'bitmap') {
      const w = el.width || 50;
      const h = el.height || 50;
      minX = Math.min(minX, el.x);
      maxX = Math.max(maxX, el.x + w);
      minY = Math.min(minY, el.y);
      maxY = Math.max(maxY, el.y + h);
    } else if (el.type === 'line') {
      minX = Math.min(minX, el.x, el.endX ?? el.x);
      maxX = Math.max(maxX, el.x, el.endX ?? el.x);
      minY = Math.min(minY, el.y, el.endY ?? el.y);
      maxY = Math.max(maxY, el.y, el.endY ?? el.y);
    } else if (Array.isArray(el.points) && el.points.length > 0) {
      for (const p of el.points) {
        if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          minY = Math.min(minY, p.y);
          maxY = Math.max(maxY, p.y);
        }
      }
    } else {
      minX = Math.min(minX, el.x);
      maxX = Math.max(maxX, el.x + 20);
      minY = Math.min(minY, el.y);
      maxY = Math.max(maxY, el.y + 20);
    }
  }

  const validBounds = Number.isFinite(minX) && Number.isFinite(maxX) && maxX >= minX;
  const bX = validBounds ? Math.max(0, Math.floor(minX)) : Math.round(project.width * 0.35);
  const bY = validBounds ? Math.max(0, Math.floor(minY)) : Math.round(project.height * 0.35);
  const bW = validBounds ? Math.max(8, Math.ceil(maxX - minX)) : Math.round(project.width * 0.3);
  const bH = validBounds ? Math.max(8, Math.ceil(maxY - minY)) : Math.round(project.height * 0.3);

  const inferredCategory = matchedMaterial
    ? matchedMaterial.category
    : inferCategoryFromLayerName(layerName);

  return {
    layerId,
    layerName,
    frameIndex: safeFrameIdx,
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
}

/**
 * Replaces the detected material on a layer across specified frame(s).
 * Retains exact center coordinates (cx, cy) and scales to match existing size proportion.
 */
export function replaceLayerMaterial({
  project,
  targetFrameIndices,
  layerId,
  newMaterial,
  targetElementIds,
  preserveBoundsScale = true,
}: ReplaceMaterialOptions): {
  nextProject: Project;
  replacedFramesCount: number;
  newElementId: string;
} {
  const targetFrames = new Set(targetFrameIndices);
  let replacedFramesCount = 0;
  let lastNewElementId = '';

  const nextFrames = project.frames.map((frame, fIdx) => {
    if (!targetFrames.has(fIdx)) return frame;

    const layerEls = frame.elements.filter((e) => e.layerId === layerId);
    let elementsToRemove = new Set<string>();

    let cx = Math.round(project.width / 2);
    let cy = Math.round(project.height / 2);
    let targetW = newMaterial.width;
    let targetH = newMaterial.height;

    if (layerEls.length > 0) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      const elsToMeasure = targetElementIds && targetElementIds.length > 0
        ? layerEls.filter((e) => targetElementIds.includes(e.id))
        : layerEls;

      const activeGroup = elsToMeasure.length > 0 ? elsToMeasure : layerEls;

      for (const el of activeGroup) {
        elementsToRemove.add(el.id);
        if (el.type === 'circle' || el.type === 'star') {
          const r = Math.max(4, el.radius || 20);
          minX = Math.min(minX, el.x - r);
          maxX = Math.max(maxX, el.x + r);
          minY = Math.min(minY, el.y - r);
          maxY = Math.max(maxY, el.y + r);
        } else if (el.type === 'rect' || el.type === 'bitmap') {
          const w = el.width || 50;
          const h = el.height || 50;
          minX = Math.min(minX, el.x);
          maxX = Math.max(maxX, el.x + w);
          minY = Math.min(minY, el.y);
          maxY = Math.max(maxY, el.y + h);
        } else if (el.type === 'line') {
          minX = Math.min(minX, el.x, el.endX ?? el.x);
          maxX = Math.max(maxX, el.x, el.endX ?? el.x);
          minY = Math.min(minY, el.y, el.endY ?? el.y);
          maxY = Math.max(maxY, el.y, el.endY ?? el.y);
        } else if (Array.isArray(el.points) && el.points.length > 0) {
          for (const p of el.points) {
            if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
              minX = Math.min(minX, p.x);
              maxX = Math.max(maxX, p.x);
              minY = Math.min(minY, p.y);
              maxY = Math.max(maxY, p.y);
            }
          }
        }
      }

      if (Number.isFinite(minX) && Number.isFinite(maxX) && maxX >= minX) {
        const curW = Math.max(8, maxX - minX);
        const curH = Math.max(8, maxY - minY);
        cx = Math.round((minX + maxX) / 2);
        cy = Math.round((minY + maxY) / 2);

        if (preserveBoundsScale) {
          // Proportionally fit new material into current bounds or maintain aspect ratio
          const scaleFit = Math.min(curW / Math.max(1, newMaterial.width), curH / Math.max(1, newMaterial.height));
          // If scaleFit is reasonable, use it; otherwise maintain curW
          const finalScale = scaleFit > 0.05 && scaleFit < 20 ? scaleFit : 1;
          targetW = Math.max(12, Math.round(newMaterial.width * finalScale));
          targetH = Math.max(12, Math.round(newMaterial.height * finalScale));
        }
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
      opacity: 1,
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
