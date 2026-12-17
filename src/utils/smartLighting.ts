import { Project, SelectionState, SmartLightMode } from '../types/animation';
import { registerBitmapCanvas } from './canvasRenderer';
import {
  boxBlurFloat,
  clamp01,
  computeHeightfieldShadowMap,
  createDefaultSmartLightSettings,
  hexToRgbNorm,
  PreparedLight,
  sampleBilinearFloat,
  shadeLitPixel,
  SMART_LIGHT_PRESETS,
  SmartLightSceneSettings,
  SmartLightSource,
} from './smartLightingPure';
import { captureLayerArtwork } from './transformMesh';

export type { SmartLightSource, SmartLightSceneSettings };
export { SMART_LIGHT_PRESETS, createDefaultSmartLightSettings };

export interface SmartLightAnalysis {
  layerId: string;
  bounds: { x: number; y: number; width: number; height: number };
  hadSelection: boolean;
  selection: SelectionState | null;
  srcRgba: Uint8ClampedArray;
  outputCanvas: HTMLCanvasElement;
  outputCtx: CanvasRenderingContext2D;
  outputImageData: ImageData;
  /** Per-pixel surface normal & outline protection at full crop resolution */
  nxArr: Float32Array;
  nyArr: Float32Array;
  nzArr: Float32Array;
  outlineProtect: Float32Array;
  shadowRgba: Uint8ClampedArray;
  /** Downscaled heightfield grid for fast 2D ray-marched cast shadows */
  shadowSw: number;
  shadowSh: number;
  shadowScale: number;
  heightNormGrid: Float32Array;
  opaqueGrid: Uint8Array;
  shadowMapCache: Map<string, Float32Array>;
}

export interface SmartLightSession {
  analysis: SmartLightAnalysis;
  lights: SmartLightSource[];
  selectedLightId: string;
  mode: SmartLightMode;
  shadowDepth: number;
  settings: SmartLightSceneSettings;
}

