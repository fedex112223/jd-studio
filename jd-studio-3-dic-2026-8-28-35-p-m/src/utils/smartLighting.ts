import { Project, SelectionState, SmartLightMode } from '../types/animation';
import { registerBitmapCanvas } from './canvasRenderer';
import { captureLayerArtwork } from './transformMesh';

export interface SmartLightSource {
  id: string;
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
}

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
}

export interface SmartLightSession {
  analysis: SmartLightAnalysis;
  lights: SmartLightSource[];
  selectedLightId: string;
  mode: SmartLightMode;
  shadowDepth: number;
}

function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full || 'ffe8a3', 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
}

/**
 * Separable 1D box blur (2 passes approximates Gaussian cleanly in O(W*H)).
 */
function boxBlurFloat(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const diam = radius * 2 + 1;

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let dx = -radius; dx <= radius; dx++) {
      const cx = Math.max(0, Math.min(w - 1, dx));
      sum += src[row + cx];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / diam;
      const remX = Math.max(0, x - radius);
      const addX = Math.min(w - 1, x + radius + 1);
      sum += src[row + addX] - src[row + remX];
    }
  }

  // Vertical pass
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      const cy = Math.max(0, Math.min(h - 1, dy));
      sum += tmp[cy * w + x];
    }
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum / diam;
      const remY = Math.max(0, y - radius);
      const addY = Math.min(h - 1, y + radius + 1);
      sum += tmp[addY * w + x] - tmp[remY * w + x];
    }
  }

  return dst;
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
  const INF = 1e6;

  for (let sy = 0; sy < sh; sy++) {
    const oy = Math.min(bh - 1, Math.floor(sy / scale));
    for (let sx = 0; sx < sw; sx++) {
      const ox = Math.min(bw - 1, Math.floor(sx / scale));
      const a = srcRgba[(oy * bw + ox) * 4 + 3];
      dist[sy * sw + sx] = a > 20 ? INF : 0;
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
  const blurRadius = Math.max(2, Math.min(12, Math.round(Math.min(sw, sh) * 0.032)));
  const smoothD = boxBlurFloat(boxBlurFloat(dist, sw, sh, blurRadius), sw, sh, blurRadius);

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

      // Outward 2D normal points away from interior (opposite to distance gradient)
      const ox = -(dRight - dLeft) * 0.5;
      const oy = -(dDown - dUp) * 0.5;
      const dome = Math.min(1, smoothD[i] / Math.max(6, maxDist * 0.62));
      const oz = 0.36 + 1.25 * dome;
      const len = Math.hypot(ox, oy, oz) || 1;
      gNx[i] = ox / len;
      gNy[i] = oy / len;
      gNz[i] = oz / len;
    }
  }

  // Upsample normals & precompute per-pixel self-colored shadow + outline protection
  const totalPixels = bw * bh;
  const nxArr = new Float32Array(totalPixels);
  const nyArr = new Float32Array(totalPixels);
  const nzArr = new Float32Array(totalPixels);
  const outlineProtect = new Float32Array(totalPixels);
  const shadowRgba = new Uint8ClampedArray(totalPixels * 4);

  for (let y = 0; y < bh; y++) {
    const sy = Math.min(sh - 1, Math.floor(y * scale));
    for (let x = 0; x < bw; x++) {
      const idx = y * bw + x;
      const o = idx * 4;
      const a = srcRgba[o + 3];
      if (a <= 10) continue;

      const sx = Math.min(sw - 1, Math.floor(x * scale));
      const si = sy * sw + sx;
      nxArr[idx] = gNx[si];
      nyArr[idx] = gNy[si];
      nzArr[idx] = gNz[si];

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
      const distNorm = smoothD[si] / Math.max(1, maxDist);
      if (luma < 0.21 && chroma < 0.13 && distNorm < 0.26) {
        outlineProtect[idx] = 0.88;
      } else if (luma < 0.12 && chroma < 0.08) {
        outlineProtect[idx] = 0.65;
      }

      // Compute rich shadow in the drawing's OWN internal fill color
      let sr: number;
      let sg: number;
      let sb: number;
      if (luma > 0.82 && chroma < 0.14) {
        // Pale / white fills (e.g. clouds): cool sky-lavender shadow instead of muddy gray
        sr = Math.round(r * 0.72);
        sg = Math.round(g * 0.78);
        sb = Math.round(b * 0.91);
      } else {
        // Self-multiply with slight cool shift so colors deepen cleanly in their own hue
        sr = Math.round(r * (0.24 + 0.48 * rn));
        sg = Math.round(g * (0.22 + 0.45 * gn));
        sb = Math.round(b * (0.31 + 0.47 * bn));
      }

      shadowRgba[o] = sr;
      shadowRgba[o + 1] = sg;
      shadowRgba[o + 2] = sb;
      shadowRgba[o + 3] = a;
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
    intensity: 1,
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
    },
    lights: [defaultLight],
    selectedLightId: defaultLight.id,
    mode: 'soft',
    shadowDepth: 0.75,
  };

  renderSmartLightPreview(session);
  return session;
}

