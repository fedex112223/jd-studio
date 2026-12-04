import {
  BoneNode,
  BrushStyle,
  CanvasElement,
  ClipboardData,
  Frame,
  GuideOverlayType,
  LayerMeta,
  MotionPathMode,
  MotionPathShape,
  OnionSkinConfig,
  Point,
  Project,
  SelectionState,
  SymmetryMode,
} from '../types/animation';
import { evaluateCameraAtFrame } from './audioSync';
import {
  CelShadeSession,
  drawProGuideOverlay,
  drawSpeedlinesToContext,
  SpeedlinesSession,
} from './proAnimationTools';
import {
  drawBoneOverlay,
  PuppetMeshData,
  renderDeformedPuppet,
} from './bonePuppet';
import {
  drawSmartLightOverlay,
  SmartLightSession,
} from './smartLighting';
import { EffectsSession } from './layerEffects';
import { AutoFillSession } from './autoFill';
import {
  drawMeshWarpOverlay,
  MeshWarpSession,
  renderMeshWarpPreview,
} from './meshWarp';
import {
  drawMotionPathOverlay,
  drawTransformOverlay,
  renderTransformPreview,
  TransformSession,
} from './transformMesh';
import {
  drawGradientOverlay,
  drawPerspectiveOverlay,
  drawTextElementOnCanvas,
  GradientSession,
  LiquifySession,
  PerspectiveSession,
  TextToolConfig,
} from './proTools';
import {
  CloneSession,
  ColorAdjustSession,
  CropSession,
  drawCropOverlay,
  drawMarqueeOverlay,
  drawPixelGridOverlay,
  drawPixelStrokePreview,
  drawPolygonOverlay,
  drawPolylineOverlay,
  drawRulerOverlay,
  MarqueePreview,
  PixelStrokePreview,
  PolygonPreview,
  PolylineOverlay,
  RulerSession,
  ScatterSession,
  SmudgeSession,
} from './essentialTools';

export interface ViewportTransform {
  pan: { x: number; y: number };
  zoom: number;
  rotation: number;
  flipX: boolean;
  baseScale: number;
}

const bitmapCache = new Map<string, HTMLCanvasElement>();
const customBrushCache = new Map<string, HTMLCanvasElement>();
const loadingUrls = new Set<string>();

export function registerBitmapCanvas(key: string, canvas: HTMLCanvasElement) {
  bitmapCache.set(key, canvas);
}

export function registerCustomBrushCanvas(id: string, canvas: HTMLCanvasElement) {
  customBrushCache.set(id, canvas);
}

export function getCachedBitmap(key?: string): HTMLCanvasElement | undefined {
  return key ? bitmapCache.get(key) : undefined;
}

export function hydrateBitmaps(urls: string[], onLoaded: () => void) {
  for (const url of urls) {
    if (!url || bitmapCache.has(url) || loadingUrls.has(url)) continue;
    loadingUrls.add(url);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 1;
      c.height = img.naturalHeight || 1;
      const ctx = c.getContext('2d');
      if (ctx) ctx.drawImage(img, 0, 0);
      bitmapCache.set(url, c);
      loadingUrls.delete(url);
      onLoaded();
    };
    img.onerror = () => {
      loadingUrls.delete(url);
    };
    img.src = url;
  }
}

export function screenToCanvas(
  clientX: number,
  clientY: number,
  viewportRect: DOMRect,
  canvasWidth: number,
  canvasHeight: number,
  transform: ViewportTransform
): Point {
  const centerX = viewportRect.left + viewportRect.width / 2 + transform.pan.x;
  const centerY = viewportRect.top + viewportRect.height / 2 + transform.pan.y;

  const dx = clientX - centerX;
  const dy = clientY - centerY;

  const rad = (-transform.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;

  const totalScale = transform.baseScale * transform.zoom;
  const flipSign = transform.flipX ? -1 : 1;

  return {
    x: (rx / totalScale) * flipSign + canvasWidth / 2,
    y: ry / totalScale + canvasHeight / 2,
  };
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.closePath();
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function deterministicRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates evenly-spaced smoothed points along a quadratic curve through input points.
 */
function sampleSmoothCurve(points: Point[], stepPx = 3): Point[] {
  if (points.length <= 2) return points;
  const out: Point[] = [points[0]];

  const pushSegment = (p0: Point, p1: Point, p2: Point) => {
    const approxLen = Math.hypot(p1.x - p0.x, p1.y - p0.y) + Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const steps = Math.max(1, Math.min(24, Math.ceil(approxLen / stepPx)));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const mt = 1 - t;
      out.push({
        x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
        y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
      });
    }
  };

  let prev = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const mid = {
      x: (points[i].x + points[i + 1].x) / 2,
      y: (points[i].y + points[i + 1].y) / 2,
    };
    pushSegment(prev, points[i], mid);
    prev = mid;
  }
  out.push(points[points.length - 1]);
  return out;
}