export function createSmartLightSession(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  selection: SelectionState | null
): SmartLightSession | null {
  const captured = captureLayerArtwork(project, frameIndex, preferredLayerId, selection);
  if (!captured) return null;

  const { canvas: crop, layerId, bounds, hadSelection } = captured;
  const bw = bounds.width;
  const bh = bounds.height;
  const cropCtx = crop.getContext('2d');
  if (!cropCtx) return null;

  const srcImg = cropCtx.getImageData(0, 0, bw, bh);
  const srcRgba = srcImg.data;

  // Compute smooth Euclidean-like chamfer distance field on grid capped at 460px max dim
  const maxDim = Math.max(bw, bh);
  const scale = maxDim > 460 ? 460 / maxDim : 1;
  const sw = Math.max(8, Math.round(bw * scale));
  const sh = Math.max(8, Math.round(bh * scale));

  const dist = new Float32Array(sw * sh);
  const lumaGrid = new Float32Array(sw * sh);
  const INF = 1e6;

  for (let sy = 0; sy < sh; sy++) {
    const oy = Math.min(bh - 1, Math.floor(sy / scale));
    for (let sx = 0; sx < sw; sx++) {
      const ox = Math.min(bw - 1, Math.floor(sx / scale));
      const o = (oy * bw + ox) * 4;
      const a = srcRgba[o + 3];
      dist[sy * sw + sx] = a > 20 ? INF : 0;
      if (a > 20) {
        lumaGrid[sy * sw + sx] = (0.299 * srcRgba[o] + 0.587 * srcRgba[o + 1] + 0.114 * srcRgba[o + 2]) / 255;
      }
    }
  }

  // Forward pass (3x3 Chamfer weights: 1, sqrt(2))
  const SQRT2 = 1.4142135;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const i = y * sw + x;
      let d = dist[i];
      if (d === 0) continue;
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) {
        d = Math.min(d, dist[i - sw] + 1);
        if (x > 0) d = Math.min(d, dist[i - sw - 1] + SQRT2);
        if (x < sw - 1) d = Math.min(d, dist[i - sw + 1] + SQRT2);
      }
      dist[i] = d;
    }
  }

  // Backward pass
  let maxDist = 1;
  for (let y = sh - 1; y >= 0; y--) {
    for (let x = sw - 1; x >= 0; x--) {
      const i = y * sw + x;
      let d = dist[i];
      if (d > 0) {
        if (x < sw - 1) d = Math.min(d, dist[i + 1] + 1);
        if (y < sh - 1) {
          d = Math.min(d, dist[i + sw] + 1);
          if (x > 0) d = Math.min(d, dist[i + sw - 1] + SQRT2);
          if (x < sw - 1) d = Math.min(d, dist[i + sw + 1] + SQRT2);
        }
        dist[i] = d;
        if (d < INF && d > maxDist) maxDist = d;
      }
    }
  }

  // Smooth the distance field twice for organic 3D surface normals
  const blurRadius = Math.max(2, Math.min(14, Math.round(Math.min(sw, sh) * 0.036)));
  const smoothD = boxBlurFloat(boxBlurFloat(dist, sw, sh, blurRadius), sw, sh, blurRadius);
  const smoothLuma = boxBlurFloat(lumaGrid, sw, sh, 2);

  const gNx = new Float32Array(sw * sh);
  const gNy = new Float32Array(sw * sh);
  const gNz = new Float32Array(sw * sh);

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const i = y * sw + x;
      const dLeft = x > 0 ? smoothD[i - 1] : 0;
      const dRight = x < sw - 1 ? smoothD[i + 1] : 0;
      const dUp = y > 0 ? smoothD[i - sw] : 0;
      const dDown = y < sh - 1 ? smoothD[i + sw] : 0;

      // Subtle micro-relief from tonal folds on interior fills
      const lLeft = x > 0 ? smoothLuma[i - 1] : smoothLuma[i];
      const lRight = x < sw - 1 ? smoothLuma[i + 1] : smoothLuma[i];
      const lUp = y > 0 ? smoothLuma[i - sw] : smoothLuma[i];
      const lDown = y < sh - 1 ? smoothLuma[i + sw] : smoothLuma[i];
      const interiorFade = clamp01(smoothD[i] / Math.max(4, maxDist * 0.25));

      // Outward 2D normal points away from interior (opposite to distance gradient)
      const ox = -(dRight - dLeft) * 0.55 - (lRight - lLeft) * 1.45 * interiorFade;
      const oy = -(dDown - dUp) * 0.55 - (lDown - lUp) * 1.45 * interiorFade;
      const dome = Math.min(1, smoothD[i] / Math.max(6, maxDist * 0.6));
      const oz = 0.34 + 1.28 * Math.pow(dome, 0.86);
      const len = Math.hypot(ox, oy, oz) || 1;
      gNx[i] = ox / len;
      gNy[i] = oy / len;
      gNz[i] = oz / len;
    }
  }

  // Bilinearly upsample normals & precompute per-pixel self-colored shadow + outline protection
  const totalPixels = bw * bh;
  const nxArr = new Float32Array(totalPixels);
  const nyArr = new Float32Array(totalPixels);
  const nzArr = new Float32Array(totalPixels);
  const outlineProtect = new Float32Array(totalPixels);
  const shadowRgba = new Uint8ClampedArray(totalPixels * 4);

  for (let y = 0; y < bh; y++) {
    const fy = y * scale;
    for (let x = 0; x < bw; x++) {
      const idx = y * bw + x;
      const o = idx * 4;
      const a = srcRgba[o + 3];
      if (a <= 10) continue;

      const fx = x * scale;
      const bnx = sampleBilinearFloat(gNx, sw, sh, fx, fy);
      const bny = sampleBilinearFloat(gNy, sw, sh, fx, fy);
      const bnz = sampleBilinearFloat(gNz, sw, sh, fx, fy);
      const nLen = Math.hypot(bnx, bny, bnz) || 1;
      nxArr[idx] = bnx / nLen;
      nyArr[idx] = bny / nLen;
      nzArr[idx] = bnz / nLen;

      const r = srcRgba[o];
      const g = srcRgba[o + 1];
      const b = srcRgba[o + 2];

      const rn = r / 255;
      const gn = g / 255;
      const bn = b / 255;
      const luma = 0.299 * rn + 0.587 * gn + 0.114 * bn;
      const maxC = Math.max(rn, gn, bn);
      const minC = Math.min(rn, gn, bn);
      const chroma = maxC - minC;

      // Protect thin dark outlines (e.g. black lineart around fills) while keeping big dark fills reactive
      const sx = Math.min(sw - 1, Math.floor(fx));
      const sy = Math.min(sh - 1, Math.floor(fy));
      const distNorm = smoothD[sy * sw + sx] / Math.max(1, maxDist);
      if (luma < 0.21 && chroma < 0.13 && distNorm < 0.26) {
        outlineProtect[idx] = 0.9;
      } else if (luma < 0.12 && chroma < 0.08) {
        outlineProtect[idx] = 0.68;
      }

      // Compute rich shadow in the drawing's OWN internal fill color
      let sr: number;
      let sg: number;
      let sb: number;
      if (luma > 0.82 && chroma < 0.14) {
        sr = Math.round(r * 0.70);
        sg = Math.round(g * 0.76);
        sb = Math.round(b * 0.92);
      } else {
        sr = Math.round(r * (0.22 + 0.46 * rn));
        sg = Math.round(g * (0.20 + 0.44 * gn));
        sb = Math.round(b * (0.32 + 0.48 * bn));
      }

      shadowRgba[o] = sr;
      shadowRgba[o + 1] = sg;
      shadowRgba[o + 2] = sb;
      shadowRgba[o + 3] = a;
    }
  }

  // Build compact <= 180px heightfield grid for real-time 2D ray-marched cast shadows
  const shadowScale = maxDim > 180 ? 180 / maxDim : 1;
  const shadowSw = Math.max(8, Math.round(bw * shadowScale));
  const shadowSh = Math.max(8, Math.round(bh * shadowScale));
  const heightNormGrid = new Float32Array(shadowSw * shadowSh);
  const opaqueGrid = new Uint8Array(shadowSw * shadowSh);

  for (let y = 0; y < shadowSh; y++) {
    const fy = (y / shadowScale) * scale;
    const oy = Math.min(bh - 1, Math.floor(y / shadowScale));
    for (let x = 0; x < shadowSw; x++) {
      const fx = (x / shadowScale) * scale;
      const ox = Math.min(bw - 1, Math.floor(x / shadowScale));
      const si = y * shadowSw + x;
      const a = srcRgba[(oy * bw + ox) * 4 + 3];
      opaqueGrid[si] = a > 20 ? 1 : 0;
      if (a > 20) {
        const dVal = sampleBilinearFloat(smoothD, sw, sh, fx, fy);
        heightNormGrid[si] = clamp01(dVal / Math.max(1, maxDist));
      }
    }
  }

  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = bw;
  outputCanvas.height = bh;
  const outputCtx = outputCanvas.getContext('2d');
  if (!outputCtx) return null;
  const outputImageData = outputCtx.createImageData(bw, bh);

  const defaultLight: SmartLightSource = {
    id: `light-${Date.now()}`,
    x: Math.max(48, Math.round(bounds.x - Math.min(90, project.width * 0.08))),
    y: Math.max(48, Math.round(bounds.y - Math.min(90, project.height * 0.08))),
    radius: Math.max(240, Math.round(Math.max(bw, bh) * 1.45)),
    color: '#ffe8a3',
    intensity: 1.1,
    elevation: 0.48,
    hardness: 0.55,
  };

  const session: SmartLightSession = {
    analysis: {
      layerId,
      bounds,
      hadSelection,
      selection,
      srcRgba,
      outputCanvas,
      outputCtx,
      outputImageData,
      nxArr,
      nyArr,
      nzArr,
      outlineProtect,
      shadowRgba,
      shadowSw,
      shadowSh,
      shadowScale,
      heightNormGrid,
      opaqueGrid,
      shadowMapCache: new Map<string, Float32Array>(),
    },
    lights: [defaultLight],
    selectedLightId: defaultLight.id,
    mode: 'soft',
    shadowDepth: 0.78,
    settings: createDefaultSmartLightSettings(),
  };

  renderSmartLightPreview(session);
  return session;
}

