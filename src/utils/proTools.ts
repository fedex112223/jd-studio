import {
  CanvasElement,
  Frame,
  GradientMode,
  LayerMeta,
  LiquifyMode,
  PerspectiveMode,
  Point,
  Project,
  TextBubbleStyle,
  TweenEasing,
} from '../types/animation';
import { registerBitmapCanvas, renderSingleFrameLayers } from './canvasRenderer';

// ============================================================================
// 1. ASSISTED PERSPECTIVE GRID + 3D SHAPE GENERATOR
// ============================================================================

export interface PerspectiveSession {
  mode: PerspectiveMode;
  horizonY: number;
  vp1: Point;
  vp2: Point;
  vp3: Point;
  snapEnabled: boolean;
  guideDensity: number; // 6..18 rays per VP
  guideColor: string;
  activeHandle: 'vp1' | 'vp2' | 'vp3' | 'horizon' | null;
}

export function createDefaultPerspectiveSession(
  width: number,
  height: number
): PerspectiveSession {
  return {
    mode: '2pt',
    horizonY: Math.round(height * 0.48),
    vp1: { x: Math.round(width * 0.1), y: Math.round(height * 0.48) },
    vp2: { x: Math.round(width * 0.9), y: Math.round(height * 0.48) },
    vp3: { x: Math.round(width * 0.5), y: Math.round(height * 0.08) },
    snapEnabled: true,
    guideDensity: 10,
    guideColor: '#38bdf8',
    activeHandle: null,
  };
}

export function snapPointToPerspective(
  start: Point,
  pt: Point,
  session: PerspectiveSession
): Point {
  if (!session.snapEnabled) return pt;
  const dx = pt.x - start.x;
  const dy = pt.y - start.y;
  const len = Math.hypot(dx, dy);
  if (len < 6) return pt;

  const candidates: Point[] = [
    { x: 1, y: 0 }, // horizontal
    { x: 0, y: 1 }, // vertical
  ];

  const vps: Point[] =
    session.mode === '1pt'
      ? [{ x: session.vp1.x, y: session.horizonY }]
      : session.mode === '2pt'
      ? [
          { x: session.vp1.x, y: session.horizonY },
          { x: session.vp2.x, y: session.horizonY },
        ]
      : [
          { x: session.vp1.x, y: session.horizonY },
          { x: session.vp2.x, y: session.horizonY },
          session.vp3,
        ];

  for (const vp of vps) {
    const vx = vp.x - start.x;
    const vy = vp.y - start.y;
    const vLen = Math.hypot(vx, vy);
    if (vLen > 8) {
      candidates.push({ x: vx / vLen, y: vy / vLen });
    }
  }

  let bestDir = candidates[0];
  let bestAbsDot = -1;
  const ux = dx / len;
  const uy = dy / len;

  for (const dir of candidates) {
    const dot = ux * dir.x + uy * dir.y;
    const absDot = Math.abs(dot);
    if (absDot > bestAbsDot) {
      bestAbsDot = absDot;
      bestDir = dot >= 0 ? dir : { x: -dir.x, y: -dir.y };
    }
  }

  const proj = dx * bestDir.x + dy * bestDir.y;
  return {
    x: start.x + bestDir.x * proj,
    y: start.y + bestDir.y * proj,
  };
}

