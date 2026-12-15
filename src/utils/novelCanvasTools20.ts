import { ArtSubLayer, BrushStyle, CanvasElement, Point, Project } from '../types/animation';
import { registerBitmapCanvas, renderOrderedLayerElements } from './canvasRenderer';

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return [37, 99, 235];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h * 360, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(h + 1 / 3) * 255),
    Math.round(hue2rgb(h) * 255),
    Math.round(hue2rgb(h - 1 / 3) * 255),
  ];
}

function renderLayerToOffscreen(
  w: number,
  h: number,
  layerId: string,
  elements: CanvasElement[]
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  const layerEls = elements.filter((el) => el.layerId === layerId);
  if (layerEls.length === 0) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  renderOrderedLayerElements(
    ctx,
    w,
    h,
    { id: layerId, lineArtVisible: true, colorArtVisible: true },
    layerEls,
    false
  );
  return { canvas: c, ctx };
}

function computeNonZeroBBox(imgData: ImageData): { minX: number; minY: number; maxX: number; maxY: number } | null {
  const { data, width, height } = imgData;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return { minX, minY, maxX, maxY };
}

// ============================================================================
// 1. KALEIDOSCOPE LIVE DRAWING
// ============================================================================
export function computeKaleidoscopeStrokes(
  pts: Point[],
  center: Point,
  sectors: number,
  mirrorFold: boolean
): Point[][] {
  const count = Math.max(3, Math.min(16, Math.round(sectors)));
  const out: Point[][] = [];
  for (let s = 1; s < count; s++) {
    const ang = (s * Math.PI * 2) / count;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    out.push(
      pts.map((p) => {
        const dx = p.x - center.x;
        const dy = p.y - center.y;
        return {
          x: center.x + dx * cosA - dy * sinA,
          y: center.y + dx * sinA + dy * cosA,
        };
      })
    );
  }
  if (mirrorFold) {
    for (let s = 0; s < count; s++) {
      const ang = (s * Math.PI * 2) / count;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      out.push(
        pts.map((p) => {
          const dx = -(p.x - center.x);
          const dy = p.y - center.y;
          return {
            x: center.x + dx * cosA - dy * sinA,
            y: center.y + dx * sinA + dy * cosA,
          };
        })
      );
    }
  }
  return out;
}

// ============================================================================
// 2. PARALLEL HATCH RULER & 3. RADIAL FOCUS RULER
// ============================================================================
export function snapPointToParallelAngle(origin: Point, pt: Point, angleDeg: number): Point {
  const rad = (angleDeg * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  const proj = (pt.x - origin.x) * ux + (pt.y - origin.y) * uy;
  return {
    x: origin.x + ux * proj,
    y: origin.y + uy * proj,
  };
}

export function snapPointToRadialFocus(origin: Point, pt: Point, focus: Point): Point {
  const dx = origin.x - focus.x;
  const dy = origin.y - focus.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) return pt;
  const ux = dx / len;
  const uy = dy / len;
  const proj = (pt.x - focus.x) * ux + (pt.y - focus.y) * uy;
  return {
    x: focus.x + ux * proj,
    y: focus.y + uy * proj,
  };
}

// ============================================================================
// 4. MIRROR LASSO FILL
// ============================================================================
export function computeMirrorLassoPolygons(
  poly: Point[],
  axisX: number,
  axisY: number,
  mode: 'horizontal' | 'vertical' | 'quad'
): Point[][] {
  const out: Point[][] = [];
  if (mode === 'horizontal' || mode === 'quad') {
    out.push(poly.map((p) => ({ x: axisX * 2 - p.x, y: p.y })));
  }
  if (mode === 'vertical' || mode === 'quad') {
    out.push(poly.map((p) => ({ x: p.x, y: axisY * 2 - p.y })));
  }
  if (mode === 'quad') {
    out.push(poly.map((p) => ({ x: axisX * 2 - p.x, y: axisY * 2 - p.y })));
  }
  return out;
}

