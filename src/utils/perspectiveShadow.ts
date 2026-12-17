import { PerspectiveShadowConfig, PerspectiveShadowDirection } from '../types/animation';

export interface ContentBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  centerX: number;
  height: number;
  empty: boolean;
}

export interface PerspectiveShadowSpec {
  width: number;
  height: number;
  content: ContentBounds;
  anchorX: number;
  anchorY: number;
  skewPx: number;
  length: number;
  perspective: number;
  direction: PerspectiveShadowDirection;
  offsetX: number;
  offsetY: number;
  distanceFade: number;
  blur: number;
  opacity: number;
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function detectOpaqueContentBounds(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  alphaThreshold = 10
): ContentBounds {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (rgba[(row + x) * 4 + 3] > alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return {
      minX: 0,
      maxX: Math.max(0, w - 1),
      minY: 0,
      maxY: Math.max(0, h - 1),
      centerX: w * 0.5,
      height: Math.max(1, h),
      empty: true,
    };
  }

  return {
    minX,
    maxX,
    minY,
    maxY,
    centerX: (minX + maxX + 1) * 0.5,
    height: Math.max(4, maxY - minY + 1),
    empty: false,
  };
}

export function computeSkewPixels(
  angleDeg: number,
  contentHeight: number,
  length: number
): number {
  const clampedAngle = clamp(angleDeg, -78, 78);
  const rad = (clampedAngle * Math.PI) / 180;
  // Scale horizontal throw proportionally to character height and shadow length
  return Math.tan(rad) * contentHeight * Math.max(0.25, Math.min(1.6, length));
}

export function projectPointPerspectiveShadow(
  sx: number,
  sy: number,
  spec: PerspectiveShadowSpec
): { dx: number; dy: number; t: number; widthScale: number; fadeAlpha: number } {
  const { content, anchorX, anchorY, skewPx, length, perspective, direction, offsetX, offsetY, distanceFade } =
    spec;
  const distFromBase = anchorY - sy;
  const t = clamp(distFromBase / Math.max(1, content.height), 0, 1.4);
  const widthScale = Math.max(0.08, 1 + clamp(perspective, -0.85, 0.9) * t);
  const shiftX = t * skewPx + offsetX;
  const dx = anchorX + (sx - anchorX) * widthScale + shiftX;
  const dy =
    direction === 'front'
      ? anchorY + distFromBase * length + offsetY
      : anchorY - distFromBase * length + offsetY;
  const fadeAlpha = clamp(1 - clamp(distanceFade, 0, 1) * 0.82 * Math.pow(clamp(t, 0, 1.2), 1.15), 0.04, 1);
  return { dx, dy, t, widthScale, fadeAlpha };
}

export function computePerspectiveShadowExtent(
  srcWidth: number,
  srcHeight: number,
  cfg: PerspectiveShadowConfig
): { left: number; right: number; top: number; bottom: number } {
  const length = clamp(cfg.length, 0.12, 2.2);
  const perspective = clamp(cfg.perspective, -0.85, 0.9);
  const skewPx = computeSkewPixels(cfg.angle, srcHeight, length);
  const blurPad = Math.ceil(clamp(cfg.blur, 0, 48) * 1.4) + 8;

  const farScale = Math.max(0.08, 1 + perspective);
  const halfW = srcWidth * 0.5;
  const farHalfW = halfW * farScale;
  const maxWidthOverhang = Math.max(0, farHalfW - halfW);

  const farMinX = (cfg.offsetX || 0) + skewPx - maxWidthOverhang;
  const farMaxX = (cfg.offsetX || 0) + skewPx + maxWidthOverhang;
  const baseMinX = cfg.offsetX || 0;
  const baseMaxX = cfg.offsetX || 0;

  const left = Math.max(0, -Math.min(farMinX, baseMinX)) + blurPad;
  const right = Math.max(0, Math.max(farMaxX, baseMaxX)) + blurPad;

  const farYFromAnchor =
    cfg.direction === 'front'
      ? srcHeight * length + (cfg.offsetY || 0)
      : -srcHeight * length + (cfg.offsetY || 0);
  // Relative to src top (0) and src bottom (srcHeight)
  const topOverhang =
    cfg.direction === 'front'
      ? Math.max(0, -(srcHeight + (cfg.offsetY || 0)))
      : Math.max(0, -(srcHeight + farYFromAnchor));
  const bottomOverhang =
    cfg.direction === 'front'
      ? Math.max(0, farYFromAnchor)
      : Math.max(0, cfg.offsetY || 0);

  return {
    left: Math.ceil(left),
    right: Math.ceil(right),
    top: Math.ceil(topOverhang + blurPad),
    bottom: Math.ceil(bottomOverhang + blurPad),
  };
}

export function computeRequiredPaddingForPerspective(
  srcWidth: number,
  srcHeight: number,
  cfg?: PerspectiveShadowConfig | null,
  basePadding = 84
): number {
  if (!cfg?.enabled) return basePadding;
  const ext = computePerspectiveShadowExtent(srcWidth, srcHeight, cfg);
  const maxExt = Math.max(ext.left, ext.right, ext.top, ext.bottom);
  return Math.max(basePadding, Math.min(340, maxExt));
}

export function inverseSampleShadowRow(
  dy: number,
  spec: PerspectiveShadowSpec
): { sy: number; t: number; widthScale: number; shiftX: number; fadeAlpha: number } | null {
  const { content, anchorY, skewPx, length, perspective, direction, offsetX, offsetY, distanceFade } = spec;
  const safeLen = Math.max(0.08, length);
  const dyRel = direction === 'front' ? dy - (anchorY + offsetY) : anchorY + offsetY - dy;
  const distFromBase = dyRel / safeLen;
  const sy = anchorY - distFromBase;

  if (sy < content.minY - 1 || sy > content.maxY + 1) {
    return null;
  }

  const t = clamp(distFromBase / Math.max(1, content.height), 0, 1.4);
  const widthScale = Math.max(0.08, 1 + clamp(perspective, -0.85, 0.9) * t);
  const shiftX = t * skewPx + offsetX;
  const fadeAlpha = clamp(1 - clamp(distanceFade, 0, 1) * 0.82 * Math.pow(clamp(t, 0, 1.2), 1.15), 0.04, 1);
  return { sy, t, widthScale, shiftX, fadeAlpha };
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '#0f172a').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full || '0f172a', 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function boxBlurAlphaOnly(
  alpha: Float32Array,
  w: number,
  h: number,
  radius: number
): Float32Array {
  const r = Math.max(1, Math.min(28, Math.round(radius)));
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const diam = r * 2 + 1;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let dx = -r; dx <= r; dx++) {
      const cx = dx < 0 ? 0 : dx >= w ? w - 1 : dx;
      sum += alpha[row + cx];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / diam;
      const remX = x - r < 0 ? 0 : x - r;
      const addX = x + r + 1 >= w ? w - 1 : x + r + 1;
      sum += alpha[row + addX] - alpha[row + remX];
    }
  }

  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let dy = -r; dy <= r; dy++) {
      const cy = dy < 0 ? 0 : dy >= h ? h - 1 : dy;
      sum += tmp[cy * w + x];
    }
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum / diam;
      const remY = y - r < 0 ? 0 : y - r;
      const addY = y + r + 1 >= h ? h - 1 : y + r + 1;
      sum += tmp[addY * w + x] - tmp[remY * w + x];
    }
  }

  return dst;
}

