import {
  ArtSubLayer,
  CanvasElement,
  CompositorNode,
  Frame,
  LayerMeta,
  MultiplaneCameraConfig,
  Point,
  Project,
  SelectionState,
} from '../types/animation';
import {
  drawElement,
  registerBitmapCanvas,
} from './canvasRenderer';
import { captureLayerArtwork, drawTexturedTriangle } from './transformMesh';

function parseHexRgbTuple(hex: string): [number, number, number] {
  const clean = (hex || '#000000').trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbTupleToHex(r: number, g: number, b: number): string {
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

// ============================================================================
// 1. PENCIL EDITOR (Editor de Lápiz)
// ============================================================================

export function findClosestPathElement(
  elements: CanvasElement[],
  layerId: string,
  pt: Point,
  maxDist = 36
): { element: CanvasElement; nodeIndex: number } | null {
  let bestEl: CanvasElement | null = null;
  let bestNode = 0;
  let bestD = maxDist;

  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (el.layerId !== layerId || el.type !== 'path' || !el.points || el.points.length < 2) continue;
    for (let j = 0; j < el.points.length; j++) {
      const d = Math.hypot(el.points[j].x - pt.x, el.points[j].y - pt.y);
      if (d < bestD) {
        bestD = d;
        bestEl = el;
        bestNode = j;
      }
    }
  }
  return bestEl ? { element: bestEl, nodeIndex: bestNode } : null;
}

export function ensurePointWidths(el: CanvasElement): number[] {
  const pts = el.points || [];
  if (el.pointWidths && el.pointWidths.length === pts.length) {
    return [...el.pointWidths];
  }
  const base = Math.max(1, el.strokeWidth || 4);
  const n = pts.length;
  const ts = el.taperStart ?? 1;
  const te = el.taperEnd ?? 1;
  return pts.map((_, idx) => {
    const t = n > 1 ? idx / (n - 1) : 0.5;
    let w = base;
    if (t < 0.25 && ts < 0.99) {
      w *= ts + (1 - ts) * (t / 0.25);
    } else if (t > 0.75 && te < 0.99) {
      w *= te + (1 - te) * ((1 - t) / 0.25);
    }
    return Math.max(0.8, w);
  });
}

export function applyLocalPencilWidth(
  el: CanvasElement,
  nodeIndex: number,
  targetWidth: number,
  spreadNodes = 4
): CanvasElement {
  const pts = el.points || [];
  if (pts.length === 0) return el;
  const widths = ensurePointWidths(el);
  const clampedTarget = Math.max(0.8, Math.min(80, targetWidth));
  const sigma = Math.max(1.5, spreadNodes);
  const nextWidths = widths.map((w, idx) => {
    const d = Math.abs(idx - nodeIndex);
    if (d > sigma * 2.5) return w;
    const weight = Math.exp(-(d * d) / (2 * sigma * sigma));
    return Math.max(0.8, Math.min(80, w + (clampedTarget - w) * weight));
  });
  return {
    ...el,
    pointWidths: nextWidths,
  };
}

export function movePencilCenterlineNode(
  el: CanvasElement,
  nodeIndex: number,
  newPos: Point,
  falloffNodes = 2
): CanvasElement {
  const pts = el.points || [];
  if (nodeIndex < 0 || nodeIndex >= pts.length) return el;
  const dx = newPos.x - pts[nodeIndex].x;
  const dy = newPos.y - pts[nodeIndex].y;
  const sigma = Math.max(0.8, falloffNodes);
  const nextPts = pts.map((p, idx) => {
    if (idx === nodeIndex) return { x: newPos.x, y: newPos.y };
    const d = Math.abs(idx - nodeIndex);
    if (d > sigma * 2.2) return p;
    const w = Math.exp(-(d * d) / (2 * sigma * sigma));
    return { x: p.x + dx * w, y: p.y + dy * w };
  });
  return { ...el, points: nextPts };
}

export function applyPencilTaperPreset(
  el: CanvasElement,
  preset: 'uniform' | 'fine-tips' | 'bold-center'
): CanvasElement {
  const pts = el.points || [];
  if (pts.length === 0) return el;
  const base = Math.max(1.5, el.strokeWidth || 6);
  const n = pts.length;
  const pointWidths = pts.map((_, idx) => {
    const t = n > 1 ? idx / (n - 1) : 0.5;
    if (preset === 'uniform') return base;
    if (preset === 'fine-tips') {
      const env = Math.sin(t * Math.PI);
      return Math.max(0.8, base * (0.2 + 0.95 * Math.pow(env, 0.55)));
    }
    const env = Math.sin(t * Math.PI);
    return Math.max(0.8, base * (0.55 + 1.15 * Math.pow(env, 1.4)));
  });
  return { ...el, pointWidths };
}

export function smoothPencilElement(el: CanvasElement): CanvasElement {
  const pts = el.points || [];
  if (pts.length < 3) return el;
  const nextPts = pts.map((p, idx) => {
    if (idx === 0 || idx === pts.length - 1) return p;
    const prev = pts[idx - 1];
    const next = pts[idx + 1];
    return {
      x: prev.x * 0.25 + p.x * 0.5 + next.x * 0.25,
      y: prev.y * 0.25 + p.y * 0.5 + next.y * 0.25,
    };
  });
  return { ...el, points: nextPts };
}

export function drawPencilEditorOverlay(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  selectedNodeIdx: number | null,
  canvasWidth: number
) {
  const pts = el.points || [];
  if (pts.length < 2) return;
  const widths = ensurePointWidths(el);
  const scaleFactor = Math.max(1, canvasWidth / 850);

  ctx.save();
  // Spine line
  ctx.strokeStyle = '#e4e4e7';
  ctx.lineWidth = 1.8 * scaleFactor;
  ctx.setLineDash([5 * scaleFactor, 4 * scaleFactor]);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Sample sparse handles so long strokes stay uncluttered
  const step = Math.max(1, Math.floor(pts.length / 18));
  for (let i = 0; i < pts.length; i++) {
    const isSel = selectedNodeIdx === i;
    if (i % step !== 0 && i !== pts.length - 1 && !isSel) continue;
    const p = pts[i];
    const r = (isSel ? 8.5 : 5.5) * scaleFactor;

    // Width ring around selected node
    if (isSel) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(4, widths[i] * 0.5), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.6 * scaleFactor;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = isSel ? '#f59e0b' : '#27272a';
    ctx.fill();
    ctx.lineWidth = 2 * scaleFactor;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// 2. COLOR ART FROM LINE ART, CLOSE GAP, PAINT UNPAINTED & REPAINT
// ============================================================================

export function createColorArtFromLineArt(
  frameElements: CanvasElement[],
  layerId: string
): { newElements: CanvasElement[]; createdCount: number } {
  const lineEls = frameElements.filter(
    (el) =>
      el.layerId === layerId &&
      !el.isEraser &&
      el.type !== 'erase-mask' &&
      el.type !== 'fill' &&
      el.type !== 'lasso-fill' &&
      el.type !== 'bitmap' &&
      (el.subLayer || 'line-art') === 'line-art'
  );

  const created: CanvasElement[] = [];
  const ts = Date.now();
  lineEls.forEach((el, idx) => {
    const copyId = `ca-stroke-${ts}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
    created.push({
      ...el,
      id: copyId,
      subLayer: 'color-art',
      isInvisibleStroke: true,
      fill: 'transparent',
      stroke: '#a1a1aa',
      strokeWidth: Math.max(1.5, Math.min(3, el.strokeWidth || 2)),
      opacity: 1,
    });
  });

  return {
    newElements: [...frameElements, ...created],
    createdCount: created.length,
  };
}

export function autoCloseGapsOnLayer(
  frameElements: CanvasElement[],
  layerId: string,
  subLayer: ArtSubLayer,
  gapRadius = 28
): { newElements: CanvasElement[]; closedCount: number } {
  interface EndpointRef {
    elIdx: number;
    pt: Point;
  }
  const endpoints: EndpointRef[] = [];
  frameElements.forEach((el, idx) => {
    if (el.layerId !== layerId || el.isEraser || el.type === 'erase-mask') return;
    if (el.type === 'path' && el.points && el.points.length >= 2) {
      const first = el.points[0];
      const last = el.points[el.points.length - 1];
      if (Math.hypot(first.x - last.x, first.y - last.y) > 4) {
        endpoints.push({ elIdx: idx, pt: first });
        endpoints.push({ elIdx: idx, pt: last });
      }
    } else if (el.type === 'line') {
      endpoints.push({ elIdx: idx, pt: { x: el.x, y: el.y } });
      endpoints.push({ elIdx: idx, pt: { x: el.endX ?? el.x, y: el.endY ?? el.y } });
    }
  });

  const used = new Set<number>();
  const bridges: CanvasElement[] = [];
  const ts = Date.now();

  for (let i = 0; i < endpoints.length; i++) {
    if (used.has(i)) continue;
    let bestJ = -1;
    let bestDist = gapRadius;
    for (let j = i + 1; j < endpoints.length; j++) {
      if (used.has(j)) continue;
      if (endpoints[i].elIdx === endpoints[j].elIdx) {
        // Only bridge same path if it has at least 4 points and endpoints are close
        const el = frameElements[endpoints[i].elIdx];
        if (!el.points || el.points.length < 4) continue;
      }
      const d = Math.hypot(
        endpoints[i].pt.x - endpoints[j].pt.x,
        endpoints[i].pt.y - endpoints[j].pt.y
      );
      if (d > 1.5 && d <= bestDist) {
        bestDist = d;
        bestJ = j;
      }
    }
    if (bestJ >= 0) {
      used.add(i);
      used.add(bestJ);
      bridges.push({
        id: `gap-stroke-${ts}-${bridges.length}`,
        layerId,
        type: 'path',
        x: 0,
        y: 0,
        points: [endpoints[i].pt, endpoints[bestJ].pt],
        fill: 'transparent',
        stroke: '#a1a1aa',
        strokeWidth: 2,
        opacity: 1,
        brushStyle: 'technicalpen',
        subLayer,
        isInvisibleStroke: true,
      });
    }
  }

  return {
    newElements: [...frameElements, ...bridges],
    closedCount: bridges.length,
  };
}

function buildFloodFillElementFromRegion(
  w: number,
  h: number,
  layerId: string,
  subLayer: ArtSubLayer,
  mask: Uint8Array,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  fillHex: string,
  opacity: number,
  prefix: string,
  swatchId?: string
): CanvasElement | null {
  if (maxX < minX || maxY < minY) return null;
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const [fr, fg, fb] = parseHexRgbTuple(fillHex);

  const out = document.createElement('canvas');
  out.width = bw;
  out.height = bh;
  const outCtx = out.getContext('2d');
  if (!outCtx) return null;

  const outImg = outCtx.createImageData(bw, bh);
  const od = outImg.data;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (mask[y * w + x] === 1) {
        const oi = ((y - minY) * bw + (x - minX)) * 4;
        od[oi] = fr;
        od[oi + 1] = fg;
        od[oi + 2] = fb;
        od[oi + 3] = 255;
      }
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);

  return {
    id: `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'fill',
    x: minX,
    y: minY,
    width: bw,
    height: bh,
    dataUrl,
    fill: fillHex,
    stroke: 'transparent',
    strokeWidth: 0,
    opacity,
    subLayer,
    swatchId,
  };
}

export function performSmartPaintMode(
  project: Project,
  frameIndex: number,
  layerId: string,
  subLayer: ArtSubLayer,
  x: number,
  y: number,
  fillHex: string,
  opacity: number,
  mode: 'paint-unpainted' | 'repaint',
  swatchId?: string
): { element: CanvasElement | null; reason?: string } {
  const w = project.width;
  const h = project.height;
  const sx = Math.floor(x);
  const sy = Math.floor(y);
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return { element: null };

  const frame = project.frames[frameIndex];
  if (!frame) return { element: null };

  // Rasterize active layer boundary (including invisible strokes!) and paint fills separately
  const boundaryCanvas = document.createElement('canvas');
  boundaryCanvas.width = w;
  boundaryCanvas.height = h;
  const bCtx = boundaryCanvas.getContext('2d', { willReadFrequently: true });

  const paintCanvas = document.createElement('canvas');
  paintCanvas.width = w;
  paintCanvas.height = h;
  const pCtx = paintCanvas.getContext('2d', { willReadFrequently: true });
  if (!bCtx || !pCtx) return { element: null };

  for (const layer of project.layers) {
    if (!layer.visible) continue;
    const els = frame.elements.filter((el) => el.layerId === layer.id);
    for (const el of els) {
      if (el.isInvisibleStroke) {
        if (layer.id === layerId) {
          drawElement(bCtx, { ...el, isInvisibleStroke: false, opacity: 1 });
        }
      } else {
        drawElement(bCtx, el);
      }
      if (
        layer.id === layerId &&
        (el.type === 'fill' ||
          el.type === 'lasso-fill' ||
          el.type === 'bitmap' ||
          (el.fill && el.fill !== 'transparent'))
      ) {
        drawElement(pCtx, el);
      }
    }
  }

  const bData = bCtx.getImageData(0, 0, w, h).data;
  const pData = pCtx.getImageData(0, 0, w, h).data;
  const startIdx = (sy * w + sx) * 4;
  const startPaintAlpha = pData[startIdx + 3];

  if (mode === 'paint-unpainted') {
    if (startPaintAlpha > 28) {
      return { element: null, reason: 'already-painted' };
    }
    const sr = bData[startIdx];
    const sg = bData[startIdx + 1];
    const sb = bData[startIdx + 2];
    const sa = bData[startIdx + 3];

    const visited = new Uint8Array(w * h);
    const mask = new Uint8Array(w * h);
    const stack = new Int32Array(w * h);
    let sp = 0;
    stack[sp++] = sy * w + sx;

    let minX = sx;
    let maxX = sx;
    let minY = sy;
    let maxY = sy;
    const tol = 38;

    while (sp > 0) {
      const p = stack[--sp];
      if (visited[p]) continue;
      visited[p] = 1;
      const idx = p * 4;
      // Do not overwrite already-painted pixels or cross boundary strokes
      if (pData[idx + 3] > 32) continue;
      const diff =
        Math.abs(bData[idx] - sr) +
        Math.abs(bData[idx + 1] - sg) +
        Math.abs(bData[idx + 2] - sb) +
        Math.abs(bData[idx + 3] - sa);
      if (diff > tol * 4) continue;

      mask[p] = 1;
      const px = p % w;
      const py = (p / w) | 0;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;

      if (px > 0 && !visited[p - 1]) stack[sp++] = p - 1;
      if (px < w - 1 && !visited[p + 1]) stack[sp++] = p + 1;
      if (py > 0 && !visited[p - w]) stack[sp++] = p - w;
      if (py < h - 1 && !visited[p + w]) stack[sp++] = p + w;
    }

    // Dilate 1px into stroke anti-alias
    const dilated = new Uint8Array(mask);
    for (let y0 = Math.max(1, minY); y0 <= Math.min(h - 2, maxY); y0++) {
      for (let x0 = Math.max(1, minX); x0 <= Math.min(w - 2, maxX); x0++) {
        const idx = y0 * w + x0;
        if (mask[idx] === 1) {
          if (pData[(idx - 1) * 4 + 3] <= 32) dilated[idx - 1] = 1;
          if (pData[(idx + 1) * 4 + 3] <= 32) dilated[idx + 1] = 1;
          if (pData[(idx - w) * 4 + 3] <= 32) dilated[idx - w] = 1;
          if (pData[(idx + w) * 4 + 3] <= 32) dilated[idx + w] = 1;
        }
      }
    }

    return {
      element: buildFloodFillElementFromRegion(
        w,
        h,
        layerId,
        subLayer,
        dilated,
        Math.max(0, minX - 1),
        Math.max(0, minY - 1),
        Math.min(w - 1, maxX + 1),
        Math.min(h - 1, maxY + 1),
        fillHex,
        opacity,
        'paint-unpainted',
        swatchId
      ),
    };
  }

  // mode === 'repaint': ONLY paint already-painted contiguous regions on active layer
  if (startPaintAlpha < 24) {
    return { element: null, reason: 'unpainted' };
  }
  const sr = pData[startIdx];
  const sg = pData[startIdx + 1];
  const sb = pData[startIdx + 2];
  const sa = pData[startIdx + 3];

  const visited = new Uint8Array(w * h);
  const mask = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  stack[sp++] = sy * w + sx;

  let minX = sx;
  let maxX = sx;
  let minY = sy;
  let maxY = sy;
  const tol = 32;

  while (sp > 0) {
    const p = stack[--sp];
    if (visited[p]) continue;
    visited[p] = 1;
    const idx = p * 4;
    if (pData[idx + 3] < 20) continue;
    const diff =
      Math.abs(pData[idx] - sr) +
      Math.abs(pData[idx + 1] - sg) +
      Math.abs(pData[idx + 2] - sb) +
      Math.abs(pData[idx + 3] - sa);
    if (diff > tol * 4) continue;

    mask[p] = 1;
    const px = p % w;
    const py = (p / w) | 0;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;

    if (px > 0 && !visited[p - 1]) stack[sp++] = p - 1;
    if (px < w - 1 && !visited[p + 1]) stack[sp++] = p + 1;
    if (py > 0 && !visited[p - w]) stack[sp++] = p - w;
    if (py < h - 1 && !visited[p + w]) stack[sp++] = p + w;
  }

  return {
    element: buildFloodFillElementFromRegion(
      w,
      h,
      layerId,
      subLayer,
      mask,
      minX,
      minY,
      maxX,
      maxY,
      fillHex,
      opacity,
      'repaint',
      swatchId
    ),
  };
}

// ============================================================================
// 3. MORPHING & BREAKDOWN ASSISTANT
// ============================================================================

function resamplePolyline(pts: Point[], count: number): Point[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: count }, () => ({ ...pts[0] }));
  const cum: number[] = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    cum.push(total);
  }
  if (total < 1e-4) {
    return Array.from({ length: count }, () => ({ ...pts[0] }));
  }
  const out: Point[] = [];
  for (let k = 0; k < count; k++) {
    const target = (k / (count - 1)) * total;
    let seg = 0;
    while (seg < cum.length - 2 && cum[seg + 1] < target) seg++;
    const segLen = Math.max(1e-5, cum[seg + 1] - cum[seg]);
    const frac = (target - cum[seg]) / segLen;
    out.push({
      x: pts[seg].x + (pts[seg + 1].x - pts[seg].x) * frac,
      y: pts[seg].y + (pts[seg + 1].y - pts[seg].y) * frac,
    });
  }
  return out;
}

export function interpolateHexColor(hexA: string, hexB: string, t: number): string {
  if (hexA === 'transparent' && hexB === 'transparent') return 'transparent';
  const [ar, ag, ab] = parseHexRgbTuple(hexA === 'transparent' ? hexB : hexA);
  const [br, bg, bb] = parseHexRgbTuple(hexB === 'transparent' ? hexA : hexB);
  return rgbTupleToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

export function morphFrameElementsAtT(
  elementsA: CanvasElement[],
  elementsB: CanvasElement[],
  t: number,
  layerFilterId?: string
): CanvasElement[] {
  const clamped = Math.max(0, Math.min(1, t));
  const out: CanvasElement[] = [];

  const filterList = (els: CanvasElement[]) =>
    els.filter((el) => (!layerFilterId || el.layerId === layerFilterId) && !el.isEraser);

  const listA = filterList(elementsA);
  const listB = filterList(elementsB);

  const layerIds = Array.from(
    new Set([...listA.map((e) => e.layerId), ...listB.map((e) => e.layerId)])
  );

  for (const lid of layerIds) {
    const aEls = listA.filter((e) => e.layerId === lid);
    const bEls = listB.filter((e) => e.layerId === lid);
    const pairCount = Math.min(aEls.length, bEls.length);

    for (let i = 0; i < pairCount; i++) {
      const ea = aEls[i];
      const eb = bEls[i];
      const paPts = ea.points;
      const pbPts = eb.points;
      if (ea.type === 'path' && eb.type === 'path' && paPts && paPts.length > 0 && pbPts && pbPts.length > 0) {
        const resCount = 32;
        const pa = resamplePolyline(paPts, resCount);
        const pb = resamplePolyline(pbPts, resCount);
        const morphedPts = pa.map((p, k) => ({
          x: p.x + (pb[k].x - p.x) * clamped,
          y: p.y + (pb[k].y - p.y) * clamped,
        }));
        out.push({
          ...ea,
          id: `morph-${Date.now()}-${lid}-${i}-${Math.round(clamped * 100)}`,
          points: morphedPts,
          stroke: interpolateHexColor(ea.stroke, eb.stroke, clamped),
          strokeWidth: ea.strokeWidth + (eb.strokeWidth - ea.strokeWidth) * clamped,
          opacity: ea.opacity + (eb.opacity - ea.opacity) * clamped,
        });
      } else if (ea.type === eb.type && (ea.type === 'rect' || ea.type === 'circle' || ea.type === 'line' || ea.type === 'star')) {
        out.push({
          ...ea,
          id: `morph-${Date.now()}-${lid}-${i}-${Math.round(clamped * 100)}`,
          x: ea.x + (eb.x - ea.x) * clamped,
          y: ea.y + (eb.y - ea.y) * clamped,
          width:
            ea.width !== undefined && eb.width !== undefined
              ? ea.width + (eb.width - ea.width) * clamped
              : ea.width,
          height:
            ea.height !== undefined && eb.height !== undefined
              ? ea.height + (eb.height - ea.height) * clamped
              : ea.height,
          endX:
            ea.endX !== undefined && eb.endX !== undefined
              ? ea.endX + (eb.endX - ea.endX) * clamped
              : ea.endX,
          endY:
            ea.endY !== undefined && eb.endY !== undefined
              ? ea.endY + (eb.endY - ea.endY) * clamped
              : ea.endY,
          radius:
            ea.radius !== undefined && eb.radius !== undefined
              ? ea.radius + (eb.radius - ea.radius) * clamped
              : ea.radius,
          stroke: interpolateHexColor(ea.stroke, eb.stroke, clamped),
          fill: interpolateHexColor(ea.fill, eb.fill, clamped),
          strokeWidth: ea.strokeWidth + (eb.strokeWidth - ea.strokeWidth) * clamped,
          opacity: ea.opacity + (eb.opacity - ea.opacity) * clamped,
        });
      } else {
        // Cross-fade fallback for mismatched bitmap/fill elements
        out.push({
          ...ea,
          id: `morph-a-${Date.now()}-${i}`,
          opacity: ea.opacity * (1 - clamped),
        });
        out.push({
          ...eb,
          id: `morph-b-${Date.now()}-${i}`,
          opacity: eb.opacity * clamped,
        });
      }
    }

    // Leftover elements fade smoothly in/out
    for (let i = pairCount; i < aEls.length; i++) {
      out.push({
        ...aEls[i],
        id: `morph-rem-a-${Date.now()}-${i}`,
        opacity: aEls[i].opacity * (1 - clamped),
      });
    }
    for (let i = pairCount; i < bEls.length; i++) {
      out.push({
        ...bEls[i],
        id: `morph-rem-b-${Date.now()}-${i}`,
        opacity: bEls[i].opacity * clamped,
      });
    }
  }

  return out;
}

// ============================================================================
// 4. CURVE DEFORMER & ENVELOPE DEFORMER
// ============================================================================

export interface CurveDeformerSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  sourceWidth: number;
  sourceHeight: number;
  sourceBounds: { x: number; y: number; width: number; height: number };
  hadSelection: boolean;
  selection: SelectionState | null;
  /** [P0, C1, C2, P1] cubic Bezier spine */
  handles: [Point, Point, Point, Point];
  restHandles: [Point, Point, Point, Point];
}

export function createCurveDeformerSession(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  selection: SelectionState | null
): CurveDeformerSession | null {
  const cap = captureLayerArtwork(project, frameIndex, preferredLayerId, selection);
  if (!cap) return null;
  const b = cap.bounds;
  const cx = b.x + b.width / 2;
  const h: [Point, Point, Point, Point] = [
    { x: cx, y: b.y },
    { x: cx, y: b.y + b.height * 0.33 },
    { x: cx, y: b.y + b.height * 0.67 },
    { x: cx, y: b.y + b.height },
  ];
  return {
    layerId: cap.layerId,
    sourceCanvas: cap.canvas,
    sourceWidth: b.width,
    sourceHeight: b.height,
    sourceBounds: b,
    hadSelection: cap.hadSelection,
    selection,
    handles: h.map((p) => ({ ...p })) as [Point, Point, Point, Point],
    restHandles: h.map((p) => ({ ...p })) as [Point, Point, Point, Point],
  };
}

function evalCubicBezier(pts: [Point, Point, Point, Point], t: number): Point {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x:
      mt2 * mt * pts[0].x +
      3 * mt2 * t * pts[1].x +
      3 * mt * t2 * pts[2].x +
      t2 * t * pts[3].x,
    y:
      mt2 * mt * pts[0].y +
      3 * mt2 * t * pts[1].y +
      3 * mt * t2 * pts[2].y +
      t2 * t * pts[3].y,
  };
}

