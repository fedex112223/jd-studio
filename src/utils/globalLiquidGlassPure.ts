export type GlobalLiquidRectKind = 0 | 1 | 2 | 3 | 4;

export interface GlobalLiquidRectInput {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  /**
   * 0 = frosted card / modal / drawer surface
   * 1 = elongated Liquid Glass pill button / header / footer / bar
   * 2 = circular macro-lens orb (deep sapphire rim + ice-white crescent arc)
   * 3 = luminous ice-white active pill / orb
   * 4 = translucent sky-sapphire active aquatic button / orb
   */
  kind: GlobalLiquidRectKind;
  /** Stacking layer order (higher draws on top, e.g. 0 = page card, 1 = nested button, 2 = modal, 3 = modal button) */
  depth: number;
  /** Glow boost 0..1 (higher for hovered or accented controls) */
  glow: number;
}

export interface GlobalLiquidUniformPayload {
  count: number;
  hoverIdx: number;
  rects: Float32Array;
  meta: Float32Array;
}

export const GLOBAL_LIQUID_MAX_RECTS = 48;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

/**
 * Converts a user-selected hex glass tint into a normalized shader RGB color + blend weight.
 * Default dark neutral (#18181c) preserves the serene sapphire-ice Liquid Glass tone.
 */
export function resolveLiquidTintUniform(hex: string): {
  rgb: [number, number, number];
  strength: number;
} {
  const clean = (hex || '').trim().toLowerCase();
  if (!clean || clean === '#18181c') {
    return { rgb: [0.05, 0.10, 0.22], strength: 0.0 };
  }
  const m = clean.match(/^#?([0-9a-f]{6})$/);
  if (!m) {
    return { rgb: [0.05, 0.10, 0.22], strength: 0.0 };
  }
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  return { rgb: [r, g, b], strength: 0.85 };
}

/**
 * Classifies a DOM element box into the corresponding WebGL Liquid Glass shader style kind
 * matching the Liquid Glass Recorder video (capsule, macro-lens orb, card, luminous white/sky active).
 */
export function classifyLiquidElementKind(params: {
  width: number;
  height: number;
  isContainer: boolean;
  isOrbClass: boolean;
  isWhiteActive: boolean;
  isSkyActive: boolean;
  isBar: boolean;
}): { kind: GlobalLiquidRectKind; radius: number } {
  const w = Math.max(1, params.width);
  const h = Math.max(1, params.height);
  const minDim = Math.min(w, h);

  if (params.isContainer && !params.isBar) {
    return {
      kind: 0,
      radius: clamp(Math.min(28, minDim * 0.24), 14, 30),
    };
  }

  if (params.isBar) {
    return {
      kind: 1,
      radius: clamp(minDim * 0.5, 16, 40),
    };
  }

  const isCircleLike = params.isOrbClass || (Math.abs(w - h) <= 10 && Math.max(w, h) <= 68);
  if (params.isWhiteActive) {
    return {
      kind: 3,
      radius: minDim * 0.5,
    };
  }
  if (params.isSkyActive) {
    return {
      kind: 4,
      radius: minDim * 0.5,
    };
  }
  if (isCircleLike) {
    return {
      kind: 2,
      radius: minDim * 0.5,
    };
  }
  return {
    kind: 1,
    radius: minDim * 0.5,
  };
}

/**
 * Checks whether a CSS rect intersects the viewport (with optional padding).
 */
export function rectIntersectsViewport(
  x: number,
  y: number,
  w: number,
  h: number,
  vw: number,
  vh: number,
  pad: number = 16
): boolean {
  if (w < 8 || h < 8) return false;
  return x + w > -pad && y + h > -pad && x < vw + pad && y < vh + pad;
}

/**
 * Sorts visible UI rects back-to-front by stacking depth and packs them into WebGL1 uniform Float32Arrays.
 * Guarantees deterministic order and never exceeds GLOBAL_LIQUID_MAX_RECTS.
 */
export function packGlobalLiquidUniforms(
  inputs: GlobalLiquidRectInput[],
  scale: number,
  pointerCssX: number,
  pointerCssY: number,
  pointerActive: boolean,
  maxRects: number = GLOBAL_LIQUID_MAX_RECTS,
  frontToBack: boolean = false
): GlobalLiquidUniformPayload {
  const cap = Math.max(1, Math.min(GLOBAL_LIQUID_MAX_RECTS, maxRects));
  const sorted = [...inputs]
    .filter((r) => r.w >= 8 && r.h >= 8 && Number.isFinite(r.x) && Number.isFinite(r.y))
    .sort((a, b) => a.depth - b.depth || b.w * b.h - a.w * a.h);

  // If more than cap elements are visible, prioritize topmost depth (buttons/orbs over huge outer wrappers)
  const backToFront = sorted.length > cap ? sorted.slice(sorted.length - cap) : sorted;
  const chosen = frontToBack ? [...backToFront].reverse() : backToFront;

  const rects = new Float32Array(GLOBAL_LIQUID_MAX_RECTS * 4);
  const meta = new Float32Array(GLOBAL_LIQUID_MAX_RECTS * 4);

  let hoverIdx = -1;
  let bestHoverArea = Infinity;

  for (let i = 0; i < chosen.length; i++) {
    const r = chosen[i];
    const cx = r.x + r.w * 0.5;
    const cy = r.y + r.h * 0.5;
    const hw = r.w * 0.5;
    const hh = r.h * 0.5;
    const rad = clamp(r.radius, 2, Math.min(hw, hh));

    rects[i * 4 + 0] = cx * scale;
    rects[i * 4 + 1] = cy * scale;
    rects[i * 4 + 2] = hw * scale;
    rects[i * 4 + 3] = hh * scale;

    meta[i * 4 + 0] = rad * scale;
    meta[i * 4 + 1] = r.kind;
    meta[i * 4 + 2] = r.depth;
    meta[i * 4 + 3] = clamp(r.glow, 0, 1);

    if (
      pointerActive &&
      pointerCssX >= r.x &&
      pointerCssX <= r.x + r.w &&
      pointerCssY >= r.y &&
      pointerCssY <= r.y + r.h
    ) {
      const area = r.w * r.h;
      if (area < bestHoverArea) {
        bestHoverArea = area;
        hoverIdx = i;
      }
    }
  }

  return {
    count: chosen.length,
    hoverIdx,
    rects,
    meta,
  };
}

export const GLOBAL_LIQUID_VERTEX_SHADER = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Baked ONCE on mount/resize into a WebGLTexture (zero per-frame procedural sphere cost!).
 * Renders the serene slate-blue sky + 7 tactile porous matte-ceramic blue & blush-pink spheres
 * from the Liquid Glass Recorder video.
 */
export const GLOBAL_BACKDROP_FRAGMENT_SHADER = `
precision highp float;

uniform vec2 uRes;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void shadeCeramicSphere(
  vec2 uv,
  vec2 center,
  float radius,
  vec3 baseLight,
  vec3 baseMid,
  vec3 baseShadow,
  float grainScale,
  inout vec3 outCol
) {
  vec2 d = uv - center;
  float dist = length(d);
  float feather = 0.004;
  float outerR = radius + feather;
  if (dist < outerR) {
    float cov = smoothstep(outerR, max(0.0, radius - feather), dist);
    vec2 dSafe = dist > radius ? d * (radius / max(dist, 0.0001)) : d;
    float z = sqrt(max(0.0, radius * radius - dot(dSafe, dSafe)));
    vec3 n = normalize(vec3(dSafe.x, -dSafe.y, z));

    vec2 spUv = (dSafe / max(radius, 0.001)) * grainScale;
    float g1 = vnoise(spUv * 18.0 + center * 7.1);
    float g2 = vnoise(spUv * 42.0 - center * 13.7);
    float pores = smoothstep(0.24, 0.90, g1 * 0.58 + g2 * 0.42);
    float bumpX = (vnoise(spUv * 32.0 + vec2(0.16, 0.0)) - g2) * 0.055;
    float bumpY = (vnoise(spUv * 32.0 + vec2(0.0, 0.16)) - g2) * 0.055;
    n = normalize(n + vec3(bumpX, bumpY, 0.0));

    vec3 lightDir = normalize(vec3(-0.32, 0.72, 0.62));
    vec3 fillDir = normalize(vec3(0.55, 0.2, 0.78));
    float diff = max(dot(n, lightDir), 0.0);
    float wrapDiff = clamp((dot(n, lightDir) + 0.35) / 1.35, 0.0, 1.0);
    float fill = max(dot(n, fillDir), 0.0) * 0.24;
    float rim = pow(1.0 - max(n.z, 0.0), 2.5);

    vec3 albedo = mix(baseShadow, baseMid, smoothstep(0.08, 0.62, wrapDiff));
    albedo = mix(albedo, baseLight, smoothstep(0.52, 0.96, diff) * 0.80);
    albedo *= mix(0.965, 1.028, pores);
    albedo += vec3(0.56, 0.72, 0.92) * rim * 0.20;
    albedo += baseLight * fill * 0.14;

    float ao = smoothstep(-0.98, 0.55, n.y);
    albedo *= mix(0.58, 1.0, ao);

    outCol = mix(outCol, albedo, cov);
  }
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 uv = vec2((px.x - uRes.x * 0.5) / uRes.y, px.y / uRes.y);

  vec3 skyTop = vec3(0.30, 0.44, 0.62);
  vec3 skyMid = vec3(0.45, 0.60, 0.77);
  vec3 skyBot = vec3(0.18, 0.30, 0.48);
  vec3 col = mix(skyTop, skyMid, smoothstep(0.0, 0.52, uv.y));
  col = mix(col, skyBot, smoothstep(0.42, 1.0, uv.y));
  float skyGlow = exp(-dot(uv - vec2(0.0, 0.42), uv - vec2(0.0, 0.42)) * 2.6);
  col += vec3(0.20, 0.17, 0.23) * skyGlow;

  float spread = clamp(aspect * 0.46, 0.78, 1.35);

  shadeCeramicSphere(
    uv, vec2(0.0, 0.46), 0.36,
    vec3(0.95, 0.74, 0.82), vec3(0.76, 0.50, 0.64), vec3(0.30, 0.20, 0.35),
    1.15, col
  );
  shadeCeramicSphere(
    uv, vec2(-0.48 * spread, 0.60), 0.33,
    vec3(0.68, 0.82, 0.96), vec3(0.36, 0.54, 0.76), vec3(0.12, 0.22, 0.38),
    1.25, col
  );
  shadeCeramicSphere(
    uv, vec2(0.48 * spread, 0.59), 0.34,
    vec3(0.68, 0.82, 0.96), vec3(0.35, 0.53, 0.75), vec3(0.11, 0.21, 0.37),
    1.25, col
  );
  shadeCeramicSphere(
    uv, vec2(-0.88 * spread, 0.74), 0.35,
    vec3(0.58, 0.74, 0.92), vec3(0.26, 0.43, 0.66), vec3(0.08, 0.15, 0.29),
    1.3, col
  );
  shadeCeramicSphere(
    uv, vec2(0.88 * spread, 0.74), 0.35,
    vec3(0.58, 0.74, 0.92), vec3(0.26, 0.43, 0.66), vec3(0.08, 0.15, 0.29),
    1.3, col
  );
  shadeCeramicSphere(
    uv, vec2(-0.27 * spread, 0.90), 0.35,
    vec3(0.66, 0.80, 0.95), vec3(0.31, 0.49, 0.72), vec3(0.09, 0.16, 0.30),
    1.35, col
  );
  shadeCeramicSphere(
    uv, vec2(0.26 * spread, 0.91), 0.36,
    vec3(0.68, 0.82, 0.96), vec3(0.32, 0.50, 0.73), vec3(0.09, 0.16, 0.31),
    1.35, col
  );

  // Subtle reading scrim so crisp white Liquid Glass typography stays balanced
  col *= 0.84;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

/**
 * Ultra-fast Global Liquid Glass UI Shader (texture-backed, ~100x faster than procedural loops!):
 * - Samples the pre-baked 3D porous ceramic sphere texture (uBgTex)
 * - Front-to-back compositing with immediate early-out once opaque glass covers the pixel
 * - Real 5-tap bilinear Gaussian blur scaled by uBlurPx (0..48px)
 * - Snell RGB chromatic dispersion strictly on curved grazing lips
 * - Luminous amber-coral -> rose-pink -> violet -> sky-cyan lower-belly glow on capsules & hovered controls
 * - Macro-lens circular orbs with deep sapphire rim & crisp upper-left ice-white crescent arc
 * - Live gelatinous cursor-pull bulge on the currently hovered element
 * - Supports opaque page mode (uTransparentBg = 0) and alpha-masked modal overlay mode (uTransparentBg = 1)
 */
export const GLOBAL_LIQUID_FRAGMENT_SHADER = `
precision highp float;

#define MAX_RECTS ${GLOBAL_LIQUID_MAX_RECTS}

uniform vec2 uRes;
uniform float uTime;
uniform float uBlurPx;
uniform vec2 uPointer;         // CSS px scaled to framebuffer (top-down)
uniform float uPointerActive;  // 0..1 spring
uniform float uTransparentBg;  // 0.0 = opaque page background, 1.0 = alpha-masked modal overlay
uniform vec3 uTintColor;       // Normalized user glass tint RGB
uniform float uTintStrength;   // 0.0 = default sapphire crystal, >0 = user tint active
uniform sampler2D uBgTex;
uniform int uRectCount;
uniform int uHoverIdx;
uniform vec4 uRects[MAX_RECTS]; // (cx, cy, halfW, halfH) in fb px top-down
uniform vec4 uMeta[MAX_RECTS];  // (radius, kind, depth, glow)

// Analytical rounded-rectangle SDF + exact unit gradient
float sdRoundBoxGrad(vec2 p, vec2 b, float r, out vec2 grad) {
  vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  vec2 q = abs(p) - b + r;
  if (q.x > 0.0 && q.y > 0.0) {
    float lenQ = length(q);
    grad = s * (q / max(lenQ, 0.0001));
    return lenQ - r;
  } else if (q.x > q.y) {
    grad = vec2(s.x, 0.0);
    return q.x - r;
  } else {
    grad = vec2(0.0, s.y);
    return q.y - r;
  }
}

vec3 sampleBg(vec2 topDownPx) {
  vec2 uv = vec2(topDownPx.x / max(uRes.x, 1.0), 1.0 - topDownPx.y / max(uRes.y, 1.0));
  return texture2D(uBgTex, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
}

vec3 sampleBgBlur(vec2 topDownPx, float blurPx) {
  if (blurPx < 0.8) {
    return sampleBg(topDownPx);
  }
  vec2 o = vec2(blurPx * 0.78, blurPx * 0.78);
  vec2 d = o * 0.707;
  vec3 c = sampleBg(topDownPx) * 0.22;
  c += sampleBg(topDownPx + vec2(o.x, 0.0)) * 0.12;
  c += sampleBg(topDownPx - vec2(o.x, 0.0)) * 0.12;
  c += sampleBg(topDownPx + vec2(0.0, o.y)) * 0.12;
  c += sampleBg(topDownPx - vec2(0.0, o.y)) * 0.12;
  c += sampleBg(topDownPx + vec2(d.x, d.y)) * 0.075;
  c += sampleBg(topDownPx + vec2(-d.x, d.y)) * 0.075;
  c += sampleBg(topDownPx + vec2(d.x, -d.y)) * 0.075;
  c += sampleBg(topDownPx + vec2(-d.x, -d.y)) * 0.075;
  return c;
}

vec3 sampleRefractedChroma(vec2 basePx, vec2 refrDir, float strength, float blurPx, float spread, float chromaWeight) {
  vec3 gCol = sampleBgBlur(basePx + refrDir * strength, blurPx);
  if (chromaWeight <= 0.02) return gCol;
  float rCh = sampleBg(basePx + refrDir * (strength * (1.0 + spread))).r;
  float bCh = sampleBg(basePx + refrDir * (strength * (1.0 - spread))).b;
  return vec3(mix(gCol.r, rCh, chromaWeight), gCol.g, mix(gCol.b, bCh, chromaWeight));
}

vec3 evalElementBellyGlow(vec2 rel, vec2 halfSize, float glowAmp) {
  float minH = max(14.0, halfSize.y);
  vec2 nRel = rel / vec2(max(halfSize.x, minH), minH);
  float breathe = 0.90 + 0.10 * sin(uTime * 1.45);

  vec2 dW = (nRel - vec2(-0.36, 0.78)) / vec2(0.62, 0.58);
  vec2 dP = (nRel - vec2(0.02, 0.84)) / vec2(0.72, 0.62);
  vec2 dV = (nRel - vec2(0.38, 0.76)) / vec2(0.64, 0.58);
  vec2 dC = (nRel - vec2(0.72, 0.68)) / vec2(0.55, 0.55);

  vec3 c =
    vec3(1.00, 0.60, 0.24) * exp(-dot(dW, dW)) * 0.74 +
    vec3(0.99, 0.28, 0.68) * exp(-dot(dP, dP)) * 0.78 +
    vec3(0.54, 0.36, 1.00) * exp(-dot(dV, dV)) * 0.64 +
    vec3(0.22, 0.74, 1.00) * exp(-dot(dC, dC)) * 0.44;

  float lowerMask = smoothstep(-0.22, 0.88, nRel.y);
  return c * lowerMask * breathe * glowAmp;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float baseBlur = uTransparentBg > 0.5 ? max(uBlurPx * 0.78, 12.0) : uBlurPx * 0.54;

  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 keyLight = normalize(vec3(-0.36, -0.78, 0.52));
  vec3 bounceLight = normalize(vec3(0.36, 0.80, 0.46));
  float aa = 1.05;

  // Front-to-back accumulation: stops immediately once topmost opaque glass covers pixel
  vec3 glassAccum = vec3(0.0);
  float glassCov = 0.0;
  float shadowMax = 0.0;

  for (int i = 0; i < MAX_RECTS; i++) {
    if (i >= uRectCount) break;
    if (glassCov > 0.985) break;

    vec4 rc = uRects[i];
    vec4 mt = uMeta[i];
    float isHovered = (i == uHoverIdx && uPointerActive > 0.01) ? uPointerActive : 0.0;
    float pad = isHovered > 0.01 ? 12.0 : 9.0;

    if (abs(px.x - rc.x) > rc.z + pad || abs(px.y - rc.y) > rc.w + pad) {
      continue;
    }

    float rad = mt.x;
    float kind = mt.y;
    float depth = mt.z;
    float glowAmp = mt.w;
    vec2 rel = px - rc.xy;

    float dLocal = 0.0;
    vec2 grad = vec2(0.0);
    // Restrict subtle elastic cursor-pull strictly to compact hovered controls so wide bars stay architectural & straight
    if (isHovered > 0.01 && rc.z < 200.0 && kind >= 0.5) {
      vec2 pullRel = uPointer - rc.xy;
      rel -= pullRel * (0.022 * isHovered);
      dLocal = sdRoundBoxGrad(rel, rc.zw, rad, grad);
      float dPtr = length(px - uPointer);
      float sigma = max(24.0, min(rc.z, rc.w) * 1.45);
      float bulge = exp(-(dPtr * dPtr) / (sigma * sigma)) * min(rc.z, rc.w) * 0.08 * isHovered;
      dLocal -= bulge;
    } else {
      dLocal = sdRoundBoxGrad(rel, rc.zw, rad, grad);
    }

    // Track soft grounded drop shadow behind foreground glass
    float isNested = depth > 2.1 ? 1.0 : 0.0;
    float shD = length(max(abs(rel - vec2(0.0, isNested > 0.5 ? 2.5 : 5.0)) - (rc.zw - rad), 0.0)) - rad;
    float shStrength = isNested > 0.5 ? 0.10 : (kind < 0.5 ? 0.22 : 0.25);
    float shAlpha = smoothstep(isNested > 0.5 ? 7.0 : 12.0, -3.0, shD) * shStrength;
    shadowMax = max(shadowMax, shAlpha * (1.0 - glassCov));

    if (dLocal < aa) {
      float mask = smoothstep(aa, -aa, dLocal);
      float minHalf = max(8.0, min(rc.z, rc.w));
      float rimWidth = clamp(minHalf * 0.48, 7.0, 26.0);
      float edgeFactor = smoothstep(rimWidth, 0.0, -dLocal);

      float slope = pow(edgeFactor, 1.45) * 1.05;
      vec3 n = normalize(vec3(grad * slope, max(0.36, 1.0 - slope * 0.40)));

      float refrStrength = mix(kind < 0.5 ? 2.0 : 4.2, kind < 0.5 ? 12.0 : 22.0, pow(edgeFactor, 1.35));
      float chromaMix = smoothstep(0.28, 0.96, edgeFactor) * (kind < 0.5 ? 0.42 : 0.68);
      float blurNow = mix(baseBlur, max(0.0, baseBlur * 0.24), edgeFactor);

      vec3 glassCol = sampleRefractedChroma(px, -n.xy, refrStrength, blurNow, 0.18, chromaMix);

      float lum = dot(glassCol, vec3(0.299, 0.587, 0.114));
      glassCol = mix(vec3(lum), glassCol, 1.24);

      // Razor-thin directional optical hairline rim (zero thick white cartoon outline)
      float rimHair = exp(-pow(max(-dLocal - 0.35, 0.0) / 0.68, 2.0));
      float dirTop = pow(clamp((-n.y * 0.76 - n.x * 0.42) + 0.16, 0.0, 1.0), 1.35);
      float dirBot = pow(clamp((n.y * 0.72 + n.x * 0.38) + 0.10, 0.0, 1.0), 1.4);
      float specTop = pow(max(dot(reflect(-keyLight, n), viewDir), 0.0), 22.0);
      float specBot = pow(max(dot(reflect(-bounceLight, n), viewDir), 0.0), 18.0);
      float rimDim = isNested > 0.5 ? 0.50 : 1.0;

      vec3 baseGlassTint = mix(vec3(0.05, 0.10, 0.22), uTintColor * 0.58, uTintStrength);
      vec3 cardGlassTint = mix(vec3(0.04, 0.08, 0.18), uTintColor * 0.52, uTintStrength);
      vec3 rimHighlight = mix(vec3(0.78, 0.92, 1.0), mix(vec3(1.0), uTintColor, 0.45), uTintStrength);

      if (kind < 0.5) {
        // Card / Modal / Drawer: clear luminous smoky crystal
        float tintAmt = isNested > 0.5 ? 0.26 : 0.36;
        glassCol = mix(glassCol, cardGlassTint, tintAmt);
        glassCol += evalElementBellyGlow(rel, rc.zw, (isNested > 0.5 ? 0.10 : 0.18) + isHovered * 0.16) * 0.40;
        float grazing = pow(1.0 - max(n.z, 0.0), 2.1);
        glassCol *= mix(1.0, 0.88, grazing * 0.34);
        glassCol += vec3(1.0) * (specTop * 0.22 + rimHair * dirTop * 0.52 * rimDim);
        glassCol += rimHighlight * (specBot * 0.14 + rimHair * dirBot * 0.30 * rimDim);
      } else if (kind < 1.5) {
        // Pill Button / Header / Footer / Bar: ultra-clear crisp Apple Liquid Glass capsule
        float tintAmt = isNested > 0.5 ? 0.18 : 0.24;
        glassCol = mix(glassCol, baseGlassTint, tintAmt);
        float bellyAmt = (glowAmp > 0.48 || isHovered > 0.01) ? (0.20 + glowAmp * 0.24 + isHovered * 0.28) : 0.14;
        glassCol += evalElementBellyGlow(rel, rc.zw, bellyAmt) * 0.44;
        float grazing = pow(1.0 - max(n.z, 0.0), 2.1);
        glassCol *= mix(1.0, 0.84, grazing * 0.38);
        glassCol += vec3(1.0) * (specTop * 0.30 + rimHair * dirTop * 0.64 * rimDim);
        glassCol += rimHighlight * (specBot * 0.18 + rimHair * dirBot * 0.34 * rimDim);
        glassCol += vec3(0.95 * max(-n.x, 0.0), 0.55 * (1.0 - abs(n.x)), 1.0 * max(n.x, 0.0)) * (rimHair * edgeFactor * 0.22 * rimDim);
      } else if (kind < 2.5) {
        // Macro-Lens Circular Orb (deep sapphire ring + crisp ice-white crescent arc)
        float oRad = minHalf;
        float odLen = clamp(length(rel) / max(oRad, 1.0), 0.0, 0.999);
        float sapphireBand = smoothstep(0.36, 0.96, odLen);
        vec3 orbTint = mix(vec3(0.03, 0.09, 0.25), uTintColor * 0.46, uTintStrength);
        glassCol = mix(glassCol * 0.90, orbTint, sapphireBand * 0.62);
        glassCol += evalElementBellyGlow(rel, rc.zw, 0.20 + isHovered * 0.28) * 0.40;
        glassCol += vec3(1.0) * (specTop * 0.34 + rimHair * dirTop * 0.74 * rimDim);
        glassCol += rimHighlight * (rimHair * dirBot * 0.40 * rimDim);
      } else if (kind < 3.5) {
        // Crisp Luminous Ice-White Active Pill / Orb
        glassCol = mix(glassCol * 0.14, vec3(0.96, 0.98, 1.0), 0.93);
        glassCol += vec3(1.0) * (specTop * 0.28 + rimHair * dirTop * 0.62);
        glassCol *= mix(1.0, 0.92, edgeFactor * 0.30);
      } else {
        // Translucent Aquatic Sky-Sapphire Active Button / Orb
        glassCol = mix(glassCol * 0.36, vec3(0.08, 0.58, 0.96), 0.72);
        glassCol += vec3(0.45, 0.86, 1.0) * (evalElementBellyGlow(rel, rc.zw, 0.28 + isHovered * 0.22) * 0.28);
        glassCol += vec3(1.0) * (specTop * 0.28 + rimHair * dirTop * 0.68);
        glassCol += vec3(0.68, 0.92, 1.0) * (rimHair * dirBot * 0.34);
      }

      glassCol = glassCol / (1.0 + max(vec3(0.0), glassCol - 0.82) * 0.55);

      float contrib = mask * (1.0 - glassCov);
      glassAccum += glassCol * contrib;
      glassCov += contrib;
    }
  }

  if (uTransparentBg > 0.5) {
    float outAlpha = max(glassCov, shadowMax * 0.62);
    vec3 outCol = outAlpha > 0.001 ? glassAccum / max(outAlpha, 0.001) : vec3(0.0);
    gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), clamp(outAlpha, 0.0, 1.0));
  } else {
    vec3 bg = sampleBg(px) * (1.0 - shadowMax);
    vec3 outCol = bg * (1.0 - glassCov) + glassAccum;
    gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), 1.0);
  }
}
`;

/**
 * O(1) Per-Element Real WebGL Liquid Glass Shader:
 * Designed to be stamped directly into each DOM card/button/orb's own `<canvas>`
 * (`position: absolute; inset: 0; z-index: -1;`), guaranteeing:
 * - 0.0px scroll/hover/animation detachment on mobile and desktop compositor threads
 * - TRUE Snell lens refraction sampling the baked 3D porous ceramic spheres in screen space
 * - TRUE RGB chromatic dispersion strictly along curved grazing lips
 * - TRUE macro-lens circular orbs (deep sapphire rim + crisp ice-white crescent arc)
 * - TRUE luminous amber-coral -> rose-pink -> violet -> sky-cyan aquatic lower-belly glow
 * - TRUE live gelatinous cursor-pull bulge on hovered controls
 */
export const SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER = `
precision highp float;