export function drawPerspectiveOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  session: PerspectiveSession
) {
  ctx.save();
  const radius = Math.hypot(width, height) * 1.4;
  const lw = Math.max(1.2, width / 650);

  // Horizon line
  ctx.strokeStyle = session.guideColor;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = lw * 1.6;
  ctx.setLineDash([12, 6]);
  ctx.beginPath();
  ctx.moveTo(0, session.horizonY);
  ctx.lineTo(width, session.horizonY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Vanishing rays
  const drawRays = (vp: Point, alpha: number) => {
    ctx.save();
    ctx.strokeStyle = session.guideColor;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    const rays = Math.max(4, session.guideDensity);
    for (let i = 0; i < rays; i++) {
      const ang = (i * Math.PI * 2) / rays;
      ctx.beginPath();
      ctx.moveTo(vp.x, vp.y);
      ctx.lineTo(vp.x + Math.cos(ang) * radius, vp.y + Math.sin(ang) * radius);
      ctx.stroke();
    }
    ctx.restore();
  };

  const vp1 = { x: session.vp1.x, y: session.horizonY };
  const vp2 = { x: session.vp2.x, y: session.horizonY };

  drawRays(vp1, 0.34);
  if (session.mode === '2pt' || session.mode === '3pt') {
    drawRays(vp2, 0.34);
  }
  if (session.mode === '3pt') {
    drawRays(session.vp3, 0.28);
  }

  // Draggable VP handles
  const drawHandle = (pt: Point, label: string, active: boolean, color: string) => {
    const r = Math.max(9, width / 85);
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = active ? '#f59e0b' : '#0f172a';
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.2, width / 380);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(r * 0.9)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pt.x, pt.y + 0.5);
    ctx.restore();
  };

  drawHandle(vp1, '1', session.activeHandle === 'vp1', session.guideColor);
  if (session.mode === '2pt' || session.mode === '3pt') {
    drawHandle(vp2, '2', session.activeHandle === 'vp2', '#ec4899');
  }
  if (session.mode === '3pt') {
    drawHandle(session.vp3, '3', session.activeHandle === 'vp3', '#a855f7');
  }

  ctx.restore();
}