function evalCubicBezierTangent(pts: [Point, Point, Point, Point], t: number): Point {
  const mt = 1 - t;
  return {
    x:
      3 * mt * mt * (pts[1].x - pts[0].x) +
      6 * mt * t * (pts[2].x - pts[1].x) +
      3 * t * t * (pts[3].x - pts[2].x),
    y:
      3 * mt * mt * (pts[1].y - pts[0].y) +
      6 * mt * t * (pts[2].y - pts[1].y) +
      3 * t * t * (pts[3].y - pts[2].y),
  };
}

export function renderCurveDeformerPreview(
  ctx: CanvasRenderingContext2D,
  session: CurveDeformerSession
) {
  const cols = 10;
  const rows = 16;
  const stride = cols + 1;
  const sw = session.sourceWidth;
  const sh = session.sourceHeight;

  const srcGrid: Point[] = new Array((rows + 1) * stride);
  const dstGrid: Point[] = new Array((rows + 1) * stride);

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const spinePt = evalCubicBezier(session.handles, v);
    const tang = evalCubicBezierTangent(session.handles, v);
    const len = Math.hypot(tang.x, tang.y) || 1;
    // Perpendicular normal along the curve (points right when tangent goes down)
    const nx = tang.y / len;
    const ny = -tang.x / len;

    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const idx = r * stride + c;
      srcGrid[idx] = { x: u * sw, y: v * sh };
      const latOffset = (u - 0.5) * sw;
      dstGrid[idx] = {
        x: spinePt.x + nx * latOffset,
        y: spinePt.y + ny * latOffset,
      };
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;
      drawTexturedTriangle(
        ctx,
        session.sourceCanvas,
        srcGrid[i00].x, srcGrid[i00].y, srcGrid[i10].x, srcGrid[i10].y, srcGrid[i11].x, srcGrid[i11].y,
        dstGrid[i00].x, dstGrid[i00].y, dstGrid[i10].x, dstGrid[i10].y, dstGrid[i11].x, dstGrid[i11].y
      );
      drawTexturedTriangle(
        ctx,
        session.sourceCanvas,
        srcGrid[i00].x, srcGrid[i00].y, srcGrid[i11].x, srcGrid[i11].y, srcGrid[i01].x, srcGrid[i01].y,
        dstGrid[i00].x, dstGrid[i00].y, dstGrid[i11].x, dstGrid[i11].y, dstGrid[i01].x, dstGrid[i01].y
      );
    }
  }
}

