import { CanvasElement } from '../types/animation';

/**
 * Generic bounded Least-Recently-Used cache that triggers an eviction callback
 * whenever an entry is displaced or cleared so heavy GPU/canvas backing stores
 * can be explicitly released immediately instead of accumulating until GC.
 */
export class BoundedLruCache<K, V> {
  private readonly map = new Map<K, V>();
  private readonly maxEntries: number;
  private readonly onEvict?: (value: V, key: K) => void;

  constructor(maxEntries: number, onEvict?: (value: V, key: K) => void) {
    this.maxEntries = Math.max(1, Math.floor(maxEntries));
    this.onEvict = onEvict;
  }

  get size(): number {
    return this.map.size;
  }

  has(key: K): boolean {
    return this.map.has(key);
  }

  get(key: K): V | undefined {
    const val = this.map.get(key);
    if (val === undefined) return undefined;
    // Refresh recency
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }

  set(key: K, value: V): void {
    const existing = this.map.get(key);
    if (existing !== undefined) {
      this.map.delete(key);
      if (existing !== value && this.onEvict) {
        this.onEvict(existing, key);
      }
    }
    this.map.set(key, value);
    while (this.map.size > this.maxEntries) {
      const oldest = this.map.entries().next();
      if (oldest.done) break;
      const [oldKey, oldVal] = oldest.value;
      this.map.delete(oldKey);
      if (this.onEvict) {
        this.onEvict(oldVal, oldKey);
      }
    }
  }

  delete(key: K): boolean {
    const existing = this.map.get(key);
    if (existing === undefined) return false;
    this.map.delete(key);
    if (this.onEvict) {
      this.onEvict(existing, key);
    }
    return true;
  }

  clear(): number {
    const count = this.map.size;
    if (this.onEvict) {
      for (const [k, v] of this.map.entries()) {
        this.onEvict(v, k);
      }
    }
    this.map.clear();
    return count;
  }
}

/**
 * Computes a fast deterministic content signature for a layer's elements so that
 * frames sharing identical artwork (such as live rig capture or bone keyframes)
 * reuse a single cached raster/mesh instead of allocating hundreds of canvases.
 */
export function computeLayerContentSignature(
  baseKey: string,
  layerEls: CanvasElement[],
  isBitmapReady?: (url: string) => boolean,
  extraSig = ''
): string {
  const parts: string[] = [baseKey, String(layerEls.length)];
  for (let i = 0; i < layerEls.length; i++) {
    const el = layerEls[i];
    const pts = el.points;
    const ptCount = pts?.length ?? 0;
    let ptsSig = '';
    if (ptCount > 0 && pts) {
      const step = ptCount <= 16 ? 1 : Math.ceil(ptCount / 16);
      let accX = 0;
      let accY = 0;
      for (let j = 0; j < ptCount; j += step) {
        accX += Math.round(pts[j].x * 10);
        accY += Math.round(pts[j].y * 10);
      }
      const last = pts[ptCount - 1];
      ptsSig = `${ptCount}:${Math.round(pts[0].x)},${Math.round(pts[0].y)}:${Math.round(
        last.x
      )},${Math.round(last.y)}:${accX},${accY}`;
    }

    let dataSig = '';
    if (el.dataUrl) {
      const url = el.dataUrl;
      const head = url.slice(0, 32);
      const tail = url.length > 32 ? url.slice(-32) : '';
      const readyFlag = isBitmapReady ? (isBitmapReady(url) ? '1' : '0') : '1';
      dataSig = `${url.length}:${head}:${tail}:${readyFlag}`;
    }

    parts.push(
      `${el.id}|${el.type}|${Math.round(el.x * 10)},${Math.round(el.y * 10)},${Math.round(
        (el.endX ?? 0) * 10
      )},${Math.round((el.endY ?? 0) * 10)},${Math.round((el.width ?? 0) * 10)},${Math.round(
        (el.height ?? 0) * 10
      )},${Math.round((el.radius ?? 0) * 10)}|${el.fill}|${el.stroke}|${el.strokeWidth}|${
        el.opacity
      }|${el.subLayer || ''}|${el.brushStyle || ''}|${el.isEraser ? 1 : 0}|${
        el.isInvisibleStroke ? 1 : 0
      }|${el.taperStart ?? 0},${el.taperEnd ?? 0}|${el.gradientMode || ''}:${
        el.gradientStops?.join(',') || ''
      }:${el.gradientAngle ?? 0}|${ptsSig}|${dataSig}`
    );
  }
  if (extraSig) {
    parts.push(extraSig);
  }
  return parts.join(';');
}

export function chunkArray<T>(items: T[], chunkSize: number): T[][] {
  const safeSize = Math.max(1, Math.floor(chunkSize));
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += safeSize) {
    out.push(items.slice(i, i + safeSize));
  }
  return out;
}
