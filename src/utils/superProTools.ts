import {
  CameraKeyframe,
  CanvasElement,
  CompositorNode,
  Frame,
  LayerMeta,
  Point,
  ToolType,
} from '../types/animation';
import {
  computeLayerElementsBounds,
  drawElement,
  registerBitmapCanvas,
  renderOrderedLayerElements,
  renderSingleFrameLayers,
} from './canvasRenderer';
import { resolveAlphaLockDrawParams } from './eraserHelpers';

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
    renderOrderedLayerElements(
      ctx,
      width,
      height,
      { id: layerId, lineArtVisible: true, colorArtVisible: true },
      elements,
      false
    );
  }
  return c;
}

function makeBitmapElement(
  layerId: string,
  prefix: string,
  canvas: HTMLCanvasElement,
  x = 0,
  y = 0
): CanvasElement {
  const out = cloneCanvas(canvas);
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return {
    id: `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId,
    type: 'bitmap',
    x,
    y,
    width: out.width,
    height: out.height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [15, 23, 42];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) [rp, gp, bp] = [c, x, 0];
  else if (hn < 120) [rp, gp, bp] = [x, c, 0];
  else if (hn < 180) [rp, gp, bp] = [0, c, x];
  else if (hn < 240) [rp, gp, bp] = [0, x, c];
  else if (hn < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return rgbToHex((rp + m) * 255, (gp + m) * 255, (bp + m) * 255);
}

// ============================================================================
// 1. FANTASMA LIBRE (frame-onion-custom)
// ============================================================================

export interface CustomGhostSession {
  frameIndex: number;
  opacity: number;
  tintColor: string;
  pinned: boolean;
}

export function createCustomGhostSession(
  currentFrameIndex: number,
  totalFrames: number
): CustomGhostSession {
  const frameIndex =
    currentFrameIndex > 0 ? 0 : totalFrames > 1 ? 1 : 0;
  return {
    frameIndex,
    opacity: 0.36,
    tintColor: '#a855f7',
    pinned: true,
  };
}

let customGhostScratch: HTMLCanvasElement | null = null;

export function drawCustomGhostOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layers: LayerMeta[],
  frames: Frame[],
  session: CustomGhostSession
) {
  const idx = Math.max(0, Math.min(frames.length - 1, session.frameIndex));
  const frame = frames[idx];
  if (!frame) return;

  if (!customGhostScratch || customGhostScratch.width !== width || customGhostScratch.height !== height) {
    customGhostScratch = document.createElement('canvas');
    customGhostScratch.width = width;
    customGhostScratch.height = height;
  }
  const sCtx = customGhostScratch.getContext('2d');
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
  ctx.drawImage(customGhostScratch, 0, 0);
  ctx.restore();
}

// ============================================================================
// 2. COMPARAR SPLIT (split-wipe-compare)
// ============================================================================

export interface SplitWipeSession {
  compareFrameIndex: number;
  splitRatio: number; // 0.05..0.95
  showLabels: boolean;
}

export function createSplitWipeSession(
  currentFrameIndex: number,
  totalFrames: number
): SplitWipeSession {
  return {
    compareFrameIndex:
      currentFrameIndex > 0
        ? currentFrameIndex - 1
        : totalFrames > 1
        ? 1
        : 0,
    splitRatio: 0.5,
    showLabels: true,
  };
}

let splitScratch: HTMLCanvasElement | null = null;

export function drawSplitWipeOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  paperColor: string,
  layers: LayerMeta[],
  frames: Frame[],
  currentFrameIndex: number,
  session: SplitWipeSession
) {
  const cmpIdx = Math.max(0, Math.min(frames.length - 1, session.compareFrameIndex));
  const cmpFrame = frames[cmpIdx];
  if (!cmpFrame) return;

  if (!splitScratch || splitScratch.width !== width || splitScratch.height !== height) {
    splitScratch = document.createElement('canvas');
    splitScratch.width = width;
    splitScratch.height = height;
  }
  const sCtx = splitScratch.getContext('2d');
  if (!sCtx) return;

  sCtx.clearRect(0, 0, width, height);
  sCtx.fillStyle = paperColor || '#ffffff';
  sCtx.fillRect(0, 0, width, height);
  renderSingleFrameLayers(sCtx, width, height, layers, cmpFrame.elements, undefined, 1);

  const splitX = Math.max(8, Math.min(width - 8, width * session.splitRatio));

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, splitX, height);
  ctx.clip();
  ctx.drawImage(splitScratch, 0, 0);
  ctx.restore();

  // Divider line + handle
  const lw = Math.max(2.5, width / 360);
  ctx.save();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(splitX, 0);
  ctx.lineTo(splitX, height);
  ctx.stroke();

  const hr = Math.max(14, width / 55);
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(splitX, height / 2, hr, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Left/right arrows inside circle
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.8, lw * 0.75);
  ctx.beginPath();
  ctx.moveTo(splitX - hr * 0.45, height / 2);
  ctx.lineTo(splitX - hr * 0.18, height / 2 - hr * 0.25);
  ctx.moveTo(splitX - hr * 0.45, height / 2);
  ctx.lineTo(splitX - hr * 0.18, height / 2 + hr * 0.25);
  ctx.moveTo(splitX + hr * 0.45, height / 2);
  ctx.lineTo(splitX + hr * 0.18, height / 2 - hr * 0.25);
  ctx.moveTo(splitX + hr * 0.45, height / 2);
  ctx.lineTo(splitX + hr * 0.18, height / 2 + hr * 0.25);
  ctx.stroke();

  if (session.showLabels) {
    const fs = Math.max(13, Math.round(width / 46));
    ctx.font = `bold ${fs}px sans-serif`;
    ctx.textBaseline = 'top';
    const leftText = `F${cmpIdx + 1}`;
    const rightText = `F${currentFrameIndex + 1}`;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(10, 10, ctx.measureText(leftText).width + 14, fs + 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(leftText, 17, 15);

    const rw = ctx.measureText(rightText).width + 14;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(width - rw - 10, 10, rw, fs + 10);
    ctx.fillStyle = '#34d399';
    ctx.fillText(rightText, width - rw - 3, 15);
  }
  ctx.restore();
}

// ============================================================================
// 3. RECORTE RÁPIDO EN CAPA (smart-cutout-rect)
// ============================================================================

export interface CutoutRectSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  mode: 'keep-inside' | 'erase-inside';
  rect: { x: number; y: number; width: number; height: number } | null;
}

export function createCutoutRectSession(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): CutoutRectSession {
  const sourceCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const outputCanvas = cloneCanvas(sourceCanvas);
  return {
    layerId,
    sourceCanvas,
    outputCanvas,
    mode: 'keep-inside',
    rect: null,
  };
}

export function renderCutoutRectPreview(session: CutoutRectSession) {
  const { width, height } = session.sourceCanvas;
  const oCtx = session.outputCanvas.getContext('2d');
  if (!oCtx) return;

  oCtx.clearRect(0, 0, width, height);
  if (!session.rect || session.rect.width < 4 || session.rect.height < 4) {
    oCtx.drawImage(session.sourceCanvas, 0, 0);
    return;
  }

  const r = session.rect;
  if (session.mode === 'keep-inside') {
    oCtx.save();
    oCtx.beginPath();
    oCtx.rect(r.x, r.y, r.width, r.height);
    oCtx.clip();
    oCtx.drawImage(session.sourceCanvas, 0, 0);
    oCtx.restore();
  } else {
    oCtx.drawImage(session.sourceCanvas, 0, 0);
    oCtx.clearRect(r.x, r.y, r.width, r.height);
  }
}

export function drawCutoutRectOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  session: CutoutRectSession
) {
  if (!session.rect) return;
  const r = session.rect;
  const lw = Math.max(2, width / 380);
  ctx.save();
  ctx.fillStyle = session.mode === 'keep-inside' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.14)';
  ctx.fillRect(r.x, r.y, r.width, r.height);
  ctx.strokeStyle = session.mode === 'keep-inside' ? '#10b981' : '#ef4444';
  ctx.lineWidth = lw;
  ctx.setLineDash([8, 5]);
  ctx.strokeRect(r.x, r.y, r.width, r.height);
  ctx.setLineDash([]);
  // Subtle dim outside on keep-inside
  if (session.mode === 'keep-inside') {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
    ctx.fillRect(0, 0, width, r.y);
    ctx.fillRect(0, r.y + r.height, width, height - (r.y + r.height));
    ctx.fillRect(0, r.y, r.x, r.height);
    ctx.fillRect(r.x + r.width, r.y, width - (r.x + r.width), r.height);
  }
  ctx.restore();
}

export function bakeCutoutRectSession(session: CutoutRectSession): CanvasElement {
  return makeBitmapElement(session.layerId, 'cutout', session.outputCanvas);
}

// ============================================================================
// 4. ESPEJO Y GIRO RÁPIDO DE CAPA (flip-rotate-layer)
// ============================================================================

export type QuickLayerTransformOp =
  | 'flipH'
  | 'flipV'
  | 'rot90'
  | 'rotNeg90'
  | 'rot15'
  | 'rotNeg15'
  | 'center';

export function transformLayerElements(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  op: QuickLayerTransformOp
): CanvasElement[] {
  const layerEls = elements.filter((el) => el.layerId === layerId);
  if (layerEls.length === 0) return elements;
  const others = elements.filter((el) => el.layerId !== layerId);

  const src = renderLayerToCanvas(width, height, layerId, layerEls);
  const bounds = computeLayerElementsBounds(width, height, layerEls) || {
    x: 0,
    y: 0,
    width,
    height,
  };
  const cx = bounds.x + bounds.width / 2;
  const cy = bounds.y + bounds.height / 2;

  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');
  if (!ctx) return elements;

  ctx.save();
  if (op === 'center') {
    ctx.drawImage(src, width / 2 - cx, height / 2 - cy);
  } else {
    ctx.translate(cx, cy);
    if (op === 'flipH') ctx.scale(-1, 1);
    else if (op === 'flipV') ctx.scale(1, -1);
    else if (op === 'rot90') ctx.rotate(Math.PI / 2);
    else if (op === 'rotNeg90') ctx.rotate(-Math.PI / 2);
    else if (op === 'rot15') ctx.rotate((15 * Math.PI) / 180);
    else if (op === 'rotNeg15') ctx.rotate((-15 * Math.PI) / 180);
    ctx.translate(-cx, -cy);
    ctx.drawImage(src, 0, 0);
  }
  ctx.restore();

  return [...others, makeBitmapElement(layerId, 'xform', out)];
}

// ============================================================================
// 5. SOMBRA DE SUELO AUTOMÁTICA (auto-shadow-drop)
// ============================================================================

export interface GroundShadowSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  angleDeg: number; // -65..65 skew
  squash: number; // 0.15..0.85 height scale
  opacity: number; // 0.1..0.85
  blur: number; // 0..24
  color: string;
  offsetY: number; // -30..40
}

export function createGroundShadowSession(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): GroundShadowSession {
  const sourceCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const outputCanvas = cloneCanvas(sourceCanvas);
  const session: GroundShadowSession = {
    layerId,
    sourceCanvas,
    outputCanvas,
    angleDeg: 28,
    squash: 0.34,
    opacity: 0.36,
    blur: 6,
    color: '#0f172a',
    offsetY: 4,
  };
  renderGroundShadowPreview(session);
  return session;
}

export function renderGroundShadowPreview(
  session: GroundShadowSession,
  layerElements?: CanvasElement[]
) {
  const { width, height } = session.sourceCanvas;
  const oCtx = session.outputCanvas.getContext('2d');
  if (!oCtx) return;

  // Find lowest non-transparent pixel row as ground contact Y
  const sCtx = session.sourceCanvas.getContext('2d', { willReadFrequently: true });
  let groundY = height * 0.78;
  let centerX = width / 2;
  if (sCtx) {
    const d = sCtx.getImageData(0, 0, width, height).data;
    let maxY = -1;
    let minX = width;
    let maxX = -1;
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        if (d[(y * width + x) * 4 + 3] > 20) {
          if (y > maxY) maxY = y;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }
    if (maxY > 0) {
      groundY = maxY + 2;
      centerX = (minX + maxX) / 2;
    }
  } else if (layerElements) {
    const b = computeLayerElementsBounds(width, height, layerElements);
    if (b) {
      groundY = b.y + b.height;
      centerX = b.x + b.width / 2;
    }
  }

  // Tint silhouette
  const sil = document.createElement('canvas');
  sil.width = width;
  sil.height = height;
  const silCtx = sil.getContext('2d');
  if (silCtx) {
    silCtx.drawImage(session.sourceCanvas, 0, 0);
    silCtx.globalCompositeOperation = 'source-in';
    silCtx.fillStyle = session.color;
    silCtx.fillRect(0, 0, width, height);
  }

  oCtx.clearRect(0, 0, width, height);
  oCtx.save();
  oCtx.globalAlpha = session.opacity;
  if (session.blur > 0) {
    oCtx.filter = `blur(${session.blur}px)`;
  }
  const skewX = Math.tan((session.angleDeg * Math.PI) / 180) * 0.85;
  oCtx.translate(centerX, groundY + session.offsetY);
  oCtx.transform(1, 0, skewX, -session.squash, 0, 0);
  oCtx.translate(-centerX, -groundY);
  oCtx.drawImage(sil, 0, 0);
  oCtx.restore();

  oCtx.drawImage(session.sourceCanvas, 0, 0);
}

export function bakeGroundShadowSession(session: GroundShadowSession): CanvasElement {
  return makeBitmapElement(session.layerId, 'gshadow', session.outputCanvas);
}

// ============================================================================
// 6. SMEAR DE ACCIÓN DIRECCIONAL (motion-smear)
// ============================================================================

export interface MotionSmearSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  angleDeg: number; // smear trail direction
  length: number; // 12..140 px
  copies: number; // 3..14
  opacity: number; // 0.2..0.9
  tintMix: number; // 0..0.85
  tintColor: string;
}

export function createMotionSmearSession(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): MotionSmearSession {
  const sourceCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const outputCanvas = cloneCanvas(sourceCanvas);
  const session: MotionSmearSession = {
    layerId,
    sourceCanvas,
    outputCanvas,
    angleDeg: 180,
    length: 54,
    copies: 8,
    opacity: 0.65,
    tintMix: 0.25,
    tintColor: '#38bdf8',
  };
  renderMotionSmearPreview(session);
  return session;
}

export function renderMotionSmearPreview(session: MotionSmearSession) {
  const { width, height } = session.sourceCanvas;
  const oCtx = session.outputCanvas.getContext('2d');
  if (!oCtx) return;

  const rad = (session.angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);

  let tinted: HTMLCanvasElement | null = null;
  if (session.tintMix > 0.02) {
    tinted = cloneCanvas(session.sourceCanvas);
    const tCtx = tinted.getContext('2d');
    if (tCtx) {
      tCtx.globalCompositeOperation = 'source-atop';
      tCtx.globalAlpha = session.tintMix;
      tCtx.fillStyle = session.tintColor;
      tCtx.fillRect(0, 0, width, height);
    }
  }

  oCtx.clearRect(0, 0, width, height);
  const n = Math.max(2, session.copies);
  for (let i = n; i >= 1; i--) {
    const t = i / n;
    const dist = t * session.length;
    const alpha = session.opacity * (1 - t * 0.82) * 0.45;
    oCtx.save();
    oCtx.globalAlpha = alpha;
    oCtx.drawImage(tinted || session.sourceCanvas, dx * dist, dy * dist);
    oCtx.restore();
  }
  oCtx.drawImage(session.sourceCanvas, 0, 0);
}

export function drawMotionSmearOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  session: MotionSmearSession
) {
  const cx = width / 2;
  const cy = height / 2;
  const rad = (session.angleDeg * Math.PI) / 180;
  const ex = cx + Math.cos(rad) * Math.max(40, session.length * 1.4);
  const ey = cy + Math.sin(rad) * Math.max(40, session.length * 1.4);
  const lw = Math.max(2.5, width / 340);

  ctx.save();
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  // Arrow head
  const head = Math.max(12, width / 60);
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - Math.cos(rad - 0.5) * head, ey - Math.sin(rad - 0.5) * head);
  ctx.lineTo(ex - Math.cos(rad + 0.5) * head, ey - Math.sin(rad + 0.5) * head);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(6, width / 120), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function bakeMotionSmearSession(session: MotionSmearSession): CanvasElement {
  return makeBitmapElement(session.layerId, 'smear', session.outputCanvas);
}

// ============================================================================
// 7. TEMBLOR DE CÁMARA POR IMPACTO (camera-shake-fx)
// ============================================================================

export function generateCameraShakeKeyframes(
  existing: CameraKeyframe[] | undefined,
  startFrame: number,
  durationFrames: number,
  intensityPx: number,
  totalFrames: number,
  style: 'impact' | 'rumble' | 'vertical-slam'
): CameraKeyframe[] {
  const list = [...(existing || [])];
  const base = list.find((k) => k.frameIndex === startFrame) || {
    frameIndex: startFrame,
    x: 0,
    y: 0,
    zoom: 1,
    rotation: 0,
    shake: 0,
  };

  const count = Math.max(2, Math.min(totalFrames - startFrame, durationFrames));
  for (let i = 0; i < count; i++) {
    const fIdx = startFrame + i;
    const progress = i / Math.max(1, count - 1);
    const decay = style === 'rumble' ? 1 - progress * 0.35 : Math.pow(1 - progress, 1.5);
    const sign = i % 2 === 0 ? 1 : -1;
    const amp = intensityPx * decay;
    const dx = style === 'vertical-slam' ? sign * amp * 0.25 : sign * amp * (0.7 + ((i * 37) % 10) * 0.03);
    const dy =
      style === 'vertical-slam'
        ? sign * amp * 1.15
        : -sign * amp * (0.55 + ((i * 53) % 10) * 0.04);
    const rot = Math.max(-18, Math.min(18, sign * decay * (intensityPx * 0.14)));

    const kf: CameraKeyframe = {
      frameIndex: fIdx,
      x: Math.round(base.x + dx),
      y: Math.round(base.y + dy),
      zoom: i === 0 && style === 'impact' ? Math.min(2.5, Number((base.zoom + 0.05).toFixed(2))) : base.zoom,
      rotation: Number((base.rotation + rot).toFixed(1)),
      shake: Math.round(amp * 0.5),
    };

    const existingIdx = list.findIndex((k) => k.frameIndex === fIdx);
    if (existingIdx >= 0) list[existingIdx] = kf;
    else list.push(kf);
  }

  // Return final settle keyframe if there is room
  const settleIdx = startFrame + count;
  if (settleIdx < totalFrames && !list.some((k) => k.frameIndex === settleIdx)) {
    list.push({
      frameIndex: settleIdx,
      x: base.x,
      y: base.y,
      zoom: base.zoom,
      rotation: base.rotation,
      shake: 0,
    });
  }

  return list.sort((a, b) => a.frameIndex - b.frameIndex);
}

// ============================================================================
// 8. FUSIONAR Y APLANAR CAPAS (layer-merge-flatten)
// ============================================================================

function remapLayerKeyMap<T>(
  map: Record<string, T> | undefined,
  removedIds: Set<string>,
  keepLayerId?: string,
  clearKeep = false
): Record<string, T> | undefined {
  if (!map) return undefined;
  let changed = false;
  const next: Record<string, T> = {};
  for (const [key, val] of Object.entries(map)) {
    if (removedIds.has(key) || (clearKeep && keepLayerId && key === keepLayerId)) {
      changed = true;
      continue;
    }
    next[key] = val;
  }
  if (!changed) return map;
  return Object.keys(next).length > 0 ? next : undefined;
}

function remapCompositorNodesForMerge(
  nodes: CompositorNode[] | undefined,
  removedIds: Set<string>,
  keepLayerId: string
): CompositorNode[] | undefined {
  if (!nodes || nodes.length === 0) return nodes;
  return nodes
    .map((node) => ({
      ...node,
      targetLayerId: removedIds.has(node.targetLayerId)
        ? keepLayerId
        : node.targetLayerId,
      matteLayerId:
        node.matteLayerId && removedIds.has(node.matteLayerId)
          ? keepLayerId
          : node.matteLayerId,
    }))
    .filter((node) => !node.matteLayerId || node.matteLayerId !== node.targetLayerId);
}

function renderSingleLayerToOffscreen(
  width: number,
  height: number,
  allLayers: LayerMeta[],
  frame: Frame,
  targetLayer: LayerMeta,
  compositorNodes?: CompositorNode[]
): HTMLCanvasElement {
  const layerCanvas = document.createElement('canvas');
  layerCanvas.width = width;
  layerCanvas.height = height;
  const ctx = layerCanvas.getContext('2d');
  if (ctx) {
    const isolatedLayers = allLayers.map((l) =>
      l.id === targetLayer.id
        ? {
            ...l,
            visible: true,
            opacity: 1,
            blendMode: 'source-over' as const,
          }
        : { ...l, visible: false }
    );
    renderSingleFrameLayers(
      ctx,
      width,
      height,
      isolatedLayers,
      frame.elements,
      undefined,
      1,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      0,
      false,
      undefined,
      null,
      null,
      null,
      null,
      compositorNodes,
      null,
      false,
      frame.pegPoses,
      frame.rigBones,
      frame.rigLayerIds,
      frame.liveEffectsByLayer,
      frame.rigCutLinesByLayer
    );
  }
  return layerCanvas;
}

function compositeTwoLayersOffscreen(
  width: number,
  height: number,
  allLayers: LayerMeta[],
  frame: Frame,
  lowerLayer: LayerMeta,
  upperLayer: LayerMeta,
  lowerEls: CanvasElement[],
  upperEls: CanvasElement[],
  compositorNodes?: CompositorNode[]
): HTMLCanvasElement {
  const mergedCanvas = document.createElement('canvas');
  mergedCanvas.width = width;
  mergedCanvas.height = height;
  const mCtx = mergedCanvas.getContext('2d');
  const bothHidden = !lowerLayer.visible && !upperLayer.visible;
  const drawLower = lowerEls.length > 0 && (lowerLayer.visible || bothHidden);
  const drawUpper = upperEls.length > 0 && (upperLayer.visible || bothHidden);

  if (mCtx) {
    if (drawLower) {
      const lowerCanvas = renderSingleLayerToOffscreen(
        width,
        height,
        allLayers,
        frame,
        lowerLayer,
        compositorNodes
      );
      mCtx.save();
      mCtx.globalAlpha = Math.max(0, Math.min(1, lowerLayer.opacity));
      mCtx.globalCompositeOperation = lowerLayer.blendMode || 'source-over';
      mCtx.drawImage(lowerCanvas, 0, 0);
      mCtx.restore();
    }
    if (drawUpper) {
      const upperCanvas = renderSingleLayerToOffscreen(
        width,
        height,
        allLayers,
        frame,
        upperLayer,
        compositorNodes
      );
      mCtx.save();
      mCtx.globalAlpha = Math.max(0, Math.min(1, upperLayer.opacity));
      mCtx.globalCompositeOperation = upperLayer.blendMode || 'source-over';
      mCtx.drawImage(upperCanvas, 0, 0);
      mCtx.restore();
    }
  }
  return mergedCanvas;
}

function layerHasNonDefaultCompositing(
  layer: LayerMeta,
  frame: Frame
): boolean {
  if (layer.opacity < 0.999) return true;
  if (layer.blendMode && layer.blendMode !== 'source-over') return true;
  if (layer.lineArtVisible === false || layer.colorArtVisible === false) return true;
  if (layer.liveEffects || layer.liveTransform || layer.peg) return true;
  if (frame.liveEffectsByLayer?.[layer.id]) return true;
  if (frame.pegPoses?.[layer.id]) return true;
  if (frame.rigBones?.some((b) => b.layerId === layer.id)) return true;
  if (frame.rigLayerIds?.includes(layer.id)) return true;
  return false;
}

export interface LayerMergeResult {
  nextLayers: LayerMeta[];
  nextFrames: Frame[];
  nextActiveLayerId: string;
  nextCompositorNodes?: CompositorNode[];
}

function mergeTwoLayersInFrames(
  width: number,
  height: number,
  layers: LayerMeta[],
  frames: Frame[],
  lowerLayer: LayerMeta,
  upperLayer: LayerMeta,
  keepLayer: LayerMeta,
  dropLayer: LayerMeta,
  prefix: string,
  frameIndex: number | 'all',
  compositorNodes?: CompositorNode[]
): LayerMergeResult {
  const targetIndices = new Set(
    frameIndex === 'all' ? frames.map((_, idx) => idx) : [frameIndex]
  );
  const removedIds = new Set([dropLayer.id]);
  const bothHidden = !lowerLayer.visible && !upperLayer.visible;

  const nextFrames = frames.map((f, fIdx) => {
    const nextRigLayerIds = f.rigLayerIds
      ? Array.from(
          new Set(
            f.rigLayerIds.map((id) => (id === dropLayer.id ? keepLayer.id : id))
          )
        )
      : undefined;
    const nextRigBones = f.rigBones
      ? f.rigBones.map((b) =>
          b.layerId === dropLayer.id ? { ...b, layerId: keepLayer.id } : b
        )
      : undefined;

    const lowerEls = f.elements.filter((el) => el.layerId === lowerLayer.id);
    const upperEls = f.elements.filter((el) => el.layerId === upperLayer.id);
    const others = f.elements.filter(
      (el) => el.layerId !== lowerLayer.id && el.layerId !== upperLayer.id
    );

    const shouldBakeFrame =
      targetIndices.has(fIdx) ||
      layerHasNonDefaultCompositing(lowerLayer, f) ||
      layerHasNonDefaultCompositing(upperLayer, f) ||
      lowerLayer.visible !== upperLayer.visible;

    if (!shouldBakeFrame) {
      const remappedLower = lowerEls.map((el) =>
        el.layerId === keepLayer.id ? el : { ...el, layerId: keepLayer.id }
      );
      const remappedUpper = upperEls.map((el) =>
        el.layerId === keepLayer.id ? el : { ...el, layerId: keepLayer.id }
      );
      const nextLiveEffectsByLayer = remapLayerKeyMap(
        f.liveEffectsByLayer,
        removedIds
      );
      const nextPegPoses = remapLayerKeyMap(f.pegPoses, removedIds);
      const nextCutLines = remapLayerKeyMap(f.rigCutLinesByLayer, removedIds);
      return {
        ...f,
        elements: [...others, ...remappedLower, ...remappedUpper],
        ...(nextRigLayerIds ? { rigLayerIds: nextRigLayerIds } : {}),
        ...(nextRigBones ? { rigBones: nextRigBones } : {}),
        ...(f.liveEffectsByLayer !== undefined
          ? { liveEffectsByLayer: nextLiveEffectsByLayer }
          : {}),
        ...(f.pegPoses !== undefined ? { pegPoses: nextPegPoses } : {}),
        ...(f.rigCutLinesByLayer !== undefined
          ? { rigCutLinesByLayer: nextCutLines }
          : {}),
      };
    }

    const nextLiveEffectsByLayer = remapLayerKeyMap(
      f.liveEffectsByLayer,
      removedIds,
      keepLayer.id,
      true
    );
    const nextPegPoses = remapLayerKeyMap(
      f.pegPoses,
      removedIds,
      keepLayer.id,
      true
    );
    const nextCutLines = remapLayerKeyMap(
      f.rigCutLinesByLayer,
      removedIds,
      keepLayer.id,
      true
    );

    const hasRenderableLower = lowerEls.length > 0 && (lowerLayer.visible || bothHidden);
    const hasRenderableUpper = upperEls.length > 0 && (upperLayer.visible || bothHidden);

    if (!hasRenderableLower && !hasRenderableUpper) {
      return {
        ...f,
        elements: others,
        ...(nextRigLayerIds ? { rigLayerIds: nextRigLayerIds } : {}),
        ...(nextRigBones ? { rigBones: nextRigBones } : {}),
        ...(f.liveEffectsByLayer !== undefined
          ? { liveEffectsByLayer: nextLiveEffectsByLayer }
          : {}),
        ...(f.pegPoses !== undefined ? { pegPoses: nextPegPoses } : {}),
        ...(f.rigCutLinesByLayer !== undefined
          ? { rigCutLinesByLayer: nextCutLines }
          : {}),
      };
    }

    const mergedCanvas = compositeTwoLayersOffscreen(
      width,
      height,
      layers,
      f,
      lowerLayer,
      upperLayer,
      lowerEls,
      upperEls,
      compositorNodes
    );
    const mergedEl = makeBitmapElement(keepLayer.id, prefix, mergedCanvas);
    return {
      ...f,
      elements: [...others, mergedEl],
      ...(nextRigLayerIds ? { rigLayerIds: nextRigLayerIds } : {}),
      ...(nextRigBones ? { rigBones: nextRigBones } : {}),
      ...(f.liveEffectsByLayer !== undefined
        ? { liveEffectsByLayer: nextLiveEffectsByLayer }
        : {}),
      ...(f.pegPoses !== undefined ? { pegPoses: nextPegPoses } : {}),
      ...(f.rigCutLinesByLayer !== undefined
        ? { rigCutLinesByLayer: nextCutLines }
        : {}),
    };
  });

  const mergedVisible = lowerLayer.visible || upperLayer.visible;
  const nextLayers = layers
    .filter((l) => l.id !== dropLayer.id)
    .map((l) => {
      if (l.id === keepLayer.id) {
        return {
          ...l,
          visible: mergedVisible,
          opacity: 1,
          blendMode: 'source-over' as const,
          alphaLock: false,
          lineArtVisible: true,
          colorArtVisible: true,
          liveEffects: null,
          liveTransform: null,
          peg: null,
        };
      }
      if (l.peg?.parentLayerId === dropLayer.id) {
        return {
          ...l,
          peg: {
            ...l.peg,
            parentLayerId: keepLayer.id,
          },
        };
      }
      return l;
    });

  return {
    nextLayers,
    nextFrames,
    nextActiveLayerId: keepLayer.id,
    nextCompositorNodes: remapCompositorNodesForMerge(
      compositorNodes,
      removedIds,
      keepLayer.id
    ),
  };
}

export function mergeLayerDownInFrames(
  width: number,
  height: number,
  layers: LayerMeta[],
  frames: Frame[],
  activeLayerId: string,
  frameIndex: number | 'all',
  compositorNodes?: CompositorNode[]
): LayerMergeResult | null {
  const activeIdx = layers.findIndex((l) => l.id === activeLayerId);
  if (activeIdx <= 0) return null; // bottom layer cannot merge down
  const lowerLayer = layers[activeIdx - 1];
  const upperLayer = layers[activeIdx];
  return mergeTwoLayersInFrames(
    width,
    height,
    layers,
    frames,
    lowerLayer,
    upperLayer,
    lowerLayer,
    upperLayer,
    'merged',
    frameIndex,
    compositorNodes
  );
}

export function mergeLayerUpInFrames(
  width: number,
  height: number,
  layers: LayerMeta[],
  frames: Frame[],
  activeLayerId: string,
  frameIndex: number | 'all',
  compositorNodes?: CompositorNode[]
): LayerMergeResult | null {
  const activeIdx = layers.findIndex((l) => l.id === activeLayerId);
  if (activeIdx < 0 || activeIdx >= layers.length - 1) return null; // top layer cannot merge up
  const lowerLayer = layers[activeIdx];
  const upperLayer = layers[activeIdx + 1];
  return mergeTwoLayersInFrames(
    width,
    height,
    layers,
    frames,
    lowerLayer,
    upperLayer,
    upperLayer,
    lowerLayer,
    'merged-up',
    frameIndex,
    compositorNodes
  );
}

export function duplicateLayerInFrames(
  layers: LayerMeta[],
  frames: Frame[],
  activeLayerId: string
): { nextLayers: LayerMeta[]; nextFrames: Frame[]; nextActiveLayerId: string } | null {
  const activeIdx = layers.findIndex((l) => l.id === activeLayerId);
  if (activeIdx < 0) return null;
  const srcLayer = layers[activeIdx];
  const newLayerId = `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const copyMeta: LayerMeta = {
    ...srcLayer,
    id: newLayerId,
    name: `${srcLayer.name} (Copia)`,
    locked: false,
  };
  const nextLayers = [
    ...layers.slice(0, activeIdx + 1),
    copyMeta,
    ...layers.slice(activeIdx + 1),
  ];
  const nextFrames = frames.map((f, fIdx) => {
    const clonedEls = f.elements
      .filter((el) => el.layerId === activeLayerId)
      .map((el, eIdx) => ({
        ...el,
        id: `${el.id}-dup-${fIdx}-${eIdx}-${Date.now().toString(36)}`,
        layerId: newLayerId,
        points: el.points ? el.points.map((p) => ({ ...p })) : undefined,
      }));
    return {
      ...f,
      elements: [...f.elements, ...clonedEls],
    };
  });
  return { nextLayers, nextFrames, nextActiveLayerId: newLayerId };
}

export function clearLayerInFrames(
  frames: Frame[],
  activeLayerId: string,
  frameIndex: number | 'all'
): Frame[] {
  const targetIndices =
    frameIndex === 'all' ? frames.map((_, idx) => idx) : [frameIndex];
  return frames.map((f, fIdx) =>
    targetIndices.includes(fIdx)
      ? { ...f, elements: f.elements.filter((el) => el.layerId !== activeLayerId) }
      : f
  );
}

export function bakeElementsWithAlphaLock(
  width: number,
  height: number,
  layerId: string,
  existingLayerEls: CanvasElement[],
  newElements: CanvasElement[]
): CanvasElement | null {
  if (existingLayerEls.length === 0) return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  renderOrderedLayerElements(
    ctx,
    width,
    height,
    { id: layerId, lineArtVisible: true, colorArtVisible: true },
    existingLayerEls,
    false
  );
  for (const el of newElements) {
    if (el.isInvisibleStroke) continue;
    const { compositeOperation, preserveComposite } = resolveAlphaLockDrawParams(el, true);
    ctx.save();
    ctx.globalCompositeOperation = compositeOperation;
    drawElement(ctx, el, false, preserveComposite);
    ctx.restore();
  }
  return makeBitmapElement(layerId, 'alock', c);
}

export function flattenVisibleLayersInFrames(
  width: number,
  height: number,
  layers: LayerMeta[],
  frames: Frame[],
  frameIndex: number | 'all',
  compositorNodes?: CompositorNode[]
): LayerMergeResult {
  const hiddenLayers = layers.filter((l) => !l.visible);
  const visibleLayers = layers.filter((l) => l.visible);
  const flatLayer: LayerMeta = {
    id: `layer-flat-${Date.now().toString(36)}`,
    name: 'Capa Aplanada',
    visible: true,
    opacity: 1,
    blendMode: 'source-over',
  };
  const visibleIds = new Set(visibleLayers.map((l) => l.id));
  const targetIndices = new Set(
    frameIndex === 'all' ? frames.map((_, idx) => idx) : [frameIndex]
  );

  const nextFrames = frames.map((f, fIdx) => {
    const hiddenEls = f.elements.filter((el) => !visibleIds.has(el.layerId));
    const visibleEls = f.elements.filter((el) => visibleIds.has(el.layerId));
    const nextRigLayerIds = f.rigLayerIds
      ? Array.from(
          new Set(
            f.rigLayerIds.map((id) => (visibleIds.has(id) ? flatLayer.id : id))
          )
        )
      : undefined;
    const nextRigBones = f.rigBones
      ? f.rigBones.map((b) =>
          b.layerId && visibleIds.has(b.layerId) ? { ...b, layerId: flatLayer.id } : b
        )
      : undefined;

    const shouldBakeFrame =
      targetIndices.has(fIdx) ||
      visibleLayers.some((l) => layerHasNonDefaultCompositing(l, f));

    if (!shouldBakeFrame) {
      return {
        ...f,
        elements: [
          ...hiddenEls,
          ...visibleEls.map((el) => ({ ...el, layerId: flatLayer.id })),
        ],
        ...(nextRigLayerIds ? { rigLayerIds: nextRigLayerIds } : {}),
        ...(nextRigBones ? { rigBones: nextRigBones } : {}),
      };
    }

    const nextLiveEffectsByLayer = remapLayerKeyMap(
      f.liveEffectsByLayer,
      visibleIds
    );
    const nextPegPoses = remapLayerKeyMap(f.pegPoses, visibleIds);
    const nextCutLines = remapLayerKeyMap(f.rigCutLinesByLayer, visibleIds);

    if (visibleEls.length === 0) {
      return {
        ...f,
        elements: hiddenEls,
        ...(nextRigLayerIds ? { rigLayerIds: nextRigLayerIds } : {}),
        ...(nextRigBones ? { rigBones: nextRigBones } : {}),
        ...(f.liveEffectsByLayer !== undefined
          ? { liveEffectsByLayer: nextLiveEffectsByLayer }
          : {}),
        ...(f.pegPoses !== undefined ? { pegPoses: nextPegPoses } : {}),
        ...(f.rigCutLinesByLayer !== undefined
          ? { rigCutLinesByLayer: nextCutLines }
          : {}),
      };
    }

    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');
    if (ctx) {
      renderSingleFrameLayers(
        ctx,
        width,
        height,
        layers,
        f.elements,
        undefined,
        1,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        0,
        false,
        undefined,
        null,
        null,
        null,
        null,
        compositorNodes,
        null,
        false,
        f.pegPoses,
        f.rigBones,
        f.rigLayerIds,
        f.liveEffectsByLayer,
        f.rigCutLinesByLayer
      );
    }
    return {
      ...f,
      elements: [...hiddenEls, makeBitmapElement(flatLayer.id, 'flat', c)],
      ...(nextRigLayerIds ? { rigLayerIds: nextRigLayerIds } : {}),
      ...(nextRigBones ? { rigBones: nextRigBones } : {}),
      ...(f.liveEffectsByLayer !== undefined
        ? { liveEffectsByLayer: nextLiveEffectsByLayer }
        : {}),
      ...(f.pegPoses !== undefined ? { pegPoses: nextPegPoses } : {}),
      ...(f.rigCutLinesByLayer !== undefined
        ? { rigCutLinesByLayer: nextCutLines }
        : {}),
    };
  });

  const nextHiddenLayers = hiddenLayers.map((l) =>
    l.peg?.parentLayerId && visibleIds.has(l.peg.parentLayerId)
      ? {
          ...l,
          peg: {
            ...l.peg,
            parentLayerId: flatLayer.id,
          },
        }
      : l
  );

  return {
    nextLayers: [...nextHiddenLayers, flatLayer],
    nextFrames,
    nextActiveLayerId: flatLayer.id,
    nextCompositorNodes: remapCompositorNodesForMerge(
      compositorNodes,
      visibleIds,
      flatLayer.id
    ),
  };
}

// ============================================================================
// 9. RITMO BPM Y EXPOSICIÓN MUSICAL (frame-pace-timer)
// ============================================================================

export function computeFramesPerBeat(fps: number, bpm: number): number {
  const safeBpm = Math.max(30, Math.min(240, bpm));
  return Math.max(1, Math.round((fps * 60) / safeBpm));
}

export function applyBpmBeatHoldsToFrames(
  frames: Frame[],
  framesPerBeat: number,
  maxTotal = 180
): Frame[] {
  const hold = Math.max(1, Math.min(24, framesPerBeat));
  const out: Frame[] = [];
  for (let i = 0; i < frames.length; i++) {
    const src = frames[i];
    for (let h = 0; h < hold; h++) {
      if (out.length >= maxTotal) return out;
      out.push({
        id:
          h === 0
            ? src.id
            : `bpm-${src.id}-${h}-${Date.now().toString(36).slice(-3)}`,
        elements: src.elements.map((el) => ({
          ...el,
          id: h === 0 ? el.id : `${el.id}-h${h}`,
        })),
      });
    }
  }
  return out;
}

// ============================================================================
// 10. RUEDA DE ARMONÍA DE COLOR (color-harmony-wheel)
// ============================================================================

export type ColorHarmonyMode =
  | 'complementary'
  | 'triadic'
  | 'analogous'
  | 'split-comp'
  | 'monochromatic';

export function computeColorHarmonySwatches(
  baseHex: string,
  mode: ColorHarmonyMode
): string[] {
  const [r, g, b] = parseHexRgb(baseHex);
  const [h, sRaw, lRaw] = rgbToHsl(r, g, b);
  const s = Math.max(25, sRaw);
  const l = Math.max(24, Math.min(76, lRaw));

  if (mode === 'complementary') {
    return [
      baseHex,
      hslToHex(h, s, Math.min(90, l + 18)),
      hslToHex(h, s, Math.max(14, l - 18)),
      hslToHex(h + 180, s, l),
      hslToHex(h + 180, s, Math.min(88, l + 16)),
      hslToHex(h + 180, Math.max(15, s - 22), Math.max(18, l - 14)),
    ];
  }
  if (mode === 'triadic') {
    return [
      baseHex,
      hslToHex(h + 120, s, l),
      hslToHex(h + 240, s, l),
      hslToHex(h, s, Math.min(88, l + 16)),
      hslToHex(h + 120, s, Math.max(20, l - 16)),
      hslToHex(h + 240, s, Math.min(86, l + 14)),
    ];
  }
  if (mode === 'analogous') {
    return [
      hslToHex(h - 40, s, l),
      hslToHex(h - 20, s, l),
      baseHex,
      hslToHex(h + 20, s, l),
      hslToHex(h + 40, s, l),
      hslToHex(h + 20, Math.max(15, s - 15), Math.min(88, l + 15)),
    ];
  }
  if (mode === 'split-comp') {
    return [
      baseHex,
      hslToHex(h + 150, s, l),
      hslToHex(h + 210, s, l),
      hslToHex(h, Math.max(18, s - 12), Math.min(88, l + 18)),
      hslToHex(h + 150, s, Math.max(18, l - 16)),
      hslToHex(h + 210, s, Math.min(86, l + 14)),
    ];
  }
  // monochromatic
  return [
    hslToHex(h, s, Math.max(12, l - 30)),
    hslToHex(h, s, Math.max(20, l - 15)),
    baseHex,
    hslToHex(h, s, Math.min(82, l + 14)),
    hslToHex(h, Math.max(15, s - 20), Math.min(92, l + 26)),
    hslToHex(h, Math.min(95, s + 12), Math.max(18, l - 6)),
  ];
}

export function applyColorTintToLayerElements(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  tintHex: string,
  strength = 0.65
): CanvasElement[] {
  const layerEls = elements.filter((el) => el.layerId === layerId);
  if (layerEls.length === 0) return elements;
  const others = elements.filter((el) => el.layerId !== layerId);

  const src = renderLayerToCanvas(width, height, layerId, layerEls);
  const ctx = src.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = Math.max(0.1, Math.min(1, strength));
    ctx.fillStyle = tintHex;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
  return [...others, makeBitmapElement(layerId, 'tint', src)];
}

// ============================================================================
// 11. EDICIÓN EN LOTE POR RANGO DE FRAMES (batch-frame-edit)
// ============================================================================

export type BatchFrameOp = 'shift' | 'scale' | 'fade-in' | 'fade-out' | 'clear';

export function applyBatchFrameOperation(
  width: number,
  height: number,
  frames: Frame[],
  layerId: string,
  startIdx: number,
  endIdx: number,
  op: BatchFrameOp,
  params: { dx?: number; dy?: number; scale?: number }
): Frame[] {
  const lo = Math.max(0, Math.min(frames.length - 1, Math.min(startIdx, endIdx)));
  const hi = Math.max(0, Math.min(frames.length - 1, Math.max(startIdx, endIdx)));
  const span = Math.max(1, hi - lo);

  return frames.map((frame, fIdx) => {
    if (fIdx < lo || fIdx > hi) return frame;
    const layerEls = frame.elements.filter((el) => el.layerId === layerId);
    if (layerEls.length === 0) return frame;
    const others = frame.elements.filter((el) => el.layerId !== layerId);

    if (op === 'clear') {
      return { ...frame, elements: others };
    }

    const src = renderLayerToCanvas(width, height, layerId, layerEls);
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    if (!ctx) return frame;

    const progress = (fIdx - lo) / span;
    if (op === 'shift') {
      const dx = params.dx ?? 0;
      const dy = params.dy ?? 0;
      ctx.drawImage(src, dx, dy);
    } else if (op === 'scale') {
      const sc = Math.max(0.25, Math.min(3, params.scale ?? 1));
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(sc, sc);
      ctx.translate(-width / 2, -height / 2);
      ctx.drawImage(src, 0, 0);
      ctx.restore();
    } else if (op === 'fade-in') {
      ctx.globalAlpha = Math.max(0.05, progress);
      ctx.drawImage(src, 0, 0);
    } else if (op === 'fade-out') {
      ctx.globalAlpha = Math.max(0.05, 1 - progress);
      ctx.drawImage(src, 0, 0);
    }

    return {
      ...frame,
      elements: [...others, makeBitmapElement(layerId, 'batch', out)],
    };
  });
}

// ============================================================================
// 12. SELLO DE ONOMATOPEYAS CÓMIC / MANGA (speech-sfx-stamp)
// ============================================================================

export const SFX_PRESET_LABELS = [
  '¡BAM!',
  '¡ZAS!',
  '¡BOOM!',
  '¡CRACK!',
  '¡WHOOSH!',
  '¡POW!',
  '¡FLASH!',
  '¡CLANG!',
] as const;

export interface SfxStampConfig {
  text: string;
  fillColor: string;
  outlineColor: string;
  burstColor: string;
  showBurst: boolean;
  scale: number; // 0.5..2.4
  rotationDeg: number; // -45..45
}

export function drawSfxStampToCtx(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cfg: SfxStampConfig
) {
  const label = (cfg.text || '¡BAM!').trim() || '¡BAM!';
  const sc = Math.max(0.4, Math.min(2.6, cfg.scale));
  const baseFont = Math.round(54 * sc);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((cfg.rotationDeg * Math.PI) / 180);

  if (cfg.showBurst) {
    const spikes = 14;
    const outerR = baseFont * (1.2 + label.length * 0.14);
    const innerR = outerR * 0.62;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 0.72;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = cfg.burstColor;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.lineWidth = Math.max(3, baseFont * 0.08);
    ctx.strokeStyle = cfg.outlineColor;
    ctx.stroke();
    ctx.restore();
  }

  ctx.font = `900 italic ${baseFont}px Impact, "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Hard comic drop shadow
  ctx.fillStyle = cfg.outlineColor;
  ctx.fillText(label, 5 * sc, 5 * sc);

  // Thick stroke + vibrant fill
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(5, baseFont * 0.19);
  ctx.strokeStyle = cfg.outlineColor;
  ctx.strokeText(label, 0, 0);

  ctx.fillStyle = cfg.fillColor;
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

export function bakeSfxStampElement(
  width: number,
  height: number,
  layerId: string,
  x: number,
  y: number,
  cfg: SfxStampConfig
): CanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) {
    drawSfxStampToCtx(ctx, x, y, cfg);
  }
  return makeBitmapElement(layerId, 'sfx', c);
}

// ============================================================================
// 13. GENERADOR DE CIELO Y FONDOS ANIME (background-sky-gen)
// ============================================================================

export type SkyBgPreset = 'sunset' | 'cosmos' | 'action-radial' | 'pastel-clouds' | 'cyber-grid';

export interface SkyBgSession {
  layerId: string;
  preset: SkyBgPreset;
  colorA: string;
  colorB: string;
  accentColor: string;
  intensity: number; // 0.3..1
  seed: number;
  outputCanvas: HTMLCanvasElement;
}

export function createSkyBgSession(
  width: number,
  height: number,
  layerId: string
): SkyBgSession {
  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = width;
  outputCanvas.height = height;
  const session: SkyBgSession = {
    layerId,
    preset: 'sunset',
    colorA: '#1e1b4b',
    colorB: '#f97316',
    accentColor: '#fde047',
    intensity: 0.9,
    seed: 1,
    outputCanvas,
  };
  renderSkyBgPreview(session);
  return session;
}

export function getSkyBgDefaults(preset: SkyBgPreset): {
  colorA: string;
  colorB: string;
  accentColor: string;
} {
  if (preset === 'cosmos') return { colorA: '#020617', colorB: '#312e81', accentColor: '#38bdf8' };
  if (preset === 'action-radial') return { colorA: '#0f172a', colorB: '#1d4ed8', accentColor: '#93c5fd' };
  if (preset === 'pastel-clouds') return { colorA: '#38bdf8', colorB: '#bae6fd', accentColor: '#ffffff' };
  if (preset === 'cyber-grid') return { colorA: '#090d16', colorB: '#4c1d95', accentColor: '#22d3ee' };
  return { colorA: '#1e1b4b', colorB: '#f97316', accentColor: '#fde047' };
}

export function renderSkyBgPreview(session: SkyBgSession) {
  const { width, height } = session.outputCanvas;
  const ctx = session.outputCanvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.globalAlpha = session.intensity;

  if (session.preset === 'action-radial') {
    const g = ctx.createRadialGradient(
      width / 2,
      height / 2,
      width * 0.06,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    g.addColorStop(0, session.accentColor);
    g.addColorStop(0.45, session.colorB);
    g.addColorStop(1, session.colorA);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    // Burst speed wedges
    const rays = 32;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + session.seed * 0.13;
      const spread = 0.02 + ((i * 19 + session.seed) % 5) * 0.008;
      const r0 = Math.min(width, height) * (0.22 + ((i * 7) % 4) * 0.04);
      const r1 = Math.hypot(width, height);
      ctx.globalAlpha = session.intensity * 0.22;
      ctx.beginPath();
      ctx.moveTo(width / 2 + Math.cos(a) * r0, height / 2 + Math.sin(a) * r0);
      ctx.lineTo(width / 2 + Math.cos(a - spread) * r1, height / 2 + Math.sin(a - spread) * r1);
      ctx.lineTo(width / 2 + Math.cos(a + spread) * r1, height / 2 + Math.sin(a + spread) * r1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, session.colorA);
  grad.addColorStop(1, session.colorB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (session.preset === 'sunset') {
    // Glowing horizon sun + silhouettes of soft evening clouds
    const sunY = height * 0.68;
    const sunR = Math.min(width, height) * 0.16;
    const sg = ctx.createRadialGradient(width * 0.5, sunY, sunR * 0.2, width * 0.5, sunY, sunR * 2.2);
    sg.addColorStop(0, session.accentColor);
    sg.addColorStop(0.45, 'rgba(253, 224, 71, 0.35)');
    sg.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(width * 0.5, sunY, sunR * 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (session.preset === 'cosmos') {
    // Twinkling starfield + nebula mist
    for (let i = 0; i < 85; i++) {
      const rx = ((Math.sin(i * 127.1 + session.seed * 19.3) * 43758.54) % 1 + 1) % 1;
      const ry = ((Math.sin(i * 311.7 + session.seed * 7.1) * 23421.63) % 1 + 1) % 1;
      const rad = 1 + (i % 3) * 1.1;
      ctx.fillStyle = i % 5 === 0 ? session.accentColor : '#ffffff';
      ctx.globalAlpha = session.intensity * (0.45 + (i % 4) * 0.14);
      ctx.beginPath();
      ctx.arc(rx * width, ry * height, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (session.preset === 'pastel-clouds') {
    ctx.fillStyle = session.accentColor;
    for (let c = 0; c < 6; c++) {
      const bx = (((c * 0.22 + session.seed * 0.17) % 1.1) - 0.05) * width;
      const by = height * (0.18 + (c % 3) * 0.22);
      const cr = Math.min(width, height) * (0.09 + (c % 3) * 0.025);
      ctx.globalAlpha = session.intensity * 0.88;
      for (let p = -1; p <= 1; p++) {
        ctx.beginPath();
        ctx.arc(bx + p * cr * 0.9, by + (p === 0 ? -cr * 0.25 : 0), cr * (p === 0 ? 1.1 : 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (session.preset === 'cyber-grid') {
    const horizon = height * 0.56;
    ctx.strokeStyle = session.accentColor;
    ctx.lineWidth = Math.max(1.2, width / 550);
    ctx.globalAlpha = session.intensity * 0.55;
    // Perspective ground lines
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(width / 2 + i * (width * 0.03), horizon);
      ctx.lineTo(width / 2 + i * (width * 0.22), height);
      ctx.stroke();
    }
    for (let r = 0; r < 8; r++) {
      const t = Math.pow((r + 1) / 8, 1.7);
      const y = horizon + t * (height - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function bakeSkyBgSession(session: SkyBgSession): CanvasElement {
  return makeBitmapElement(session.layerId, 'skybg', session.outputCanvas);
}

// ============================================================================
// 14. LIMPIAR HALOS / DEFRINGE (pixel-clean-defringe)
// ============================================================================

export interface DefringeSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  erodePx: number; // 1..4
  alphaCutoff: number; // 10..160
}

export function createDefringeSession(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): DefringeSession {
  const sourceCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const outputCanvas = cloneCanvas(sourceCanvas);
  const session: DefringeSession = {
    layerId,
    sourceCanvas,
    outputCanvas,
    erodePx: 1,
    alphaCutoff: 64,
  };
  renderDefringePreview(session);
  return session;
}

export function renderDefringePreview(session: DefringeSession) {
  const { width, height } = session.sourceCanvas;
  const sCtx = session.sourceCanvas.getContext('2d', { willReadFrequently: true });
  const oCtx = session.outputCanvas.getContext('2d');
  if (!sCtx || !oCtx) return;

  const srcImg = sCtx.getImageData(0, 0, width, height);
  const s = srcImg.data;
  const outImg = oCtx.createImageData(width, height);
  const o = outImg.data;
  o.set(s);

  const radius = Math.max(1, Math.min(4, session.erodePx));
  const cutoff = Math.max(1, Math.min(240, session.alphaCutoff));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const a = s[idx + 3];
      if (a === 0) continue;
      if (a < cutoff) {
        o[idx + 3] = 0;
        continue;
      }

      // Erode faint semi-transparent boundary fringe
      let minNeighborA = a;
      for (let dy = -radius; dy <= radius; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) {
          minNeighborA = 0;
          break;
        }
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) {
            minNeighborA = 0;
            break;
          }
          const na = s[(ny * width + nx) * 4 + 3];
          if (na < minNeighborA) minNeighborA = na;
        }
        if (minNeighborA === 0) break;
      }
      if (minNeighborA < cutoff && a < 210) {
        o[idx + 3] = 0;
      } else if (minNeighborA === 0 && a >= 210) {
        // Darken bright white halo rim on anti-aliased cutout edges
        const lum = 0.299 * o[idx] + 0.587 * o[idx + 1] + 0.114 * o[idx + 2];
        if (lum > 228) {
          o[idx + 3] = Math.round(a * 0.45);
        }
      }
    }
  }

  oCtx.clearRect(0, 0, width, height);
  oCtx.putImageData(outImg, 0, 0);
}

export function bakeDefringeSession(session: DefringeSession): CanvasElement {
  return makeBitmapElement(session.layerId, 'defringe', session.outputCanvas);
}

// ============================================================================
// 15. ASISTENTE DE BUCLE PERFECTO (loop-seam-helper)
// ============================================================================

export interface LoopSeamConfig {
  showFirstFrameGhost: boolean;
  ghostOpacity: number;
  blendCount: number; // 1..6 frames at end of loop
}

let loopSeamScratch: HTMLCanvasElement | null = null;

export function drawLoopSeamGhost(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layers: LayerMeta[],
  frames: Frame[],
  cfg: LoopSeamConfig
) {
  if (!cfg.showFirstFrameGhost || frames.length === 0) return;
  const firstFrame = frames[0];
  if (!firstFrame) return;

  if (!loopSeamScratch || loopSeamScratch.width !== width || loopSeamScratch.height !== height) {
    loopSeamScratch = document.createElement('canvas');
    loopSeamScratch.width = width;
    loopSeamScratch.height = height;
  }
  const sCtx = loopSeamScratch.getContext('2d');
  if (!sCtx) return;

  sCtx.clearRect(0, 0, width, height);
  renderSingleFrameLayers(sCtx, width, height, layers, firstFrame.elements, '#10b981', 1);

  ctx.save();
  ctx.globalAlpha = cfg.ghostOpacity;
  ctx.drawImage(loopSeamScratch, 0, 0);
  ctx.restore();
}

export function blendLastFramesIntoFirst(
  width: number,
  height: number,
  frames: Frame[],
  layerId: string,
  blendCount: number
): Frame[] {
  if (frames.length < 3) return frames;
  const firstEls = frames[0].elements.filter((el) => el.layerId === layerId);
  if (firstEls.length === 0) return frames;

  const firstCanvas = renderLayerToCanvas(width, height, layerId, firstEls);
  const count = Math.max(1, Math.min(frames.length - 1, blendCount));

  return frames.map((frame, fIdx) => {
    const distFromEnd = frames.length - 1 - fIdx;
    if (distFromEnd >= count || fIdx === 0) return frame;

    const layerEls = frame.elements.filter((el) => el.layerId === layerId);
    const others = frame.elements.filter((el) => el.layerId !== layerId);
    const curCanvas = renderLayerToCanvas(width, height, layerId, layerEls);

    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const oCtx = out.getContext('2d');
    if (oCtx) {
      const mixToFirst = (count - distFromEnd) / (count + 1);
      oCtx.globalAlpha = 1 - mixToFirst * 0.65;
      oCtx.drawImage(curCanvas, 0, 0);
      oCtx.globalAlpha = mixToFirst * 0.78;
      oCtx.drawImage(firstCanvas, 0, 0);
    }

    return {
      ...frame,
      elements: [...others, makeBitmapElement(layerId, 'loopblend', out)],
    };
  });
}

export interface CanvasUtilityLayerOpResult {
  layerId: string;
  outputCanvas: HTMLCanvasElement;
}

export function applyCanvasUtilityLayerOperation(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  toolId: ToolType
): CanvasElement {
  const srcCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');
  if (!ctx) return makeBitmapElement(layerId, 'util', srcCanvas);

  ctx.drawImage(srcCanvas, 0, 0);

  if (
    toolId === 'canvas-grid-isometric' ||
    toolId === 'canvas-rulers-guides' ||
    toolId === 'canvas-snap-grid' ||
    toolId === 'canvas-perspective-guide' ||
    toolId === 'canvas-safe-zone' ||
    toolId === 'canvas-mirror-axis' ||
    toolId === 'canvas-center-cross'
  ) {
    return makeBitmapElement(layerId, 'util', srcCanvas);
  }

  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;

  if (toolId === 'canvas-auto-contrast') {
    let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      if (d[i] < minR) minR = d[i];
      if (d[i] > maxR) maxR = d[i];
      if (d[i + 1] < minG) minG = d[i + 1];
      if (d[i + 1] > maxG) maxG = d[i + 1];
      if (d[i + 2] < minB) minB = d[i + 2];
      if (d[i + 2] > maxB) maxB = d[i + 2];
    }
    const spanR = Math.max(1, maxR - minR);
    const spanG = Math.max(1, maxG - minG);
    const spanB = Math.max(1, maxB - minB);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      d[i] = Math.min(255, Math.max(0, ((d[i] - minR) / spanR) * 255));
      d[i + 1] = Math.min(255, Math.max(0, ((d[i + 1] - minG) / spanG) * 255));
      d[i + 2] = Math.min(255, Math.max(0, ((d[i + 2] - minB) / spanB) * 255));
    }
  } else if (toolId === 'canvas-desaturate-art') {
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 5) continue;
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      d[i] = gray;
      d[i + 1] = gray;
      d[i + 2] = gray;
    }
  } else if (toolId === 'canvas-invert-colors') {
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 5) continue;
      d[i] = 255 - d[i];
      d[i + 1] = 255 - d[i + 1];
      d[i + 2] = 255 - d[i + 2];
    }
  } else if (toolId === 'canvas-sepia-tone') {
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 5) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      d[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
      d[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
      d[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
    }
  } else if (toolId === 'canvas-sharpen-edges') {
    const copy = new Uint8ClampedArray(d);
    const w = width, h = height;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        if (copy[idx + 3] < 5) continue;
        for (let c = 0; c < 3; c++) {
          const center = copy[idx + c];
          const up = copy[((y - 1) * w + x) * 4 + c];
          const down = copy[((y + 1) * w + x) * 4 + c];
          const left = copy[(y * w + (x - 1)) * 4 + c];
          const right = copy[(y * w + (x + 1)) * 4 + c];
          const sharp = 5 * center - (up + down + left + right);
          d[idx + c] = Math.max(0, Math.min(255, sharp));
        }
      }
    }
  } else if (toolId === 'canvas-normalize-layer') {
    let sum = 0, count = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
      count++;
    }
    const avg = count > 0 ? sum / count : 128;
    const factor = 135 / Math.max(20, avg);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      d[i] = Math.min(255, Math.max(0, d[i] * factor));
      d[i + 1] = Math.min(255, Math.max(0, d[i + 1] * factor));
      d[i + 2] = Math.min(255, Math.max(0, d[i + 2] * factor));
    }
  } else if (toolId === 'canvas-trim-alpha') {
    for (let i = 3; i < d.length; i += 4) {
      if (d[i] > 0 && d[i] < 38) d[i] = 0;
      else if (d[i] > 220) d[i] = 255;
    }
  } else if (toolId === 'canvas-fill-pattern') {
    for (let y = 0; y < height; y += 8) {
      for (let x = 0; x < width; x += 8) {
        const idx = (y * width + x) * 4;
        if (d[idx + 3] < 10) {
          d[idx] = 59;
          d[idx + 1] = 130;
          d[idx + 2] = 246;
          d[idx + 3] = 35;
        }
      }
    }
  } else if (toolId === 'canvas-gradient-map') {
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      const l = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
      d[i] = Math.round(49 + l * (251 - 49));
      d[i + 1] = Math.round(46 + l * (191 - 46));
      d[i + 2] = Math.round(129 + l * (36 - 129));
    }
  } else if (toolId === 'canvas-posterize-tones') {
    const levels = 4;
    const step = 255 / (levels - 1);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      d[i] = Math.round(Math.round(d[i] / step) * step);
      d[i + 1] = Math.round(Math.round(d[i + 1] / step) * step);
      d[i + 2] = Math.round(Math.round(d[i + 2] / step) * step);
    }
  } else if (toolId === 'canvas-vignette-frame') {
    const cx = width / 2, cy = height / 2;
    const maxR = Math.hypot(cx, cy);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const dist = Math.hypot(x - cx, y - cy);
        const factor = Math.max(0.3, 1 - (dist / maxR) * 0.65);
        d[idx] = Math.round(d[idx] * factor);
        d[idx + 1] = Math.round(d[idx + 1] * factor);
        d[idx + 2] = Math.round(d[idx + 2] * factor);
      }
    }
  } else if (toolId === 'canvas-film-grain') {
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      const noise = (Math.random() - 0.5) * 42;
      d[i] = Math.min(255, Math.max(0, d[i] + noise));
      d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + noise));
      d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + noise));
    }
  } else if (toolId === 'canvas-soft-glow') {
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      const l = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
      if (l > 0.65) {
        d[i] = Math.min(255, d[i] + 45);
        d[i + 1] = Math.min(255, d[i + 1] + 55);
        d[i + 2] = Math.min(255, d[i + 2] + 75);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return makeBitmapElement(layerId, 'util', out);
}

export function flipLayerInverse(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  axis: 'horizontal' | 'vertical' | 'both'
): CanvasElement {
  const srcCanvas = renderLayerToCanvas(width, height, layerId, elements);
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');
  if (!ctx) return makeBitmapElement(layerId, 'flipinv', srcCanvas);

  ctx.save();
  ctx.translate(axis === 'horizontal' || axis === 'both' ? width : 0, axis === 'vertical' || axis === 'both' ? height : 0);
  ctx.scale(axis === 'horizontal' || axis === 'both' ? -1 : 1, axis === 'vertical' || axis === 'both' ? -1 : 1);
  ctx.drawImage(srcCanvas, 0, 0);
  ctx.restore();

  return makeBitmapElement(layerId, 'flipinv', out);
}

function getLayerBBox(elements: CanvasElement[], width: number, height: number, layerId: string) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const pushPt = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  for (const el of elements) {
    if (el.layerId !== layerId) continue;
    if (el.type === 'circle' || el.type === 'star') {
      const r = Math.max(4, el.radius || 20);
      pushPt(el.x - r, el.y - r);
      pushPt(el.x + r, el.y + r);
    } else if (el.type === 'rect' || el.type === 'bitmap' || el.type === 'fill') {
      const ew = el.width ?? width;
      const eh = el.height ?? height;
      pushPt(el.x, el.y);
      pushPt(el.x + ew, el.y + eh);
    } else if (el.type === 'line') {
      pushPt(el.x, el.y);
      pushPt(el.endX ?? el.x, el.endY ?? el.y);
    } else if (Array.isArray(el.points) && el.points.length > 0) {
      for (const p of el.points) pushPt(p.x, p.y);
    } else {
      pushPt(el.x, el.y);
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
    return null;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    w: Math.max(1, maxX - minX),
    h: Math.max(1, maxY - minY),
  };
}

function transformElementPoints(
  el: CanvasElement,
  fn: (x: number, y: number) => { x: number; y: number },
  scaleMagnitude = 1
): CanvasElement {
  const next: CanvasElement = { ...el };
  const p = fn(el.x, el.y);
  next.x = p.x;
  next.y = p.y;

  if (el.type === 'line' && el.endX !== undefined && el.endY !== undefined) {
    const ep = fn(el.endX, el.endY);
    next.endX = ep.x;
    next.endY = ep.y;
  }
  if (el.type === 'rect' && el.width !== undefined && el.height !== undefined) {
    const p2 = fn(el.x + el.width, el.y + el.height);
    next.x = Math.min(p.x, p2.x);
    next.y = Math.min(p.y, p2.y);
    next.width = Math.max(2, Math.abs(p2.x - p.x));
    next.height = Math.max(2, Math.abs(p2.y - p.y));
  }
  if ((el.type === 'circle' || el.type === 'star') && el.radius !== undefined) {
    next.radius = Math.max(2, el.radius * scaleMagnitude);
  }
  if (Array.isArray(el.points)) {
    next.points = el.points.map((pt) => fn(pt.x, pt.y));
  }
  return next;
}

export function flipLayerAroundBBox(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  axis: 'horizontal' | 'vertical'
): CanvasElement[] {
  const layerEls = elements.filter((e) => e.layerId === layerId);
  if (layerEls.length === 0) return elements;
  const hasBitmap = layerEls.some((e) => e.type === 'bitmap' || e.type === 'fill' || e.type === 'erase-mask');
  if (hasBitmap) {
    const flippedBitmap = flipLayerInverse(width, height, layerId, elements, axis);
    return [...elements.filter((e) => e.layerId !== layerId), flippedBitmap];
  }
  const bbox = getLayerBBox(elements, width, height, layerId);
  if (!bbox) return elements;
  return elements.map((el) => {
    if (el.layerId !== layerId) return el;
    return transformElementPoints(el, (x, y) => ({
      x: axis === 'horizontal' ? bbox.cx * 2 - x : x,
      y: axis === 'vertical' ? bbox.cy * 2 - y : y,
    }));
  });
}

export function centerLayerArtOnCanvas(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  const layerEls = elements.filter((e) => e.layerId === layerId);
  if (layerEls.length === 0) return elements;
  const hasBitmap = layerEls.some((e) => e.type === 'bitmap' || e.type === 'fill' || e.type === 'erase-mask');
  if (hasBitmap) {
    const src = renderLayerToCanvas(width, height, layerId, elements);
    const ctxSrc = src.getContext('2d');
    if (!ctxSrc) return elements;
    const img = ctxSrc.getImageData(0, 0, width, height);
    let minX = width, minY = height, maxX = -1, maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (img.data[(y * width + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX) return elements;
    const dx = Math.round(width / 2 - (minX + maxX) / 2);
    const dy = Math.round(height / 2 - (minY + maxY) / 2);
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const oCtx = out.getContext('2d');
    if (!oCtx) return elements;
    oCtx.drawImage(src, dx, dy);
    return [...elements.filter((e) => e.layerId !== layerId), makeBitmapElement(layerId, 'center', out)];
  }
  const bbox = getLayerBBox(elements, width, height, layerId);
  if (!bbox) return elements;
  const dx = width / 2 - bbox.cx;
  const dy = height / 2 - bbox.cy;
  return elements.map((el) =>
    el.layerId !== layerId ? el : transformElementPoints(el, (x, y) => ({ x: x + dx, y: y + dy }))
  );
}

export function fitLayerArtToCanvas(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  const layerEls = elements.filter((e) => e.layerId === layerId);
  if (layerEls.length === 0) return elements;
  const hasBitmap = layerEls.some((e) => e.type === 'bitmap' || e.type === 'fill' || e.type === 'erase-mask');
  if (hasBitmap) {
    const src = renderLayerToCanvas(width, height, layerId, elements);
    const ctxSrc = src.getContext('2d');
    if (!ctxSrc) return elements;
    const img = ctxSrc.getImageData(0, 0, width, height);
    let minX = width, minY = height, maxX = -1, maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (img.data[(y * width + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX <= minX || maxY <= minY) return elements;
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const scale = Math.min((width * 0.82) / bw, (height * 0.82) / bh);
    const dw = bw * scale;
    const dh = bh * scale;
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const oCtx = out.getContext('2d');
    if (!oCtx) return elements;
    oCtx.drawImage(src, minX, minY, bw, bh, (width - dw) / 2, (height - dh) / 2, dw, dh);
    return [...elements.filter((e) => e.layerId !== layerId), makeBitmapElement(layerId, 'fit', out)];
  }
  const bbox = getLayerBBox(elements, width, height, layerId);
  if (!bbox) return elements;
  const scale = Math.min((width * 0.82) / bbox.w, (height * 0.82) / bbox.h);
  return elements.map((el) =>
    el.layerId !== layerId
      ? el
      : transformElementPoints(
          el,
          (x, y) => ({
            x: width / 2 + (x - bbox.cx) * scale,
            y: height / 2 + (y - bbox.cy) * scale,
          }),
          scale
        )
  );
}

export function scaleLayerStrokeWidth(
  layerId: string,
  elements: CanvasElement[],
  factor: number
): CanvasElement[] {
  return elements.map((el) => {
    if (el.layerId !== layerId) return el;
    if (el.type === 'bitmap' || el.type === 'fill' || el.type === 'erase-mask') return el;
    const baseW = el.strokeWidth && el.strokeWidth > 0 ? el.strokeWidth : 4;
    return {
      ...el,
      strokeWidth: Math.max(1, Math.min(64, Math.round(baseW * factor * 10) / 10)),
    };
  });
}

export function smoothAllLayerVectorStrokes(
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  return elements.map((el) => {
    if (el.layerId !== layerId || !Array.isArray(el.points) || el.points.length < 3) return el;
    const pts = el.points;
    const next: { x: number; y: number }[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      next.push({ x: p0.x * 0.75 + p1.x * 0.25, y: p0.y * 0.75 + p1.y * 0.25 });
      next.push({ x: p0.x * 0.25 + p1.x * 0.75, y: p0.y * 0.25 + p1.y * 0.75 });
    }
    next.push(pts[pts.length - 1]);
    return { ...el, points: next };
  });
}

export function moveLayerElementsSubLayer(
  layerId: string,
  elements: CanvasElement[],
  targetSubLayer: 'line-art' | 'color-art'
): CanvasElement[] {
  return elements.map((el) =>
    el.layerId === layerId ? { ...el, subLayer: targetSubLayer } : el
  );
}

export function createLayerSilhouetteElements(
  width: number,
  height: number,
  srcLayerId: string,
  targetLayerId: string,
  elements: CanvasElement[],
  silhouetteColor = '#0f172a'
): CanvasElement[] {
  const srcEls = elements.filter((e) => e.layerId === srcLayerId);
  if (srcEls.length === 0) return [];
  const hasBitmap = srcEls.some((e) => e.type === 'bitmap' || e.type === 'fill' || e.type === 'erase-mask');
  if (hasBitmap) {
    const srcCanvas = renderLayerToCanvas(width, height, srcLayerId, elements);
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    if (!ctx) return [];
    ctx.drawImage(srcCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = silhouetteColor;
    ctx.fillRect(0, 0, width, height);
    return [makeBitmapElement(targetLayerId, 'silh', out)];
  }
  const now = Date.now();
  return srcEls.map((el, idx) => ({
    ...el,
    id: `silh-${now}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    layerId: targetLayerId,
    fill: el.fill && el.fill !== 'transparent' ? silhouetteColor : 'transparent',
    stroke: el.stroke && el.stroke !== 'transparent' ? silhouetteColor : 'transparent',
  }));
}