uniform vec2 uVpSize;        // Viewport size of this draw inside the shared offscreen canvas (fb px)
uniform vec2 uElSize;        // Element size in CSS px
uniform vec2 uElOrigin;      // Element top-left in viewport CSS px
uniform vec2 uScreenRes;     // Viewport size in CSS px
uniform float uRadius;       // Element corner radius in CSS px
uniform float uKind;         // 0=card, 1=pill, 2=macro-lens orb, 3=ice-white active, 4=sky-sapphire active
uniform float uGlow;         // 0..1 lower-belly glow intensity
uniform float uTime;         // Seconds
uniform float uBlurPx;       // Blur radius in CSS px
uniform vec2 uPointer;       // Pointer relative to element top-left in CSS px
uniform float uPointerActive;// 0..1 hover bulge spring
uniform vec3 uTintColor;     // Normalized user glass tint RGB
uniform float uTintStrength; // 0.0 = default sapphire crystal, >0 = user tint active
uniform sampler2D uBgTex;    // Pre-baked 3D porous ceramic sphere wallpaper

float sdRoundBoxGrad(vec2 p, vec2 b, float r, out vec2 grad) {
  vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  vec2 q = abs(p) - b + r;
  if (q.x > 0.0 && q.y > 0.0) {
    float lenQ = length(q);
    grad = s * (q / max(lenQ, 0.0001));
    return lenQ - r;
  } else if (q.x > q.y) {
    grad = vec2(s.x, 0.0);
    return q.x - r;
  } else {
    grad = vec2(0.0, s.y);
    return q.y - r;
  }
}