// ============================================================================
// 5. MAGIC COLOR ERASER (Flood-erase clicked color region on active layer)
// ============================================================================
export function performMagicColorErase(
  project: Project,
  frameIndex: number,
  activeLayerId: string,
  startX: number,
  startY: number,
  tolerance = 42
): CanvasElement | null {
  const frame = project.frames[frameIndex];
  if (!frame) return null;
  const w = project.width;
  const h = project.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return null;

  const off = renderLayerToOffscreen(w, h, activeLayerId, frame.elements);
  if (!off) return null;
  const srcData = off.ctx.getImageData(0, 0, w, h).data;
  const idx0 = (sy * w + sx) * 4;
  const tR = srcData[idx0];
  const tG = srcData[idx0 + 1];
  const tB = srcData[idx0 + 2];
  const tA = srcData[idx0 + 3];
  if (tA < 12) return null;

  const tol = Math.max(8, Math.min(120, tolerance));
  const matches = (o: number) =>
    srcData[o + 3] >= 12 &&
    Math.abs(srcData[o] - tR) <= tol &&
    Math.abs(srcData[o + 1] - tG) <= tol &&
    Math.abs(srcData[o + 2] - tB) <= tol &&
    Math.abs(srcData[o + 3] - tA) <= tol + 24;

  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  stack[sp++] = sy * w + sx;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  while (sp > 0) {
    const pos = stack[--sp];
    if (visited[pos]) continue;
    const x = pos % w;
    const y = (pos / w) | 0;
    if (!matches(pos * 4)) continue;
    let lx = x;
    while (lx > 0 && !visited[y * w + lx - 1] && matches((y * w + lx - 1) * 4)) lx--;
    let rx = x;
    while (rx < w - 1 && !visited[y * w + rx + 1] && matches((y * w + rx + 1) * 4)) rx++;
    if (lx < minX) minX = lx;
    if (rx > maxX) maxX = rx;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    let upSpan = false;
    let downSpan = false;
    for (let cx = lx; cx <= rx; cx++) {
      const p = y * w + cx;
      visited[p] = 1;
      if (y > 0) {
        const up = p - w;
        const m = !visited[up] && matches(up * 4);
        if (!upSpan && m) {
          stack[sp++] = up;
          upSpan = true;
        } else if (upSpan && !m) upSpan = false;
      }
      if (y < h - 1) {
        const dn = p + w;
        const m = !visited[dn] && matches(dn * 4);
        if (!downSpan && m) {
          stack[sp++] = dn;
          downSpan = true;
        } else if (downSpan && !m) downSpan = false;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const padMinX = Math.max(0, minX - 1);
  const padMinY = Math.max(0, minY - 1);
  const padMaxX = Math.min(w - 1, maxX + 1);
  const padMaxY = Math.min(h - 1, maxY + 1);
  const bw = padMaxX - padMinX + 1;
  const bh = padMaxY - padMinY + 1;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = bw;
  maskCanvas.height = bh;
  const maskCtx = maskCanvas.getContext('2d');
  if (!maskCtx) return null;
  const maskImg = maskCtx.createImageData(bw, bh);
  const md = maskImg.data;

  for (let y = padMinY; y <= padMaxY; y++) {
    for (let x = padMinX; x <= padMaxX; x++) {
      const p = y * w + x;
      const mo = ((y - padMinY) * bw + (x - padMinX)) * 4;
      if (visited[p]) {
        md[mo] = 0;
        md[mo + 1] = 0;
        md[mo + 2] = 0;
        md[mo + 3] = 255;
      } else if (
        (x > 0 && visited[p - 1]) ||
        (x < w - 1 && visited[p + 1]) ||
        (y > 0 && visited[p - w]) ||
        (y < h - 1 && visited[p + w])
      ) {
        md[mo] = 0;
        md[mo + 1] = 0;
        md[mo + 2] = 0;
        md[mo + 3] = 185;
      }
    }
  }
  maskCtx.putImageData(maskImg, 0, 0);

  const maskUrl = maskCanvas.toDataURL('image/png');
  registerBitmapCanvas(maskUrl, maskCanvas);

  return {
    id: `magice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: activeLayerId,
    type: 'erase-mask',
    x: padMinX,
    y: padMinY,
    width: bw,
    height: bh,
    dataUrl: maskUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
    subLayer: 'all',
  };
}

// ============================================================================
// 6. GRADIENT STROKE PEN (2-color smooth curve gradient)
// ============================================================================
export function bakeGradientStrokeElement(
  width: number,
  height: number,
  layerId: string,
  subLayer: ArtSubLayer,
  pts: Point[],
  startHex: string,
  endHex: string,
  strokeWidth: number,
  opacity: number
): CanvasElement | null {
  if (pts.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const pad = Math.ceil(strokeWidth + 6);
  const rx0 = Math.max(0, Math.floor(minX - pad));
  const ry0 = Math.max(0, Math.floor(minY - pad));
  const rx1 = Math.min(width, Math.ceil(maxX + pad));
  const ry1 = Math.min(height, Math.ceil(maxY + pad));
  const bw = Math.max(4, rx1 - rx0);
  const bh = Math.max(4, ry1 - ry0);

  const canvas = document.createElement('canvas');
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const [r0, g0, b0] = parseHexRgb(startHex);
  const [r1, g1, b1] = parseHexRgb(endHex);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (pts.length === 1) {
    ctx.fillStyle = startHex;
    ctx.beginPath();
    ctx.arc(pts[0].x - rx0, pts[0].y - ry0, Math.max(1, strokeWidth / 2), 0, Math.PI * 2);
    ctx.fill();
  } else {
    const n = pts.length;
    for (let i = 1; i < n; i++) {
      const t = i / (n - 1);
      const r = r0 + (r1 - r0) * t;
      const g = g0 + (g1 - g0) * t;
      const b = b0 + (b1 - b0) * t;
      // Subtle calligraphic taper at both ends
      const arch = 0.72 + 0.34 * Math.sin(t * Math.PI);
      ctx.strokeStyle = rgbToHex(r, g, b);
      ctx.lineWidth = Math.max(1.2, strokeWidth * arch);
      ctx.beginPath();
      ctx.moveTo(pts[i - 1].x - rx0, pts[i - 1].y - ry0);
      ctx.lineTo(pts[i].x - rx0, pts[i].y - ry0);
      ctx.stroke();
    }
  }

  return {
    id: `gradstroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'bitmap',
    x: rx0,
    y: ry0,
    width: bw,
    height: bh,
    dataUrl: canvas.toDataURL('image/png'),
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity,
    subLayer,
  };
}

// ============================================================================
// 7. TRIPLE PARALLEL RIBBON PEN
// ============================================================================
export function buildTripleParallelPaths(
  pts: Point[],
  spacing: number
): [Point[], Point[], Point[]] {
  if (pts.length < 2) return [pts, [], []];
  const left: Point[] = [];
  const right: Point[] = [];
  for (let i = 0; i < pts.length; i++) {
    const pPrev = pts[Math.max(0, i - 1)];
    const pNext = pts[Math.min(pts.length - 1, i + 1)];
    const dx = pNext.x - pPrev.x;
    const dy = pNext.y - pPrev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    left.push({ x: pts[i].x + nx * spacing, y: pts[i].y + ny * spacing });
    right.push({ x: pts[i].x - nx * spacing, y: pts[i].y - ny * spacing });
  }
  return [pts, left, right];
}

// ============================================================================
// 8. PIXEL MOSAIC BRUSH
// ============================================================================
export interface MosaicCell {
  gx: number;
  gy: number;
  color: string;
}

export function pickMosaicCellColor(baseHex: string, gx: number, gy: number): string {
  const [r, g, b] = parseHexRgb(baseHex);
  const [h, s, l] = rgbToHsl(r, g, b);
  const hash = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1;
  const hash2 = Math.abs(Math.sin(gx * 39.346 + gy * 11.135) * 24634.6345) % 1;
  const nextH = (h + (hash - 0.5) * 26 + 360) % 360;
  const nextL = Math.max(0.08, Math.min(0.92, l + (hash2 - 0.5) * 0.22));
  const [nr, ng, nb] = hslToRgb(nextH, s, nextL);
  return rgbToHex(nr, ng, nb);
}

export function bakePixelMosaicElement(
  cells: MosaicCell[],
  cellSize: number,
  width: number,
  height: number,
  layerId: string,
  subLayer: ArtSubLayer,
  opacity: number
): CanvasElement | null {
  if (cells.length === 0) return null;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (const c of cells) {
    const x0 = c.gx * cellSize;
    const y0 = c.gy * cellSize;
    if (x0 < minX) minX = x0;
    if (y0 < minY) minY = y0;
    if (x0 + cellSize > maxX) maxX = x0 + cellSize;
    if (y0 + cellSize > maxY) maxY = y0 + cellSize;
  }
  const padMinX = Math.max(0, Math.floor(minX));
  const padMinY = Math.max(0, Math.floor(minY));
  const bw = Math.max(2, Math.min(width - padMinX, Math.ceil(maxX - padMinX)));
  const bh = Math.max(2, Math.min(height - padMinY, Math.ceil(maxY - padMinY)));
  const canvas = document.createElement('canvas');
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  for (const c of cells) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.gx * cellSize - padMinX, c.gy * cellSize - padMinY, cellSize, cellSize);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(c.gx * cellSize - padMinX, c.gy * cellSize - padMinY, cellSize, Math.max(1, Math.floor(cellSize * 0.16)));
  }

  return {
    id: `mosaic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'bitmap',
    x: padMinX,
    y: padMinY,
    width: bw,
    height: bh,
    dataUrl: canvas.toDataURL('image/png'),
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity,
    subLayer,
  };
}

// ============================================================================
// 9. SPATTER PARTICLE SPRAYER SESSION
// ============================================================================
export interface SpatterSpraySession {
  width: number;
  height: number;
  layerId: string;
  subLayer: ArtSubLayer;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

export function createSpatterSpraySession(
  width: number,
  height: number,
  layerId: string,
  subLayer: ArtSubLayer
): SpatterSpraySession | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { width, height, layerId, subLayer, canvas, ctx };
}

export function stepSpatterSpray(
  sess: SpatterSpraySession,
  pt: Point,
  radius: number,
  colorHex: string,
  opacity: number
) {
  const ctx = sess.ctx;
  const [r, g, b] = parseHexRgb(colorHex);
  const spread = Math.max(10, radius * 2.2);

  // Soft misty halo
  const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, spread * 0.75);
  grad.addColorStop(0, `rgba(${r},${g},${b},${0.12 * opacity})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, spread * 0.75, 0, Math.PI * 2);
  ctx.fill();

  // Crisp multi-size spatter particles
  const count = Math.max(10, Math.min(36, Math.round(radius * 1.1)));
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.pow(Math.random(), 0.75) * spread;
    const px = pt.x + Math.cos(ang) * dist;
    const py = pt.y + Math.sin(ang) * dist;
    const pr = Math.max(0.6, (1 - dist / spread) * Math.max(2.2, radius * 0.22) * (0.4 + Math.random() * 0.9));
    ctx.fillStyle = `rgba(${r},${g},${b},${(0.4 + Math.random() * 0.55) * opacity})`;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function bakeSpatterSpray(sess: SpatterSpraySession): CanvasElement | null {
  const img = sess.ctx.getImageData(0, 0, sess.width, sess.height);
  const bbox = computeNonZeroBBox(img);
  if (!bbox) return null;
  const bw = bbox.maxX - bbox.minX + 1;
  const bh = bbox.maxY - bbox.minY + 1;
  const crop = document.createElement('canvas');
  crop.width = bw;
  crop.height = bh;
  const cCtx = crop.getContext('2d');
  if (!cCtx) return null;
  cCtx.drawImage(sess.canvas, bbox.minX, bbox.minY, bw, bh, 0, 0, bw, bh);
  return {
    id: `spatter-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: sess.layerId,
    type: 'bitmap',
    x: bbox.minX,
    y: bbox.minY,
    width: bw,
    height: bh,
    dataUrl: crop.toDataURL('image/png'),
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
    subLayer: sess.subLayer,
  };
}

// ============================================================================
// 10. TRIANGLE / 11. VECTOR ARROW / 12. COMIC SPEECH CLOUD DRAG BUILDERS
// ============================================================================
export function buildTriangleShapeElement(
  start: Point,
  end: Point,
  layerId: string,
  subLayer: ArtSubLayer,
  strokeColor: string,
  strokeWidth: number,
  opacity: number,
  brushStyle: BrushStyle
): CanvasElement {
  const minX = Math.min(start.x, end.x);
  const maxX = Math.max(start.x, end.x);
  const minY = Math.min(start.y, end.y);
  const maxY = Math.max(start.y, end.y);
  const top: Point = { x: (minX + maxX) / 2, y: minY };
  const br: Point = { x: maxX, y: maxY };
  const bl: Point = { x: minX, y: maxY };
  const pts: Point[] = [];
  const edges: [Point, Point][] = [
    [top, br],
    [br, bl],
    [bl, top],
  ];
  for (const [a, b] of edges) {
    for (let s = 0; s < 10; s++) {
      const t = s / 10;
      pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  pts.push({ ...top });
  return {
    id: `tri-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'path',
    x: 0,
    y: 0,
    points: pts,
    fill: 'transparent',
    stroke: strokeColor,
    strokeWidth,
    opacity,
    brushStyle,
    taperStart: 0.9,
    taperEnd: 0.9,
    subLayer,
  };
}

export function buildVectorArrowElements(
  start: Point,
  end: Point,
  layerId: string,
  subLayer: ArtSubLayer,
  strokeColor: string,
  strokeWidth: number,
  opacity: number,
  brushStyle: BrushStyle
): CanvasElement[] {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  const headLen = Math.max(14, Math.min(54, len * 0.28));
  const w1: Point = {
    x: end.x - Math.cos(ang - 0.5) * headLen,
    y: end.y - Math.sin(ang - 0.5) * headLen,
  };
  const w2: Point = {
    x: end.x - Math.cos(ang + 0.5) * headLen,
    y: end.y - Math.sin(ang + 0.5) * headLen,
  };
  const baseId = `arrow-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return [
    {
      id: `${baseId}-s`,
      layerId,
      type: 'path',
      x: 0,
      y: 0,
      points: [start, end],
      fill: 'transparent',
      stroke: strokeColor,
      strokeWidth,
      opacity,
      brushStyle,
      taperStart: 0.95,
      taperEnd: 0.95,
      subLayer,
    },
    {
      id: `${baseId}-h`,
      layerId,
      type: 'path',
      x: 0,
      y: 0,
      points: [w1, end, w2],
      fill: 'transparent',
      stroke: strokeColor,
      strokeWidth,
      opacity,
      brushStyle,
      taperStart: 0.9,
      taperEnd: 0.9,
      subLayer,
    },
  ];
}

export function buildSpeechCloudElement(
  start: Point,
  end: Point,
  layerId: string,
  subLayer: ArtSubLayer,
  strokeColor: string,
  strokeWidth: number,
  opacity: number,
  brushStyle: BrushStyle
): CanvasElement {
  const cx = (start.x + end.x) / 2;
  const cy = (start.y + end.y) / 2;
  const rx = Math.max(24, Math.abs(end.x - start.x) / 2);
  const ry = Math.max(18, Math.abs(end.y - start.y) / 2);
  const lobes = 10;
  const pts: Point[] = [];
  const totalSteps = lobes * 10;
  for (let i = 0; i <= totalSteps; i++) {
    const t = (i / totalSteps) * Math.PI * 2;
    const scallop = 0.86 + 0.16 * Math.abs(Math.sin(t * (lobes / 2)));
    pts.push({
      x: cx + Math.cos(t) * rx * scallop,
      y: cy + Math.sin(t) * ry * scallop,
    });
  }
  return {
    id: `cloud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'path',
    x: 0,
    y: 0,
    points: pts,
    fill: 'transparent',
    stroke: strokeColor,
    strokeWidth,
    opacity,
    brushStyle,
    taperStart: 0.92,
    taperEnd: 0.92,
    subLayer,
  };
}

// ============================================================================
// 13..19 LAYER INSTANT PRO PROCESSORS (7 genuine non-trivial layer ops)
// ============================================================================

// 13. Anime Cel Specular Highlight Rim Band
export function applyCelHighlightBandToLayer(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  highlightHex = '#ffffff'
): CanvasElement[] {
  const off = renderLayerToOffscreen(width, height, layerId, elements);
  if (!off) return elements;
  const src = off.ctx.getImageData(0, 0, width, height);
  const sd = src.data;

  // Find pixels inside alpha silhouette where pixel shifted (-6, -6) is outside (upper-left lit rim)
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const oCtx = out.getContext('2d');
  if (!oCtx) return elements;
  const oImg = oCtx.createImageData(width, height);
  const od = oImg.data;
  const [hr, hg, hb] = parseHexRgb(highlightHex === '#0f172a' ? '#ffffff' : highlightHex);
  const offX = 7;
  const offY = 7;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const a = sd[i + 3];
      if (a < 28) continue;
      const sx = x - offX;
      const sy = y - offY;
      const litEdge = sx < 0 || sy < 0 || sd[(sy * width + sx) * 4 + 3] < 24;
      if (litEdge) {
        od[i] = hr;
        od[i + 1] = hg;
        od[i + 2] = hb;
        od[i + 3] = Math.min(245, Math.round(a * 0.88));
      }
    }
  }
  oCtx.putImageData(oImg, 0, 0);
  const bbox = computeNonZeroBBox(oImg);
  if (!bbox) return elements;
  const bw = bbox.maxX - bbox.minX + 1;
  const bh = bbox.maxY - bbox.minY + 1;
  const crop = document.createElement('canvas');
  crop.width = bw;
  crop.height = bh;
  const cCtx = crop.getContext('2d');
  if (!cCtx) return elements;
  cCtx.drawImage(out, bbox.minX, bbox.minY, bw, bh, 0, 0, bw, bh);

  const el: CanvasElement = {
    id: `celrim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'bitmap',
    x: bbox.minX,
    y: bbox.minY,
    width: bw,
    height: bh,
    dataUrl: crop.toDataURL('image/png'),
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 0.9,
  };
  return [...elements, el];
}

// 14. Chromatic RGB Fringe Outline
export function applyChromaticOutlineToLayer(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  const off = renderLayerToOffscreen(width, height, layerId, elements);
  if (!off) return elements;
  const img = off.ctx.getImageData(0, 0, width, height);
  const bbox = computeNonZeroBBox(img);
  if (!bbox) return elements;

  const shift = 6;
  const bw = Math.min(width, bbox.maxX - bbox.minX + 1 + shift * 2);
  const bh = Math.min(height, bbox.maxY - bbox.minY + 1 + shift * 2);
  const rx0 = Math.max(0, bbox.minX - shift);
  const ry0 = Math.max(0, bbox.minY - shift);

  const tintCopy = (rgb: string, dx: number, dy: number): string => {
    const c = document.createElement('canvas');
    c.width = bw;
    c.height = bh;
    const ctx = c.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(off.canvas, rx0, ry0, bw, bh, dx, dy, bw, bh);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = rgb;
    ctx.fillRect(0, 0, bw, bh);
    return c.toDataURL('image/png');
  };

  const cyanUrl = tintCopy('#06b6d4', -shift, 0);
  const magUrl = tintCopy('#ec4899', shift, 0);

  const now = Date.now();
  const cyanEl: CanvasElement = {
    id: `chroma-c-${now}`,
    layerId,
    type: 'bitmap',
    x: rx0,
    y: ry0,
    width: bw,
    height: bh,
    dataUrl: cyanUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 0.55,
  };
  const magEl: CanvasElement = {
    id: `chroma-m-${now}`,
    layerId,
    type: 'bitmap',
    x: rx0,
    y: ry0,
    width: bw,
    height: bh,
    dataUrl: magUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 0.55,
  };

  // Place cyan & magenta silhouettes behind existing layer elements
  const idxFirst = elements.findIndex((el) => el.layerId === layerId);
  if (idxFirst < 0) return elements;
  const next = [...elements];
  next.splice(idxFirst, 0, cyanEl, magEl);
  return next;
}

// 15. Clean & Unify Fine Sketch Strokes
export function cleanAndMergeSketchStrokes(
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  return elements.map((el) => {
    if (el.layerId !== layerId || el.isEraser || el.type !== 'path' || !el.points || el.points.length < 3) {
      return el;
    }
    // Smooth points & boost faint sketch opacity/width into clean ink line
    const pts = el.points;
    const smoothed: Point[] = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      smoothed.push({
        x: (pts[i - 1].x + pts[i].x * 2 + pts[i + 1].x) / 4,
        y: (pts[i - 1].y + pts[i].y * 2 + pts[i + 1].y) / 4,
      });
    }
    smoothed.push(pts[pts.length - 1]);
    return {
      ...el,
      points: smoothed,
      opacity: Math.max(0.85, Math.min(1, el.opacity * 1.35)),
      brushStyle: el.brushStyle === 'pencil' || el.brushStyle === 'sakuga-genga' ? 'anime-lineart' : el.brushStyle,
      strokeWidth: Math.max(2.5, el.strokeWidth),
    };
  });
}

// 16. Auto Manga Halftone Shadow Silhouette
export function applyHalftoneShadowToLayer(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  shadowHex = '#0f172a'
): CanvasElement[] {
  const off = renderLayerToOffscreen(width, height, layerId, elements);
  if (!off) return elements;
  const img = off.ctx.getImageData(0, 0, width, height);
  const bbox = computeNonZeroBBox(img);
  if (!bbox) return elements;

  const offX = 14;
  const offY = 14;
  const bw = Math.min(width, bbox.maxX - bbox.minX + 1 + offX * 2);
  const bh = Math.min(height, bbox.maxY - bbox.minY + 1 + offY * 2);
  const rx0 = Math.max(0, bbox.minX);
  const ry0 = Math.max(0, bbox.minY);

  const canvas = document.createElement('canvas');
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return elements;

  ctx.drawImage(off.canvas, rx0, ry0, bw, bh, offX, offY, bw, bh);
  ctx.globalCompositeOperation = 'source-in';

  // Halftone dot pattern tile
  const patC = document.createElement('canvas');
  patC.width = 10;
  patC.height = 10;
  const pCtx = patC.getContext('2d');
  if (pCtx) {
    pCtx.fillStyle = shadowHex;
    pCtx.beginPath();
    pCtx.arc(2.5, 2.5, 2.1, 0, Math.PI * 2);
    pCtx.arc(7.5, 7.5, 2.1, 0, Math.PI * 2);
    pCtx.fill();
    const pat = ctx.createPattern(patC, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, bw, bh);
    }
  }

  const shadowEl: CanvasElement = {
    id: `halftonesh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'bitmap',
    x: rx0,
    y: ry0,
    width: bw,
    height: bh,
    dataUrl: canvas.toDataURL('image/png'),
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 0.72,
  };
  const idxFirst = elements.findIndex((el) => el.layerId === layerId);
  const next = [...elements];
  next.splice(Math.max(0, idxFirst), 0, shadowEl);
  return next;
}

