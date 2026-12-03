import { LayerEffectsConfig, Project, SelectionState } from '../types/animation';
import { registerBitmapCanvas } from './canvasRenderer';
import { captureLayerArtwork } from './transformMesh';

export const EFFECT_PADDING = 72;

export interface EffectsSession {
  layerId: string;
  bounds: { x: number; y: number; width: number; height: number };
  paddedBounds: { x: number; y: number; width: number; height: number };
  sourceCanvas: HTMLCanvasElement;
  outputCanvas: HTMLCanvasElement;
  outputCtx: CanvasRenderingContext2D;
  hadSelection: boolean;
  selection: SelectionState | null;
  config: LayerEffectsConfig;
}

export function createDefaultEffectsConfig(): LayerEffectsConfig {
  return {
    outerGlow: {
      enabled: true,
      color: '#38bdf8',
      radius: 22,
      intensity: 0.95,
    },
    innerGlow: {
      enabled: false,
      color: '#f472b6',
      radius: 16,
      intensity: 0.85,
    },
    dropShadow: {
      enabled: false,
      color: '#0f172a',
      blur: 14,
      offsetX: 10,
      offsetY: 14,
      opacity: 0.55,
    },
    outline: {
      enabled: false,
      color: '#0f172a',
      width: 6,
    },
    chromatic: {
      enabled: false,
      shift: 8,
    },
    bloom: {
      enabled: false,
      radius: 14,
      intensity: 0.65,
    },
    blur: {
      enabled: false,
      radius: 6,
    },
    pixelate: {
      enabled: false,
      size: 8,
    },
  };
}

function makeTintedSilhouette(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function boxBlurRgba(imgData: ImageData, radius: number): ImageData {
  const r = Math.max(1, Math.min(28, Math.round(radius)));
  const w = imgData.width;
  const h = imgData.height;
  const src = imgData.data;
  const tmp = new Uint8ClampedArray(src.length);
  const dst = new Uint8ClampedArray(src.length);
  const diam = r * 2 + 1;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sa = 0;
    for (let dx = -r; dx <= r; dx++) {
      const cx = Math.max(0, Math.min(w - 1, dx));
      const o = (row + cx) * 4;
      sr += src[o];
      sg += src[o + 1];
      sb += src[o + 2];
      sa += src[o + 3];
    }
    for (let x = 0; x < w; x++) {
      const out = (row + x) * 4;
      tmp[out] = sr / diam;
      tmp[out + 1] = sg / diam;
      tmp[out + 2] = sb / diam;
      tmp[out + 3] = sa / diam;
      const remX = Math.max(0, x - r);
      const addX = Math.min(w - 1, x + r + 1);
      const oRem = (row + remX) * 4;
      const oAdd = (row + addX) * 4;
      sr += src[oAdd] - src[oRem];
      sg += src[oAdd + 1] - src[oRem + 1];
      sb += src[oAdd + 2] - src[oRem + 2];
      sa += src[oAdd + 3] - src[oRem + 3];
    }
  }

  for (let x = 0; x < w; x++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sa = 0;
    for (let dy = -r; dy <= r; dy++) {
      const cy = Math.max(0, Math.min(h - 1, dy));
      const o = (cy * w + x) * 4;
      sr += tmp[o];
      sg += tmp[o + 1];
      sb += tmp[o + 2];
      sa += tmp[o + 3];
    }
    for (let y = 0; y < h; y++) {
      const out = (y * w + x) * 4;
      dst[out] = sr / diam;
      dst[out + 1] = sg / diam;
      dst[out + 2] = sb / diam;
      dst[out + 3] = sa / diam;
      const remY = Math.max(0, y - r);
      const addY = Math.min(h - 1, y + r + 1);
      const oRem = (remY * w + x) * 4;
      const oAdd = (addY * w + x) * 4;
      sr += tmp[oAdd] - tmp[oRem];
      sg += tmp[oAdd + 1] - tmp[oRem + 1];
      sb += tmp[oAdd + 2] - tmp[oRem + 2];
      sa += tmp[oAdd + 3] - tmp[oRem + 3];
    }
  }

  return new ImageData(dst, w, h);
}

export function createEffectsSession(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  selection: SelectionState | null,
  initialConfig?: LayerEffectsConfig
): EffectsSession | null {
  const captured = captureLayerArtwork(project, frameIndex, preferredLayerId, selection);
  if (!captured) return null;

  const pad = EFFECT_PADDING;
  const pw = captured.bounds.width + pad * 2;
  const ph = captured.bounds.height + pad * 2;

  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = pw;
  outputCanvas.height = ph;
  const outputCtx = outputCanvas.getContext('2d');
  if (!outputCtx) return null;

  const session: EffectsSession = {
    layerId: captured.layerId,
    bounds: captured.bounds,
    paddedBounds: {
      x: captured.bounds.x - pad,
      y: captured.bounds.y - pad,
      width: pw,
      height: ph,
    },
    sourceCanvas: captured.canvas,
    outputCanvas,
    outputCtx,
    hadSelection: captured.hadSelection,
    selection,
    config: initialConfig
      ? JSON.parse(JSON.stringify(initialConfig))
      : createDefaultEffectsConfig(),
  };

  renderEffectsPreview(session);
  return session;
}