export function generatePerspective3DShape(
  kind: 'building' | 'tube' | 'planet',
  session: PerspectiveSession,
  width: number,
  height: number,
  color: string,
  strokeWidth: number,
  opacity: number,
  layerId: string
): CanvasElement[] {
  const mkId = (suffix: string) =>
    `persp-${Date.now()}-${suffix}-${Math.random().toString(36).slice(2, 6)}`;
  const mkPath = (pts: Point[], suffix: string, sw = strokeWidth): CanvasElement => ({
    id: mkId(suffix),
    layerId,
    type: 'path',
    x: 0,
    y: 0,
    points: pts,
    fill: 'transparent',
    stroke: color,
    strokeWidth: sw,
    opacity,
    brushStyle: 'mechanical',
    taperStart: 1,
    taperEnd: 1,
  });

  const cx = width * 0.5;
  const cy = height * 0.55;
  const vp1 = { x: session.vp1.x, y: session.horizonY };
  const vp2 =
    session.mode === '1pt'
      ? { x: width * 1.35, y: session.horizonY }
      : { x: session.vp2.x, y: session.horizonY };

  const lerp = (a: Point, b: Point, t: number): Point => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });

  if (kind === 'building') {
    const hHalf = Math.min(width, height) * 0.18;
    const topCenter = { x: cx, y: Math.max(height * 0.16, cy - hHalf) };
    const botCenter = { x: cx, y: Math.min(height * 0.88, cy + hHalf) };

    const leftTop = lerp(topCenter, vp1, 0.28);
    const leftBot = lerp(botCenter, vp1, 0.28);
    const rightTop = lerp(topCenter, vp2, 0.28);
    const rightBot = lerp(botCenter, vp2, 0.28);

    const els: CanvasElement[] = [
      // Front vertical corner
      mkPath([topCenter, botCenter], 'fc'),
      // Left wall
      mkPath([topCenter, leftTop, leftBot, botCenter], 'lw'),
      // Right wall
      mkPath([topCenter, rightTop, rightBot, botCenter], 'rw'),
    ];
    // Perspective windows on left & right facades
    for (const row of [0.28, 0.52, 0.76]) {
      const fP = lerp(topCenter, botCenter, row);
      const lP = lerp(leftTop, leftBot, row);
      const rP = lerp(rightTop, rightBot, row);
      els.push(mkPath([lerp(fP, lP, 0.18), lerp(fP, lP, 0.82)], `wl-${row}`, Math.max(1.5, strokeWidth * 0.7)));
      els.push(mkPath([lerp(fP, rP, 0.18), lerp(fP, rP, 0.82)], `wr-${row}`, Math.max(1.5, strokeWidth * 0.7)));
    }
    return els;
  }

  if (kind === 'tube') {
    const rx = Math.min(width, height) * 0.08;
    const ry = Math.min(width, height) * 0.14;
    const frontCenter = { x: cx - width * 0.1, y: cy + height * 0.05 };
    const backCenter = lerp(frontCenter, vp2, 0.42);
    const backRx = rx * 0.62;
    const backRy = ry * 0.62;

    const ellipsePts = (c: Point, erx: number, ery: number, steps = 32): Point[] =>
      Array.from({ length: steps + 1 }, (_, i) => {
        const a = (i / steps) * Math.PI * 2;
        return { x: c.x + Math.cos(a) * erx, y: c.y + Math.sin(a) * ery };
      });

    return [
      mkPath(ellipsePts(frontCenter, rx, ry), 'front'),
      mkPath(ellipsePts(backCenter, backRx, backRy), 'back'),
      mkPath(
        [
          { x: frontCenter.x, y: frontCenter.y - ry },
          { x: backCenter.x, y: backCenter.y - backRy },
        ],
        'top-edge'
      ),
      mkPath(
        [
          { x: frontCenter.x, y: frontCenter.y + ry },
          { x: backCenter.x, y: backCenter.y + backRy },
        ],
        'bot-edge'
      ),
      mkPath([frontCenter, backCenter], 'axis', Math.max(1.2, strokeWidth * 0.6)),
    ];
  }

  // Planet with latitude/longitude curves and tilted ring
  const r = Math.min(width, height) * 0.19;
  const pCenter = { x: cx, y: cy - height * 0.05 };
  const circlePts = Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    return { x: pCenter.x + Math.cos(a) * r, y: pCenter.y + Math.sin(a) * r };
  });
  const equatorPts = Array.from({ length: 33 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2;
    return { x: pCenter.x + Math.cos(a) * r, y: pCenter.y + Math.sin(a) * r * 0.28 };
  });
  const meridianPts = Array.from({ length: 33 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2;
    return { x: pCenter.x + Math.cos(a) * r * 0.34, y: pCenter.y + Math.sin(a) * r };
  });
  const tilt = -0.32;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const ringPts = Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const lx = Math.cos(a) * r * 1.68;
    const ly = Math.sin(a) * r * 0.44;
    return {
      x: pCenter.x + lx * cosT - ly * sinT,
      y: pCenter.y + lx * sinT + ly * cosT,
    };
  });

  return [
    mkPath(circlePts, 'sphere'),
    mkPath(equatorPts, 'eq', Math.max(1.5, strokeWidth * 0.65)),
    mkPath(meridianPts, 'mer', Math.max(1.5, strokeWidth * 0.65)),
    mkPath(ringPts, 'ring', Math.max(2, strokeWidth * 0.9)),
  ];
}

// ============================================================================
// 2. LIQUIFY / ORGANIC SCULPT BRUSH (PUSH, BLOAT, PINCH, TWIRL)
// ============================================================================

export interface LiquifySession {
  layerId: string;
  width: number;
  height: number;
  sourceCanvas: HTMLCanvasElement;
  workCanvas: HTMLCanvasElement;
  mode: LiquifyMode;
  radius: number;
  strength: number; // 0.1..1
}

