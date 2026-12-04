import {
  CanvasElement,
  Frame,
  LayerMeta,
  Point,
  Project,
} from '../types/animation';
import {
  computeLayerElementsBounds,
  drawElement,
  registerBitmapCanvas,
  renderSingleFrameLayers,
} from './canvasRenderer';

function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d');
  if (ctx) ctx.drawImage(src, 0, 0);
  return c;
}

function renderLayerToCanvas(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) {
    const layerEls = elements.filter((el) => el.layerId === layerId);
    for (const el of layerEls) {
      drawElement(ctx, el);
    }
  }
  return c;
}

function parseHexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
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

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// ============================================================================
// 1. SHIFT & TRACE · CALCO PRO (frame-shift)
// ============================================================================

export interface ShiftTraceSession {
  sourceFrameIndex: number;
  offsetX: number;
  offsetY: number;
  rotationDeg: number;
  scale: number;
  opacity: number;
  tintColor: string;
}

export function createShiftTraceSession(
  currentFrameIndex: number,
  totalFrames: number
): ShiftTraceSession {
  const srcIdx =
    currentFrameIndex > 0
      ? currentFrameIndex - 1
      : totalFrames > 1
      ? 1
      : 0;
  return {
    sourceFrameIndex: srcIdx,
    offsetX: 0,
    offsetY: 0,
    rotationDeg: 0,
    scale: 1,
    opacity: 0.44,
    tintColor: '#06b6d4',
  };
}

let shiftScratch: HTMLCanvasElement | null = null;

export function drawShiftTraceOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layers: LayerMeta[],
  frames: Frame[],
  session: ShiftTraceSession,
  showCage = false
) {
  const idx = Math.max(0, Math.min(frames.length - 1, session.sourceFrameIndex));
  const frame = frames[idx];
  if (!frame) return;

  if (!shiftScratch || shiftScratch.width !== width || shiftScratch.height !== height) {
    shiftScratch = document.createElement('canvas');
    shiftScratch.width = width;
    shiftScratch.height = height;
  }
  const sCtx = shiftScratch.getContext('2d');
  if (!sCtx) return;

  sCtx.clearRect(0, 0, width, height);
  renderSingleFrameLayers(
    sCtx,
    width,
    height,
    layers,
    frame.elements,
    session.tintColor,
    1
  );

  ctx.save();
  ctx.globalAlpha = session.opacity;
  ctx.translate(width / 2 + session.offsetX, height / 2 + session.offsetY);
  ctx.rotate((session.rotationDeg * Math.PI) / 180);
  ctx.scale(session.scale, session.scale);
  ctx.translate(-width / 2, -height / 2);
  ctx.drawImage(shiftScratch, 0, 0);

  if (showCage) {
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = session.tintColor || '#22d3ee';
    ctx.lineWidth = Math.max(1.5, width / 480);
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(12, 12, width - 24, height - 24);
    ctx.setLineDash([]);
    // Center crosshair
    ctx.beginPath();
    ctx.moveTo(width / 2 - 18, height / 2);
    ctx.lineTo(width / 2 + 18, height / 2);
    ctx.moveTo(width / 2, height / 2 - 18);
    ctx.lineTo(width / 2, height / 2 + 18);
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// 2. ARCOS DE MOVIMIENTO (arc-tracker)
// ============================================================================

export interface ArcTrackerPoint {
  frameIndex: number;
  point: Point;
}

export interface ArcTrackerSession {
  mode: 'auto' | 'manual';
  trailColor: string;
  showLabels: boolean;
  showSpacing: boolean;
  points: ArcTrackerPoint[];
  manualPoints: Point[];
}

export function computeLayerArcPath(
  project: Project,
  layerId: string
): ArcTrackerPoint[] {
  const results: ArcTrackerPoint[] = [];
  const sampleSize = 140;
  const scale = sampleSize / Math.max(project.width, project.height);
  const sw = Math.max(16, Math.round(project.width * scale));
  const sh = Math.max(16, Math.round(project.height * scale));
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d', { willReadFrequently: true });

  for (let fi = 0; fi < project.frames.length; fi++) {
    const els = project.frames[fi].elements.filter((el) => el.layerId === layerId);
    if (els.length === 0) continue;

    if (ctx) {
      ctx.clearRect(0, 0, sw, sh);
      ctx.save();
      ctx.scale(sw / project.width, sh / project.height);
      for (const el of els) {
        drawElement(ctx, el);
      }
      ctx.restore();

      const data = ctx.getImageData(0, 0, sw, sh).data;
      let sumX = 0;
      let sumY = 0;
      let weight = 0;
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const a = data[(y * sw + x) * 4 + 3];
          if (a > 12) {
            sumX += x * a;
            sumY += y * a;
            weight += a;
          }
        }
      }
      if (weight > 0) {
        results.push({
          frameIndex: fi,
          point: {
            x: (sumX / weight) * (project.width / sw),
            y: (sumY / weight) * (project.height / sh),
          },
        });
        continue;
      }
    }

    const bounds = computeLayerElementsBounds(project.width, project.height, els);
    if (bounds) {
      results.push({
        frameIndex: fi,
        point: {
          x: bounds.x + bounds.width / 2,
          y: bounds.y + bounds.height / 2,
        },
      });
    }
  }
  return results;
}

