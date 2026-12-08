import {
  CanvasElement,
  LayerMeta,
  Point,
  Project,
  SelectionState,
} from '../types/animation';
import {
  copyFromActiveLayer,
  createEraseMaskElement,
  hexToRgb,
  registerBitmapCanvas,
  renderCompositeCanvas,
  renderSingleFrameLayers,
} from './canvasRenderer';

// ============================================================================
// 1. REAL PIXEL-SAMPLING WET MIXER BRUSH ENGINE
// ============================================================================

export interface WetMixerSession {
  width: number;
  height: number;
  srcData: Uint8ClampedArray;
  strokeCanvas: HTMLCanvasElement;
  radius: number;
  mixStrength: number; // 0.15..0.92 (how much canvas pigment stays loaded)
  paintLoad: number; // 0.08..0.85 (how much selected brush color injects)
  paintRgb: [number, number, number];
  carryR: number;
  carryG: number;
  carryB: number;
  carryA: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  hasPainted: boolean;
}

export function createWetMixerSession(
  project: Project,
  frameIndex: number,
  activeLayerId: string,
  startPt: Point,
  brushColor: string,
  brushSize: number,
  mixStrength: number = 0.72,
  paintLoad: number = 0.38
): WetMixerSession | null {
  const w = project.width;
  const h = project.height;
  const refCanvas = document.createElement('canvas');
  refCanvas.width = w;
  refCanvas.height = h;
  const refCtx = refCanvas.getContext('2d');
  if (!refCtx) return null;

  // Sample active layer first; if empty/transparent under brush, sample visible layers
  const activeLayer = project.layers.find((l) => l.id === activeLayerId);
  const frame = project.frames[frameIndex];
  if (activeLayer && frame) {
    const iso: LayerMeta = { ...activeLayer, visible: true, opacity: 1 };
    renderSingleFrameLayers(refCtx, w, h, [iso], frame.elements);
  }
  const activeAlphaCheck =
    refCtx.getImageData(
      Math.max(0, Math.min(w - 1, Math.round(startPt.x))),
      Math.max(0, Math.min(h - 1, Math.round(startPt.y))),
      1,
      1
    ).data[3] || 0;

  if (activeAlphaCheck < 12) {
    refCtx.clearRect(0, 0, w, h);
    renderCompositeCanvas(refCtx, w, h, {
      paperColor: project.paperColor,
      layers: project.layers,
      frames: project.frames,
      currentFrameIndex: frameIndex,
      onionSkin: false,
      showGrid: false,
    });
  }

  const srcData = refCtx.getImageData(0, 0, w, h).data;
  const sx = Math.max(0, Math.min(w - 1, Math.round(startPt.x)));
  const sy = Math.max(0, Math.min(h - 1, Math.round(startPt.y)));
  const off = (sy * w + sx) * 4;
  const paintRgb = hexToRgb(brushColor);
  const hasUnder = srcData[off + 3] > 18;

  const strokeCanvas = document.createElement('canvas');
  strokeCanvas.width = w;
  strokeCanvas.height = h;

  const session: WetMixerSession = {
    width: w,
    height: h,
    srcData,
    strokeCanvas,
    radius: Math.max(4, brushSize * 0.65),
    mixStrength: Math.max(0.15, Math.min(0.95, mixStrength)),
    paintLoad: Math.max(0.05, Math.min(0.95, paintLoad)),
    paintRgb,
    carryR: hasUnder ? srcData[off] : paintRgb[0],
    carryG: hasUnder ? srcData[off + 1] : paintRgb[1],
    carryB: hasUnder ? srcData[off + 2] : paintRgb[2],
    carryA: hasUnder ? srcData[off + 3] / 255 : 1,
    minX: w,
    minY: h,
    maxX: 0,
    maxY: 0,
    hasPainted: false,
  };

  stepWetMixerStroke(session, startPt, startPt);
  return session;
}