export function createLiquifySession(
  project: Project,
  frameIndex: number,
  layerId: string
): LiquifySession | null {
  const layer = project.layers.find((l) => l.id === layerId);
  const frame = project.frames[frameIndex];
  if (!layer || !frame) return null;

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = project.width;
  sourceCanvas.height = project.height;
  const sCtx = sourceCanvas.getContext('2d');
  if (!sCtx) return null;

  const isolatedLayer: LayerMeta = { ...layer, visible: true, opacity: 1 };
  renderSingleFrameLayers(sCtx, project.width, project.height, [isolatedLayer], frame.elements);

  const workCanvas = document.createElement('canvas');
  workCanvas.width = project.width;
  workCanvas.height = project.height;
  const wCtx = workCanvas.getContext('2d');
  if (!wCtx) return null;
  wCtx.drawImage(sourceCanvas, 0, 0);

  return {
    layerId,
    width: project.width,
    height: project.height,
    sourceCanvas,
    workCanvas,
    mode: 'push',
    radius: Math.max(40, Math.round(Math.min(project.width, project.height) * 0.085)),
    strength: 0.65,
  };
}

export function resetLiquifySession(session: LiquifySession) {
  const ctx = session.workCanvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, session.width, session.height);
  ctx.drawImage(session.sourceCanvas, 0, 0);
}

export function applyLiquifyStep(
  session: LiquifySession,
  fromPt: Point,
  toPt: Point
) {
  const ctx = session.workCanvas.getContext('2d');
  if (!ctx) return;
  const r = Math.max(12, session.radius);
  const pad = Math.ceil(r + 6);
  const minX = Math.max(0, Math.floor(Math.min(fromPt.x, toPt.x) - pad));
  const minY = Math.max(0, Math.floor(Math.min(fromPt.y, toPt.y) - pad));
  const maxX = Math.min(session.width - 1, Math.ceil(Math.max(fromPt.x, toPt.x) + pad));
  const maxY = Math.min(session.height - 1, Math.ceil(Math.max(fromPt.y, toPt.y) + pad));
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  if (bw <= 2 || bh <= 2) return;

  const srcImg = ctx.getImageData(minX, minY, bw, bh);
  const src = srcImg.data;
  const dstImg = ctx.createImageData(bw, bh);
  const dst = dstImg.data;
  dst.set(src);

  const dxMove = toPt.x - fromPt.x;
  const dyMove = toPt.y - fromPt.y;
  const cx = toPt.x - minX;
  const cy = toPt.y - minY;
  const rSq = r * r;
  const str = Math.max(0.05, Math.min(1, session.strength));

  for (let py = 0; py < bh; py++) {
    const dy = py - cy;
    const dy2 = dy * dy;
    for (let px = 0; px < bw; px++) {
      const dx = px - cx;
      const distSq = dx * dx + dy2;
      if (distSq >= rSq) continue;

      const dist = Math.sqrt(distSq);
      const norm = 1 - dist / r;
      const falloff = norm * norm * (3 - 2 * norm);

      let sx = px;
      let sy = py;

      if (session.mode === 'push') {
        sx = px - dxMove * falloff * str * 0.9;
        sy = py - dyMove * falloff * str * 0.9;
      } else if (session.mode === 'bloat') {
        const factor = 1 - 0.35 * str * falloff;
        sx = cx + dx * factor;
        sy = cy + dy * factor;
      } else if (session.mode === 'pinch') {
        const factor = 1 + 0.45 * str * falloff;
        sx = cx + dx * factor;
        sy = cy + dy * factor;
      } else if (session.mode === 'twirl') {
        const angle = 0.38 * str * falloff;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        sx = cx + dx * cos - dy * sin;
        sy = cy + dx * sin + dy * cos;
      }

      const ix = Math.floor(sx);
      const iy = Math.floor(sy);
      const outIdx = (py * bw + px) * 4;
      if (ix < 0 || iy < 0 || ix >= bw - 1 || iy >= bh - 1) {
        if (ix >= 0 && iy >= 0 && ix < bw && iy < bh) {
          const sIdx = (iy * bw + ix) * 4;
          dst[outIdx] = src[sIdx];
          dst[outIdx + 1] = src[sIdx + 1];
          dst[outIdx + 2] = src[sIdx + 2];
          dst[outIdx + 3] = src[sIdx + 3];
        } else {
          dst[outIdx + 3] = 0;
        }
        continue;
      }

      const fx = sx - ix;
      const fy = sy - iy;
      const i00 = (iy * bw + ix) * 4;
      const i10 = i00 + 4;
      const i01 = i00 + bw * 4;
      const i11 = i01 + 4;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      dst[outIdx] = Math.round(src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11);
      dst[outIdx + 1] = Math.round(
        src[i00 + 1] * w00 + src[i10 + 1] * w10 + src[i01 + 1] * w01 + src[i11 + 1] * w11
      );
      dst[outIdx + 2] = Math.round(
        src[i00 + 2] * w00 + src[i10 + 2] * w10 + src[i01 + 2] * w01 + src[i11 + 2] * w11
      );
      dst[outIdx + 3] = Math.round(
        src[i00 + 3] * w00 + src[i10 + 3] * w10 + src[i01 + 3] * w01 + src[i11 + 3] * w11
      );
    }
  }

  ctx.putImageData(dstImg, minX, minY);
}