export function createArcTrackerSession(
  project: Project,
  layerId: string
): ArcTrackerSession {
  return {
    mode: 'auto',
    trailColor: '#f43f5e',
    showLabels: true,
    showSpacing: true,
    points: computeLayerArcPath(project, layerId),
    manualPoints: [],
  };
}

export function drawArcTrackerOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  _height: number,
  session: ArcTrackerSession,
  currentFrameIndex: number
) {
  const pts: { label: string; pt: Point; isCurrent: boolean }[] =
    session.mode === 'manual'
      ? session.manualPoints.map((pt, i) => ({
          label: `${i + 1}`,
          pt,
          isCurrent: i === session.manualPoints.length - 1,
        }))
      : session.points.map((entry) => ({
          label: `${entry.frameIndex + 1}`,
          pt: entry.point,
          isCurrent: entry.frameIndex === currentFrameIndex,
        }));

  if (pts.length === 0) return;

  ctx.save();
  const lw = Math.max(2, width / 400);
  const dotR = Math.max(4.5, width / 160);

  if (pts.length >= 2) {
    // Smooth Catmull-Rom curve through tracked points
    ctx.strokeStyle = session.trailColor;
    ctx.lineWidth = lw;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(pts[0].pt.x, pts[0].pt.y);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)].pt;
      const p1 = pts[i].pt;
      const p2 = pts[i + 1].pt;
      const p3 = pts[Math.min(pts.length - 1, i + 2)].pt;
      const steps = 12;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const t2 = t * t;
        const t3 = t2 * t;
        const x =
          0.5 *
          (2 * p1.x +
            (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
        const y =
          0.5 *
          (2 * p1.y +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // Spacing velocity dashes at midpoints
    if (session.showSpacing) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = lw * 0.75;
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i].pt;
        const b = pts[i + 1].pt;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len > 4) {
          const nx = -dy / len;
          const ny = dx / len;
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          ctx.beginPath();
          ctx.moveTo(mx - nx * dotR * 1.1, my - ny * dotR * 1.1);
          ctx.lineTo(mx + nx * dotR * 1.1, my + ny * dotR * 1.1);
          ctx.stroke();
        }
      }
    }
  }

  // Frame nodes & numeric labels
  const fontPx = Math.max(10, Math.round(width / 68));
  ctx.font = `700 ${fontPx}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const item of pts) {
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = item.isCurrent ? '#facc15' : '#0f172a';
    ctx.strokeStyle = item.isCurrent ? '#ffffff' : session.trailColor;
    ctx.lineWidth = lw * (item.isCurrent ? 1.4 : 1);
    ctx.beginPath();
    ctx.arc(item.pt.x, item.pt.y, item.isCurrent ? dotR * 1.45 : dotR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (session.showLabels) {
      const ly = item.pt.y - dotR * 2.1;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      const badgeW = fontPx * 1.45;
      const badgeH = fontPx * 1.25;
      ctx.fillRect(item.pt.x - badgeW / 2, ly - badgeH / 2, badgeW, badgeH);
      ctx.fillStyle = item.isCurrent ? '#fef08a' : '#f8fafc';
      ctx.fillText(item.label, item.pt.x, ly + 0.5);
    }
  }
  ctx.restore();
}

// ============================================================================
// 3. CARTA X-SHEET / EXPOSICIÓN (dope-sheet)
// ============================================================================

function cloneFrameWithNewIds(frame: Frame, suffix: string): Frame {
  return {
    id: `f-${Date.now()}-${suffix}-${Math.random().toString(36).slice(2, 6)}`,
    elements: frame.elements.map((el, i) => ({
      ...el,
      id: `${el.id}-xs-${suffix}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      points: el.points ? el.points.map((p) => ({ ...p })) : undefined,
    })),
  };
}

export function applyDopeSheetHoldFrame(
  frames: Frame[],
  frameIndex: number,
  holdCount: 2 | 3
): Frame[] {
  if (frameIndex < 0 || frameIndex >= frames.length) return frames;
  const target = frames[frameIndex];
  const copies: Frame[] = [];
  for (let i = 1; i < holdCount; i++) {
    copies.push(cloneFrameWithNewIds(target, `h${holdCount}-${i}`));
  }
  const next = [...frames];
  next.splice(frameIndex + 1, 0, ...copies);
  return next;
}

export function applyDopeSheetAllHold(
  frames: Frame[],
  holdCount: 2 | 3
): Frame[] {
  const out: Frame[] = [];
  frames.forEach((f, idx) => {
    out.push(f);
    for (let i = 1; i < holdCount; i++) {
      out.push(cloneFrameWithNewIds(f, `all-${idx}-${i}`));
    }
  });
  return out;
}

export function reverseTimelineFrames(frames: Frame[]): Frame[] {
  if (frames.length <= 1) return frames;
  return [...frames].reverse();
}

export function appendPingPongFrames(frames: Frame[]): Frame[] {
  if (frames.length < 2) return frames;
  const extra: Frame[] = [];
  for (let i = frames.length - 2; i >= 1; i--) {
    extra.push(cloneFrameWithNewIds(frames[i], `pp-${i}`));
  }
  if (extra.length === 0 && frames.length === 2) {
    extra.push(cloneFrameWithNewIds(frames[0], 'pp-0'));
  }
  return [...frames, ...extra];
}

// ============================================================================
// 4. LIMPIADOR / SUAVIZADOR TINTA VECTOR (magic-vector-clean)
// ============================================================================

function perpPointDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function rdpSimplify(pts: Point[], eps: number): Point[] {
  if (pts.length <= 2) return pts;
  let maxDist = 0;
  let index = 0;
  const end = pts.length - 1;
  for (let i = 1; i < end; i++) {
    const d = perpPointDistance(pts[i], pts[0], pts[end]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > eps) {
    const left = rdpSimplify(pts.slice(0, index + 1), eps);
    const right = rdpSimplify(pts.slice(index), eps);
    return [...left.slice(0, -1), ...right];
  }
  return [pts[0], pts[end]];
}

function chaikinSmooth(pts: Point[], iterations: number): Point[] {
  let curr = pts;
  for (let iter = 0; iter < iterations; iter++) {
    if (curr.length < 3) break;
    const next: Point[] = [curr[0]];
    for (let i = 0; i < curr.length - 1; i++) {
      const p0 = curr[i];
      const p1 = curr[i + 1];
      next.push({ x: 0.75 * p0.x + 0.25 * p1.x, y: 0.75 * p0.y + 0.25 * p1.y });
      next.push({ x: 0.25 * p0.x + 0.75 * p1.x, y: 0.25 * p0.y + 0.75 * p1.y });
    }
    next.push(curr[curr.length - 1]);
    curr = next;
  }
  return curr;
}

export function cleanVectorPathPoints(
  points: Point[],
  simplifyEps = 2.8,
  smoothIterations = 2
): Point[] {
  if (points.length < 3) return points;
  const simplified = rdpSimplify(points, Math.max(0.5, simplifyEps));
  return chaikinSmooth(simplified, Math.max(1, Math.min(4, smoothIterations)));
}

export function cleanLayerVectorElements(
  elements: CanvasElement[],
  layerId: string,
  simplifyEps: number,
  smoothIterations: number,
  applyTaper: boolean,
  nearPoint?: { pt: Point; radius: number } | null
): { elements: CanvasElement[]; cleanedCount: number } {
  let cleanedCount = 0;
  const nextEls = elements.map((el) => {
    if (el.layerId !== layerId || el.type !== 'path' || !el.points || el.points.length < 3) {
      return el;
    }
    if (nearPoint) {
      const rSq = nearPoint.radius * nearPoint.radius;
      const hits = el.points.some((p) => {
        const dx = p.x - nearPoint.pt.x;
        const dy = p.y - nearPoint.pt.y;
        return dx * dx + dy * dy <= rSq;
      });
      if (!hits) return el;
    }
    cleanedCount++;
    return {
      ...el,
      points: cleanVectorPathPoints(el.points, simplifyEps, smoothIterations),
      taperStart: applyTaper ? 0.24 : el.taperStart,
      taperEnd: applyTaper ? 0.16 : el.taperEnd,
    };
  });
  return { elements: nextEls, cleanedCount };
}

// ============================================================================
// 5. CURVA EASING BEZIER (keyframe-easing)
// ============================================================================

export type EasingPresetId = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'overshoot';

export interface KeyframeEasingSession {
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  count: number;
  preset: EasingPresetId;
}

export function getEasingPresetHandles(preset: EasingPresetId): {
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
} {
  switch (preset) {
    case 'easeIn':
      return { p1x: 0.55, p1y: 0.05, p2x: 0.9, p2y: 0.3 };
    case 'easeOut':
      return { p1x: 0.12, p1y: 0.72, p2x: 0.42, p2y: 1.0 };
    case 'easeInOut':
      return { p1x: 0.42, p1y: 0.0, p2x: 0.58, p2y: 1.0 };
    case 'overshoot':
      return { p1x: 0.34, p1y: 1.38, p2x: 0.64, p2y: 1.0 };
    default:
      return { p1x: 0.33, p1y: 0.33, p2x: 0.67, p2y: 0.67 };
  }
}

export function evaluateCubicBezierEasing(
  t: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number
): number {
  const xTarget = Math.max(0, Math.min(1, t));
  if (xTarget <= 0) return 0;
  if (xTarget >= 1) return 1;

  const sampleX = (u: number) =>
    3 * (1 - u) * (1 - u) * u * p1x + 3 * (1 - u) * u * u * p2x + u * u * u;
  const sampleY = (u: number) =>
    3 * (1 - u) * (1 - u) * u * p1y + 3 * (1 - u) * u * u * p2y + u * u * u;

  let lo = 0;
  let hi = 1;
  let u = xTarget;
  for (let i = 0; i < 16; i++) {
    u = (lo + hi) * 0.5;
    const x = sampleX(u);
    if (x < xTarget) lo = u;
    else hi = u;
  }
  return sampleY(u);
}

function resamplePointsCount(pts: Point[], count: number): Point[] {
  if (pts.length === 0) return [];
  if (pts.length === 1 || count <= 1) return Array.from({ length: count }, () => ({ ...pts[0] }));

  const dists: number[] = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    dists.push(total);
  }
  if (total < 1e-4) {
    return Array.from({ length: count }, () => ({ ...pts[0] }));
  }

  const out: Point[] = [];
  for (let k = 0; k < count; k++) {
    const targetD = (k / (count - 1)) * total;
    let idx = 0;
    while (idx < dists.length - 2 && dists[idx + 1] < targetD) idx++;
    const seg = Math.max(1e-4, dists[idx + 1] - dists[idx]);
    const frac = (targetD - dists[idx]) / seg;
    out.push({
      x: pts[idx].x + (pts[idx + 1].x - pts[idx].x) * frac,
      y: pts[idx].y + (pts[idx + 1].y - pts[idx].y) * frac,
    });
  }
  return out;
}

