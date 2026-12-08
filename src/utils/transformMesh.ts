import { MotionPathMode, MotionPathShape, Point, Project, SelectionState } from '../types/animation';
import { drawElement, getCachedBitmap, registerBitmapCanvas } from './canvasRenderer';

export type TransformMode = 'uniform' | 'free' | 'perspective' | 'warp' | 'building' | 'tube' | 'planet';

export interface TransformSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  sourceWidth: number;
  sourceHeight: number;
  sourceBounds: { x: number; y: number; width: number; height: number };
  hadSelection: boolean;
  selection: SelectionState | null;
  mode: TransformMode;
  /** 4 corners in order: [TL, TR, BR, BL] */
  corners: [Point, Point, Point, Point];
  /** 3x3 grid of 9 points (row-major) for warp mode */
  warpPoints: Point[];
}

export function createInitialQuad(bounds: {
  x: number;
  y: number;
  width: number;
  height: number;
}): [Point, Point, Point, Point] {
  const { x, y, width: w, height: h } = bounds;
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

export function createInitialWarpPoints(bounds: {
  x: number;
  y: number;
  width: number;
  height: number;
}): Point[] {
  const pts: Point[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      pts.push({
        x: bounds.x + (c / 2) * bounds.width,
        y: bounds.y + (r / 2) * bounds.height,
      });
    }
  }
  return pts;
}

/**
 * Captures either the current selection or the tight bounding box of artwork on activeLayerId.
 */
export function captureLayerArtwork(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  selection: SelectionState | null,
  strictLayerOnly = false
): {
  canvas: HTMLCanvasElement;
  layerId: string;
  bounds: { x: number; y: number; width: number; height: number };
  hadSelection: boolean;
} | null {
  const frame = project.frames[frameIndex];
  if (!frame) return null;

  const w = project.width;
  const h = project.height;

  let targetLayerId = preferredLayerId;
  let layerEls = frame.elements.filter((el) => el.layerId === targetLayerId);
  if (layerEls.length === 0 && !selection && !strictLayerOnly) {
    for (const l of [...project.layers].reverse()) {
      if (!l.visible) continue;
      const cand = frame.elements.filter((el) => el.layerId === l.id);
      if (cand.length > 0) {
        targetLayerId = l.id;
        layerEls = cand;
        break;
      }
    }
  }
  if (layerEls.length === 0) return null;

  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = w;
  fullCanvas.height = h;
  const fCtx = fullCanvas.getContext('2d');
  if (!fCtx) return null;

  for (const el of layerEls) {
    drawElement(fCtx, el);
  }

  if (selection) {
    const b = selection.bounds;
    const bx = Math.max(0, Math.floor(b.x));
    const by = Math.max(0, Math.floor(b.y));
    const bw = Math.max(2, Math.min(w - bx, Math.ceil(b.width)));
    const bh = Math.max(2, Math.min(h - by, Math.ceil(b.height)));

    const crop = document.createElement('canvas');
    crop.width = bw;
    crop.height = bh;
    const cCtx = crop.getContext('2d');
    if (!cCtx) return null;

    if (selection.type === 'lasso' && selection.polygon && selection.polygon.length > 2) {
      cCtx.save();
      cCtx.beginPath();
      cCtx.moveTo(selection.polygon[0].x - bx, selection.polygon[0].y - by);
      for (let i = 1; i < selection.polygon.length; i++) {
        cCtx.lineTo(selection.polygon[i].x - bx, selection.polygon[i].y - by);
      }
      cCtx.closePath();
      cCtx.clip();
      cCtx.drawImage(fullCanvas, bx, by, bw, bh, 0, 0, bw, bh);
      cCtx.restore();
    } else if (selection.type === 'wand') {
      const maskCanvas = getCachedBitmap(selection.maskDataUrl);
      if (maskCanvas) {
        cCtx.drawImage(fullCanvas, bx, by, bw, bh, 0, 0, bw, bh);
        cCtx.globalCompositeOperation = 'destination-in';
        cCtx.drawImage(maskCanvas, 0, 0, bw, bh);
      } else {
        cCtx.drawImage(fullCanvas, bx, by, bw, bh, 0, 0, bw, bh);
      }
    }

    return {
      canvas: crop,
      layerId: targetLayerId,
      bounds: { x: bx, y: by, width: bw, height: bh },
      hadSelection: true,
    };
  }

  const data = fCtx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 6) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const pad = 6;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);

  const bw = Math.max(8, maxX - minX + 1);
  const bh = Math.max(8, maxY - minY + 1);

  const crop = document.createElement('canvas');
  crop.width = bw;
  crop.height = bh;
  const cCtx = crop.getContext('2d');
  if (!cCtx) return null;
  cCtx.drawImage(fullCanvas, minX, minY, bw, bh, 0, 0, bw, bh);

  return {
    canvas: crop,
    layerId: targetLayerId,
    bounds: { x: minX, y: minY, width: bw, height: bh },
    hadSelection: false,
  };
}

export function createTransformSession(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  selection: SelectionState | null,
  mode: TransformMode = 'free'
): TransformSession | null {
  const captured = captureLayerArtwork(project, frameIndex, preferredLayerId, selection);
  if (!captured) return null;

  return {
    layerId: captured.layerId,
    sourceCanvas: captured.canvas,
    sourceWidth: captured.bounds.width,
    sourceHeight: captured.bounds.height,
    sourceBounds: captured.bounds,
    hadSelection: captured.hadSelection,
    selection,
    mode,
    corners: createInitialQuad(captured.bounds),
    warpPoints: createInitialWarpPoints(captured.bounds),
  };
}