export function drawCurveDeformerOverlay(
  ctx: CanvasRenderingContext2D,
  session: CurveDeformerSession,
  canvasWidth: number,
  activeIdx: number | null
) {
  const sf = Math.max(1, canvasWidth / 850);
  const [p0, c1, c2, p1] = session.handles;
  ctx.save();

  // Tangent arms
  ctx.strokeStyle = 'rgba(212,212,216,0.55)';
  ctx.lineWidth = 1.6 * sf;
  ctx.setLineDash([5 * sf, 4 * sf]);
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(c1.x, c1.y);
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(c2.x, c2.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Spine Bezier
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3 * sf;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p1.x, p1.y);
  ctx.stroke();

  session.handles.forEach((pt, idx) => {
    const active = activeIdx === idx;
    const isEnd = idx === 0 || idx === 3;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, (isEnd ? 11 : 9) * sf, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#f59e0b' : isEnd ? '#18181b' : '#52525b';
    ctx.fill();
    ctx.lineWidth = 2.4 * sf;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  });

  ctx.restore();
}

export function bakeCurveDeformerSession(
  project: Project,
  session: CurveDeformerSession
): { dataUrl: string; canvas: HTMLCanvasElement } {
  const out = document.createElement('canvas');
  out.width = project.width;
  out.height = project.height;
  const ctx = out.getContext('2d');
  if (ctx) renderCurveDeformerPreview(ctx, session);
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return { dataUrl, canvas: out };
}