export function renderSmartLightPreview(session: SmartLightSession) {
  const { analysis, lights, mode, shadowDepth } = session;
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
  } = analysis;

  const bw = bounds.width;
  const bh = bounds.height;
  const bx = bounds.x;
  const by = bounds.y;
  const out = outputImageData.data;

  const parsedLights = lights.map((l) => {
    const [lr, lg, lb] = hexToRgbNorm(l.color);
    return {
      x: l.x,
      y: l.y,
      z: Math.max(95, l.radius * 0.42),
      invReach: 1 / Math.max(45, l.radius * 1.38),
      lr,
      lg,
      lb,
      intensity: l.intensity,
    };
  });

  for (let y = 0; y < bh; y++) {
    const py = by + y;
    const rowOff = y * bw;
    for (let x = 0; x < bw; x++) {
      const idx = rowOff + x;
      const o = idx * 4;
      const a = srcRgba[o + 3];
      if (a === 0) {
        out[o + 3] = 0;
        continue;
      }

      const px = bx + x;
      const nx = nxArr[idx];
      const ny = nyArr[idx];
      const nz = nzArr[idx];

      let totalLight = 0;
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let maxSpec = 0;

      for (let li = 0; li < parsedLights.length; li++) {
        const L = parsedLights[li];
        const vx = L.x - px;
        const vy = L.y - py;
        const vz = L.z;
        const dist2d = Math.hypot(vx, vy);
        const vLen = Math.hypot(dist2d, vz) || 1;

        const ndotl = (nx * vx + ny * vy + nz * vz) / vLen;
        const reach = Math.max(0, 1 - dist2d * L.invReach);
        const falloff = 0.22 + 0.78 * (reach * reach * (3 - 2 * reach));

        // Combine surface angle + proximity to lightbulb
        const contrib = Math.max(0, (ndotl * 0.56 + 0.44) * falloff * L.intensity);
        totalLight += contrib;

        // Rim / specular lift when close and facing the bulb
        const spec = Math.max(0, ndotl) * reach * reach * L.intensity;
        if (spec > maxSpec) maxSpec = spec;

        accR += L.lr * contrib;
        accG += L.lg * contrib;
        accB += L.lb * contrib;
      }

      const normR = totalLight > 1e-4 ? Math.min(1.2, accR / totalLight) : 1;
      const normG = totalLight > 1e-4 ? Math.min(1.2, accG / totalLight) : 1;
      const normB = totalLight > 1e-4 ? Math.min(1.2, accB / totalLight) : 1;

      const r = srcRgba[o];
      const g = srcRgba[o + 1];
      const b = srcRgba[o + 2];

      let outR = r;
      let outG = g;
      let outB = b;

      if (mode === 'cel') {
        if (totalLight < 0.36) {
          // Crisp self-colored cel shadow
          const sMix = shadowDepth * 0.92;
          outR = r + (shadowRgba[o] - r) * sMix;
          outG = g + (shadowRgba[o + 1] - g) * sMix;
          outB = b + (shadowRgba[o + 2] - b) * sMix;
        } else if (totalLight > 0.66) {
          // Crisp cel highlight tinted by lightbulb
          const hiMix = Math.min(0.72, 0.34 + maxSpec * 0.42);
          const targetR = Math.min(255, r + (255 - r) * 0.72 * normR);
          const targetG = Math.min(255, g + (255 - g) * 0.72 * normG);
          const targetB = Math.min(255, b + (255 - b) * 0.72 * normB);
          outR = r + (targetR - r) * hiMix;
          outG = g + (targetG - g) * hiMix;
          outB = b + (targetB - b) * hiMix;
        }
      } else {
        // Soft smooth volumetric lighting + self-colored shadow
        if (totalLight < 0.48) {
          const sFactor = smoothstep(0.48, 0.08, totalLight) * shadowDepth;
          outR = r + (shadowRgba[o] - r) * sFactor;
          outG = g + (shadowRgba[o + 1] - g) * sFactor;
          outB = b + (shadowRgba[o + 2] - b) * sFactor;
        } else {
          const hFactor = smoothstep(0.48, 0.95, totalLight);
          const lift = Math.min(0.85, hFactor * 0.45 + maxSpec * 0.48);
          const targetR = Math.min(255, r + (255 - r) * 0.78 * normR);
          const targetG = Math.min(255, g + (255 - g) * 0.78 * normG);
          const targetB = Math.min(255, b + (255 - b) * 0.78 * normB);
          outR = r + (targetR - r) * lift;
          outG = g + (targetG - g) * lift;
          outB = b + (targetB - b) * lift;
        }
      }

      // Preserve crisp dark lineart outlines
      const prot = outlineProtect[idx];
      if (prot > 0) {
        outR = outR + (r - outR) * prot;
        outG = outG + (g - outG) * prot;
        outB = outB + (b - outB) * prot;
      }

      out[o] = Math.max(0, Math.min(255, Math.round(outR)));
      out[o + 1] = Math.max(0, Math.min(255, Math.round(outG)));
      out[o + 2] = Math.max(0, Math.min(255, Math.round(outB)));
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

    // Soft radial ambient glow on the canvas overlay
    const grad = ctx.createRadialGradient(
      light.x,
      light.y,
      bulbR * 0.4,
      light.x,
      light.y,
      light.radius
    );
    grad.addColorStop(0, `${light.color}55`);
    grad.addColorStop(0.4, `${light.color}1e`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
    ctx.fill();

    // Dashed reach circle
    ctx.save();
    ctx.strokeStyle = isSel ? 'rgba(245, 158, 11, 0.78)' : 'rgba(245, 158, 11, 0.35)';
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

    // Lightbulb rays
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.4 * scaleFactor;
    ctx.lineCap = 'round';
    for (let r = 0; r < 8; r++) {
      const ang = (r / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(light.x + Math.cos(ang) * (bulbR + 4 * scaleFactor), light.y + Math.sin(ang) * (bulbR + 4 * scaleFactor));
      ctx.lineTo(light.x + Math.cos(ang) * (bulbR + 11 * scaleFactor), light.y + Math.sin(ang) * (bulbR + 11 * scaleFactor));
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
  shadowDepth: number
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