function evalHomographyQuad(corners: [Point, Point, Point, Point], u: number, v: number): Point {
  const [p0, p1, p2, p3] = corners;
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const dy3 = p0.y - p1.y + p2.y - p3.y;

  const bilinear = () => {
    const topX = p0.x + (p1.x - p0.x) * u;
    const topY = p0.y + (p1.y - p0.y) * u;
    const botX = p3.x + (p2.x - p3.x) * u;
    const botY = p3.y + (p2.y - p3.y) * u;
    return {
      x: topX + (botX - topX) * v,
      y: topY + (botY - topY) * v,
    };
  };

  if (Math.abs(dx3) < 1e-4 && Math.abs(dy3) < 1e-4) {
    return {
      x: p0.x + (p1.x - p0.x) * u + (p3.x - p0.x) * v,
      y: p0.y + (p1.y - p0.y) * u + (p3.y - p0.y) * v,
    };
  }

  const denom = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(denom) < 1e-4) return bilinear();

  const g = (dx3 * dy2 - dx2 * dy3) / denom;
  const h = (dx1 * dy3 - dx3 * dy1) / denom;
  const w = g * u + h * v + 1;
  if (w <= 0.08) return bilinear();

  const a = p1.x - p0.x + g * p1.x;
  const b = p3.x - p0.x + h * p3.x;
  const c = p0.x;
  const d = p1.y - p0.y + g * p1.y;
  const e = p3.y - p0.y + h * p3.y;
  const f = p0.y;

  return {
    x: (a * u + b * v + c) / w,
    y: (d * u + e * v + f) / w,
  };
}

function evalWarpGrid(warpPoints: Point[], u: number, v: number): Point {
  const b0 = (t: number) => (1 - t) * (1 - 2 * t);
  const b1 = (t: number) => 4 * t * (1 - t);
  const b2 = (t: number) => t * (2 * t - 1);

  const bu = [b0(u), b1(u), b2(u)];
  const bv = [b0(v), b1(v), b2(v)];

  let x = 0;
  let y = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const weight = bv[r] * bu[c];
      const pt = warpPoints[r * 3 + c];
      x += pt.x * weight;
      y += pt.y * weight;
    }
  }
  return { x, y };
}

export function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  u2: number,
  v2: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const du1 = u1 - u0;
  const dv1 = v1 - v0;
  const du2 = u2 - u0;
  const dv2 = v2 - v0;
  const det = du1 * dv2 - du2 * dv1;
  if (Math.abs(det) < 1e-4) return;

  const dx1 = x1 - x0;
  const dy1 = y1 - y0;
  const dx2 = x2 - x0;
  const dy2 = y2 - y0;

  const a = (dx1 * dv2 - dx2 * dv1) / det;
  const b = (dy1 * dv2 - dy2 * dv1) / det;
  const c = (du1 * dx2 - du2 * dx1) / det;
  const d = (du1 * dy2 - du2 * dy1) / det;
  const e = x0 - a * u0 - c * v0;
  const f = y0 - b * u0 - d * v0;

  const cx = (x0 + x1 + x2) / 3;
  const cy = (y0 + y1 + y2) / 3;
  const expand = (px: number, py: number) => {
    const vx = px - cx;
    const vy = py - cy;
    const len = Math.hypot(vx, vy) || 1;
    return [px + (vx / len) * 0.65, py + (vy / len) * 0.65];
  };
  const [ex0, ey0] = expand(x0, y0);
  const [ex1, ey1] = expand(x1, y1);
  const [ex2, ey2] = expand(x2, y2);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ex0, ey0);
  ctx.lineTo(ex1, ey1);
  ctx.lineTo(ex2, ey2);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

function evalBuildingGrid(corners: [Point, Point, Point, Point], u: number, v: number): Point {
  const topX = corners[0].x + (corners[1].x - corners[0].x) * u;
  const topY = corners[0].y + (corners[1].y - corners[0].y) * u;
  const botX = corners[3].x + (corners[2].x - corners[3].x) * u;
  const botY = corners[3].y + (corners[2].y - corners[3].y) * u;
  const taper = 1 - v * 0.18;
  const midX = topX + (botX - topX) * v;
  const midY = topY + (botY - topY) * v;
  return {
    x: midX + (u - 0.5) * (botX - topX) * taper,
    y: midY,
  };
}

function evalTubeGrid(corners: [Point, Point, Point, Point], u: number, v: number): Point {
  const p0 = corners[0], p1 = corners[1], p2 = corners[2], p3 = corners[3];
  const cx = (p0.x + p1.x + p2.x + p3.x) / 4;
  const cy = (p0.y + p1.y + p2.y + p3.y) / 4;
  const width = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const height = Math.hypot(p3.y - p0.y, p3.x - p0.x);
  const angle = (u - 0.5) * Math.PI;
  const radius = width / Math.PI;
  return {
    x: cx + Math.sin(angle) * radius,
    y: cy + (v - 0.5) * height + Math.cos(angle) * (height * 0.12),
  };
}

