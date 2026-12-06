import {
  CanvasElement,
  GuideOverlayType,
  Point,
  Project,
} from '../types/animation';
import { registerBitmapCanvas, renderSingleFrameLayers } from './canvasRenderer';

// ============================================================================
// 1. SPEEDLINES & IMPACT FRAMES (ANIME / DRAGON BALL SAKUGA FX)
// ============================================================================

export type SpeedlinesMode = 'radial' | 'parallel' | 'impact';

export interface SpeedlinesSession {
  mode: SpeedlinesMode;
  center: Point;
  innerRadius: number;
  density: number; // 24..140
  thickness: number; // 2..20
  angleDeg: number; // for parallel mode
  color: string;
  secondaryColor: string;
  opacity: number;
  jagged: boolean; // DBZ angular bursts vs clean anime lines
  flashBackground: boolean; // Black & white / colored impact background flash
  seed: number;
}

export function createDefaultSpeedlinesSession(
  width: number,
  height: number,
  color = '#0f172a'
): SpeedlinesSession {
  return {
    mode: 'radial',
    center: { x: Math.round(width * 0.5), y: Math.round(height * 0.5) },
    innerRadius: Math.round(Math.min(width, height) * 0.22),
    density: 64,
    thickness: 7,
    angleDeg: -18,
    color,
    secondaryColor: '#ffffff',
    opacity: 0.92,
    jagged: false,
    flashBackground: false,
    seed: 1,
  };
}

