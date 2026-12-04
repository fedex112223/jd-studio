import { CanvasElement, Project } from '../types/animation';
import { registerBitmapCanvas, renderSingleFrameLayers } from './canvasRenderer';

export interface AutoFillRegion {
  id: number;
  bounds: { x: number; y: number; width: number; height: number };
  centroid: { x: number; y: number };
  area: number;
  color: string;
  enabled: boolean;
  /** Compact pixel indices inside cropped bounds or full-canvas indices */
  pixelIndices: Int32Array;
}

export interface AutoFillSession {
  sourceFrameIndex: number;
  targetFrameIndex: number;
  layerId: string;
  gapClose: number;
  regions: AutoFillRegion[];
  previewCanvas: HTMLCanvasElement;
  shift: { dx: number; dy: number };
}

interface PrevColorComponent {
  color: string;
  centroid: { x: number; y: number };
  area: number;
  normX: number;
  normY: number;
  borderHueHint: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full || '000000', 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function isDarkLinePixel(r: number, g: number, b: number, a: number): boolean {
  if (a < 45) return false;
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return luma < 56 && maxC - minC < 32;
}

function renderTransparentComposite(
  project: Project,
  frameIndex: number
): Uint8ClampedArray | null {
  const frame = project.frames[frameIndex];
  if (!frame) return null;
  const c = document.createElement('canvas');
  c.width = project.width;
  c.height = project.height;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  renderSingleFrameLayers(ctx, project.width, project.height, project.layers, frame.elements);
  return ctx.getImageData(0, 0, project.width, project.height).data;
}

function renderExplicitPrevFillsMask(
  project: Project,
  frameIndex: number
): Uint8ClampedArray | null {
  const frame = project.frames[frameIndex];
  if (!frame) return null;
  const fillEls = frame.elements.filter(
    (el) => el.type === 'fill' || el.type === 'lasso-fill' || el.type === 'rect' || el.type === 'circle' || el.type === 'star'
  );
  if (fillEls.length === 0) return null;

  const c = document.createElement('canvas');
  c.width = project.width;
  c.height = project.height;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  renderSingleFrameLayers(ctx, project.width, project.height, project.layers, fillEls);
  return ctx.getImageData(0, 0, project.width, project.height).data;
}

function computeArtworkStats(
  rgba: Uint8ClampedArray,
  w: number,
  h: number
): {
  centroid: { x: number; y: number };
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  count: number;
} {
  let sumX = 0;
  let sumY = 0;
  let count = 0;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const a = rgba[(row + x) * 4 + 3];
      if (a >= 40) {
        sumX += x;
        sumY += y;
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (count === 0) {
    return {
      centroid: { x: w / 2, y: h / 2 },
      minX: 0,
      minY: 0,
      maxX: w - 1,
      maxY: h - 1,
      count: 0,
    };
  }
  return {
    centroid: { x: sumX / count, y: sumY / count },
    minX,
    minY,
    maxX,
    maxY,
    count,
  };
}

function dilateBinaryMask(mask: Uint8Array, w: number, h: number, radius: number): Uint8Array {
  if (radius <= 0) return mask;
  const out = new Uint8Array(w * h);
  const r2 = radius * radius;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (!mask[row + x]) continue;
      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(h - 1, y + radius);
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);
      for (let ny = y0; ny <= y1; ny++) {
        const dy = ny - y;
        const nRow = ny * w;
        for (let nx = x0; nx <= x1; nx++) {
          const dx = nx - x;
          if (dx * dx + dy * dy <= r2) {
            out[nRow + nx] = 1;
          }
        }
      }
    }
  }
  return out;
}

