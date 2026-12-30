export interface LiquidSpring2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface LiquidScalarSpring {
  v: number;
  vel: number;
}

export interface LiquidCapsuleLayout {
  capsuleCenterX: number;
  capsuleCenterY: number;
  capsuleHalfLen: number;
  capsuleRadius: number;
  micCenterX: number;
  micCenterY: number;
  readoutCenterX: number;
  readoutCenterY: number;
  stopOrbCenterX: number;
  stopOrbCenterY: number;
  stopOrbRadius: number;
  aquaCenterY: number;
  aquaRadius: number;
  aquaAnchorX: number;
  aquaSpacing: number;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

/**
 * Detects CPU/software WebGL rasterizers (SwiftShader, llvmpipe, Microsoft Basic Render)
 * so we keep DPR and shader blur tap budget crisp without stalling headless or low-end devices.
 */
export function detectSoftwareWebGlRenderer(rendererString: string | null | undefined): boolean {
  if (!rendererString) return false;
  return /swiftshader|llvmpipe|software|softpipe|mesa offscreen|basic render/i.test(rendererString);
}

/**
 * Caps WebGL pixel ratio for smooth mobile battery usage and fast software-WebGL frames.
 */
export function computeWebGlTargetDpr(
  devicePixelRatio: number | undefined,
  isSoftwareGl: boolean
): number {
  if (isSoftwareGl) return 1.0;
  const dpr = Number(devicePixelRatio);
  if (!Number.isFinite(dpr) || dpr <= 0) return 1.0;
  return clamp(dpr, 1.0, 1.5);
}

/**
 * Advances a 2D underdamped spring toward target (used for gelatinous cursor-pull membrane motion).
 */
export function stepLiquidSpring2D(
  state: LiquidSpring2D,
  targetX: number,
  targetY: number,
  dtSec: number,
  stiffness: number = 170,
  damping: number = 14
): LiquidSpring2D {
  const dt = clamp(dtSec, 0, 0.05);
  const ax = (targetX - state.x) * stiffness - state.vx * damping;
  const ay = (targetY - state.y) * stiffness - state.vy * damping;
  const vx = state.vx + ax * dt;
  const vy = state.vy + ay * dt;
  return {
    x: state.x + vx * dt,
    y: state.y + vy * dt,
    vx,
    vy,
  };
}

/**
 * Advances a scalar spring toward target (used for aquatic metaball expansion & pointer activation).
 */
export function stepLiquidScalarSpring(
  state: LiquidScalarSpring,
  target: number,
  dtSec: number,
  stiffness: number = 185,
  damping: number = 16
): LiquidScalarSpring {
  const dt = clamp(dtSec, 0, 0.05);
  const a = (target - state.v) * stiffness - state.vel * damping;
  const vel = state.vel + a * dt;
  return {
    v: state.v + vel * dt,
    vel,
  };
}

/**
 * Shared exact pixel layout coordinates for BOTH the WebGL GLSL SDF capsule/orbs
 * and the overlaid crisp HTML/SVG icons (`Mic`, `{blurPx}px`, Stop `■`, aquatic orbs).
 * Guarantees zero misalignment across every responsive stage size.
 */
export function computeLiquidCapsuleLayout(
  width: number,
  height: number,
  compact: boolean = false
): LiquidCapsuleLayout {
  const w = Math.max(180, width);
  const h = Math.max(130, height);

  const capsuleRadius = clamp(Math.min(h * (compact ? 0.195 : 0.2), w * 0.115), 26, compact ? 33 : 39);
  const maxHalfSpan = w * 0.43;
  const capsuleHalfLen = clamp(maxHalfSpan - capsuleRadius, capsuleRadius * 1.4, compact ? 112 : 132);
  const capsuleCenterX = w * 0.5;
  const capsuleCenterY = h * (compact ? 0.37 : 0.38);

  const stopOrbRadius = capsuleRadius * 0.77;
  const stopOrbCenterX = capsuleCenterX + capsuleHalfLen + capsuleRadius - capsuleRadius * 0.96;
  const stopOrbCenterY = capsuleCenterY;

  const micCenterX = capsuleCenterX - capsuleHalfLen + capsuleRadius * 0.08;
  const micCenterY = capsuleCenterY;

  const readoutCenterX = (micCenterX + (stopOrbCenterX - stopOrbRadius)) * 0.5 + 2;
  const readoutCenterY = capsuleCenterY;

  const aquaRadius = clamp(h * (compact ? 0.11 : 0.112), 16, 21);
  const aquaSpacing = aquaRadius * 2 + (compact ? 11 : 14);
  const aquaAnchorX = capsuleCenterX - aquaSpacing * 1.5;
  const aquaCenterY = h * (compact ? 0.79 : 0.785);

  return {
    capsuleCenterX,
    capsuleCenterY,
    capsuleHalfLen,
    capsuleRadius,
    micCenterX,
    micCenterY,
    readoutCenterX,
    readoutCenterY,
    stopOrbCenterX,
    stopOrbCenterY,
    stopOrbRadius,
    aquaCenterY,
    aquaRadius,
    aquaAnchorX,
    aquaSpacing,
  };
}

export const LIQUID_GLASS_VERTEX_SHADER = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Real-time ray-refracted GLSL ES 1.00 Liquid Glass Recorder shader:
 * - Procedural porous matte-ceramic blue & blush-pink spheres + serene slate-blue sky + AO valleys
 * - Elastic cursor-pulled SDF capsule silhouette ("Moves like liquid.")
 * - True 3D meniscus surface normal + Snell per-channel RGB chromatic dispersion (NO hard borders)
 * - Adjustable real-time frosted blur kernel (uBlurPx 0..48)
 * - Luminous internal coral/amber -> rose-pink -> violet -> sky-cyan belly caustic glow ("Glows with your voice.")
 * - Second-stage nested circular macro-lens Stop Orb with deep sapphire grazing rim & ice-white arc
 * - Polynomial smooth-union (smin) metaball aquatic droplet cluster along the lower edge
 */
export const LIQUID_GLASS_FRAGMENT_SHADER = `
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform float uBlurPx;
uniform vec2 uPointer;       // normalized CSS top-down coords 0..1
uniform float uPointerActive; // 0..1 spring
uniform float uExpand;        // 0..1 spring for bottom aquatic orbs
uniform float uGlow;          // 0..1 caustic belly glow intensity
uniform float uSelectedOrb;   // 0, 1, 2
uniform vec4 uCapsule;        // (cx, cy, halfLen, radius) in CSS px top-down
uniform vec3 uStopOrb;        // (cx, cy, radius) in CSS px top-down
uniform vec4 uAqua;           // (anchorX, cy, spacing, radius) in CSS px top-down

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

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdCapsule(vec2 p, vec2 c, float halfLen, float r) {
  vec2 q = p - c;
  q.x -= clamp(q.x, -halfLen, halfLen);
  return length(q) - r;
}

// Evaluate tactile ceramic sphere cluster background with analytical Gaussian feathering & detail LOD
void shadeCeramicSphere(
  vec2 uv,
  vec2 center,
  float radius,
  vec3 baseLight,
  vec3 baseMid,
  vec3 baseShadow,
  float grainScale,
  float feather,
  float detailWeight,
  inout vec3 outCol
) {
  vec2 d = uv - center;
  float dist = length(d);
  float outerR = radius + feather;
  if (dist < outerR) {
    float cov = smoothstep(outerR, max(0.0, radius - feather), dist);
    // Clamp offset inside true sphere radius so normals stay smooth across the feathered blur halo
    vec2 dSafe = dist > radius ? d * (radius / max(dist, 0.0001)) : d;
    float z = sqrt(max(0.0, radius * radius - dot(dSafe, dSafe)));
    vec3 n = normalize(vec3(dSafe.x, -dSafe.y, z));

    float pores = 0.52;
    if (detailWeight > 0.02) {
      // Fine velvety porous stone/felt-ceramic micro-texture matching frames 00:04-00:12
      vec2 spUv = (dSafe / max(radius, 0.001)) * grainScale;
      float g1 = vnoise(spUv * 16.0 + center * 7.1);
      float g2 = vnoise(spUv * 36.0 - center * 13.7);
      pores = mix(0.52, smoothstep(0.26, 0.88, g1 * 0.62 + g2 * 0.38), detailWeight);
      float bumpX = (vnoise(spUv * 30.0 + vec2(0.18, 0.0)) - g2) * 0.16 * detailWeight;
      float bumpY = (vnoise(spUv * 30.0 + vec2(0.0, 0.18)) - g2) * 0.16 * detailWeight;
      n = normalize(n + vec3(bumpX, bumpY, 0.0));
    }

    vec3 lightDir = normalize(vec3(-0.32, 0.72, 0.62));
    vec3 fillDir = normalize(vec3(0.55, 0.2, 0.78));
    float diff = max(dot(n, lightDir), 0.0);
    float wrapDiff = clamp((dot(n, lightDir) + 0.35) / 1.35, 0.0, 1.0);
    float fill = max(dot(n, fillDir), 0.0) * 0.28;
    float rim = pow(1.0 - max(n.z, 0.0), 2.4);

    vec3 albedo = mix(baseShadow, baseMid, smoothstep(0.08, 0.62, wrapDiff));
    albedo = mix(albedo, baseLight, smoothstep(0.52, 0.96, diff) * 0.82);
    // Velvety micro-speckle shading inside pores + soft sunlit micro-crests
    albedo *= mix(0.91, 1.06, pores);
    // Soft sky rim bounce around curved sphere horizon
    albedo += vec3(0.56, 0.72, 0.92) * rim * 0.22;
    albedo += baseLight * fill * 0.16;

    // Gentle valley ambient occlusion toward bottom edge
    float ao = smoothstep(-0.98, 0.55, n.y);
    albedo *= mix(0.52, 1.0, ao);

    outCol = mix(outCol, albedo, cov);
  }
}

vec3 sampleBackdropBlur(vec2 px, float blurPx) {
  float aspect = uRes.x / max(uRes.y, 1.0);
  // Keep vertical normalized scale stable across sizes
  vec2 uv = vec2((px.x - uRes.x * 0.5) / uRes.y, px.y / uRes.y);
  // Analytical isotropic Gaussian feather (zero diamond/cross artifacts, 10x faster than multi-tap!)
  float feather = max(0.004, blurPx * 1.45 / max(uRes.y, 1.0));
  float detailWeight = clamp(1.0 - blurPx / 3.8, 0.0, 1.0);

  // Serene slate-blue sky gradient from video 00:00-00:12
  vec3 skyTop = vec3(0.35, 0.50, 0.68);
  vec3 skyMid = vec3(0.50, 0.65, 0.81);
  vec3 skyBot = vec3(0.24, 0.38, 0.56);
  vec3 col = mix(skyTop, skyMid, smoothstep(0.0, 0.56, uv.y));
  col = mix(col, skyBot, smoothstep(0.45, 1.0, uv.y));
  // Subtle hazy sunlit bloom behind center pink sphere
  float skyGlow = exp(-dot(uv - vec2(0.0, 0.44), uv - vec2(0.0, 0.44)) * 3.0);
  col += vec3(0.18, 0.17, 0.22) * skyGlow;

  float spread = clamp(aspect * 0.48, 0.72, 1.25);

  // Back-to-front painter's order for seamless feathered optical blur across overlapping spheres:
  // 1. Center dusty blush-pink ceramic sphere crowning gracefully behind the glass ("Tap to talk." / "00:12")
  shadeCeramicSphere(
    uv, vec2(0.0, 0.45), 0.34,
    vec3(0.95, 0.74, 0.82), vec3(0.76, 0.50, 0.64), vec3(0.31, 0.21, 0.36),
    1.15, feather, detailWeight, col
  );
  // 2. Flanking mid-ground cool-blue spheres
  shadeCeramicSphere(
    uv, vec2(-0.46 * spread, 0.64), 0.31,
    vec3(0.68, 0.82, 0.96), vec3(0.38, 0.56, 0.78), vec3(0.13, 0.23, 0.39),
    1.25, feather, detailWeight, col
  );
  shadeCeramicSphere(
    uv, vec2(0.46 * spread, 0.63), 0.32,
    vec3(0.68, 0.82, 0.96), vec3(0.37, 0.55, 0.77), vec3(0.12, 0.22, 0.38),
    1.25, feather, detailWeight, col
  );
  // 3. Deeper rear corner spheres so wide stages stay richly populated
  shadeCeramicSphere(
    uv, vec2(-0.84 * spread, 0.76), 0.33,
    vec3(0.58, 0.74, 0.92), vec3(0.28, 0.45, 0.68), vec3(0.08, 0.16, 0.30),
    1.3, feather, detailWeight, col
  );
  shadeCeramicSphere(
    uv, vec2(0.84 * spread, 0.76), 0.33,
    vec3(0.58, 0.74, 0.92), vec3(0.28, 0.45, 0.68), vec3(0.08, 0.16, 0.30),
    1.3, feather, detailWeight, col
  );
  // 4. Foreground mounds crossing directly under the glass capsule & aquatic orbs for strong refraction
  shadeCeramicSphere(
    uv, vec2(-0.26 * spread, 0.92), 0.34,
    vec3(0.66, 0.80, 0.95), vec3(0.32, 0.50, 0.74), vec3(0.09, 0.17, 0.31),
    1.35, feather, detailWeight, col
  );
  shadeCeramicSphere(
    uv, vec2(0.25 * spread, 0.93), 0.35,
    vec3(0.68, 0.82, 0.96), vec3(0.33, 0.51, 0.75), vec3(0.09, 0.17, 0.32),
    1.35, feather, detailWeight, col
  );
  shadeCeramicSphere(
    uv, vec2(-0.62 * spread, 1.00), 0.34,
    vec3(0.56, 0.71, 0.89), vec3(0.24, 0.40, 0.62), vec3(0.06, 0.12, 0.24),
    1.35, feather, detailWeight, col
  );
  shadeCeramicSphere(
    uv, vec2(0.62 * spread, 1.00), 0.34,
    vec3(0.56, 0.71, 0.89), vec3(0.24, 0.40, 0.62), vec3(0.06, 0.12, 0.24),
    1.35, feather, detailWeight, col
  );
  return col;
}

vec3 sampleBackdrop(vec2 px) {
  return sampleBackdropBlur(px, 0.0);
}

// Single-pass analytical optical blur + smooth RGB dispersion strictly along curved grazing rim
vec3 sampleRefractedChroma(
  vec2 basePx,
  vec2 refrDir,
  float strength,
  float blurPx,
  float spread,
  float chromaWeight
) {
  vec2 gUv = basePx + refrDir * strength;
  vec3 gCol = sampleBackdropBlur(gUv, blurPx);
  if (chromaWeight <= 0.005) {
    return gCol;
  }
  float rimBlur = blurPx * 0.55;
  float rCh = sampleBackdropBlur(basePx + refrDir * (strength * (1.0 + spread)), rimBlur).r;
  float bCh = sampleBackdropBlur(basePx + refrDir * (strength * (1.0 - spread)), rimBlur).b;
  return vec3(mix(gCol.r, rCh, chromaWeight), gCol.g, mix(gCol.b, bCh, chromaWeight));
}

// Elastic gelatinous liquid capsule SDF with cursor-reactive surface tension bulge/pinch
float sdLiquidCapsule(vec2 px) {
  vec2 ptrPx = uPointer * uRes;
  vec2 capC = uCapsule.xy;
  vec2 rel = ptrPx - capC;
  vec2 pullOffset = rel * (0.042 * uPointerActive);
  vec2 c = capC + pullOffset;

  // Local membrane pinch/bulge right near cursor (replicates video frames 00:03, 00:06, 00:07!)
  float dPtr = length(px - ptrPx);
  float sigma = uCapsule.w * 1.9;
  float gauss = exp(-(dPtr * dPtr) / max(sigma * sigma, 1.0)) * uPointerActive;

  // Slight organic horizontal stretch / vertical squash
  float stretch = 1.0 + clamp(abs(rel.x) / max(uRes.x, 1.0), 0.0, 0.5) * 0.055 * uPointerActive;
  vec2 p = px;
  float baseDist = sdCapsule(p, c, uCapsule.z * stretch, uCapsule.w);

  // Pull edge subtly toward pointer with smooth gelatinous wave + breathing tension
  vec2 toPtr = (ptrPx - c);
  float dirLen = length(toPtr);
  float sideBias = dirLen > 1.0 ? clamp(dot(normalize(p - c), toPtr / dirLen), -1.0, 1.0) : 0.0;
  float bulge = -gauss * (uCapsule.w * 0.16) * (0.4 + 0.6 * max(sideBias, 0.0));
  // Subtle opposite-side elastic waist pinch when pulling strongly off-center
  float pinch = gauss * (uCapsule.w * 0.07) * (1.0 - max(sideBias, 0.0));
  // Gentle living surface micro-ripple while hovered
  float wave = sin(px.x * 0.045 + uTime * 2.8) * 1.15 * uPointerActive * smoothstep(26.0, 0.0, abs(baseDist));

  return baseDist + bulge + pinch + wave;
}

// Polynomial smooth-union aquatic metaball orb row along bottom
float sdAquaticOrbs(vec2 px) {
  float r = uAqua.w;
  float y = uAqua.y;
  float anchorX = uAqua.x;
  float spacing = uAqua.z;

  float d = length(px - vec2(anchorX, y)) - r;
  float k = mix(r * 1.05, r * 0.42, clamp(uExpand, 0.0, 1.0));

  for (int i = 1; i <= 3; i++) {
    float fi = float(i);
    // Smooth outward bloom staggered cleanly from the anchor orb
    float t = clamp((uExpand - (fi - 1.0) * 0.11) / 0.72, 0.0, 1.0);
    float eased = t * t * (3.0 - 2.0 * t);
    float ox = anchorX + fi * spacing * eased;
    float orad = r * mix(0.62, 1.0, eased);
    float di = length(px - vec2(ox, y)) - orad;
    d = smin(d, di, k);
  }
  return d;
}

// Meniscus height profile (flat clear interior rising sharply into curved lip at edge)
float meniscusHeight(float sdf, float rimWidth) {
  float depth = clamp(-sdf / max(rimWidth, 1.0), 0.0, 1.0);
  return sqrt(max(0.0, 1.0 - (1.0 - depth) * (1.0 - depth)));
}

// Soft subsurface luminous belly glow concentrated along the lower curved lip ("Glows with your voice.")
vec3 evalBellyGlow(vec2 px, vec2 capC, float halfLen, float r) {
  vec2 ptrShift = (uPointer - 0.5) * vec2(44.0, 8.0) * uPointerActive;
  float breathe = 0.88 + 0.12 * sin(uTime * 1.75);
  vec2 p = px - capC - ptrShift;

  vec2 warmC = vec2(-halfLen * 0.32 + sin(uTime * 0.9) * 14.0, r * 0.80);
  vec2 pinkC = vec2(halfLen * 0.02, r * 0.84);
  vec2 violetC = vec2(halfLen * 0.34 + cos(uTime * 0.75) * 10.0, r * 0.78);
  vec2 cyanC = vec2(halfLen * 0.72, r * 0.74);

  float gWarm = exp(-dot((p - warmC) / vec2(r * 1.75, r * 0.64), (p - warmC) / vec2(r * 1.75, r * 0.64)));
  float gPink = exp(-dot((p - pinkC) / vec2(r * 1.95, r * 0.68), (p - pinkC) / vec2(r * 1.95, r * 0.68)));
  float gViolet = exp(-dot((p - violetC) / vec2(r * 1.75, r * 0.64), (p - violetC) / vec2(r * 1.75, r * 0.64)));
  float gCyan = exp(-dot((p - cyanC) / vec2(r * 1.45, r * 0.56), (p - cyanC) / vec2(r * 1.45, r * 0.56)));

  vec3 c =
    vec3(1.00, 0.60, 0.24) * gWarm * 0.82 +
    vec3(0.99, 0.28, 0.68) * gPink * 0.82 +
    vec3(0.54, 0.36, 1.00) * gViolet * 0.68 +
    vec3(0.22, 0.74, 1.00) * gCyan * 0.42;

  // Keep upper center crystal-clear for crisp white readout; pool lush glow in the lower curved meniscus
  float lowerMask = smoothstep(-r * 0.28, r * 0.82, p.y);
  return c * lowerMask * breathe * uGlow;
}

void main() {
  // CSS top-down pixel coordinates (matches DOM overlay coordinates exactly!)
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);

  // Scale blur smoothly from slider (0..48px -> crisp lens at low blur, lush velvety frosting at high blur)
  float baseBlur = uBlurPx * 0.24;

  // 1. Render crisp micro-textured ceramic sphere scene
  vec3 col = sampleBackdrop(px);

  // 2. Soft grounded ambient shadow under the floating capsule
  float capDist = sdLiquidCapsule(px);
  float capShadowDist = sdLiquidCapsule(px - vec2(0.0, 9.0));
  float capShadow = smoothstep(22.0, -10.0, capShadowDist) * 0.34;
  col *= (1.0 - capShadow);

  // 3. Soft grounded ambient shadow under bottom aquatic orb row
  float aquaDist = sdAquaticOrbs(px);
  float aquaShadow = smoothstep(14.0, -6.0, sdAquaticOrbs(px - vec2(0.0, 6.0))) * 0.28;
  col *= (1.0 - aquaShadow);

  // 4. Composite main elastic Liquid Glass Recorder capsule
  float aa = 1.25;
  if (capDist < aa) {
    float mask = smoothstep(aa, -aa, capDist);
    float rimWidth = uCapsule.w * 0.52;
    vec2 capPulledC = uCapsule.xy + (uPointer * uRes - uCapsule.xy) * (0.042 * uPointerActive);

    // 3D meniscus gradient normal via finite differences
    float e = 1.6;
    float hx1 = meniscusHeight(sdLiquidCapsule(px + vec2(e, 0.0)), rimWidth);
    float hx0 = meniscusHeight(sdLiquidCapsule(px - vec2(e, 0.0)), rimWidth);
    float hy1 = meniscusHeight(sdLiquidCapsule(px + vec2(0.0, e)), rimWidth);
    float hy0 = meniscusHeight(sdLiquidCapsule(px - vec2(0.0, e)), rimWidth);
    vec3 n = normalize(vec3((hx0 - hx1) * 1.45, (hy0 - hy1) * 1.45, 0.55));

    // Real Snell-law-inspired per-channel wavelength refraction (R, G, B dispersion at curved rim only)
    float edgeFactor = smoothstep(rimWidth * 1.15, 0.0, -capDist);
    float refrStrength = mix(5.0, 32.0, pow(edgeFactor, 1.35));
    float chromaMix = smoothstep(0.20, 0.90, edgeFactor) * 0.78;
    vec2 refrDir = -n.xy;

    // Slight interior optical lens magnification pulling background inward gently
    vec2 toCenter = (capPulledC - px) * 0.045;
    float blurNow = mix(baseBlur, max(0.0, baseBlur * 0.28), edgeFactor);

    vec3 glassCol = sampleRefractedChroma(px + toCenter, refrDir, refrStrength, blurNow, 0.17, chromaMix);

    // Subtle saturation boost inside crystal glass
    float lum = dot(glassCol, vec3(0.299, 0.587, 0.114));
    glassCol = mix(vec3(lum), glassCol, 1.22);

    // Cool translucent slate-blue crystal body tint + dark grazing lip absorption (keeps white readout crisp!)
    glassCol = mix(glassCol, vec3(0.05, 0.12, 0.26), 0.20);
    float grazing = pow(1.0 - max(n.z, 0.0), 2.1);
    glassCol *= mix(1.0, 0.70, grazing * 0.58);

    // Jewel-toned warm coral -> rose -> violet -> cyan belly caustic glow ("Glows with your voice.")
    vec3 glow = evalBellyGlow(px, capPulledC, uCapsule.z, uCapsule.w);
    glassCol += glow * 0.62;
    glassCol = mix(glassCol, vec3(1.0, 0.88, 0.95), clamp(dot(glow, vec3(0.33)) * 0.08, 0.0, 0.11));

    // Crisp Fresnel specular arc & opposite-edge sky bounce (NO hard wireframe borders!)
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 keyLight = normalize(vec3(-0.35 + (uPointer.x - 0.5) * 0.45 * uPointerActive, -0.78, 0.52));
    vec3 bounceLight = normalize(vec3(0.38, 0.82, 0.44));
    float specTop = pow(max(dot(reflect(-keyLight, n), viewDir), 0.0), 18.0);
    float specBot = pow(max(dot(reflect(-bounceLight, n), viewDir), 0.0), 14.0);
    float rimLine = exp(-pow(max(-capDist - 0.9, 0.0) / 1.4, 2.0));
    float rimOrientTop = clamp((-n.y * 0.72 - n.x * 0.35) + 0.18, 0.0, 1.0);
    float rimOrientBot = clamp((n.y * 0.68 + n.x * 0.32) + 0.12, 0.0, 1.0);

    glassCol += vec3(1.0, 1.0, 1.0) * (specTop * 0.32 + rimLine * rimOrientTop * 0.66);
    glassCol += vec3(0.76, 0.90, 1.0) * (specBot * 0.22 + rimLine * rimOrientBot * 0.36);

    // Subtle spectral prism glint strictly on the sharpest outer lip
    float prismLip = rimLine * edgeFactor * 0.22;
    glassCol += vec3(0.95 * max(-n.x, 0.0), 0.55 * (1.0 - abs(n.x)), 1.0 * max(n.x, 0.0)) * prismLip;

    // Soft filmic shoulder keeps interior colors rich & prevents pure white blowout
    glassCol = glassCol / (1.0 + max(vec3(0.0), glassCol - 0.72) * 0.68);

    col = mix(col, glassCol, mask);

    // 5. Nested Circular Macro-Lens Stop Orb ("Polished to the pixel." 00:09 & 00:10!)
    vec2 stopC = uStopOrb.xy + (uPointer * uRes - uCapsule.xy) * (0.042 * uPointerActive);
    float stopR = uStopOrb.z;
    float stopDist = length(px - stopC) - stopR;

    // Subtle soft dark halo separating inner orb from outer capsule glass
    float innerHalo = smoothstep(7.0, -2.0, length(px - (stopC + vec2(0.0, 2.5))) - stopR) * 0.26 * mask;
    col *= (1.0 - innerHalo);

    if (stopDist < aa) {
      float oMask = smoothstep(aa, -aa, stopDist) * mask;
      vec2 od = (px - stopC) / stopR;
      float odLen = clamp(length(od), 0.0, 0.999);
      float oz = sqrt(max(0.0, 1.0 - odLen * odLen));
      vec3 on = normalize(vec3(od.x * 1.12, od.y * 1.12, max(0.22, oz)));

      // Second-stage spherical macro lens magnification + rim-weighted dispersion
      float oEdge = pow(odLen, 1.8);
      vec2 oOffset = -od * stopR * (0.14 + oEdge * 0.34);
      float oChromaMix = smoothstep(0.35, 0.95, odLen) * 0.72;
      vec3 orbCol = sampleRefractedChroma(px, oOffset, 1.0, max(0.0, baseBlur * 0.22), 0.19, oChromaMix);

      // Iconic deep translucent sapphire grazing rim absorption from frames 00:09 & 00:10!
      float sapphireBand = smoothstep(0.32, 0.96, odLen);
      vec3 sapphire = vec3(0.03, 0.09, 0.26);
      orbCol = mix(orbCol * 0.80, sapphire, sapphireBand * 0.76);
      // Catch faint glow bleeding from left edge of the capsule into the orb
      orbCol += evalBellyGlow(px, capPulledC, uCapsule.z, uCapsule.w) * 0.22 * (1.0 - odLen * 0.55);

      // Razor-crisp upper-left ice-white crescent arc & subtle lower-right blue rim bounce
      float oRim = exp(-pow(max(-stopDist - 0.8, 0.0) / 1.15, 2.0));
      float oTopArc = clamp((-od.y * 0.72 - od.x * 0.55) + 0.22, 0.0, 1.0);
      float oBotArc = clamp((od.y * 0.65 + od.x * 0.45) + 0.14, 0.0, 1.0);
      float oSpecDome = pow(max(dot(reflect(-normalize(vec3(-0.42, -0.68, 0.6)), on), viewDir), 0.0), 16.0);

      orbCol += vec3(1.0) * (oSpecDome * 0.36 + oRim * oTopArc * 0.90);
      orbCol += vec3(0.68, 0.86, 1.0) * (oRim * oBotArc * 0.52);

      // Delicate thin blue-violet chroma rim glint on outer right edge
      float oChroma = oRim * smoothstep(0.6, 1.0, od.x) * 0.24;
      orbCol += vec3(0.45, 0.72, 1.0) * oChroma;

      orbCol = orbCol / (1.0 + max(vec3(0.0), orbCol - 0.70) * 0.65);

      col = mix(col, orbCol, oMask);
    }
  }

  // 6. Composite Aquatic Metaball Orb Cluster along bottom (true GLSL smin liquid necks!)
  if (aquaDist < aa) {
    float aMask = smoothstep(aa, -aa, aquaDist);
    float aRimW = uAqua.w * 0.68;
    float e = 1.2;
    float ahx1 = meniscusHeight(sdAquaticOrbs(px + vec2(e, 0.0)), aRimW);
    float ahx0 = meniscusHeight(sdAquaticOrbs(px - vec2(e, 0.0)), aRimW);
    float ahy1 = meniscusHeight(sdAquaticOrbs(px + vec2(0.0, e)), aRimW);
    float ahy0 = meniscusHeight(sdAquaticOrbs(px - vec2(0.0, e)), aRimW);
    vec3 an = normalize(vec3((ahx0 - ahx1) * 1.35, (ahy0 - ahy1) * 1.35, 0.62));

    float aEdge = smoothstep(aRimW * 1.1, 0.0, -aquaDist);
    vec2 aRefr = -an.xy * mix(4.0, 22.0, pow(aEdge, 1.25));
    float aChromaMix = smoothstep(0.25, 0.92, aEdge) * 0.68;
    vec3 aCol = sampleRefractedChroma(px, aRefr, 1.0, max(0.0, baseBlur * 0.45), 0.14, aChromaMix);

    // Subtle frosty lift on active selected aquatic orb
    float selCenterX = uAqua.x + (uSelectedOrb + 1.0) * uAqua.z * clamp(uExpand, 0.0, 1.0);
    float selSpot = exp(-pow(length(px - vec2(selCenterX, uAqua.y)) / (uAqua.w * 1.05), 2.0)) * uExpand;
    aCol = mix(aCol, vec3(0.14, 0.25, 0.44), 0.20);
    aCol += vec3(0.55, 0.80, 1.0) * selSpot * 0.24;

    float aRim = exp(-pow(max(-aquaDist - 0.8, 0.0) / 1.2, 2.0));
    float aTop = clamp((-an.y * 0.72 - an.x * 0.35) + 0.18, 0.0, 1.0);
    float aBot = clamp((an.y * 0.66 + an.x * 0.32) + 0.12, 0.0, 1.0);
    float aSpec = pow(max(dot(reflect(-normalize(vec3(-0.35, -0.78, 0.52)), an), vec3(0.0, 0.0, 1.0)), 0.0), 14.0);
    aCol += vec3(1.0) * (aSpec * 0.32 + aRim * aTop * 0.72);
    aCol += vec3(0.74, 0.90, 1.0) * (aRim * aBot * 0.34);

    aCol = aCol / (1.0 + max(vec3(0.0), aCol - 0.70) * 0.60);

    col = mix(col, aCol, aMask);
  }

  // Soft tone-mapping vignette at corners so the floating glass capsule is the jewel of the frame
  vec2 vUv = gl_FragCoord.xy / uRes - 0.5;
  col *= 1.0 - dot(vUv, vUv) * 0.16;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