function seededRand(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSpeedlinesToContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  session: SpeedlinesSession,
  seedOffset = 0,
  showHandles = false
) {
  const s = session.seed + seedOffset;
  const maxDim = Math.hypot(width, height);
  ctx.save();
  ctx.globalAlpha = session.opacity;

  if (session.mode === 'impact' && session.flashBackground) {
    ctx.fillStyle = session.secondaryColor || '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.fillStyle = session.color;
  ctx.strokeStyle = session.color;

  if (session.mode === 'radial' || session.mode === 'impact') {
    const cx = session.center.x;
    const cy = session.center.y;
    const count = Math.max(12, Math.round(session.density));
    const baseInner = Math.max(24, session.innerRadius);
    const outerR = maxDim * 1.15;

    for (let i = 0; i < count; i++) {
      const r1 = seededRand(i * 17 + s * 101);
      const r2 = seededRand(i * 31 + s * 211);
      const r3 = seededRand(i * 47 + s * 307);

      const angle = ((i + (r1 - 0.5) * 0.72) / count) * Math.PI * 2;
      const startR =
        baseInner * (0.72 + r2 * 0.65) +
        (session.mode === 'impact' ? r3 * baseInner * 0.25 : 0);
      const endR = outerR;

      const halfWidthBase =
        Math.max(0.8, session.thickness * (0.45 + r3 * 0.95)) *
        (session.mode === 'impact' ? 1.55 : 1);
      const angHalf = Math.atan2(halfWidthBase, Math.max(60, outerR * 0.45));

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const nx = -sinA;
      const ny = cosA;

      if (session.jagged || session.mode === 'impact') {
        const midR = startR + (endR - startR) * (0.28 + r1 * 0.2);
        const perpJitter = (r2 - 0.5) * halfWidthBase * 1.6;
        ctx.beginPath();
        ctx.moveTo(cx + cosA * startR, cy + sinA * startR);
        ctx.lineTo(
          cx + cosA * midR + nx * (halfWidthBase * 0.45 + perpJitter),
          cy + sinA * midR + ny * (halfWidthBase * 0.45 + perpJitter)
        );
        ctx.lineTo(
          cx + Math.cos(angle + angHalf) * endR,
          cy + Math.sin(angle + angHalf) * endR
        );
        ctx.lineTo(
          cx + Math.cos(angle - angHalf) * endR,
          cy + Math.sin(angle - angHalf) * endR
        );
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx + cosA * startR, cy + sinA * startR);
        ctx.lineTo(
          cx + Math.cos(angle + angHalf) * endR,
          cy + Math.sin(angle + angHalf) * endR
        );
        ctx.lineTo(
          cx + Math.cos(angle - angHalf) * endR,
          cy + Math.sin(angle - angHalf) * endR
        );
        ctx.closePath();
        ctx.fill();
      }
    }

    // Extra impact shards for dramatic shonen burst
    if (session.mode === 'impact') {
      const shardCount = Math.max(6, Math.round(count * 0.16));
      for (let i = 0; i < shardCount; i++) {
        const ra = seededRand(i * 59 + s * 409) * Math.PI * 2;
        const dist = baseInner * (0.85 + seededRand(i * 73 + s) * 1.15);
        const len = Math.max(16, session.thickness * 3.5);
        const sx = cx + Math.cos(ra) * dist;
        const sy = cy + Math.sin(ra) * dist;
        const w = Math.max(2, session.thickness * 0.55);
        const nx = -Math.sin(ra);
        const ny = Math.cos(ra);
        ctx.beginPath();
        ctx.moveTo(sx - Math.cos(ra) * len, sy - Math.sin(ra) * len);
        ctx.lineTo(sx + nx * w, sy + ny * w);
        ctx.lineTo(sx + Math.cos(ra) * len * 1.4, sy + Math.sin(ra) * len * 1.4);
        ctx.lineTo(sx - nx * w, sy - ny * w);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else {
    // Parallel Anime / Shonen Dash Lines
    const rad = (session.angleDeg * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const nx = -dy;
    const ny = dx;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const span = maxDim * 0.95;
    const count = Math.max(12, Math.round(session.density * 0.85));

    for (let i = 0; i < count; i++) {
      const r1 = seededRand(i * 19 + s * 131);
      const r2 = seededRand(i * 41 + s * 257);
      const r3 = seededRand(i * 67 + s * 389);

      const offsetPerp = ((i + (r1 - 0.5) * 0.8) / count - 0.5) * span * 1.3;
      const offsetAlong = (r2 - 0.5) * span * 0.8;
      const lineLen = span * (0.28 + r3 * 0.72);
      const px = cx + nx * offsetPerp + dx * offsetAlong;
      const py = cy + ny * offsetPerp + dy * offsetAlong;
      const halfW = Math.max(0.9, session.thickness * (0.3 + r1 * 0.8));

      ctx.beginPath();
      ctx.moveTo(px - dx * lineLen * 0.5, py - dy * lineLen * 0.5);
      ctx.lineTo(px + nx * halfW, py + ny * halfW);
      ctx.lineTo(px + dx * lineLen * 0.5, py + dy * lineLen * 0.5);
      ctx.lineTo(px - nx * halfW, py - ny * halfW);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (showHandles && (session.mode === 'radial' || session.mode === 'impact')) {
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(2, width / 420);
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(session.center.x, session.center.y, session.innerRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const hr = Math.max(10, width / 85);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = Math.max(2.5, width / 360);
    ctx.beginPath();
    ctx.arc(session.center.x, session.center.y, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(session.center.x - hr * 1.4, session.center.y);
    ctx.lineTo(session.center.x + hr * 1.4, session.center.y);
    ctx.moveTo(session.center.x, session.center.y - hr * 1.4);
    ctx.lineTo(session.center.x, session.center.y + hr * 1.4);
    ctx.stroke();
  }

  ctx.restore();
}

export function bakeSpeedlinesElement(
  width: number,
  height: number,
  layerId: string,
  session: SpeedlinesSession,
  seedOffset = 0
): CanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) {
    drawSpeedlinesToContext(ctx, width, height, session, seedOffset, false);
  }
  const dataUrl = c.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, c);
  return {
    id: `speedlines-${Date.now()}-${seedOffset}-${Math.random().toString(36).slice(2, 6)}`,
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
    opacity: 1,
  };
}

// ============================================================================
// 2. CEL-SHADING CLIPPING TOOL (SOMBRA CEL / CONTRA-LUZ ANIME & CARTOON)
// ============================================================================

export type CelShadeMode = 'shadow' | 'deep-shadow' | 'rim';

export interface CelShadeSession {
  layerId: string;
  width: number;
  height: number;
  mode: CelShadeMode;
  color: string;
  opacity: number;
  brushRadius: number;
  sourceCanvas: HTMLCanvasElement;
  maskCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  hasContent: boolean;
}

export function createCelShadeSession(
  project: Project,
  frameIndex: number,
  layerId: string,
  color = '#1e1b4b'
): CelShadeSession | null {
  const frame = project.frames[frameIndex];
  const layer = project.layers.find((l) => l.id === layerId);
  if (!frame || !layer) return null;

  const w = project.width;
  const h = project.height;

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = w;
  sourceCanvas.height = h;
  const sCtx = sourceCanvas.getContext('2d');
  if (!sCtx) return null;

  renderSingleFrameLayers(
    sCtx,
    w,
    h,
    [{ ...layer, visible: true, opacity: 1 }],
    frame.elements
  );

  // Check if layer has any opaque pixels
  const data = sCtx.getImageData(0, 0, w, h).data;
  let hasAlpha = false;
  for (let i = 3; i < data.length; i += 16) {
    if (data[i] > 8) {
      hasAlpha = true;
      break;
    }
  }
  if (!hasAlpha) return null;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;

  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = w;
  outputCanvas.height = h;

  const sess: CelShadeSession = {
    layerId,
    width: w,
    height: h,
    mode: 'shadow',
    color,
    opacity: 0.38,
    brushRadius: 28,
    sourceCanvas,
    maskCanvas,
    outputCanvas,
    hasContent: false,
  };
  renderCelShadePreview(sess);
  return sess;
}

export function stepCelShadeStroke(
  session: CelShadeSession,
  from: Point,
  to: Point,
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
  mCtx.moveTo(from.x, from.y);
  mCtx.lineTo(to.x, to.y);
  mCtx.stroke();

  mCtx.beginPath();
  mCtx.arc(to.x, to.y, Math.max(2, session.brushRadius), 0, Math.PI * 2);
  mCtx.fill();
  mCtx.restore();

  session.hasContent = true;
  renderCelShadePreview(session);
}

export function applyDirectionalCelShadow(
  session: CelShadeSession,
  angleDeg: number,
  coverage = 0.35
) {
  const mCtx = session.maskCanvas.getContext('2d');
  if (!mCtx) return;
  const w = session.width;
  const h = session.height;

  // Find bounding box of opaque artwork in sourceCanvas
  const sCtx = session.sourceCanvas.getContext('2d');
  if (!sCtx) return;
  const img = sCtx.getImageData(0, 0, w, h).data;
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      if (img[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return;

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const bw = maxX - minX;
  const bh = maxY - minY;
  const offsetDist = Math.max(12, Math.hypot(bw, bh) * (0.04 + coverage * 0.12));
  const rad = (angleDeg * Math.PI) / 180;
  const ox = Math.cos(rad) * offsetDist;
  const oy = Math.sin(rad) * offsetDist;

  // Classic Anime / Cel-animation shadow trick:
  // Fill silhouette in maskCanvas, then punch out a shifted silhouette so the opposite edge gets crisp cel shadow!
  mCtx.save();
  mCtx.clearRect(0, 0, w, h);
  mCtx.globalCompositeOperation = 'source-over';
  mCtx.drawImage(session.sourceCanvas, 0, 0);
  mCtx.globalCompositeOperation = 'destination-out';
  mCtx.drawImage(session.sourceCanvas, ox, oy);
  mCtx.restore();

  // Keep center reference subtle
  void cx;
  void cy;
  session.hasContent = true;
  renderCelShadePreview(session);
}

export function clearCelShadeSession(session: CelShadeSession) {
  const mCtx = session.maskCanvas.getContext('2d');
  if (mCtx) mCtx.clearRect(0, 0, session.width, session.height);
  session.hasContent = false;
  renderCelShadePreview(session);
}

export function renderCelShadePreview(session: CelShadeSession) {
  const oCtx = session.outputCanvas.getContext('2d');
  if (!oCtx) return;
  const w = session.width;
  const h = session.height;

  oCtx.clearRect(0, 0, w, h);
  oCtx.drawImage(session.sourceCanvas, 0, 0);

  if (!session.hasContent) return;

  // Create tinted clipped cel-shade overlay
  const shadeScratch = document.createElement('canvas');
  shadeScratch.width = w;
  shadeScratch.height = h;
  const shCtx = shadeScratch.getContext('2d');
  if (!shCtx) return;

  shCtx.drawImage(session.maskCanvas, 0, 0);
  shCtx.globalCompositeOperation = 'source-in';
  shCtx.fillStyle =
    session.mode === 'rim'
      ? '#ffffff'
      : session.mode === 'deep-shadow'
      ? '#0f172a'
      : session.color;
  shCtx.fillRect(0, 0, w, h);

  // Composite strictly onto opaque source pixels (source-atop)
  oCtx.save();
  oCtx.globalCompositeOperation = 'source-atop';
  oCtx.globalAlpha = session.opacity;
  oCtx.drawImage(shadeScratch, 0, 0);
  oCtx.restore();
}

export function bakeCelShadeSession(session: CelShadeSession): CanvasElement | null {
  if (!session.hasContent) return null;
  const out = document.createElement('canvas');
  out.width = session.width;
  out.height = session.height;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  // Produce ONLY the clipped cel-shade overlay element so vector strokes below stay sharp!
  ctx.drawImage(session.sourceCanvas, 0, 0);
  ctx.globalCompositeOperation = 'source-in';

  const shadeScratch = document.createElement('canvas');
  shadeScratch.width = session.width;
  shadeScratch.height = session.height;
  const shCtx = shadeScratch.getContext('2d');
  if (!shCtx) return null;
  shCtx.drawImage(session.maskCanvas, 0, 0);
  shCtx.globalCompositeOperation = 'source-in';
  shCtx.fillStyle =
    session.mode === 'rim'
      ? '#ffffff'
      : session.mode === 'deep-shadow'
      ? '#0f172a'
      : session.color;
  shCtx.fillRect(0, 0, session.width, session.height);

  ctx.clearRect(0, 0, session.width, session.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(session.sourceCanvas, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.globalAlpha = session.opacity;
  ctx.drawImage(shadeScratch, 0, 0);

  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);

  return {
    id: `celshade-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
// 3. PROFESSIONAL ANIMATION COMPOSITION GUIDES (TV SAFE / THIRDS / TURNAROUND)
// ============================================================================

export function drawProGuideOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  guide: GuideOverlayType
) {
  if (!guide || guide === 'none') return;
  ctx.save();
  const lw = Math.max(1.2, width / 680);

  if (guide === 'thirds') {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
    ctx.lineWidth = lw;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(width / 3, 0);
    ctx.lineTo(width / 3, height);
    ctx.moveTo((width * 2) / 3, 0);
    ctx.lineTo((width * 2) / 3, height);
    ctx.moveTo(0, height / 3);
    ctx.lineTo(width, height / 3);
    ctx.moveTo(0, (height * 2) / 3);
    ctx.lineTo(width, (height * 2) / 3);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
    const r = Math.max(3, width / 260);
    for (const px of [width / 3, (width * 2) / 3]) {
      for (const py of [height / 3, (height * 2) / 3]) {
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (guide === 'tv-safe') {
    // Action Safe (90%)
    const ax = width * 0.05;
    const ay = height * 0.05;
    const aw = width * 0.9;
    const ah = height * 0.9;
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.55)';
    ctx.lineWidth = lw * 1.25;
    ctx.strokeRect(ax, ay, aw, ah);

    // Title Safe (80%)
    const tx = width * 0.1;
    const ty = height * 0.1;
    const tw = width * 0.8;
    const th = height * 0.8;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.52)';
    ctx.setLineDash([10, 6]);
    ctx.strokeRect(tx, ty, tw, th);
    ctx.setLineDash([]);

    // Center ticks
    const tick = Math.max(14, Math.min(width, height) * 0.03);
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.65)';
    ctx.beginPath();
    ctx.moveTo(width / 2 - tick, height / 2);
    ctx.lineTo(width / 2 + tick, height / 2);
    ctx.moveTo(width / 2, height / 2 - tick);
    ctx.lineTo(width / 2, height / 2 + tick);
    ctx.stroke();

    // Labels
    ctx.fillStyle = 'rgba(59, 130, 246, 0.75)';
    ctx.font = `bold ${Math.max(11, Math.round(width / 75))}px monospace`;
    ctx.fillText('ACTION SAFE 90%', ax + 8, ay + 16);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.75)';
    ctx.fillText('TITLE SAFE 80%', tx + 8, ty + 16);
  } else if (guide === 'center-cross') {
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
    ctx.lineWidth = lw;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(168, 85, 247, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width, height);
    ctx.moveTo(width, 0);
    ctx.lineTo(0, height);
    ctx.stroke();
  } else if (guide === 'turnaround') {
    // 8-head Anime / Character Design Model Sheet Grid
    const topPad = height * 0.08;
    const bottomPad = height * 0.92;
    const span = bottomPad - topPad;
    const headH = span / 8;

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.48)';
    ctx.lineWidth = lw;
    ctx.font = `bold ${Math.max(10, Math.round(width / 80))}px monospace`;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.78)';

    const labels = [
      '0 · Tope Cabeza',
      '1 · Mentón',
      '2 · Pecho',
      '3 · Cintura',
      '4 · Cadera',
      '5 · Muslo',
      '6 · Rodillas',
      '7 · Pantorrilla',
      '8 · Suela / Suelo',
    ];

    for (let i = 0; i <= 8; i++) {
      const y = topPad + i * headH;
      ctx.setLineDash(i === 0 || i === 4 || i === 8 ? [] : [6, 6]);
      ctx.beginPath();
      ctx.moveTo(width * 0.06, y);
      ctx.lineTo(width * 0.94, y);
      ctx.stroke();
      ctx.fillText(labels[i] || `${i}`, width * 0.065, y - 4);
    }

    // Front / 3/4 / Side / Back vertical guides
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
    for (const frac of [0.2, 0.4, 0.6, 0.8]) {
      ctx.beginPath();
      ctx.moveTo(width * frac, topPad);
      ctx.lineTo(width * frac, bottomPad);
      ctx.stroke();
    }
  } else if (guide === 'golden-ratio') {
    const phi = 0.61803398875;
    const invPhi = 1 - phi;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.56)';
    ctx.lineWidth = lw;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(width * invPhi, 0);
    ctx.lineTo(width * invPhi, height);
    ctx.moveTo(width * phi, 0);
    ctx.lineTo(width * phi, height);
    ctx.moveTo(0, height * invPhi);
    ctx.lineTo(width, height * invPhi);
    ctx.moveTo(0, height * phi);
    ctx.lineTo(width, height * phi);
    ctx.stroke();

    // Subtle golden spiral arcs across quadrants
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.48)';
    ctx.lineWidth = lw * 1.15;
    const rx = width * phi;
    const ry = height * phi;
    ctx.beginPath();
    ctx.ellipse(rx, ry, rx, ry, 0, Math.PI, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(rx, height * invPhi, width * invPhi, height * invPhi, 0, Math.PI * 1.5, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.font = `bold ${Math.max(10, Math.round(width / 80))}px monospace`;
    ctx.fillText('φ GOLDEN RATIO', 12, 20);
  }

  ctx.restore();
}