export function createAutoFillSession(
  project: Project,
  targetFrameIndex: number,
  layerId: string,
  sourceFrameIndex = targetFrameIndex - 1,
  gapClose = 2
): AutoFillSession | null {
  if (sourceFrameIndex < 0 || sourceFrameIndex >= project.frames.length) return null;
  if (targetFrameIndex < 0 || targetFrameIndex >= project.frames.length) return null;

  const w = project.width;
  const h = project.height;

  const prevRgba = renderTransparentComposite(project, sourceFrameIndex);
  const currRgba = renderTransparentComposite(project, targetFrameIndex);
  if (!prevRgba || !currRgba) return null;

  const explicitFills = renderExplicitPrevFillsMask(project, sourceFrameIndex);

  const prevStats = computeArtworkStats(prevRgba, w, h);
  const currStats = computeArtworkStats(currRgba, w, h);
  if (prevStats.count === 0 || currStats.count === 0) return null;

  const dx = Math.round(currStats.centroid.x - prevStats.centroid.x);
  const dy = Math.round(currStats.centroid.y - prevStats.centroid.y);

  // Build previous frame fill color map (preferring explicit fills or interior non-dark-lineart pixels)
  const prevFillColorAt = new Int32Array(w * h).fill(-1); // packed RGB
  const prevDarkMask = new Uint8Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    if (explicitFills && explicitFills[o + 3] >= 35) {
      prevFillColorAt[i] =
        (explicitFills[o] << 16) | (explicitFills[o + 1] << 8) | explicitFills[o + 2];
      continue;
    }

    const a = prevRgba[o + 3];
    if (a < 40) continue;
    const r = prevRgba[o];
    const g = prevRgba[o + 1];
    const b = prevRgba[o + 2];
    if (isDarkLinePixel(r, g, b, a)) {
      prevDarkMask[i] = 1;
    } else {
      // Colored brush stroke / painted area in previous frame
      prevFillColorAt[i] = (r << 16) | (g << 8) | b;
    }
  }

  // Extract distinct previous color components for fallback region matching when limbs swing
  const prevComponents: PrevColorComponent[] = [];
  const prevVisited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  const prevBboxW = Math.max(1, prevStats.maxX - prevStats.minX);
  const prevBboxH = Math.max(1, prevStats.maxY - prevStats.minY);

  for (let start = 0; start < w * h; start++) {
    if (prevVisited[start] || prevFillColorAt[start] === -1) continue;
    const seedCol = prevFillColorAt[start];
    const sr = (seedCol >> 16) & 255;
    const sg = (seedCol >> 8) & 255;
    const sb = seedCol & 255;

    let sp = 0;
    stack[sp++] = start;
    prevVisited[start] = 1;

    let sumX = 0;
    let sumY = 0;
    let area = 0;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let borderStrokeHueAcc = 0;
    let borderSamples = 0;

    while (sp > 0) {
      const p = stack[--sp];
      const px = p % w;
      const py = (p / w) | 0;
      const col = prevFillColorAt[p];
      const cr = (col >> 16) & 255;
      const cg = (col >> 8) & 255;
      const cb = col & 255;

      sumX += px;
      sumY += yOrVal(py);
      sumR += cr;
      sumG += cg;
      sumB += cb;
      area++;

      const neighbors = [
        px > 0 ? p - 1 : -1,
        px < w - 1 ? p + 1 : -1,
        py > 0 ? p - w : -1,
        py < h - 1 ? p + w : -1,
      ];
      for (const np of neighbors) {
        if (np < 0) continue;
        if (prevDarkMask[np]) {
          borderStrokeHueAcc += prevRgba[np * 4];
          borderSamples++;
          continue;
        }
        if (prevVisited[np]) continue;
        const nc = prevFillColorAt[np];
        if (nc === -1) continue;
        const nr = (nc >> 16) & 255;
        const ng = (nc >> 8) & 255;
        const nb = nc & 255;
        if (Math.abs(nr - sr) + Math.abs(ng - sg) + Math.abs(nb - sb) <= 45) {
          prevVisited[np] = 1;
          stack[sp++] = np;
        }
      }
    }

    if (area >= 16) {
      const cx = sumX / area;
      const cy = sumY / area;
      prevComponents.push({
        color: rgbToHex(Math.round(sumR / area), Math.round(sumG / area), Math.round(sumB / area)),
        centroid: { x: cx, y: cy },
        area,
        normX: (cx - prevStats.minX) / prevBboxW,
        normY: (cy - prevStats.minY) / prevBboxH,
        borderHueHint: borderSamples > 0 ? borderStrokeHueAcc / borderSamples : 0,
      });
    }
  }

  if (prevComponents.length === 0) return null;

  // Segment enclosed regions in CURRENT frame strokes
  const rawCurrBarrier = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (currRgba[i * 4 + 3] >= 40) {
      rawCurrBarrier[i] = 1;
    }
  }

  const currBarrier = dilateBinaryMask(rawCurrBarrier, w, h, gapClose);
  const currVisited = new Uint8Array(w * h);
  const currBboxW = Math.max(1, currStats.maxX - currStats.minX);
  const currBboxH = Math.max(1, currStats.maxY - currStats.minY);
  const maxDim = Math.max(currBboxW, currBboxH, 120);

  const regions: AutoFillRegion[] = [];
  let nextRegionId = 1;

  for (let start = 0; start < w * h; start++) {
    if (currVisited[start] || currBarrier[start]) continue;

    let sp = 0;
    stack[sp++] = start;
    currVisited[start] = 1;

    const compPixels: number[] = [];
    let touchesEdge = false;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    let sumX = 0;
    let sumY = 0;

    while (sp > 0) {
      const p = stack[--sp];
      const px = p % w;
      const py = (p / w) | 0;
      if (px === 0 || px === w - 1 || py === 0 || py === h - 1) {
        touchesEdge = true;
      }

      compPixels.push(p);
      sumX += px;
      sumY += py;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;

      if (px > 0 && !currVisited[p - 1] && !currBarrier[p - 1]) {
        currVisited[p - 1] = 1;
        stack[sp++] = p - 1;
      }
      if (px < w - 1 && !currVisited[p + 1] && !currBarrier[p + 1]) {
        currVisited[p + 1] = 1;
        stack[sp++] = p + 1;
      }
      if (py > 0 && !currVisited[p - w] && !currBarrier[p - w]) {
        currVisited[p - w] = 1;
        stack[sp++] = p - w;
      }
      if (py < h - 1 && !currVisited[p + w] && !currBarrier[p + w]) {
        currVisited[p + w] = 1;
        stack[sp++] = p + w;
      }
    }

    // Skip outer background & tiny 1-5px noise specks
    if (touchesEdge || compPixels.length < 12) continue;

    // Also include 1px dilation border around region so fills tuck cleanly under anti-aliased strokes
    const expandedSet = new Set<number>(compPixels);
    if (gapClose > 0) {
      for (const p of compPixels) {
        const px = p % w;
        const py = (p / w) | 0;
        if (px > 0 && rawCurrBarrier[p - 1] === 0) expandedSet.add(p - 1);
        if (px < w - 1 && rawCurrBarrier[p + 1] === 0) expandedSet.add(p + 1);
        if (py > 0 && rawCurrBarrier[p - w] === 0) expandedSet.add(p - w);
        if (py < h - 1 && rawCurrBarrier[p + w] === 0) expandedSet.add(p + w);
      }
    }
    // 1px tuck into stroke edge for seamless animation fill
    const finalPixelsArr = new Int32Array(expandedSet.size);
    let fi = 0;
    expandedSet.forEach((v) => {
      finalPixelsArr[fi++] = v;
    });

    const cx = sumX / compPixels.length;
    const cy = sumY / compPixels.length;

    // 1) Vote via shifted & direct pixel overlap against previous frame fills
    const colorBuckets = new Map<string, number>();
    const stepSample = compPixels.length > 4000 ? 3 : 1;
    let overlapHits = 0;

    for (let i = 0; i < compPixels.length; i += stepSample) {
      const p = compPixels[i];
      const px = p % w;
      const py = (p / w) | 0;

      // Try motion-aligned coordinate first, then unshifted coordinate
      const sx = px - dx;
      const sy = py - dy;
      let packed = -1;
      if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
        packed = prevFillColorAt[sy * w + sx];
      }
      if (packed === -1) {
        packed = prevFillColorAt[p];
      }
      if (packed !== -1) {
        // Quantize to 16-level buckets to resist anti-aliasing jitter
        const qr = ((packed >> 16) & 255) & 0xf0;
        const qg = ((packed >> 8) & 255) & 0xf0;
        const qb = (packed & 255) & 0xf0;
        const exactHex = rgbToHex((packed >> 16) & 255, (packed >> 8) & 255, packed & 255);
        const key = `${qr},${qg},${qb}|${exactHex}`;
        colorBuckets.set(key, (colorBuckets.get(key) || 0) + 1);
        overlapHits++;
      }
    }

    let chosenColor: string | null = null;
    const totalSampled = Math.max(1, Math.ceil(compPixels.length / stepSample));

    if (overlapHits / totalSampled >= 0.08) {
      // Aggregate by quantized bucket and pick exact hex of strongest bucket
      const bucketTotals = new Map<string, { count: number; bestHex: string }>();
      colorBuckets.forEach((cnt, key) => {
        const [qPart, hex] = key.split('|');
        const prevB = bucketTotals.get(qPart);
        if (!prevB) {
          bucketTotals.set(qPart, { count: cnt, bestHex: hex });
        } else {
          prevB.count += cnt;
        }
      });
      let bestCount = -1;
      bucketTotals.forEach((val) => {
        if (val.count > bestCount) {
          bestCount = val.count;
          chosenColor = val.bestHex;
        }
      });
    }

    // 2) Fallback: match by normalized bbox location + shifted centroid + area similarity
    if (!chosenColor) {
      const normX = (cx - currStats.minX) / currBboxW;
      const normY = (cy - currStats.minY) / currBboxH;
      let bestScore = Infinity;
      let bestColor: string | null = null;

      for (const comp of prevComponents) {
        const shiftedX = comp.centroid.x + dx;
        const shiftedY = comp.centroid.y + dy;
        const distPx = Math.hypot(cx - shiftedX, cy - shiftedY) / maxDim;
        const normDist = Math.hypot(normX - comp.normX, normY - comp.normY);
        const areaRatio = Math.max(compPixels.length, comp.area) / Math.max(1, Math.min(compPixels.length, comp.area));
        const areaPenalty = Math.log2(Math.min(16, areaRatio)) * 0.14;
        const score = distPx * 0.6 + normDist * 0.7 + areaPenalty;

        if (score < bestScore && distPx < 0.65) {
          bestScore = score;
          bestColor = comp.color;
        }
      }
      chosenColor = bestColor;
    }

    if (!chosenColor) continue;

    regions.push({
      id: nextRegionId++,
      bounds: {
        x: minX,
        y: minY,
        width: maxX - minX + 1,
        height: maxY - minY + 1,
      },
      centroid: { x: cx, y: cy },
      area: compPixels.length,
      color: chosenColor,
      enabled: true,
      pixelIndices: finalPixelsArr,
    });
  }

  if (regions.length === 0) return null;

  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = w;
  previewCanvas.height = h;

  const session: AutoFillSession = {
    sourceFrameIndex,
    targetFrameIndex,
    layerId,
    gapClose,
    regions,
    previewCanvas,
    shift: { dx, dy },
  };
  renderAutoFillPreview(session);
  return session;
}

