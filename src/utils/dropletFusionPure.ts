export interface DropletCircle {
  id: string;
  /** Center X in CSS pixels */
  cx: number;
  /** Center Y in CSS pixels */
  cy: number;
  /** Radius in CSS pixels */
  radius: number;
  /** 0 = standard dark crystal, 1 = active sky-sapphire tint, 2 = gear primary lens */
  tintKind: 0 | 1 | 2;
  /** 0..1 pressed scale / glow feedback */
  pressed: number;
}

export interface DropletFusionPair {
  a: string;
  b: string;
  centerDistance: number;
  edgeGap: number;
  bridgeStrength: number;
}

export interface PackedDropletUniforms {
  count: number;
  smoothK: number;
  circles: Float32Array;
  meta: Float32Array;
}

export const DROPLET_MAX_COUNT = 24;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

/**
 * Inigo Quilez polynomial smooth-minimum (smin).
 * Produces a continuous C1 organic water-drop neck between two circles.
 */
export function sminPoly(a: number, b: number, k: number): number {
  const safeK = Math.max(0.0001, k);
  const h = Math.max(safeK - Math.abs(a - b), 0.0) / safeK;
  return Math.min(a, b) - h * h * safeK * 0.25;
}

/**
 * Computes the optimal liquid-bridge smoothing radius `k` in pixels based on average droplet radius.
 * Tuned so 48–56px buttons begin stretching a visible water-drop meniscus neck when their gap is <= ~42px.
 */
export function computeDropletFusionK(avgRadiusPx: number): number {
  return clamp(avgRadiusPx * 1.42, 18, 52);
}

/**
 * CPU reference implementation of the exact GLSL smooth-union SDF used in the WebGL droplet shader.
 */
export function dropletSmoothUnionDistance(
  px: number,
  py: number,
  droplets: DropletCircle[],
  smoothK: number
): number {
  if (droplets.length === 0) return 1e5;
  let d = 1e5;
  for (let i = 0; i < droplets.length; i++) {
    const c = droplets[i];
    const dist = Math.hypot(px - c.cx, py - c.cy) - c.radius;
    d = i === 0 ? dist : sminPoly(d, dist, smoothK);
  }
  return d;
}

/**
 * Identifies every pair of droplets close enough to actively form a fused water-drop bridge.
 */
export function findFusedDropletPairs(
  droplets: DropletCircle[],
  smoothK?: number
): DropletFusionPair[] {
  if (droplets.length < 2) return [];
  const avgR = droplets.reduce((sum, d) => sum + d.radius, 0) / droplets.length;
  const k = smoothK ?? computeDropletFusionK(avgR);
  const pairs: DropletFusionPair[] = [];

  for (let i = 0; i < droplets.length; i++) {
    for (let j = i + 1; j < droplets.length; j++) {
      const a = droplets[i];
      const b = droplets[j];
      const centerDistance = Math.hypot(b.cx - a.cx, b.cy - a.cy);
      const edgeGap = centerDistance - (a.radius + b.radius);
      // Polynomial smin joins at edgeGap <= k/2 (bridge midpoint SDF <= 0)
      // Visible taut neck / halo attraction starts slightly earlier (~0.85 * k).
      const threshold = k * 0.85;
      if (edgeGap < threshold) {
        const bridgeStrength = clamp(1 - Math.max(0, edgeGap) / Math.max(1, threshold), 0, 1);
        pairs.push({
          a: a.id,
          b: b.id,
          centerDistance,
          edgeGap,
          bridgeStrength,
        });
      }
    }
  }
  return pairs;
}

/**
 * Packs active movable droplets into WebGL1 uniform arrays scaled to framebuffer pixels.
 */
export function packDropletUniforms(
  droplets: DropletCircle[],
  scale: number,
  maxCount: number = DROPLET_MAX_COUNT
): PackedDropletUniforms {
  const cap = Math.max(1, Math.min(DROPLET_MAX_COUNT, maxCount));
  const valid = droplets
    .filter(
      (d) =>
        Number.isFinite(d.cx) &&
        Number.isFinite(d.cy) &&
        Number.isFinite(d.radius) &&
        d.radius >= 8
    )
    .slice(0, cap);

  const circles = new Float32Array(DROPLET_MAX_COUNT * 4);
  const meta = new Float32Array(DROPLET_MAX_COUNT * 4);

  let sumR = 0;
  for (let i = 0; i < valid.length; i++) {
    const d = valid[i];
    const r = d.radius * scale;
    sumR += r;
    circles[i * 4 + 0] = d.cx * scale;
    circles[i * 4 + 1] = d.cy * scale;
    circles[i * 4 + 2] = r;
    circles[i * 4 + 3] = d.tintKind;

    meta[i * 4 + 0] = clamp(d.pressed, 0, 1);
    meta[i * 4 + 1] = 1.0;
    meta[i * 4 + 2] = 0.0;
    meta[i * 4 + 3] = 0.0;
  }

  const avgR = valid.length > 0 ? sumR / valid.length : 24 * scale;
  const smoothK = computeDropletFusionK(avgR / Math.max(0.01, scale)) * scale;

  return {
    count: valid.length,
    smoothK,
    circles,
    meta,
  };
}