// 17. Perspective Extrude 2.5D Solid Block
export function applyPerspectiveExtrude2DToLayer(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  depthHex = '#334155'
): CanvasElement[] {
  const off = renderLayerToOffscreen(width, height, layerId, elements);
  if (!off) return elements;
  const img = off.ctx.getImageData(0, 0, width, height);
  const bbox = computeNonZeroBBox(img);
  if (!bbox) return elements;

  const steps = 16;
  const bw = Math.min(width, bbox.maxX - bbox.minX + 1 + steps + 6);
  const bh = Math.min(height, bbox.maxY - bbox.minY + 1 + steps + 6);
  const rx0 = Math.max(0, bbox.minX);
  const ry0 = Math.max(0, bbox.minY);

  const canvas = document.createElement('canvas');
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return elements;

  const sil = document.createElement('canvas');
  sil.width = bw;
  sil.height = bh;
  const sCtx = sil.getContext('2d');
  if (!sCtx) return elements;
  sCtx.drawImage(off.canvas, rx0, ry0, bw, bh, 0, 0, bw, bh);
  sCtx.globalCompositeOperation = 'source-in';
  const [dr, dg, db] = parseHexRgb(depthHex);
  sCtx.fillStyle = rgbToHex(dr * 0.45, dg * 0.45, db * 0.55);
  sCtx.fillRect(0, 0, bw, bh);

  for (let i = steps; i >= 1; i--) {
    ctx.globalAlpha = 0.85;
    ctx.drawImage(sil, i, i);
  }

  const extrudeEl: CanvasElement = {
    id: `extrude-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'bitmap',
    x: rx0,
    y: ry0,
    width: bw,
    height: bh,
    dataUrl: canvas.toDataURL('image/png'),
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 0.9,
  };
  const idxFirst = elements.findIndex((el) => el.layerId === layerId);
  const next = [...elements];
  next.splice(Math.max(0, idxFirst), 0, extrudeEl);
  return next;
}

// 18. Harmonize Layer Colors Around Anchor Color
export function harmonizeLayerColorsToAnchor(
  layerId: string,
  elements: CanvasElement[],
  anchorHex: string
): CanvasElement[] {
  const [ar, ag, ab] = parseHexRgb(anchorHex);
  const [anchorHue] = rgbToHsl(ar, ag, ab);
  const snapHex = (hex: string, idxShift: number): string => {
    if (!hex || hex === 'transparent') return hex;
    const [r, g, b] = parseHexRgb(hex);
    const [, s, l] = rgbToHsl(r, g, b);
    const targetHue = (anchorHue + (idxShift % 3) * 32) % 360;
    const [nr, ng, nb] = hslToRgb(targetHue, Math.max(0.28, s), l);
    return rgbToHex(nr, ng, nb);
  };

  let idx = 0;
  return elements.map((el) => {
    if (el.layerId !== layerId || el.isEraser) return el;
    idx++;
    return {
      ...el,
      stroke: snapHex(el.stroke, idx),
      fill: snapHex(el.fill, idx + 1),
    };
  });
}

// 19. Bake Vertical Symmetry on Layer (Completes mirrored half of layer artwork)
export function bakeVerticalSymmetryOnLayer(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  const axisX = width / 2;
  const now = Date.now();
  const mirrored: CanvasElement[] = [];

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    if (el.layerId !== layerId) continue;
    if (el.type === 'path' || el.type === 'lasso-fill') {
      if (!el.points) continue;
      mirrored.push({
        ...el,
        id: `symbake-${now}-${i}`,
        points: el.points.map((p) => ({ x: axisX * 2 - p.x, y: p.y })),
        pointWidths: el.pointWidths ? [...el.pointWidths] : undefined,
      });
    } else if (el.type === 'circle' || el.type === 'star') {
      mirrored.push({
        ...el,
        id: `symbake-${now}-${i}`,
        x: axisX * 2 - el.x,
      });
    } else if (el.type === 'line') {
      mirrored.push({
        ...el,
        id: `symbake-${now}-${i}`,
        x: axisX * 2 - el.x,
        endX: axisX * 2 - (el.endX ?? el.x),
      });
    } else if (el.type === 'rect') {
      mirrored.push({
        ...el,
        id: `symbake-${now}-${i}`,
        x: axisX * 2 - el.x - (el.width ?? 0),
      });
    } else if ((el.type === 'bitmap' || el.type === 'fill') && el.dataUrl) {
      const bw = el.width ?? width;
      const bh = el.height ?? height;
      const img = document.createElement('canvas');
      img.width = bw;
      img.height = bh;
      const ctx = img.getContext('2d');
      const tmp = new Image();
      tmp.src = el.dataUrl;
      if (ctx && tmp.complete && tmp.naturalWidth > 0) {
        ctx.translate(bw, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(tmp, 0, 0, bw, bh);
        mirrored.push({
          ...el,
          id: `symbake-${now}-${i}`,
          x: axisX * 2 - el.x - bw,
          dataUrl: img.toDataURL('image/png'),
        });
      }
    }
  }

  return [...elements, ...mirrored];
}