export function bakeLiquifySession(session: LiquifySession): CanvasElement {
  const dataUrl = session.workCanvas.toDataURL('image/png');
  const clone = document.createElement('canvas');
  clone.width = session.width;
  clone.height = session.height;
  clone.getContext('2d')?.drawImage(session.workCanvas, 0, 0);
  registerBitmapCanvas(dataUrl, clone);
  return {
    id: `liq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
// 3. INTERACTIVE GRADIENT TOOL (LINEAR / RADIAL + ALPHA CLIPPING)
// ============================================================================

export interface GradientSession {
  layerId: string;
  mode: GradientMode;
  start: Point;
  end: Point;
  colorA: string;
  colorB: string;
  colorBTransparent: boolean;
  opacity: number;
  clipToAlpha: boolean;
  layerAlphaCanvas: HTMLCanvasElement;
  previewCanvas: HTMLCanvasElement;
}

export function createGradientSession(
  project: Project,
  frameIndex: number,
  layerId: string,
  colorA: string
): GradientSession | null {
  const layer = project.layers.find((l) => l.id === layerId);
  const frame = project.frames[frameIndex];
  if (!layer || !frame) return null;

  const layerAlphaCanvas = document.createElement('canvas');
  layerAlphaCanvas.width = project.width;
  layerAlphaCanvas.height = project.height;
  const lCtx = layerAlphaCanvas.getContext('2d');
  if (!lCtx) return null;
  const iso: LayerMeta = { ...layer, visible: true, opacity: 1 };
  renderSingleFrameLayers(lCtx, project.width, project.height, [iso], frame.elements);

  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = project.width;
  previewCanvas.height = project.height;

  const session: GradientSession = {
    layerId,
    mode: 'linear',
    start: { x: Math.round(project.width * 0.25), y: Math.round(project.height * 0.25) },
    end: { x: Math.round(project.width * 0.75), y: Math.round(project.height * 0.75) },
    colorA,
    colorB: '#ffffff',
    colorBTransparent: true,
    opacity: 0.9,
    clipToAlpha: false,
    layerAlphaCanvas,
    previewCanvas,
  };
  updateGradientPreview(session);
  return session;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function updateGradientPreview(session: GradientSession) {
  const w = session.previewCanvas.width;
  const h = session.previewCanvas.height;
  const ctx = session.previewCanvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);

  let grad: CanvasGradient;
  if (session.mode === 'linear') {
    grad = ctx.createLinearGradient(
      session.start.x,
      session.start.y,
      session.end.x,
      session.end.y
    );
  } else {
    const r = Math.max(12, Math.hypot(session.end.x - session.start.x, session.end.y - session.start.y));
    grad = ctx.createRadialGradient(
      session.start.x,
      session.start.y,
      0,
      session.start.x,
      session.start.y,
      r
    );
  }

  grad.addColorStop(0, hexToRgba(session.colorA, session.opacity));
  grad.addColorStop(
    1,
    session.colorBTransparent ? hexToRgba(session.colorA, 0) : hexToRgba(session.colorB, session.opacity)
  );

  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (session.clipToAlpha) {
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(session.layerAlphaCanvas, 0, 0);
  }
  ctx.restore();
}

export function drawGradientOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  session: GradientSession,
  activeHandle: 'start' | 'end' | null
) {
  ctx.save();
  ctx.drawImage(session.previewCanvas, 0, 0);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2.5, width / 360);
  ctx.beginPath();
  ctx.moveTo(session.start.x, session.start.y);
  ctx.lineTo(session.end.x, session.end.y);
  ctx.stroke();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1.5, width / 520);
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(session.start.x, session.start.y);
  ctx.lineTo(session.end.x, session.end.y);
  ctx.stroke();
  ctx.setLineDash([]);

  const drawKnob = (pt: Point, color: string, selected: boolean) => {
    const r = Math.max(9, width / 95);
    ctx.fillStyle = color;
    ctx.strokeStyle = selected ? '#f59e0b' : '#ffffff';
    ctx.lineWidth = Math.max(2.5, width / 350);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  drawKnob(session.start, session.colorA, activeHandle === 'start');
  drawKnob(
    session.end,
    session.colorBTransparent ? '#334155' : session.colorB,
    activeHandle === 'end'
  );
  ctx.restore();
}

export function bakeGradientSession(session: GradientSession): CanvasElement {
  updateGradientPreview(session);
  const w = session.previewCanvas.width;
  const h = session.previewCanvas.height;
  const dataUrl = session.previewCanvas.toDataURL('image/png');
  const clone = document.createElement('canvas');
  clone.width = w;
  clone.height = h;
  clone.getContext('2d')?.drawImage(session.previewCanvas, 0, 0);
  registerBitmapCanvas(dataUrl, clone);
  return {
    id: `grad-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
// 4. AUTO-INBETWEEN / TWEENING GENERATOR
// ============================================================================

export function applyTweenEasing(t: number, easing: TweenEasing): number {
  if (easing === 'easeIn') return t * t;
  if (easing === 'easeOut') return 1 - (1 - t) * (1 - t);
  if (easing === 'easeInOut') {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
  return t;
}

function resamplePolyline(pts: Point[], count: number): Point[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: count }, () => ({ ...pts[0] }));
  const dists: number[] = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    dists.push(total);
  }
  if (total < 0.001) return Array.from({ length: count }, () => ({ ...pts[0] }));

  const out: Point[] = [];
  for (let i = 0; i < count; i++) {
    const targetD = (i / Math.max(1, count - 1)) * total;
    let seg = 0;
    while (seg < dists.length - 2 && dists[seg + 1] < targetD) seg++;
    const d0 = dists[seg];
    const d1 = dists[seg + 1];
    const localT = d1 > d0 ? (targetD - d0) / (d1 - d0) : 0;
    out.push({
      x: pts[seg].x + (pts[seg + 1].x - pts[seg].x) * localT,
      y: pts[seg].y + (pts[seg + 1].y - pts[seg].y) * localT,
    });
  }
  return out;
}

