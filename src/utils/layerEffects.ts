import { LayerEffectsConfig, Project, SelectionState } from '../types/animation';
import { registerBitmapCanvas } from './canvasRenderer';
import { captureLayerArtwork } from './transformMesh';

export const EFFECT_PADDING = 84;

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
    electricAura: {
      enabled: false,
      color: '#38bdf8',
      magnitude: 26,
      distortion: 1.0,
      light: 1.15,
      density: 20,
      thickness: 2.2,
      seed: 1,
    },
    fireAura: {
      enabled: false,
      color: '#f97316',
      innerColor: '#fde047',
      height: 32,
      turbulence: 1.0,
      intensity: 1.1,
      density: 24,
      seed: 1,
    },
    halftone: {
      enabled: false,
      dotSize: 6,
      angle: 30,
      contrast: 1.2,
      color: '#0f172a',
      mix: 0.85,
    },
    posterize: {
      enabled: false,
      levels: 4,
      saturation: 1.2,
      contrast: 1.15,
    },
    duotone: {
      enabled: false,
      shadowColor: '#1e1b4b',
      highlightColor: '#38bdf8',
      intensity: 0.9,
    },
    glitchScan: {
      enabled: false,
      intensity: 0.9,
      sliceHeight: 12,
      rgbSplit: 8,
      scanlines: 0.35,
      seed: 1,
    },
    motionBlur: {
      enabled: false,
      angle: 0,
      distance: 22,
      samples: 10,
    },
    radialSpeed: {
      enabled: false,
      intensity: 0.8,
      radius: 26,
      centerX: 0.5,
      centerY: 0.5,
    },
    bevelEmboss: {
      enabled: false,
      depth: 6,
      angle: 135,
      highlightOpacity: 0.75,
      shadowOpacity: 0.65,
    },
    sketchContour: {
      enabled: false,
      threshold: 45,
      edgeStrength: 1.2,
      inkColor: '#0f172a',
      paperBlend: 0.75,
    },
    crtRetro: {
      enabled: false,
      scanlineOpacity: 0.45,
      phosphorGlow: 0.7,
      vhsNoise: 0.25,
      seed: 1,
    },
    starSparkle: {
      enabled: false,
      count: 14,
      size: 18,
      brightness: 1.1,
      color: '#fef08a',
      seed: 1,
    },
    vortexSwirl: {
      enabled: false,
      angle: 90,
      radius: 0.85,
      centerX: 0.5,
      centerY: 0.5,
    },
    waveDistort: {
      enabled: false,
      amplitude: 10,
      frequency: 4,
      phase: 0,
      axis: 'horizontal',
    },
    heatWave: {
      enabled: false,
      intensity: 12,
      frequency: 4,
      turbulence: 0.5,
      seed: 1,
    },
    frostedGlass: {
      enabled: false,
      amount: 8,
      scale: 2,
      seed: 1,
    },
    gradientOverlay: {
      enabled: false,
      startColor: '#f43f5e',
      endColor: '#38bdf8',
      angle: 45,
      opacity: 0.55,
      blendMode: 'overlay',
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

function mulberry32(seed: number): () => number {
  let a = (Math.floor(seed) || 1) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ContourPt {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

function extractSilhouetteContour(src: HTMLCanvasElement): ContourPt[] {
  const w = src.width;
  const h = src.height;
  const ctx = src.getContext('2d');
  if (!ctx || w < 3 || h < 3) return [];
  const data = ctx.getImageData(0, 0, w, h).data;
  const alphaAt = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return data[(y * w + x) * 4 + 3];
  };

  const raw: ContourPt[] = [];
  const step = w * h > 360000 ? 2 : 1;

  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (alphaAt(x, y) <= 28) continue;
      const aL = alphaAt(x - step, y);
      const aR = alphaAt(x + step, y);
      const aU = alphaAt(x, y - step);
      const aD = alphaAt(x, y + step);
      if (aL <= 28 || aR <= 28 || aU <= 28 || aD <= 28) {
        let nx = 0;
        let ny = 0;
        for (let oy = -2; oy <= 2; oy++) {
          for (let ox = -2; ox <= 2; ox++) {
            if (ox === 0 && oy === 0) continue;
            const inv = (255 - alphaAt(x + ox * step, y + oy * step)) / 255;
            nx += ox * inv;
            ny += oy * inv;
          }
        }
        const nLen = Math.hypot(nx, ny) || 1;
        raw.push({ x, y, nx: nx / nLen, ny: ny / nLen });
      }
    }
  }

  if (raw.length <= 220) return raw;
  const stride = Math.max(1, Math.floor(raw.length / 220));
  const sampled: ContourPt[] = [];
  for (let i = 0; i < raw.length; i += stride) {
    sampled.push(raw[i]);
  }
  return sampled;
}

function subdivideLightningSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  disp: number,
  depth: number,
  rand: () => number,
  out: { x: number; y: number }[]
) {
  if (depth <= 0) {
    out.push({ x: x2, y: y2 });
    return;
  }
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  const offset = (rand() - 0.5) * 2 * disp;
  const nx = mx + px * offset;
  const ny = my + py * offset;
  subdivideLightningSegment(x1, y1, nx, ny, disp * 0.54, depth - 1, rand, out);
  subdivideLightningSegment(nx, ny, x2, y2, disp * 0.54, depth - 1, rand, out);
}

