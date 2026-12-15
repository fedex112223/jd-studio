import {
  CanvasElement,
  CropAspectPreset,
  LayerMeta,
  MarqueeShape,
  Point,
  PolygonFillMode,
  Project,
  ScatterKind,
  SelectionState,
} from '../types/animation';
import { registerBitmapCanvas, renderSingleFrameLayers } from './canvasRenderer';

// ============================================================================
// 1. MARQUEE SELECTION (RECTANGULAR & ELLIPTICAL)
// ============================================================================

export interface MarqueePreview {
  shape: MarqueeShape;
  start: Point;
  end: Point;
  lockSquare: boolean;
}

export function normalizeMarqueeRect(
  start: Point,
  end: Point,
  lockSquare: boolean
): { x: number; y: number; width: number; height: number } {
  let dx = end.x - start.x;
  let dy = end.y - start.y;
  if (lockSquare) {
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    dx = dx >= 0 ? side : -side;
    dy = dy >= 0 ? side : -side;
  }
  const x = Math.min(start.x, start.x + dx);
  const y = Math.min(start.y, start.y + dy);
  const width = Math.abs(dx);
  const height = Math.abs(dy);
  return { x, y, width, height };
}

export function buildMarqueeSelection(
  preview: MarqueePreview
): SelectionState | null {
  const { x, y, width, height } = normalizeMarqueeRect(
    preview.start,
    preview.end,
    preview.lockSquare
  );
  if (width < 6 || height < 6) return null;

  if (preview.shape === 'rect') {
    return {
      type: 'lasso',
      bounds: { x, y, width, height },
      polygon: [
        { x, y },
        { x: x + width, y },
        { x: x + width, y: y + height },
        { x, y: y + height },
      ],
    };
  }

  const cx = x + width / 2;
  const cy = y + height / 2;
  const rx = width / 2;
  const ry = height / 2;
  const steps = 44;
  const polygon: Point[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    polygon.push({
      x: cx + Math.cos(a) * rx,
      y: cy + Math.sin(a) * ry,
    });
  }
  return {
    type: 'lasso',
    bounds: { x, y, width, height },
    polygon,
  };
}

export function drawMarqueeOverlay(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  preview: MarqueePreview
) {
  const { x, y, width, height } = normalizeMarqueeRect(
    preview.start,
    preview.end,
    preview.lockSquare
  );
  if (width < 2 || height < 2) return;

  const lw = Math.max(2, canvasWidth / 380);
  ctx.save();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.beginPath();
  if (preview.shape === 'rect') {
    ctx.rect(x, y, width, height);
  } else {
    ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = lw;
  ctx.stroke();

  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = lw;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);

  const label = `${Math.round(width)}×${Math.round(height)} px`;
  const fontSize = Math.max(12, Math.round(canvasWidth / 62));
  ctx.font = `bold ${fontSize}px monospace`;
  const tw = ctx.measureText(label).width + 14;
  const th = fontSize + 10;
  const lx = x + width / 2 - tw / 2;
  const ly = Math.max(6, y - th - 6);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.beginPath();
  ctx.roundRect(lx, ly, tw, th, 6);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + width / 2, ly + th / 2);
  ctx.restore();
}

// ============================================================================
// 2. SMUDGE BRUSH (DIFUMINAR / DEDO MEZCLADOR)
// ============================================================================

export interface SmudgeSession {
  layerId: string;
  width: number;
  height: number;
  sourceCanvas: HTMLCanvasElement;
  workCanvas: HTMLCanvasElement;
  radius: number;
  strength: number; // 0.15..0.95
  pickup: Float32Array | null;
  pickupDiam: number;
}

export function createSmudgeSession(
  project: Project,
  frameIndex: number,
  layerId: string
): SmudgeSession | null {
  const layer = project.layers.find((l) => l.id === layerId);
  const frame = project.frames[frameIndex];
  if (!layer || !frame) return null;

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = project.width;
  sourceCanvas.height = project.height;
  const sCtx = sourceCanvas.getContext('2d');
  if (!sCtx) return null;

  const iso: LayerMeta = { ...layer, visible: true, opacity: 1 };
  renderSingleFrameLayers(sCtx, project.width, project.height, [iso], frame.elements);

  const workCanvas = document.createElement('canvas');
  workCanvas.width = project.width;
  workCanvas.height = project.height;
  workCanvas.getContext('2d')?.drawImage(sourceCanvas, 0, 0);

  return {
    layerId,
    width: project.width,
    height: project.height,
    sourceCanvas,
    workCanvas,
    radius: Math.max(24, Math.round(Math.min(project.width, project.height) * 0.055)),
    strength: 0.72,
    pickup: null,
    pickupDiam: 0,
  };
}