function evalPlanetGrid(corners: [Point, Point, Point, Point], u: number, v: number): Point {
  const p0 = corners[0], p1 = corners[1], p2 = corners[2], p3 = corners[3];
  const cx = (p0.x + p1.x + p2.x + p3.x) / 4;
  const cy = (p0.y + p1.y + p2.y + p3.y) / 4;
  const R = Math.min(Math.hypot(p1.x - p0.x, p1.y - p0.y), Math.hypot(p3.y - p0.y, p3.x - p0.x)) / 2;
  const lon = (u - 0.5) * Math.PI;
  const lat = (v - 0.5) * Math.PI;
  return {
    x: cx + R * Math.cos(lat) * Math.sin(lon),
    y: cy + R * Math.sin(lat),
  };
}

export function renderTransformPreview(ctx: CanvasRenderingContext2D, session: TransformSession) {
  const cols = 12;
  const rows = 12;
  const sw = session.sourceWidth;
  const sh = session.sourceHeight;
  const stride = cols + 1;

  const dstGrid: Point[] = new Array((rows + 1) * stride);
  const srcGrid: Point[] = new Array((rows + 1) * stride);

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const idx = r * stride + c;
      srcGrid[idx] = { x: u * sw, y: v * sh };
      dstGrid[idx] =
        session.mode === 'warp'
          ? evalWarpGrid(session.warpPoints, u, v)
          : session.mode === 'building'
          ? evalBuildingGrid(session.corners, u, v)
          : session.mode === 'tube'
          ? evalTubeGrid(session.corners, u, v)
          : session.mode === 'planet'
          ? evalPlanetGrid(session.corners, u, v)
          : evalHomographyQuad(session.corners, u, v);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;

      const s00 = srcGrid[i00];
      const s10 = srcGrid[i10];
      const s01 = srcGrid[i01];
      const s11 = srcGrid[i11];

      const d00 = dstGrid[i00];
      const d10 = dstGrid[i10];
      const d01 = dstGrid[i01];
      const d11 = dstGrid[i11];

      drawTexturedTriangle(
        ctx,
        session.sourceCanvas,
        s00.x, s00.y, s10.x, s10.y, s11.x, s11.y,
        d00.x, d00.y, d10.x, d10.y, d11.x, d11.y
      );
      drawTexturedTriangle(
        ctx,
        session.sourceCanvas,
        s00.x, s00.y, s11.x, s11.y, s01.x, s01.y,
        d00.x, d00.y, d11.x, d11.y, d01.x, d01.y
      );
    }
  }
}

export function bakeTransformSession(
  project: Project,
  session: TransformSession
): { dataUrl: string; canvas: HTMLCanvasElement } {
  const out = document.createElement('canvas');
  out.width = project.width;
  out.height = project.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    renderTransformPreview(ctx, session);
  }
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return { dataUrl, canvas: out };
}

export function getQuadCenter(corners: [Point, Point, Point, Point]): Point {
  return {
    x: (corners[0].x + corners[1].x + corners[2].x + corners[3].x) / 4,
    y: (corners[0].y + corners[1].y + corners[2].y + corners[3].y) / 4,
  };
}

export function normalizeUniformQuad(
  corners: [Point, Point, Point, Point],
  aspectRatio?: number
): [Point, Point, Point, Point] {
  const center = getQuadCenter(corners);
  const topVecX = corners[1].x - corners[0].x;
  const topVecY = corners[1].y - corners[0].y;
  const width = Math.max(12, Math.hypot(topVecX, topVecY));
  const leftVecX = corners[3].x - corners[0].x;
  const leftVecY = corners[3].y - corners[0].y;
  const height = aspectRatio
    ? Math.max(12, width / Math.max(0.05, aspectRatio))
    : Math.max(12, Math.hypot(leftVecX, leftVecY));

  const ang = Math.atan2(topVecY, topVecX);
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const vx = -uy;
  const vy = ux;
  const hw = width / 2;
  const hh = height / 2;

  return [
    { x: center.x - ux * hw - vx * hh, y: center.y - uy * hw - vy * hh },
    { x: center.x + ux * hw - vx * hh, y: center.y + uy * hw - vy * hh },
    { x: center.x + ux * hw + vx * hh, y: center.y + uy * hw + vy * hh },
    { x: center.x - ux * hw + vx * hh, y: center.y - uy * hw + vy * hh },
  ];
}

export function scaleQuadUniformFromCorner(
  corners: [Point, Point, Point, Point],
  handleIdx: number,
  pointerPt: Point
): [Point, Point, Point, Point] {
  const oppIdx = (handleIdx + 2) % 4;
  const anchor = corners[oppIdx];
  const cur = corners[handleIdx];
  const diagX = cur.x - anchor.x;
  const diagY = cur.y - anchor.y;
  const origLen = Math.hypot(diagX, diagY);
  if (origLen < 1e-3) return corners;

  const ux = diagX / origLen;
  const uy = diagY / origLen;
  const proj = (pointerPt.x - anchor.x) * ux + (pointerPt.y - anchor.y) * uy;
  const minDiag = 24;
  const newLen = Math.max(minDiag, proj);
  const scale = newLen / origLen;

  return corners.map((c) => ({
    x: anchor.x + (c.x - anchor.x) * scale,
    y: anchor.y + (c.y - anchor.y) * scale,
  })) as [Point, Point, Point, Point];
}

export function getRotateHandlePos(
  corners: [Point, Point, Point, Point],
  canvasWidth: number
): Point {
  const topMid = {
    x: (corners[0].x + corners[1].x) / 2,
    y: (corners[0].y + corners[1].y) / 2,
  };
  const dx = corners[1].x - corners[0].x;
  const dy = corners[1].y - corners[0].y;
  const len = Math.hypot(dx, dy) || 1;
  // Outward perpendicular (upwards relative to top edge)
  const nx = dy / len;
  const ny = -dx / len;
  const dist = Math.max(36, canvasWidth * 0.045);
  return {
    x: topMid.x + nx * dist,
    y: topMid.y + ny * dist,
  };
}