function interpolateElementAtT(
  a: CanvasElement,
  b: CanvasElement,
  t: number,
  tag: string
): CanvasElement {
  const clampedAlpha = Math.max(0, Math.min(1, t));
  const lerp = (v1: number, v2: number) => v1 + (v2 - v1) * t;
  const base: CanvasElement = {
    ...a,
    id: `ease-${Date.now()}-${tag}-${Math.random().toString(36).slice(2, 6)}`,
    x: lerp(a.x, b.x),
    y: lerp(a.y, b.y),
    width: a.width !== undefined && b.width !== undefined ? Math.max(1, lerp(a.width, b.width)) : a.width,
    height: a.height !== undefined && b.height !== undefined ? Math.max(1, lerp(a.height, b.height)) : a.height,
    endX: a.endX !== undefined && b.endX !== undefined ? lerp(a.endX, b.endX) : a.endX,
    endY: a.endY !== undefined && b.endY !== undefined ? lerp(a.endY, b.endY) : a.endY,
    radius: a.radius !== undefined && b.radius !== undefined ? Math.max(1, lerp(a.radius, b.radius)) : a.radius,
    strokeWidth: Math.max(0.5, lerp(a.strokeWidth, b.strokeWidth)),
    opacity: Math.max(0.05, Math.min(1, a.opacity + (b.opacity - a.opacity) * clampedAlpha)),
  };

  if (a.type === 'path' && b.type === 'path' && a.points && b.points) {
    const count = Math.max(8, Math.min(64, Math.max(a.points.length, b.points.length)));
    const pa = resamplePointsCount(a.points, count);
    const pb = resamplePointsCount(b.points, count);
    base.points = pa.map((pt, i) => ({
      x: lerp(pt.x, pb[i].x),
      y: lerp(pt.y, pb[i].y),
    }));
  }
  return base;
}

export function generateBezierEasedFrames(
  frameA: Frame,
  frameB: Frame,
  layers: LayerMeta[],
  session: KeyframeEasingSession
): Frame[] {
  const outFrames: Frame[] = [];
  const count = Math.max(1, Math.min(24, session.count));

  for (let step = 1; step <= count; step++) {
    const linearT = step / (count + 1);
    const easedT = evaluateCubicBezierEasing(
      linearT,
      session.p1x,
      session.p1y,
      session.p2x,
      session.p2y
    );

    const els: CanvasElement[] = [];
    for (const layer of layers) {
      const aEls = frameA.elements.filter((el) => el.layerId === layer.id);
      const bEls = frameB.elements.filter((el) => el.layerId === layer.id);
      const pairCount = Math.min(aEls.length, bEls.length);

      for (let i = 0; i < pairCount; i++) {
        if (aEls[i].type === bEls[i].type && aEls[i].type !== 'bitmap' && aEls[i].type !== 'fill') {
          els.push(interpolateElementAtT(aEls[i], bEls[i], easedT, `${step}-${i}`));
        } else {
          const alphaA = Math.max(0, Math.min(1, 1 - Math.max(0, Math.min(1, easedT))));
          const alphaB = Math.max(0, Math.min(1, Math.max(0, Math.min(1, easedT))));
          if (alphaA > 0.04) {
            els.push({
              ...aEls[i],
              id: `ease-a-${step}-${i}-${Math.random().toString(36).slice(2, 5)}`,
              opacity: aEls[i].opacity * alphaA,
            });
          }
          if (alphaB > 0.04) {
            els.push({
              ...bEls[i],
              id: `ease-b-${step}-${i}-${Math.random().toString(36).slice(2, 5)}`,
              opacity: bEls[i].opacity * alphaB,
            });
          }
        }
      }
      // Unpaired leftovers fade in/out smoothly
      const fadeOut = Math.max(0, 1 - Math.max(0, Math.min(1, easedT)));
      const fadeIn = Math.max(0, Math.min(1, easedT));
      for (let i = pairCount; i < aEls.length; i++) {
        if (fadeOut > 0.05) {
          els.push({
            ...aEls[i],
            id: `ease-lo-${step}-${i}-${Math.random().toString(36).slice(2, 5)}`,
            opacity: aEls[i].opacity * fadeOut,
          });
        }
      }
      for (let i = pairCount; i < bEls.length; i++) {
        if (fadeIn > 0.05) {
          els.push({
            ...bEls[i],
            id: `ease-li-${step}-${i}-${Math.random().toString(36).slice(2, 5)}`,
            opacity: bEls[i].opacity * fadeIn,
          });
        }
      }
    }

    outFrames.push({
      id: `f-ease-${Date.now()}-${step}-${Math.random().toString(36).slice(2, 5)}`,
      elements: els,
    });
  }
  return outFrames;
}

// ============================================================================
// 6. QUITAR FONDO / CHROMA KEY (chroma-key)
// ============================================================================

export interface ChromaKeySession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  targetRgb: [number, number, number];
  tolerance: number; // 5..140
  feather: number; // 0..60
  spillClean: boolean;
}