export function renderPerspectiveShadowToOutput(
  sourceCanvas: HTMLCanvasElement,
  outputCtx: CanvasRenderingContext2D,
  drawPad: number,
  pw: number,
  ph: number,
  cfg: PerspectiveShadowConfig
): void {
  const sCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return;
  const sw = sourceCanvas.width;
  const sh = sourceCanvas.height;
  if (sw < 2 || sh < 2) return;

  const srcData = sCtx.getImageData(0, 0, sw, sh).data;
  const content = detectOpaqueContentBounds(srcData, sw, sh);
  if (content.empty) return;

  const length = clamp(cfg.length, 0.12, 2.2);
  const perspective = clamp(cfg.perspective, -0.85, 0.9);
  const skewPx = computeSkewPixels(cfg.angle, content.height, length);
  const distanceFade = clamp(cfg.distanceFade ?? 0.45, 0, 1);
  const blur = clamp(cfg.blur ?? 10, 0, 40);
  const opacity = clamp(cfg.opacity ?? 0.55, 0.05, 1);

  const spec: PerspectiveShadowSpec = {
    width: sw,
    height: sh,
    content,
    anchorX: content.centerX,
    anchorY: content.maxY,
    skewPx,
    length,
    perspective,
    direction: cfg.direction || 'back',
    offsetX: cfg.offsetX || 0,
    offsetY: cfg.offsetY || 0,
    distanceFade,
    blur,
    opacity,
  };

  // Compute tight output bounding box in padded output coordinates
  const corners = [
    projectPointPerspectiveShadow(content.minX, content.minY, spec),
    projectPointPerspectiveShadow(content.maxX, content.minY, spec),
    projectPointPerspectiveShadow(content.minX, content.maxY, spec),
    projectPointPerspectiveShadow(content.maxX, content.maxY, spec),
  ];

  const padMargin = Math.ceil(blur * 1.5) + 4;
  let outMinX = pw;
  let outMinY = ph;
  let outMaxX = 0;
  let outMaxY = 0;
  for (const c of corners) {
    const px = drawPad + c.dx;
    const py = drawPad + c.dy;
    if (px < outMinX) outMinX = px;
    if (px > outMaxX) outMaxX = px;
    if (py < outMinY) outMinY = py;
    if (py > outMaxY) outMaxY = py;
  }

  const rx0 = Math.max(0, Math.floor(outMinX - padMargin));
  const ry0 = Math.max(0, Math.floor(outMinY - padMargin));
  const rx1 = Math.min(pw - 1, Math.ceil(outMaxX + padMargin));
  const ry1 = Math.min(ph - 1, Math.ceil(outMaxY + padMargin));
  const rw = rx1 - rx0 + 1;
  const rh = ry1 - ry0 + 1;
  if (rw <= 1 || rh <= 1) return;

  const sharpAlpha = new Float32Array(rw * rh);
  const tMap = new Float32Array(rw * rh);

  for (let ly = 0; ly < rh; ly++) {
    const dySrc = ry0 + ly - drawPad;
    const rowInfo = inverseSampleShadowRow(dySrc, spec);
    if (!rowInfo) continue;

    const { sy, t, widthScale, shiftX, fadeAlpha } = rowInfo;
    const y0 = Math.floor(sy);
    const fy = sy - y0;
    const y1 = y0 + 1;
    const invWScale = 1 / widthScale;
    const rowOffset = ly * rw;

    for (let lx = 0; lx < rw; lx++) {
      const dxSrc = rx0 + lx - drawPad;
      const sx = spec.anchorX + (dxSrc - spec.anchorX - shiftX) * invWScale;
      if (sx < content.minX - 1 || sx > content.maxX + 1) continue;

      const x0 = Math.floor(sx);
      const fx = sx - x0;
      const x1 = x0 + 1;

      const a00 = x0 >= 0 && x0 < sw && y0 >= 0 && y0 < sh ? srcData[(y0 * sw + x0) * 4 + 3] : 0;
      const a10 = x1 >= 0 && x1 < sw && y0 >= 0 && y0 < sh ? srcData[(y0 * sw + x1) * 4 + 3] : 0;
      const a01 = x0 >= 0 && x0 < sw && y1 >= 0 && y1 < sh ? srcData[(y1 * sw + x0) * 4 + 3] : 0;
      const a11 = x1 >= 0 && x1 < sw && y1 >= 0 && y1 < sh ? srcData[(y1 * sw + x1) * 4 + 3] : 0;

      if ((a00 | a10 | a01 | a11) === 0) continue;

      const interpA =
        (a00 * (1 - fx) + a10 * fx) * (1 - fy) +
        (a01 * (1 - fx) + a11 * fx) * fy;
      if (interpA <= 0.5) continue;

      sharpAlpha[rowOffset + lx] = (interpA / 255) * fadeAlpha;
      tMap[rowOffset + lx] = clamp(t, 0, 1);
    }
  }

  let finalAlpha: Float32Array = sharpAlpha;
  if (blur >= 0.8) {
    const r1 = Math.max(1, Math.round(blur * 0.45));
    const r2 = Math.max(1, Math.round(blur * 0.55));
    const blurred = boxBlurAlphaOnly(boxBlurAlphaOnly(sharpAlpha, rw, rh, r1), rw, rh, r2);
    // Progressive blur: crisp contact shadow near feet (t ~ 0), softer diffusion further away (t -> 1)
    if (distanceFade > 0.05) {
      const mixed = new Float32Array(rw * rh);
      for (let i = 0; i < mixed.length; i++) {
        const wBlur = clamp(0.28 + 0.72 * tMap[i], 0.28, 1);
        mixed[i] = sharpAlpha[i] * (1 - wBlur) + blurred[i] * wBlur;
      }
      finalAlpha = mixed;
    } else {
      finalAlpha = blurred;
    }
  }

  const [sr, sg, sb] = parseHexRgb(cfg.color);
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = rw;
  shadowCanvas.height = rh;
  const shCtx = shadowCanvas.getContext('2d');
  if (!shCtx) return;

  const outImg = shCtx.createImageData(rw, rh);
  const d = outImg.data;
  for (let i = 0; i < finalAlpha.length; i++) {
    const a = finalAlpha[i];
    if (a <= 0.004) continue;
    const o = i * 4;
    d[o] = sr;
    d[o + 1] = sg;
    d[o + 2] = sb;
    d[o + 3] = Math.max(0, Math.min(255, Math.round(a * opacity * 255)));
  }
  shCtx.putImageData(outImg, 0, 0);

  outputCtx.save();
  outputCtx.drawImage(shadowCanvas, rx0, ry0);
  outputCtx.restore();
}