function yOrVal(v: number): number {
  return v;
}

export function renderAutoFillPreview(session: AutoFillSession) {
  const { previewCanvas, regions } = session;
  const ctx = previewCanvas.getContext('2d');
  if (!ctx) return;
  const w = previewCanvas.width;
  const h = previewCanvas.height;
  const img = ctx.createImageData(w, h);
  const data = img.data;

  for (const reg of regions) {
    if (!reg.enabled) continue;
    const [r, g, b] = hexToRgb(reg.color);
    const pxArr = reg.pixelIndices;
    for (let i = 0; i < pxArr.length; i++) {
      const o = pxArr[i] * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
      data[o + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
}

export function bakeAutoFillSession(
  session: AutoFillSession,
  opacity = 1
): CanvasElement | null {
  const activeRegions = session.regions.filter((r) => r.enabled);
  if (activeRegions.length === 0) return null;

  let minX = session.previewCanvas.width;
  let minY = session.previewCanvas.height;
  let maxX = -1;
  let maxY = -1;

  for (const r of activeRegions) {
    if (r.bounds.x < minX) minX = r.bounds.x;
    if (r.bounds.y < minY) minY = r.bounds.y;
    if (r.bounds.x + r.bounds.width - 1 > maxX) maxX = r.bounds.x + r.bounds.width - 1;
    if (r.bounds.y + r.bounds.height - 1 > maxY) maxY = r.bounds.y + r.bounds.height - 1;
  }

  const cropW = Math.max(1, maxX - minX + 1);
  const cropH = Math.max(1, maxY - minY + 1);
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = cropW;
  cropCanvas.height = cropH;
  const cCtx = cropCanvas.getContext('2d');
  if (!cCtx) return null;

  cCtx.drawImage(
    session.previewCanvas,
    minX,
    minY,
    cropW,
    cropH,
    0,
    0,
    cropW,
    cropH
  );

  const dataUrl = cropCanvas.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, cropCanvas);

  return {
    id: `autofill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: session.layerId,
    type: 'fill',
    x: minX,
    y: minY,
    width: cropW,
    height: cropH,
    dataUrl,
    fill: activeRegions[0].color,
    stroke: 'transparent',
    strokeWidth: 0,
    opacity,
  };
}