export function stepWetMixerStroke(
  session: WetMixerSession,
  fromPt: Point,
  toPt: Point
): void {
  const ctx = session.strokeCanvas.getContext('2d');
  if (!ctx) return;

  const r = Math.max(3.5, session.radius);
  const dist = Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y);
  const stepDist = Math.max(1.8, r * 0.28);
  const steps = Math.max(1, Math.min(48, Math.ceil(dist / stepDist)));

  for (let s = 1; s <= steps; s++) {
    const t = dist < 0.01 ? 1 : s / steps;
    const px = fromPt.x + (toPt.x - fromPt.x) * t;
    const py = fromPt.y + (toPt.y - fromPt.y) * t;

    const ix = Math.max(0, Math.min(session.width - 1, Math.round(px)));
    const iy = Math.max(0, Math.min(session.height - 1, Math.round(py)));
    const idx = (iy * session.width + ix) * 4;
    const underA = session.srcData[idx + 3] / 255;

    if (underA > 0.08) {
      const pickBlend = (1 - session.paintLoad) * session.mixStrength * 0.45;
      session.carryR =
        session.carryR * (1 - pickBlend - session.paintLoad * 0.25) +
        session.srcData[idx] * pickBlend +
        session.paintRgb[0] * (session.paintLoad * 0.25);
      session.carryG =
        session.carryG * (1 - pickBlend - session.paintLoad * 0.25) +
        session.srcData[idx + 1] * pickBlend +
        session.paintRgb[1] * (session.paintLoad * 0.25);
      session.carryB =
        session.carryB * (1 - pickBlend - session.paintLoad * 0.25) +
        session.srcData[idx + 2] * pickBlend +
        session.paintRgb[2] * (session.paintLoad * 0.25);
    } else {
      const dryBlend = session.paintLoad * 0.3;
      session.carryR = session.carryR * (1 - dryBlend) + session.paintRgb[0] * dryBlend;
      session.carryG = session.carryG * (1 - dryBlend) + session.paintRgb[1] * dryBlend;
      session.carryB = session.carryB * (1 - dryBlend) + session.paintRgb[2] * dryBlend;
    }

    const rr = Math.max(0, Math.min(255, Math.round(session.carryR)));
    const gg = Math.max(0, Math.min(255, Math.round(session.carryG)));
    const bb = Math.max(0, Math.min(255, Math.round(session.carryB)));

    const grad = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
    grad.addColorStop(0, `rgba(${rr},${gg},${bb},0.78)`);
    grad.addColorStop(0.55, `rgba(${rr},${gg},${bb},0.42)`);
    grad.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    // Fine bristle pigment streak inside dab
    const ang = dist > 0.1 ? Math.atan2(toPt.y - fromPt.y, toPt.x - fromPt.x) : 0;
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    ctx.strokeStyle = `rgba(${rr},${gg},${bb},0.34)`;
    ctx.lineWidth = Math.max(1, r * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - nx * r * 0.35, py - ny * r * 0.35);
    ctx.lineTo(px + nx * r * 0.35, py + ny * r * 0.35);
    ctx.stroke();

    session.minX = Math.min(session.minX, Math.floor(px - r - 2));
    session.minY = Math.min(session.minY, Math.floor(py - r - 2));
    session.maxX = Math.max(session.maxX, Math.ceil(px + r + 2));
    session.maxY = Math.max(session.maxY, Math.ceil(py + r + 2));
    session.hasPainted = true;
  }
}

