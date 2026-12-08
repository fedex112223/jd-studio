import {
  CustomDynamicBackgroundMeta,
  DynamicBackgroundAxis,
  DynamicBackgroundConfig,
  DynamicBackgroundId,
  DynamicBackgroundSeamMode,
} from '../types/animation';

const customBgSourceCache = new Map<string, HTMLCanvasElement>();
const customBgLoadingUrls = new Set<string>();
const customBgWaitingCallbacks = new Map<string, Array<() => void>>();
const seamlessTileCache = new Map<string, HTMLCanvasElement>();

export function registerCustomDynamicBgImage(url: string, canvas: HTMLCanvasElement) {
  if (!url) return;
  customBgSourceCache.set(url, canvas);
}

export function getCachedCustomDynamicBgImage(url?: string): HTMLCanvasElement | undefined {
  return url ? customBgSourceCache.get(url) : undefined;
}

export function preloadCustomDynamicBgImage(
  url: string,
  onLoaded?: () => void
): Promise<HTMLCanvasElement | null> {
  if (!url || typeof document === 'undefined') {
    onLoaded?.();
    return Promise.resolve(null);
  }
  const existing = customBgSourceCache.get(url);
  if (existing) {
    onLoaded?.();
    return Promise.resolve(existing);
  }
  if (onLoaded) {
    const list = customBgWaitingCallbacks.get(url) || [];
    list.push(onLoaded);
    customBgWaitingCallbacks.set(url, list);
  }
  if (customBgLoadingUrls.has(url)) {
    return new Promise((resolve) => {
      const check = () => {
        resolve(customBgSourceCache.get(url) || null);
      };
      const list = customBgWaitingCallbacks.get(url) || [];
      list.push(check);
      customBgWaitingCallbacks.set(url, list);
    });
  }

  customBgLoadingUrls.add(url);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, img.naturalWidth || img.width || 1);
      c.height = Math.max(1, img.naturalHeight || img.height || 1);
      const ctx = c.getContext('2d');
      if (ctx) ctx.drawImage(img, 0, 0);
      customBgSourceCache.set(url, c);
      customBgLoadingUrls.delete(url);
      const cbs = customBgWaitingCallbacks.get(url) || [];
      customBgWaitingCallbacks.delete(url);
      cbs.forEach((fn) => fn());
      resolve(c);
    };
    img.onerror = () => {
      customBgLoadingUrls.delete(url);
      const cbs = customBgWaitingCallbacks.get(url) || [];
      customBgWaitingCallbacks.delete(url);
      cbs.forEach((fn) => fn());
      resolve(null);
    };
    img.src = url;
  });
}