export interface EnvelopeDeformerSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  sourceWidth: number;
  sourceHeight: number;
  sourceBounds: { x: number; y: number; width: number; height: number };
  hadSelection: boolean;
  selection: SelectionState | null;
  /** 8 perimeter nodes: [0:TL, 1:TM, 2:TR, 3:RM, 4:BR, 5:BM, 6:BL, 7:LM] */
  nodes: Point[];
  restNodes: Point[];
}

function makeEnvelopeNodes(b: { x: number; y: number; width: number; height: number }): Point[] {
  return [
    { x: b.x, y: b.y },
    { x: b.x + b.width / 2, y: b.y },
    { x: b.x + b.width, y: b.y },
    { x: b.x + b.width, y: b.y + b.height / 2 },
    { x: b.x + b.width, y: b.y + b.height },
    { x: b.x + b.width / 2, y: b.y + b.height },
    { x: b.x, y: b.y + b.height },
    { x: b.x, y: b.y + b.height / 2 },
  ];
}

export function createEnvelopeDeformerSession(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  selection: SelectionState | null
): EnvelopeDeformerSession | null {
  const cap = captureLayerArtwork(project, frameIndex, preferredLayerId, selection);
  if (!cap) return null;
  const nodes = makeEnvelopeNodes(cap.bounds);
  return {
    layerId: cap.layerId,
    sourceCanvas: cap.canvas,
    sourceWidth: cap.bounds.width,
    sourceHeight: cap.bounds.height,
    sourceBounds: cap.bounds,
    hadSelection: cap.hadSelection,
    selection,
    nodes: nodes.map((p) => ({ ...p })),
    restNodes: nodes.map((p) => ({ ...p })),
  };
}