export function resetSmudgeSession(session: SmudgeSession) {
  const ctx = session.workCanvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, session.width, session.height);
  ctx.drawImage(session.sourceCanvas, 0, 0);
  session.pickup = null;
  session.pickupDiam = 0;
}

export function beginSmudgeStroke(session: SmudgeSession, pt: Point) {
  const ctx = session.workCanvas.getContext('2d');
  if (!ctx) return;
  const r = Math.max(8, Math.round(session.radius));
  const diam = r * 2 + 1;
  const sx = Math.round(pt.x) - r;
  const sy = Math.round(pt.y) - r;
  const buf = new Float32Array(diam * diam * 4);

  const cMinX = Math.max(0, sx);
  const cMinY = Math.max(0, sy);
  const cMaxX = Math.min(session.width, sx + diam);
  const cMaxY = Math.min(session.height, sy + diam);
  if (cMaxX > cMinX && cMaxY > cMinY) {
    const img = ctx.getImageData(cMinX, cMinY, cMaxX - cMinX, cMaxY - cMinY).data;
    const rw = cMaxX - cMinX;
    for (let y = cMinY; y < cMaxY; y++) {
      for (let x = cMinX; x < cMaxX; x++) {
        const sIdx = ((y - cMinY) * rw + (x - cMinX)) * 4;
        const bIdx = ((y - sy) * diam + (x - sx)) * 4;
        buf[bIdx] = img[sIdx];
        buf[bIdx + 1] = img[sIdx + 1];
        buf[bIdx + 2] = img[sIdx + 2];
        buf[bIdx + 3] = img[sIdx + 3];
      }
    }
  }
  session.pickup = buf;
  session.pickupDiam = diam;
}

export function stepSmudgeStroke(
  session: SmudgeSession,
  fromPt: Point,
  toPt: Point
) {
  const ctx = session.workCanvas.getContext('2d');
  if (!ctx || !session.pickup) return;

  const r = Math.max(8, Math.round(session.radius));
  const diam = r * 2 + 1;
  if (session.pickupDiam !== diam) {
    beginSmudgeStroke(session, fromPt);
    if (!session.pickup) return;
  }
  const pickup = session.pickup;
  const dist = Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y);
  const stepSize = Math.max(2, r * 0.22);
  const steps = Math.max(1, Math.min(18, Math.ceil(dist / stepSize)));
  const str = Math.max(0.15, Math.min(0.95, session.strength));

  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const cx = Math.round(fromPt.x + (toPt.x - fromPt.x) * t);
    const cy = Math.round(fromPt.y + (toPt.y - fromPt.y) * t);
    const sx = cx - r;
    const sy = cy - r;

    const cMinX = Math.max(0, sx);
    const cMinY = Math.max(0, sy);
    const cMaxX = Math.min(session.width, sx + diam);
    const cMaxY = Math.min(session.height, sy + diam);
    if (cMaxX <= cMinX || cMaxY <= cMinY) continue;

    const rw = cMaxX - cMinX;
    const rh = cMaxY - cMinY;
    const imgObj = ctx.getImageData(cMinX, cMinY, rw, rh);
    const data = imgObj.data;

    for (let y = cMinY; y < cMaxY; y++) {
      const dy = y - cy;
      for (let x = cMinX; x < cMaxX; x++) {
        const dx = x - cx;
        const d = Math.hypot(dx, dy);
        if (d >= r) continue;

        const norm = 1 - d / r;
        const falloff = norm * norm * (3 - 2 * norm);
        const deposit = falloff * str * 0.65;

        const dIdx = ((y - cMinY) * rw + (x - cMinX)) * 4;
        const bIdx = ((y - sy) * diam + (x - sx)) * 4;

        const dr = data[dIdx];
        const dg = data[dIdx + 1];
        const db = data[dIdx + 2];
        const da = data[dIdx + 3];

        const pr = pickup[bIdx];
        const pg = pickup[bIdx + 1];
        const pb = pickup[bIdx + 2];
        const pa = pickup[bIdx + 3];

        // Premultiplied-alpha style blend so transparent edges smudge cleanly without dark halos
        const outA = da * (1 - deposit) + pa * deposit;
        if (outA > 0.5) {
          const outR = (dr * da * (1 - deposit) + pr * pa * deposit) / outA;
          const outG = (dg * da * (1 - deposit) + pg * pa * deposit) / outA;
          const outB = (db * da * (1 - deposit) + pb * pa * deposit) / outA;
          data[dIdx] = Math.round(outR);
          data[dIdx + 1] = Math.round(outG);
          data[dIdx + 2] = Math.round(outB);
          data[dIdx + 3] = Math.round(outA);
        }

        // Refresh pickup buffer from canvas
        const keep = 0.78 * str;
        pickup[bIdx] = pr * keep + dr * (1 - keep);
        pickup[bIdx + 1] = pg * keep + dg * (1 - keep);
        pickup[bIdx + 2] = pb * keep + db * (1 - keep);
        pickup[bIdx + 3] = pa * keep + da * (1 - keep);
      }
    }

    ctx.putImageData(imgObj, cMinX, cMinY);
  }
}