function buildElectricBolts(
  contour: ContourPt[],
  pad: number,
  cfg: LayerEffectsConfig['electricAura']
): { x: number; y: number }[][] {
  if (contour.length < 4) return [];
  const rand = mulberry32(cfg.seed * 7919 + 13);
  const bolts: { x: number; y: number }[][] = [];
  const mag = Math.max(4, cfg.magnitude);
  const distScale = Math.max(0.1, cfg.distortion);
  const count = Math.max(4, Math.round(cfg.density));

  // 1) Tangential crackling arcs hugging & jumping along the character border
  for (let i = 0; i < count; i++) {
    const idxA = Math.floor(rand() * contour.length);
    const pA = contour[idxA];

    // Find nearby contour point within arc range
    let bestB: ContourPt | null = null;
    const minDist = Math.max(14, mag * 0.7);
    const maxDist = Math.max(42, mag * 3.2);
    for (let attempt = 0; attempt < 12; attempt++) {
      const cand = contour[Math.floor(rand() * contour.length)];
      const d = Math.hypot(cand.x - pA.x, cand.y - pA.y);
      if (d >= minDist && d <= maxDist) {
        bestB = cand;
        break;
      }
    }
    if (!bestB) continue;

    const avgNx = pA.nx + bestB.nx;
    const avgNy = pA.ny + bestB.ny;
    const nLen = Math.hypot(avgNx, avgNy) || 1;
    const lift = mag * (0.28 + 0.65 * rand());
    const startX = pad + pA.x + pA.nx * (mag * 0.14);
    const startY = pad + pA.y + pA.ny * (mag * 0.14);
    const endX = pad + bestB.x + bestB.nx * (mag * 0.14);
    const endY = pad + bestB.y + bestB.ny * (mag * 0.14);
    const midX = (startX + endX) / 2 + (avgNx / nLen) * lift;
    const midY = (startY + endY) / 2 + (avgNy / nLen) * lift;

    const disp = mag * 0.34 * distScale;
    const poly: { x: number; y: number }[] = [{ x: startX, y: startY }];
    subdivideLightningSegment(startX, startY, midX, midY, disp, 3, rand, poly);
    subdivideLightningSegment(midX, midY, endX, endY, disp, 3, rand, poly);
    bolts.push(poly);
  }

  // 2) Outward discharge tendrils / energy spikes with branches
  const tendrilCount = Math.max(3, Math.round(count * 0.8));
  for (let i = 0; i < tendrilCount; i++) {
    const p = contour[Math.floor(rand() * contour.length)];
    const baseAng = Math.atan2(p.ny, p.nx);
    const jitterAng = baseAng + (rand() - 0.5) * 0.75 * distScale;
    const reach = mag * (0.55 + 0.95 * rand());
    const sx = pad + p.x + p.nx * 2;
    const sy = pad + p.y + p.ny * 2;
    const ex = sx + Math.cos(jitterAng) * reach;
    const ey = sy + Math.sin(jitterAng) * reach;

    const disp = mag * 0.3 * distScale;
    const poly: { x: number; y: number }[] = [{ x: sx, y: sy }];
    subdivideLightningSegment(sx, sy, ex, ey, disp, 3, rand, poly);
    bolts.push(poly);

    // Optional small fork branch from midpoint
    if (rand() < 0.65 && poly.length > 3) {
      const forkOrigin = poly[Math.floor(poly.length * (0.35 + rand() * 0.35))];
      const forkAng = jitterAng + (rand() > 0.5 ? 1 : -1) * (0.45 + rand() * 0.45);
      const forkLen = reach * (0.35 + rand() * 0.3);
      const fx = forkOrigin.x + Math.cos(forkAng) * forkLen;
      const fy = forkOrigin.y + Math.sin(forkAng) * forkLen;
      const forkPoly: { x: number; y: number }[] = [{ x: forkOrigin.x, y: forkOrigin.y }];
      subdivideLightningSegment(forkOrigin.x, forkOrigin.y, fx, fy, disp * 0.65, 2, rand, forkPoly);
      bolts.push(forkPoly);
    }
  }

  return bolts;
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

  // Spatial distortions on baseCanvas (Wave, Vortex, Frosted Glass, Glitch Scan)
  const applyPixelRemap = (
    remapFn: (x: number, y: number, w: number, h: number) => [number, number]
  ) => {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const srcImg = baseCtx.getImageData(0, 0, w, h);
    const dstImg = baseCtx.createImageData(w, h);
    const s = srcImg.data;
    const d = dstImg.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const [sxRaw, syRaw] = remapFn(x, y, w, h);
        const sx = Math.round(sxRaw);
        const sy = Math.round(syRaw);
        const outIdx = (y * w + x) * 4;
        if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
          const inIdx = (sy * w + sx) * 4;
          d[outIdx] = s[inIdx];
          d[outIdx + 1] = s[inIdx + 1];
          d[outIdx + 2] = s[inIdx + 2];
          d[outIdx + 3] = s[inIdx + 3];
        }
      }
    }
    baseCtx.putImageData(dstImg, 0, 0);
  };

  if (config.waveDistort?.enabled && config.waveDistort.amplitude > 0) {
    const amp = config.waveDistort.amplitude;
    const freq = Math.max(0.5, config.waveDistort.frequency);
    const phase = (config.waveDistort.phase * Math.PI) / 180;
    const axis = config.waveDistort.axis;
    applyPixelRemap((x, y, w, h) => {
      const nx = x / Math.max(1, w);
      const ny = y / Math.max(1, h);
      const ox =
        axis === 'horizontal' || axis === 'both'
          ? Math.sin(ny * Math.PI * 2 * freq + phase) * amp
          : 0;
      const oy =
        axis === 'vertical' || axis === 'both'
          ? Math.cos(nx * Math.PI * 2 * freq + phase) * amp
          : 0;
      return [x + ox, y + oy];
    });
  }

  if (config.heatWave?.enabled && config.heatWave.intensity > 0) {
    const intensity = config.heatWave.intensity;
    const freq = Math.max(0.5, config.heatWave.frequency);
    const turb = config.heatWave.turbulence;
    const seed = config.heatWave.seed || 1;
    applyPixelRemap((x, y, w, h) => {
      const nx = x / Math.max(1, w);
      const ny = y / Math.max(1, h);
      const riseFactor = Math.pow(1 - ny, 0.75) * intensity;
      const sh1 = Math.sin(ny * freq * 14 + nx * 6 + seed);
      const sh2 = Math.cos(nx * freq * 10 - ny * 8 + seed * 1.3);
      const turbX = turb * Math.sin(nx * 20 + ny * 20 + seed * 2);
      const turbY = turb * Math.cos(nx * 18 - ny * 22 + seed * 2.5);
      const ox = (sh1 * 1.2 + turbX * 2) * riseFactor * 0.5;
      const oy = (sh2 * 1.5 + turbY * 2) * riseFactor * 0.8;
      return [x + ox, y + oy];
    });
  }

  if (config.vortexSwirl?.enabled && Math.abs(config.vortexSwirl.angle) > 0.5) {
    const maxAng = (config.vortexSwirl.angle * Math.PI) / 180;
    const radRatio = Math.max(0.15, config.vortexSwirl.radius);
    const cxRatio = config.vortexSwirl.centerX;
    const cyRatio = config.vortexSwirl.centerY;
    applyPixelRemap((x, y, w, h) => {
      const cx = w * cxRatio;
      const cy = h * cyRatio;
      const maxR = Math.max(12, Math.hypot(w, h) * 0.5 * radRatio);
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist >= maxR) return [x, y];
      const factor = Math.pow(1 - dist / maxR, 1.5);
      const theta = factor * maxAng;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      return [cx + dx * cosT - dy * sinT, cy + dx * sinT + dy * cosT];
    });
  }

  if (config.frostedGlass?.enabled && config.frostedGlass.amount > 0) {
    const amt = config.frostedGlass.amount;
    const scale = Math.max(1, Math.round(config.frostedGlass.scale));
    const rand = mulberry32(config.frostedGlass.seed * 6133 + 19);
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const srcImg = baseCtx.getImageData(0, 0, w, h);
    const dstImg = baseCtx.createImageData(w, h);
    const s = srcImg.data;
    const d = dstImg.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const bx = Math.floor(x / scale);
        const by = Math.floor(y / scale);
        const r1 = (Math.sin(bx * 12.9898 + by * 78.233 + config.frostedGlass.seed) * 43758.5453) % 1;
        const r2 = (Math.cos(bx * 39.346 + by * 11.135 + config.frostedGlass.seed) * 24634.6345) % 1;
        const sx = Math.max(0, Math.min(w - 1, Math.round(x + (r1 - 0.5) * 2 * amt)));
        const sy = Math.max(0, Math.min(h - 1, Math.round(y + (r2 - 0.5) * 2 * amt)));
        const outIdx = (y * w + x) * 4;
        const inIdx = (sy * w + sx) * 4;
        d[outIdx] = s[inIdx];
        d[outIdx + 1] = s[inIdx + 1];
        d[outIdx + 2] = s[inIdx + 2];
        d[outIdx + 3] = s[inIdx + 3];
      }
    }
    void rand;
    baseCtx.putImageData(dstImg, 0, 0);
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

  // Glitch Digital / Scanlines
  if (config.glitchScan?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const rand = mulberry32(config.glitchScan.seed * 4999 + 5);
    const orig = baseCtx.getImageData(0, 0, w, h);
    const outImg = baseCtx.createImageData(w, h);
    const s = orig.data;
    const d = outImg.data;
    const sliceH = Math.max(2, Math.round(config.glitchScan.sliceHeight));
    const maxShift = Math.round(28 * config.glitchScan.intensity);
    const rgbSplit = Math.round(config.glitchScan.rgbSplit);
    const scanOpacity = Math.max(0, Math.min(0.85, config.glitchScan.scanlines));

    const sliceShifts: number[] = [];
    for (let sy = 0; sy < h; sy += sliceH) {
      const trigger = rand() < 0.38 * Math.min(1.5, config.glitchScan.intensity + 0.2);
      sliceShifts.push(trigger ? Math.round((rand() - 0.5) * 2 * maxShift) : 0);
    }

    for (let y = 0; y < h; y++) {
      const shiftX = sliceShifts[Math.floor(y / sliceH)] || 0;
      const scanDim = y % 3 === 0 ? 1 - scanOpacity : 1;
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const rx = Math.max(0, Math.min(w - 1, x + shiftX - rgbSplit));
        const gx = Math.max(0, Math.min(w - 1, x + shiftX));
        const bx = Math.max(0, Math.min(w - 1, x + shiftX + rgbSplit));
        const rIdx = (y * w + rx) * 4;
        const gIdx = (y * w + gx) * 4;
        const bIdx = (y * w + bx) * 4;
        d[idx] = Math.round(s[rIdx] * scanDim);
        d[idx + 1] = Math.round(s[gIdx + 1] * scanDim);
        d[idx + 2] = Math.round(s[bIdx + 2] * scanDim);
        d[idx + 3] = Math.max(s[gIdx + 3], s[rIdx + 3] * 0.65, s[bIdx + 3] * 0.65);
      }
    }
    baseCtx.putImageData(outImg, 0, 0);
  }

  // Posterize / Cel-Shade
  if (config.posterize?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const lv = Math.max(2, Math.round(config.posterize.levels));
    const sat = config.posterize.saturation;
    const con = config.posterize.contrast;
    const stepVal = 255 / (lv - 1);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      let r = (d[i] - 128) * con + 128;
      let g = (d[i + 1] - 128) * con + 128;
      let b = (d[i + 2] - 128) * con + 128;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * sat;
      g = lum + (g - lum) * sat;
      b = lum + (b - lum) * sat;
      d[i] = Math.max(0, Math.min(255, Math.round(Math.round(Math.max(0, Math.min(255, r)) / stepVal) * stepVal)));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(Math.round(Math.max(0, Math.min(255, g)) / stepVal) * stepVal)));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(Math.round(Math.max(0, Math.min(255, b)) / stepVal) * stepVal)));
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Duotone
  if (config.duotone?.enabled) {
    const hexToRgb = (hex: string): [number, number, number] => {
      const clean = hex.replace('#', '');
      const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
      const n = parseInt(full, 16) || 0;
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const [sr, sg, sb] = hexToRgb(config.duotone.shadowColor);
    const [hr, hg, hb] = hexToRgb(config.duotone.highlightColor);
    const mix = Math.max(0, Math.min(1, config.duotone.intensity));
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      const tr = sr + (hr - sr) * lum;
      const tg = sg + (hg - sg) * lum;
      const tb = sb + (hb - sb) * lum;
      d[i] = Math.round(d[i] * (1 - mix) + tr * mix);
      d[i + 1] = Math.round(d[i + 1] * (1 - mix) + tg * mix);
      d[i + 2] = Math.round(d[i + 2] * (1 - mix) + tb * mix);
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Halftone Comic / Manga
  if (config.halftone?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const dotSize = Math.max(3, config.halftone.dotSize);
    const ang = (config.halftone.angle * Math.PI) / 180;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const contrast = config.halftone.contrast;
    const mix = Math.max(0, Math.min(1, config.halftone.mix));
    const clean = config.halftone.color.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const num = parseInt(full, 16) || 0;
    const cr = (num >> 16) & 255;
    const cg = (num >> 8) & 255;
    const cb = num & 255;

    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (d[idx + 3] === 0) continue;
        const lum = (0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]) / 255;
        const adjLum = Math.max(0, Math.min(1, (lum - 0.5) * contrast + 0.5));
        const rx = x * cosA + y * sinA;
        const ry = -x * sinA + y * cosA;
        const gx = ((rx % dotSize) + dotSize) % dotSize / dotSize - 0.5;
        const gy = ((ry % dotSize) + dotSize) % dotSize / dotSize - 0.5;
        const dist = Math.hypot(gx, gy);
        const radius = Math.sqrt(1 - adjLum) * 0.56;
        if (dist <= radius) {
          d[idx] = Math.round(d[idx] * (1 - mix) + cr * mix);
          d[idx + 1] = Math.round(d[idx + 1] * (1 - mix) + cg * mix);
          d[idx + 2] = Math.round(d[idx + 2] * (1 - mix) + cb * mix);
        } else {
          d[idx] = Math.round(d[idx] * (1 - mix * 0.5) + 255 * (mix * 0.5));
          d[idx + 1] = Math.round(d[idx + 1] * (1 - mix * 0.5) + 255 * (mix * 0.5));
          d[idx + 2] = Math.round(d[idx + 2] * (1 - mix * 0.5) + 255 * (mix * 0.5));
        }
      }
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Sketch / Ink Contour (Sobel Edge Detection)
  if (config.sketchContour?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const orig = baseCtx.getImageData(0, 0, w, h);
    const outImg = baseCtx.createImageData(w, h);
    const s = orig.data;
    const d = outImg.data;
    const thresh = config.sketchContour.threshold;
    const strength = config.sketchContour.edgeStrength;
    const blend = Math.max(0, Math.min(1, config.sketchContour.paperBlend));
    const clean = config.sketchContour.inkColor.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const num = parseInt(full, 16) || 0;
    const ir = (num >> 16) & 255;
    const ig = (num >> 8) & 255;
    const ib = num & 255;

    const lumAt = (px: number, py: number) => {
      const cx = Math.max(0, Math.min(w - 1, px));
      const cy = Math.max(0, Math.min(h - 1, py));
      const o = (cy * w + cx) * 4;
      if (s[o + 3] < 20) return 255;
      return 0.299 * s[o] + 0.587 * s[o + 1] + 0.114 * s[o + 2];
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (s[idx + 3] === 0) continue;
        const gx =
          -lumAt(x - 1, y - 1) - 2 * lumAt(x - 1, y) - lumAt(x - 1, y + 1) +
          lumAt(x + 1, y - 1) + 2 * lumAt(x + 1, y) + lumAt(x + 1, y + 1);
        const gy =
          -lumAt(x - 1, y - 1) - 2 * lumAt(x, y - 1) - lumAt(x + 1, y - 1) +
          lumAt(x - 1, y + 1) + 2 * lumAt(x, y + 1) + lumAt(x + 1, y + 1);
        const mag = Math.hypot(gx, gy) * strength;
        const inkAmt = mag > thresh ? Math.min(1, (mag - thresh) / 90) : 0;
        const baseR = s[idx] * (1 - blend) + 250 * blend;
        const baseG = s[idx + 1] * (1 - blend) + 248 * blend;
        const baseB = s[idx + 2] * (1 - blend) + 242 * blend;
        d[idx] = Math.round(baseR * (1 - inkAmt) + ir * inkAmt);
        d[idx + 1] = Math.round(baseG * (1 - inkAmt) + ig * inkAmt);
        d[idx + 2] = Math.round(baseB * (1 - inkAmt) + ib * inkAmt);
        d[idx + 3] = s[idx + 3];
      }
    }
    baseCtx.putImageData(outImg, 0, 0);
  }

  // CRT Retro / VHS
  if (config.crtRetro?.enabled) {
    const w = baseCanvas.width;
    const h = baseCanvas.height;
    const img = baseCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const scanOp = Math.max(0, Math.min(0.9, config.crtRetro.scanlineOpacity));
    const glow = Math.max(0, config.crtRetro.phosphorGlow);
    const noise = Math.max(0, config.crtRetro.vhsNoise);
    const rand = mulberry32(config.crtRetro.seed * 8191 + 29);

    for (let y = 0; y < h; y++) {
      const scanMul = y % 2 === 0 ? 1 - scanOp : 1 + glow * 0.14;
      const rowNoise = (rand() - 0.5) * 60 * noise;
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (d[idx + 3] === 0) continue;
        const sub = x % 3;
        const rBoost = sub === 0 ? 1 + glow * 0.25 : 1 - glow * 0.08;
        const gBoost = sub === 1 ? 1 + glow * 0.25 : 1 - glow * 0.08;
        const bBoost = sub === 2 ? 1 + glow * 0.25 : 1 - glow * 0.08;
        d[idx] = Math.max(0, Math.min(255, Math.round(d[idx] * scanMul * rBoost + rowNoise)));
        d[idx + 1] = Math.max(0, Math.min(255, Math.round(d[idx + 1] * scanMul * gBoost + rowNoise)));
        d[idx + 2] = Math.max(0, Math.min(255, Math.round(d[idx + 2] * scanMul * bBoost + rowNoise)));
      }
    }
    baseCtx.putImageData(img, 0, 0);
  }

  // Clear padded output
  outputCtx.clearRect(0, 0, pw, ph);

  const electricCfg = config.electricAura;
  const fireCfg = config.fireAura;
  const sparkleCfg = config.starSparkle;
  const needsContour =
    Boolean(electricCfg?.enabled) || Boolean(fireCfg?.enabled) || Boolean(sparkleCfg?.enabled);
  const electricContour = needsContour ? extractSilhouetteContour(baseCanvas) : [];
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

  // 2.5 Electric Aura Distorted Plasma Halo (Behind character)
  if (electricCfg?.enabled) {
    const randHalo = mulberry32(electricCfg.seed * 3571 + 7);
    const sil = makeTintedSilhouette(baseCanvas, electricCfg.color);
    const mag = Math.max(4, electricCfg.magnitude);
    const dist = Math.max(0.1, electricCfg.distortion);
    const light = Math.max(0.1, electricCfg.light);

    // Distorted flickering plasma shell
    const plasmaSteps = 10;
    outputCtx.save();
    outputCtx.shadowColor = electricCfg.color;
    outputCtx.shadowBlur = Math.max(6, mag * 0.75 * light);
    for (let i = 0; i < plasmaSteps; i++) {
      const ang = (i / plasmaSteps) * Math.PI * 2 + (randHalo() - 0.5) * 0.35;
      const rad = mag * (0.14 + 0.34 * dist * randHalo());
      outputCtx.globalAlpha = Math.min(0.45, (0.16 * light) / 1.5);
      outputCtx.drawImage(sil, pad + Math.cos(ang) * rad, pad + Math.sin(ang) * rad);
    }
    outputCtx.restore();

    // Intense core aura halo
    outputCtx.save();
    outputCtx.globalAlpha = Math.min(0.95, 0.55 * light);
    outputCtx.shadowColor = electricCfg.color;
    outputCtx.shadowBlur = Math.max(6, mag * 0.9 * light);
    outputCtx.drawImage(sil, pad, pad);
    outputCtx.restore();
  }

  // 2.6 Fire Aura (Rising Flame Tongues & Embers Behind Character)
  if (fireCfg?.enabled && electricContour.length > 3) {
    const randFire = mulberry32(fireCfg.seed * 6311 + 17);
    const sil = makeTintedSilhouette(baseCanvas, fireCfg.color);
    const hMax = Math.max(8, fireCfg.height);
    const turb = Math.max(0.1, fireCfg.turbulence);
    const inten = Math.max(0.2, fireCfg.intensity);
    const count = Math.max(6, Math.round(fireCfg.density));

    // Heat halo behind character
    outputCtx.save();
    outputCtx.globalAlpha = Math.min(0.95, 0.55 * inten);
    outputCtx.shadowColor = fireCfg.color;
    outputCtx.shadowBlur = Math.max(8, hMax * 0.8);
    outputCtx.drawImage(sil, pad, pad - hMax * 0.14);
    outputCtx.restore();

    // Rising flame tongues along contour
    outputCtx.save();
    for (let i = 0; i < count; i++) {
      const pt = electricContour[Math.floor(randFire() * electricContour.length)];
      const bx = pad + pt.x;
      const by = pad + pt.y;
      const flameH = hMax * (0.55 + randFire() * 0.95);
      const flameW = Math.max(6, flameH * (0.28 + randFire() * 0.22));
      const sway = (randFire() - 0.5) * flameH * 0.55 * turb + pt.nx * (flameH * 0.28);
      const tipX = bx + sway;
      const tipY = by - flameH;

      // Outer flame tongue
      outputCtx.beginPath();
      outputCtx.moveTo(bx - flameW * 0.5, by + 3);
      outputCtx.quadraticCurveTo(
        bx - flameW * 0.65 + sway * 0.4,
        by - flameH * 0.45,
        tipX,
        tipY
      );
      outputCtx.quadraticCurveTo(
        bx + flameW * 0.65 + sway * 0.4,
        by - flameH * 0.45,
        bx + flameW * 0.5,
        by + 3
      );
      outputCtx.closePath();
      outputCtx.fillStyle = fireCfg.color;
      outputCtx.shadowColor = fireCfg.color;
      outputCtx.shadowBlur = Math.max(4, flameW * 0.8);
      outputCtx.globalAlpha = Math.min(0.9, 0.55 * inten);
      outputCtx.fill();

      // Hot inner core tongue
      outputCtx.beginPath();
      outputCtx.moveTo(bx - flameW * 0.26, by + 1);
      outputCtx.quadraticCurveTo(bx + sway * 0.2, by - flameH * 0.35, tipX * 0.75 + bx * 0.25, by - flameH * 0.65);
      outputCtx.quadraticCurveTo(bx + flameW * 0.26, by - flameH * 0.3, bx + flameW * 0.26, by + 1);
      outputCtx.closePath();
      outputCtx.fillStyle = fireCfg.innerColor;
      outputCtx.shadowBlur = 0;
      outputCtx.globalAlpha = Math.min(0.95, 0.7 * inten);
      outputCtx.fill();

      // Floating ember spark
      if (randFire() < 0.65) {
        const ex = tipX + (randFire() - 0.5) * flameW * 1.4;
        const ey = tipY - randFire() * (hMax * 0.45);
        const er = 1.2 + randFire() * 2.4;
        outputCtx.beginPath();
        outputCtx.arc(ex, ey, er, 0, Math.PI * 2);
        outputCtx.fillStyle = fireCfg.innerColor;
        outputCtx.globalAlpha = Math.min(1, 0.8 * inten);
        outputCtx.fill();
      }
    }
    outputCtx.restore();
  }

  // 2.7 Motion Blur / Directional Speed Trail
  if (config.motionBlur?.enabled && config.motionBlur.distance > 1) {
    const samples = Math.max(3, Math.round(config.motionBlur.samples));
    const dist = config.motionBlur.distance;
    const rad = (config.motionBlur.angle * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    outputCtx.save();
    for (let s = samples; s >= 1; s--) {
      const frac = s / samples;
      outputCtx.globalAlpha = (1 - frac * 0.75) * (0.45 / samples) * 3.2;
      outputCtx.drawImage(baseCanvas, pad - dx * dist * frac, pad - dy * dist * frac);
    }
    outputCtx.restore();
  }

  // 2.8 Radial Zoom / Action Speed Blur
  if (config.radialSpeed?.enabled && config.radialSpeed.radius > 1) {
    const steps = 10;
    const maxScaleBoost = (config.radialSpeed.radius / 100) * 0.45;
    const inten = Math.max(0.1, config.radialSpeed.intensity);
    const cx = pad + baseCanvas.width * config.radialSpeed.centerX;
    const cy = pad + baseCanvas.height * config.radialSpeed.centerY;
    outputCtx.save();
    for (let s = steps; s >= 1; s--) {
      const t = s / steps;
      const sc = 1 + maxScaleBoost * t;
      outputCtx.save();
      outputCtx.translate(cx, cy);
      outputCtx.scale(sc, sc);
      outputCtx.translate(-cx, -cy);
      outputCtx.globalAlpha = Math.min(0.65, ((1 - t * 0.65) * inten) / 4.2);
      outputCtx.drawImage(baseCanvas, pad, pad);
      outputCtx.restore();
    }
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

  // 5. Base Artwork (plus Inner Glow / Electric Rim Light / Bevel / Gradient Overlay / Blur)
  const artWorkLayer = document.createElement('canvas');
  artWorkLayer.width = pw;
  artWorkLayer.height = ph;
  const artCtx = artWorkLayer.getContext('2d');
  if (artCtx) {
    artCtx.drawImage(baseCanvas, pad, pad);

    const applyInwardRim = (rimColor: string, rimRadius: number, rimIntensity: number) => {
      const invCanvas = document.createElement('canvas');
      invCanvas.width = pw;
      invCanvas.height = ph;
      const invCtx = invCanvas.getContext('2d');

      const innerCanvas = document.createElement('canvas');
      innerCanvas.width = pw;
      innerCanvas.height = ph;
      const innerCtx = innerCanvas.getContext('2d');

      if (invCtx && innerCtx) {
        invCtx.fillStyle = rimColor;
        invCtx.fillRect(0, 0, pw, ph);
        invCtx.globalCompositeOperation = 'destination-out';
        invCtx.drawImage(baseCanvas, pad, pad);

        const passes = rimIntensity > 0.75 ? 2 : 1;
        for (let p = 0; p < passes; p++) {
          innerCtx.save();
          innerCtx.shadowColor = rimColor;
          innerCtx.shadowBlur = Math.max(2, rimRadius);
          innerCtx.shadowOffsetX = 0;
          innerCtx.shadowOffsetY = 0;
          innerCtx.drawImage(invCanvas, 0, 0);
          innerCtx.restore();
        }

        innerCtx.globalCompositeOperation = 'destination-in';
        innerCtx.drawImage(baseCanvas, pad, pad);

        artCtx.save();
        artCtx.globalAlpha = Math.min(1, rimIntensity);
        artCtx.drawImage(innerCanvas, 0, 0);
        artCtx.restore();
      }
    };

    // Inner Glow (strictly inside alpha silhouette)
    if (config.innerGlow.enabled) {
      applyInwardRim(config.innerGlow.color, config.innerGlow.radius, config.innerGlow.intensity);
    }

    // Electric Rim Light (illuminates character edges with the electric aura color)
    if (electricCfg?.enabled && electricCfg.light > 0.15) {
      applyInwardRim(
        electricCfg.color,
        Math.max(4, electricCfg.magnitude * 0.35),
        Math.min(0.85, electricCfg.light * 0.42)
      );
    }

    // Bevel & Emboss 3D
    if (config.bevelEmboss?.enabled && config.bevelEmboss.depth > 0) {
      const depth = config.bevelEmboss.depth;
      const angRad = (config.bevelEmboss.angle * Math.PI) / 180;
      const ox = Math.cos(angRad) * depth;
      const oy = Math.sin(angRad) * depth;

      const stampBevel = (tint: string, shiftX: number, shiftY: number, op: number) => {
        if (op <= 0.01) return;
        const bCan = document.createElement('canvas');
        bCan.width = pw;
        bCan.height = ph;
        const bC = bCan.getContext('2d');
        if (!bC) return;
        bC.fillStyle = tint;
        bC.fillRect(0, 0, pw, ph);
        bC.globalCompositeOperation = 'destination-out';
        bC.drawImage(baseCanvas, pad + shiftX, pad + shiftY);
        bC.globalCompositeOperation = 'destination-in';
        bC.drawImage(baseCanvas, pad, pad);
        artCtx.save();
        artCtx.globalAlpha = Math.min(1, op);
        artCtx.drawImage(bCan, 0, 0);
        artCtx.restore();
      };

      stampBevel('#ffffff', ox, oy, config.bevelEmboss.highlightOpacity);
      stampBevel('#020617', -ox, -oy, config.bevelEmboss.shadowOpacity);
    }

    // Gradient Overlay
    if (config.gradientOverlay?.enabled && config.gradientOverlay.opacity > 0) {
      const gradCan = document.createElement('canvas');
      gradCan.width = pw;
      gradCan.height = ph;
      const gCtx = gradCan.getContext('2d');
      if (gCtx) {
        const angRad = (config.gradientOverlay.angle * Math.PI) / 180;
        const cx = pad + baseCanvas.width / 2;
        const cy = pad + baseCanvas.height / 2;
        const r = Math.max(baseCanvas.width, baseCanvas.height) * 0.55;
        const grad = gCtx.createLinearGradient(
          cx - Math.cos(angRad) * r,
          cy - Math.sin(angRad) * r,
          cx + Math.cos(angRad) * r,
          cy + Math.sin(angRad) * r
        );
        grad.addColorStop(0, config.gradientOverlay.startColor);
        grad.addColorStop(1, config.gradientOverlay.endColor);
        gCtx.fillStyle = grad;
        gCtx.fillRect(0, 0, pw, ph);
        gCtx.globalCompositeOperation = 'destination-in';
        gCtx.drawImage(baseCanvas, pad, pad);

        artCtx.save();
        artCtx.globalCompositeOperation = config.gradientOverlay.blendMode;
        artCtx.globalAlpha = Math.min(1, config.gradientOverlay.opacity);
        artCtx.drawImage(gradCan, 0, 0);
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

  // 7. Electric Border Crackling Lightning Bolts & Sparks
  if (electricCfg?.enabled && electricContour.length > 3) {
    const bolts = buildElectricBolts(electricContour, pad, electricCfg);
    if (bolts.length > 0) {
      const strokeAllBolts = () => {
        outputCtx.beginPath();
        for (const poly of bolts) {
          if (poly.length < 2) continue;
          outputCtx.moveTo(poly[0].x, poly[0].y);
          for (let i = 1; i < poly.length; i++) {
            outputCtx.lineTo(poly[i].x, poly[i].y);
          }
        }
        outputCtx.stroke();
      };

      const mag = Math.max(4, electricCfg.magnitude);
      const light = Math.max(0.1, electricCfg.light);
      const thick = Math.max(0.8, electricCfg.thickness);

      outputCtx.save();
      outputCtx.lineCap = 'round';
      outputCtx.lineJoin = 'round';

      // Pass 1: Outer luminous aura around lightning bolts
      outputCtx.strokeStyle = electricCfg.color;
      outputCtx.lineWidth = thick * (2.5 + light * 1.15);
      outputCtx.shadowColor = electricCfg.color;
      outputCtx.shadowBlur = Math.max(6, mag * 0.55 * light);
      outputCtx.globalAlpha = Math.min(1, 0.45 * light);
      strokeAllBolts();

      // Pass 2: Saturated electric body
      outputCtx.shadowBlur = 0;
      outputCtx.strokeStyle = electricCfg.color;
      outputCtx.lineWidth = thick * 1.35;
      outputCtx.globalAlpha = Math.min(1, 0.75 + light * 0.25);
      strokeAllBolts();

      // Pass 3: White-hot plasma core
      outputCtx.strokeStyle = '#ffffff';
      outputCtx.lineWidth = Math.max(0.75, thick * 0.52);
      outputCtx.globalAlpha = Math.min(1, 0.6 + light * 0.35);
      strokeAllBolts();

      outputCtx.restore();
    }
  }

  // 8. Star Sparkle / Destellos Estelares
  if (sparkleCfg?.enabled && electricContour.length > 3) {
    const randSpark = mulberry32(sparkleCfg.seed * 5233 + 31);
    const count = Math.max(2, Math.round(sparkleCfg.count));
    const maxSz = Math.max(6, sparkleCfg.size);
    const bright = Math.max(0.2, sparkleCfg.brightness);
    outputCtx.save();
    for (let i = 0; i < count; i++) {
      const pt = electricContour[Math.floor(randSpark() * electricContour.length)];
      const sx = pad + pt.x + pt.nx * (4 + randSpark() * 14);
      const sy = pad + pt.y + pt.ny * (4 + randSpark() * 14);
      const sz = maxSz * (0.45 + randSpark() * 0.75);
      const armW = Math.max(1.2, sz * 0.14);

      outputCtx.save();
      outputCtx.translate(sx, sy);
      outputCtx.rotate((randSpark() - 0.5) * 0.35);
      outputCtx.shadowColor = sparkleCfg.color;
      outputCtx.shadowBlur = Math.max(4, sz * 0.55 * bright);
      outputCtx.globalAlpha = Math.min(1, 0.75 * bright);

      // 4-point star glint
      outputCtx.beginPath();
      outputCtx.moveTo(0, -sz);
      outputCtx.quadraticCurveTo(armW * 0.4, -armW * 0.4, sz, 0);
      outputCtx.quadraticCurveTo(armW * 0.4, armW * 0.4, 0, sz);
      outputCtx.quadraticCurveTo(-armW * 0.4, armW * 0.4, -sz, 0);
      outputCtx.quadraticCurveTo(-armW * 0.4, -armW * 0.4, 0, -sz);
      outputCtx.closePath();
      outputCtx.fillStyle = sparkleCfg.color;
      outputCtx.fill();

      // White center flare
      outputCtx.beginPath();
      outputCtx.arc(0, 0, Math.max(1.2, armW * 0.8), 0, Math.PI * 2);
      outputCtx.fillStyle = '#ffffff';
      outputCtx.fill();
      outputCtx.restore();
    }
    outputCtx.restore();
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