export function cycleLayerPaletteHues(
  layerId: string,
  elements: CanvasElement[],
  palette?: string[]
): CanvasElement[] {
  const defaultCycle = ['#2563eb', '#ec4899', '#f97316', '#22c55e', '#8b5cf6', '#eab308', '#06b6d4', '#ef4444'];
  const colors = palette && palette.length >= 3 ? palette : defaultCycle;
  const seen = new Map<string, string>();
  let idxCounter = 0;

  const mapColor = (c?: string) => {
    if (!c || c === 'transparent') return c;
    const key = c.toLowerCase();
    if (seen.has(key)) return seen.get(key)!;
    const pos = colors.findIndex((p) => p.toLowerCase() === key);
    const nextColor =
      pos >= 0 ? colors[(pos + 1) % colors.length] : colors[idxCounter++ % colors.length];
    seen.set(key, nextColor);
    return nextColor;
  };

  return elements.map((el) => {
    if (el.layerId !== layerId) return el;
    return {
      ...el,
      fill: mapColor(el.fill) ?? el.fill,
      stroke: mapColor(el.stroke) ?? el.stroke,
    };
  });
}

function perpendicularDistance(pt: Point, lineStart: Point, lineEnd: Point): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(pt.x - lineStart.x, pt.y - lineStart.y);
  const t = Math.max(0, Math.min(1, ((pt.x - lineStart.x) * dx + (pt.y - lineStart.y) * dy) / lenSq));
  return Math.hypot(pt.x - (lineStart.x + t * dx), pt.y - (lineStart.y + t * dy));
}

