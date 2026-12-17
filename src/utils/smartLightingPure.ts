import { SmartLightMode, SmartLightShadowTint } from '../types/animation';

export interface SmartLightSource {
  id: string;
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
  elevation?: number;
  hardness?: number;
}

export interface SmartLightSceneSettings {
  ambientLevel: number;
  specularStrength: number;
  rimStrength: number;
  reliefDepth: number;
  castShadows: number;
  softness: number;
  shadowTint: SmartLightShadowTint;
}

export function createDefaultSmartLightSettings(): SmartLightSceneSettings {
  return {
    ambientLevel: 0.22,
    specularStrength: 0.58,
    rimStrength: 0.55,
    reliefDepth: 1.05,
    castShadows: 0.68,
    softness: 0.52,
    shadowTint: 'auto',
  };
}

export interface SmartLightPreset {
  id: string;
  label: string;
  mode: SmartLightMode;
  shadowDepth: number;
  settings: SmartLightSceneSettings;
  elevation: number;
}

export const SMART_LIGHT_PRESETS: SmartLightPreset[] = [
  {
    id: 'studio',
    label: 'Estudio Pro',
    mode: 'soft',
    shadowDepth: 0.72,
    elevation: 0.68,
    settings: {
      ambientLevel: 0.26,
      specularStrength: 0.55,
      rimStrength: 0.52,
      reliefDepth: 1.0,
      castShadows: 0.55,
      softness: 0.6,
      shadowTint: 'auto',
    },
  },
  {
    id: 'dramatic',
    label: 'Cine Dramático',
    mode: 'cinematic',
    shadowDepth: 0.9,
    elevation: 0.34,
    settings: {
      ambientLevel: 0.08,
      specularStrength: 0.85,
      rimStrength: 0.95,
      reliefDepth: 1.35,
      castShadows: 0.88,
      softness: 0.35,
      shadowTint: 'cool',
    },
  },
  {
    id: 'anime-cel',
    label: 'Anime Cel',
    mode: 'cel',
    shadowDepth: 0.8,
    elevation: 0.55,
    settings: {
      ambientLevel: 0.18,
      specularStrength: 0.65,
      rimStrength: 0.78,
      reliefDepth: 1.1,
      castShadows: 0.72,
      softness: 0.2,
      shadowTint: 'cool',
    },
  },
  {
    id: 'rim-neon',
    label: 'Contraluz Rim',
    mode: 'cinematic',
    shadowDepth: 0.88,
    elevation: 0.24,
    settings: {
      ambientLevel: 0.12,
      specularStrength: 0.95,
      rimStrength: 1.25,
      reliefDepth: 1.2,
      castShadows: 0.75,
      softness: 0.42,
      shadowTint: 'cool',
    },
  },
  {
    id: 'sunset-warm',
    label: 'Cálido Rasante',
    mode: 'soft',
    shadowDepth: 0.78,
    elevation: 0.3,
    settings: {
      ambientLevel: 0.2,
      specularStrength: 0.62,
      rimStrength: 0.8,
      reliefDepth: 1.15,
      castShadows: 0.8,
      softness: 0.48,
      shadowTint: 'warm',
    },
  },
];

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function clampRange(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const denom = edge1 - edge0;
  if (Math.abs(denom) < 1e-6) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / denom);
  return t * t * (3 - 2 * t);
}

export function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = (hex || '#ffe8a3').replace('#', '');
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