export function createChromaKeySession(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): ChromaKeySession {
  const sourceCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const outputCanvas = cloneCanvas(sourceCanvas);
  const session: ChromaKeySession = {
    layerId,
    sourceCanvas,
    outputCanvas,
    targetRgb: [255, 255, 255],
    tolerance: 38,
    feather: 18,
    spillClean: true,
  };
  renderChromaKeyPreview(session);
  return session;
}

export function pickChromaColorFromCanvas(session: ChromaKeySession, pt: Point): boolean {
  const ctx = session.sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  const x = Math.max(0, Math.min(session.sourceCanvas.width - 1, Math.round(pt.x)));
  const y = Math.max(0, Math.min(session.sourceCanvas.height - 1, Math.round(pt.y)));
  const d = ctx.getImageData(x, y, 1, 1).data;
  if (d[3] < 8) return false;
  session.targetRgb = [d[0], d[1], d[2]];
  renderChromaKeyPreview(session);
  return true;
}

export function renderChromaKeyPreview(session: ChromaKeySession) {
  const { width, height } = session.sourceCanvas;
  const sCtx = session.sourceCanvas.getContext('2d', { willReadFrequently: true });
  const oCtx = session.outputCanvas.getContext('2d');
  if (!sCtx || !oCtx) return;

  const img = sCtx.getImageData(0, 0, width, height);
  const d = img.data;
  const [tr, tg, tb] = session.targetRgb;
  const tol = Math.max(4, session.tolerance);
  const maxDist = tol + Math.max(1, session.feather);

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a === 0) continue;
    const dr = d[i] - tr;
    const dg = d[i + 1] - tg;
    const db = d[i + 2] - tb;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);

    if (dist <= tol) {
      d[i + 3] = 0;
    } else if (dist < maxDist) {
      const k = (dist - tol) / Math.max(1, maxDist - tol);
      d[i + 3] = Math.round(a * k);
      if (session.spillClean) {
        d[i] = Math.max(0, Math.min(255, Math.round(d[i] - (tr - 128) * (1 - k) * 0.28)));
        d[i + 1] = Math.max(0, Math.min(255, Math.round(d[i + 1] - (tg - 128) * (1 - k) * 0.28)));
        d[i + 2] = Math.max(0, Math.min(255, Math.round(d[i + 2] - (tb - 128) * (1 - k) * 0.28)));
      }
    }
  }
  oCtx.clearRect(0, 0, width, height);
  oCtx.putImageData(img, 0, 0);
}