export function computeInbetweenFrames(
  frameA: Frame,
  frameB: Frame,
  steps: number,
  easing: TweenEasing
): Frame[] {
  const safeSteps = Math.max(1, Math.min(12, steps));
  const outFrames: Frame[] = [];
  const layerIds = Array.from(
    new Set([
      ...frameA.elements.map((e) => e.layerId),
      ...frameB.elements.map((e) => e.layerId),
    ])
  );

  for (let s = 1; s <= safeSteps; s++) {
    const t = applyTweenEasing(s / (safeSteps + 1), easing);
    const elements: CanvasElement[] = [];

    for (const lid of layerIds) {
      const elsA = frameA.elements.filter((e) => e.layerId === lid);
      const elsB = frameB.elements.filter((e) => e.layerId === lid);
      const maxLen = Math.max(elsA.length, elsB.length);

      for (let i = 0; i < maxLen; i++) {
        const a = elsA[i];
        const b = elsB[i];
        if (a && b && a.type === b.type && a.type !== 'bitmap') {
          let interpPoints: Point[] | undefined;
          if (a.points && b.points && a.points.length > 0 && b.points.length > 0) {
            const sampleN = Math.max(a.points.length, b.points.length, 16);
            const pa = resamplePolyline(a.points, sampleN);
            const pb = resamplePolyline(b.points, sampleN);
            interpPoints = pa.map((p, idx) => ({
              x: p.x + (pb[idx].x - p.x) * t,
              y: p.y + (pb[idx].y - p.y) * t,
            }));
          }
          elements.push({
            ...a,
            id: `tween-${Date.now()}-${s}-${i}-${Math.random().toString(36).slice(2, 5)}`,
            x: a.x + (b.x - a.x) * t,
            y: a.y + (b.y - a.y) * t,
            width:
              a.width !== undefined && b.width !== undefined
                ? a.width + (b.width - a.width) * t
                : a.width,
            height:
              a.height !== undefined && b.height !== undefined
                ? a.height + (b.height - a.height) * t
                : a.height,
            endX:
              a.endX !== undefined && b.endX !== undefined
                ? a.endX + (b.endX - a.endX) * t
                : a.endX,
            endY:
              a.endY !== undefined && b.endY !== undefined
                ? a.endY + (b.endY - a.endY) * t
                : a.endY,
            radius:
              a.radius !== undefined && b.radius !== undefined
                ? a.radius + (b.radius - a.radius) * t
                : a.radius,
            strokeWidth: a.strokeWidth + (b.strokeWidth - a.strokeWidth) * t,
            opacity: a.opacity + (b.opacity - a.opacity) * t,
            points: interpPoints,
          });
        } else {
          if (a) {
            elements.push({
              ...a,
              id: `tween-a-${Date.now()}-${s}-${i}`,
              opacity: a.opacity * (1 - t),
            });
          }
          if (b) {
            elements.push({
              ...b,
              id: `tween-b-${Date.now()}-${s}-${i}`,
              opacity: b.opacity * t,
            });
          }
        }
      }
    }

    outFrames.push({
      id: `f-tween-${Date.now()}-${s}`,
      elements,
    });
  }

  return outFrames;
}