export function bakeWetMixerSession(
  session: WetMixerSession,
  layerId: string,
  opacity: number
): CanvasElement | null {
  if (!session.hasPainted) return null;
  const x0 = Math.max(0, session.minX);
  const y0 = Math.max(0, session.minY);
  const x1 = Math.min(session.width, session.maxX);
  const y1 = Math.min(session.height, session.maxY);
  const bw = x1 - x0;
  const bh = y1 - y0;
  if (bw <= 1 || bh <= 1) return null;

  const crop = document.createElement('canvas');
  crop.width = bw;
  crop.height = bh;
  const cCtx = crop.getContext('2d');
  if (!cCtx) return null;
  cCtx.drawImage(session.strokeCanvas, x0, y0, bw, bh, 0, 0, bw, bh);
  const dataUrl = crop.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, crop);

  return {
    id: `wet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'bitmap',
    x: x0,
    y: y0,
    width: bw,
    height: bh,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity,
  };
}

// ============================================================================
// 2. MAGNETIC ELLIPSE & FRENCH CURVE GUIDE OVERLAY
// ============================================================================

export type EllipseGuideHandle = 'move' | 'rx' | 'ry' | 'rotate';

export interface EllipseGuideSession {
  enabled: boolean;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotationDeg: number;
  snapEnabled: boolean;
  activeHandle: EllipseGuideHandle | null;
}

export function createDefaultEllipseGuide(width: number, height: number): EllipseGuideSession {
  const minDim = Math.min(width, height);
  return {
    enabled: true,
    cx: Math.round(width * 0.5),
    cy: Math.round(height * 0.5),
    rx: Math.round(minDim * 0.28),
    ry: Math.round(minDim * 0.16),
    rotationDeg: -12,
    snapEnabled: true,
    activeHandle: null,
  };
}

export function getEllipseGuideHandles(guide: EllipseGuideSession): Record<EllipseGuideHandle, Point> {
  const rad = (guide.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rotOffset = Math.max(44, guide.ry + 36);
  return {
    move: { x: guide.cx, y: guide.cy },
    rx: { x: guide.cx + guide.rx * cos, y: guide.cy + guide.rx * sin },
    ry: { x: guide.cx - guide.ry * sin, y: guide.cy + guide.ry * cos },
    rotate: { x: guide.cx + rotOffset * sin, y: guide.cy - rotOffset * cos },
  };
}

export function hitTestEllipseGuideHandle(
  pt: Point,
  guide: EllipseGuideSession,
  tolerance: number
): EllipseGuideHandle | null {
  const handles = getEllipseGuideHandles(guide);
  const order: EllipseGuideHandle[] = ['rotate', 'rx', 'ry', 'move'];
  for (const h of order) {
    if (Math.hypot(pt.x - handles[h].x, pt.y - handles[h].y) <= tolerance) {
      return h;
    }
  }
  return null;
}

export function snapPointToEllipseGuide(
  pt: Point,
  guide: EllipseGuideSession
): Point {
  const rad = (guide.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = pt.x - guide.cx;
  const dy = pt.y - guide.cy;
  // Rotate into ellipse local axes
  const lx = dx * cos + dy * sin;
  const ly = -dx * sin + dy * cos;

  const rx = Math.max(12, guide.rx);
  const ry = Math.max(12, guide.ry);
  // Parametric projection + 4 iterative nearest-point steps
  let theta = Math.atan2(ly / ry, lx / rx);
  for (let i = 0; i < 4; i++) {
    const ex = rx * Math.cos(theta);
    const ey = ry * Math.sin(theta);
    const tx = -rx * Math.sin(theta);
    const ty = ry * Math.cos(theta);
    const lenSq = tx * tx + ty * ty || 1;
    const dTheta = ((lx - ex) * tx + (ly - ey) * ty) / lenSq;
    theta += dTheta * 0.85;
  }

  const pxLocal = rx * Math.cos(theta);
  const pyLocal = ry * Math.sin(theta);
  return {
    x: guide.cx + pxLocal * cos - pyLocal * sin,
    y: guide.cy + pxLocal * sin + pyLocal * cos,
  };
}

export function drawEllipseGuideOverlay(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  guide: EllipseGuideSession,
  showHandles: boolean
): void {
  const rad = (guide.rotationDeg * Math.PI) / 180;
  const lw = Math.max(1.5, canvasWidth / 520);
  const handles = getEllipseGuideHandles(guide);

  ctx.save();
  ctx.translate(guide.cx, guide.cy);
  ctx.rotate(rad);

  // Subtle translucent blueprint ellipse band
  ctx.strokeStyle = guide.snapEnabled
    ? 'rgba(56, 189, 248, 0.86)'
    : 'rgba(148, 163, 184, 0.6)';
  ctx.lineWidth = lw * 1.3;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(12, guide.rx), Math.max(12, guide.ry), 0, 0, Math.PI * 2);
  ctx.stroke();

  // Inner crosshairs inside ellipse
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = lw * 0.8;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(-guide.rx, 0);
  ctx.lineTo(guide.rx, 0);
  ctx.moveTo(0, -guide.ry);
  ctx.lineTo(0, guide.ry);
  ctx.stroke();
  ctx.restore();

  if (!showHandles) return;

  // Stem from center to rotate handle
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(guide.cx, guide.cy);
  ctx.lineTo(handles.rotate.x, handles.rotate.y);
  ctx.stroke();

  const hr = Math.max(7, canvasWidth / 115);
  const drawKnob = (pt: Point, fill: string, label?: string) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(2, lw);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (label) {
      ctx.font = `700 ${Math.max(10, Math.round(hr * 1.15))}px sans-serif`;
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText(label, pt.x + hr + 4, pt.y + 4);
    }
  };

  drawKnob(handles.move, '#38bdf8', 'Centro');
  drawKnob(handles.rx, '#fbbf24', 'Rx');
  drawKnob(handles.ry, '#34d399', 'Ry');
  drawKnob(handles.rotate, '#f472b6', 'Rotar');
  ctx.restore();
}

// ============================================================================
// 3. EYEDROPPER PRECISION LOUPE (9x9 Pixel Sampling Grid)
// ============================================================================

export interface EyedropperLoupeState {
  canvasX: number;
  canvasY: number;
  clientX: number;
  clientY: number;
  hex: string;
  prevHex: string;
  gridColors: string[]; // 9x9 = 81 hex colors
}

export function sampleEyedropperLoupe(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  canvasX: number,
  canvasY: number,
  clientX: number,
  clientY: number,
  prevHex: string
): EyedropperLoupeState {
  const cx = Math.max(0, Math.min(canvasWidth - 1, Math.round(canvasX)));
  const cy = Math.max(0, Math.min(canvasHeight - 1, Math.round(canvasY)));
  const gridRadius = 4; // 9x9
  const gridColors: string[] = [];
  let centerHex = prevHex;

  const x0 = cx - gridRadius;
  const y0 = cy - gridRadius;
  const img = ctx.getImageData(
    Math.max(0, x0),
    Math.max(0, y0),
    Math.min(canvasWidth - Math.max(0, x0), 9),
    Math.min(canvasHeight - Math.max(0, y0), 9)
  );
  const startOx = Math.max(0, x0);
  const startOy = Math.max(0, y0);

  for (let dy = -gridRadius; dy <= gridRadius; dy++) {
    for (let dx = -gridRadius; dx <= gridRadius; dx++) {
      const px = cx + dx;
      const py = cy + dy;
      if (px < 0 || px >= canvasWidth || py < 0 || py >= canvasHeight) {
        gridColors.push('#09090b');
        continue;
      }
      const lx = px - startOx;
      const ly = py - startOy;
      const idx = (ly * img.width + lx) * 4;
      const r = img.data[idx] ?? 0;
      const g = img.data[idx + 1] ?? 0;
      const b = img.data[idx + 2] ?? 0;
      const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      gridColors.push(hex);
      if (dx === 0 && dy === 0) {
        centerHex = hex;
      }
    }
  }

  return {
    canvasX: cx,
    canvasY: cy,
    clientX,
    clientY,
    hex: centerHex,
    prevHex,
    gridColors,
  };
}

// ============================================================================
// 4. LIVE SLIDE-TO-FILL SESSION (Drag Tolerance in Real Time)
// ============================================================================

export interface LiveFillSession {
  width: number;
  height: number;
  startX: number;
  startY: number;
  startClientX: number;
  fillHex: string;
  opacity: number;
  tolerance: number;
  srcData: Uint8ClampedArray;
  previewElement: CanvasElement | null;
}

export function runFloodFillFromBuffer(
  srcData: Uint8ClampedArray,
  w: number,
  h: number,
  layerId: string,
  sx: number,
  sy: number,
  fillHex: string,
  opacity: number,
  tolerance: number
): CanvasElement | null {
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return null;
  const startOffset = (sy * w + sx) * 4;
  const targetR = srcData[startOffset];
  const targetG = srcData[startOffset + 1];
  const targetB = srcData[startOffset + 2];
  const targetA = srcData[startOffset + 3];
  const [fillR, fillG, fillB] = hexToRgb(fillHex);

  const tol = Math.max(4, Math.min(125, Math.round(tolerance)));
  const matchesTarget = (idx: number) =>
    Math.abs(srcData[idx] - targetR) <= tol &&
    Math.abs(srcData[idx + 1] - targetG) <= tol &&
    Math.abs(srcData[idx + 2] - targetB) <= tol &&
    Math.abs(srcData[idx + 3] - targetA) <= tol;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;

  const outImg = outCtx.createImageData(w, h);
  const outData = outImg.data;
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
    if (!matchesTarget(pos * 4)) continue;

    let lx = x;
    while (lx > 0 && !visited[y * w + (lx - 1)] && matchesTarget((y * w + (lx - 1)) * 4)) lx--;
    let rx = x;
    while (rx < w - 1 && !visited[y * w + (rx + 1)] && matchesTarget((y * w + (rx + 1)) * 4)) rx++;

    if (lx < minX) minX = lx;
    if (rx > maxX) maxX = rx;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    let spanAbove = false;
    let spanBelow = false;

    for (let cx = lx; cx <= rx; cx++) {
      const p = y * w + cx;
      visited[p] = 1;
      const o = p * 4;
      outData[o] = fillR;
      outData[o + 1] = fillG;
      outData[o + 2] = fillB;
      outData[o + 3] = 255;

      if (y > 0) {
        const up = p - w;
        const upMatch = !visited[up] && matchesTarget(up * 4);
        if (!spanAbove && upMatch) {
          stack[sp++] = up;
          spanAbove = true;
        } else if (spanAbove && !upMatch) {
          spanAbove = false;
        }
      }
      if (y < h - 1) {
        const down = p + w;
        const downMatch = !visited[down] && matchesTarget(down * 4);
        if (!spanBelow && downMatch) {
          stack[sp++] = down;
          spanBelow = true;
        } else if (spanBelow && !downMatch) {
          spanBelow = false;
        }
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  // 1px fringe dilation so anti-aliased outlines have zero white halos
  const dilatePad = 1;
  const padMinX = Math.max(0, minX - dilatePad);
  const padMinY = Math.max(0, minY - dilatePad);
  const padMaxX = Math.min(w - 1, maxX + dilatePad);
  const padMaxY = Math.min(h - 1, maxY + dilatePad);

  for (let y = padMinY; y <= padMaxY; y++) {
    for (let x = padMinX; x <= padMaxX; x++) {
      const p = y * w + x;
      if (visited[p]) continue;
      if (
        (x > 0 && visited[p - 1]) ||
        (x < w - 1 && visited[p + 1]) ||
        (y > 0 && visited[p - w]) ||
        (y < h - 1 && visited[p + w])
      ) {
        const o = p * 4;
        outData[o] = fillR;
        outData[o + 1] = fillG;
        outData[o + 2] = fillB;
        outData[o + 3] = 200;
      }
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  const bw = padMaxX - padMinX + 1;
  const bh = padMaxY - padMinY + 1;
  const crop = document.createElement('canvas');
  crop.width = bw;
  crop.height = bh;
  const cropCtx = crop.getContext('2d');
  if (!cropCtx) return null;
  cropCtx.drawImage(outCanvas, padMinX, padMinY, bw, bh, 0, 0, bw, bh);
  const dataUrl = crop.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, crop);

  return {
    id: `fill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'fill',
    x: padMinX,
    y: padMinY,
    width: bw,
    height: bh,
    dataUrl,
    fill: fillHex,
    stroke: fillHex,
    strokeWidth: 0,
    opacity,
  };
}