export async function processImportedDynamicBgFile(file: File): Promise<{
  imageDataUrl: string;
  thumbDataUrl: string;
  width: number;
  height: number;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen'));
      el.src = objectUrl;
    });

    const srcW = Math.max(1, img.naturalWidth || img.width);
    const srcH = Math.max(1, img.naturalHeight || img.height);
    const maxW = 1440;
    const maxH = 900;
    const scale = Math.min(1, maxW / srcW, maxH / srcH);
    const outW = Math.max(32, Math.round(srcW * scale));
    const outH = Math.max(32, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, outW, outH);
    }

    let imageDataUrl = canvas.toDataURL('image/webp', 0.88);
    if (!imageDataUrl.startsWith('data:image/webp')) {
      imageDataUrl = canvas.toDataURL('image/png');
    }
    registerCustomDynamicBgImage(imageDataUrl, canvas);

    // Compact 320x200 cover-cropped thumbnail for the Materials grid
    const thumbW = 320;
    const thumbH = 200;
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = thumbW;
    thumbCanvas.height = thumbH;
    const tCtx = thumbCanvas.getContext('2d');
    if (tCtx) {
      const coverScale = Math.max(thumbW / outW, thumbH / outH);
      const dw = outW * coverScale;
      const dh = outH * coverScale;
      tCtx.imageSmoothingEnabled = true;
      tCtx.imageSmoothingQuality = 'high';
      tCtx.drawImage(canvas, (thumbW - dw) / 2, (thumbH - dh) / 2, dw, dh);
    }
    let thumbDataUrl = thumbCanvas.toDataURL('image/webp', 0.82);
    if (!thumbDataUrl.startsWith('data:image/webp')) {
      thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.82);
    }

    return { imageDataUrl, thumbDataUrl, width: outW, height: outH };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function buildSeamlessTileCanvas(
  src: HTMLCanvasElement,
  keyUrl: string,
  seamMode: DynamicBackgroundSeamMode,
  axis: DynamicBackgroundAxis
): HTMLCanvasElement {
  if (seamMode === 'direct') return src;

  const key = `${keyUrl.slice(0, 48)}#${keyUrl.length}|${seamMode}|${axis}`;
  const cached = seamlessTileCache.get(key);
  if (cached) return cached;

  const w = Math.max(16, src.width);
  const h = Math.max(16, src.height);
  const out = document.createElement('canvas');

  if (seamMode === 'mirror') {
    if (axis === 'horizontal') {
      out.width = w * 2;
      out.height = h;
      const ctx = out.getContext('2d');
      if (ctx) {
        ctx.drawImage(src, 0, 0);
        ctx.save();
        ctx.translate(w * 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(src, 0, 0);
        ctx.restore();
      }
    } else {
      out.width = w;
      out.height = h * 2;
      const ctx = out.getContext('2d');
      if (ctx) {
        ctx.drawImage(src, 0, 0);
        ctx.save();
        ctx.translate(0, h * 2);
        ctx.scale(1, -1);
        ctx.drawImage(src, 0, 0);
        ctx.restore();
      }
    }
  } else {
    // 'crossfade': 16% edge feather blend so wrap-around has 0 seam & 0 mirroring
    if (axis === 'horizontal') {
      const overlap = Math.max(16, Math.min(Math.floor(w * 0.28), Math.round(w * 0.16)));
      const outW = Math.max(32, w - overlap);
      out.width = outW;
      out.height = h;
      const ctx = out.getContext('2d');
      if (ctx) {
        ctx.drawImage(src, 0, 0);
        // Overdraw left overlap zone with right-edge [outW .. w] + feathered left-edge [0 .. overlap]
        ctx.clearRect(0, 0, overlap, h);
        ctx.drawImage(src, outW, 0, overlap, h, 0, 0, overlap, h);

        const strip = document.createElement('canvas');
        strip.width = overlap;
        strip.height = h;
        const sCtx = strip.getContext('2d');
        if (sCtx) {
          sCtx.drawImage(src, 0, 0, overlap, h, 0, 0, overlap, h);
          sCtx.globalCompositeOperation = 'destination-in';
          const grad = sCtx.createLinearGradient(0, 0, overlap, 0);
          grad.addColorStop(0, 'rgba(255,255,255,0)');
          grad.addColorStop(1, 'rgba(255,255,255,1)');
          sCtx.fillStyle = grad;
          sCtx.fillRect(0, 0, overlap, h);
          ctx.drawImage(strip, 0, 0);
        }
      }
    } else {
      const overlap = Math.max(16, Math.min(Math.floor(h * 0.28), Math.round(h * 0.16)));
      const outH = Math.max(32, h - overlap);
      out.width = w;
      out.height = outH;
      const ctx = out.getContext('2d');
      if (ctx) {
        ctx.drawImage(src, 0, 0);
        ctx.clearRect(0, 0, w, overlap);
        ctx.drawImage(src, 0, outH, w, overlap, 0, 0, w, overlap);

        const strip = document.createElement('canvas');
        strip.width = w;
        strip.height = overlap;
        const sCtx = strip.getContext('2d');
        if (sCtx) {
          sCtx.drawImage(src, 0, 0, w, overlap, 0, 0, w, overlap);
          sCtx.globalCompositeOperation = 'destination-in';
          const grad = sCtx.createLinearGradient(0, 0, 0, overlap);
          grad.addColorStop(0, 'rgba(255,255,255,0)');
          grad.addColorStop(1, 'rgba(255,255,255,1)');
          sCtx.fillStyle = grad;
          sCtx.fillRect(0, 0, w, overlap);
          ctx.drawImage(strip, 0, 0);
        }
      }
    }
  }

  if (seamlessTileCache.size >= 24) {
    const firstKey = seamlessTileCache.keys().next().value;
    if (firstKey) seamlessTileCache.delete(firstKey);
  }
  seamlessTileCache.set(key, out);
  return out;
}

export interface DynamicBackgroundPresetMeta {
  id: DynamicBackgroundId;
  materialId: string;
  name: string;
  subtitle: string;
  accentColor: string;
  defaultSpeed: number;
}

export const DYNAMIC_BACKGROUND_PRESETS: DynamicBackgroundPresetMeta[] = [
  {
    id: 'beach-highway',
    materialId: 'mat-dynbg-beach-highway',
    name: 'Carretera de Playa',
    subtitle: 'Mar turquesa, palmeras y asfalto costero en bucle rápido',
    accentColor: '#38bdf8',
    defaultSpeed: 2.0,
  },
  {
    id: 'desert-highway',
    materialId: 'mat-dynbg-desert-highway',
    name: 'Carretera de Desierto',
    subtitle: 'Cañones rojizos, dunas y cactus pasando a toda velocidad',
    accentColor: '#f59e0b',
    defaultSpeed: 2.2,
  },
  {
    id: 'city-highway',
    materialId: 'mat-dynbg-city-highway',
    name: 'Carretera de Ciudad',
    subtitle: 'Rascacielos neón, farolas y autopista nocturna en vivo',
    accentColor: '#a78bfa',
    defaultSpeed: 2.3,
  },
  {
    id: 'valley-highway',
    materialId: 'mat-dynbg-valley-highway',
    name: 'Carretera de Valle',
    subtitle: 'Praderas verdes, colinas y árboles en movimiento continuo',
    accentColor: '#34d399',
    defaultSpeed: 1.9,
  },
  {
    id: 'mountain-highway',
    materialId: 'mat-dynbg-mountain-highway',
    name: 'Carretera Montañosa',
    subtitle: 'Cumbres nevadas, pinos alpinos y ruta de montaña',
    accentColor: '#60a5fa',
    defaultSpeed: 2.0,
  },
];

function wrapMod(value: number, span: number): number {
  if (span <= 0) return 0;
  return ((value % span) + span) % span;
}

function drawLoopTiles(
  width: number,
  tileSpan: number,
  scrollPx: number,
  drawTile: (x: number, index: number) => void
) {
  const safeSpan = Math.max(24, tileSpan);
  const count = Math.ceil((width + safeSpan * 2) / safeSpan);
  const totalWrap = count * safeSpan;
  for (let i = 0; i < count; i++) {
    const x = wrapMod(i * safeSpan + scrollPx, totalWrap) - safeSpan;
    drawTile(x, i);
  }
}

function drawLoopTilesY(
  height: number,
  tileSpan: number,
  scrollPy: number,
  drawTile: (y: number, index: number) => void
) {
  const safeSpan = Math.max(24, tileSpan);
  const count = Math.ceil((height + safeSpan * 2) / safeSpan);
  const totalWrap = count * safeSpan;
  for (let i = 0; i < count; i++) {
    const y = wrapMod(i * safeSpan + scrollPy, totalWrap) - safeSpan;
    drawTile(y, i);
  }
}

function drawSoftCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.arc(26, -6, 22, 0, Math.PI * 2);
  ctx.arc(52, 2, 18, 0, Math.PI * 2);
  ctx.arc(-24, 4, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHighwaySurface(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  roadY: number,
  scrollRoad: number,
  opts: {
    shoulderTopColor: string;
    curbColor: string;
    asphaltTop: string;
    asphaltBottom: string;
    dashColor: string;
    edgeLineColor: string;
    dashScale?: number;
  }
) {
  const roadH = Math.max(40, height - roadY);
  const shoulderH = Math.max(8, roadH * 0.14);

  // Roadside shoulder / dirt or curb strip
  ctx.fillStyle = opts.shoulderTopColor;
  ctx.fillRect(0, roadY - shoulderH * 0.45, width, shoulderH);

  ctx.fillStyle = opts.curbColor;
  ctx.fillRect(0, roadY, width, Math.max(3, roadH * 0.04));

  // Main asphalt gradient
  const roadGrad = ctx.createLinearGradient(0, roadY, 0, height);
  roadGrad.addColorStop(0, opts.asphaltTop);
  roadGrad.addColorStop(1, opts.asphaltBottom);
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, roadY + Math.max(2, roadH * 0.03), width, roadH);

  // Crisp top & bottom road edge lines
  ctx.fillStyle = opts.edgeLineColor;
  ctx.fillRect(0, roadY + roadH * 0.09, width, Math.max(2, roadH * 0.025));
  if (roadH > 70) {
    ctx.fillRect(0, height - roadH * 0.08, width, Math.max(2, roadH * 0.022));
  }

  // Fast-moving dashed center lane markings
  const dashSpan = Math.max(80, Math.round(width * 0.16 * (opts.dashScale ?? 1)));
  const dashLen = dashSpan * 0.52;
  const dashH = Math.max(4, roadH * 0.055);
  const centerY = roadY + roadH * 0.48 - dashH / 2;

  ctx.fillStyle = opts.dashColor;
  drawLoopTiles(width, dashSpan, scrollRoad, (x) => {
    ctx.fillRect(x, centerY, dashLen, dashH);
  });

  // Subtle high-speed asphalt texture streaks
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  const streakSpan = Math.max(90, Math.round(width * 0.22));
  drawLoopTiles(width, streakSpan, scrollRoad * 1.15, (x, idx) => {
    const sy = roadY + roadH * (0.22 + ((idx * 37) % 62) / 100);
    ctx.fillRect(x, sy, streakSpan * 0.35, Math.max(1.5, roadH * 0.015));
  });
}

function drawSpeedMotionStreaks(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  roadY: number,
  scrollFast: number,
  speed: number,
  tintColor: string,
  axis: DynamicBackgroundAxis = 'horizontal'
) {
  const intensity = Math.max(0, Math.min(1, (speed - 0.55) / 2.6));
  if (intensity <= 0.03) return;

  ctx.save();
  ctx.globalAlpha *= 0.14 + intensity * 0.22;
  ctx.strokeStyle = tintColor;
  ctx.lineCap = 'round';

  if (axis === 'vertical') {
    const span = Math.max(160, Math.round(height * 0.35));
    const laneCount = 8;
    for (let lane = 0; lane < laneCount; lane++) {
      const xRatio = 0.08 + ((lane * 0.12 + (lane % 2) * 0.03) % 0.86);
      const x = xRatio * width;
      ctx.lineWidth = lane % 2 === 0 ? 2.2 : 1.4;
      drawLoopTilesY(height, span, scrollFast * 1.15 + lane * 83, (y, idx) => {
        if ((idx + lane) % 2 !== 0) return;
        const len = (36 + ((idx * 29 + lane * 17) % 60)) * (0.65 + intensity * 0.95);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + len);
        ctx.stroke();
      });
    }
    ctx.restore();
    return;
  }

  const span = Math.max(180, Math.round(width * 0.35));
  const lineCount = 8;
  for (let lane = 0; lane < lineCount; lane++) {
    const yRatio = 0.16 + ((lane * 0.11 + (lane % 2) * 0.04) % 0.8);
    const y = yRatio * height;
    const rate = y >= roadY ? 1.35 : 0.95;
    ctx.lineWidth = y >= roadY ? 2.5 : 1.6;
    drawLoopTiles(width, span, scrollFast * rate + lane * 97, (x, idx) => {
      if ((idx + lane) % 2 !== 0) return;
      const len = (40 + ((idx * 29 + lane * 17) % 65)) * (0.65 + intensity * 0.95);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    });
  }
  ctx.restore();
}

