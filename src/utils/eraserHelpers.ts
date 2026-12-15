import { ArtSubLayer, CanvasElement, LayerMeta, Point } from '../types/animation';

export type EffectiveSubLayer = ArtSubLayer | 'all';

/**
 * Determines which sub-layer(s) an eraser should affect based on the active layer's
 * sub-layer visibility toggles. When both Line Art and Color Art are visible,
 * erasers affect both ('all') so erasing never snaps back after pointer release.
 */
export function resolveEraserSubLayer(
  layer?: Pick<LayerMeta, 'lineArtVisible' | 'colorArtVisible'> | null
): EffectiveSubLayer {
  const showLine = layer?.lineArtVisible !== false;
  const showColor = layer?.colorArtVisible !== false;
  if (showLine && showColor) return 'all';
  if (showColor && !showLine) return 'color-art';
  if (showLine && !showColor) return 'line-art';
  return 'all';
}

/**
 * Resolves the effective sub-layer target for an existing or incoming element.
 * Whole-layer erasers/masks without an explicit sub-layer apply to 'all' visible sub-layers.
 */
export function resolveElementEffectiveSubLayer(
  el: Pick<CanvasElement, 'subLayer' | 'isEraser' | 'type'>
): EffectiveSubLayer {
  if (el.subLayer === 'all') return 'all';
  if (el.subLayer === 'color-art') return 'color-art';
  if (el.subLayer === 'line-art') return 'line-art';
  if (el.isEraser || el.type === 'erase-mask') return 'all';
  return 'line-art';
}

/**
 * Computes single-tap dot radius. Erasers always erase at full brush diameter
 * regardless of the pen's start taper setting.
 */
export function computeSingleTapStrokeRadius(
  strokeWidth: number,
  taperStart: number,
  isEraser: boolean
): number {
  if (isEraser) {
    return Math.max(0.8, strokeWidth / 2);
  }
  return Math.max(0.8, (strokeWidth * Math.max(0.2, taperStart)) / 2);
}

/**
 * Returns true if a polyline has virtually zero spatial travel and should be
 * stamped as a circular dot to guarantee round-cap coverage across browsers.
 */
export function isZeroLengthPathStroke(points: Point[], minDistance = 0.5): boolean {
  if (points.length === 0) return true;
  if (points.length === 1) return true;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    if (total >= minDistance) return false;
  }
  return total < minDistance;
}

/**
 * Returns true if the layer element list requires isolated Color-Art / Line-Art
 * sub-buffer compositing (because at least one visible element targets 'color-art').
 */
export function needsIsolatedSubLayerCompositing(elements: Pick<CanvasElement, 'subLayer'>[]): boolean {
  for (let i = 0; i < elements.length; i++) {
    if (elements[i].subLayer === 'color-art') return true;
  }
  return false;
}

/**
 * Filters a layer's elements in exact chronological order according to sub-layer visibility.
 */
export function filterLayerElementsBySubLayerVisibility<
  T extends Pick<CanvasElement, 'layerId' | 'subLayer' | 'isEraser' | 'type'>,
>(
  layer: Pick<LayerMeta, 'id' | 'lineArtVisible' | 'colorArtVisible'>,
  elements: T[]
): T[] {
  const showLine = layer.lineArtVisible !== false;
  const showColor = layer.colorArtVisible !== false;
  if (!showLine && !showColor) return [];

  return elements.filter((el) => {
    if (el.layerId !== layer.id) return false;
    const eff = resolveElementEffectiveSubLayer(el);
    if (eff === 'all') return showLine || showColor;
    if (eff === 'color-art') return showColor;
    return showLine;
  });
}

/**
 * Resolves canvas compositing mode for alpha-locked drawing operations so that
 * erasers stay in 'destination-out' and paint strokes preserve 'source-atop'
 * without being reset to 'source-over'.
 */
export function resolveAlphaLockDrawParams(
  el: Pick<CanvasElement, 'isEraser' | 'type'>,
  alphaLockEnabled: boolean
): {
  compositeOperation: GlobalCompositeOperation;
  preserveComposite: boolean;
} {
  if (el.isEraser || el.type === 'erase-mask') {
    return {
      compositeOperation: 'destination-out',
      preserveComposite: false,
    };
  }
  if (alphaLockEnabled) {
    return {
      compositeOperation: 'source-atop',
      preserveComposite: true,
    };
  }
  return {
    compositeOperation: 'source-over',
    preserveComposite: false,
  };
}