export function drawTransformOverlay(
  ctx: CanvasRenderingContext2D,
  session: TransformSession,
  canvasWidth: number,
  activeHandleIndex: number | 'rotate' | 'move' | null
) {
  const scaleFactor = Math.max(1, canvasWidth / 850);
  const lineW = 2.2 * scaleFactor;
  const handleR = 11 * scaleFactor;

  ctx.save();
  if (session.mode === 'warp') {
    // Draw 3x3 curved mesh lines
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.75)';
    ctx.lineWidth = lineW;
    const steps = 16;
    for (let r = 0; r < 3; r++) {
      const v = r / 2;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const pt = evalWarpGrid(session.warpPoints, s / steps, v);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
    for (let c = 0; c < 3; c++) {
      const u = c / 2;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const pt = evalWarpGrid(session.warpPoints, u, s / steps);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // Draw 9 warp handles
    session.warpPoints.forEach((pt, idx) => {
      const active = activeHandleIndex === idx;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, handleR, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#f59e0b' : '#2563eb';
      ctx.fill();
      ctx.lineWidth = 2.5 * scaleFactor;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    });
  } else {
    const [p0, p1, p2, p3] = session.corners;
    // Subtle perspective grid inside quad
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
    ctx.lineWidth = 1.4 * scaleFactor;
    for (const t of [0.333, 0.666]) {
      const top = evalHomographyQuad(session.corners, t, 0);
      const bot = evalHomographyQuad(session.corners, t, 1);
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(bot.x, bot.y);
      ctx.stroke();

      const left = evalHomographyQuad(session.corners, 0, t);
      const right = evalHomographyQuad(session.corners, 1, t);
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.stroke();
    }

    // Outer boundary
    ctx.strokeStyle =
      session.mode === 'perspective'
        ? '#7c3aed'
        : session.mode === 'uniform'
        ? '#e4e4e7'
        : '#2563eb';
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    ctx.stroke();

    // Rotation handle stalk
    const topMid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
    const rotPos = getRotateHandlePos(session.corners, canvasWidth);
    ctx.beginPath();
    ctx.moveTo(topMid.x, topMid.y);
    ctx.lineTo(rotPos.x, rotPos.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(rotPos.x, rotPos.y, handleR * 0.95, 0, Math.PI * 2);
    ctx.fillStyle = activeHandleIndex === 'rotate' ? '#f59e0b' : '#10b981';
    ctx.fill();
    ctx.lineWidth = 2.5 * scaleFactor;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // 4 corner handles
    session.corners.forEach((pt, idx) => {
      const active = activeHandleIndex === idx;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, handleR, 0, Math.PI * 2);
      ctx.fillStyle = active
        ? '#f59e0b'
        : session.mode === 'perspective'
        ? '#7c3aed'
        : session.mode === 'uniform'
        ? '#27272a'
        : '#2563eb';
      ctx.fill();
      ctx.lineWidth = 2.5 * scaleFactor;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    });
  }
  ctx.restore();
}

function catmullRomPoint(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function buildMotionSplineSamples(
  start: Point,
  end: Point,
  controlPoints: Point[]
): { pts: Point[]; cum: number[]; totalLen: number } {
  const anchors = [start, ...controlPoints, end];
  if (anchors.length <= 2) {
    const len = Math.hypot(end.x - start.x, end.y - start.y);
    return { pts: [start, end], cum: [0, len], totalLen: len };
  }

  const n = anchors.length;
  const firstPad: Point = {
    x: 2 * anchors[0].x - anchors[1].x,
    y: 2 * anchors[0].y - anchors[1].y,
  };
  const lastPad: Point = {
    x: 2 * anchors[n - 1].x - anchors[n - 2].x,
    y: 2 * anchors[n - 1].y - anchors[n - 2].y,
  };
  const padded = [firstPad, ...anchors, lastPad];

  const samples: Point[] = [anchors[0]];
  const segSteps = 18;
  for (let i = 1; i < padded.length - 2; i++) {
    const p0 = padded[i - 1];
    const p1 = padded[i];
    const p2 = padded[i + 1];
    const p3 = padded[i + 2];
    for (let s = 1; s <= segSteps; s++) {
      samples.push(catmullRomPoint(p0, p1, p2, p3, s / segSteps));
    }
  }

  const cum: number[] = [0];
  let totalLen = 0;
  for (let i = 1; i < samples.length; i++) {
    totalLen += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y);
    cum.push(totalLen);
  }
  return { pts: samples, cum, totalLen };
}

export function isMotionShapeClosed(shape: MotionPathShape): boolean {
  return shape === 'circle' || shape === 'square' || shape === 'figure8' || shape === 'star';
}

export function sampleMotionPositionAtT(
  shape: MotionPathShape,
  start: Point,
  end: Point,
  controlPoints: Point[],
  t: number
): Point {
  const clamped = Math.max(0, Math.min(1, t));

  if (shape === 'line') {
    return {
      x: start.x + (end.x - start.x) * clamped,
      y: start.y + (end.y - start.y) * clamped,
    };
  }

  if (shape === 'circle') {
    const radius = Math.max(18, Math.hypot(start.x - end.x, start.y - end.y));
    const baseAngle = Math.atan2(start.y - end.y, start.x - end.x);
    const angle = baseAngle + clamped * Math.PI * 2;
    return {
      x: end.x + Math.cos(angle) * radius,
      y: end.y + Math.sin(angle) * radius,
    };
  }

  if (shape === 'spiral') {
    const radius = Math.max(24, Math.hypot(end.x - start.x, end.y - start.y));
    const baseAngle = Math.atan2(end.y - start.y, end.x - start.x);
    const turns = 2.5;
    const r = radius * clamped;
    const angle = baseAngle + (clamped - 1) * Math.PI * 2 * turns;
    return {
      x: start.x + Math.cos(angle) * r,
      y: start.y + Math.sin(angle) * r,
    };
  }

  if (shape === 'helix') {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len < 2) return start;
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;
    const turns = 3;
    const amp = Math.max(24, Math.min(105, len * 0.22));
    const theta = clamped * Math.PI * 2 * turns;
    const along = clamped * len + (1 - Math.cos(theta)) * (amp * 0.34) * Math.sin(clamped * Math.PI);
    const perp = Math.sin(theta) * amp;
    return {
      x: start.x + ux * along + px * perp,
      y: start.y + uy * along + py * perp,
    };
  }

  if (shape === 'figure8') {
    const rx = Math.max(36, Math.hypot(end.x - start.x, end.y - start.y));
    const ry = rx * 0.56;
    const rot = Math.atan2(end.y - start.y, end.x - start.x);
    const theta = clamped * Math.PI * 2;
    const lx = rx * Math.sin(theta);
    const ly = ry * Math.sin(2 * theta);
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    return {
      x: start.x + lx * cosR - ly * sinR,
      y: start.y + lx * sinR + ly * cosR,
    };
  }

  if (shape === 'bounce') {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len < 2) return start;
    let px = -dy / len;
    let py = dx / len;
    if (py > 0.2) {
      px = -px;
      py = -py;
    }
    const hops = 3;
    const scaled = clamped * hops;
    const hopIdx = Math.min(hops - 1, Math.floor(scaled));
    const localT = scaled - hopIdx;
    const decay = Math.pow(0.65, hopIdx);
    const maxH = Math.max(42, Math.min(170, len * 0.42));
    const arch = 4 * localT * (1 - localT) * maxH * decay;
    return {
      x: start.x + dx * clamped + px * arch,
      y: start.y + dy * clamped + py * arch,
    };
  }

  if (shape === 'zigzag') {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len < 2) return start;
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;
    const amp = Math.max(24, Math.min(95, len * 0.2));
    const pattern = [0, 1, -1, 1, -1, 1, 0];
    const segs = pattern.length - 1;
    const pos = clamped * segs;
    const idx = Math.min(segs - 1, Math.floor(pos));
    const frac = pos - idx;
    const along = (idx + frac) / segs * len;
    const perp = (pattern[idx] + (pattern[idx + 1] - pattern[idx]) * frac) * amp;
    return {
      x: start.x + ux * along + px * perp,
      y: start.y + uy * along + py * perp,
    };
  }

  if (shape === 'star') {
    const outerR = Math.max(28, Math.hypot(start.x - end.x, start.y - end.y));
    const innerR = outerR * 0.44;
    const baseAngle = Math.atan2(start.y - end.y, start.x - end.x);
    const totalPts = 10;
    const pos = clamped * totalPts;
    const idx = Math.min(totalPts - 1, Math.floor(pos));
    const frac = pos - idx;
    const getVertex = (k: number): Point => {
      const m = k % totalPts;
      const r = m % 2 === 0 ? outerR : innerR;
      const ang = baseAngle + (m / totalPts) * Math.PI * 2;
      return {
        x: end.x + Math.cos(ang) * r,
        y: end.y + Math.sin(ang) * r,
      };
    };
    const v0 = getVertex(idx);
    const v1 = getVertex(idx + 1);
    return {
      x: v0.x + (v1.x - v0.x) * frac,
      y: v0.y + (v1.y - v0.y) * frac,
    };
  }

  if (shape === 'square') {
    const c0 = start;
    const c1 = { x: end.x, y: start.y };
    const c2 = end;
    const c3 = { x: start.x, y: end.y };
    const w = Math.abs(end.x - start.x);
    const h = Math.abs(end.y - start.y);
    const perim = 2 * (w + h);
    if (perim < 1e-3) return start;
    const targetDist = clamped * perim;
    const edges: [Point, Point, number][] = [
      [c0, c1, w],
      [c1, c2, h],
      [c2, c3, w],
      [c3, c0, h],
    ];
    let acc = 0;
    for (const [a, b, len] of edges) {
      if (targetDist <= acc + len || len === 0) {
        const localT = len > 0 ? (targetDist - acc) / len : 0;
        return {
          x: a.x + (b.x - a.x) * localT,
          y: a.y + (b.y - a.y) * localT,
        };
      }
      acc += len;
    }
    return start;
  }

  // 'curve' deformable spline
  const { pts, cum, totalLen } = buildMotionSplineSamples(start, end, controlPoints);
  if (totalLen < 1e-3) return start;
  const target = clamped * totalLen;
  for (let i = 1; i < cum.length; i++) {
    if (cum[i] >= target) {
      const prevD = cum[i - 1];
      const segD = Math.max(1e-5, cum[i] - prevD);
      const localT = (target - prevD) / segD;
      return {
        x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * localT,
        y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * localT,
      };
    }
  }
  return pts[pts.length - 1];
}