export function bakeSmudgeSession(session: SmudgeSession): CanvasElement {
  const dataUrl = session.workCanvas.toDataURL('image/png');
  const clone = document.createElement('canvas');
  clone.width = session.width;
  clone.height = session.height;
  clone.getContext('2d')?.drawImage(session.workCanvas, 0, 0);
  registerBitmapCanvas(dataUrl, clone);
  return {
    id: `smudge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: session.layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width: session.width,
    height: session.height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

// ============================================================================
// 3. CLONE STAMP BRUSH (TAMPÓN DE CLONAR)
// ============================================================================

export interface CloneSession {
  layerId: string;
  width: number;
  height: number;
  sourceCanvas: HTMLCanvasElement;
  workCanvas: HTMLCanvasElement;
  sourceOrigin: Point | null;
  pickingSource: boolean;
  strokeOffset: Point | null;
  radius: number;
  opacity: number; // 0.2..1
  aligned: boolean;
}

export function createCloneSession(
  project: Project,
  frameIndex: number,
  layerId: string
): CloneSession | null {
  const layer = project.layers.find((l) => l.id === layerId);
  const frame = project.frames[frameIndex];
  if (!layer || !frame) return null;

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = project.width;
  sourceCanvas.height = project.height;
  const sCtx = sourceCanvas.getContext('2d');
  if (!sCtx) return null;

  const iso: LayerMeta = { ...layer, visible: true, opacity: 1 };
  renderSingleFrameLayers(sCtx, project.width, project.height, [iso], frame.elements);

  const workCanvas = document.createElement('canvas');
  workCanvas.width = project.width;
  workCanvas.height = project.height;
  workCanvas.getContext('2d')?.drawImage(sourceCanvas, 0, 0);

  return {
    layerId,
    width: project.width,
    height: project.height,
    sourceCanvas,
    workCanvas,
    sourceOrigin: {
      x: Math.round(project.width * 0.4),
      y: Math.round(project.height * 0.45),
    },
    pickingSource: true,
    strokeOffset: null,
    radius: Math.max(24, Math.round(Math.min(project.width, project.height) * 0.06)),
    opacity: 0.9,
    aligned: true,
  };
}

export function resetCloneSession(session: CloneSession) {
  const ctx = session.workCanvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, session.width, session.height);
  ctx.drawImage(session.sourceCanvas, 0, 0);
  session.strokeOffset = null;
}

export function stampCloneAt(session: CloneSession, pt: Point) {
  if (!session.sourceOrigin) return;
  if (!session.strokeOffset) {
    session.strokeOffset = {
      x: session.sourceOrigin.x - pt.x,
      y: session.sourceOrigin.y - pt.y,
    };
  }
  const offset = session.strokeOffset;
  const srcX = pt.x + offset.x;
  const srcY = pt.y + offset.y;

  const r = Math.max(8, Math.round(session.radius));
  const diam = r * 2 + 1;
  const sCtx = session.sourceCanvas.getContext('2d');
  const wCtx = session.workCanvas.getContext('2d');
  if (!sCtx || !wCtx) return;

  const dstMinX = Math.max(0, Math.round(pt.x) - r);
  const dstMinY = Math.max(0, Math.round(pt.y) - r);
  const dstMaxX = Math.min(session.width, Math.round(pt.x) + r + 1);
  const dstMaxY = Math.min(session.height, Math.round(pt.y) + r + 1);
  const rw = dstMaxX - dstMinX;
  const rh = dstMaxY - dstMinY;
  if (rw <= 1 || rh <= 1) return;

  const sMinX = Math.round(srcX) - (Math.round(pt.x) - dstMinX);
  const sMinY = Math.round(srcY) - (Math.round(pt.y) - dstMinY);

  const dstImg = wCtx.getImageData(dstMinX, dstMinY, rw, rh);
  const dstData = dstImg.data;
  const srcImg = sCtx.getImageData(
    Math.max(0, Math.min(session.width - 1, sMinX)),
    Math.max(0, Math.min(session.height - 1, sMinY)),
    Math.max(1, Math.min(rw, session.width - Math.max(0, sMinX))),
    Math.max(1, Math.min(rh, session.height - Math.max(0, sMinY)))
  );
  const srcData = srcImg.data;
  const srcW = srcImg.width;
  const srcH = srcImg.height;
  const sClampX = Math.max(0, sMinX);
  const sClampY = Math.max(0, sMinY);

  for (let y = dstMinY; y < dstMaxY; y++) {
    const dy = y - pt.y;
    const sy = sMinY + (y - dstMinY);
    if (sy < sClampY || sy >= sClampY + srcH) continue;
    for (let x = dstMinX; x < dstMaxX; x++) {
      const dx = x - pt.x;
      const d = Math.hypot(dx, dy);
      if (d >= r) continue;
      const sx = sMinX + (x - dstMinX);
      if (sx < sClampX || sx >= sClampX + srcW) continue;

      const norm = 1 - d / r;
      const feather = Math.min(1, norm * 2.2);
      const alpha = feather * session.opacity;

      const sIdx = ((sy - sClampY) * srcW + (sx - sClampX)) * 4;
      const sa = srcData[sIdx + 3];
      if (sa < 2) continue;

      const dIdx = ((y - dstMinY) * rw + (x - dstMinX)) * 4;
      const srcAlpha = (sa / 255) * alpha;
      const inv = 1 - srcAlpha;
      dstData[dIdx] = Math.round(srcData[sIdx] * srcAlpha + dstData[dIdx] * inv);
      dstData[dIdx + 1] = Math.round(srcData[sIdx + 1] * srcAlpha + dstData[dIdx + 1] * inv);
      dstData[dIdx + 2] = Math.round(srcData[sIdx + 2] * srcAlpha + dstData[dIdx + 2] * inv);
      dstData[dIdx + 3] = Math.min(255, Math.round(sa * alpha + dstData[dIdx + 3] * inv));
    }
  }
  wCtx.putImageData(dstImg, dstMinX, dstMinY);
}

export function bakeCloneSession(session: CloneSession): CanvasElement {
  const dataUrl = session.workCanvas.toDataURL('image/png');
  const clone = document.createElement('canvas');
  clone.width = session.width;
  clone.height = session.height;
  clone.getContext('2d')?.drawImage(session.workCanvas, 0, 0);
  registerBitmapCanvas(dataUrl, clone);
  return {
    id: `clone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: session.layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width: session.width,
    height: session.height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

// ============================================================================
// 4. INTERACTIVE CANVAS CROP TOOL (RECORTAR LIENZO)
// ============================================================================

export interface CropSession {
  x: number;
  y: number;
  width: number;
  height: number;
  aspect: CropAspectPreset;
  activeHandle: 'nw' | 'ne' | 'sw' | 'se' | 'move' | null;
}

export function createDefaultCropSession(w: number, h: number): CropSession {
  const padX = Math.round(w * 0.08);
  const padY = Math.round(h * 0.08);
  return {
    x: padX,
    y: padY,
    width: Math.max(64, w - padX * 2),
    height: Math.max(64, h - padY * 2),
    aspect: 'free',
    activeHandle: null,
  };
}

export function applyAspectToCrop(
  session: CropSession,
  aspect: CropAspectPreset,
  canvasW: number,
  canvasH: number
): CropSession {
  if (aspect === 'free') return { ...session, aspect };
  const ratio =
    aspect === '1:1' ? 1 : aspect === '16:9' ? 16 / 9 : aspect === '9:16' ? 9 / 16 : 4 / 3;
  const cx = session.x + session.width / 2;
  const cy = session.y + session.height / 2;
  let w = session.width;
  let h = Math.round(w / ratio);
  if (h > canvasH) {
    h = canvasH;
    w = Math.round(h * ratio);
  }
  if (w > canvasW) {
    w = canvasW;
    h = Math.round(w / ratio);
  }
  return {
    ...session,
    aspect,
    x: Math.max(0, Math.min(canvasW - w, Math.round(cx - w / 2))),
    y: Math.max(0, Math.min(canvasH - h, Math.round(cy - h / 2))),
    width: Math.max(64, Math.round(w)),
    height: Math.max(64, Math.round(h)),
  };
}

export function drawCropOverlay(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  session: CropSession
) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
  // Top, bottom, left, right darken masks
  ctx.fillRect(0, 0, canvasW, session.y);
  ctx.fillRect(0, session.y + session.height, canvasW, canvasH - (session.y + session.height));
  ctx.fillRect(0, session.y, session.x, session.height);
  ctx.fillRect(
    session.x + session.width,
    session.y,
    canvasW - (session.x + session.width),
    session.height
  );

  // Rule of thirds
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = Math.max(1, canvasW / 700);
  ctx.beginPath();
  for (const f of [1 / 3, 2 / 3]) {
    ctx.moveTo(session.x + session.width * f, session.y);
    ctx.lineTo(session.x + session.width * f, session.y + session.height);
    ctx.moveTo(session.x, session.y + session.height * f);
    ctx.lineTo(session.x + session.width, session.y + session.height * f);
  }
  ctx.stroke();

  // Crop border
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = Math.max(2.5, canvasW / 350);
  ctx.strokeRect(session.x, session.y, session.width, session.height);

  // Corner handles
  const hr = Math.max(9, canvasW / 90);
  const corners = [
    { x: session.x, y: session.y },
    { x: session.x + session.width, y: session.y },
    { x: session.x, y: session.y + session.height },
    { x: session.x + session.width, y: session.y + session.height },
  ];
  corners.forEach((c) => {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(2.5, canvasW / 360);
    ctx.beginPath();
    ctx.arc(c.x, c.y, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Dimensions pill
  const label = `${Math.round(session.width)} × ${Math.round(session.height)} px`;
  const fontSize = Math.max(13, Math.round(canvasW / 58));
  ctx.font = `bold ${fontSize}px monospace`;
  const tw = ctx.measureText(label).width + 18;
  const th = fontSize + 12;
  const cx = session.x + session.width / 2;
  const cy = Math.max(th / 2 + 8, session.y - th / 2 - 8);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(cx - tw / 2, cy - th / 2, tw, th, 8);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy);
  ctx.restore();
}

export function shiftElementsForCrop(
  elements: CanvasElement[],
  dx: number,
  dy: number
): CanvasElement[] {
  return elements.map((el) => ({
    ...el,
    x: el.x - dx,
    y: el.y - dy,
    endX: el.endX !== undefined ? el.endX - dx : undefined,
    endY: el.endY !== undefined ? el.endY - dy : undefined,
    points: el.points?.map((p) => ({ x: p.x - dx, y: p.y - dy })),
  }));
}

// ============================================================================
// 5. PRECISION RULER & PROTRACTOR (REGLA DE MEDICIÓN Y TRAZO)
// ============================================================================

export interface RulerSession {
  start: Point;
  end: Point;
  snap15: boolean;
  activeHandle: 'start' | 'end' | null;
}

export function createDefaultRulerSession(w: number, h: number): RulerSession {
  return {
    start: { x: Math.round(w * 0.25), y: Math.round(h * 0.52) },
    end: { x: Math.round(w * 0.75), y: Math.round(h * 0.42) },
    snap15: false,
    activeHandle: null,
  };
}

export function snapRulerEndpoint(anchor: Point, moving: Point, snap15: boolean): Point {
  if (!snap15) return moving;
  const dx = moving.x - anchor.x;
  const dy = moving.y - anchor.y;
  const len = Math.hypot(dx, dy);
  if (len < 4) return moving;
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const snappedRad = (Math.round(deg / 15) * 15 * Math.PI) / 180;
  return {
    x: anchor.x + Math.cos(snappedRad) * len,
    y: anchor.y + Math.sin(snappedRad) * len,
  };
}

export function getRulerMetrics(session: RulerSession) {
  const dx = session.end.x - session.start.x;
  const dy = session.end.y - session.start.y;
  const length = Math.hypot(dx, dy);
  const angleDeg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
  return { dx, dy, length, angleDeg };
}

export function drawRulerOverlay(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  session: RulerSession
) {
  const { start, end } = session;
  const { length, angleDeg } = getRulerMetrics(session);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.max(1, length);
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  ctx.save();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = Math.max(2.5, canvasW / 360);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  // Graduated tick marks every 25px
  const tickStep = 25;
  ctx.lineWidth = Math.max(1.5, canvasW / 540);
  for (let d = 0; d <= len; d += tickStep) {
    const isMajor = d % 100 === 0;
    const tLen = isMajor ? Math.max(12, canvasW / 65) : Math.max(6, canvasW / 120);
    const px = start.x + ux * d;
    const py = start.y + uy * d;
    ctx.beginPath();
    ctx.moveTo(px - nx * tLen * 0.5, py - ny * tLen * 0.5);
    ctx.lineTo(px + nx * tLen * 0.5, py + ny * tLen * 0.5);
    ctx.stroke();
  }

  // Endpoint knobs
  const kr = Math.max(9, canvasW / 92);
  [start, end].forEach((p, idx) => {
    const isAct = (idx === 0 && session.activeHandle === 'start') || (idx === 1 && session.activeHandle === 'end');
    ctx.fillStyle = isAct ? '#f59e0b' : '#0f172a';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = Math.max(2.5, canvasW / 380);
    ctx.beginPath();
    ctx.arc(p.x, p.y, kr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Floating measurement badge
  const mx = (start.x + end.x) / 2;
  const my = (start.y + end.y) / 2 - Math.max(24, canvasW / 35);
  const label = `${Math.round(length)} px · ${angleDeg.toFixed(1)}°`;
  const fontSize = Math.max(13, Math.round(canvasW / 58));
  ctx.font = `bold ${fontSize}px monospace`;
  const tw = ctx.measureText(label).width + 18;
  const th = fontSize + 12;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(mx - tw / 2, my - th / 2, tw, th, 8);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, mx, my);
  ctx.restore();
}

// ============================================================================
// 6. REGULAR POLYGON TOOL (N-SIDES: 3..16)
// ============================================================================

export interface PolygonPreview {
  center: Point;
  edge: Point;
  sides: number;
  fillMode: PolygonFillMode;
  strokeColor: string;
  strokeWidth: number;
  opacity: number;
}

export function computePolygonPoints(
  center: Point,
  edge: Point,
  sides: number
): Point[] {
  const safeSides = Math.max(3, Math.min(16, Math.round(sides)));
  const radius = Math.hypot(edge.x - center.x, edge.y - center.y);
  const startAngle = Math.atan2(edge.y - center.y, edge.x - center.x);
  const pts: Point[] = [];
  for (let i = 0; i < safeSides; i++) {
    const a = startAngle + (i / safeSides) * Math.PI * 2;
    pts.push({
      x: center.x + Math.cos(a) * radius,
      y: center.y + Math.sin(a) * radius,
    });
  }
  return pts;
}

export function drawPolygonOverlay(
  ctx: CanvasRenderingContext2D,
  preview: PolygonPreview
) {
  const pts = computePolygonPoints(preview.center, preview.edge, preview.sides);
  if (pts.length < 3) return;

  ctx.save();
  ctx.globalAlpha = preview.opacity;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();

  if (preview.fillMode === 'fill' || preview.fillMode === 'both') {
    ctx.fillStyle = preview.strokeColor;
    ctx.fill();
  }
  if (preview.fillMode === 'stroke' || preview.fillMode === 'both') {
    ctx.strokeStyle = preview.strokeColor;
    ctx.lineWidth = Math.max(1, preview.strokeWidth);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export function buildPolygonElements(
  preview: PolygonPreview,
  layerId: string
): CanvasElement[] {
  const pts = computePolygonPoints(preview.center, preview.edge, preview.sides);
  if (pts.length < 3) return [];
  const out: CanvasElement[] = [];
  const baseId = `poly-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (preview.fillMode === 'fill' || preview.fillMode === 'both') {
    out.push({
      id: `${baseId}-f`,
      layerId,
      type: 'lasso-fill',
      x: 0,
      y: 0,
      points: pts,
      fill: preview.strokeColor,
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: preview.opacity,
    });
  }
  if (preview.fillMode === 'stroke' || preview.fillMode === 'both') {
    out.push({
      id: `${baseId}-s`,
      layerId,
      type: 'path',
      x: 0,
      y: 0,
      points: [...pts, pts[0]],
      fill: 'transparent',
      stroke: preview.strokeColor,
      strokeWidth: preview.strokeWidth,
      opacity: preview.opacity,
      brushStyle: 'mechanical',
      taperStart: 1,
      taperEnd: 1,
    });
  }
  return out;
}

// ============================================================================
// 7. POLYLINE TOOL (POLILÍNEA DE SEGMENTOS RECTOS)
// ============================================================================

export interface PolylineOverlay {
  points: Point[];
  closed: boolean;
  fillClosed: boolean;
  color: string;
  strokeWidth: number;
  opacity: number;
}

export function drawPolylineOverlay(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  overlay: PolylineOverlay
) {
  if (overlay.points.length === 0) return;
  ctx.save();

  if (overlay.points.length >= 2) {
    ctx.save();
    ctx.globalAlpha = overlay.opacity;
    ctx.beginPath();
    ctx.moveTo(overlay.points[0].x, overlay.points[0].y);
    for (let i = 1; i < overlay.points.length; i++) {
      ctx.lineTo(overlay.points[i].x, overlay.points[i].y);
    }
    if (overlay.closed) ctx.closePath();

    if (overlay.closed && overlay.fillClosed && overlay.points.length >= 3) {
      ctx.fillStyle = overlay.color;
      ctx.fill();
    }
    ctx.strokeStyle = overlay.color;
    ctx.lineWidth = Math.max(1.5, overlay.strokeWidth);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  const kr = Math.max(6, canvasW / 120);
  overlay.points.forEach((pt, idx) => {
    ctx.fillStyle = idx === 0 ? '#10b981' : '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, canvasW / 400);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, kr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();
}

// ============================================================================
// 8. PIXEL ART BRUSH & ERASER (CUADRÍCULA NÍTIDA)
// ============================================================================

export interface PixelStrokePreview {
  cells: { gx: number; gy: number }[];
  cellSize: number;
  color: string;
  opacity: number;
  isEraser: boolean;
}

export function drawPixelStrokePreview(
  ctx: CanvasRenderingContext2D,
  preview: PixelStrokePreview
) {
  ctx.save();
  ctx.globalAlpha = preview.isEraser ? 0.55 : preview.opacity;
  ctx.fillStyle = preview.isEraser ? '#ef4444' : preview.color;
  for (const c of preview.cells) {
    ctx.fillRect(
      c.gx * preview.cellSize,
      c.gy * preview.cellSize,
      preview.cellSize,
      preview.cellSize
    );
  }
  ctx.restore();
}

export function drawPixelGridOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cellSize: number
) {
  if (cellSize < 6) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = cellSize; x < w; x += cellSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = cellSize; y < h; y += cellSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function bakePixelStroke(
  preview: PixelStrokePreview,
  width: number,
  height: number,
  layerId: string
): CanvasElement | null {
  if (preview.cells.length === 0) return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = preview.isEraser ? '#000000' : preview.color;
  for (const cell of preview.cells) {
    ctx.fillRect(
      cell.gx * preview.cellSize,
      cell.gy * preview.cellSize,
      preview.cellSize,
      preview.cellSize
    );
  }
  const dataUrl = c.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, c);
  return {
    id: `pix-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: preview.isEraser ? 'erase-mask' : 'bitmap',
    x: 0,
    y: 0,
    width,
    height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: preview.isEraser ? 1 : preview.opacity,
    ...(preview.isEraser ? { subLayer: 'all' as const } : {}),
  };
}

// ============================================================================
// 9. PARTICLE SCATTER BRUSH (PINCEL DE PARTÍCULAS FX)
// ============================================================================

export interface ScatterSession {
  kind: ScatterKind;
  spread: number; // 15..200 px
  density: number; // 1..10
  particleSize: number; // 4..36 px
  previewCanvas: HTMLCanvasElement;
  layerId: string;
}

export function createScatterStrokeCanvas(
  w: number,
  h: number,
  layerId: string,
  kind: ScatterKind,
  spread: number,
  density: number,
  particleSize: number
): ScatterSession {
  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = w;
  previewCanvas.height = h;
  return {
    kind,
    spread,
    density,
    particleSize,
    previewCanvas,
    layerId,
  };
}

export function stampScatterParticles(
  session: ScatterSession,
  pt: Point,
  baseColor: string,
  opacity: number
) {
  const ctx = session.previewCanvas.getContext('2d');
  if (!ctx) return;

  const confettiPalette = ['#f43f5e', '#f59e0b', '#10b981', '#38bdf8', '#a855f7', '#ec4899'];
  const count = Math.max(1, session.density);

  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * session.spread;
    const px = pt.x + Math.cos(ang) * dist;
    const py = pt.y + Math.sin(ang) * dist;
    const sz = Math.max(2, session.particleSize * (0.45 + Math.random() * 0.85));

    ctx.save();
    ctx.globalAlpha = opacity * (0.45 + Math.random() * 0.55);

    if (session.kind === 'sparks') {
      const a = Math.random() * Math.PI * 2;
      ctx.strokeStyle = baseColor;
      ctx.shadowColor = baseColor;
      ctx.shadowBlur = sz * 0.7;
      ctx.lineWidth = Math.max(1.5, sz * 0.22);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(a) * sz * 0.8, py - Math.sin(a) * sz * 0.8);
      ctx.lineTo(px + Math.cos(a) * sz * 0.8, py + Math.sin(a) * sz * 0.8);
      ctx.stroke();
    } else if (session.kind === 'stars') {
      ctx.fillStyle = baseColor;
      ctx.translate(px, py);
      ctx.rotate(Math.random() * Math.PI);
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const r = k % 2 === 0 ? sz : sz * 0.34;
        const sa = (k * Math.PI) / 4;
        if (k === 0) ctx.moveTo(Math.cos(sa) * r, Math.sin(sa) * r);
        else ctx.lineTo(Math.cos(sa) * r, Math.sin(sa) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (session.kind === 'bubbles') {
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = Math.max(1.5, sz * 0.14);
      ctx.beginPath();
      ctx.arc(px, py, sz * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha *= 0.65;
      ctx.beginPath();
      ctx.arc(px - sz * 0.22, py - sz * 0.22, Math.max(1, sz * 0.14), 0, Math.PI * 2);
      ctx.fill();
    } else if (session.kind === 'snow') {
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = Math.max(1.2, sz * 0.14);
      ctx.translate(px, py);
      for (let b = 0; b < 3; b++) {
        const ba = (b * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(ba) * sz * 0.75, -Math.sin(ba) * sz * 0.75);
        ctx.lineTo(Math.cos(ba) * sz * 0.75, Math.sin(ba) * sz * 0.75);
        ctx.stroke();
      }
    } else {
      // confetti
      ctx.fillStyle = confettiPalette[Math.floor(Math.random() * confettiPalette.length)];
      ctx.translate(px, py);
      ctx.rotate(Math.random() * Math.PI * 2);
      ctx.fillRect(-sz * 0.55, -sz * 0.28, sz * 1.1, sz * 0.56);
    }
    ctx.restore();
  }
}

export function bakeScatterSession(session: ScatterSession): CanvasElement {
  const w = session.previewCanvas.width;
  const h = session.previewCanvas.height;
  const dataUrl = session.previewCanvas.toDataURL('image/png');
  const clone = document.createElement('canvas');
  clone.width = w;
  clone.height = h;
  clone.getContext('2d')?.drawImage(session.previewCanvas, 0, 0);
  registerBitmapCanvas(dataUrl, clone);
  return {
    id: `scat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: session.layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width: w,
    height: h,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

// ============================================================================
// 10. COLOR ADJUSTMENT (HUE / SATURATION / BRIGHTNESS / CONTRAST / INVERT)
// ============================================================================

export interface ColorAdjustSession {
  layerId: string;
  width: number;
  height: number;
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  hue: number; // -180..180
  saturation: number; // 0..2
  brightness: number; // -100..100
  contrast: number; // -100..100
  invert: boolean;
}

export function createColorAdjustSession(
  project: Project,
  frameIndex: number,
  layerId: string
): ColorAdjustSession | null {
  const layer = project.layers.find((l) => l.id === layerId);
  const frame = project.frames[frameIndex];
  if (!layer || !frame) return null;

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = project.width;
  sourceCanvas.height = project.height;
  const sCtx = sourceCanvas.getContext('2d');
  if (!sCtx) return null;

  const iso: LayerMeta = { ...layer, visible: true, opacity: 1 };
  renderSingleFrameLayers(sCtx, project.width, project.height, [iso], frame.elements);

  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = project.width;
  outputCanvas.height = project.height;
  outputCanvas.getContext('2d')?.drawImage(sourceCanvas, 0, 0);

  return {
    layerId,
    width: project.width,
    height: project.height,
    sourceCanvas,
    outputCanvas,
    hue: 0,
    saturation: 1,
    brightness: 0,
    contrast: 0,
    invert: false,
  };
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hue2rgb(p: number, q: number, t: number): number {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

export function renderColorAdjustPreview(session: ColorAdjustSession) {
  const sCtx = session.sourceCanvas.getContext('2d');
  const oCtx = session.outputCanvas.getContext('2d');
  if (!sCtx || !oCtx) return;

  const w = session.width;
  const h = session.height;
  const srcImg = sCtx.getImageData(0, 0, w, h);
  const src = srcImg.data;
  const outImg = oCtx.createImageData(w, h);
  const out = outImg.data;

  const hueShift = session.hue / 360;
  const satMult = session.saturation;
  const brightAdd = session.brightness * 2.55;
  const contrastFactor =
    (259 * (session.contrast * 2.55 + 255)) /
    (255 * (259 - session.contrast * 2.55));
  const doHsl = Math.abs(session.hue) > 0.5 || Math.abs(satMult - 1) > 0.01;

  for (let i = 0; i < src.length; i += 4) {
    const a = src[i + 3];
    if (a === 0) {
      out[i + 3] = 0;
      continue;
    }

    let r = src[i];
    let g = src[i + 1];
    let b = src[i + 2];

    if (doHsl) {
      const [hh, ss, ll] = rgbToHsl(r, g, b);
      const nh = (hh + hueShift + 10) % 1;
      const ns = Math.max(0, Math.min(1, ss * satMult));
      [r, g, b] = hslToRgb(nh, ns, ll);
    }

    if (session.brightness !== 0) {
      r += brightAdd;
      g += brightAdd;
      b += brightAdd;
    }

    if (session.contrast !== 0) {
      r = contrastFactor * (r - 128) + 128;
      g = contrastFactor * (g - 128) + 128;
      b = contrastFactor * (b - 128) + 128;
    }

    if (session.invert) {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    }

    out[i] = Math.max(0, Math.min(255, Math.round(r)));
    out[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
    out[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
    out[i + 3] = a;
  }

  oCtx.putImageData(outImg, 0, 0);
}

export function bakeColorAdjustSession(session: ColorAdjustSession): CanvasElement {
  const dataUrl = session.outputCanvas.toDataURL('image/png');
  const clone = document.createElement('canvas');
  clone.width = session.width;
  clone.height = session.height;
  clone.getContext('2d')?.drawImage(session.outputCanvas, 0, 0);
  registerBitmapCanvas(dataUrl, clone);
  return {
    id: `hsl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: session.layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width: session.width,
    height: session.height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}