export function renderSmartLightPreview(session: SmartLightSession) {
  const { analysis, lights, mode, shadowDepth } = session;
  const settings = session.settings || createDefaultSmartLightSettings();
  const {
    bounds,
    srcRgba,
    shadowRgba,
    nxArr,
    nyArr,
    nzArr,
    outlineProtect,
    outputCtx,
    outputImageData,
    shadowSw,
    shadowSh,
    shadowScale,
    heightNormGrid,
    opaqueGrid,
    shadowMapCache,
  } = analysis;

  const bw = bounds.width;
  const bh = bounds.height;
  const bx = bounds.x;
  const by = bounds.y;
  const out = outputImageData.data;

  const useCastShadows = settings.castShadows > 0.02;

  const parsedLights: PreparedLight[] = lights.map((l) => {
    const [lr, lg, lb] = hexToRgbNorm(l.color);
    const elev = Math.max(0.14, Math.min(1.8, l.elevation ?? 0.48));
    const zWorld = Math.max(48, l.radius * elev);
    let occGrid: Float32Array | null = null;

    if (useCastShadows) {
      const gx = (l.x - bx) * shadowScale;
      const gy = (l.y - by) * shadowScale;
      const gz = Math.max(0.28, elev * 2.1);
      const cacheKey = `${Math.round(gx * 2)},${Math.round(gy * 2)},${Math.round(gz * 20)}`;
      occGrid = shadowMapCache.get(cacheKey) || null;
      if (!occGrid) {
        occGrid = computeHeightfieldShadowMap(
          heightNormGrid,
          opaqueGrid,
          shadowSw,
          shadowSh,
          gx,
          gy,
          gz
        );
        if (shadowMapCache.size > 24) {
          const oldest = shadowMapCache.keys().next().value;
          if (oldest !== undefined) shadowMapCache.delete(oldest);
        }
        shadowMapCache.set(cacheKey, occGrid);
      }
    }

    return {
      x: l.x,
      y: l.y,
      z: zWorld,
      invReach: 1 / Math.max(45, l.radius * 1.38),
      lr,
      lg,
      lb,
      intensity: l.intensity,
      hardness: l.hardness ?? 0.55,
      occGrid,
    };
  });

  for (let y = 0; y < bh; y++) {
    const py = by + y;
    const gy = y * shadowScale;
    const rowOff = y * bw;
    for (let x = 0; x < bw; x++) {
      const idx = rowOff + x;
      const o = idx * 4;
      const a = srcRgba[o + 3];
      if (a === 0) {
        out[o + 3] = 0;
        continue;
      }

      const [outR, outG, outB] = shadeLitPixel(
        {
          r: srcRgba[o],
          g: srcRgba[o + 1],
          b: srcRgba[o + 2],
          shadowR: shadowRgba[o],
          shadowG: shadowRgba[o + 1],
          shadowB: shadowRgba[o + 2],
          nx: nxArr[idx],
          ny: nyArr[idx],
          nz: nzArr[idx],
          px: bx + x,
          py,
          outlineProtect: outlineProtect[idx],
        },
        parsedLights,
        mode,
        shadowDepth,
        settings,
        useCastShadows ? { gx: x * shadowScale, gy, sw: shadowSw, sh: shadowSh } : undefined
      );

      out[o] = outR;
      out[o + 1] = outG;
      out[o + 2] = outB;
      out[o + 3] = a;
    }
  }

  outputCtx.putImageData(outputImageData, 0, 0);
}