export function renderEffectsPreview(session: EffectsSession) {
  const { sourceCanvas, outputCanvas, outputCtx, config } = session;
  const pad = EFFECT_PADDING;
  const pw = outputCanvas.width;
  const ph = outputCanvas.height;

  // Step 1: Prepare base artwork (apply Pixelate and/or Blur if enabled)
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = sourceCanvas.width;
  baseCanvas.height = sourceCanvas.height;
  const baseCtx = baseCanvas.getContext('2d');
  if (!baseCtx) return;

  if (config.pixelate.enabled && config.pixelate.size > 1) {
    const pxSize = Math.max(2, Math.round(config.pixelate.size));
    const sw = Math.max(1, Math.round(sourceCanvas.width / pxSize));
    const sh = Math.max(1, Math.round(sourceCanvas.height / pxSize));
    const tiny = document.createElement('canvas');
    tiny.width = sw;
    tiny.height = sh;
    const tCtx = tiny.getContext('2d');
    if (tCtx) {
      tCtx.imageSmoothingEnabled = false;
      tCtx.drawImage(sourceCanvas, 0, 0, sw, sh);
      baseCtx.imageSmoothingEnabled = false;
      baseCtx.drawImage(tiny, 0, 0, baseCanvas.width, baseCanvas.height);
    }
  } else {
    baseCtx.drawImage(sourceCanvas, 0, 0);
  }

  // Chromatic Aberration (RGB Split)
  if (config.chromatic.enabled && config.chromatic.shift > 0) {
    const shift = Math.round(config.chromatic.shift);
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const orig = baseCtx.getImageData(0, 0, w, h);
    const outImg = baseCtx.createImageData(w, h);
    const s = orig.data;
    const d = outImg.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const rx = Math.max(0, Math.min(w - 1, x - shift));
        const bx = Math.max(0, Math.min(w - 1, x + shift));
        const rIdx = (y * w + rx) * 4;
        const bIdx = (y * w + bx) * 4;
        d[idx] = s[rIdx];
        d[idx + 1] = s[idx + 1];
        d[idx + 2] = s[bIdx + 2];
        d[idx + 3] = Math.max(s[idx + 3], s[rIdx + 3] * 0.72, s[bIdx + 3] * 0.72);
      }
    }
    baseCtx.putImageData(outImg, 0, 0);
  }

  // Clear padded output
  outputCtx.clearRect(0, 0, pw, ph);

  // Layer order: Drop Shadow -> Outer Glow -> Outline -> Base Artwork (+ Blur) -> Inner Glow -> Bloom
  // 2. Drop Shadow
  if (config.dropShadow.enabled) {
    const sil = makeTintedSilhouette(baseCanvas, config.dropShadow.color);
    outputCtx.save();
    outputCtx.globalAlpha = Math.max(0.05, Math.min(1, config.dropShadow.opacity));
    outputCtx.shadowColor = config.dropShadow.color;
    outputCtx.shadowBlur = config.dropShadow.blur;
    outputCtx.shadowOffsetX = config.dropShadow.offsetX;
    outputCtx.shadowOffsetY = config.dropShadow.offsetY;
    outputCtx.drawImage(sil, pad, pad);
    outputCtx.restore();
  }

  // 3. Outer Glow
  if (config.outerGlow.enabled) {
    const sil = makeTintedSilhouette(baseCanvas, config.outerGlow.color);
    const passes = config.outerGlow.intensity > 0.85 ? 2 : 1;
    for (let p = 0; p < passes; p++) {
      outputCtx.save();
      outputCtx.globalAlpha = Math.min(1, config.outerGlow.intensity / passes);
      outputCtx.shadowColor = config.outerGlow.color;
      outputCtx.shadowBlur = Math.max(2, config.outerGlow.radius);
      outputCtx.shadowOffsetX = 0;
      outputCtx.shadowOffsetY = 0;
      outputCtx.drawImage(sil, pad, pad);
      outputCtx.restore();
    }
  }

  // 4. Sticker Outline (Contorno)
  if (config.outline.enabled && config.outline.width > 0) {
    const sil = makeTintedSilhouette(baseCanvas, config.outline.color);
    const w = config.outline.width;
    const rings = w > 10 ? [w * 0.5, w] : [w];
    const steps = 20;
    outputCtx.save();
    for (const rad of rings) {
      for (let i = 0; i < steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        outputCtx.drawImage(
          sil,
          pad + Math.cos(ang) * rad,
          pad + Math.sin(ang) * rad
        );
      }
    }
    outputCtx.restore();
  }

  // 5. Base Artwork (plus Inner Glow and optional Gaussian/Box Blur)
  const artWorkLayer = document.createElement('canvas');
  artWorkLayer.width = pw;
  artWorkLayer.height = ph;
  const artCtx = artWorkLayer.getContext('2d');
  if (artCtx) {
    artCtx.drawImage(baseCanvas, pad, pad);

    // Inner Glow (strictly inside alpha silhouette)
    if (config.innerGlow.enabled) {
      const invCanvas = document.createElement('canvas');
      invCanvas.width = pw;
      invCanvas.height = ph;
      const invCtx = invCanvas.getContext('2d');

      const innerCanvas = document.createElement('canvas');
      innerCanvas.width = pw;
      innerCanvas.height = ph;
      const innerCtx = innerCanvas.getContext('2d');

      if (invCtx && innerCtx) {
        // Fill inverted exterior with glow color, cut out interior silhouette
        invCtx.fillStyle = config.innerGlow.color;
        invCtx.fillRect(0, 0, pw, ph);
        invCtx.globalCompositeOperation = 'destination-out';
        invCtx.drawImage(baseCanvas, pad, pad);

        // Cast inward shadow from the inverted exterior border
        const passes = config.innerGlow.intensity > 0.75 ? 2 : 1;
        for (let p = 0; p < passes; p++) {
          innerCtx.save();
          innerCtx.shadowColor = config.innerGlow.color;
          innerCtx.shadowBlur = Math.max(2, config.innerGlow.radius);
          innerCtx.shadowOffsetX = 0;
          innerCtx.shadowOffsetY = 0;
          innerCtx.drawImage(invCanvas, 0, 0);
          innerCtx.restore();
        }

        // Clip strictly to the interior silhouette
        innerCtx.globalCompositeOperation = 'destination-in';
        innerCtx.drawImage(baseCanvas, pad, pad);

        artCtx.save();
        artCtx.globalAlpha = Math.min(1, config.innerGlow.intensity);
        artCtx.drawImage(innerCanvas, 0, 0);
        artCtx.restore();
      }
    }

    // Soft Blur on artwork layer
    if (config.blur.enabled && config.blur.radius > 0) {
      const img = artCtx.getImageData(0, 0, pw, ph);
      const blurred = boxBlurRgba(boxBlurRgba(img, config.blur.radius), config.blur.radius);
      artCtx.putImageData(blurred, 0, 0);
    }

    outputCtx.drawImage(artWorkLayer, 0, 0);
  }

  // 6. Bloom / Neón Luminance
  if (config.bloom.enabled && config.bloom.intensity > 0) {
    const bloomCanvas = document.createElement('canvas');
    bloomCanvas.width = pw;
    bloomCanvas.height = ph;
    const bCtx = bloomCanvas.getContext('2d');
    if (bCtx) {
      bCtx.drawImage(baseCanvas, pad, pad);
      const bImg = bCtx.getImageData(0, 0, pw, ph);
      const blurred = boxBlurRgba(
        boxBlurRgba(bImg, Math.max(2, config.bloom.radius)),
        Math.max(2, config.bloom.radius)
      );
      bCtx.putImageData(blurred, 0, 0);

      outputCtx.save();
      outputCtx.globalCompositeOperation = 'lighter';
      outputCtx.globalAlpha = Math.min(1, config.bloom.intensity);
      outputCtx.drawImage(bloomCanvas, 0, 0);
      outputCtx.restore();
    }
  }
}