export function getMotionFramePositions(
  shape: MotionPathShape,
  start: Point,
  end: Point,
  controlPoints: Point[],
  steps: number,
  easing: 'linear' | 'smooth',
  frameOverrides?: Record<number, Point>
): Point[] {
  const isClosed = isMotionShapeClosed(shape);
  const out: Point[] = [];
  for (let i = 0; i < steps; i++) {
    if (frameOverrides && frameOverrides[i]) {
      out.push(frameOverrides[i]);
      continue;
    }
    const rawT = isClosed ? (steps > 1 ? i / steps : 0) : steps > 1 ? i / (steps - 1) : 1;
    const t = easing === 'smooth' ? rawT * rawT * (3 - 2 * rawT) : rawT;
    out.push(sampleMotionPositionAtT(shape, start, end, controlPoints, t));
  }
  return out;
}

export function renderClothWaveFrame(
  ctx: CanvasRenderingContext2D,
  artworkCanvas: HTMLCanvasElement,
  bounds: { x: number; y: number; width: number; height: number },
  shape: MotionPathShape,
  start: Point,
  end: Point,
  controlPoints: Point[],
  phase: number,
  extraOffset: Point = { x: 0, y: 0 },
  waveIntensity = 1
) {
  const cols = 14;
  const rows = 14;
  const stride = cols + 1;
  const sw = artworkCanvas.width;
  const sh = artworkCanvas.height;

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const pathLen = Math.hypot(dx, dy);
  const dirX = pathLen > 4 ? dx / pathLen : 1;
  const dirY = pathLen > 4 ? dy / pathLen : 0;
  const perpX = -dirY;
  const perpY = dirX;

  const corners = [
    { x: bounds.x, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
    { x: bounds.x, y: bounds.y + bounds.height },
  ];
  let minProj = Infinity;
  let maxProj = -Infinity;
  for (const c of corners) {
    const p = (c.x - start.x) * dirX + (c.y - start.y) * dirY;
    if (p < minProj) minProj = p;
    if (p > maxProj) maxProj = p;
  }
  const span = Math.max(20, maxProj - minProj);
  const baseAmp =
    Math.max(14, Math.min(95, Math.max(pathLen * 0.16, Math.min(bounds.width, bounds.height) * 0.18))) *
    waveIntensity;

  // Optional curve bend influence perpendicular to start->end
  let curveBendPerp = 0;
  if (shape === 'curve' && controlPoints.length > 0) {
    const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
    const cp = controlPoints[Math.floor(controlPoints.length / 2)];
    curveBendPerp = (cp.x - mid.x) * perpX + (cp.y - mid.y) * perpY;
  }

  const srcGrid: Point[] = new Array((rows + 1) * stride);
  const dstGrid: Point[] = new Array((rows + 1) * stride);

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const idx = r * stride + c;
      const px = bounds.x + u * bounds.width;
      const py = bounds.y + v * bounds.height;
      srcGrid[idx] = { x: u * sw, y: v * sh };

      const proj = (px - start.x) * dirX + (py - start.y) * dirY;
      const pin = Math.max(0, Math.min(1, (proj - minProj) / span));
      const flutterWeight = Math.pow(pin, 1.15);

      const wave = Math.sin(pin * Math.PI * 2.5 - phase) * baseAmp * flutterWeight;
      const foreshorten = (Math.cos(pin * Math.PI * 2.5 - phase) - 1) * baseAmp * 0.18 * flutterWeight;
      const bend =
        curveBendPerp *
        0.35 *
        flutterWeight *
        (0.75 + 0.25 * Math.sin(pin * Math.PI * 1.5 - phase));

      dstGrid[idx] = {
        x: px + perpX * (wave + bend) + dirX * foreshorten + extraOffset.x * flutterWeight,
        y: py + perpY * (wave + bend) + dirY * foreshorten + extraOffset.y * flutterWeight,
      };
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;

      const s00 = srcGrid[i00];
      const s10 = srcGrid[i10];
      const s01 = srcGrid[i01];
      const s11 = srcGrid[i11];

      const d00 = dstGrid[i00];
      const d10 = dstGrid[i10];
      const d01 = dstGrid[i01];
      const d11 = dstGrid[i11];

      drawTexturedTriangle(
        ctx,
        artworkCanvas,
        s00.x, s00.y, s10.x, s10.y, s11.x, s11.y,
        d00.x, d00.y, d10.x, d10.y, d11.x, d11.y
      );
      drawTexturedTriangle(
        ctx,
        artworkCanvas,
        s00.x, s00.y, s11.x, s11.y, s01.x, s01.y,
        d00.x, d00.y, d11.x, d11.y, d01.x, d01.y
      );
    }
  }
}