export function bakeChromaKeySession(session: ChromaKeySession): CanvasElement {
  const { width, height } = session.outputCanvas;
  const out = cloneCanvas(session.outputCanvas);
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return {
    id: `chroma-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: session.layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width,
    height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

// ============================================================================
// 7. CONTORNO & SOMBRA AUTO (auto-rim-outline)
// ============================================================================

export type AutoOutlineMode = 'outline' | 'shadow' | 'rim';

export interface AutoOutlineSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  mode: AutoOutlineMode;
  color: string;
  thickness: number; // 2..28
  offsetX: number;
  offsetY: number;
  opacity: number;
}

export function createAutoOutlineSession(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): AutoOutlineSession {
  const sourceCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const outputCanvas = cloneCanvas(sourceCanvas);
  const session: AutoOutlineSession = {
    layerId,
    sourceCanvas,
    outputCanvas,
    mode: 'outline',
    color: '#0f172a',
    thickness: 8,
    offsetX: 12,
    offsetY: 14,
    opacity: 0.92,
  };
  renderAutoOutlinePreview(session);
  return session;
}

let outlineTintScratch: HTMLCanvasElement | null = null;

export function renderAutoOutlinePreview(session: AutoOutlineSession) {
  const { width, height } = session.sourceCanvas;
  const oCtx = session.outputCanvas.getContext('2d');
  if (!oCtx) return;

  if (!outlineTintScratch || outlineTintScratch.width !== width || outlineTintScratch.height !== height) {
    outlineTintScratch = document.createElement('canvas');
    outlineTintScratch.width = width;
    outlineTintScratch.height = height;
  }
  const tCtx = outlineTintScratch.getContext('2d');
  if (!tCtx) return;

  tCtx.clearRect(0, 0, width, height);
  tCtx.drawImage(session.sourceCanvas, 0, 0);
  tCtx.globalCompositeOperation = 'source-in';
  tCtx.fillStyle = session.color;
  tCtx.fillRect(0, 0, width, height);
  tCtx.globalCompositeOperation = 'source-over';

  oCtx.clearRect(0, 0, width, height);

  if (session.mode === 'outline') {
    const r = Math.max(1, session.thickness);
    const steps = Math.max(12, Math.min(24, Math.round(r * 1.4)));
    oCtx.save();
    oCtx.globalAlpha = session.opacity;
    for (let i = 0; i < steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      oCtx.drawImage(outlineTintScratch, Math.cos(ang) * r, Math.sin(ang) * r);
    }
    oCtx.restore();
    oCtx.drawImage(session.sourceCanvas, 0, 0);
  } else if (session.mode === 'shadow') {
    oCtx.save();
    oCtx.globalAlpha = session.opacity;
    oCtx.drawImage(outlineTintScratch, session.offsetX, session.offsetY);
    oCtx.restore();
    oCtx.drawImage(session.sourceCanvas, 0, 0);
  } else {
    // Anime Rim Glow clipped cleanly around edge
    oCtx.drawImage(session.sourceCanvas, 0, 0);
    oCtx.save();
    oCtx.globalAlpha = session.opacity;
    const innerRim = document.createElement('canvas');
    innerRim.width = width;
    innerRim.height = height;
    const rCtx = innerRim.getContext('2d');
    if (rCtx) {
      rCtx.drawImage(outlineTintScratch, 0, 0);
      rCtx.globalCompositeOperation = 'destination-out';
      rCtx.drawImage(session.sourceCanvas, -session.offsetX * 0.65, -session.offsetY * 0.65);
      rCtx.globalCompositeOperation = 'destination-in';
      rCtx.drawImage(session.sourceCanvas, 0, 0);
      oCtx.drawImage(innerRim, 0, 0);
    }
    oCtx.restore();
  }
}

export function bakeAutoOutlineSession(session: AutoOutlineSession): CanvasElement {
  const { width, height } = session.outputCanvas;
  const out = cloneCanvas(session.outputCanvas);
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return {
    id: `outline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: session.layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width,
    height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

// ============================================================================
// 8. RECOLOREAR PALETA (palette-recolor)
// ============================================================================

export interface RecolorSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  palette: string[];
  sourceHex: string;
  targetHex: string;
  tolerance: number; // 10..110
}

export function extractLayerPaletteSwatches(
  canvas: HTMLCanvasElement,
  maxColors = 8
): string[] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return ['#0f172a'];
  const { width, height } = canvas;
  const img = ctx.getImageData(0, 0, width, height).data;
  const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
  const stride = Math.max(1, Math.floor((width * height) / 14000));

  for (let p = 0; p < width * height; p += stride) {
    const i = p * 4;
    if (img[i + 3] < 80) continue;
    const r = img[i];
    const g = img[i + 1];
    const b = img[i + 2];
    const key = `${Math.round(r / 24)}-${Math.round(g / 24)}-${Math.round(b / 24)}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.count++;
    } else {
      buckets.set(key, { count: 1, r, g, b });
    }
  }

  const sorted = [...buckets.values()].sort((a, b) => b.count - a.count);
  const swatches: string[] = [];
  for (const b of sorted) {
    const hex = rgbToHex(b.r, b.g, b.b);
    if (!swatches.includes(hex)) swatches.push(hex);
    if (swatches.length >= maxColors) break;
  }
  return swatches.length > 0 ? swatches : ['#0f172a'];
}

export function createRecolorSession(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  defaultTargetHex: string
): RecolorSession {
  const sourceCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const outputCanvas = cloneCanvas(sourceCanvas);
  const palette = extractLayerPaletteSwatches(sourceCanvas, 8);
  const session: RecolorSession = {
    layerId,
    sourceCanvas,
    outputCanvas,
    palette,
    sourceHex: palette[0] || '#0f172a',
    targetHex: defaultTargetHex || '#38bdf8',
    tolerance: 42,
  };
  renderRecolorPreview(session);
  return session;
}

export function pickRecolorSourceAtPoint(session: RecolorSession, pt: Point): boolean {
  const ctx = session.sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  const x = Math.max(0, Math.min(session.sourceCanvas.width - 1, Math.round(pt.x)));
  const y = Math.max(0, Math.min(session.sourceCanvas.height - 1, Math.round(pt.y)));
  const d = ctx.getImageData(x, y, 1, 1).data;
  if (d[3] < 20) return false;
  const hex = rgbToHex(d[0], d[1], d[2]);
  session.sourceHex = hex;
  if (!session.palette.includes(hex)) {
    session.palette = [hex, ...session.palette].slice(0, 8);
  }
  renderRecolorPreview(session);
  return true;
}

export function renderRecolorPreview(session: RecolorSession) {
  const { width, height } = session.sourceCanvas;
  const sCtx = session.sourceCanvas.getContext('2d', { willReadFrequently: true });
  const oCtx = session.outputCanvas.getContext('2d');
  if (!sCtx || !oCtx) return;

  const img = sCtx.getImageData(0, 0, width, height);
  const d = img.data;
  const [sr, sg, sb] = parseHexToRgb(session.sourceHex);
  const [tr, tg, tb] = parseHexToRgb(session.targetHex);
  const tol = Math.max(6, session.tolerance);
  const soft = tol + 18;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const dr = d[i] - sr;
    const dg = d[i + 1] - sg;
    const db = d[i + 2] - sb;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist <= soft) {
      const mix = dist <= tol ? 1 : 1 - (dist - tol) / Math.max(1, soft - tol);
      d[i] = Math.round(d[i] + (tr - d[i]) * mix);
      d[i + 1] = Math.round(d[i + 1] + (tg - d[i + 1]) * mix);
      d[i + 2] = Math.round(d[i + 2] + (tb - d[i + 2]) * mix);
    }
  }
  oCtx.clearRect(0, 0, width, height);
  oCtx.putImageData(img, 0, 0);
}

export function bakeRecolorSingleFrame(session: RecolorSession): CanvasElement {
  const { width, height } = session.outputCanvas;
  const out = cloneCanvas(session.outputCanvas);
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return {
    id: `recolor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: session.layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width,
    height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

// ============================================================================
// 9. SQUASH & STRETCH PRO (squash-stretch)
// ============================================================================

export type SquashPivot = 'bottom' | 'center' | 'top';

export interface SquashStretchSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  bounds: { x: number; y: number; width: number; height: number };
  pivot: SquashPivot;
  amount: number; // -0.55 (squash) .. +0.75 (stretch)
  preserveVolume: boolean;
  tiltDeg: number; // -30..30
}

export function computeSquashScales(amount: number, preserveVolume: boolean): { sx: number; sy: number } {
  const sy = Math.max(0.32, Math.min(2.1, 1 + amount));
  const sx = preserveVolume ? Math.max(0.45, Math.min(2.2, 1 / sy)) : Math.max(0.45, Math.min(2.2, 1 - amount * 0.45));
  return { sx, sy };
}

export function createSquashStretchSession(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): SquashStretchSession {
  const sourceCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const outputCanvas = cloneCanvas(sourceCanvas);
  const layerEls = elements.filter((el) => el.layerId === layerId);
  const bounds =
    computeLayerElementsBounds(width, height, layerEls) || {
      x: width * 0.25,
      y: height * 0.25,
      width: width * 0.5,
      height: height * 0.5,
    };

  const session: SquashStretchSession = {
    layerId,
    sourceCanvas,
    outputCanvas,
    bounds,
    pivot: 'bottom',
    amount: 0,
    preserveVolume: true,
    tiltDeg: 0,
  };
  renderSquashStretchPreview(session);
  return session;
}

export function getSquashPivotPoint(session: SquashStretchSession): Point {
  const b = session.bounds;
  const px = b.x + b.width / 2;
  const py =
    session.pivot === 'bottom'
      ? b.y + b.height
      : session.pivot === 'top'
      ? b.y
      : b.y + b.height / 2;
  return { x: px, y: py };
}

export function renderSquashStretchPreview(session: SquashStretchSession) {
  const { width, height } = session.sourceCanvas;
  const oCtx = session.outputCanvas.getContext('2d');
  if (!oCtx) return;

  const pivot = getSquashPivotPoint(session);
  const { sx, sy } = computeSquashScales(session.amount, session.preserveVolume);

  oCtx.clearRect(0, 0, width, height);
  oCtx.save();
  oCtx.translate(pivot.x, pivot.y);
  oCtx.rotate((session.tiltDeg * Math.PI) / 180);
  oCtx.scale(sx, sy);
  oCtx.translate(-pivot.x, -pivot.y);
  oCtx.drawImage(session.sourceCanvas, 0, 0);
  oCtx.restore();
}

export function drawSquashStretchOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  _height: number,
  session: SquashStretchSession
) {
  const pivot = getSquashPivotPoint(session);
  const { sx, sy } = computeSquashScales(session.amount, session.preserveVolume);
  const b = session.bounds;
  const lw = Math.max(2, width / 400);
  const hr = Math.max(8, width / 90);

  ctx.save();
  ctx.translate(pivot.x, pivot.y);
  ctx.rotate((session.tiltDeg * Math.PI) / 180);
  ctx.scale(sx, sy);
  ctx.translate(-pivot.x, -pivot.y);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = lw;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(b.x, b.y, b.width, b.height);
  ctx.setLineDash([]);
  ctx.restore();

  // Pivot anchor diamond
  ctx.save();
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(pivot.x, pivot.y, hr, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Top stretch handle
  const topLocalY = (b.y - pivot.y) * sy;
  const rad = (session.tiltDeg * Math.PI) / 180;
  const hx = pivot.x - Math.sin(rad) * topLocalY;
  const hy = pivot.y + Math.cos(rad) * topLocalY;
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.arc(hx, hy, hr * 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function bakeSquashStretchSession(
  session: SquashStretchSession,
  customAmount?: number
): CanvasElement {
  const prevAmt = session.amount;
  if (customAmount !== undefined) {
    session.amount = customAmount;
    renderSquashStretchPreview(session);
  }
  const { width, height } = session.outputCanvas;
  const out = cloneCanvas(session.outputCanvas);
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);

  if (customAmount !== undefined) {
    session.amount = prevAmt;
    renderSquashStretchPreview(session);
  }
  return {
    id: `squash-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: session.layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width,
    height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

// ============================================================================
// 10. TRAMA CÓMIC PRO (halftone-shader)
// ============================================================================

export type HalftonePatternKind = 'dots' | 'lines' | 'cross' | 'diamond';

export interface HalftoneBrushSession {
  layerId: string;
  baseCanvas: HTMLCanvasElement;
  maskCanvas: HTMLCanvasElement;
  patternCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  patternKind: HalftonePatternKind;
  spacing: number; // 6..28
  dotSize: number; // 0.18..0.85 ratio of spacing
  angleDeg: number; // 0..90
  color: string;
  opacity: number;
  brushRadius: number;
  clipToLayer: boolean;
}

function buildHalftonePatternCanvas(
  width: number,
  height: number,
  session: HalftoneBrushSession
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const spacing = Math.max(5, session.spacing);
  const diag = Math.hypot(width, height);
  const half = diag * 0.65;
  const r = Math.max(1, spacing * 0.48 * session.dotSize);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((session.angleDeg * Math.PI) / 180);
  ctx.fillStyle = session.color;
  ctx.strokeStyle = session.color;

  if (session.patternKind === 'dots' || session.patternKind === 'diamond') {
    ctx.beginPath();
    let row = 0;
    for (let y = -half; y <= half; y += spacing) {
      const xShift = (row % 2) * (spacing * 0.5);
      for (let x = -half; x <= half; x += spacing) {
        const px = x + xShift;
        if (session.patternKind === 'dots') {
          ctx.moveTo(px + r, y);
          ctx.arc(px, y, r, 0, Math.PI * 2);
        } else {
          ctx.moveTo(px, y - r * 1.15);
          ctx.lineTo(px + r * 1.15, y);
          ctx.lineTo(px, y + r * 1.15);
          ctx.lineTo(px - r * 1.15, y);
          ctx.closePath();
        }
      }
      row++;
    }
    ctx.fill();
  } else {
    ctx.lineWidth = Math.max(1, spacing * 0.52 * session.dotSize);
    ctx.beginPath();
    for (let y = -half; y <= half; y += spacing) {
      ctx.moveTo(-half, y);
      ctx.lineTo(half, y);
    }
    if (session.patternKind === 'cross') {
      for (let x = -half; x <= half; x += spacing) {
        ctx.moveTo(x, -half);
        ctx.lineTo(x, half);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
  return c;
}

export function createHalftoneBrushSession(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  color = '#0f172a'
): HalftoneBrushSession {
  const baseCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const outputCanvas = cloneCanvas(baseCanvas);

  const session: HalftoneBrushSession = {
    layerId,
    baseCanvas,
    maskCanvas,
    patternCanvas: document.createElement('canvas'),
    outputCanvas,
    patternKind: 'dots',
    spacing: 12,
    dotSize: 0.45,
    angleDeg: 45,
    color,
    opacity: 0.78,
    brushRadius: 42,
    clipToLayer: true,
  };
  session.patternCanvas = buildHalftonePatternCanvas(width, height, session);
  return session;
}

export function refreshHalftonePattern(session: HalftoneBrushSession) {
  const { width, height } = session.baseCanvas;
  session.patternCanvas = buildHalftonePatternCanvas(width, height, session);
  renderHalftoneBrushPreview(session);
}

export function stepHalftoneBrushStroke(
  session: HalftoneBrushSession,
  fromPt: Point,
  toPt: Point,
  erase = false
) {
  const mCtx = session.maskCanvas.getContext('2d');
  if (!mCtx) return;

  mCtx.save();
  mCtx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
  mCtx.strokeStyle = '#ffffff';
  mCtx.fillStyle = '#ffffff';
  mCtx.lineCap = 'round';
  mCtx.lineJoin = 'round';
  mCtx.lineWidth = Math.max(4, session.brushRadius * 2);
  mCtx.beginPath();
  mCtx.moveTo(fromPt.x, fromPt.y);
  mCtx.lineTo(toPt.x, toPt.y);
  mCtx.stroke();
  mCtx.beginPath();
  mCtx.arc(toPt.x, toPt.y, Math.max(2, session.brushRadius), 0, Math.PI * 2);
  mCtx.fill();
  mCtx.restore();
  renderHalftoneBrushPreview(session);
}

export function fillHalftoneWholeLayer(session: HalftoneBrushSession) {
  const mCtx = session.maskCanvas.getContext('2d');
  if (!mCtx) return;
  mCtx.save();
  mCtx.fillStyle = '#ffffff';
  mCtx.fillRect(0, 0, session.maskCanvas.width, session.maskCanvas.height);
  mCtx.restore();
  renderHalftoneBrushPreview(session);
}

export function clearHalftoneBrushSession(session: HalftoneBrushSession) {
  const mCtx = session.maskCanvas.getContext('2d');
  if (mCtx) {
    mCtx.clearRect(0, 0, session.maskCanvas.width, session.maskCanvas.height);
  }
  renderHalftoneBrushPreview(session);
}

let halftoneCompScratch: HTMLCanvasElement | null = null;

export function renderHalftoneBrushPreview(session: HalftoneBrushSession) {
  const { width, height } = session.baseCanvas;
  const oCtx = session.outputCanvas.getContext('2d');
  if (!oCtx) return;

  if (!halftoneCompScratch || halftoneCompScratch.width !== width || halftoneCompScratch.height !== height) {
    halftoneCompScratch = document.createElement('canvas');
    halftoneCompScratch.width = width;
    halftoneCompScratch.height = height;
  }
  const cCtx = halftoneCompScratch.getContext('2d');
  if (!cCtx) return;

  cCtx.clearRect(0, 0, width, height);
  cCtx.drawImage(session.patternCanvas, 0, 0);
  cCtx.globalCompositeOperation = 'destination-in';
  cCtx.drawImage(session.maskCanvas, 0, 0);
  if (session.clipToLayer) {
    cCtx.drawImage(session.baseCanvas, 0, 0);
  }
  cCtx.globalCompositeOperation = 'source-over';

  oCtx.clearRect(0, 0, width, height);
  oCtx.drawImage(session.baseCanvas, 0, 0);
  oCtx.save();
  oCtx.globalAlpha = session.opacity;
  oCtx.drawImage(halftoneCompScratch, 0, 0);
  oCtx.restore();
}

export function bakeHalftoneBrushSession(session: HalftoneBrushSession): CanvasElement {
  const { width, height } = session.outputCanvas;
  const out = cloneCanvas(session.outputCanvas);
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return {
    id: `halftone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: session.layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width,
    height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}