export function createLiveFillSession(
  project: Project,
  frameIndex: number,
  activeLayerId: string,
  canvasX: number,
  canvasY: number,
  clientX: number,
  fillHex: string,
  opacity: number,
  initialTolerance: number = 38
): LiveFillSession | null {
  const w = project.width;
  const h = project.height;
  const sx = Math.floor(canvasX);
  const sy = Math.floor(canvasY);
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return null;

  const refCanvas = document.createElement('canvas');
  refCanvas.width = w;
  refCanvas.height = h;
  const refCtx = refCanvas.getContext('2d');
  if (!refCtx) return null;

  renderCompositeCanvas(refCtx, w, h, {
    paperColor: project.paperColor,
    layers: project.layers,
    frames: project.frames,
    currentFrameIndex: frameIndex,
    onionSkin: false,
    showGrid: false,
    showInvisibleStrokes: true,
  });

  const srcData = refCtx.getImageData(0, 0, w, h).data;
  const previewElement = runFloodFillFromBuffer(
    srcData,
    w,
    h,
    activeLayerId,
    sx,
    sy,
    fillHex,
    opacity,
    initialTolerance
  );

  return {
    width: w,
    height: h,
    startX: sx,
    startY: sy,
    startClientX: clientX,
    fillHex,
    opacity,
    tolerance: initialTolerance,
    srcData,
    previewElement,
  };
}