export function drawSmartLightOverlay(
  ctx: CanvasRenderingContext2D,
  lights: SmartLightSource[],
  selectedLightId: string,
  canvasWidth: number,
  activeHandle: string | null
) {
  const scaleFactor = Math.max(1, canvasWidth / 850);
  const bulbR = 17 * scaleFactor;

  ctx.save();
  for (const light of lights) {
    const isSel = light.id === selectedLightId;
    const intenAlpha = Math.max(0.2, Math.min(1, light.intensity * 0.52));

    // Soft radial ambient glow on the canvas overlay
    const grad = ctx.createRadialGradient(
      light.x,
      light.y,
      bulbR * 0.35,
      light.x,
      light.y,
      light.radius
    );
    const [lr, lg, lb] = hexToRgbNorm(light.color);
    const r255 = Math.round(lr * 255);
    const g255 = Math.round(lg * 255);
    const b255 = Math.round(lb * 255);
    grad.addColorStop(0, `rgba(${r255}, ${g255}, ${b255}, ${Math.min(0.48, intenAlpha).toFixed(2)})`);
    grad.addColorStop(0.4, `rgba(${r255}, ${g255}, ${b255}, ${(intenAlpha * 0.32).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
    ctx.fill();

    // Dashed reach circle
    ctx.save();
    ctx.strokeStyle = isSel ? 'rgba(245, 158, 11, 0.82)' : 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = (isSel ? 2.2 : 1.4) * scaleFactor;
    ctx.setLineDash([8 * scaleFactor, 6 * scaleFactor]);
    ctx.beginPath();
    ctx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Radius resize knob on right edge of ring for active light
    if (isSel) {
      const kx = light.x + light.radius;
      const ky = light.y;
      ctx.beginPath();
      ctx.arc(kx, ky, 9 * scaleFactor, 0, Math.PI * 2);
      ctx.fillStyle = activeHandle === `radius:${light.id}` ? '#2563eb' : '#f59e0b';
      ctx.fill();
      ctx.lineWidth = 2.5 * scaleFactor;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }

    // Lightbulb rays scaled gently by intensity
    const rayReach = (8 + Math.min(10, light.intensity * 4.5)) * scaleFactor;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.3 * scaleFactor;
    ctx.lineCap = 'round';
    for (let r = 0; r < 8; r++) {
      const ang = (r / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(
        light.x + Math.cos(ang) * (bulbR + 4 * scaleFactor),
        light.y + Math.sin(ang) * (bulbR + 4 * scaleFactor)
      );
      ctx.lineTo(
        light.x + Math.cos(ang) * (bulbR + rayReach),
        light.y + Math.sin(ang) * (bulbR + rayReach)
      );
      ctx.stroke();
    }

    // Foquito badge circle
    ctx.beginPath();
    ctx.arc(light.x, light.y, bulbR, 0, Math.PI * 2);
    ctx.fillStyle = light.color;
    ctx.fill();
    ctx.lineWidth = 3 * scaleFactor;
    ctx.strokeStyle = isSel ? '#f59e0b' : '#ffffff';
    ctx.stroke();

    // Inner bulb filament drawing
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2 * scaleFactor;
    ctx.beginPath();
    ctx.arc(light.x, light.y - 2 * scaleFactor, bulbR * 0.42, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(light.x - bulbR * 0.22, light.y + bulbR * 0.42);
    ctx.lineTo(light.x + bulbR * 0.22, light.y + bulbR * 0.42);
    ctx.stroke();
  }
  ctx.restore();
}

export function bakeSmartLightSession(session: SmartLightSession): {
  dataUrl: string;
  canvas: HTMLCanvasElement;
} {
  const { outputCanvas } = session.analysis;
  const copy = document.createElement('canvas');
  copy.width = outputCanvas.width;
  copy.height = outputCanvas.height;
  const ctx = copy.getContext('2d');
  if (ctx) {
    ctx.drawImage(outputCanvas, 0, 0);
  }
  const dataUrl = copy.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, copy);
  return { dataUrl, canvas: copy };
}

export function applySmartLightToFrame(
  project: Project,
  frameIndex: number,
  layerId: string,
  selection: SelectionState | null,
  lights: SmartLightSource[],
  mode: SmartLightMode,
  shadowDepth: number,
  settings?: SmartLightSceneSettings
): {
  dataUrl: string;
  canvas: HTMLCanvasElement;
  bounds: { x: number; y: number; width: number; height: number };
  layerId: string;
  hadSelection: boolean;
  selection: SelectionState | null;
} | null {
  const session = createSmartLightSession(project, frameIndex, layerId, selection);
  if (!session) return null;

  session.lights = lights.map((l) => ({ ...l }));
  session.selectedLightId = lights[0]?.id || session.selectedLightId;
  session.mode = mode;
  session.shadowDepth = shadowDepth;
  if (settings) {
    session.settings = { ...settings };
  }

  renderSmartLightPreview(session);
  const { dataUrl, canvas } = bakeSmartLightSession(session);
  return {
    dataUrl,
    canvas,
    bounds: session.analysis.bounds,
    layerId: session.analysis.layerId,
    hadSelection: session.analysis.hadSelection,
    selection: session.analysis.selection,
  };
}