export function bakeEffectsSession(session: EffectsSession): {
  dataUrl: string;
  canvas: HTMLCanvasElement;
  paddedBounds: { x: number; y: number; width: number; height: number };
} {
  const { outputCanvas, paddedBounds } = session;
  const copy = document.createElement('canvas');
  copy.width = outputCanvas.width;
  copy.height = outputCanvas.height;
  const ctx = copy.getContext('2d');
  if (ctx) {
    ctx.drawImage(outputCanvas, 0, 0);
  }
  const dataUrl = copy.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, copy);
  return { dataUrl, canvas: copy, paddedBounds };
}

export function applyEffectsToFrame(
  project: Project,
  frameIndex: number,
  layerId: string,
  selection: SelectionState | null,
  config: LayerEffectsConfig
): {
  dataUrl: string;
  canvas: HTMLCanvasElement;
  paddedBounds: { x: number; y: number; width: number; height: number };
  layerId: string;
  hadSelection: boolean;
  selection: SelectionState | null;
} | null {
  const session = createEffectsSession(project, frameIndex, layerId, selection, config);
  if (!session) return null;
  const { dataUrl, canvas, paddedBounds } = bakeEffectsSession(session);
  return {
    dataUrl,
    canvas,
    paddedBounds,
    layerId: session.layerId,
    hadSelection: session.hadSelection,
    selection: session.selection,
  };
}