function drawBeachHighway(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  speed: number,
  dir: number
) {
  const horizonY = Math.round(height * 0.45);
  const beachY = Math.round(height * 0.62);
  const roadY = Math.round(height * 0.72);
  const basePx = Math.max(420, width * 0.75) * speed;

  // Tropical sunlit sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, '#0284c7');
  sky.addColorStop(0.55, '#38bdf8');
  sky.addColorStop(1, '#bae6fd');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizonY + 4);

  // Warm sun + halo
  const sunX = width * 0.78;
  const sunY = horizonY * 0.34;
  const sunR = Math.max(22, Math.min(width, height) * 0.065);
  const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 3.1);
  glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  glow.addColorStop(0.4, 'rgba(253, 224, 71, 0.32)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Slow drifting clouds
  const cloudScroll = -dir * timeSec * basePx * 0.08;
  drawLoopTiles(width, Math.max(240, width * 0.34), cloudScroll, (x, idx) => {
    const cy = horizonY * (0.22 + (idx % 3) * 0.16);
    const sc = (0.7 + (idx % 2) * 0.35) * Math.max(0.75, Math.min(1.4, width / 900));
    drawSoftCloud(ctx, x + 60, cy, sc, 'rgba(255,255,255,0.82)');
  });

  // Ocean band
  const oceanGrad = ctx.createLinearGradient(0, horizonY, 0, beachY);
  oceanGrad.addColorStop(0, '#0369a1');
  oceanGrad.addColorStop(0.6, '#0ea5e9');
  oceanGrad.addColorStop(1, '#22d3ee');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, horizonY, width, beachY - horizonY + 4);

  // Shimmering waves & distant sailboats
  const oceanScroll = -dir * timeSec * basePx * 0.22;
  drawLoopTiles(width, Math.max(260, width * 0.38), oceanScroll, (x, idx) => {
    if (idx % 2 === 0) {
      const bx = x + 90;
      const by = horizonY + (beachY - horizonY) * 0.28;
      const s = Math.max(0.65, Math.min(1.2, height / 700));
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 18 * s, by - 26 * s);
      ctx.lineTo(bx + 22 * s, by);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx - 4 * s, by, 30 * s, 5 * s);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + 20, horizonY + (beachY - horizonY) * 0.55, 65, 2.5);
    ctx.fillRect(x + 130, horizonY + (beachY - horizonY) * 0.72, 48, 2.5);
  });

  // Golden sandy shoreline + rolling white foam
  const sandGrad = ctx.createLinearGradient(0, beachY, 0, roadY);
  sandGrad.addColorStop(0, '#fde68a');
  sandGrad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = sandGrad;
  ctx.fillRect(0, beachY, width, roadY - beachY + 6);

  const foamScroll = -dir * timeSec * basePx * 0.45;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  drawLoopTiles(width, 130, foamScroll, (x) => {
    ctx.beginPath();
    ctx.ellipse(x + 65, beachY + 2, 72, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Coastal highway asphalt
  const roadScroll = -dir * timeSec * basePx;
  drawHighwaySurface(ctx, width, height, roadY, roadScroll, {
    shoulderTopColor: '#d97706',
    curbColor: '#e2e8f0',
    asphaltTop: '#334155',
    asphaltBottom: '#1e293b',
    dashColor: '#fef08a',
    edgeLineColor: '#f8fafc',
  });

  // Fast foreground palm trees & beach boardwalk posts
  const fgScroll = -dir * timeSec * basePx * 0.92;
  const treeSpan = Math.max(230, Math.round(width * 0.34));
  const palmScale = Math.max(0.75, Math.min(1.5, height / 680));
  drawLoopTiles(width, treeSpan, fgScroll, (x, idx) => {
    // Guard post
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(x + 28, roadY - 16 * palmScale, 7 * palmScale, 16 * palmScale);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(x + 28, roadY - 13 * palmScale, 7 * palmScale, 4 * palmScale);

    // Palm tree every tile (varying lean & height)
    const px = x + treeSpan * 0.55;
    const py = roadY - 4;
    const h = (115 + (idx % 3) * 20) * palmScale;
    const lean = ((idx % 2 === 0 ? 1 : -1) * 14) * palmScale;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 10 * palmScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + lean * 0.5, py - h * 0.55, px + lean, py - h);
    ctx.stroke();

    // Palm fronds
    const topX = px + lean;
    const topY = py - h;
    ctx.fillStyle = idx % 2 === 0 ? '#16a34a' : '#15803d';
    for (let f = 0; f < 5; f++) {
      const ang = -Math.PI + (f / 4) * Math.PI;
      ctx.save();
      ctx.translate(topX, topY);
      ctx.rotate(ang * 0.85);
      ctx.beginPath();
      ctx.ellipse(26 * palmScale, 0, 28 * palmScale, 7 * palmScale, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
}

function drawDesertHighway(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  speed: number,
  dir: number
) {
  const horizonY = Math.round(height * 0.48);
  const midY = Math.round(height * 0.65);
  const roadY = Math.round(height * 0.72);
  const basePx = Math.max(440, width * 0.78) * speed;

  // Blazing desert sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, '#c2410c');
  sky.addColorStop(0.5, '#f97316');
  sky.addColorStop(1, '#fde68a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizonY + 6);

  // Huge desert sun
  const sunX = width * 0.25;
  const sunY = horizonY * 0.52;
  const sunR = Math.max(28, Math.min(width, height) * 0.09);
  const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 2.8);
  glow.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
  glow.addColorStop(0.45, 'rgba(251, 146, 60, 0.36)');
  glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Far red-rock canyons & mesas
  const farScroll = -dir * timeSec * basePx * 0.14;
  const mesaSpan = Math.max(260, Math.round(width * 0.42));
  ctx.fillStyle = '#9a3412';
  drawLoopTiles(width, mesaSpan, farScroll, (x, idx) => {
    const mh = (48 + (idx % 3) * 26) * Math.max(0.75, height / 700);
    ctx.beginPath();
    ctx.moveTo(x, horizonY + 8);
    ctx.lineTo(x + mesaSpan * 0.16, horizonY - mh);
    ctx.lineTo(x + mesaSpan * 0.52, horizonY - mh);
    ctx.lineTo(x + mesaSpan * 0.68, horizonY + 8);
    ctx.closePath();
    ctx.fill();
  });

  // Midground desert dunes & ochre ground
  const sand = ctx.createLinearGradient(0, horizonY, 0, roadY);
  sand.addColorStop(0, '#ea580c');
  sand.addColorStop(0.5, '#f59e0b');
  sand.addColorStop(1, '#d97706');
  ctx.fillStyle = sand;
  ctx.fillRect(0, horizonY, width, roadY - horizonY + 4);

  const duneScroll = -dir * timeSec * basePx * 0.38;
  ctx.fillStyle = '#b45309';
  drawLoopTiles(width, 220, duneScroll, (x, idx) => {
    const dh = 24 + (idx % 2) * 14;
    ctx.beginPath();
    ctx.moveTo(x, midY);
    ctx.quadraticCurveTo(x + 110, midY - dh, x + 220, midY);
    ctx.lineTo(x + 220, roadY);
    ctx.lineTo(x, roadY);
    ctx.closePath();
    ctx.fill();
  });

  // Desert highway
  const roadScroll = -dir * timeSec * basePx;
  drawHighwaySurface(ctx, width, height, roadY, roadScroll, {
    shoulderTopColor: '#92400e',
    curbColor: '#b45309',
    asphaltTop: '#292524',
    asphaltBottom: '#1c1917',
    dashColor: '#fbbf24',
    edgeLineColor: '#f5f5f4',
    dashScale: 1.05,
  });

  // Fast passing Saguaro cacti, desert rocks, and wooden utility poles
  const fgScroll = -dir * timeSec * basePx * 0.95;
  const propSpan = Math.max(220, Math.round(width * 0.3));
  const sc = Math.max(0.75, Math.min(1.4, height / 680));
  drawLoopTiles(width, propSpan, fgScroll, (x, idx) => {
    // Wooden telephone pole in background edge
    if (idx % 2 === 0) {
      const px = x + 36;
      ctx.fillStyle = '#451a03';
      ctx.fillRect(px, roadY - 96 * sc, 6 * sc, 96 * sc);
      ctx.fillRect(px - 14 * sc, roadY - 86 * sc, 34 * sc, 4 * sc);
    }

    // Saguaro cactus
    const cx = x + propSpan * 0.62;
    const cy = roadY - 2;
    const ch = (64 + (idx % 3) * 14) * sc;
    ctx.strokeStyle = '#15803d';
    ctx.lineCap = 'round';
    ctx.lineWidth = 11 * sc;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - ch);
    ctx.stroke();

    ctx.lineWidth = 7 * sc;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ch * 0.55);
    ctx.lineTo(cx - 16 * sc, cy - ch * 0.55);
    ctx.lineTo(cx - 16 * sc, cy - ch * 0.82);
    ctx.moveTo(cx, cy - ch * 0.4);
    ctx.lineTo(cx + 15 * sc, cy - ch * 0.4);
    ctx.lineTo(cx + 15 * sc, cy - ch * 0.68);
    ctx.stroke();

    // Desert boulder
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.ellipse(x + propSpan * 0.25, roadY - 2, 18 * sc, 9 * sc, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  });
}

function drawCityHighway(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  speed: number,
  dir: number
) {
  const horizonY = Math.round(height * 0.58);
  const roadY = Math.round(height * 0.72);
  const basePx = Math.max(450, width * 0.8) * speed;

  // Dusk neon city sky
  const sky = ctx.createLinearGradient(0, 0, 0, roadY);
  sky.addColorStop(0, '#0f172a');
  sky.addColorStop(0.55, '#1e1b4b');
  sky.addColorStop(1, '#4c1d95');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, roadY + 4);

  // Moon glow
  const moonX = width * 0.8;
  const moonY = height * 0.16;
  const moonR = Math.max(18, Math.min(width, height) * 0.048);
  ctx.fillStyle = '#e0e7ff';
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();

  // Far dark skyscraper silhouettes
  const farScroll = -dir * timeSec * basePx * 0.16;
  const farSpan = Math.max(190, Math.round(width * 0.25));
  const hScale = Math.max(0.75, height / 700);
  drawLoopTiles(width, farSpan, farScroll, (x, idx) => {
    const b1H = (110 + (idx % 3) * 42) * hScale;
    const b2H = (85 + ((idx + 1) % 3) * 35) * hScale;
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(x + 8, roadY - b1H, farSpan * 0.44, b1H);
    ctx.fillStyle = '#312e81';
    ctx.fillRect(x + farSpan * 0.5, roadY - b2H, farSpan * 0.42, b2H);

    // Subtle lit skyscraper windows
    ctx.fillStyle = 'rgba(196, 181, 253, 0.35)';
    for (let wy = roadY - b1H + 14; wy < roadY - 24; wy += 18) {
      ctx.fillRect(x + 16, wy, 7, 8);
      ctx.fillRect(x + 32, wy, 7, 8);
    }
  });

  // Midground neon buildings & billboards
  const midScroll = -dir * timeSec * basePx * 0.48;
  const midSpan = Math.max(240, Math.round(width * 0.32));
  drawLoopTiles(width, midSpan, midScroll, (x, idx) => {
    const bh = (80 + (idx % 4) * 26) * hScale;
    const bw = midSpan * 0.68;
    const bx = x + 16;
    const by = roadY - bh;

    ctx.fillStyle = '#09090b';
    ctx.fillRect(bx, by, bw, bh);

    // Neon trim & lit windows
    const neonColors = ['#22d3ee', '#f472b6', '#a78bfa', '#38bdf8'];
    const neon = neonColors[idx % neonColors.length];
    ctx.fillStyle = neon;
    ctx.fillRect(bx, by, bw, 3.5);

    ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
    for (let wy = by + 12; wy < roadY - 14; wy += 16) {
      for (let wx = bx + 10; wx < bx + bw - 14; wx += 18) {
        if ((wx + wy + idx) % 3 !== 0) {
          ctx.fillRect(wx, wy, 9, 8);
        }
      }
    }
  });

  // Highway barrier & wet-sheen asphalt
  const roadScroll = -dir * timeSec * basePx;
  drawHighwaySurface(ctx, width, height, roadY, roadScroll, {
    shoulderTopColor: '#27272a',
    curbColor: '#52525b',
    asphaltTop: '#18181b',
    asphaltBottom: '#09090b',
    dashColor: '#e4e4e7',
    edgeLineColor: '#38bdf8',
  });

  // Fast overhead streetlamps with light cones
  const fgScroll = -dir * timeSec * basePx * 0.94;
  const lampSpan = Math.max(220, Math.round(width * 0.32));
  drawLoopTiles(width, lampSpan, fgScroll, (x) => {
    const lx = x + lampSpan * 0.5;
    const postH = 128 * hScale;
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(lx, roadY - postH, 5 * hScale, postH);
    ctx.fillRect(lx, roadY - postH, 24 * hScale, 4 * hScale);

    // Glow bulb + soft light cone
    const bulbX = lx + 20 * hScale;
    const bulbY = roadY - postH + 4 * hScale;
    const cone = ctx.createRadialGradient(bulbX, bulbY, 2, bulbX, bulbY + 26 * hScale, 75 * hScale);
    cone.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
    cone.addColorStop(0.5, 'rgba(250, 204, 21, 0.14)');
    cone.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.arc(bulbX, bulbY + 20 * hScale, 75 * hScale, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawValleyHighway(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  speed: number,
  dir: number
) {
  const horizonY = Math.round(height * 0.46);
  const midY = Math.round(height * 0.62);
  const roadY = Math.round(height * 0.72);
  const basePx = Math.max(410, width * 0.72) * speed;

  // Bright valley morning sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, '#0ea5e9');
  sky.addColorStop(0.6, '#7dd3fc');
  sky.addColorStop(1, '#dcfce7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizonY + 8);

  // Drifting clouds
  const cloudScroll = -dir * timeSec * basePx * 0.08;
  drawLoopTiles(width, Math.max(240, width * 0.35), cloudScroll, (x, idx) => {
    const cy = horizonY * (0.24 + (idx % 3) * 0.16);
    drawSoftCloud(ctx, x + 50, cy, 0.9, 'rgba(255,255,255,0.88)');
  });

  // Far gentle emerald hills
  const farScroll = -dir * timeSec * basePx * 0.16;
  const hillSpan = Math.max(280, Math.round(width * 0.42));
  ctx.fillStyle = '#15803d';
  drawLoopTiles(width, hillSpan, farScroll, (x, idx) => {
    const hh = (52 + (idx % 2) * 24) * Math.max(0.75, height / 700);
    ctx.beginPath();
    ctx.moveTo(x, midY);
    ctx.quadraticCurveTo(x + hillSpan * 0.5, horizonY - hh, x + hillSpan, midY);
    ctx.lineTo(x + hillSpan, roadY);
    ctx.lineTo(x, roadY);
    ctx.closePath();
    ctx.fill();
  });

  // Midground lush meadow
  const meadow = ctx.createLinearGradient(0, midY - 24, 0, roadY);
  meadow.addColorStop(0, '#22c55e');
  meadow.addColorStop(1, '#16a34a');
  ctx.fillStyle = meadow;
  ctx.fillRect(0, midY - 12, width, roadY - midY + 16);

  // Scrolling wooden ranch fence
  const midScroll = -dir * timeSec * basePx * 0.5;
  ctx.fillStyle = '#fef3c7';
  drawLoopTiles(width, 64, midScroll, (x) => {
    ctx.fillRect(x + 12, roadY - 24, 5, 22);
    ctx.fillRect(x, roadY - 18, 64, 3);
    ctx.fillRect(x, roadY - 10, 64, 3);
  });

  // Country valley road
  const roadScroll = -dir * timeSec * basePx;
  drawHighwaySurface(ctx, width, height, roadY, roadScroll, {
    shoulderTopColor: '#4d7c0f',
    curbColor: '#a3e635',
    asphaltTop: '#3f3f46',
    asphaltBottom: '#27272a',
    dashColor: '#fef08a',
    edgeLineColor: '#ffffff',
  });

  // Fast passing leafy valley trees & wildflowers
  const fgScroll = -dir * timeSec * basePx * 0.92;
  const treeSpan = Math.max(210, Math.round(width * 0.3));
  const sc = Math.max(0.75, Math.min(1.45, height / 680));
  drawLoopTiles(width, treeSpan, fgScroll, (x, idx) => {
    const tx = x + treeSpan * 0.5;
    const ty = roadY - 3;
    const trunkH = (48 + (idx % 3) * 12) * sc;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(tx - 5 * sc, ty - trunkH, 10 * sc, trunkH);

    ctx.fillStyle = idx % 2 === 0 ? '#166534' : '#15803d';
    ctx.beginPath();
    ctx.arc(tx, ty - trunkH - 12 * sc, 28 * sc, 0, Math.PI * 2);
    ctx.arc(tx - 16 * sc, ty - trunkH - 2 * sc, 20 * sc, 0, Math.PI * 2);
    ctx.arc(tx + 16 * sc, ty - trunkH - 2 * sc, 20 * sc, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawMountainHighway(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  speed: number,
  dir: number
) {
  const horizonY = Math.round(height * 0.52);
  const roadY = Math.round(height * 0.72);
  const basePx = Math.max(430, width * 0.76) * speed;

  // Crisp alpine sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, '#1e3a8a');
  sky.addColorStop(0.6, '#3b82f6');
  sky.addColorStop(1, '#dbeafe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizonY + 8);

  // Far snow-capped mountain peaks
  const farScroll = -dir * timeSec * basePx * 0.16;
  const peakSpan = Math.max(260, Math.round(width * 0.4));
  const hScale = Math.max(0.75, height / 700);
  drawLoopTiles(width, peakSpan, farScroll, (x, idx) => {
    const ph = (135 + (idx % 3) * 35) * hScale;
    const peakX = x + peakSpan * 0.5;
    const peakY = roadY - ph;

    // Mountain rock body
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(x - 20, roadY);
    ctx.lineTo(peakX, peakY);
    ctx.lineTo(x + peakSpan + 20, roadY);
    ctx.closePath();
    ctx.fill();

    // Sunlit side
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(peakX, peakY);
    ctx.lineTo(x + peakSpan + 20, roadY);
    ctx.lineTo(peakX + 10, roadY);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(peakX, peakY);
    ctx.lineTo(peakX - peakSpan * 0.15, peakY + ph * 0.32);
    ctx.lineTo(peakX - 4, peakY + ph * 0.25);
    ctx.lineTo(peakX + peakSpan * 0.16, peakY + ph * 0.34);
    ctx.closePath();
    ctx.fill();
  });

  // Midground pine ridge
  const midScroll = -dir * timeSec * basePx * 0.42;
  const ridgeSpan = Math.max(180, Math.round(width * 0.26));
  ctx.fillStyle = '#1e3a2f';
  drawLoopTiles(width, ridgeSpan, midScroll, (x, idx) => {
    const rh = (55 + (idx % 2) * 18) * hScale;
    ctx.beginPath();
    ctx.moveTo(x, roadY);
    ctx.lineTo(x + ridgeSpan * 0.5, roadY - rh);
    ctx.lineTo(x + ridgeSpan, roadY);
    ctx.closePath();
    ctx.fill();
  });

  // Mountain pass highway + steel guardrail
  const roadScroll = -dir * timeSec * basePx;
  drawHighwaySurface(ctx, width, height, roadY, roadScroll, {
    shoulderTopColor: '#334155',
    curbColor: '#cbd5e1',
    asphaltTop: '#334155',
    asphaltBottom: '#0f172a',
    dashColor: '#fde047',
    edgeLineColor: '#f1f5f9',
  });

  // Guardrail beam
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, roadY - 12 * hScale, width, 4 * hScale);

  // Fast foreground alpine pines & guardrail posts
  const fgScroll = -dir * timeSec * basePx * 0.94;
  const propSpan = Math.max(170, Math.round(width * 0.24));
  drawLoopTiles(width, propSpan, fgScroll, (x, idx) => {
    // Guardrail post
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + 24, roadY - 14 * hScale, 5 * hScale, 14 * hScale);

    // Alpine pine tree
    const tx = x + propSpan * 0.62;
    const ty = roadY - 4;
    const th = (96 + (idx % 3) * 18) * hScale;
    ctx.fillStyle = '#451a03';
    ctx.fillRect(tx - 4 * hScale, ty - th * 0.25, 8 * hScale, th * 0.25);

    ctx.fillStyle = idx % 2 === 0 ? '#065f46' : '#064e3b';
    for (let tier = 0; tier < 3; tier++) {
      const baseTierY = ty - th * (0.2 + tier * 0.22);
      const halfW = (28 - tier * 6) * hScale;
      const tierH = th * 0.36;
      ctx.beginPath();
      ctx.moveTo(tx, baseTierY - tierH);
      ctx.lineTo(tx - halfW, baseTierY);
      ctx.lineTo(tx + halfW, baseTierY);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function drawCustomImageBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  meta: CustomDynamicBackgroundMeta | undefined,
  timeSec: number,
  speed: number,
  dir: number
) {
  if (!meta?.imageDataUrl) return;
  const src = customBgSourceCache.get(meta.imageDataUrl);
  if (!src) {
    void preloadCustomDynamicBgImage(meta.imageDataUrl);
    const fallback = ctx.createLinearGradient(0, 0, 0, height);
    fallback.addColorStop(0, '#0f172a');
    fallback.addColorStop(1, '#1e293b');
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  const axis: DynamicBackgroundAxis = meta.axis === 'vertical' ? 'vertical' : 'horizontal';
  const seamMode: DynamicBackgroundSeamMode = meta.seamMode || 'mirror';
  const tile = buildSeamlessTileCanvas(src, meta.imageDataUrl, seamMode, axis);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (axis === 'vertical') {
    const drawW = width;
    const drawH = Math.max(48, Math.round(tile.height * (width / Math.max(1, tile.width))));
    const basePx = Math.max(360, height * 0.72) * speed;
    const scrollY = -dir * timeSec * basePx;
    drawLoopTilesY(height, drawH, scrollY, (y) => {
      ctx.drawImage(tile, 0, Math.round(y), drawW, drawH + 1);
    });
    return;
  }

  const drawH = height;
  const drawW = Math.max(64, Math.round(tile.width * (height / Math.max(1, tile.height))));
  const basePx = Math.max(420, width * 0.75) * speed;

  if (!meta.parallaxBands) {
    const scrollX = -dir * timeSec * basePx;
    drawLoopTiles(width, drawW, scrollX, (x) => {
      ctx.drawImage(tile, Math.round(x), 0, drawW + 1, drawH);
    });
    return;
  }

  const horizonRatio = Math.max(0.1, Math.min(0.68, meta.horizonRatio ?? 0.36));
  const groundRatio = Math.max(horizonRatio + 0.1, Math.min(0.92, meta.groundRatio ?? 0.68));
  const y1 = Math.round(height * horizonRatio);
  const y2 = Math.round(height * groundRatio);
  const bandSpeeds = meta.bandSpeeds ?? [0.18, 0.55, 1.25];

  const bands: Array<{ top: number; bottom: number; rate: number }> = [
    { top: 0, bottom: y1, rate: Math.max(0.05, bandSpeeds[0] ?? 0.18) },
    { top: y1, bottom: y2, rate: Math.max(0.1, bandSpeeds[1] ?? 0.55) },
    { top: y2, bottom: height, rate: Math.max(0.2, bandSpeeds[2] ?? 1.25) },
  ];

  for (const band of bands) {
    const bandH = band.bottom - band.top;
    if (bandH <= 0) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, band.top, width, bandH);
    ctx.clip();
    const scrollBand = -dir * timeSec * basePx * band.rate;
    drawLoopTiles(width, drawW, scrollBand, (x) => {
      ctx.drawImage(tile, Math.round(x), 0, drawW + 1, drawH);
    });
    ctx.restore();
  }

  // Subtle atmospheric seam softening along the horizon and ground parallax planes
  const feather = Math.max(8, Math.round(height * 0.025));
  for (const splitY of [y1, y2]) {
    const grad = ctx.createLinearGradient(0, splitY - feather, 0, splitY + feather);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, splitY - feather, width, feather * 2);
  }
}

export function drawDynamicBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: DynamicBackgroundConfig,
  timeSec: number
) {
  if (!config.enabled || width <= 0 || height <= 0) return;

  const speed = Math.max(0.25, Math.min(5, config.speed ?? 2.0));
  const dir = config.direction === -1 ? -1 : 1;
  const opacity = Math.max(0.05, Math.min(1, config.opacity ?? 1));
  const roadY = Math.round(
    height *
      (config.presetId === 'custom-image' && config.customMeta
        ? config.customMeta.groundRatio
        : 0.72)
  );
  const fastScroll = -dir * timeSec * Math.max(430, width * 0.76) * speed;

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();

  switch (config.presetId) {
    case 'beach-highway':
      drawBeachHighway(ctx, width, height, timeSec, speed, dir);
      break;
    case 'desert-highway':
      drawDesertHighway(ctx, width, height, timeSec, speed, dir);
      break;
    case 'city-highway':
      drawCityHighway(ctx, width, height, timeSec, speed, dir);
      break;
    case 'valley-highway':
      drawValleyHighway(ctx, width, height, timeSec, speed, dir);
      break;
    case 'mountain-highway':
      drawMountainHighway(ctx, width, height, timeSec, speed, dir);
      break;
    case 'custom-image':
      drawCustomImageBackground(ctx, width, height, config.customMeta, timeSec, speed, dir);
      break;
  }

  if (config.motionBlurLines !== false) {
    const streakTint = config.presetId === 'city-highway' ? '#e0e7ff' : '#ffffff';
    const axis: DynamicBackgroundAxis =
      config.presetId === 'custom-image' && config.customMeta?.axis === 'vertical'
        ? 'vertical'
        : 'horizontal';
    drawSpeedMotionStreaks(ctx, width, height, roadY, fastScroll, speed, streakTint, axis);
  }

  ctx.restore();
}

export function createDynamicBackgroundThumbnailCanvas(
  presetId: DynamicBackgroundId,
  width = 320,
  height = 200
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) {
    drawDynamicBackground(
      ctx,
      width,
      height,
      {
        enabled: true,
        presetId,
        speed: 2.0,
        direction: 1,
        opacity: 1,
        motionBlurLines: true,
      },
      0.35
    );
  }
  return c;
}