function evalSerendipity8Quad(nodes: Point[], u: number, v: number): Point {
  // Map u,v in [0,1] -> xi, eta in [-1,1]
  const xi = u * 2 - 1;
  const eta = v * 2 - 1;
  // Corners: 0=TL(-1,-1), 2=TR(1,-1), 4=BR(1,1), 6=BL(-1,1)
  // Mids: 1=TM(0,-1), 3=RM(1,0), 5=BM(0,1), 7=LM(-1,0)
  const w0 = 0.25 * (1 - xi) * (1 - eta) * (-xi - eta - 1);
  const w2 = 0.25 * (1 + xi) * (1 - eta) * (xi - eta - 1);
  const w4 = 0.25 * (1 + xi) * (1 + eta) * (xi + eta - 1);
  const w6 = 0.25 * (1 - xi) * (1 + eta) * (-xi + eta - 1);
  const w1 = 0.5 * (1 - xi * xi) * (1 - eta);
  const w3 = 0.5 * (1 + xi) * (1 - eta * eta);
  const w5 = 0.5 * (1 - xi * xi) * (1 + eta);
  const w7 = 0.5 * (1 - xi) * (1 - eta * eta);
  const ws = [w0, w1, w2, w3, w4, w5, w6, w7];
  let x = 0;
  let y = 0;
  for (let i = 0; i < 8; i++) {
    x += nodes[i].x * ws[i];
    y += nodes[i].y * ws[i];
  }
  return { x, y };
}