// ============================================================================
// 5. TEXT & COMIC SPEECH BUBBLE TOOL
// ============================================================================

export interface TextToolConfig {
  text: string;
  x: number;
  y: number;
  tailX: number;
  tailY: number;
  fontSize: number;
  fontFamily: 'sans' | 'comic' | 'serif' | 'mono';
  bold: boolean;
  italic: boolean;
  textColor: string;
  bubbleStyle: TextBubbleStyle;
  bubbleFill: string;
  bubbleStroke: string;
}

function getCssFont(cfg: TextToolConfig): string {
  const family =
    cfg.fontFamily === 'comic'
      ? '"Comic Sans MS", "Plus Jakarta Sans", cursive, sans-serif'
      : cfg.fontFamily === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : cfg.fontFamily === 'mono'
      ? '"JetBrains Mono", monospace'
      : '"Plus Jakarta Sans", sans-serif';
  return `${cfg.italic ? 'italic ' : ''}${cfg.bold ? 'bold ' : ''}${cfg.fontSize}px ${family}`;
}

export function drawTextElementOnCanvas(
  ctx: CanvasRenderingContext2D,
  cfg: TextToolConfig
) {
  const lines = (cfg.text || 'Texto').split('\n');
  ctx.save();
  ctx.font = getCssFont(cfg);
  const maxW = Math.max(
    40,
    ...lines.map((line) => ctx.measureText(line || ' ').width)
  );
  const lineH = cfg.fontSize * 1.24;
  const textH = lines.length * lineH;
  const padX = Math.max(18, cfg.fontSize * 0.65);
  const padY = Math.max(14, cfg.fontSize * 0.45);
  const boxW = maxW + padX * 2;
  const boxH = textH + padY * 2;
  const left = cfg.x - boxW / 2;
  const top = cfg.y - boxH / 2;

  if (cfg.bubbleStyle !== 'none') {
    ctx.save();
    ctx.fillStyle = cfg.bubbleFill;
    ctx.strokeStyle = cfg.bubbleStroke;
    ctx.lineWidth = Math.max(3, cfg.fontSize * 0.08);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (cfg.bubbleStyle === 'box') {
      ctx.beginPath();
      ctx.rect(left, top, boxW, boxH);
      ctx.fill();
      ctx.stroke();
    } else if (cfg.bubbleStyle === 'shout') {
      const spikes = 16;
      const rx = boxW * 0.62;
      const ry = boxH * 0.68;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i * Math.PI) / spikes;
        const mult = i % 2 === 0 ? 1.18 : 0.85;
        const sx = cfg.x + Math.cos(ang) * rx * mult;
        const sy = cfg.y + Math.sin(ang) * ry * mult;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (cfg.bubbleStyle === 'thought') {
      const rx = boxW * 0.56;
      const ry = boxH * 0.58;
      const puffs = 12;
      ctx.beginPath();
      ctx.ellipse(cfg.x, cfg.y, rx * 0.9, ry * 0.86, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < puffs; i++) {
        const a = (i / puffs) * Math.PI * 2;
        const px = cfg.x + Math.cos(a) * rx * 0.82;
        const py = cfg.y + Math.sin(a) * ry * 0.78;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(12, Math.min(rx, ry) * 0.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Interior fill pass to hide internal puff arcs
      ctx.beginPath();
      ctx.ellipse(cfg.x, cfg.y, rx * 0.82, ry * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      // Thought dots toward tail
      for (const f of [0.55, 0.78]) {
        const dx = cfg.x + (cfg.tailX - cfg.x) * f;
        const dy = cfg.y + (cfg.tailY - cfg.y) * f;
        ctx.beginPath();
        ctx.arc(dx, dy, f === 0.55 ? 8 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Classic speech bubble with pointed tail
      const r = Math.min(26, boxW * 0.25, boxH * 0.35);
      ctx.beginPath();
      ctx.roundRect(left, top, boxW, boxH, r);
      ctx.fill();
      ctx.stroke();

      // Pointer tail
      const vx = cfg.tailX - cfg.x;
      const vy = cfg.tailY - cfg.y;
      const vLen = Math.hypot(vx, vy) || 1;
      const nx = -vy / vLen;
      const ny = vx / vLen;
      const baseHalf = Math.min(18, boxW * 0.16);
      const baseX = cfg.x + (vx / vLen) * Math.min(boxW * 0.3, vLen * 0.4);
      const baseY = cfg.y + (vy / vLen) * Math.min(boxH * 0.3, vLen * 0.4);

      ctx.beginPath();
      ctx.moveTo(baseX + nx * baseHalf, baseY + ny * baseHalf);
      ctx.lineTo(cfg.tailX, cfg.tailY);
      ctx.lineTo(baseX - nx * baseHalf, baseY - ny * baseHalf);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cover inner seam
      ctx.beginPath();
      ctx.roundRect(left + 2, top + 2, boxW - 4, boxH - 4, Math.max(4, r - 2));
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.fillStyle = cfg.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const startY = cfg.y - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, cfg.x, startY + i * lineH);
  });
  ctx.restore();
}

export function bakeTextToBitmapElement(
  cfg: TextToolConfig,
  width: number,
  height: number,
  layerId: string,
  opacity: number
): CanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) {
    drawTextElementOnCanvas(ctx, cfg);
  }
  const dataUrl = c.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, c);
  return {
    id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width,
    height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity,
  };
}