export function bakeClothWaveFrame(
  project: Project,
  artworkCanvas: HTMLCanvasElement,
  bounds: { x: number; y: number; width: number; height: number },
  shape: MotionPathShape,
  start: Point,
  end: Point,
  controlPoints: Point[],
  phase: number,
  extraOffset: Point = { x: 0, y: 0 }
): { dataUrl: string; canvas: HTMLCanvasElement } {
  const out = document.createElement('canvas');
  out.width = project.width;
  out.height = project.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    renderClothWaveFrame(ctx, artworkCanvas, bounds, shape, start, end, controlPoints, phase, extraOffset);
  }
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return { dataUrl, canvas: out };
}

export function drawMotionPathOverlay(
  ctx: CanvasRenderingContext2D,
  motionMode: MotionPathMode,
  shape: MotionPathShape,
  start: Point,
  end: Point,
  controlPoints: Point[],
  steps: number,
  easing: 'linear' | 'smooth',
  frameOverrides: Record<number, Point>,
  selectedFrameSlot: number | null,
  canvasWidth: number,
  previewArtwork: { canvas: HTMLCanvasElement; center: Point; bounds: { x: number; y: number; width: number; height: number } } | null,
  activeHandle: string | null
) {
  const scaleFactor = Math.max(1, canvasWidth / 850);
  const handleR = 13 * scaleFactor;
  const isClosed = isMotionShapeClosed(shape);
  const framePositions = getMotionFramePositions(
    shape,
    start,
    end,
    controlPoints,
    steps,
    easing,
    frameOverrides
  );

  ctx.save();

  // Ghost previews
  if (previewArtwork && steps >= 2) {
    if (motionMode === 'cloth') {
      const slot = selectedFrameSlot ?? 0;
      const phase = (slot / Math.max(1, steps)) * Math.PI * 2;
      const overrideOffset =
        frameOverrides[slot] && framePositions[slot]
          ? {
              x: frameOverrides[slot].x - sampleMotionPositionAtT(shape, start, end, controlPoints, slot / Math.max(1, steps - 1)).x,
              y: frameOverrides[slot].y - sampleMotionPositionAtT(shape, start, end, controlPoints, slot / Math.max(1, steps - 1)).y,
            }
          : { x: 0, y: 0 };

      // Faint next-frame ripple ghost + bright selected-frame cape/flag wave preview
      ctx.save();
      ctx.globalAlpha = 0.25;
      renderClothWaveFrame(
        ctx,
        previewArtwork.canvas,
        previewArtwork.bounds,
        shape,
        start,
        end,
        controlPoints,
        ((slot + 1) / Math.max(1, steps)) * Math.PI * 2
      );
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.72;
      renderClothWaveFrame(
        ctx,
        previewArtwork.canvas,
        previewArtwork.bounds,
        shape,
        start,
        end,
        controlPoints,
        phase,
        overrideOffset
      );
      ctx.restore();
    } else {
      framePositions.forEach((pos, idx) => {
        const drawX = previewArtwork.bounds.x + (pos.x - previewArtwork.center.x);
        const drawY = previewArtwork.bounds.y + (pos.y - previewArtwork.center.y);
        const movedStart = Math.hypot(start.x - previewArtwork.center.x, start.y - previewArtwork.center.y) > 4;
        const isSel = selectedFrameSlot === idx;
        if (idx === 0 && !movedStart && !isSel && !frameOverrides[0]) return;

        ctx.save();
        ctx.globalAlpha = isSel ? 0.65 : idx === framePositions.length - 1 && !isClosed ? 0.42 : 0.18;
        ctx.drawImage(previewArtwork.canvas, drawX, drawY);
        ctx.restore();
      });
    }
  }

  const shapeStrokeColor =
    motionMode === 'cloth'
      ? '#ec4899'
      : shape === 'curve'
      ? '#7c3aed'
      : shape === 'spiral' || shape === 'helix'
      ? '#06b6d4'
      : shape === 'figure8' || shape === 'star'
      ? '#8b5cf6'
      : shape === 'bounce' || shape === 'zigzag'
      ? '#f59e0b'
      : '#2563eb';

  // Draw shape trajectory path
  const drawPathStroke = (traceFn: () => void) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 6 * scaleFactor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    traceFn();
    ctx.stroke();

    ctx.strokeStyle = shapeStrokeColor;
    ctx.lineWidth = 3.5 * scaleFactor;
    ctx.setLineDash([10 * scaleFactor, 7 * scaleFactor]);
    ctx.beginPath();
    traceFn();
    ctx.stroke();
    ctx.setLineDash([]);
  };

  let arrowTip = end;
  let arrowAngle = Math.atan2(end.y - start.y, end.x - start.x);
  let hasArrow = false;

  if (shape === 'line') {
    drawPathStroke(() => {
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
    });
    const len = Math.hypot(end.x - start.x, end.y - start.y);
    if (len > 20) {
      arrowTip = {
        x: end.x - Math.cos(arrowAngle) * (handleR + 4),
        y: end.y - Math.sin(arrowAngle) * (handleR + 4),
      };
      hasArrow = true;
    }
  } else if (shape === 'curve') {
    const { pts, totalLen } = buildMotionSplineSamples(start, end, controlPoints);
    drawPathStroke(() => {
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
    });
    if (totalLen > 24 && pts.length >= 2) {
      const pPrev = pts[Math.max(0, pts.length - 3)];
      const pLast = pts[pts.length - 1];
      arrowAngle = Math.atan2(pLast.y - pPrev.y, pLast.x - pPrev.x);
      arrowTip = {
        x: end.x - Math.cos(arrowAngle) * (handleR + 4),
        y: end.y - Math.sin(arrowAngle) * (handleR + 4),
      };
      hasArrow = true;
    }
  } else if (shape === 'circle') {
    const radius = Math.max(18, Math.hypot(start.x - end.x, start.y - end.y));
    const baseAngle = Math.atan2(start.y - end.y, start.x - end.x);
    drawPathStroke(() => {
      ctx.arc(end.x, end.y, radius, 0, Math.PI * 2);
    });
    ctx.save();
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
    ctx.lineWidth = 1.8 * scaleFactor;
    ctx.setLineDash([5 * scaleFactor, 5 * scaleFactor]);
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(start.x, start.y);
    ctx.stroke();
    ctx.restore();

    const qAngle = baseAngle + Math.PI * 0.5;
    arrowTip = {
      x: end.x + Math.cos(qAngle) * radius,
      y: end.y + Math.sin(qAngle) * radius,
    };
    arrowAngle = qAngle + Math.PI / 2;
    hasArrow = radius > 24;
  } else if (shape === 'square') {
    const c0 = start;
    const c1 = { x: end.x, y: start.y };
    const c2 = end;
    const c3 = { x: start.x, y: end.y };
    drawPathStroke(() => {
      ctx.moveTo(c0.x, c0.y);
      ctx.lineTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.lineTo(c3.x, c3.y);
      ctx.closePath();
    });

    const edgeLen = Math.hypot(c1.x - c0.x, c1.y - c0.y);
    if (edgeLen > 28) {
      arrowAngle = Math.atan2(c1.y - c0.y, c1.x - c0.x);
      arrowTip = {
        x: (c0.x + c1.x) / 2,
        y: (c0.y + c1.y) / 2,
      };
      hasArrow = true;
    }
  } else {
    // Sampled parametric paths: spiral, helix, figure8, bounce, zigzag, star
    const sampleCount = shape === 'zigzag' ? 60 : 120;
    const pts: Point[] = [];
    for (let s = 0; s <= sampleCount; s++) {
      pts.push(sampleMotionPositionAtT(shape, start, end, controlPoints, s / sampleCount));
    }
    drawPathStroke(() => {
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      if (isClosed) ctx.closePath();
    });
    const dist = Math.hypot(end.x - start.x, end.y - start.y);
    if (dist > 20) {
      const refIdx = isClosed ? Math.floor(sampleCount * 0.25) : sampleCount;
      const pPrev = pts[Math.max(0, refIdx - 2)];
      const pCur = pts[refIdx];
      arrowAngle = Math.atan2(pCur.y - pPrev.y, pCur.x - pPrev.x);
      arrowTip = isClosed
        ? pCur
        : {
            x: pCur.x - Math.cos(arrowAngle) * (handleR + 4),
            y: pCur.y - Math.sin(arrowAngle) * (handleR + 4),
          };
      hasArrow = true;
    }
  }

  // Arrowhead
  if (hasArrow) {
    const headLen = 19 * scaleFactor;
    ctx.fillStyle = shapeStrokeColor;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2 * scaleFactor;
    ctx.beginPath();
    ctx.moveTo(arrowTip.x, arrowTip.y);
    ctx.lineTo(
      arrowTip.x - headLen * Math.cos(arrowAngle - Math.PI / 6),
      arrowTip.y - headLen * Math.sin(arrowAngle - Math.PI / 6)
    );
    ctx.lineTo(
      arrowTip.x - headLen * Math.cos(arrowAngle + Math.PI / 6),
      arrowTip.y - headLen * Math.sin(arrowAngle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Numbered interactive Position Frame markers (F1..FN) along the trajectory line
  const markerR = 9.5 * scaleFactor;
  ctx.font = `700 ${Math.round(9.5 * scaleFactor)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  framePositions.forEach((fp, idx) => {
    // Skip drawing over exact start/end dots unless overridden or selected
    const nearStart = Math.hypot(fp.x - start.x, fp.y - start.y) < handleR * 1.1;
    const nearEnd = Math.hypot(fp.x - end.x, fp.y - end.y) < handleR * 1.1;
    if ((nearStart || nearEnd) && !frameOverrides[idx] && selectedFrameSlot !== idx) return;

    const isActive = activeHandle === `frame:${idx}` || selectedFrameSlot === idx;
    const hasCustom = Boolean(frameOverrides[idx]);

    ctx.beginPath();
    ctx.arc(fp.x, fp.y, isActive ? markerR * 1.25 : markerR, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? '#f59e0b' : hasCustom ? '#ec4899' : '#0f172a';
    ctx.fill();
    ctx.lineWidth = 2 * scaleFactor;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = isActive ? '#0f172a' : '#ffffff';
    ctx.fillText(String(idx + 1), fp.x, fp.y + 0.5);
  });

  // Deformable control nodes for 'curve'
  if (shape === 'curve') {
    controlPoints.forEach((cp, idx) => {
      const isAct = activeHandle === `ctrl:${idx}`;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, handleR * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = isAct ? '#f59e0b' : '#8b5cf6';
      ctx.fill();
      ctx.lineWidth = 3 * scaleFactor;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    });
  }

  // Start handle (Green = Inicio / Ancla)
  ctx.beginPath();
  ctx.arc(start.x, start.y, handleR, 0, Math.PI * 2);
  ctx.fillStyle = activeHandle === 'start' ? '#f59e0b' : '#10b981';
  ctx.fill();
  ctx.lineWidth = 3 * scaleFactor;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // End / Center handle (Blue = Fin / Dirección)
  ctx.beginPath();
  ctx.arc(end.x, end.y, handleR, 0, Math.PI * 2);
  ctx.fillStyle = activeHandle === 'end' ? '#f59e0b' : '#2563eb';
  ctx.fill();
  ctx.lineWidth = 3 * scaleFactor;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  ctx.restore();
}

export function isPointInQuad(pt: Point, corners: [Point, Point, Point, Point]): boolean {
  let inside = false;
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const xi = corners[i].x;
    const yi = corners[i].y;
    const xj = corners[j].x;
    const yj = corners[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-6) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