export function renderEnvelopeDeformerPreview(
  ctx: CanvasRenderingContext2D,
  session: EnvelopeDeformerSession
) {
  const cols = 12;
  const rows = 12;
  const stride = cols + 1;
  const sw = session.sourceWidth;
  const sh = session.sourceHeight;
  const srcGrid: Point[] = new Array((rows + 1) * stride);
  const dstGrid: Point[] = new Array((rows + 1) * stride);

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const idx = r * stride + c;
      srcGrid[idx] = { x: u * sw, y: v * sh };
      dstGrid[idx] = evalSerendipity8Quad(session.nodes, u, v);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;
      drawTexturedTriangle(
        ctx,
        session.sourceCanvas,
        srcGrid[i00].x, srcGrid[i00].y, srcGrid[i10].x, srcGrid[i10].y, srcGrid[i11].x, srcGrid[i11].y,
        dstGrid[i00].x, dstGrid[i00].y, dstGrid[i10].x, dstGrid[i10].y, dstGrid[i11].x, dstGrid[i11].y
      );
      drawTexturedTriangle(
        ctx,
        session.sourceCanvas,
        srcGrid[i00].x, srcGrid[i00].y, srcGrid[i11].x, srcGrid[i11].y, srcGrid[i01].x, srcGrid[i01].y,
        dstGrid[i00].x, dstGrid[i00].y, dstGrid[i11].x, dstGrid[i11].y, dstGrid[i01].x, dstGrid[i01].y
      );
    }
  }
}