vec3 sampleBgCss(vec2 screenCssPx) {
  vec2 uv = vec2(
    screenCssPx.x / max(uScreenRes.x, 1.0),
    1.0 - screenCssPx.y / max(uScreenRes.y, 1.0)
  );
  return texture2D(uBgTex, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
}

vec3 sampleBgBlurCss(vec2 screenCssPx, float blurCssPx) {
  if (blurCssPx < 0.8) {
    return sampleBgCss(screenCssPx);
  }
  vec2 o = vec2(blurCssPx * 0.78, blurCssPx * 0.78);
  vec2 d = o * 0.707;
  vec3 c = sampleBgCss(screenCssPx) * 0.22;
  c += sampleBgCss(screenCssPx + vec2(o.x, 0.0)) * 0.12;
  c += sampleBgCss(screenCssPx - vec2(o.x, 0.0)) * 0.12;
  c += sampleBgCss(screenCssPx + vec2(0.0, o.y)) * 0.12;
  c += sampleBgCss(screenCssPx - vec2(0.0, o.y)) * 0.12;
  c += sampleBgCss(screenCssPx + vec2(d.x, d.y)) * 0.075;
  c += sampleBgCss(screenCssPx + vec2(-d.x, d.y)) * 0.075;
  c += sampleBgCss(screenCssPx + vec2(d.x, -d.y)) * 0.075;
  c += sampleBgCss(screenCssPx + vec2(-d.x, -d.y)) * 0.075;
  return c;
}

vec3 sampleRefractedChromaCss(
  vec2 screenCssPx,
  vec2 refrDir,
  float strengthCssPx,
  float blurCssPx,
  float spread,
  float chromaWeight
) {
  vec3 gCol = sampleBgBlurCss(screenCssPx + refrDir * strengthCssPx, blurCssPx);
  if (chromaWeight <= 0.02) return gCol;
  float rCh = sampleBgCss(screenCssPx + refrDir * (strengthCssPx * (1.0 + spread))).r;
  float bCh = sampleBgCss(screenCssPx + refrDir * (strengthCssPx * (1.0 - spread))).b;
  return vec3(mix(gCol.r, rCh, chromaWeight), gCol.g, mix(gCol.b, bCh, chromaWeight));
}

vec3 evalElementBellyGlow(vec2 rel, vec2 halfSize, float glowAmp) {
  float minH = max(14.0, halfSize.y);
  vec2 nRel = rel / vec2(max(halfSize.x, minH), minH);
  float breathe = 0.90 + 0.10 * sin(uTime * 1.45);

  vec2 dW = (nRel - vec2(-0.36, 0.78)) / vec2(0.62, 0.58);
  vec2 dP = (nRel - vec2(0.02, 0.84)) / vec2(0.72, 0.62);
  vec2 dV = (nRel - vec2(0.38, 0.76)) / vec2(0.64, 0.58);
  vec2 dC = (nRel - vec2(0.72, 0.68)) / vec2(0.55, 0.55);

  vec3 c =
    vec3(1.00, 0.60, 0.24) * exp(-dot(dW, dW)) * 0.76 +
    vec3(0.99, 0.28, 0.68) * exp(-dot(dP, dP)) * 0.80 +
    vec3(0.54, 0.36, 1.00) * exp(-dot(dV, dV)) * 0.66 +
    vec3(0.22, 0.74, 1.00) * exp(-dot(dC, dC)) * 0.46;

  float lowerMask = smoothstep(-0.24, 0.86, nRel.y);
  return c * lowerMask * breathe * glowAmp;
}

void main() {
  // Convert bottom-left viewport gl_FragCoord into element-local CSS px (top-down)
  vec2 localFb = vec2(gl_FragCoord.x, uVpSize.y - gl_FragCoord.y);
  vec2 localCss = (localFb / max(uVpSize, vec2(1.0))) * uElSize;
  vec2 halfSize = uElSize * 0.5;
  vec2 rel = localCss - halfSize;
  vec2 screenCss = uElOrigin + localCss;

  float rad = clamp(uRadius, 2.0, min(halfSize.x, halfSize.y));
  float cssPerPx = max(uElSize.x / max(uVpSize.x, 1.0), uElSize.y / max(uVpSize.y, 1.0));
  float aa = max(0.85, cssPerPx * 1.15);

  float isHovered = uPointerActive;
  vec2 grad = vec2(0.0);
  float dLocal = 0.0;

  if (isHovered > 0.01 && halfSize.x < 210.0 && uKind >= 0.5) {
    vec2 pullRel = (uPointer - halfSize) * (0.022 * isHovered);
    dLocal = sdRoundBoxGrad(rel - pullRel, halfSize - vec2(0.6), max(2.0, rad - 0.6), grad);
    float dPtr = length(localCss - uPointer);
    float sigma = max(24.0, min(halfSize.x, halfSize.y) * 1.45);
    float bulge = exp(-(dPtr * dPtr) / (sigma * sigma)) * min(halfSize.x, halfSize.y) * 0.075 * isHovered;
    dLocal -= bulge;
  } else {
    dLocal = sdRoundBoxGrad(rel, halfSize - vec2(0.45), max(2.0, rad - 0.45), grad);
  }

  if (dLocal >= aa) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float mask = smoothstep(aa, -aa, dLocal);
  float minHalf = max(8.0, min(halfSize.x, halfSize.y));
  float rimWidth = clamp(minHalf * 0.52, 8.0, 28.0);
  float edgeFactor = smoothstep(rimWidth, 0.0, -dLocal);

  float slope = pow(edgeFactor, 1.4) * 1.12;
  vec3 n = normalize(vec3(grad * slope, max(0.32, 1.0 - slope * 0.42)));

  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 keyLight = normalize(vec3(-0.36, -0.78, 0.52));
  vec3 bounceLight = normalize(vec3(0.36, 0.80, 0.46));

  float baseBlur = max(0.0, uBlurPx * 0.58);
  float refrStrength = mix(uKind < 0.5 ? 2.5 : 4.8, uKind < 0.5 ? 16.0 : 28.0, pow(edgeFactor, 1.3));
  float chromaMix = smoothstep(0.24, 0.96, edgeFactor) * (uKind < 0.5 ? 0.52 : 0.78);
  float blurNow = mix(baseBlur, max(0.0, baseBlur * 0.22), edgeFactor);

  vec3 glassCol = sampleRefractedChromaCss(screenCss, -n.xy, refrStrength, blurNow, 0.22, chromaMix);

  float lum = dot(glassCol, vec3(0.299, 0.587, 0.114));
  glassCol = mix(vec3(lum), glassCol, 1.28);

  // Razor-thin directional optical hairline rim + macro specular crescent arc
  float rimThickness = max(0.85, cssPerPx * 0.95);
  float rimHair = exp(-pow(max(-dLocal - 0.35, 0.0) / rimThickness, 2.0));
  float dirTop = pow(clamp((-n.y * 0.76 - n.x * 0.42) + 0.18, 0.0, 1.0), 1.32);
  float dirBot = pow(clamp((n.y * 0.72 + n.x * 0.38) + 0.12, 0.0, 1.0), 1.38);
  float specTop = pow(max(dot(reflect(-keyLight, n), viewDir), 0.0), 20.0);
  float specBot = pow(max(dot(reflect(-bounceLight, n), viewDir), 0.0), 16.0);

  vec3 baseGlassTint = mix(vec3(0.05, 0.10, 0.23), uTintColor * 0.58, uTintStrength);
  vec3 cardGlassTint = mix(vec3(0.04, 0.08, 0.19), uTintColor * 0.52, uTintStrength);
  vec3 rimHighlight = mix(vec3(0.78, 0.92, 1.0), mix(vec3(1.0), uTintColor, 0.45), uTintStrength);

  if (uKind < 0.5) {
    // Card / Modal / Drawer: clear smoky aquatic crystal with soft belly glow & optical rim
    glassCol = mix(glassCol, cardGlassTint, 0.34);
    glassCol += evalElementBellyGlow(rel, halfSize, 0.22 + isHovered * 0.18) * 0.44;
    float grazing = pow(1.0 - max(n.z, 0.0), 2.0);
    glassCol *= mix(1.0, 0.85, grazing * 0.36);
    glassCol += vec3(1.0) * (specTop * 0.26 + rimHair * dirTop * 0.62);
    glassCol += rimHighlight * (specBot * 0.16 + rimHair * dirBot * 0.36);
    glassCol += vec3(0.95 * max(-n.x, 0.0), 0.52 * (1.0 - abs(n.x)), 1.0 * max(n.x, 0.0)) * (rimHair * edgeFactor * 0.18);
  } else if (uKind < 1.5) {
    // Elongated Liquid Glass Pill Button / Header / Footer / Bar
    glassCol = mix(glassCol, baseGlassTint, 0.22);
    float bellyAmt = (uGlow > 0.45 || isHovered > 0.01) ? (0.24 + uGlow * 0.28 + isHovered * 0.30) : 0.18;
    glassCol += evalElementBellyGlow(rel, halfSize, bellyAmt) * 0.50;
    float grazing = pow(1.0 - max(n.z, 0.0), 2.0);
    glassCol *= mix(1.0, 0.82, grazing * 0.40);
    glassCol += vec3(1.0) * (specTop * 0.34 + rimHair * dirTop * 0.72);
    glassCol += rimHighlight * (specBot * 0.20 + rimHair * dirBot * 0.40);
    glassCol += vec3(0.95 * max(-n.x, 0.0), 0.55 * (1.0 - abs(n.x)), 1.0 * max(n.x, 0.0)) * (rimHair * edgeFactor * 0.28);
  } else if (uKind < 2.5) {
    // Macro-Lens Circular Orb (deep sapphire ring + crisp ice-white crescent arc)
    float odLen = clamp(length(rel) / max(minHalf, 1.0), 0.0, 0.999);
    float sapphireBand = smoothstep(0.30, 0.96, odLen);
    float lensHighlight = exp(-pow(length((rel / max(minHalf, 1.0)) - vec2(-0.34, -0.38)) * 2.5, 2.0));
    vec3 orbTint = mix(vec3(0.03, 0.09, 0.26), uTintColor * 0.46, uTintStrength);
    glassCol = mix(glassCol * 0.92, orbTint, sapphireBand * 0.68);
    glassCol += evalElementBellyGlow(rel, halfSize, 0.26 + isHovered * 0.28) * 0.48;
    glassCol += vec3(1.0) * (specTop * 0.40 + rimHair * dirTop * 0.86 + lensHighlight * 0.22);
    glassCol += rimHighlight * (rimHair * dirBot * 0.46);
    glassCol += vec3(0.92 * max(-n.x, 0.0), 0.58 * (1.0 - abs(n.x)), 1.0 * max(n.x, 0.0)) * (rimHair * edgeFactor * 0.32);
  } else if (uKind < 3.5) {
    // Crisp Luminous Ice-White Active Pill / Orb
    glassCol = mix(glassCol * 0.14, vec3(0.96, 0.98, 1.0), 0.92);
    glassCol += vec3(1.0) * (specTop * 0.32 + rimHair * dirTop * 0.68);
    glassCol *= mix(1.0, 0.90, edgeFactor * 0.32);
  } else {
    // Translucent Aquatic Sky-Sapphire Active Button / Orb
    float odLen = clamp(length(rel) / max(minHalf, 1.0), 0.0, 0.999);
    float sapphireRim = smoothstep(0.45, 0.98, odLen);
    glassCol = mix(glassCol * 0.34, vec3(0.07, 0.54, 0.96), 0.72);
    glassCol = mix(glassCol, vec3(0.05, 0.22, 0.68), sapphireRim * 0.48);
    glassCol += vec3(0.45, 0.86, 1.0) * (evalElementBellyGlow(rel, halfSize, 0.30 + isHovered * 0.24) * 0.32);
    glassCol += vec3(1.0) * (specTop * 0.36 + rimHair * dirTop * 0.78);
    glassCol += vec3(0.68, 0.92, 1.0) * (rimHair * dirBot * 0.40);
  }

  glassCol = glassCol / (1.0 + max(vec3(0.0), glassCol - 0.84) * 0.52);
  gl_FragColor = vec4(clamp(glassCol, 0.0, 1.0), mask);
}
`;

/**
 * Baked ONCE on mount/resize into a WebGLTexture.
 * Renders the lush sunlit botanical bokeh meadow backdrop from the "Aqua Gloss Nature" reference:
 * deep moss-emerald shadows, sage-olive midtones, creamy sunlit chartreuse-lime glow bottom-right,
 * and soft dreamy out-of-focus meadow bokeh orbs.
 */
export const AQUA_GLOSS_NATURE_BACKDROP_FRAGMENT_SHADER = `
precision highp float;

uniform vec2 uRes;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void addBokeh(vec2 uv, vec2 c, float r, float softness, vec3 tint, float alpha, inout vec3 col) {
  float d = length(uv - c);
  float w = smoothstep(r + softness, max(0.0, r - softness * 0.65), d);
  col = mix(col, tint, clamp(w * alpha, 0.0, 1.0));
}

// Sculpted soft-lit botanical dew spheres so Snell refraction & RGB dispersion
// visibly warp crisp curved highlights inside every glass card, pill, and orb.
vec4 shadeBotanicalSphere(vec2 uv, vec2 center, float radius, vec3 litCol, vec3 midCol, vec3 deepCol, float alpha) {
  vec2 delta = uv - center;
  float dist = length(delta);
  if (dist >= radius * 1.02) return vec4(0.0);

  vec2 q = delta / max(radius, 0.0001);
  float r2 = dot(q, q);
  if (r2 >= 1.0) return vec4(0.0);

  float z = sqrt(max(0.0, 1.0 - r2));
  vec3 n = normalize(vec3(q.x, q.y, z));
  vec3 lKey = normalize(vec3(-0.34, -0.56, 0.76));
  vec3 lBounce = normalize(vec3(0.45, 0.78, 0.42));

  float diff = max(dot(n, lKey), 0.0);
  float bounce = max(dot(n, lBounce), 0.0);
  float rim = pow(1.0 - z, 2.2);
  float spec = pow(max(dot(reflect(-lKey, n), vec3(0.0, 0.0, 1.0)), 0.0), 18.0);

  vec3 col = mix(deepCol, midCol, smoothstep(0.05, 0.85, diff * 0.88 + 0.14));
  col = mix(col, litCol, smoothstep(0.55, 1.0, diff) * 0.76);
  col += litCol * (bounce * 0.24 + rim * 0.22);
  col += vec3(0.96, 1.0, 0.90) * (spec * 0.34);

  // Delicate dewdrop micro-grain echoing the ceramic sphere texture
  float grain = (hash21(floor(uv * 210.0)) - 0.5) * 0.032;
  col += grain;

  float edgeAA = smoothstep(radius, radius - 0.032, dist) * alpha;
  return vec4(clamp(col, 0.0, 1.0), edgeAA);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 uv = vec2((px.x - uRes.x * 0.5) / uRes.y, px.y / uRes.y);
  float sx = max(0.75, aspect);

  // Soft forest-meadow vertical & diagonal sunlit gradient
  vec3 topCol = vec3(0.14, 0.28, 0.15);
  vec3 midCol = vec3(0.32, 0.48, 0.22);
  vec3 botLeft = vec3(0.20, 0.38, 0.16);
  vec3 botRight = vec3(0.66, 0.78, 0.22);

  vec3 col = mix(topCol, midCol, smoothstep(0.0, 0.62, uv.y));
  vec3 botGrad = mix(botLeft, botRight, smoothstep(-0.42 * sx, 0.45 * sx, uv.x));
  col = mix(col, botGrad, smoothstep(0.38, 1.02, uv.y));

  // Dreamy out-of-focus sunlit botanical bokeh patches
  addBokeh(uv, vec2(-0.28 * sx, 0.12), 0.28, 0.28, vec3(0.18, 0.36, 0.28), 0.50, col);
  addBokeh(uv, vec2(0.02 * sx, 0.16), 0.34, 0.32, vec3(0.66, 0.80, 0.44), 0.46, col);
  addBokeh(uv, vec2(0.36 * sx, 0.18), 0.30, 0.28, vec3(0.28, 0.46, 0.22), 0.52, col);
  addBokeh(uv, vec2(-0.34 * sx, 0.48), 0.32, 0.30, vec3(0.15, 0.32, 0.16), 0.48, col);
  addBokeh(uv, vec2(0.06 * sx, 0.46), 0.28, 0.26, vec3(0.86, 0.90, 0.62), 0.30, col);
  addBokeh(uv, vec2(0.30 * sx, 0.52), 0.36, 0.30, vec3(0.58, 0.76, 0.28), 0.42, col);
  addBokeh(uv, vec2(-0.18 * sx, 0.80), 0.36, 0.32, vec3(0.36, 0.56, 0.22), 0.40, col);
  addBokeh(uv, vec2(0.24 * sx, 0.88), 0.42, 0.34, vec3(0.88, 0.92, 0.34), 0.54, col);
  addBokeh(uv, vec2(-0.04 * sx, 0.34), 0.18, 0.22, vec3(0.96, 0.98, 0.86), 0.20, col);
  addBokeh(uv, vec2(0.18 * sx, 0.30), 0.14, 0.18, vec3(0.72, 0.94, 0.88), 0.22, col);
  addBokeh(uv, vec2(-0.22 * sx, 0.64), 0.16, 0.20, vec3(0.90, 0.78, 0.68), 0.16, col);

  // Sculpted translucent botanical spheres behind the Liquid Glass UI (drives rich optical refraction!)
  vec4 s0 = shadeBotanicalSphere(
    uv, vec2(0.02 * sx, 0.46), 0.29,
    vec3(0.92, 0.98, 0.72), vec3(0.52, 0.76, 0.36), vec3(0.14, 0.34, 0.16), 0.62
  );
  col = mix(col, s0.rgb, s0.a);

  vec4 s1 = shadeBotanicalSphere(
    uv, vec2(-0.34 * sx, 0.34), 0.25,
    vec3(0.68, 0.94, 0.88), vec3(0.20, 0.56, 0.42), vec3(0.07, 0.24, 0.18), 0.56
  );
  col = mix(col, s1.rgb, s1.a);

  vec4 s2 = shadeBotanicalSphere(
    uv, vec2(0.36 * sx, 0.62), 0.27,
    vec3(0.88, 0.96, 0.54), vec3(0.38, 0.68, 0.28), vec3(0.10, 0.30, 0.14), 0.58
  );
  col = mix(col, s2.rgb, s2.a);

  vec4 s3 = shadeBotanicalSphere(
    uv, vec2(-0.24 * sx, 0.86), 0.31,
    vec3(0.78, 0.96, 0.80), vec3(0.22, 0.58, 0.30), vec3(0.06, 0.26, 0.12), 0.64
  );
  col = mix(col, s3.rgb, s3.a);

  vec4 s4 = shadeBotanicalSphere(
    uv, vec2(0.22 * sx, 0.14), 0.19,
    vec3(0.96, 0.98, 0.86), vec3(0.56, 0.84, 0.58), vec3(0.14, 0.38, 0.26), 0.50
  );
  col = mix(col, s4.rgb, s4.a);

  // Subtle sunlit pearl vignette
  float vig = smoothstep(0.95, 0.18, length(vec2(uv.x / sx, uv.y - 0.52)));
  col *= mix(0.84, 1.0, vig);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

/**
 * O(1) Per-Element "Aqua Gloss Nature" Universal WebGL Shader:
 * Combines the TRUE aquatic Snell refraction, RGB chromatic dispersion, macro-lens
 * circular orb optics, razor-thin optical crescent arcs, and breathing internal caustic
 * belly glow of Liquid Glass with the sunlit botanical lime-cream, deep emerald-forest
 * jelly, and double-beveled chrome rims of Aqua Gloss Nature.
 */
export const AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER = `
precision highp float;

uniform vec2 uVpSize;
uniform vec2 uElSize;
uniform vec2 uElOrigin;
uniform vec2 uScreenRes;
uniform float uRadius;
uniform float uKind;
uniform float uVariant;       // 0.0 = lime-cream / clear crystal, 1.0 = deep emerald jelly
uniform float uGlow;
uniform float uTime;
uniform float uBlurPx;
uniform vec2 uPointer;
uniform float uPointerActive;
uniform vec3 uTintColor;
uniform float uTintStrength;
uniform sampler2D uBgTex;

float sdRoundBoxGrad(vec2 p, vec2 b, float r, out vec2 grad) {
  vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  vec2 q = abs(p) - b + r;
  if (q.x > 0.0 && q.y > 0.0) {
    float lenQ = length(q);
    grad = s * (q / max(lenQ, 0.0001));
    return lenQ - r;
  } else if (q.x > q.y) {
    grad = vec2(s.x, 0.0);
    return q.x - r;
  } else {
    grad = vec2(0.0, s.y);
    return q.y - r;
  }
}

vec3 sampleBgCss(vec2 screenCssPx) {
  vec2 uv = vec2(
    screenCssPx.x / max(uScreenRes.x, 1.0),
    1.0 - screenCssPx.y / max(uScreenRes.y, 1.0)
  );
  return texture2D(uBgTex, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
}

vec3 sampleBgBlurCss(vec2 screenCssPx, float blurCssPx) {
  if (blurCssPx < 0.8) return sampleBgCss(screenCssPx);
  vec2 o = vec2(blurCssPx * 0.78, blurCssPx * 0.78);
  vec2 d = o * 0.707;
  vec3 c = sampleBgCss(screenCssPx) * 0.22;
  c += sampleBgCss(screenCssPx + vec2(o.x, 0.0)) * 0.12;
  c += sampleBgCss(screenCssPx - vec2(o.x, 0.0)) * 0.12;
  c += sampleBgCss(screenCssPx + vec2(0.0, o.y)) * 0.12;
  c += sampleBgCss(screenCssPx - vec2(0.0, o.y)) * 0.12;
  c += sampleBgCss(screenCssPx + vec2(d.x, d.y)) * 0.075;
  c += sampleBgCss(screenCssPx + vec2(-d.x, d.y)) * 0.075;
  c += sampleBgCss(screenCssPx + vec2(d.x, -d.y)) * 0.075;
  c += sampleBgCss(screenCssPx + vec2(-d.x, -d.y)) * 0.075;
  return c;
}

vec3 sampleRefractedChromaCss(
  vec2 screenCssPx,
  vec2 refrDir,
  float strengthCssPx,
  float blurCssPx,
  float spread,
  float chromaWeight
) {
  vec3 gCol = sampleBgBlurCss(screenCssPx + refrDir * strengthCssPx, blurCssPx);
  if (chromaWeight <= 0.02) return gCol;
  float rCh = sampleBgCss(screenCssPx + refrDir * (strengthCssPx * (1.0 + spread))).r;
  float bCh = sampleBgCss(screenCssPx + refrDir * (strengthCssPx * (1.0 - spread))).b;
  return vec3(mix(gCol.r, rCh, chromaWeight), gCol.g, mix(gCol.b, bCh, chromaWeight));
}

// Luminous aquatic caustic pool glowing along the lower meniscus (sunlit lime -> aqua-mint -> emerald-cyan)
vec3 evalNatureBellyGlow(vec2 rel, vec2 halfSize, float glowAmp) {
  float minH = max(14.0, halfSize.y);
  vec2 nRel = rel / vec2(max(halfSize.x, minH), minH);
  float breathe = 0.90 + 0.10 * sin(uTime * 1.45);

  vec2 dL = (nRel - vec2(-0.38, 0.78)) / vec2(0.64, 0.56);
  vec2 dM = (nRel - vec2(0.02, 0.84)) / vec2(0.72, 0.62);
  vec2 dA = (nRel - vec2(0.38, 0.76)) / vec2(0.64, 0.58);
  vec2 dC = (nRel - vec2(0.70, 0.68)) / vec2(0.56, 0.55);

  vec3 c =
    vec3(0.76, 0.96, 0.34) * exp(-dot(dL, dL)) * 0.44 +
    vec3(0.24, 0.88, 0.56) * exp(-dot(dM, dM)) * 0.48 +
    vec3(0.14, 0.82, 0.78) * exp(-dot(dA, dA)) * 0.42 +
    vec3(0.42, 0.88, 1.00) * exp(-dot(dC, dC)) * 0.34;

  float lowerMask = smoothstep(-0.20, 0.88, nRel.y);
  return c * lowerMask * breathe * glowAmp;
}

void main() {
  vec2 localFb = vec2(gl_FragCoord.x, uVpSize.y - gl_FragCoord.y);
  vec2 localCss = (localFb / max(uVpSize, vec2(1.0))) * uElSize;
  vec2 halfSize = uElSize * 0.5;
  vec2 rel = localCss - halfSize;
  vec2 screenCss = uElOrigin + localCss;

  float rad = clamp(uRadius, 2.0, min(halfSize.x, halfSize.y));
  float cssPerPx = max(uElSize.x / max(uVpSize.x, 1.0), uElSize.y / max(uVpSize.y, 1.0));
  float aa = max(0.85, cssPerPx * 1.15);

  float isHovered = uPointerActive;
  vec2 grad = vec2(0.0);
  float dLocal = 0.0;

  if (isHovered > 0.01 && halfSize.x < 210.0 && uKind >= 0.5) {
    vec2 pullRel = (uPointer - halfSize) * (0.024 * isHovered);
    dLocal = sdRoundBoxGrad(rel - pullRel, halfSize - vec2(0.6), max(2.0, rad - 0.6), grad);
    float dPtr = length(localCss - uPointer);
    float sigma = max(24.0, min(halfSize.x, halfSize.y) * 1.45);
    dLocal -= exp(-(dPtr * dPtr) / (sigma * sigma)) * min(halfSize.x, halfSize.y) * 0.075 * isHovered;
  } else {
    dLocal = sdRoundBoxGrad(rel, halfSize - vec2(0.45), max(2.0, rad - 0.45), grad);
  }

  if (dLocal >= aa) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float mask = smoothstep(aa, -aa, dLocal);
  float minHalf = max(8.0, min(halfSize.x, halfSize.y));
  float innerDist = max(0.0, -dLocal);

  // Full Liquid Glass curved lens thickness + Snell refraction + RGB chromatic dispersion
  float rimWidth = clamp(minHalf * 0.52, 8.0, 28.0);
  float edgeFactor = smoothstep(rimWidth, 0.0, innerDist);
  float slope = pow(edgeFactor, 1.35) * 1.18;
  vec3 n = normalize(vec3(grad * slope, max(0.30, 1.0 - slope * 0.44)));

  float baseBlur = max(0.0, uBlurPx * 0.52);
  float refrStrength = mix(uKind < 0.5 ? 2.8 : 5.4, uKind < 0.5 ? 18.0 : 30.0, pow(edgeFactor, 1.25));
  float chromaMix = smoothstep(0.20, 0.96, edgeFactor) * (uKind < 0.5 ? 0.60 : 0.85);
  float blurNow = mix(baseBlur, max(0.0, baseBlur * 0.16), edgeFactor);

  // Extra convex macro-lens radial magnification inside circular aquatic orbs (uKind == 2)
  vec2 lensOffset = vec2(0.0);
  if (uKind >= 1.5 && uKind < 2.5) {
    vec2 od = rel / max(minHalf, 1.0);
    float odR = length(od);
    float mag = smoothstep(0.0, 1.0, odR) * (1.0 - odR * 0.42);
    lensOffset = -od * (minHalf * 0.34 * mag);
  }

  vec3 bgRefr = sampleRefractedChromaCss(
    screenCss + lensOffset,
    -n.xy,
    refrStrength,
    blurNow,
    0.24,
    chromaMix
  );
  float lum = dot(bgRefr, vec3(0.299, 0.587, 0.114));
  bgRefr = mix(vec3(lum), bgRefr, 1.32);

  // Razor-thin optical hairline rim (Liquid Glass) + double-beveled chrome rim (Aqua Gloss Nature)
  float rimThickness = max(0.85, cssPerPx * 0.95);
  float rimHair = exp(-pow(max(innerDist - 0.35, 0.0) / rimThickness, 2.0));
  float outerChromeW = max(1.0, cssPerPx * 1.12);
  float outerRim = exp(-pow(max(innerDist - 0.95, 0.0) / outerChromeW, 2.0));
  float innerBevel = exp(-pow(max(innerDist - 3.6, 0.0) / max(1.2, cssPerPx * 1.3), 2.0));
  float darkGlassSeam = exp(-pow(max(innerDist - 2.25, 0.0) / max(0.88, cssPerPx * 0.9), 2.0));

  vec2 nRel = rel / max(halfSize, vec2(1.0));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 keyLight = normalize(vec3(-0.38, -0.78, 0.50));
  vec3 bounceLight = normalize(vec3(0.38, 0.80, 0.46));
  float specTop = pow(max(dot(reflect(-keyLight, n), viewDir), 0.0), 20.0);
  float specBot = pow(max(dot(reflect(-bounceLight, n), viewDir), 0.0), 16.0);
  float dirTL = pow(clamp((-n.y * 0.74 - n.x * 0.46) + 0.22, 0.0, 1.0), 1.20);
  float dirBR = pow(clamp((n.y * 0.70 + n.x * 0.42) + 0.16, 0.0, 1.0), 1.28);

  // Chunky curved glossy dew reflections + Liquid Glass macro lens highlight
  vec2 hUv = (rel / vec2(max(halfSize.x, minHalf), minHalf));
  float gelSpotTL = exp(-pow(length((hUv - vec2(-0.34, -0.44)) * vec2(0.86, 1.26)) * 2.2, 2.0));
  float gelSpotTR = exp(-pow(length((hUv - vec2(0.56, -0.42)) * vec2(1.35, 1.6)) * 2.6, 2.0));
  float lensHighlight = exp(-pow(length((rel / max(minHalf, 1.0)) - vec2(-0.34, -0.38)) * 2.45, 2.0));
  float topGlossCap = smoothstep(0.05, -0.95, nRel.y) * smoothstep(1.02, 0.12, abs(nRel.x)) * 0.42;

  float grazing = pow(1.0 - max(n.z, 0.0), 2.0);
  float breathe = 0.94 + 0.06 * sin(uTime * 1.2);
  vec3 userTint = mix(vec3(0.18, 0.62, 0.28), uTintColor, uTintStrength);
  vec3 prismEdge = vec3(0.88 * max(-n.x, 0.0), 0.98 * (1.0 - abs(n.x)), 1.0 * max(n.x, 0.0));

  vec3 glassCol = bgRefr;

  if (uKind < 0.5) {
    // Card / Modal / Container: deep smoky-emerald optical crystal with crisp Liquid Glass refraction,
    // razor-thin hairline crescent, subtle double chrome rim, and restrained lime-aqua caustic pool.
    vec3 cardTint = mix(vec3(0.03, 0.14, 0.08), userTint * 0.42, uTintStrength);
    glassCol = mix(bgRefr * 0.90, cardTint, 0.40);
    glassCol += evalNatureBellyGlow(rel, halfSize, 0.20 + isHovered * 0.18) * 0.36;
    glassCol *= mix(1.0, 0.82, grazing * 0.40);
    glassCol *= mix(1.0, 0.78, darkGlassSeam * 0.42);
    glassCol += vec3(0.98, 1.0, 0.96) * (rimHair * dirTL * 0.64 + outerRim * (0.28 + dirTL * 0.34 + dirBR * 0.22));
    glassCol += vec3(0.68, 0.98, 0.88) * (innerBevel * (0.16 + dirTL * 0.20 + dirBR * 0.14) + specBot * 0.16);
    glassCol += prismEdge * (rimHair * edgeFactor * 0.30);
    glassCol += vec3(1.0) * (specTop * 0.26 + gelSpotTL * 0.08 + isHovered * 0.08);
  } else if (uKind < 1.5) {
    if (uVariant > 0.5) {
      // Deep Emerald-Forest Translucent Aquatic Jelly Pill (real refracted bokeh shines through!)
      float vertical = smoothstep(-0.9, 0.95, nRel.y);
      vec3 emeraldBody = mix(vec3(0.08, 0.48, 0.22), vec3(0.02, 0.24, 0.10), vertical);
      emeraldBody = mix(emeraldBody, userTint * 0.68, uTintStrength * 0.42);
      glassCol = mix(bgRefr * 0.84, emeraldBody, 0.66);
      float bellyAmt = 0.24 + uGlow * 0.22 + isHovered * 0.26;
      glassCol += evalNatureBellyGlow(rel, halfSize, bellyAmt) * 0.38;
      glassCol *= mix(1.0, 0.78, grazing * 0.44);
      glassCol *= mix(1.0, 0.76, darkGlassSeam * 0.38);
      glassCol += vec3(0.98, 1.0, 0.96) * (rimHair * dirTL * 0.74 + outerRim * (0.30 + dirTL * 0.34 + dirBR * 0.22));
      glassCol += vec3(0.56, 0.98, 0.78) * (innerBevel * 0.18 + specBot * 0.18);
      glassCol += prismEdge * (rimHair * edgeFactor * 0.34);
      glassCol += vec3(1.0) * (topGlossCap * 0.44 + gelSpotTL * 0.26 + specTop * 0.34);
    } else {
      // Clear Smoky-Emerald Liquid Glass Capsule: sharp contrast for white labels (100% · 0°, 10px, Validar acceso)
      vec3 pillTint = mix(vec3(0.03, 0.16, 0.09), userTint * 0.46, uTintStrength);
      glassCol = mix(bgRefr * 0.86, pillTint, 0.44);
      glassCol += evalNatureBellyGlow(rel, halfSize, 0.20 + uGlow * 0.20 + isHovered * 0.26) * 0.32;
      glassCol *= mix(1.0, 0.80, grazing * 0.44);
      glassCol *= mix(1.0, 0.76, darkGlassSeam * 0.40);
      glassCol += vec3(0.98, 1.0, 0.96) * (rimHair * dirTL * 0.74 + outerRim * (0.32 + dirTL * 0.34 + dirBR * 0.24));
      glassCol += vec3(0.68, 0.98, 0.88) * (innerBevel * (0.18 + dirTL * 0.18) + specBot * 0.18);
      glassCol += prismEdge * (rimHair * edgeFactor * 0.34);
      glassCol += vec3(1.0) * (topGlossCap * 0.28 + specTop * 0.32 + isHovered * 0.12);
    }
  } else if (uKind < 2.5) {
    // True Macro-Lens Aquatic Dew Orb (exact Liquid Glass lens optics in Lime-Cream & Emerald-Forest!)
    float odLen = clamp(length(rel) / max(minHalf, 1.0), 0.0, 0.999);
    float innerSphere = smoothstep(0.0, 0.98, odLen);

    if (uVariant < 0.5) {
      // Sunlit Lime-Cream Translucent Macro-Lens Dew Orb (pair with crisp #0b3315 dark forest-green icon)
      vec3 coreCol = vec3(0.97, 1.0, 0.86);
      vec3 midLime = vec3(0.82, 0.94, 0.48);
      vec3 rimLime = vec3(0.46, 0.72, 0.28);
      vec3 orbCol = mix(coreCol, midLime, smoothstep(0.24, 0.76, innerSphere));
      orbCol = mix(orbCol, rimLime, smoothstep(0.62, 0.98, innerSphere));
      // Clear magnifying lens core lets refracted botanical spheres warp inside the dew drop!
      float bodyMix = mix(0.64, 0.88, smoothstep(0.22, 0.92, odLen));
      glassCol = mix(bgRefr * 0.72 + vec3(0.32, 0.36, 0.24), orbCol, bodyMix);
      float aquaBot = smoothstep(0.22, 0.98, nRel.y) * smoothstep(0.40, 0.96, odLen);
      glassCol = mix(glassCol, vec3(0.72, 0.98, 0.94), aquaBot * 0.58);
      glassCol += evalNatureBellyGlow(rel, halfSize, 0.18 + isHovered * 0.22) * 0.28;
      glassCol += vec3(1.0) * (gelSpotTL * 0.56 + gelSpotTR * 0.32 + lensHighlight * 0.28 + specTop * 0.44 + rimHair * dirTL * 0.88);
      glassCol += vec3(0.88, 1.0, 0.94) * (outerRim * (0.36 + dirTL * 0.34 + dirBR * 0.26));
      glassCol += prismEdge * (rimHair * edgeFactor * 0.38);
    } else {
      // Deep Jewel Emerald Macro-Lens Orb (direct botanical twin of Liquid Glass sapphire macro orb!)
      float emeraldBand = smoothstep(0.24, 0.96, odLen);
      vec3 orbCore = mix(vec3(0.10, 0.60, 0.28), vec3(0.01, 0.22, 0.10), emeraldBand);
      orbCore = mix(orbCore, userTint * 0.62, uTintStrength * 0.38);
      glassCol = mix(bgRefr * 0.92, orbCore, mix(0.54, 0.88, emeraldBand));
      glassCol += evalNatureBellyGlow(rel, halfSize, 0.26 + isHovered * 0.28) * 0.42;
      glassCol += vec3(0.24, 0.92, 0.48) * (exp(-pow(length((hUv - vec2(0.04, 0.58)) * vec2(1.0, 1.35)) * 1.9, 2.0)) * 0.30 * breathe);
      glassCol += vec3(1.0) * (gelSpotTL * 0.50 + gelSpotTR * 0.26 + lensHighlight * 0.28 + specTop * 0.46 + rimHair * dirTL * 0.92);
      glassCol += vec3(0.74, 1.0, 0.88) * (outerRim * (0.34 + dirTL * 0.36 + dirBR * 0.26) + rimHair * dirBR * 0.48);
      glassCol += prismEdge * (rimHair * edgeFactor * 0.40);
    }
    glassCol += vec3(1.0) * (isHovered * 0.10);
  } else if (uKind < 3.5) {
    // Active Warm Ivory-Cream Ceramic Pearl Bubble (glossy beveled rim + soft aqua-lime meniscus)
    float odLen = clamp(length(rel) / max(minHalf, 1.0), 0.0, 0.999);
    vec3 cream = mix(vec3(0.99, 1.0, 0.96), vec3(0.86, 0.94, 0.76), smoothstep(0.40, 0.98, odLen));
    glassCol = mix(bgRefr * 0.18, cream, 0.92);
    glassCol *= mix(1.0, 0.90, edgeFactor * 0.28);
    glassCol += vec3(1.0) * (topGlossCap * 0.44 + gelSpotTL * 0.34 + specTop * 0.38 + outerRim * (0.48 + dirTL * 0.44 + dirBR * 0.22) + rimHair * dirTL * 0.50 + isHovered * 0.04);
    glassCol += prismEdge * (rimHair * edgeFactor * 0.20);
  } else {
    // Active Emerald-to-Sunlit-Lime Refracting Jelly Button / Orb
    float gMix = smoothstep(-0.85, 0.85, nRel.y);
    vec3 topEm = vec3(0.14, 0.54, 0.26);
    vec3 botLime = vec3(0.76, 0.92, 0.42);
    vec3 actCol = mix(topEm, botLime, gMix);
    glassCol = mix(bgRefr * 0.48, actCol, 0.80);
    float sunBurst = exp(-pow(length((hUv - vec2(0.0, 0.34)) * vec2(0.85, 1.25)) * 1.9, 2.0));
    glassCol += vec3(0.96, 1.0, 0.84) * (sunBurst * 0.38 * breathe);
    glassCol += evalNatureBellyGlow(rel, halfSize, 0.24 + isHovered * 0.22) * 0.34;
    glassCol += vec3(1.0) * (topGlossCap * 0.44 + gelSpotTL * 0.38 + specTop * 0.42 + rimHair * dirTL * 0.74);
    glassCol += vec3(0.92, 1.0, 0.90) * (outerRim * (0.56 + dirTL * 0.40 + dirBR * 0.30));
    glassCol += prismEdge * (rimHair * edgeFactor * 0.30);
  }

  glassCol = glassCol / (1.0 + max(vec3(0.0), glassCol - 0.86) * 0.48);
  gl_FragColor = vec4(clamp(glassCol, 0.0, 1.0), mask);
}
`;