export const DROPLET_VERTEX_SHADER = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Foreground WebGL1 Water-Drop / Metaball Liquid Glass Shader.
 * Renders all movable Interfaz Libre buttons (including the undocked Gear orb) on a transparent
 * foreground layer strictly ABOVE the white drawing canvas and BELOW clickable icons.
 * When any droplets approach each other, polynomial smin melts them into a single seamless
 * liquid-glass body with a continuous optical meniscus rim and chromatic caustic sheen.
 */
export const DROPLET_FRAGMENT_SHADER = `
precision highp float;

#define MAX_DROPLETS ${DROPLET_MAX_COUNT}

uniform vec2 uRes;
uniform float uTime;
uniform float uSmoothK;
uniform float uBlurPx;
uniform vec3 uTintColor;
uniform float uTintStrength;
uniform int uCount;
uniform vec4 uCircles[MAX_DROPLETS]; // (cx, cy, radius, tintKind)
uniform vec4 uMeta[MAX_DROPLETS];    // (pressed, active, 0, 0)

float sminPoly(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / max(k, 0.0001);
  return min(a, b) - h * h * k * 0.25;
}

float evalSceneSdf(vec2 px, out float skyWeight, out float gearWeight, out float pressWeight) {
  float d = 1e5;
  skyWeight = 0.0;
  gearWeight = 0.0;
  pressWeight = 0.0;
  float totalW = 0.0;

  for (int i = 0; i < MAX_DROPLETS; i++) {
    if (i >= uCount) break;
    vec4 c = uCircles[i];
    vec4 m = uMeta[i];
    float pressBoost = 1.0 + m.x * 0.06;
    float di = length(px - c.xy) - c.z * pressBoost;

    float w = exp(-max(di, 0.0) / max(c.z * 0.85, 8.0));
    totalW += w;
    if (c.w > 0.5 && c.w < 1.5) {
      skyWeight += w;
    } else if (c.w >= 1.5) {
      gearWeight += w;
    }
    pressWeight += w * m.x;

    d = (i == 0) ? di : sminPoly(d, di, uSmoothK);
  }

  float invW = 1.0 / max(totalW, 0.0001);
  skyWeight *= invW;
  gearWeight *= invW;
  pressWeight *= invW;
  return d;
}

float evalSdfOnly(vec2 px) {
  float d = 1e5;
  for (int i = 0; i < MAX_DROPLETS; i++) {
    if (i >= uCount) break;
    vec4 c = uCircles[i];
    float pressBoost = 1.0 + uMeta[i].x * 0.06;
    float di = length(px - c.xy) - c.z * pressBoost;
    d = (i == 0) ? di : sminPoly(d, di, uSmoothK);
  }
  return d;
}

void main() {
  if (uCount <= 0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);

  // Fast coarse bounding-box reject per pixel
  float minNear = 1e5;
  for (int i = 0; i < MAX_DROPLETS; i++) {
    if (i >= uCount) break;
    vec4 c = uCircles[i];
    float dist = length(px - c.xy) - c.z;
    minNear = min(minNear, dist);
  }
  if (minNear > uSmoothK * 0.95 + 22.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float skyW = 0.0;
  float gearW = 0.0;
  float pressW = 0.0;
  float d = evalSceneSdf(px, skyW, gearW, pressW);

  // Grounded soft shadow beneath fused water-drop silhouette
  float shD = evalSdfOnly(px - vec2(0.0, 5.5));
  float shAlpha = smoothstep(16.0, -4.0, shD) * 0.28;

  float aa = 1.25;
  if (d >= aa) {
    gl_FragColor = vec4(0.03, 0.07, 0.16, shAlpha);
    return;
  }

  // Smooth finite-difference normal along fused outer meniscus
  float eps = 1.6;
  float dx = evalSdfOnly(px + vec2(eps, 0.0)) - evalSdfOnly(px - vec2(eps, 0.0));
  float dy = evalSdfOnly(px + vec2(0.0, eps)) - evalSdfOnly(px - vec2(0.0, eps));
  vec2 grad = vec2(dx, dy);
  float gLen = length(grad);
  grad = gLen > 0.0001 ? grad / gLen : vec2(0.0, -1.0);

  float rimWidth = clamp(18.0 + uBlurPx * 0.22, 16.0, 30.0);
  float edgeFactor = smoothstep(rimWidth, 0.0, -d);
  float domeDepth = clamp(-d / max(rimWidth * 1.1, 1.0), 0.0, 1.0);

  float slope = pow(edgeFactor, 1.38) * 1.18;
  vec3 n = normalize(vec3(grad * slope, max(0.32, 1.0 - slope * 0.42)));

  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 keyLight = normalize(vec3(-0.38, -0.76, 0.52));
  vec3 bounceLight = normalize(vec3(0.42, 0.78, 0.46));

  float specTop = pow(max(dot(reflect(-keyLight, n), viewDir), 0.0), 20.0);
  float specBot = pow(max(dot(reflect(-bounceLight, n), viewDir), 0.0), 16.0);
  float rimHair = exp(-pow(max(-d - 0.55, 0.0) / 1.15, 2.0));
  float outerLip = exp(-pow(max(-d - 2.6, 0.0) / 2.2, 2.0));
  float dirTop = pow(clamp((-n.y * 0.78 - n.x * 0.42) + 0.18, 0.0, 1.0), 1.3);
  float dirBot = pow(clamp((n.y * 0.72 + n.x * 0.40) + 0.14, 0.0, 1.0), 1.35);

  // Deep smoked sapphire-crystal core so white icons remain legible even over pure white paper
  vec3 baseDark = mix(vec3(0.07, 0.13, 0.27), uTintColor * 0.55, uTintStrength);
  vec3 rimSapphire = mix(vec3(0.04, 0.10, 0.26), uTintColor * 0.42, uTintStrength);
  vec3 gearCore = mix(vec3(0.09, 0.16, 0.34), uTintColor * 0.62, uTintStrength);
  vec3 skyCore = vec3(0.06, 0.49, 0.88);

  vec3 bodyCol = mix(rimSapphire, baseDark, domeDepth * 0.72);
  bodyCol = mix(bodyCol, gearCore, gearW * 0.45);
  bodyCol = mix(bodyCol, skyCore, skyW * 0.68);

  // Subtle liquid iridescence / warm-to-cool belly caustic echoing the Liquid Glass Recorder video
  float wave = 0.5 + 0.5 * sin(uTime * 1.45 + px.x * 0.015 - px.y * 0.012);
  vec3 chromaCaustic = mix(
    vec3(0.32, 0.76, 1.0),
    mix(vec3(0.96, 0.42, 0.76), vec3(1.0, 0.68, 0.36), wave),
    clamp(0.32 + 0.48 * (0.5 + 0.5 * n.y), 0.0, 1.0)
  );
  bodyCol += chromaCaustic * (outerLip * 0.28 + edgeFactor * 0.16 + pressW * 0.18);

  // Subtle RGB chromatic dispersion band strictly on curved outer water-drop meniscus
  vec3 prism = vec3(
    max(-n.x, 0.0) * 0.92,
    (1.0 - abs(n.x)) * 0.45,
    max(n.x, 0.0) * 1.0
  );
  bodyCol += prism * outerLip * 0.24;

  // Razor-thin glossy top/bottom ice-white meniscus tracing the ENTIRE fused silhouette
  vec3 rimIce = mix(vec3(0.84, 0.94, 1.0), mix(vec3(1.0), uTintColor, 0.35), uTintStrength);
  bodyCol += vec3(1.0) * (specTop * 0.48 + rimHair * dirTop * 0.92 + outerLip * dirTop * 0.22);
  bodyCol += rimIce * (specBot * 0.24 + rimHair * dirBot * 0.54);

  // Soft interior highlight dome
  float innerGlow = pow(clamp(-n.y * 0.5 + 0.5, 0.0, 1.0), 2.2) * edgeFactor;
  bodyCol += vec3(0.75, 0.90, 1.0) * innerGlow * (0.14 + pressW * 0.18);

  // Subtle dark inner depth line right beside edge for tactile physical meniscus thickness
  bodyCol *= mix(1.0, 0.80, smoothstep(0.55, 0.96, edgeFactor) * (1.0 - rimHair * 0.85));

  // Soft highlight tone mapping
  bodyCol = bodyCol / (1.0 + max(vec3(0.0), bodyCol - 0.88) * 0.45);

  float mask = smoothstep(aa, -aa, d);
  // Translucent yet rich enough over white canvas (center ~0.72, outer rim ~0.88)
  float bodyAlpha = mix(0.86, 0.72, domeDepth * 0.78);
  bodyAlpha = clamp(bodyAlpha + skyW * 0.08 + pressW * 0.08 + rimHair * 0.12, 0.0, 0.96);

  float outAlpha = mix(shAlpha, bodyAlpha, mask);
  vec3 shadowRgb = vec3(0.03, 0.07, 0.16);
  vec3 outCol = mix(shadowRgb, clamp(bodyCol, 0.0, 1.0), mask);

  gl_FragColor = vec4(outCol, outAlpha);
}
`;