export function boxBlurFloat(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  const r = Math.max(1, Math.round(radius));
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const diam = r * 2 + 1;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let dx = -r; dx <= r; dx++) {
      const cx = dx < 0 ? 0 : dx >= w ? w - 1 : dx;
      sum += src[row + cx];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / diam;
      const remX = x - r < 0 ? 0 : x - r;
      const addX = x + r + 1 >= w ? w - 1 : x + r + 1;
      sum += src[row + addX] - src[row + remX];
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

export function sampleBilinearFloat(
  grid: Float32Array,
  w: number,
  h: number,
  fx: number,
  fy: number
): number {
  const cx = clampRange(fx, 0, w - 1);
  const cy = clampRange(fy, 0, h - 1);
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const x1 = x0 + 1 < w ? x0 + 1 : x0;
  const y1 = y0 + 1 < h ? y0 + 1 : y0;
  const tx = cx - x0;
  const ty = cy - y0;
  const v00 = grid[y0 * w + x0];
  const v10 = grid[y0 * w + x1];
  const v01 = grid[y1 * w + x0];
  const v11 = grid[y1 * w + x1];
  return (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty;
}

/**
 * Computes soft ray-marched heightfield self-shadowing (1 = lit, 0 = occluded)
 * from a light source in grid coordinates.
 */
export function computeHeightfieldShadowMap(
  heightNorm: Float32Array,
  opaqueMask: Uint8Array,
  sw: number,
  sh: number,
  lightGridX: number,
  lightGridY: number,
  lightVirtualZ: number
): Float32Array {
  const occ = new Float32Array(sw * sh);
  occ.fill(1);
  const steps = 12;
  const maxStepLen = Math.max(10, Math.min(sw, sh) * 0.48);

  for (let y = 0; y < sh; y++) {
    const row = y * sw;
    for (let x = 0; x < sw; x++) {
      const idx = row + x;
      if (!opaqueMask[idx]) continue;

      const h0 = heightNorm[idx];
      const dx = lightGridX - x;
      const dy = lightGridY - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 2.2) continue;

      const marchDist = Math.min(dist, maxStepLen);
      const stepX = (dx / dist) * (marchDist / steps);
      const stepY = (dy / dist) * (marchDist / steps);

      let minVis = 1;
      // Start marching slightly past the current pixel to avoid self-intersection
      for (let s = 1; s <= steps; s++) {
        const u = s / steps;
        const sx = x + stepX * s;
        const sy = y + stepY * s;
        if (sx < 0 || sy < 0 || sx >= sw - 1 || sy >= sh - 1) break;

        const ix = Math.round(sx);
        const iy = Math.round(sy);
        const si = iy * sw + ix;
        if (!opaqueMask[si]) continue;

        const hSample = heightNorm[si];
        // Ray height rises from surface height h0 toward light virtual Z along dist
        const rayT = (u * marchDist) / dist;
        const rayZ = h0 + (lightVirtualZ - h0) * rayT;
        const penumbra = hSample - rayZ;
        if (penumbra > 0.012) {
          // Soft shadow strength decays with distance from blocker (realistic umbra -> penumbra)
          const block = clamp01(penumbra * (4.8 - 2.4 * u));
          const vis = 1 - block * 0.88;
          if (vis < minVis) minVis = vis;
          if (minVis <= 0.12) break;
        }
      }
      occ[idx] = minVis;
    }
  }

  return boxBlurFloat(occ, sw, sh, 1);
}

export interface PixelShadeInput {
  r: number;
  g: number;
  b: number;
  shadowR: number;
  shadowG: number;
  shadowB: number;
  nx: number;
  ny: number;
  nz: number;
  px: number;
  py: number;
  outlineProtect: number;
}

export interface PreparedLight {
  x: number;
  y: number;
  z: number;
  invReach: number;
  lr: number;
  lg: number;
  lb: number;
  intensity: number;
  hardness: number;
  occGrid: Float32Array | null;
}

export function applyShadowTintToBase(
  sr: number,
  sg: number,
  sb: number,
  baseR: number,
  baseG: number,
  baseB: number,
  tintMode: SmartLightShadowTint
): [number, number, number] {
  if (tintMode === 'cool') {
    return [
      Math.round(sr * 0.72 + baseR * 0.08),
      Math.round(sg * 0.80 + baseG * 0.10),
      Math.round(Math.min(255, sb * 1.16 + baseB * 0.18 + 10)),
    ];
  }
  if (tintMode === 'warm') {
    return [
      Math.round(Math.min(255, sr * 1.12 + baseR * 0.12 + 8)),
      Math.round(sg * 0.88 + baseG * 0.08),
      Math.round(sb * 0.68),
    ];
  }
  if (tintMode === 'neutral') {
    const lum = 0.299 * baseR + 0.587 * baseG + 0.114 * baseB;
    const d = Math.round(lum * 0.36);
    return [d, d, d];
  }
  return [sr, sg, sb];
}

export function shadeLitPixel(
  input: PixelShadeInput,
  lights: PreparedLight[],
  mode: SmartLightMode,
  shadowDepth: number,
  settings: SmartLightSceneSettings,
  gridCoord?: { gx: number; gy: number; sw: number; sh: number }
): [number, number, number] {
  const { r, g, b, shadowR, shadowG, shadowB, px, py, outlineProtect } = input;
  const relief = clampRange(settings.reliefDepth, 0.2, 2.0);
  // Modulate XY normal slope by reliefDepth and re-normalize cleanly
  const rnx = input.nx * relief;
  const rny = input.ny * relief;
  const rnz = Math.max(0.12, input.nz);
  const nLen = Math.hypot(rnx, rny, rnz) || 1;
  const nx = rnx / nLen;
  const ny = rny / nLen;
  const nz = rnz / nLen;

  const softness = clampRange(settings.softness, 0.05, 1);
  const wrap = mode === 'cel' ? 0.18 : mode === 'cinematic' ? 0.12 + softness * 0.16 : 0.22 + softness * 0.28;
  const shininess = 12 + (1 - softness) * 28;
  const castMix = clamp01(settings.castShadows);

  let totalDiffuse = 0;
  let lightAccR = 0;
  let lightAccG = 0;
  let lightAccB = 0;
  let specAccR = 0;
  let specAccG = 0;
  let specAccB = 0;
  let maxSpec = 0;
  let maxRim = 0;

  for (let i = 0; i < lights.length; i++) {
    const L = lights[i];
    const vx = L.x - px;
    const vy = L.y - py;
    const vz = L.z;
    const dist2d = Math.hypot(vx, vy);
    const vLen = Math.hypot(dist2d, vz) || 1;
    const lx = vx / vLen;
    const ly = vy / vLen;
    const lz = vz / vLen;

    const rawNdotL = nx * lx + ny * ly + nz * lz;
    const wrapNdotL = clamp01((rawNdotL + wrap) / (1 + wrap));
    const directNdotL = Math.max(0, rawNdotL);

    const dNorm = dist2d * L.invReach;
    if (dNorm >= 1.15) continue;
    const edgeFade = smoothstep(1.12, 0.08, dNorm);
    const invSq = 1 / (1 + dNorm * dNorm * (2.5 - 1.3 * L.hardness));
    const atten = edgeFade * (0.28 + 0.72 * invSq);

    let occ = 1;
    if (castMix > 0.01 && L.occGrid && gridCoord) {
      const sampledOcc = sampleBilinearFloat(
        L.occGrid,
        gridCoord.sw,
        gridCoord.sh,
        gridCoord.gx,
        gridCoord.gy
      );
      occ = 1 - (1 - sampledOcc) * castMix;
    }

    const diffContrib = wrapNdotL * atten * occ * L.intensity;
    totalDiffuse += diffContrib;

    lightAccR += L.lr * diffContrib;
    lightAccG += L.lg * diffContrib;
    lightAccB += L.lb * diffContrib;

    // Blinn-Phong half vector H = normalize(L + V) where V = (0, 0, 1)
    const hx = lx;
    const hy = ly;
    const hz = lz + 1;
    const hLen = Math.hypot(hx, hy, hz) || 1;
    const ndoth = Math.max(0, (nx * hx + ny * hy + nz * hz) / hLen);
    const blinn = Math.pow(ndoth, shininess) * directNdotL;

    // Fresnel Rim Light along silhouettes facing the light source
    const fresnel = Math.pow(clamp01(1 - nz), 1.9);
    const l2dLen = dist2d || 1;
    const n2dAlign = clamp01(((nx * vx + ny * vy) / l2dLen) * 0.65 + 0.35);
    const rimVal = fresnel * n2dAlign * atten * occ * L.intensity * settings.rimStrength;
    const specVal = blinn * atten * occ * L.intensity * settings.specularStrength;

    if (specVal > maxSpec) maxSpec = specVal;
    if (rimVal > maxRim) maxRim = rimVal;

    const gloss = specVal * 0.55 + rimVal * 0.65;
    specAccR += L.lr * gloss;
    specAccG += L.lg * gloss;
    specAccB += L.lb * gloss;
  }

  const [tintShR, tintShG, tintShB] = applyShadowTintToBase(
    shadowR,
    shadowG,
    shadowB,
    r,
    g,
    b,
    settings.shadowTint
  );

  const avgLightR = totalDiffuse > 1e-4 ? clampRange(lightAccR / totalDiffuse, 0, 1.35) : 1;
  const avgLightG = totalDiffuse > 1e-4 ? clampRange(lightAccG / totalDiffuse, 0, 1.35) : 1;
  const avgLightB = totalDiffuse > 1e-4 ? clampRange(lightAccB / totalDiffuse, 0, 1.35) : 1;

  const amb = clampRange(settings.ambientLevel, 0, 0.65);
  const totalEnergy = amb + totalDiffuse;

  let outR = r;
  let outG = g;
  let outB = b;

  if (mode === 'cel') {
    const shadowThreshold = 0.42 - softness * 0.08;
    const aaBand = 0.025 + softness * 0.06;
    const shadowMask = 1 - smoothstep(shadowThreshold - aaBand, shadowThreshold + aaBand, totalEnergy);
    const deepMask = 1 - smoothstep(shadowThreshold * 0.55 - aaBand, shadowThreshold * 0.55 + aaBand, totalEnergy);

    const midShMix = shadowDepth * (0.68 + 0.24 * deepMask);
    const shadedR = r + (tintShR - r) * midShMix;
    const shadedG = g + (tintShG - g) * midShMix;
    const shadedB = b + (tintShB - b) * midShMix;

    // Lit side gets gentle colored key tint without washing out base pigment
    const litR = Math.min(255, r * (0.9 + 0.26 * avgLightR));
    const litG = Math.min(255, g * (0.9 + 0.26 * avgLightG));
    const litB = Math.min(255, b * (0.9 + 0.26 * avgLightB));

    outR = litR * (1 - shadowMask) + shadedR * shadowMask;
    outG = litG * (1 - shadowMask) + shadedG * shadowMask;
    outB = litB * (1 - shadowMask) + shadedB * shadowMask;

    // Crisp anime cel highlight / rim band
    const celHiSignal = Math.max(maxSpec * 1.15, maxRim * 0.95);
    const hiMask = smoothstep(0.32, 0.42, celHiSignal);
    if (hiMask > 0.01) {
      const hiMix = hiMask * 0.62;
      outR = Math.min(255, outR + (255 - outR) * hiMix * clampRange(specAccR + 0.2, 0.4, 1.1));
      outG = Math.min(255, outG + (255 - outG) * hiMix * clampRange(specAccG + 0.2, 0.4, 1.1));
      outB = Math.min(255, outB + (255 - outB) * hiMix * clampRange(specAccB + 0.2, 0.4, 1.1));
    }
  } else {
    const isCine = mode === 'cinematic';
    const midPt = isCine ? 0.56 : 0.5;
    const lowPt = isCine ? 0.14 : 0.06;

    // Shadow blend on unlit/occluded faces
    const sFactor = smoothstep(midPt, lowPt, totalEnergy) * shadowDepth * (isCine ? 1.05 : 0.95);
    const sClamped = clamp01(sFactor);
    const baseShadedR = r + (tintShR - r) * sClamped;
    const baseShadedG = g + (tintShG - g) * sClamped;
    const baseShadedB = b + (tintShB - b) * sClamped;

    // Volumetric key lift preserving pigment richness (color-preserving multiply + screen lift)
    const keyLift = smoothstep(midPt * 0.72, isCine ? 1.15 : 1.05, totalEnergy);
    const keyBoost = keyLift * (isCine ? 0.46 : 0.38);

    const litTargetR = r * (0.86 + 0.34 * avgLightR) + 42 * avgLightR * keyLift;
    const litTargetG = g * (0.86 + 0.34 * avgLightG) + 42 * avgLightG * keyLift;
    const litTargetB = b * (0.86 + 0.34 * avgLightB) + 42 * avgLightB * keyLift;

    outR = baseShadedR + (litTargetR - baseShadedR) * keyBoost;
    outG = baseShadedG + (litTargetG - baseShadedG) * keyBoost;
    outB = baseShadedB + (litTargetB - baseShadedB) * keyBoost;

    // Add Specular + Fresnel Rim with soft filmic roll-off
    const specMul = isCine ? 185 : 150;
    const addR = (specAccR * specMul) / (1 + specAccR * 0.35);
    const addG = (specAccG * specMul) / (1 + specAccG * 0.35);
    const addB = (specAccB * specMul) / (1 + specAccB * 0.35);

    outR = Math.min(255, outR + addR);
    outG = Math.min(255, outG + addG);
    outB = Math.min(255, outB + addB);
  }

  // Protect crisp dark lineart outlines
  if (outlineProtect > 0) {
    outR = outR + (r - outR) * outlineProtect;
    outG = outG + (g - outG) * outlineProtect;
    outB = outB + (b - outB) * outlineProtect;
  }

  return [
    Math.max(0, Math.min(255, Math.round(outR))),
    Math.max(0, Math.min(255, Math.round(outG))),
    Math.max(0, Math.min(255, Math.round(outB))),
  ];
}