export function drawSmoothStroke(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  strokeColor: string,
  strokeWidth: number,
  opacity: number,
  brushStyle: BrushStyle = 'gpen',
  isEraser = false,
  taperStart = 1,
  taperEnd = 1
) {
  if (points.length === 0) return;

  ctx.save();
  if (isEraser) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.fillStyle = 'rgba(0,0,0,1)';
    ctx.globalAlpha = 1;
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;
    ctx.globalAlpha = opacity;
  }

  if (points.length === 1) {
    if (
      !isEraser &&
      (brushStyle.startsWith('custom-') || customBrushCache.has(brushStyle))
    ) {
      const customCanvas = customBrushCache.get(brushStyle) || getCachedBitmap(brushStyle);
      if (customCanvas) {
        stampCustomBrush(ctx, customCanvas, points[0].x, points[0].y, strokeWidth, strokeColor);
        ctx.restore();
        return;
      }
    }
    const r = Math.max(0.8, (strokeWidth * Math.max(0.2, taperStart)) / 2);
    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const sampled = sampleSmoothCurve(points, 3);
  const cumDist: number[] = [0];
  let totalLen = 0;
  for (let i = 1; i < sampled.length; i++) {
    totalLen += Math.hypot(sampled[i].x - sampled[i - 1].x, sampled[i].y - sampled[i - 1].y);
    cumDist.push(totalLen);
  }

  const hasTaper = !isEraser && (taperStart < 0.99 || taperEnd < 0.99);
  const startZone = Math.min(totalLen * 0.35, Math.max(20, strokeWidth * 5));
  const endZone = Math.min(totalLen * 0.38, Math.max(20, strokeWidth * 5.5));

  const getWidthAt = (idx: number): number => {
    if (!hasTaper || totalLen < 2) return strokeWidth;
    const s = cumDist[idx];
    let mult = 1;
    if (taperStart < 1 && s < startZone) {
      const k = smoothstep(s / Math.max(1, startZone));
      mult *= taperStart + (1 - taperStart) * k;
    }
    const rem = totalLen - s;
    if (taperEnd < 1 && rem < endZone) {
      const k = smoothstep(rem / Math.max(1, endZone));
      mult *= taperEnd + (1 - taperEnd) * k;
    }
    return Math.max(0.8, strokeWidth * mult);
  };

  // Eraser or uniform crisp path
  if (isEraser) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeWidth;
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length; i++) ctx.lineTo(sampled[i].x, sampled[i].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (brushStyle.startsWith('custom-') || customBrushCache.has(brushStyle)) {
    const customCanvas = customBrushCache.get(brushStyle) || getCachedBitmap(brushStyle);
    if (customCanvas) {
      const stampSpacing = Math.max(3, strokeWidth * 0.45);
      let distSinceLastStamp = stampSpacing;
      ctx.globalAlpha = opacity;

      for (let i = 0; i < sampled.length; i++) {
        const pt = sampled[i];
        const w = getWidthAt(i);
        if (i === 0) {
          stampCustomBrush(ctx, customCanvas, pt.x, pt.y, w, strokeColor);
        } else {
          const prev = sampled[i - 1];
          const d = Math.hypot(pt.x - prev.x, pt.y - prev.y);
          distSinceLastStamp += d;
          if (distSinceLastStamp >= stampSpacing) {
            stampCustomBrush(ctx, customCanvas, pt.x, pt.y, w, strokeColor);
            distSinceLastStamp = 0;
          }
        }
      }
      ctx.restore();
      return;
    }
  }

  const getNormalAt = (idx: number): { nx: number; ny: number; ang: number } => {
    const p0 = sampled[Math.max(0, idx - 1)];
    const p1 = sampled[Math.min(sampled.length - 1, idx + 1)];
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    return { nx: -dy / len, ny: dx / len, ang: Math.atan2(dy, dx) };
  };

  // --- MARCADORES Y CALIGRAFÍA ---
  if (brushStyle === 'marker' || brushStyle === 'highlighter' || brushStyle === 'brush-marker') {
    const isHl = brushStyle === 'highlighter';
    const isBm = brushStyle === 'brush-marker';
    ctx.globalAlpha = opacity * (isHl ? 0.34 : isBm ? 0.86 : 0.62);
    ctx.lineCap = isBm ? 'round' : 'square';
    ctx.lineJoin = isBm ? 'round' : 'miter';
    const mult = isHl ? 1.45 : isBm ? 1.15 : 1;
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = getWidthAt(i) * mult;
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'neon-marker') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * 0.72;
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = Math.max(10, strokeWidth * 1.25);
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = getWidthAt(i) * 1.1;
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.88;
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = Math.max(1, getWidthAt(i) * 0.42);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (
    brushStyle === 'calligraphy' ||
    brushStyle === 'chisel-marker' ||
    brushStyle === 'gothic-nib' ||
    brushStyle === 'italic-pen' ||
    brushStyle === 'copperplate'
  ) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (brushStyle === 'chisel-marker' || brushStyle === 'gothic-nib') {
      const nibAngle = brushStyle === 'gothic-nib' ? (35 * Math.PI) / 180 : (-30 * Math.PI) / 180;
      const cosA = Math.cos(nibAngle);
      const sinA = Math.sin(nibAngle);
      ctx.globalAlpha = opacity * (brushStyle === 'chisel-marker' ? 0.78 : 0.95);
      for (let i = 1; i < sampled.length; i++) {
        const p0 = sampled[i - 1];
        const p1 = sampled[i];
        const w0 = getWidthAt(i - 1) * 0.62;
        const w1 = getWidthAt(i) * 0.62;
        ctx.beginPath();
        ctx.moveTo(p0.x - cosA * w0, p0.y - sinA * w0);
        ctx.lineTo(p0.x + cosA * w0, p0.y + sinA * w0);
        ctx.lineTo(p1.x + cosA * w1, p1.y + sinA * w1);
        ctx.lineTo(p1.x - cosA * w1, p1.y - sinA * w1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    const targetAngle = brushStyle === 'italic-pen' ? Math.PI / 4 : Math.PI / 4;
    for (let i = 1; i < sampled.length; i++) {
      const dx = sampled[i].x - sampled[i - 1].x;
      const dy = sampled[i].y - sampled[i - 1].y;
      const angle = Math.atan2(dy, dx);
      let nibFactor = 0.35 + 0.85 * Math.abs(Math.sin(angle - targetAngle));
      if (brushStyle === 'copperplate') {
        // Thick on downstrokes, hairline on upstrokes
        nibFactor = dy >= 0 ? 0.45 + 0.85 * Math.min(1, Math.abs(dy) / (Math.hypot(dx, dy) || 1)) : 0.24;
      } else if (brushStyle === 'italic-pen') {
        nibFactor = 0.28 + 0.92 * Math.abs(Math.sin(angle - Math.PI / 3));
      }
      ctx.lineWidth = Math.max(1, getWidthAt(i) * nibFactor);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'flat-ribbon') {
    ctx.globalAlpha = opacity * 0.9;
    for (let i = 1; i < sampled.length; i++) {
      const n0 = getNormalAt(i - 1);
      const n1 = getNormalAt(i);
      const r0 = getWidthAt(i - 1) * 0.55;
      const r1 = getWidthAt(i) * 0.55;
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x - n0.nx * r0, sampled[i - 1].y - n0.ny * r0);
      ctx.lineTo(sampled[i - 1].x + n0.nx * r0, sampled[i - 1].y + n0.ny * r0);
      ctx.lineTo(sampled[i].x + n1.nx * r1, sampled[i].y + n1.ny * r1);
      ctx.lineTo(sampled[i].x - n1.nx * r1, sampled[i].y - n1.ny * r1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // --- TEXTURAS Y EFECTOS ---
  if (brushStyle === 'airbrush' || brushStyle === 'blend-smear') {
    const isBlend = brushStyle === 'blend-smear';
    ctx.globalAlpha = opacity * (isBlend ? 0.16 : 0.38);
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = Math.max(6, strokeWidth * (isBlend ? 1.2 : 0.95));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = getWidthAt(i) * (isBlend ? 1.45 : 0.9);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'watercolor' || brushStyle === 'wet-wash') {
    const isWet = brushStyle === 'wet-wash';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * (isWet ? 0.16 : 0.2);
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = Math.max(3, strokeWidth * (isWet ? 0.55 : 0.35));
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = getWidthAt(i) * (isWet ? 1.55 : 1.25);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    if (isWet) {
      // Wet pigment pooling rim
      ctx.globalAlpha = opacity * 0.26;
      for (let i = 1; i < sampled.length; i++) {
        const { nx, ny } = getNormalAt(i);
        const r = getWidthAt(i) * 0.72;
        ctx.lineWidth = Math.max(1, getWidthAt(i) * 0.14);
        ctx.beginPath();
        ctx.moveTo(sampled[i - 1].x + nx * r, sampled[i - 1].y + ny * r);
        ctx.lineTo(sampled[i].x + nx * r, sampled[i].y + ny * r);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sampled[i - 1].x - nx * r, sampled[i - 1].y - ny * r);
        ctx.lineTo(sampled[i].x - nx * r, sampled[i].y - ny * r);
        ctx.stroke();
      }
    } else {
      ctx.globalAlpha = opacity * 0.34;
      for (let i = 1; i < sampled.length; i++) {
        ctx.lineWidth = getWidthAt(i) * 0.78;
        ctx.beginPath();
        ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
        ctx.lineTo(sampled[i].x, sampled[i].y);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  // --- PINTURA Y ACUARELA (cont.) ---
  if (brushStyle === 'gouache' || brushStyle === 'tempera') {
    const isTempera = brushStyle === 'tempera';
    ctx.lineCap = isTempera ? 'round' : 'square';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * (isTempera ? 0.72 : 0.94);
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = getWidthAt(i) * (isTempera ? 1.0 : 1.08);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    if (isTempera) {
      ctx.globalAlpha = opacity * 0.25;
      for (let i = 0; i < sampled.length; i += 2) {
        const w = getWidthAt(i);
        const sx = sampled[i].x + (deterministicRand(i * 19) - 0.5) * w * 1.1;
        const sy = sampled[i].y + (deterministicRand(i * 29) - 0.5) * w * 1.1;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.8, w * 0.16), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'oil-impasto') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Base paint body
    ctx.globalAlpha = opacity * 0.85;
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = getWidthAt(i) * 1.05;
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    // Bristle ridges + subtle specular highlight ridge
    const offsets = [-0.36, -0.12, 0.14, 0.36];
    offsets.forEach((off, bIdx) => {
      ctx.strokeStyle = bIdx === 0 ? '#ffffff' : strokeColor;
      ctx.globalAlpha = opacity * (bIdx === 0 ? 0.24 : 0.42);
      for (let i = 1; i < sampled.length; i++) {
        const n0 = getNormalAt(i - 1);
        const n1 = getNormalAt(i);
        const w0 = getWidthAt(i - 1);
        const w1 = getWidthAt(i);
        ctx.lineWidth = Math.max(0.8, w1 * 0.18);
        ctx.beginPath();
        ctx.moveTo(sampled[i - 1].x + n0.nx * w0 * off, sampled[i - 1].y + n0.ny * w0 * off);
        ctx.lineTo(sampled[i].x + n1.nx * w1 * off, sampled[i].y + n1.ny * w1 * off);
        ctx.stroke();
      }
    });
    ctx.restore();
    return;
  }

  if (brushStyle === 'acrylic-flat' || brushStyle === 'palette-knife') {
    const isKnife = brushStyle === 'palette-knife';
    const spacing = Math.max(2.5, strokeWidth * (isKnife ? 0.42 : 0.28));
    let acc = spacing;
    ctx.globalAlpha = opacity * (isKnife ? 0.92 : 0.8);
    for (let i = 1; i < sampled.length; i++) {
      const d = cumDist[i] - cumDist[i - 1];
      acc += d;
      if (acc >= spacing || i === 1) {
        acc = 0;
        const w = getWidthAt(i);
        const { ang } = getNormalAt(i);
        ctx.save();
        ctx.translate(sampled[i].x, sampled[i].y);
        ctx.rotate(isKnife ? ang + 0.35 : 0.48);
        const rw = w * (isKnife ? 1.35 : 1.15);
        const rh = Math.max(2, w * (isKnife ? 0.26 : 0.45));
        ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
        ctx.restore();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'dry-brush' || brushStyle === 'fan-brush') {
    const isFan = brushStyle === 'fan-brush';
    const strands = isFan ? 7 : 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let s = 0; s < strands; s++) {
      const normOff = (s / (strands - 1) - 0.5) * (isFan ? 1.8 : 1.1);
      for (let i = 1; i < sampled.length; i++) {
        // Dry-brush skips deterministically along distance
        if (!isFan && deterministicRand(i * 13 + s * 41) < 0.34) continue;
        const n0 = getNormalAt(i - 1);
        const n1 = getNormalAt(i);
        const w0 = getWidthAt(i - 1);
        const w1 = getWidthAt(i);
        const jitter = (deterministicRand(i * 7 + s * 17) - 0.5) * 0.14;
        ctx.globalAlpha = opacity * (isFan ? 0.68 : 0.45 + deterministicRand(i + s) * 0.35);
        ctx.lineWidth = Math.max(0.8, w1 * (isFan ? 0.15 : 0.22));
        ctx.beginPath();
        ctx.moveTo(
          sampled[i - 1].x + n0.nx * w0 * (normOff + jitter),
          sampled[i - 1].y + n0.ny * w0 * (normOff + jitter)
        );
        ctx.lineTo(
          sampled[i].x + n1.nx * w1 * (normOff + jitter),
          sampled[i].y + n1.ny * w1 * (normOff + jitter)
        );
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  // --- LÁPICES Y CARBONCILLO ---
  if (
    brushStyle === 'pencil' ||
    brushStyle === 'charcoal' ||
    brushStyle === 'pencil-2b' ||
    brushStyle === 'pencil-6b' ||
    brushStyle === 'pencil-h' ||
    brushStyle === 'colored-pencil' ||
    brushStyle === 'pastel-chalk' ||
    brushStyle === 'conte-crayon'
  ) {
    const isCharcoal = brushStyle === 'charcoal';
    const is2B = brushStyle === 'pencil-2b';
    const is6B = brushStyle === 'pencil-6b';
    const isH = brushStyle === 'pencil-h';
    const isColored = brushStyle === 'colored-pencil';
    const isPastel = brushStyle === 'pastel-chalk';
    const isConte = brushStyle === 'conte-crayon';

    ctx.lineCap = isConte ? 'square' : 'round';
    ctx.lineJoin = 'round';
    const coreAlpha = isH
      ? 0.42
      : isPastel
      ? 0.48
      : isCharcoal
      ? 0.55
      : isColored
      ? 0.66
      : is2B
      ? 0.78
      : is6B
      ? 0.86
      : isConte
      ? 0.75
      : 0.68;
    const widthMult = isH
      ? 0.52
      : is2B
      ? 0.82
      : is6B
      ? 1.12
      : isPastel
      ? 1.25
      : isConte
      ? 1.08
      : isCharcoal
      ? 0.85
      : 0.72;

    ctx.globalAlpha = opacity * coreAlpha;
    for (let i = 1; i < sampled.length; i++) {
      if (isConte && deterministicRand(i * 19) < 0.16) continue;
      const w = getWidthAt(i);
      ctx.lineWidth = Math.max(0.8, w * widthMult);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();

      const grains = isPastel || is6B ? 5 : isCharcoal || isColored ? 4 : isH ? 1 : 2;
      ctx.save();
      ctx.globalAlpha = opacity * (isPastel ? 0.32 : is6B ? 0.4 : isH ? 0.18 : 0.28);
      for (let g = 0; g < grains; g++) {
        const r1 = deterministicRand(i * 17 + g * 31) - 0.5;
        const r2 = deterministicRand(i * 23 + g * 47) - 0.5;
        const spread = isPastel ? 1.45 : isCharcoal || is6B ? 1.25 : 0.9;
        const gx = sampled[i].x + r1 * w * spread;
        const gy = sampled[i].y + r2 * w * spread;
        const gr = Math.max(0.5, w * (isPastel || isCharcoal ? 0.22 : 0.14));
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'sketch-multi') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let pass = 0; pass < 3; pass++) {
      ctx.globalAlpha = opacity * (pass === 0 ? 0.55 : 0.34);
      for (let i = 1; i < sampled.length; i++) {
        const w = getWidthAt(i);
        const phase = cumDist[i] * 0.06 + pass * 2.1;
        const { nx, ny } = getNormalAt(i);
        const off = pass === 0 ? 0 : Math.sin(phase) * w * (0.28 + pass * 0.14);
        const pPhase = cumDist[i - 1] * 0.06 + pass * 2.1;
        const pn = getNormalAt(i - 1);
        const pOff = pass === 0 ? 0 : Math.sin(pPhase) * w * (0.28 + pass * 0.14);
        ctx.lineWidth = Math.max(0.8, w * (pass === 0 ? 0.6 : 0.38));
        ctx.beginPath();
        ctx.moveTo(sampled[i - 1].x + pn.nx * pOff, sampled[i - 1].y + pn.ny * pOff);
        ctx.lineTo(sampled[i].x + nx * off, sampled[i].y + ny * off);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  // --- TEXTURAS Y EFECTOS (cont.) ---
  if (brushStyle === 'spray' || brushStyle === 'stipple' || brushStyle === 'splatter') {
    const isStipple = brushStyle === 'stipple';
    const isSplatter = brushStyle === 'splatter';
    const spacing = isSplatter ? Math.max(4, strokeWidth * 0.55) : 3;
    let acc = spacing;
    for (let i = 0; i < sampled.length; i++) {
      const d = i > 0 ? cumDist[i] - cumDist[i - 1] : spacing;
      acc += d;
      if (isSplatter && acc < spacing) continue;
      acc = 0;
      const w = getWidthAt(i);
      const count = isStipple
        ? Math.max(2, Math.round(w * 0.45))
        : isSplatter
        ? Math.max(2, Math.round(w * 0.35))
        : Math.max(3, Math.round(w * 0.55));
      for (let dIdx = 0; dIdx < count; dIdx++) {
        const ang = deterministicRand(i * 37 + dIdx * 13) * Math.PI * 2;
        const maxRad = isSplatter ? w * 1.75 : isStipple ? w * 0.68 : w * 1.1;
        const rad = deterministicRand(i * 53 + dIdx * 19) * maxRad;
        const sx = sampled[i].x + Math.cos(ang) * rad;
        const sy = sampled[i].y + Math.sin(ang) * rad;
        const dotR = isStipple
          ? Math.max(0.6, w * 0.1)
          : isSplatter
          ? Math.max(0.9, deterministicRand(i * 11 + dIdx * 7) * Math.max(2, w * 0.32))
          : Math.max(0.7, deterministicRand(i * 11 + dIdx * 7) * Math.max(1.5, w * 0.15));
        ctx.globalAlpha = opacity * (isStipple ? 0.78 : 0.35 + deterministicRand(i + dIdx) * 0.55);
        ctx.beginPath();
        ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'halftone-dots') {
    const cell = Math.max(5, Math.round(strokeWidth * 0.55));
    const seen = new Set<string>();
    ctx.globalAlpha = opacity * 0.9;
    for (let i = 0; i < sampled.length; i++) {
      const r = getWidthAt(i) * 0.85;
      const gx0 = Math.floor((sampled[i].x - r) / cell);
      const gx1 = Math.ceil((sampled[i].x + r) / cell);
      const gy0 = Math.floor((sampled[i].y - r) / cell);
      const gy1 = Math.ceil((sampled[i].y + r) / cell);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gy = gy0; gy <= gy1; gy++) {
          const cx = gx * cell + (gy % 2 === 0 ? 0 : cell * 0.5);
          const cy = gy * cell;
          const dist = Math.hypot(cx - sampled[i].x, cy - sampled[i].y);
          if (dist <= r) {
            const key = `${gx},${gy}`;
            if (seen.has(key)) continue;
            seen.add(key);
            const falloff = 1 - (dist / Math.max(1, r)) * 0.55;
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(0.9, cell * 0.32 * falloff), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'crosshatch') {
    const spacing = Math.max(4, strokeWidth * 0.45);
    let acc = spacing;
    ctx.lineCap = 'round';
    ctx.globalAlpha = opacity * 0.72;
    for (let i = 1; i < sampled.length; i++) {
      acc += cumDist[i] - cumDist[i - 1];
      if (acc < spacing && i !== 1) continue;
      acc = 0;
      const w = getWidthAt(i);
      const r = w * 0.68;
      ctx.lineWidth = Math.max(0.9, w * 0.14);
      const cx = sampled[i].x;
      const cy = sampled[i].y;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.7, cy - r * 0.7);
      ctx.lineTo(cx + r * 0.7, cy + r * 0.7);
      ctx.moveTo(cx - r * 0.7, cy + r * 0.7);
      ctx.lineTo(cx + r * 0.7, cy - r * 0.7);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'dashed-stitch') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const dashLen = Math.max(6, strokeWidth * 1.45);
    const gapLen = Math.max(4, strokeWidth * 0.9);
    const cycle = dashLen + gapLen;
    for (let i = 1; i < sampled.length; i++) {
      const pos = cumDist[i] % cycle;
      if (pos > dashLen) continue;
      ctx.lineWidth = Math.max(1, getWidthAt(i) * 0.75);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'sparkle-trail') {
    const spacing = Math.max(7, strokeWidth * 0.9);
    let acc = spacing;
    for (let i = 0; i < sampled.length; i++) {
      const d = i > 0 ? cumDist[i] - cumDist[i - 1] : spacing;
      acc += d;
      if (acc < spacing) continue;
      acc = 0;
      const w = getWidthAt(i);
      const ox = (deterministicRand(i * 19) - 0.5) * w * 1.3;
      const oy = (deterministicRand(i * 31) - 0.5) * w * 1.3;
      const sx = sampled[i].x + ox;
      const sy = sampled[i].y + oy;
      const sr = Math.max(3, w * (0.42 + deterministicRand(i * 43) * 0.55));
      ctx.globalAlpha = opacity * (0.65 + deterministicRand(i * 11) * 0.35);
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = Math.max(4, sr * 0.9);
      drawStarPath(ctx, sx, sy, 4, sr, sr * 0.22);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(
        sampled[i].x - ox * 0.7,
        sampled[i].y - oy * 0.7,
        Math.max(1, sr * 0.22),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'smoke-wisp') {
    const spacing = Math.max(4, strokeWidth * 0.45);
    let acc = spacing;
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = Math.max(6, strokeWidth * 0.9);
    for (let i = 0; i < sampled.length; i++) {
      const d = i > 0 ? cumDist[i] - cumDist[i - 1] : spacing;
      acc += d;
      if (acc < spacing) continue;
      acc = 0;
      const w = getWidthAt(i);
      const driftX = (deterministicRand(i * 29) - 0.5) * w * 0.7;
      const driftY = (deterministicRand(i * 37) - 0.5) * w * 0.7;
      ctx.globalAlpha = opacity * 0.14;
      ctx.beginPath();
      ctx.arc(sampled[i].x + driftX, sampled[i].y + driftY, w * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'rainbow-prism') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < sampled.length; i++) {
      const hue = Math.round((cumDist[i] * 1.35) % 360);
      ctx.strokeStyle = `hsl(${hue}, 88%, 54%)`;
      ctx.lineWidth = getWidthAt(i);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // --- ANIME Y CARICATURA (16 PINCELES ESPECIALIZADOS) ---
  if (brushStyle === 'anime-lineart') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < sampled.length; i++) {
      const t = cumDist[i] / Math.max(1, totalLen);
      const sharp = 0.72 + 0.34 * Math.sin(t * Math.PI);
      ctx.lineWidth = Math.max(0.7, getWidthAt(i) * sharp);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'sakuga-genga') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const spacing = Math.max(1.8, strokeWidth * 0.25);
    let acc = spacing;
    for (let i = 1; i < sampled.length; i++) {
      const w = getWidthAt(i);
      ctx.globalAlpha = opacity * 0.72;
      ctx.lineWidth = Math.max(0.8, w * 0.85);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();

      const d = cumDist[i] - cumDist[i - 1];
      acc += d;
      if (acc >= spacing) {
        acc = 0;
        for (let g = 0; g < 3; g++) {
          const rx = (deterministicRand(i * 19 + g * 7) - 0.5) * w * 0.75;
          const ry = (deterministicRand(i * 31 + g * 11) - 0.5) * w * 0.75;
          ctx.globalAlpha = opacity * (0.2 + deterministicRand(i + g) * 0.35);
          ctx.beginPath();
          ctx.arc(sampled[i].x + rx, sampled[i].y + ry, Math.max(0.7, w * 0.16), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'anime-hair-shine') {
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    for (let i = 1; i < sampled.length; i++) {
      const p0 = sampled[i - 1];
      const p1 = sampled[i];
      const w0 = getWidthAt(i - 1) * 0.65;
      const w1 = getWidthAt(i) * 0.65;
      const ang = -Math.PI / 5;
      const cx = Math.cos(ang);
      const sy = Math.sin(ang);
      ctx.globalAlpha = opacity * 0.92;
      ctx.beginPath();
      ctx.moveTo(p0.x - cx * w0, p0.y - sy * w0);
      ctx.lineTo(p0.x + cx * w0, p0.y + sy * w0);
      ctx.lineTo(p1.x + cx * w1, p1.y + sy * w1);
      ctx.lineTo(p1.x - cx * w1, p1.y - sy * w1);
      ctx.closePath();
      ctx.fill();

      // Glossy anime specular split gap accent
      if (i % 6 === 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(p1.x + cx * w1 * 0.35, p1.y + sy * w1 * 0.35, Math.max(1.2, w1 * 0.25), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'sakuga-smear') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const offsets = [-0.75, -0.38, 0, 0.38, 0.75];
    offsets.forEach((off, idx) => {
      const alphaMul = idx === 2 ? 0.78 : idx === 1 || idx === 3 ? 0.45 : 0.24;
      const widthMul = idx === 2 ? 0.62 : 0.22;
      ctx.globalAlpha = opacity * alphaMul;
      for (let i = 1; i < sampled.length; i++) {
        const n0 = getNormalAt(i - 1);
        const n1 = getNormalAt(i);
        const w0 = getWidthAt(i - 1);
        const w1 = getWidthAt(i);
        const shift0 = w0 * off * 1.15;
        const shift1 = w1 * off * 1.15;
        ctx.lineWidth = Math.max(0.8, w1 * widthMul);
        ctx.beginPath();
        ctx.moveTo(sampled[i - 1].x + n0.nx * shift0, sampled[i - 1].y + n0.ny * shift0);
        ctx.lineTo(sampled[i].x + n1.nx * shift1, sampled[i].y + n1.ny * shift1);
        ctx.stroke();
      }
    });
    ctx.restore();
    return;
  }

  if (brushStyle === 'manga-screentone') {
    const cell = Math.max(4, strokeWidth * 0.42);
    const dotR = cell * 0.28;
    const seen = new Set<string>();
    ctx.globalAlpha = opacity * 0.85;
    for (let i = 0; i < sampled.length; i++) {
      const w = getWidthAt(i);
      const r = w * 0.65;
      const minGx = Math.floor((sampled[i].x - r) / cell);
      const maxGx = Math.ceil((sampled[i].x + r) / cell);
      const minGy = Math.floor((sampled[i].y - r) / cell);
      const maxGy = Math.ceil((sampled[i].y + r) / cell);
      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          const px = gx * cell + (gy % 2 === 0 ? 0 : cell * 0.5);
          const py = gy * cell;
          if (Math.hypot(px - sampled[i].x, py - sampled[i].y) <= r) {
            const key = `${gx},${gy}`;
            if (!seen.has(key)) {
              seen.add(key);
              ctx.beginPath();
              ctx.arc(px, py, dotR, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'dbz-ink') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    for (let i = 1; i < sampled.length; i++) {
      const t = cumDist[i] / Math.max(1, totalLen);
      // Angular shonen dynamic contrast: bold muscles & sharp tapered points
      const shonenDyn = 0.68 + 0.52 * Math.sin(t * Math.PI);
      ctx.lineWidth = Math.max(0.9, getWidthAt(i) * shonenDyn);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'dbz-ki-aura') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Outer glowing Ki aura
    ctx.save();
    ctx.globalAlpha = opacity * 0.42;
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = Math.max(12, strokeWidth * 1.6);
    for (let i = 1; i < sampled.length; i++) {
      const w = getWidthAt(i);
      const flame = 1.45 + 0.45 * Math.sin(i * 0.85);
      ctx.lineWidth = w * flame;
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();

    // Jagged Ki flame tongues
    ctx.globalAlpha = opacity * 0.72;
    for (let i = 2; i < sampled.length; i += 3) {
      const { nx, ny } = getNormalAt(i);
      const w = getWidthAt(i);
      const side = i % 2 === 0 ? 1 : -1;
      const spike = w * (0.9 + deterministicRand(i * 19) * 1.15);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 2].x, sampled[i - 2].y);
      ctx.lineTo(sampled[i - 1].x + nx * spike * side, sampled[i - 1].y + ny * spike * side);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.closePath();
      ctx.fill();
    }

    // White-hot inner energy core
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.92;
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = Math.max(1.2, getWidthAt(i) * 0.44);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'dbz-spark-lightning') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    ctx.save();
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = Math.max(8, strokeWidth * 1.1);
    ctx.globalAlpha = opacity * 0.85;
    let prevX = sampled[0].x;
    let prevY = sampled[0].y;
    for (let i = 2; i < sampled.length; i += 2) {
      const { nx, ny } = getNormalAt(i);
      const w = getWidthAt(i);
      const jag = (deterministicRand(i * 41) - 0.5) * w * 1.85;
      const tx = sampled[i].x + nx * jag;
      const ty = sampled[i].y + ny * jag;
      ctx.lineWidth = Math.max(1.2, w * 0.42);
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      prevX = tx;
      prevY = ty;
    }
    // White electric core
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.9;
    prevX = sampled[0].x;
    prevY = sampled[0].y;
    for (let i = 2; i < sampled.length; i += 2) {
      const { nx, ny } = getNormalAt(i);
      const w = getWidthAt(i);
      const jag = (deterministicRand(i * 41) - 0.5) * w * 1.85;
      const tx = sampled[i].x + nx * jag;
      const ty = sampled[i].y + ny * jag;
      ctx.lineWidth = Math.max(0.8, w * 0.16);
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      prevX = tx;
      prevY = ty;
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  if (brushStyle === 'dbz-impact-cross') {
    ctx.lineCap = 'round';
    const spacing = Math.max(3.5, strokeWidth * 0.42);
    let acc = spacing;
    ctx.globalAlpha = opacity * 0.85;
    for (let i = 1; i < sampled.length; i++) {
      const d = cumDist[i] - cumDist[i - 1];
      acc += d;
      if (acc < spacing) continue;
      acc = 0;
      const { nx, ny, ang } = getNormalAt(i);
      const w = getWidthAt(i);
      const half = w * (0.6 + deterministicRand(i * 23) * 0.65);
      const slant = Math.cos(ang + 0.4) * w * 0.25;
      ctx.lineWidth = Math.max(0.8, w * 0.16);
      ctx.beginPath();
      ctx.moveTo(sampled[i].x - nx * half - slant, sampled[i].y - ny * half);
      ctx.lineTo(sampled[i].x + nx * half + slant, sampled[i].y + ny * half);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'simpsons-monoline') {
    // Classic Matt Groening / 90s TV uniform monoline with crisp rounded joins
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.2, strokeWidth);
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length; i++) ctx.lineTo(sampled[i].x, sampled[i].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (brushStyle === 'cartoon-cel-wobble') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < sampled.length; i++) {
      const w = getWidthAt(i);
      const wobble = 0.88 + 0.22 * Math.sin(cumDist[i] * 0.18 + deterministicRand(i) * 0.7);
      ctx.lineWidth = Math.max(1, w * wobble);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'cartoon-squash-line') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < sampled.length; i++) {
      const t = cumDist[i] / Math.max(1, totalLen);
      const swell = 0.72 + 0.58 * Math.pow(Math.sin(t * Math.PI), 0.7);
      ctx.lineWidth = Math.max(1, getWidthAt(i) * swell);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'totaldrama-vector') {
    // Ultra-crisp geometric Flash cut-out vector chisel stroke
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 6;
    for (let i = 1; i < sampled.length; i++) {
      const p0 = sampled[i - 1];
      const p1 = sampled[i];
      const n0 = getNormalAt(i - 1);
      const n1 = getNormalAt(i);
      const w0 = getWidthAt(i - 1) * 0.56;
      const w1 = getWidthAt(i) * 0.56;
      ctx.beginPath();
      ctx.moveTo(p0.x - n0.nx * w0, p0.y - n0.ny * w0);
      ctx.lineTo(p0.x + n0.nx * w0, p0.y + n0.ny * w0);
      ctx.lineTo(p1.x + n1.nx * w1, p1.y + n1.ny * w1);
      ctx.lineTo(p1.x - n1.nx * w1, p1.y - n1.ny * w1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'totaldrama-bold-rim') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    // Heavy outer silhouette border
    ctx.globalAlpha = opacity;
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = Math.max(2, getWidthAt(i) * 1.38);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'cel-shadow-hard') {
    // Zero-blur hard-edge cel shading brush
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = Math.min(0.65, opacity * 0.45);
    ctx.lineWidth = Math.max(2, strokeWidth * 1.35);
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length; i++) ctx.lineTo(sampled[i].x, sampled[i].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (brushStyle === 'rim-light-edge') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.save();
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = Math.max(6, strokeWidth * 0.85);
    ctx.globalAlpha = opacity * 0.55;
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = getWidthAt(i) * 1.15;
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.95;
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = Math.max(0.8, getWidthAt(i) * 0.52);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // --- TINTA Y CÓMIC (cont.) ---
  if (brushStyle === 'doubleink') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const side of [-1, 1]) {
      for (let i = 1; i < sampled.length; i++) {
        const n0 = getNormalAt(i - 1);
        const n1 = getNormalAt(i);
        const w0 = getWidthAt(i - 1);
        const w1 = getWidthAt(i);
        ctx.lineWidth = Math.max(1, w1 * 0.28);
        ctx.beginPath();
        ctx.moveTo(sampled[i - 1].x + n0.nx * w0 * 0.35 * side, sampled[i - 1].y + n0.ny * w0 * 0.35 * side);
        ctx.lineTo(sampled[i].x + n1.nx * w1 * 0.35 * side, sampled[i].y + n1.ny * w1 * 0.35 * side);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'outlineglow') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * 0.28;
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = getWidthAt(i) * 1.5;
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.globalAlpha = opacity;
    for (let i = 1; i < sampled.length; i++) {
      ctx.lineWidth = Math.max(1, getWidthAt(i) * 0.58);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'sumibrush') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < sampled.length; i++) {
      const w = getWidthAt(i);
      ctx.globalAlpha = opacity * 0.92;
      ctx.lineWidth = Math.max(1, w * 0.85);
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
      if (deterministicRand(i * 23) > 0.35) {
        const { nx, ny } = getNormalAt(i);
        ctx.globalAlpha = opacity * 0.36;
        ctx.lineWidth = Math.max(0.8, w * 0.22);
        ctx.beginPath();
        ctx.moveTo(sampled[i - 1].x + nx * w * 0.42, sampled[i - 1].y + ny * w * 0.42);
        ctx.lineTo(sampled[i].x + nx * w * 0.42, sampled[i].y + ny * w * 0.42);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'roughink') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < sampled.length; i++) {
      const w = getWidthAt(i);
      const j0 = (deterministicRand((i - 1) * 31) - 0.5) * w * 0.22;
      const j1 = (deterministicRand(i * 31) - 0.5) * w * 0.22;
      const n0 = getNormalAt(i - 1);
      const n1 = getNormalAt(i);
      ctx.lineWidth = Math.max(1, w * (0.85 + deterministicRand(i * 13) * 0.32));
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x + n0.nx * j0, sampled[i - 1].y + n0.ny * j0);
      ctx.lineTo(sampled[i].x + n1.nx * j1, sampled[i].y + n1.ny * j1);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 'gpen' | 'mechanical' | 'ink' | 'marupen' | 'kaburapen' | 'fudepen' | 'technicalpen'
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (!hasTaper && brushStyle !== 'ink' && brushStyle !== 'kaburapen' && brushStyle !== 'fudepen') {
    const mult =
      brushStyle === 'technicalpen'
        ? 0.48
        : brushStyle === 'marupen'
        ? 0.42
        : brushStyle === 'mechanical'
        ? 0.65
        : 1;
    ctx.lineWidth = Math.max(0.9, strokeWidth * mult);
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length; i++) ctx.lineTo(sampled[i].x, sampled[i].y);
    ctx.stroke();
  } else {
    for (let i = 1; i < sampled.length; i++) {
      let w = getWidthAt(i);
      if (brushStyle === 'mechanical') w = Math.max(0.9, w * 0.65);
      else if (brushStyle === 'technicalpen') w = Math.max(0.9, strokeWidth * 0.48);
      else if (brushStyle === 'marupen') w = Math.max(0.8, w * 0.44);
      else if (brushStyle === 'kaburapen') {
        w = Math.max(1, w * (0.78 + 0.16 * Math.sin((cumDist[i] / Math.max(1, totalLen)) * Math.PI)));
      } else if (brushStyle === 'ink') {
        const swell = 1 + 0.14 * Math.sin((cumDist[i] / Math.max(1, totalLen)) * Math.PI);
        w *= swell;
      } else if (brushStyle === 'fudepen') {
        const dy = Math.abs(sampled[i].y - sampled[i - 1].y);
        const d = Math.hypot(sampled[i].x - sampled[i - 1].x, dy) || 1;
        w *= 0.55 + 0.85 * (dy / d);
      }
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawElement(ctx: CanvasRenderingContext2D, el: CanvasElement) {
  if (el.type === 'path' && el.points) {
    drawSmoothStroke(
      ctx,
      el.points,
      el.stroke,
      el.strokeWidth,
      el.opacity,
      el.brushStyle || 'gpen',
      Boolean(el.isEraser),
      el.taperStart ?? 1,
      el.taperEnd ?? 1
    );
    return;
  }

  if (el.type === 'lasso-fill' && el.points && el.points.length > 2) {
    ctx.save();
    ctx.globalAlpha = el.opacity;
    ctx.fillStyle = el.fill;
    ctx.beginPath();
    ctx.moveTo(el.points[0].x, el.points[0].y);
    for (let i = 1; i < el.points.length; i++) {
      ctx.lineTo(el.points[i].x, el.points[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (el.type === 'fill' || el.type === 'bitmap') {
    const cached = el.dataUrl ? bitmapCache.get(el.dataUrl) : undefined;
    if (cached) {
      ctx.save();
      ctx.globalAlpha = el.opacity;
      ctx.drawImage(
        cached,
        el.x,
        el.y,
        el.width ?? cached.width,
        el.height ?? cached.height
      );
      ctx.restore();
    }
    return;
  }

  if (el.type === 'erase-mask') {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    if (el.points && el.points.length > 2) {
      ctx.beginPath();
      ctx.moveTo(el.points[0].x, el.points[0].y);
      for (let i = 1; i < el.points.length; i++) {
        ctx.lineTo(el.points[i].x, el.points[i].y);
      }
      ctx.closePath();
      ctx.fill();
    } else if (el.dataUrl) {
      const cached = bitmapCache.get(el.dataUrl);
      if (cached) {
        ctx.drawImage(cached, el.x, el.y, el.width ?? cached.width, el.height ?? cached.height);
      }
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.globalAlpha = el.opacity;
  ctx.fillStyle = el.fill;
  ctx.strokeStyle = el.stroke;
  ctx.lineWidth = el.strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (el.type === 'circle') {
    ctx.beginPath();
    ctx.arc(el.x, el.y, el.radius || 30, 0, Math.PI * 2);
    if (el.fill !== 'transparent') ctx.fill();
    if (el.strokeWidth > 0) ctx.stroke();
  } else if (el.type === 'rect') {
    ctx.beginPath();
    ctx.rect(el.x, el.y, el.width || 50, el.height || 50);
    if (el.fill !== 'transparent') ctx.fill();
    if (el.strokeWidth > 0) ctx.stroke();
  } else if (el.type === 'line') {
    ctx.beginPath();
    ctx.moveTo(el.x, el.y);
    ctx.lineTo(el.endX ?? el.x, el.endY ?? el.y);
    ctx.stroke();
  } else if (el.type === 'star') {
    const r = el.radius || 40;
    drawStarPath(ctx, el.x, el.y, 5, r, r * 0.45);
    if (el.fill !== 'transparent') ctx.fill();
    if (el.strokeWidth > 0) ctx.stroke();
  }

  ctx.restore();
}

let layerScratchCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(width: number, height: number): HTMLCanvasElement {
  if (!layerScratchCanvas) {
    layerScratchCanvas = document.createElement('canvas');
  }
  if (layerScratchCanvas.width !== width || layerScratchCanvas.height !== height) {
    layerScratchCanvas.width = width;
    layerScratchCanvas.height = height;
  }
  return layerScratchCanvas;
}

export function renderSingleFrameLayers(
  targetCtx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layers: LayerMeta[],
  elements: CanvasElement[],
  tintColor?: string,
  extraAlpha = 1,
  puppetOverride?: {
    mesh: PuppetMeshData;
    bones: BoneNode[];
    falloffPad?: number;
    falloffPower?: number;
  } | null,
  transformOverride?: TransformSession | null,
  smartLightOverride?: SmartLightSession | null,
  effectsOverride?: EffectsSession | null,
  autoFillOverride?: AutoFillSession | null,
  meshWarpOverride?: MeshWarpSession | null,
  liquifyOverride?: LiquifySession | null,
  smudgeOverride?: SmudgeSession | null,
  cloneOverride?: CloneSession | null,
  colorAdjustOverride?: ColorAdjustSession | null,
  celShadeOverride?: CelShadeSession | null
) {
  const scratch = getScratchCanvas(width, height);
  const sCtx = scratch.getContext('2d');
  if (!sCtx) return;

  for (const layer of layers) {
    if (!layer.visible) continue;

    if (puppetOverride && puppetOverride.mesh.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      renderDeformedPuppet(
        sCtx,
        puppetOverride.mesh,
        puppetOverride.bones,
        puppetOverride.falloffPad,
        puppetOverride.falloffPower
      );
    } else if (meshWarpOverride && meshWarpOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      if (meshWarpOverride.hadSelection && meshWarpOverride.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) {
          drawElement(sCtx, el);
        }
        drawElement(sCtx, createEraseMaskElement(layer.id, meshWarpOverride.selection));
      }
      renderMeshWarpPreview(sCtx, meshWarpOverride);
    } else if (transformOverride && transformOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      if (transformOverride.hadSelection && transformOverride.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) {
          drawElement(sCtx, el);
        }
        drawElement(sCtx, createEraseMaskElement(layer.id, transformOverride.selection));
      }
      renderTransformPreview(sCtx, transformOverride);
    } else if (smartLightOverride && smartLightOverride.analysis.layerId === layer.id) {
      const a = smartLightOverride.analysis;
      sCtx.clearRect(0, 0, width, height);
      if (a.hadSelection && a.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) {
          drawElement(sCtx, el);
        }
        drawElement(sCtx, createEraseMaskElement(layer.id, a.selection));
      }
      sCtx.drawImage(a.outputCanvas, a.bounds.x, a.bounds.y);
    } else if (effectsOverride && effectsOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      if (effectsOverride.hadSelection && effectsOverride.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) {
          drawElement(sCtx, el);
        }
        drawElement(
          sCtx,
          createEraseMaskElement(layer.id, effectsOverride.selection)
        );
      }
      sCtx.drawImage(
        effectsOverride.outputCanvas,
        effectsOverride.paddedBounds.x,
        effectsOverride.paddedBounds.y
      );
    } else if (autoFillOverride && autoFillOverride.layerId === layer.id) {
      const layerEls = elements.filter((el) => el.layerId === layer.id);
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(autoFillOverride.previewCanvas, 0, 0);
      for (const el of layerEls) {
        drawElement(sCtx, el);
      }
    } else if (liquifyOverride && liquifyOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(liquifyOverride.workCanvas, 0, 0);
    } else if (smudgeOverride && smudgeOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(smudgeOverride.workCanvas, 0, 0);
    } else if (cloneOverride && cloneOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(cloneOverride.workCanvas, 0, 0);
    } else if (colorAdjustOverride && colorAdjustOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(colorAdjustOverride.outputCanvas, 0, 0);
    } else if (celShadeOverride && celShadeOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(celShadeOverride.outputCanvas, 0, 0);
    } else {
      const layerEls = elements.filter((el) => el.layerId === layer.id);
      if (layerEls.length === 0) continue;

      sCtx.clearRect(0, 0, width, height);
      for (const el of layerEls) {
        drawElement(sCtx, el);
      }
    }

    if (tintColor) {
      sCtx.save();
      sCtx.globalCompositeOperation = 'source-in';
      sCtx.fillStyle = tintColor;
      sCtx.fillRect(0, 0, width, height);
      sCtx.restore();
    }

    targetCtx.save();
    targetCtx.globalAlpha = layer.opacity * extraAlpha;
    targetCtx.drawImage(scratch, 0, 0);
    targetCtx.restore();
  }
}

export interface RenderOptions {
  paperColor: string;
  layers: LayerMeta[];
  frames: Frame[];
  currentFrameIndex: number;
  onionSkin: boolean;
  showGrid: boolean;
  activeStroke?: {
    points: Point[];
    color: string;
    width: number;
    opacity: number;
    brushStyle: BrushStyle;
    taperStart: number;
    taperEnd: number;
    isEraser: boolean;
    layerId: string;
  } | null;
  previewShape?: CanvasElement | null;
  lassoPreviewPoints?: Point[] | null;
  lassoFillPreview?: {
    points: Point[];
    color: string;
    opacity: number;
    layerId: string;
  } | null;
  selection?: SelectionState | null;
  floatingPasteId?: string | null;
  marchingAntsOffset?: number;
  puppetMesh?: PuppetMeshData | null;
  puppetBones?: BoneNode[];
  puppetFalloff?: { pad: number; power: number };
  selectedBoneId?: string | null;
  showBonesOverlay?: boolean;
  meshWarpSession?: MeshWarpSession | null;
  activeMeshVertex?: number | null;
  meshPushCursor?: Point | null;
  transformSession?: TransformSession | null;
  activeTransformHandle?: number | 'rotate' | 'move' | null;
  motionPathOverlay?: {
    motionMode: MotionPathMode;
    shape: MotionPathShape;
    start: Point;
    end: Point;
    controlPoints: Point[];
    steps: number;
    easing: 'linear' | 'smooth';
    frameOverrides: Record<number, Point>;
    selectedFrameSlot: number | null;
    previewArtwork: {
      canvas: HTMLCanvasElement;
      center: Point;
      bounds: { x: number; y: number; width: number; height: number };
    } | null;
    activeHandle: string | null;
  } | null;
  smartLightSession?: SmartLightSession | null;
  activeLightHandle?: string | null;
  effectsSession?: EffectsSession | null;
  autoFillSession?: AutoFillSession | null;
  extraActiveStrokes?: {
    points: Point[];
    color: string;
    width: number;
    opacity: number;
    brushStyle: BrushStyle;
    taperStart: number;
    taperEnd: number;
    isEraser: boolean;
    layerId: string;
  }[];
  symmetryOverlay?: {
    mode: SymmetryMode;
    axisX: number;
    axisY: number;
    radialCount: number;
  } | null;
  bezierOverlay?: {
    anchors: Point[];
    curvePoints: Point[];
    closed: boolean;
    fillClosed: boolean;
    fillColor: string;
    strokeColor: string;
    strokeWidth: number;
    opacity: number;
    activeIdx: number | null;
  } | null;
  cameraTransform?: {
    x: number;
    y: number;
    zoom: number;
    rotation: number;
  } | null;
  cameraOverlay?: {
    x: number;
    y: number;
    zoom: number;
    rotation: number;
    hasKeyframeHere: boolean;
  } | null;
  perspectiveOverlay?: PerspectiveSession | null;
  liquifySession?: LiquifySession | null;
  liquifyCursor?: Point | null;
  gradientSession?: GradientSession | null;
  activeGradientHandle?: 'start' | 'end' | null;
  inbetweenPreviewFrames?: Frame[] | null;
  textOverlay?: TextToolConfig | null;
  marqueePreview?: MarqueePreview | null;
  smudgeSession?: SmudgeSession | null;
  smudgeCursor?: Point | null;
  cloneSession?: CloneSession | null;
  cloneCursor?: Point | null;
  cropSession?: CropSession | null;
  rulerSession?: RulerSession | null;
  polygonPreview?: PolygonPreview | null;
  polylineOverlay?: PolylineOverlay | null;
  pixelGridSize?: number | null;
  pixelStrokePreview?: PixelStrokePreview | null;
  scatterSession?: ScatterSession | null;
  scatterCursor?: Point | null;
  colorAdjustSession?: ColorAdjustSession | null;
  onionSkinConfig?: OnionSkinConfig | null;
  guideOverlay?: GuideOverlayType;
  speedlinesSession?: SpeedlinesSession | null;
  celShadeSession?: CelShadeSession | null;
  celShadeCursor?: Point | null;
}

export function renderCompositeCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: RenderOptions
) {
  if (opts.cameraTransform) {
    ctx.save();
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(opts.cameraTransform.zoom, opts.cameraTransform.zoom);
    ctx.rotate((opts.cameraTransform.rotation * Math.PI) / 180);
    ctx.translate(-width / 2 - opts.cameraTransform.x, -height / 2 - opts.cameraTransform.y);
  }

  ctx.save();
  ctx.fillStyle = opts.paperColor || '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  if (opts.showGrid) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    const step = Math.max(40, Math.round(Math.min(width, height) / 14));
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (opts.onionSkin) {
    const osc = opts.onionSkinConfig;
    const prevCount = osc?.prevCount ?? 1;
    const nextCount = osc?.nextCount ?? 1;
    const prevColor = osc?.prevColor ?? '#3b82f6';
    const nextColor = osc?.nextColor ?? '#ec4899';
    const baseOpacity = osc?.opacity ?? 0.24;

    for (let step = prevCount; step >= 1; step--) {
      const idx = opts.currentFrameIndex - step;
      if (idx >= 0) {
        const prevFrame = opts.frames[idx];
        if (prevFrame) {
          const alpha = baseOpacity * Math.pow(0.58, step - 1);
          renderSingleFrameLayers(ctx, width, height, opts.layers, prevFrame.elements, prevColor, alpha);
        }
      }
    }
    for (let step = nextCount; step >= 1; step--) {
      const idx = opts.currentFrameIndex + step;
      if (idx < opts.frames.length) {
        const nextFrame = opts.frames[idx];
        if (nextFrame) {
          const alpha = baseOpacity * 0.72 * Math.pow(0.58, step - 1);
          renderSingleFrameLayers(ctx, width, height, opts.layers, nextFrame.elements, nextColor, alpha);
        }
      }
    }
  }

  const currentFrame = opts.frames[opts.currentFrameIndex];
  const currentElements = currentFrame ? [...currentFrame.elements] : [];

  if (opts.activeStroke && opts.activeStroke.points.length > 0) {
    currentElements.push({
      id: '__active_stroke__',
      layerId: opts.activeStroke.layerId,
      type: 'path',
      x: 0,
      y: 0,
      points: opts.activeStroke.points,
      fill: 'transparent',
      stroke: opts.activeStroke.color,
      strokeWidth: opts.activeStroke.width,
      opacity: opts.activeStroke.opacity,
      brushStyle: opts.activeStroke.brushStyle,
      taperStart: opts.activeStroke.taperStart,
      taperEnd: opts.activeStroke.taperEnd,
      isEraser: opts.activeStroke.isEraser,
    });
  }

  if (opts.extraActiveStrokes && opts.extraActiveStrokes.length > 0) {
    opts.extraActiveStrokes.forEach((st, i) => {
      if (st.points.length > 0) {
        currentElements.push({
          id: `__extra_active_stroke_${i}__`,
          layerId: st.layerId,
          type: 'path',
          x: 0,
          y: 0,
          points: st.points,
          fill: 'transparent',
          stroke: st.color,
          strokeWidth: st.width,
          opacity: st.opacity,
          brushStyle: st.brushStyle,
          taperStart: st.taperStart,
          taperEnd: st.taperEnd,
          isEraser: st.isEraser,
        });
      }
    });
  }

  if (opts.previewShape) {
    currentElements.push(opts.previewShape);
  }

  if (opts.lassoFillPreview && opts.lassoFillPreview.points.length > 2) {
    currentElements.push({
      id: '__active_lasso_fill__',
      layerId: opts.lassoFillPreview.layerId,
      type: 'lasso-fill',
      x: 0,
      y: 0,
      points: opts.lassoFillPreview.points,
      fill: opts.lassoFillPreview.color,
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: opts.lassoFillPreview.opacity,
    });
  }

  const puppetOverride =
    opts.puppetMesh && opts.puppetBones
      ? {
          mesh: opts.puppetMesh,
          bones: opts.puppetBones,
          falloffPad: opts.puppetFalloff?.pad,
          falloffPower: opts.puppetFalloff?.power,
        }
      : null;

  renderSingleFrameLayers(
    ctx,
    width,
    height,
    opts.layers,
    currentElements,
    undefined,
    1,
    puppetOverride,
    opts.transformSession,
    opts.smartLightSession,
    opts.effectsSession,
    opts.autoFillSession,
    opts.meshWarpSession,
    opts.liquifySession,
    opts.smudgeSession,
    opts.cloneSession,
    opts.colorAdjustSession,
    opts.celShadeSession
  );

  // Mesh Warp Overlay (N×N deformable grid)
  if (opts.meshWarpSession) {
    drawMeshWarpOverlay(
      ctx,
      opts.meshWarpSession,
      width,
      opts.activeMeshVertex ?? null,
      opts.meshPushCursor ?? null
    );
  }

  // Transform Overlay (Free / Perspective / Warp)
  if (opts.transformSession) {
    drawTransformOverlay(
      ctx,
      opts.transformSession,
      width,
      opts.activeTransformHandle ?? null
    );
  }

  // Motion Path Overlay (Line, Curve, Circle, Square + Position Frames / Cloth Wave)
  if (opts.motionPathOverlay) {
    drawMotionPathOverlay(
      ctx,
      opts.motionPathOverlay.motionMode,
      opts.motionPathOverlay.shape,
      opts.motionPathOverlay.start,
      opts.motionPathOverlay.end,
      opts.motionPathOverlay.controlPoints,
      opts.motionPathOverlay.steps,
      opts.motionPathOverlay.easing,
      opts.motionPathOverlay.frameOverrides,
      opts.motionPathOverlay.selectedFrameSlot,
      width,
      opts.motionPathOverlay.previewArtwork,
      opts.motionPathOverlay.activeHandle
    );
  }

  // Smart Lighting Overlay (Draggable Foquito)
  if (opts.smartLightSession) {
    drawSmartLightOverlay(
      ctx,
      opts.smartLightSession.lights,
      opts.smartLightSession.selectedLightId,
      width,
      opts.activeLightHandle ?? null
    );
  }

  // Bone Puppet overlay
  if (opts.showBonesOverlay && opts.puppetBones && opts.puppetBones.length > 0) {
    drawBoneOverlay(ctx, opts.puppetBones, opts.selectedBoneId || null, width);
  }

  if (opts.floatingPasteId && currentFrame) {
    const pasted = currentFrame.elements.find((e) => e.id === opts.floatingPasteId);
    if (pasted) {
      ctx.save();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = Math.max(2, Math.round(width / 350));
      ctx.setLineDash([10, 6]);
      ctx.strokeRect(pasted.x, pasted.y, pasted.width || 100, pasted.height || 100);
      ctx.restore();
    }
  }

  if (opts.lassoPreviewPoints && opts.lassoPreviewPoints.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = Math.max(2, Math.round(width / 360));
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(opts.lassoPreviewPoints[0].x, opts.lassoPreviewPoints[0].y);
    for (let i = 1; i < opts.lassoPreviewPoints.length; i++) {
      ctx.lineTo(opts.lassoPreviewPoints[i].x, opts.lassoPreviewPoints[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  if (opts.lassoFillPreview && opts.lassoFillPreview.points.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.5, Math.round(width / 420));
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(opts.lassoFillPreview.points[0].x, opts.lassoFillPreview.points[0].y);
    for (let i = 1; i < opts.lassoFillPreview.points.length; i++) {
      ctx.lineTo(opts.lassoFillPreview.points[i].x, opts.lassoFillPreview.points[i].y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  if (opts.selection) {
    const dashOffset = opts.marchingAntsOffset || 0;
    const lw = Math.max(2, Math.round(width / 380));

    if (opts.selection.type === 'lasso' && opts.selection.polygon && opts.selection.polygon.length > 2) {
      const poly = opts.selection.polygon;
      ctx.save();
      ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = lw;
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = lw;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -dashOffset;
      ctx.stroke();
      ctx.restore();
    } else if (opts.selection.type === 'wand' && opts.selection.maskDataUrl) {
      const maskCanvas = bitmapCache.get(opts.selection.maskDataUrl);
      if (maskCanvas) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.drawImage(
          maskCanvas,
          opts.selection.bounds.x,
          opts.selection.bounds.y,
          opts.selection.bounds.width,
          opts.selection.bounds.height
        );
        ctx.restore();
      }
      const b = opts.selection.bounds;
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = lw;
      ctx.strokeRect(b.x, b.y, b.width, b.height);
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = lw;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -dashOffset;
      ctx.strokeRect(b.x, b.y, b.width, b.height);
      ctx.restore();
    }
  }

  // Symmetry Axis Overlay
  if (opts.symmetryOverlay) {
    const { mode, axisX, axisY, radialCount } = opts.symmetryOverlay;
    const lw = Math.max(1.5, width / 480);
    ctx.save();
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.72)';
    ctx.lineWidth = lw;
    ctx.setLineDash([10, 7]);
    if (mode === 'vertical' || mode === 'quad') {
      ctx.beginPath();
      ctx.moveTo(axisX, 0);
      ctx.lineTo(axisX, height);
      ctx.stroke();
    }
    if (mode === 'horizontal' || mode === 'quad') {
      ctx.beginPath();
      ctx.moveTo(0, axisY);
      ctx.lineTo(width, axisY);
      ctx.stroke();
    }
    if (mode === 'radial') {
      const count = Math.max(3, radialCount);
      const radius = Math.hypot(width, height);
      for (let i = 0; i < count; i++) {
        const ang = (i * 2 * Math.PI) / count - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(axisX, axisY);
        ctx.lineTo(axisX + Math.cos(ang) * radius, axisY + Math.sin(ang) * radius);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    const hr = Math.max(7, width / 110);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(2, width / 380);
    ctx.beginPath();
    ctx.arc(axisX, axisY, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Bezier Vector Curve Overlay
  if (opts.bezierOverlay) {
    const { anchors, curvePoints, closed, fillClosed, fillColor, strokeColor, strokeWidth, opacity, activeIdx } =
      opts.bezierOverlay;
    ctx.save();
    if (curvePoints.length > 1) {
      if (closed && fillClosed && curvePoints.length > 2) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, opacity * 0.65);
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.moveTo(curvePoints[0].x, curvePoints[0].y);
        for (let i = 1; i < curvePoints.length; i++) ctx.lineTo(curvePoints[i].x, curvePoints[i].y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = Math.max(1.5, strokeWidth);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(curvePoints[0].x, curvePoints[0].y);
      for (let i = 1; i < curvePoints.length; i++) ctx.lineTo(curvePoints[i].x, curvePoints[i].y);
      if (closed) ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    if (anchors.length > 1) {
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.5)';
      ctx.lineWidth = Math.max(1.2, width / 520);
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(anchors[0].x, anchors[0].y);
      for (let i = 1; i < anchors.length; i++) ctx.lineTo(anchors[i].x, anchors[i].y);
      if (closed) ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const r = Math.max(6, width / 115);
    anchors.forEach((pt, idx) => {
      ctx.fillStyle =
        idx === activeIdx ? '#f59e0b' : idx === 0 ? '#10b981' : '#3b82f6';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, width / 380);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  // 2D Camera Viewfinder Overlay (when editing camera)
  if (opts.cameraOverlay) {
    const cam = opts.cameraOverlay;
    const invZ = 1 / Math.max(0.25, cam.zoom);
    const boxW = width * invZ;
    const boxH = height * invZ;
    ctx.save();
    ctx.translate(width / 2 + cam.x, height / 2 + cam.y);
    ctx.rotate((cam.rotation * Math.PI) / 180);

    // Subtle viewfinder border
    const borderW = Math.max(2.5, width / 300);
    ctx.strokeStyle = cam.hasKeyframeHere ? '#38bdf8' : '#f59e0b';
    ctx.lineWidth = borderW;
    ctx.setLineDash([12, 6]);
    ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
    ctx.setLineDash([]);

    // Rule of thirds + center crosshair
    ctx.strokeStyle = cam.hasKeyframeHere
      ? 'rgba(56, 189, 248, 0.28)'
      : 'rgba(245, 158, 11, 0.28)';
    ctx.lineWidth = Math.max(1, width / 650);
    ctx.beginPath();
    ctx.moveTo(-boxW / 6, -boxH / 2);
    ctx.lineTo(-boxW / 6, boxH / 2);
    ctx.moveTo(boxW / 6, -boxH / 2);
    ctx.lineTo(boxW / 6, boxH / 2);
    ctx.moveTo(-boxW / 2, -boxH / 6);
    ctx.lineTo(boxW / 2, -boxH / 6);
    ctx.moveTo(-boxW / 2, boxH / 6);
    ctx.lineTo(boxW / 2, boxH / 6);
    ctx.stroke();

    // Center reticle
    const cross = Math.max(12, Math.min(boxW, boxH) * 0.04);
    ctx.strokeStyle = cam.hasKeyframeHere ? '#38bdf8' : '#f59e0b';
    ctx.lineWidth = Math.max(2, width / 400);
    ctx.beginPath();
    ctx.moveTo(-cross, 0);
    ctx.lineTo(cross, 0);
    ctx.moveTo(0, -cross);
    ctx.lineTo(0, cross);
    ctx.stroke();

    ctx.restore();
  }

  // Auto-Inbetween Ghost Preview Frames
  if (opts.inbetweenPreviewFrames && opts.inbetweenPreviewFrames.length > 0) {
    opts.inbetweenPreviewFrames.forEach((pf) => {
      renderSingleFrameLayers(
        ctx,
        width,
        height,
        opts.layers,
        pf.elements,
        '#06b6d4',
        0.24
      );
    });
  }

  // Interactive Gradient Overlay
  if (opts.gradientSession) {
    drawGradientOverlay(
      ctx,
      width,
      opts.gradientSession,
      opts.activeGradientHandle ?? null
    );
  }

  // Liquify Brush Ring Cursor
  if (opts.liquifySession && opts.liquifyCursor) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(2, width / 400);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(
      opts.liquifyCursor.x,
      opts.liquifyCursor.y,
      opts.liquifySession.radius,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  // Assisted Perspective Grid Overlay
  if (opts.perspectiveOverlay) {
    drawPerspectiveOverlay(ctx, width, height, opts.perspectiveOverlay);
  }

  // Text & Comic Speech Bubble Live Overlay
  if (opts.textOverlay) {
    drawTextElementOnCanvas(ctx, opts.textOverlay);
    if (
      opts.textOverlay.bubbleStyle === 'speech' ||
      opts.textOverlay.bubbleStyle === 'thought'
    ) {
      const kr = Math.max(7, width / 110);
      ctx.save();
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, width / 400);
      ctx.beginPath();
      ctx.arc(opts.textOverlay.tailX, opts.textOverlay.tailY, kr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Pixel Art Grid + Live Stroke Preview
  if (opts.pixelGridSize) {
    drawPixelGridOverlay(ctx, width, height, opts.pixelGridSize);
  }
  if (opts.pixelStrokePreview) {
    drawPixelStrokePreview(ctx, opts.pixelStrokePreview);
  }

  // Scatter Particles Live Preview + Cursor
  if (opts.scatterSession) {
    ctx.save();
    ctx.drawImage(opts.scatterSession.previewCanvas, 0, 0);
    ctx.restore();
  }
  if (opts.scatterCursor && opts.scatterSession) {
    ctx.save();
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = Math.max(1.8, width / 420);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(opts.scatterCursor.x, opts.scatterCursor.y, opts.scatterSession.spread, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Regular Polygon Preview
  if (opts.polygonPreview) {
    drawPolygonOverlay(ctx, opts.polygonPreview);
  }

  // Polyline Preview
  if (opts.polylineOverlay) {
    drawPolylineOverlay(ctx, width, opts.polylineOverlay);
  }

  // Marquee Selection Preview
  if (opts.marqueePreview) {
    drawMarqueeOverlay(ctx, width, opts.marqueePreview);
  }

  // Smudge Brush Ring Cursor
  if (opts.smudgeSession && opts.smudgeCursor) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(2, width / 400);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(opts.smudgeCursor.x, opts.smudgeCursor.y, opts.smudgeSession.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Clone Stamp Reticles (Source Origin + Live Target + Brush Ring)
  if (opts.cloneSession) {
    if (opts.cloneSession.sourceOrigin) {
      const orig =
        opts.cloneCursor && opts.cloneSession.strokeOffset
          ? {
              x: opts.cloneCursor.x + opts.cloneSession.strokeOffset.x,
              y: opts.cloneCursor.y + opts.cloneSession.strokeOffset.y,
            }
          : opts.cloneSession.sourceOrigin;
      const cr = Math.max(10, width / 85);
      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = Math.max(2, width / 380);
      ctx.beginPath();
      ctx.arc(orig.x, orig.y, cr, 0, Math.PI * 2);
      ctx.moveTo(orig.x - cr * 1.4, orig.y);
      ctx.lineTo(orig.x + cr * 1.4, orig.y);
      ctx.moveTo(orig.x, orig.y - cr * 1.4);
      ctx.lineTo(orig.x, orig.y + cr * 1.4);
      ctx.stroke();
      ctx.restore();
    }
    if (opts.cloneCursor) {
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = Math.max(2, width / 400);
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(opts.cloneCursor.x, opts.cloneCursor.y, opts.cloneSession.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Precision Ruler Overlay
  if (opts.rulerSession) {
    drawRulerOverlay(ctx, width, opts.rulerSession);
  }

  // Interactive Canvas Crop Overlay
  if (opts.cropSession) {
    drawCropOverlay(ctx, width, height, opts.cropSession);
  }

  // Speedlines & Impact Frame Live Preview
  if (opts.speedlinesSession) {
    drawSpeedlinesToContext(ctx, width, height, opts.speedlinesSession, 0, true);
  }

  // Cel-Shade Brush Ring Cursor
  if (opts.celShadeSession && opts.celShadeCursor) {
    ctx.save();
    ctx.strokeStyle = opts.celShadeSession.mode === 'rim' ? '#fef08a' : '#818cf8';
    ctx.lineWidth = Math.max(2, width / 400);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(
      opts.celShadeCursor.x,
      opts.celShadeCursor.y,
      opts.celShadeSession.brushRadius,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  // Professional Composition Guides (TV Safe / Thirds / Turnaround)
  if (opts.guideOverlay && opts.guideOverlay !== 'none') {
    drawProGuideOverlay(ctx, width, height, opts.guideOverlay);
  }

  if (opts.cameraTransform) {
    ctx.restore();
  }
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
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function performFloodFill(
  project: Project,
  frameIndex: number,
  activeLayerId: string,
  startX: number,
  startY: number,
  fillHex: string,
  opacity: number
): CanvasElement | null {
  const w = project.width;
  const h = project.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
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
  });

  const srcData = refCtx.getImageData(0, 0, w, h).data;
  const startOffset = (sy * w + sx) * 4;
  const targetR = srcData[startOffset];
  const targetG = srcData[startOffset + 1];
  const targetB = srcData[startOffset + 2];
  const targetA = srcData[startOffset + 3];

  const [fillR, fillG, fillB] = hexToRgb(fillHex);

  const tolerance = 38;
  const matchesTarget = (idx: number) => {
    const dr = Math.abs(srcData[idx] - targetR);
    const dg = Math.abs(srcData[idx + 1] - targetG);
    const db = Math.abs(srcData[idx + 2] - targetB);
    const da = Math.abs(srcData[idx + 3] - targetA);
    return dr <= tolerance && dg <= tolerance && db <= tolerance && da <= tolerance;
  };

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
    while (lx > 0 && !visited[y * w + (lx - 1)] && matchesTarget((y * w + (lx - 1)) * 4)) {
      lx--;
    }
    let rx = x;
    while (rx < w - 1 && !visited[y * w + (rx + 1)] && matchesTarget((y * w + (rx + 1)) * 4)) {
      rx++;
    }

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

  outCtx.putImageData(outImg, 0, 0);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = cropW;
  cropCanvas.height = cropH;
  const cropCtx = cropCanvas.getContext('2d');
  if (!cropCtx) return null;
  cropCtx.drawImage(outCanvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

  const dataUrl = cropCanvas.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, cropCanvas);

  return {
    id: `fill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: activeLayerId,
    type: 'fill',
    x: minX,
    y: minY,
    width: cropW,
    height: cropH,
    dataUrl,
    fill: fillHex,
    stroke: 'transparent',
    strokeWidth: 0,
    opacity,
  };
}

export function performMagicWand(
  project: Project,
  frameIndex: number,
  startX: number,
  startY: number
): SelectionState | null {
  const w = project.width;
  const h = project.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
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
  });

  const srcData = refCtx.getImageData(0, 0, w, h).data;
  const startOffset = (sy * w + sx) * 4;
  const targetR = srcData[startOffset];
  const targetG = srcData[startOffset + 1];
  const targetB = srcData[startOffset + 2];
  const targetA = srcData[startOffset + 3];

  const tolerance = 36;
  const matchesTarget = (idx: number) => {
    const dr = Math.abs(srcData[idx] - targetR);
    const dg = Math.abs(srcData[idx + 1] - targetG);
    const db = Math.abs(srcData[idx + 2] - targetB);
    const da = Math.abs(srcData[idx + 3] - targetA);
    return dr <= tolerance && dg <= tolerance && db <= tolerance && da <= tolerance;
  };

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) return null;
  const maskImg = mCtx.createImageData(w, h);
  const maskData = maskImg.data;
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
    while (lx > 0 && !visited[y * w + (lx - 1)] && matchesTarget((y * w + (lx - 1)) * 4)) {
      lx--;
    }
    let rx = x;
    while (rx < w - 1 && !visited[y * w + (rx + 1)] && matchesTarget((y * w + (rx + 1)) * 4)) {
      rx++;
    }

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
      maskData[o] = 59;
      maskData[o + 1] = 130;
      maskData[o + 2] = 246;
      maskData[o + 3] = 255;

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
  mCtx.putImageData(maskImg, 0, 0);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const cropMask = document.createElement('canvas');
  cropMask.width = cropW;
  cropMask.height = cropH;
  const cCtx = cropMask.getContext('2d');
  if (!cCtx) return null;
  cCtx.drawImage(maskCanvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

  const maskDataUrl = cropMask.toDataURL('image/png');
  registerBitmapCanvas(maskDataUrl, cropMask);

  return {
    type: 'wand',
    bounds: { x: minX, y: minY, width: cropW, height: cropH },
    maskDataUrl,
  };
}

export function copyFromActiveLayer(
  project: Project,
  frameIndex: number,
  activeLayerId: string,
  selection: SelectionState | null
): ClipboardData | null {
  const w = project.width;
  const h = project.height;
  const frame = project.frames[frameIndex];
  if (!frame) return null;

  const layerEls = frame.elements.filter((el) => el.layerId === activeLayerId);
  if (layerEls.length === 0) return null;

  const layerCanvas = document.createElement('canvas');
  layerCanvas.width = w;
  layerCanvas.height = h;
  const lCtx = layerCanvas.getContext('2d');
  if (!lCtx) return null;

  for (const el of layerEls) {
    drawElement(lCtx, el);
  }

  if (selection) {
    const b = selection.bounds;
    const bx = Math.max(0, Math.floor(b.x));
    const by = Math.max(0, Math.floor(b.y));
    const bw = Math.max(1, Math.min(w - bx, Math.ceil(b.width)));
    const bh = Math.max(1, Math.min(h - by, Math.ceil(b.height)));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = bw;
    outCanvas.height = bh;
    const oCtx = outCanvas.getContext('2d');
    if (!oCtx) return null;

    if (selection.type === 'lasso' && selection.polygon && selection.polygon.length > 2) {
      oCtx.save();
      oCtx.beginPath();
      oCtx.moveTo(selection.polygon[0].x - bx, selection.polygon[0].y - by);
      for (let i = 1; i < selection.polygon.length; i++) {
        oCtx.lineTo(selection.polygon[i].x - bx, selection.polygon[i].y - by);
      }
      oCtx.closePath();
      oCtx.clip();
      oCtx.drawImage(layerCanvas, bx, by, bw, bh, 0, 0, bw, bh);
      oCtx.restore();
    } else if (selection.type === 'wand' && selection.maskDataUrl) {
      const maskCanvas = bitmapCache.get(selection.maskDataUrl);
      if (!maskCanvas) return null;
      oCtx.drawImage(layerCanvas, bx, by, bw, bh, 0, 0, bw, bh);
      oCtx.globalCompositeOperation = 'destination-in';
      oCtx.drawImage(maskCanvas, 0, 0, bw, bh);
    }

    const dataUrl = outCanvas.toDataURL('image/png');
    registerBitmapCanvas(dataUrl, outCanvas);
    return { dataUrl, x: bx, y: by, width: bw, height: bh };
  }

  const data = lCtx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = bw;
  cropCanvas.height = bh;
  const cCtx = cropCanvas.getContext('2d');
  if (!cCtx) return null;
  cCtx.drawImage(layerCanvas, minX, minY, bw, bh, 0, 0, bw, bh);

  const dataUrl = cropCanvas.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, cropCanvas);
  return { dataUrl, x: minX, y: minY, width: bw, height: bh };
}

export function createEraseMaskElement(
  activeLayerId: string,
  selection: SelectionState
): CanvasElement {
  return {
    id: `erase-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: activeLayerId,
    type: 'erase-mask',
    x: selection.bounds.x,
    y: selection.bounds.y,
    width: selection.bounds.width,
    height: selection.bounds.height,
    points: selection.type === 'lasso' ? selection.polygon : undefined,
    dataUrl: selection.type === 'wand' ? selection.maskDataUrl : undefined,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

export function renderProjectThumbnail(project: Project): string {
  const thumbW = 240;
  const thumbH = Math.max(120, Math.round((project.height / project.width) * thumbW));
  const canvas = document.createElement('canvas');
  canvas.width = project.width;
  canvas.height = project.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  renderCompositeCanvas(ctx, project.width, project.height, {
    paperColor: project.paperColor,
    layers: project.layers,
    frames: project.frames,
    currentFrameIndex: 0,
    onionSkin: false,
    showGrid: false,
  });

  const out = document.createElement('canvas');
  out.width = thumbW;
  out.height = thumbH;
  const oCtx = out.getContext('2d');
  if (!oCtx) return '';
  oCtx.drawImage(canvas, 0, 0, thumbW, thumbH);
  return out.toDataURL('image/png');
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function exportFramePng(project: Project, frameIndex: number) {
  const canvas = document.createElement('canvas');
  canvas.width = project.width;
  canvas.height = project.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  renderCompositeCanvas(ctx, project.width, project.height, {
    paperColor: project.paperColor,
    layers: project.layers,
    frames: project.frames,
    currentFrameIndex: frameIndex,
    onionSkin: false,
    showGrid: false,
  });

  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/gi, '_');
  triggerDownload(canvas.toDataURL('image/png'), `${safeName}_frame_${frameIndex + 1}.png`);
}

export function exportSpriteSheetPng(project: Project) {
  const count = Math.max(1, project.frames.length);
  const maxTotalWidth = 8192;
  const scale = project.width * count > maxTotalWidth ? maxTotalWidth / (project.width * count) : 1;
  const cellW = Math.round(project.width * scale);
  const cellH = Math.round(project.height * scale);

  const sheet = document.createElement('canvas');
  sheet.width = cellW * count;
  sheet.height = cellH;
  const sCtx = sheet.getContext('2d');
  if (!sCtx) return;

  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = project.width;
  frameCanvas.height = project.height;
  const fCtx = frameCanvas.getContext('2d');
  if (!fCtx) return;

  for (let i = 0; i < count; i++) {
    fCtx.clearRect(0, 0, project.width, project.height);
    renderCompositeCanvas(fCtx, project.width, project.height, {
      paperColor: project.paperColor,
      layers: project.layers,
      frames: project.frames,
      currentFrameIndex: i,
      onionSkin: false,
      showGrid: false,
    });
    sCtx.drawImage(frameCanvas, i * cellW, 0, cellW, cellH);
  }

  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/gi, '_');
  triggerDownload(sheet.toDataURL('image/png'), `${safeName}_spritesheet_${count}f.png`);
}

export async function exportAnimationWebM(project: Project): Promise<boolean> {
  if (typeof MediaRecorder === 'undefined') {
    return false;
  }

  const canvas = document.createElement('canvas');
  canvas.width = project.width;
  canvas.height = project.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const videoStream = canvas.captureStream(project.fps);
  let audioEl: HTMLAudioElement | null = null;
  let audioCtx: AudioContext | null = null;
  let combinedStream: MediaStream = videoStream;

  if (project.audio?.dataUrl) {
    try {
      audioEl = new Audio(project.audio.dataUrl);
      audioEl.crossOrigin = 'anonymous';
      audioEl.volume = Math.max(0, Math.min(1, project.audio.volume ?? 1));
      await new Promise<void>((res) => {
        if (!audioEl) return res();
        const timer = setTimeout(res, 1500);
        audioEl.onloadeddata = () => {
          clearTimeout(timer);
          res();
        };
        audioEl.onerror = () => {
          clearTimeout(timer);
          res();
        };
      });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx && audioEl) {
        audioCtx = new AudioCtx();
        const src = audioCtx.createMediaElementSource(audioEl);
        const dest = audioCtx.createMediaStreamDestination();
        src.connect(dest);
        src.connect(audioCtx.destination);
        const audioTracks = dest.stream.getAudioTracks();
        if (audioTracks.length > 0) {
          combinedStream = new MediaStream([
            ...videoStream.getVideoTracks(),
            ...audioTracks,
          ]);
        }
      }
    } catch {
      // Fallback to video-only stream if browser blocks audio capture
    }
  }

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const recorder = new MediaRecorder(combinedStream, { mimeType });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve) => {
    recorder.onstop = () => {
      if (audioEl) {
        audioEl.pause();
        audioEl.src = '';
      }
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/gi, '_');
      triggerDownload(url, `${safeName}.webm`);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      resolve(true);
    };

    recorder.start();
    if (audioEl && project.audio) {
      audioEl.currentTime = Math.max(0, project.audio.offsetSeconds || 0);
      audioEl.play().catch(() => {});
    }

    let idx = 0;
    const totalLoops = project.audio?.dataUrl && project.audio.syncToAudio ? 1 : 2;
    const totalSteps = project.frames.length * totalLoops;
    const frameMs = Math.round(1000 / Math.max(1, project.fps));
    const useCamera = Boolean(
      project.cameraEnabled &&
        project.cameraKeyframes &&
        project.cameraKeyframes.length > 0
    );

    const drawNext = () => {
      const frameIdx = idx % project.frames.length;
      const cam = useCamera ? evaluateCameraAtFrame(project, frameIdx) : null;
      renderCompositeCanvas(ctx, project.width, project.height, {
        paperColor: project.paperColor,
        layers: project.layers,
        frames: project.frames,
        currentFrameIndex: frameIdx,
        onionSkin: false,
        showGrid: false,
        cameraTransform: cam,
      });
      idx++;
      if (idx < totalSteps) {
        setTimeout(drawNext, frameMs);
      } else {
        setTimeout(() => recorder.stop(), frameMs);
      }
    };

    drawNext();
  });
}

let customStampScratch: HTMLCanvasElement | null = null;

function stampCustomBrush(
  ctx: CanvasRenderingContext2D,
  brushCanvas: HTMLCanvasElement,
  x: number,
  y: number,
  size: number,
  tintColor: string
) {
  const w = Math.max(6, Math.ceil(size * 2));
  const h = Math.max(6, Math.ceil(size * 2));
  if (!customStampScratch) {
    customStampScratch = document.createElement('canvas');
  }
  if (customStampScratch.width !== w || customStampScratch.height !== h) {
    customStampScratch.width = w;
    customStampScratch.height = h;
  }
  const sCtx = customStampScratch.getContext('2d');
  if (!sCtx) return;

  sCtx.clearRect(0, 0, w, h);
  sCtx.globalCompositeOperation = 'source-over';
  sCtx.drawImage(brushCanvas, 0, 0, w, h);

  ctx.drawImage(customStampScratch, x - w / 2, y - h / 2, w, h);
}