export function drawEnvelopeDeformerOverlay(
  ctx: CanvasRenderingContext2D,
  session: EnvelopeDeformerSession,
  canvasWidth: number,
  activeIdx: number | null
) {
  const sf = Math.max(1, canvasWidth / 850);
  ctx.save();
  ctx.strokeStyle = 'rgba(228,228,231,0.8)';
  ctx.lineWidth = 2 * sf;
  const steps = 24;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const p = evalSerendipity8Quad(session.nodes, i / steps, 0);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  for (let i = 1; i <= steps; i++) {
    const p = evalSerendipity8Quad(session.nodes, 1, i / steps);
    ctx.lineTo(p.x, p.y);
  }
  for (let i = 1; i <= steps; i++) {
    const p = evalSerendipity8Quad(session.nodes, 1 - i / steps, 1);
    ctx.lineTo(p.x, p.y);
  }
  for (let i = 1; i <= steps; i++) {
    const p = evalSerendipity8Quad(session.nodes, 0, 1 - i / steps);
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.stroke();

  session.nodes.forEach((pt, idx) => {
    const active = activeIdx === idx;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 10 * sf, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#f59e0b' : idx % 2 === 0 ? '#18181b' : '#52525b';
    ctx.fill();
    ctx.lineWidth = 2.4 * sf;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  });
  ctx.restore();
}

export function bakeEnvelopeDeformerSession(
  project: Project,
  session: EnvelopeDeformerSession
): { dataUrl: string; canvas: HTMLCanvasElement } {
  const out = document.createElement('canvas');
  out.width = project.width;
  out.height = project.height;
  const ctx = out.getContext('2d');
  if (ctx) renderEnvelopeDeformerPreview(ctx, session);
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return { dataUrl, canvas: out };
}

// ============================================================================
// 5. DYNAMIC COLOR SWATCH PALETTE PROPAGATION
// ============================================================================

export function applyDynamicSwatchColorToFrames(
  frames: Frame[],
  swatchId: string,
  newHex: string
): Frame[] {
  return frames.map((frame) => {
    let changed = false;
    const nextEls = frame.elements.map((el) => {
      if (el.swatchId !== swatchId) return el;
      changed = true;
      if (el.type === 'fill' && el.dataUrl) {
        const [nr, ng, nb] = parseHexRgbTuple(newHex);
        const src = document.createElement('canvas');
        src.width = el.width || 1;
        src.height = el.height || 1;
        // Re-tint cached bitmap if loaded in DOM Image via offscreen canvas when possible
        const imgEl = new Image();
        imgEl.src = el.dataUrl;
        if (imgEl.complete && imgEl.naturalWidth > 0) {
          src.width = imgEl.naturalWidth;
          src.height = imgEl.naturalHeight;
          const sCtx = src.getContext('2d', { willReadFrequently: true });
          if (sCtx) {
            sCtx.drawImage(imgEl, 0, 0);
            const idata = sCtx.getImageData(0, 0, src.width, src.height);
            const d = idata.data;
            for (let k = 0; k < d.length; k += 4) {
              if (d[k + 3] > 0) {
                d[k] = nr;
                d[k + 1] = ng;
                d[k + 2] = nb;
              }
            }
            sCtx.putImageData(idata, 0, 0);
            const nextUrl = src.toDataURL('image/png');
            registerBitmapCanvas(nextUrl, src);
            return { ...el, fill: newHex, dataUrl: nextUrl };
          }
        }
        return { ...el, fill: newHex };
      }
      return {
        ...el,
        stroke: el.stroke !== 'transparent' ? newHex : el.stroke,
        fill: el.fill !== 'transparent' ? newHex : el.fill,
      };
    });
    return changed ? { ...frame, elements: nextEls } : frame;
  });
}

export function linkMatchingElementsToSwatch(
  elements: CanvasElement[],
  layerId: string,
  targetHex: string,
  swatchId: string,
  swatchColor: string
): { elements: CanvasElement[]; linkedCount: number } {
  const [tr, tg, tb] = parseHexRgbTuple(targetHex);
  let linkedCount = 0;
  const closeColor = (hex: string) => {
    if (!hex || hex === 'transparent') return false;
    const [r, g, b] = parseHexRgbTuple(hex);
    return Math.abs(r - tr) + Math.abs(g - tg) + Math.abs(b - tb) <= 75;
  };
  const next = elements.map((el) => {
    if (el.layerId !== layerId) return el;
    if (closeColor(el.stroke) || closeColor(el.fill)) {
      linkedCount++;
      return {
        ...el,
        swatchId,
        stroke: closeColor(el.stroke) ? swatchColor : el.stroke,
        fill: closeColor(el.fill) ? swatchColor : el.fill,
      };
    }
    return el;
  });
  return { elements: next, linkedCount };
}

// ============================================================================
// 6. COMPOSITOR NODES (Cutter, Auto-Patch, Glow, Bloom, Tone, Highlight)
// ============================================================================

let nodeScratchA: HTMLCanvasElement | null = null;
let nodeScratchB: HTMLCanvasElement | null = null;

function ensureNodeScratch(
  slot: 'a' | 'b',
  width: number,
  height: number
): HTMLCanvasElement {
  let c = slot === 'a' ? nodeScratchA : nodeScratchB;
  if (!c) {
    c = document.createElement('canvas');
    if (slot === 'a') nodeScratchA = c;
    else nodeScratchB = c;
  }
  if (c.width !== width || c.height !== height) {
    c.width = width;
    c.height = height;
  }
  return c;
}

export function applyCompositorNodesToLayerCanvas(
  layerCanvas: HTMLCanvasElement,
  layerId: string,
  width: number,
  height: number,
  allLayers: LayerMeta[],
  frameElements: CanvasElement[],
  nodes: CompositorNode[] | undefined
) {
  if (!nodes || nodes.length === 0) return;
  const activeNodes = nodes.filter((n) => n.enabled && n.targetLayerId === layerId);
  if (activeNodes.length === 0) return;

  const ctx = layerCanvas.getContext('2d');
  if (!ctx) return;

  for (const node of activeNodes) {
    if (node.kind === 'cutter' && node.matteLayerId) {
      const matteLayer = allLayers.find((l) => l.id === node.matteLayerId);
      if (!matteLayer) continue;
      const matteEls = frameElements.filter((el) => el.layerId === matteLayer.id);
      const mCanvas = ensureNodeScratch('a', width, height);
      const mCtx = mCanvas.getContext('2d');
      if (!mCtx) continue;
      mCtx.clearRect(0, 0, width, height);
      for (const el of matteEls) {
        if (!el.isInvisibleStroke) drawElement(mCtx, el);
      }
      ctx.save();
      ctx.globalCompositeOperation = node.invertMatte ? 'destination-out' : 'destination-in';
      ctx.drawImage(mCanvas, 0, 0);
      ctx.restore();
    } else if (node.kind === 'auto-patch') {
      // Auto-Patch extracts Color Art fills of target layer cleanly on top of joint line overlaps
      const colorEls = frameElements.filter(
        (el) =>
          el.layerId === layerId &&
          !el.isInvisibleStroke &&
          (el.subLayer === 'color-art' || el.type === 'fill' || el.type === 'lasso-fill')
      );
      if (colorEls.length > 0) {
        const pCanvas = ensureNodeScratch('a', width, height);
        const pCtx = pCanvas.getContext('2d');
        if (pCtx) {
          pCtx.clearRect(0, 0, width, height);
          for (const el of colorEls) drawElement(pCtx, el);
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.drawImage(pCanvas, 0, 0);
          ctx.restore();
        }
      }
    } else if (node.kind === 'glow' || node.kind === 'bloom') {
      const copy = ensureNodeScratch('a', width, height);
      const cCtx = copy.getContext('2d');
      if (!cCtx) continue;
      cCtx.clearRect(0, 0, width, height);
      cCtx.drawImage(layerCanvas, 0, 0);

      const radius = Math.max(2, node.radius ?? (node.kind === 'bloom' ? 18 : 14));
      const intensity = Math.max(0.1, Math.min(2, node.intensity ?? 0.85));

      ctx.save();
      ctx.globalCompositeOperation = node.kind === 'bloom' ? 'screen' : 'lighter';
      ctx.globalAlpha = Math.min(1, intensity * 0.75);
      ctx.filter = `blur(${radius}px)`;
      if (node.kind === 'glow' && node.color) {
        const tinted = ensureNodeScratch('b', width, height);
        const tCtx = tinted.getContext('2d');
        if (tCtx) {
          tCtx.clearRect(0, 0, width, height);
          tCtx.drawImage(copy, 0, 0);
          tCtx.globalCompositeOperation = 'source-in';
          tCtx.fillStyle = node.color;
          tCtx.fillRect(0, 0, width, height);
          tCtx.globalCompositeOperation = 'source-over';
          ctx.drawImage(tinted, 0, 0);
        }
      } else {
        ctx.drawImage(copy, 0, 0);
      }
      ctx.filter = 'none';
      ctx.restore();
    } else if (node.kind === 'tone' || node.kind === 'highlight') {
      // Directional interior matte (Tone = shaded edge, Highlight = lit edge)
      const ox = node.offsetX ?? (node.kind === 'tone' ? 10 : -8);
      const oy = node.offsetY ?? (node.kind === 'tone' ? 12 : -10);
      const radius = Math.max(0, node.radius ?? 4);
      const intensity = Math.max(0.05, Math.min(1, node.intensity ?? 0.45));
      const matteColor = node.color || (node.kind === 'tone' ? '#1e1b4b' : '#fffbeb');

      const invMatte = ensureNodeScratch('a', width, height);
      const imCtx = invMatte.getContext('2d');
      const maskOrig = ensureNodeScratch('b', width, height);
      const moCtx = maskOrig.getContext('2d');
      if (!imCtx || !moCtx) continue;

      moCtx.clearRect(0, 0, width, height);
      moCtx.drawImage(layerCanvas, 0, 0);

      // Build area inside layer that is NOT covered by shifted layer
      imCtx.clearRect(0, 0, width, height);
      imCtx.fillStyle = matteColor;
      imCtx.fillRect(0, 0, width, height);
      imCtx.save();
      imCtx.globalCompositeOperation = 'destination-out';
      if (radius > 0) imCtx.filter = `blur(${radius}px)`;
      imCtx.drawImage(maskOrig, -ox, -oy);
      imCtx.filter = 'none';
      imCtx.restore();

      // Clip shifted matte strictly inside original layer alpha
      ctx.save();
      ctx.globalCompositeOperation = node.kind === 'highlight' ? 'lighter' : 'source-atop';
      ctx.globalAlpha = intensity;
      ctx.drawImage(invMatte, 0, 0);
      ctx.restore();
    }
  }
}

// ============================================================================
// 7. MULTIPLANE 3D CAMERA PROJECTION
// ============================================================================

export function computeMultiplaneLayerTransform(
  layerZ: number,
  cam?: MultiplaneCameraConfig | null
): { scale: number; offsetX: number; offsetY: number; dofBlurPx: number } {
  if (!cam || !cam.enabled) {
    return { scale: 1, offsetX: 0, offsetY: 0, dofBlurPx: 0 };
  }
  const focal = Math.max(200, cam.focalLength || 600);
  const relZ = layerZ - cam.camZ;
  // Perspective scale: closer layers (positive relZ) appear larger; distant (negative relZ) smaller
  const denom = Math.max(120, focal - relZ);
  const scale = Math.max(0.2, Math.min(4, focal / denom));
  const parallax = scale;
  const offsetX = -cam.camX * parallax;
  const offsetY = -cam.camY * parallax;
  const dofBlurPx =
    cam.dofBlur > 0 ? Math.min(18, (Math.abs(relZ) / 140) * cam.dofBlur) : 0;

  return { scale, offsetX, offsetY, dofBlurPx };
}