// ============================================================================
// 5. INSTANT SELECTION ACTIONS (Flip H, Duplicate In-Place, Drop Shadow)
// ============================================================================

export function buildFlippedSelectionElements(
  project: Project,
  frameIndex: number,
  activeLayerId: string,
  selection: SelectionState,
  onReady: (elementsToAppend: CanvasElement[]) => void
): boolean {
  const copied = copyFromActiveLayer(project, frameIndex, activeLayerId, selection);
  if (!copied) return false;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = copied.width;
    c.height = copied.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.translate(copied.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0);

    const eraseEl = createEraseMaskElement(activeLayerId, selection);
    const flippedEl: CanvasElement = {
      id: `sel-flip-${Date.now()}`,
      layerId: activeLayerId,
      type: 'bitmap',
      x: copied.x,
      y: copied.y,
      width: copied.width,
      height: copied.height,
      dataUrl: c.toDataURL('image/png'),
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    };
    onReady([eraseEl, flippedEl]);
  };
  img.src = copied.dataUrl;
  return true;
}

export function buildQuickShadowForSelection(
  project: Project,
  frameIndex: number,
  activeLayerId: string,
  selection: SelectionState,
  shadowColor: string,
  onReady: (shadowEl: CanvasElement) => void
): boolean {
  const copied = copyFromActiveLayer(project, frameIndex, activeLayerId, selection);
  if (!copied) return false;
  const img = new Image();
  img.onload = () => {
    const pad = 16;
    const c = document.createElement('canvas');
    c.width = copied.width + pad * 2;
    c.height = copied.height + pad * 2;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.filter = 'blur(5px)';
    ctx.drawImage(img, pad + 8, pad + 10);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = shadowColor;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.restore();

    const shadowEl: CanvasElement = {
      id: `sel-shadow-${Date.now()}`,
      layerId: activeLayerId,
      type: 'bitmap',
      x: copied.x - pad,
      y: copied.y - pad,
      width: c.width,
      height: c.height,
      dataUrl: c.toDataURL('image/png'),
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 0.42,
    };
    onReady(shadowEl);
  };
  img.src = copied.dataUrl;
  return true;
}