function rdpSimplifyPoints(points: Point[], epsilon: number): Point[] {
  if (points.length <= 2) return points;
  let maxDist = 0;
  let index = 0;
  const first = points[0];
  const last = points[points.length - 1];
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(points[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpSimplifyPoints(points.slice(0, index + 1), epsilon);
    const right = rdpSimplifyPoints(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

export function simplifyLayerVectorStrokes(
  layerId: string,
  elements: CanvasElement[],
  epsilon = 2.6
): CanvasElement[] {
  return elements.map((el) => {
    if (el.layerId !== layerId || !Array.isArray(el.points) || el.points.length < 4) return el;
    const simplified = rdpSimplifyPoints(el.points, epsilon);
    if (simplified.length >= el.points.length) return el;
    return {
      ...el,
      points: simplified,
      pointWidths: undefined,
    };
  });
}

export function convertLayerStrokesToDashed(
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  const out: CanvasElement[] = [];
  const now = Date.now();
  let seq = 0;
  for (const el of elements) {
    if (el.layerId !== layerId || !Array.isArray(el.points) || el.points.length < 4 || el.isEraser) {
      out.push(el);
      continue;
    }
    const pts = el.points;
    const chunk = 3;
    const gap = 2;
    for (let i = 0; i < pts.length - 1; i += chunk + gap) {
      const seg = pts.slice(i, Math.min(pts.length, i + chunk));
      if (seg.length < 2) continue;
      out.push({
        ...el,
        id: `dash-${now}-${seq++}`,
        points: seg,
        pointWidths: undefined,
      });
    }
  }
  return out;
}

export function duplicateLayerDoubleOutline(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  const layerEls = elements.filter((e) => e.layerId === layerId && !e.isEraser);
  if (layerEls.length === 0) return elements;
  const hasBitmap = layerEls.some((e) => e.type === 'bitmap' || e.type === 'fill' || e.type === 'erase-mask');
  if (hasBitmap) {
    const src = renderLayerToCanvas(width, height, layerId, elements);
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    if (!ctx) return elements;
    ctx.drawImage(src, -3, -3);
    ctx.globalAlpha = 0.72;
    ctx.drawImage(src, 4, 4);
    return [...elements.filter((e) => e.layerId !== layerId), makeBitmapElement(layerId, 'dbl', out)];
  }
  const now = Date.now();
  const extra: CanvasElement[] = layerEls.map((el, idx) => {
    const shifted = transformElementPoints(el, (x, y) => ({ x: x + 4, y: y + 4 }));
    return {
      ...shifted,
      id: `dbl-${now}-${idx}`,
      strokeWidth: Math.max(1, (el.strokeWidth || 4) * 0.55),
      opacity: Math.max(0.35, (el.opacity ?? 1) * 0.7),
      fill: 'transparent',
    };
  });
  return [...elements, ...extra];
}

export function closeOpenVectorPathsOnLayer(
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  return elements.map((el) => {
    if (el.layerId !== layerId || !Array.isArray(el.points) || el.points.length < 3 || el.isEraser) {
      return el;
    }
    const first = el.points[0];
    const last = el.points[el.points.length - 1];
    if (Math.hypot(last.x - first.x, last.y - first.y) <= 1.5) return el;
    return {
      ...el,
      points: [...el.points, { x: first.x, y: first.y }],
      pointWidths: el.pointWidths ? [...el.pointWidths, el.pointWidths[0] ?? el.strokeWidth ?? 4] : undefined,
    };
  });
}

function shiftHexColor(hex: string, fn: (r: number, g: number, b: number) => [number, number, number]): string {
  if (!hex || hex === 'transparent') return hex;
  const [r, g, b] = parseHexRgb(hex);
  const [nr, ng, nb] = fn(r, g, b);
  return rgbToHex(nr, ng, nb);
}

export function shiftLayerColorTemperature(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  mode: 'warm' | 'cool'
): CanvasElement[] {
  const layerEls = elements.filter((e) => e.layerId === layerId && !e.isEraser);
  const hasBitmap = layerEls.some((e) => e.type === 'bitmap' || e.type === 'fill');
  const mapRgb = (r: number, g: number, b: number): [number, number, number] =>
    mode === 'warm'
      ? [Math.min(255, r + 26), Math.min(255, g + 10), Math.max(0, b - 24)]
      : [Math.max(0, r - 24), Math.min(255, g + 8), Math.min(255, b + 28)];

  if (hasBitmap) {
    const src = renderLayerToCanvas(width, height, layerId, elements);
    const ctx = src.getContext('2d');
    if (ctx) {
      const img = ctx.getImageData(0, 0, width, height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 4) continue;
        const [nr, ng, nb] = mapRgb(d[i], d[i + 1], d[i + 2]);
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      }
      ctx.putImageData(img, 0, 0);
      return [...elements.filter((e) => e.layerId !== layerId), makeBitmapElement(layerId, mode, src)];
    }
  }
  return elements.map((el) => {
    if (el.layerId !== layerId || el.isEraser) return el;
    return {
      ...el,
      stroke: shiftHexColor(el.stroke, mapRgb),
      fill: shiftHexColor(el.fill, mapRgb),
    };
  });
}

export function adjustLayerColorVibrance(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  mode: 'saturate' | 'pastel'
): CanvasElement[] {
  const mapHex = (hex: string) => {
    if (!hex || hex === 'transparent') return hex;
    const [r, g, b] = parseHexRgb(hex);
    const [h, s, l] = rgbToHsl(r, g, b);
    if (mode === 'saturate') {
      return hslToHex(h, Math.min(100, s + 24), Math.max(12, Math.min(82, l)));
    }
    return hslToHex(h, Math.max(20, s * 0.65), Math.min(90, l + (90 - l) * 0.42));
  };

  const layerEls = elements.filter((e) => e.layerId === layerId && !e.isEraser);
  const hasBitmap = layerEls.some((e) => e.type === 'bitmap' || e.type === 'fill');
  if (hasBitmap) {
    const src = renderLayerToCanvas(width, height, layerId, elements);
    const ctx = src.getContext('2d');
    if (ctx) {
      const img = ctx.getImageData(0, 0, width, height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 4) continue;
        const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
        const nextHex =
          mode === 'saturate'
            ? hslToHex(h, Math.min(100, s + 24), Math.max(10, Math.min(85, l)))
            : hslToHex(h, Math.max(18, s * 0.65), Math.min(92, l + (92 - l) * 0.42));
        const [nr, ng, nb] = parseHexRgb(nextHex);
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      }
      ctx.putImageData(img, 0, 0);
      return [...elements.filter((e) => e.layerId !== layerId), makeBitmapElement(layerId, mode, src)];
    }
  }
  return elements.map((el) => {
    if (el.layerId !== layerId || el.isEraser) return el;
    return {
      ...el,
      stroke: mapHex(el.stroke),
      fill: mapHex(el.fill),
    };
  });
}

export function rotateLayerArt90(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[],
  direction: 'cw' | 'ccw'
): CanvasElement[] {
  const layerEls = elements.filter((e) => e.layerId === layerId);
  if (layerEls.length === 0) return elements;
  const hasBitmap = layerEls.some((e) => e.type === 'bitmap' || e.type === 'fill' || e.type === 'erase-mask');
  const bbox = getLayerBBox(elements, width, height, layerId);
  const cx = bbox ? bbox.cx : width / 2;
  const cy = bbox ? bbox.cy : height / 2;
  const sign = direction === 'cw' ? 1 : -1;

  if (hasBitmap) {
    const src = renderLayerToCanvas(width, height, layerId, elements);
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    if (!ctx) return elements;
    ctx.translate(cx, cy);
    ctx.rotate((sign * Math.PI) / 2);
    ctx.translate(-cx, -cy);
    ctx.drawImage(src, 0, 0);
    return [...elements.filter((e) => e.layerId !== layerId), makeBitmapElement(layerId, 'rot90', out)];
  }

  return elements.map((el) => {
    if (el.layerId !== layerId) return el;
    if (el.type === 'rect' && el.width !== undefined && el.height !== undefined) {
      const rcx = el.x + el.width / 2;
      const rcy = el.y + el.height / 2;
      const nx = cx - sign * (rcy - cy);
      const ny = cy + sign * (rcx - cx);
      return {
        ...el,
        x: nx - el.height / 2,
        y: ny - el.width / 2,
        width: el.height,
        height: el.width,
      };
    }
    return transformElementPoints(el, (x, y) => ({
      x: cx - sign * (y - cy),
      y: cy + sign * (x - cx),
    }));
  });
}

export function autoSplitLineAndColorSubLayers(
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  return elements.map((el) => {
    if (el.layerId !== layerId) return el;
    if (el.type === 'fill' || el.type === 'lasso-fill' || el.type === 'bitmap') {
      return { ...el, subLayer: 'color-art' };
    }
    if (el.fill && el.fill !== 'transparent' && (!el.stroke || el.stroke === 'transparent')) {
      return { ...el, subLayer: 'color-art' };
    }
    const [r, g, b] = parseHexRgb(el.stroke || '#0f172a');
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const isLine = lum < 0.48 || (el.strokeWidth || 4) <= 10;
    return { ...el, subLayer: isLine ? 'line-art' : 'color-art' };
  });
}

export function rasterizeLayerToBitmap(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): CanvasElement[] {
  const layerEls = elements.filter((e) => e.layerId === layerId);
  if (layerEls.length === 0) return elements;
  const rendered = renderLayerToCanvas(width, height, layerId, elements);
  return [...elements.filter((e) => e.layerId !== layerId), makeBitmapElement(layerId, 'rast', rendered)];
}

export function applyMicroJitterToLayer(
  layerId: string,
  elements: CanvasElement[],
  amplitude = 2.4
): CanvasElement[] {
  let seed = Date.now() % 10000;
  return elements.map((el, eIdx) => {
    if (el.layerId !== layerId || el.isEraser) return el;
    if (!Array.isArray(el.points) || el.points.length < 2) {
      return transformElementPoints(el, (x, y) => {
        seed = (seed * 16807) % 2147483647;
        const jx = ((seed % 100) / 50 - 1) * amplitude;
        const jy = (((seed >> 4) % 100) / 50 - 1) * amplitude;
        return { x: x + jx, y: y + jy };
      });
    }
    return {
      ...el,
      points: el.points.map((pt, pIdx) => ({
        x: pt.x + Math.sin(seed + eIdx * 7 + pIdx * 1.9) * amplitude,
        y: pt.y + Math.cos(seed + eIdx * 11 + pIdx * 2.3) * amplitude,
      })),
    };
  });
}

