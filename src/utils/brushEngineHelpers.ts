import { BrushPresetInfo, BrushStyle, Point } from '../types/animation';

export const WATERCOLOR_TEXTURE_BRUSH_IDS = [
  'wc-cold-press-wash',
  'wc-pigment-bloom',
  'wc-granulation-mineral',
  'wc-dry-paper-drag',
  'wc-soft-glaze',
  'wc-wet-edge-pool',
  'wc-salt-crystal',
  'wc-rough-cotton',
  'wc-bleed-feather',
  'wc-ink-wash-sumi',
] as const;

export type WatercolorTextureBrushId = (typeof WATERCOLOR_TEXTURE_BRUSH_IDS)[number];

export const WATERCOLOR_TEXTURE_PRESETS: BrushPresetInfo[] = [
  {
    id: 'wc-cold-press-wash',
    name: 'Acuarela Grano Frío',
    category: 'Pintura y Acuarela',
    defaultTaperStart: 0.72,
    defaultTaperEnd: 0.65,
  },
  {
    id: 'wc-pigment-bloom',
    name: 'Acuarela Floración Húmeda',
    category: 'Pintura y Acuarela',
    defaultTaperStart: 0.68,
    defaultTaperEnd: 0.62,
  },
  {
    id: 'wc-granulation-mineral',
    name: 'Acuarela Granulación Mineral',
    category: 'Pintura y Acuarela',
    defaultTaperStart: 0.75,
    defaultTaperEnd: 0.7,
  },
  {
    id: 'wc-dry-paper-drag',
    name: 'Acuarela Pincel Seco Papel',
    category: 'Pintura y Acuarela',
    defaultTaperStart: 0.58,
    defaultTaperEnd: 0.42,
  },
  {
    id: 'wc-soft-glaze',
    name: 'Acuarela Veladura Suave',
    category: 'Pintura y Acuarela',
    defaultTaperStart: 0.65,
    defaultTaperEnd: 0.62,
  },
  {
    id: 'wc-wet-edge-pool',
    name: 'Acuarela Borde Capilar',
    category: 'Pintura y Acuarela',
    defaultTaperStart: 0.76,
    defaultTaperEnd: 0.7,
  },
  {
    id: 'wc-salt-crystal',
    name: 'Acuarela Sal y Cristal',
    category: 'Pintura y Acuarela',
    defaultTaperStart: 0.72,
    defaultTaperEnd: 0.66,
  },
  {
    id: 'wc-rough-cotton',
    name: 'Acuarela Algodón Grueso',
    category: 'Pintura y Acuarela',
    defaultTaperStart: 0.7,
    defaultTaperEnd: 0.62,
  },
  {
    id: 'wc-bleed-feather',
    name: 'Acuarela Sangrado Difuso',
    category: 'Pintura y Acuarela',
    defaultTaperStart: 0.55,
    defaultTaperEnd: 0.5,
  },
  {
    id: 'wc-ink-wash-sumi',
    name: 'Acuarela Tinta Lavada',
    category: 'Pintura y Acuarela',
    defaultTaperStart: 0.4,
    defaultTaperEnd: 0.25,
  },
];

export function isWatercolorTextureBrush(style: BrushStyle | string): style is WatercolorTextureBrushId {
  return (WATERCOLOR_TEXTURE_BRUSH_IDS as readonly string[]).includes(style);
}

export interface ResampledStrokePath {
  points: Point[];
  widths: number[] | null;
  cumDist: number[];
  totalLen: number;
}

export interface ArcLengthStamp {
  x: number;
  y: number;
  width: number;
  nx: number;
  ny: number;
  ang: number;
  dist: number;
  stampIndex: number;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function sanitizePolylineWithWidths(
  points: Point[],
  pointWidths?: number[]
): { pts: Point[]; widths: number[] | null } {
  if (points.length === 0) return { pts: [], widths: null };
  const hasWidths = Boolean(pointWidths && pointWidths.length === points.length);
  const pts: Point[] = [points[0]];
  const widths: number[] | null = hasWidths && pointWidths ? [pointWidths[0]] : null;

  for (let i = 1; i < points.length; i++) {
    const prev = pts[pts.length - 1];
    const cur = points[i];
    const d = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    if (d >= 0.08 || i === points.length - 1) {
      if (d < 0.08 && pts.length > 1) {
        pts[pts.length - 1] = cur;
        if (widths && pointWidths) widths[widths.length - 1] = pointWidths[i];
      } else if (d >= 0.08) {
        pts.push(cur);
        if (widths && pointWidths) widths.push(pointWidths[i]);
      }
    }
  }

  return { pts, widths };
}

/**
 * Smooths raw pointer vertices with a C1 quadratic midpoint spline (zero overshoot)
 * and resamples at uniform arc-length intervals `stepPx` independent of total stroke length.
 */
export function smoothAndResamplePath(
  rawPoints: Point[],
  stepPx = 2.2,
  rawPointWidths?: number[]
): ResampledStrokePath {
  if (rawPoints.length === 0) {
    return { points: [], widths: null, cumDist: [], totalLen: 0 };
  }
  if (rawPoints.length === 1) {
    return {
      points: [{ x: rawPoints[0].x, y: rawPoints[0].y }],
      widths: rawPointWidths && rawPointWidths.length > 0 ? [rawPointWidths[0]] : null,
      cumDist: [0],
      totalLen: 0,
    };
  }

  // Fallback width interpolation when pointWidths length doesn't match rawPoints length
  const getInputWidthAtRatio = (ratio: number): number | null => {
    if (!rawPointWidths || rawPointWidths.length < 2) return null;
    const clamped = Math.max(0, Math.min(1, ratio));
    const fIdx = clamped * (rawPointWidths.length - 1);
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(rawPointWidths.length - 1, i0 + 1);
    const frac = fIdx - i0;
    return rawPointWidths[i0] + (rawPointWidths[i1] - rawPointWidths[i0]) * frac;
  };

  const { pts, widths: alignedWidths } = sanitizePolylineWithWidths(rawPoints, rawPointWidths);
  if (pts.length === 1) {
    return {
      points: [pts[0]],
      widths: alignedWidths ? [alignedWidths[0]] : rawPointWidths && rawPointWidths.length > 0 ? [rawPointWidths[0]] : null,
      cumDist: [0],
      totalLen: 0,
    };
  }

  // Build dense C1 smooth spline points
  const densePts: Point[] = [];
  const denseSrcRatios: number[] = [];

  if (pts.length === 2) {
    const segLen = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    const subdiv = Math.max(1, Math.min(1200, Math.ceil(segLen / Math.max(1, stepPx * 0.5))));
    for (let s = 0; s <= subdiv; s++) {
      const t = s / subdiv;
      densePts.push({
        x: pts[0].x + (pts[1].x - pts[0].x) * t,
        y: pts[0].y + (pts[1].y - pts[0].y) * t,
      });
      denseSrcRatios.push(t);
    }
  } else {
    const n = pts.length;
    const pushLinear = (a: Point, b: Point, rA: number, rB: number, includeStart: boolean) => {
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const steps = Math.max(1, Math.min(160, Math.ceil(len / Math.max(0.8, stepPx * 0.5))));
      for (let s = includeStart ? 0 : 1; s <= steps; s++) {
        const t = s / steps;
        densePts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        denseSrcRatios.push(rA + (rB - rA) * t);
      }
    };
    const pushQuad = (a: Point, ctrl: Point, b: Point, rA: number, rB: number) => {
      const approxLen =
        Math.hypot(ctrl.x - a.x, ctrl.y - a.y) + Math.hypot(b.x - ctrl.x, b.y - ctrl.y);
      const steps = Math.max(2, Math.min(160, Math.ceil(approxLen / Math.max(0.8, stepPx * 0.5))));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const inv = 1 - t;
        densePts.push({
          x: inv * inv * a.x + 2 * inv * t * ctrl.x + t * t * b.x,
          y: inv * inv * a.y + 2 * inv * t * ctrl.y + t * t * b.y,
        });
        denseSrcRatios.push(rA + (rB - rA) * t);
      }
    };

    const m0 = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
    pushLinear(pts[0], m0, 0, 0.5 / (n - 1), true);

    for (let i = 1; i < n - 1; i++) {
      const prevMid = { x: (pts[i - 1].x + pts[i].x) * 0.5, y: (pts[i - 1].y + pts[i].y) * 0.5 };
      const nextMid = { x: (pts[i].x + pts[i + 1].x) * 0.5, y: (pts[i].y + pts[i + 1].y) * 0.5 };
      pushQuad(prevMid, pts[i], nextMid, (i - 0.5) / (n - 1), (i + 0.5) / (n - 1));
    }

    const mLast = { x: (pts[n - 2].x + pts[n - 1].x) * 0.5, y: (pts[n - 2].y + pts[n - 1].y) * 0.5 };
    pushLinear(mLast, pts[n - 1], (n - 1.5) / (n - 1), 1, false);
  }

  // Compute cumulative arc length of dense curve
  const denseCum: number[] = [0];
  let denseTotal = 0;
  for (let i = 1; i < densePts.length; i++) {
    denseTotal += Math.hypot(densePts[i].x - densePts[i - 1].x, densePts[i].y - densePts[i - 1].y);
    denseCum.push(denseTotal);
  }

  const getDenseWidth = (idx: number): number | null => {
    const ratio = denseSrcRatios[idx] ?? 0;
    if (alignedWidths && alignedWidths.length >= 2) {
      const fIdx = Math.max(0, Math.min(1, ratio)) * (alignedWidths.length - 1);
      const i0 = Math.floor(fIdx);
      const i1 = Math.min(alignedWidths.length - 1, i0 + 1);
      const frac = fIdx - i0;
      return alignedWidths[i0] + (alignedWidths[i1] - alignedWidths[i0]) * frac;
    }
    return getInputWidthAtRatio(ratio);
  };

  if (denseTotal < 0.05) {
    const w0 = getDenseWidth(0);
    return {
      points: [densePts[0], densePts[densePts.length - 1]],
      widths: w0 !== null ? [w0, getDenseWidth(densePts.length - 1) ?? w0] : null,
      cumDist: [0, denseTotal],
      totalLen: denseTotal,
    };
  }

  // Constant arc-length resampling (independent of totalLen except OOM cap at 2600 samples)
  const effectiveStep = Math.max(0.8, stepPx, denseTotal / 2600);
  const outPts: Point[] = [densePts[0]];
  const outCum: number[] = [0];
  const hasWidths = Boolean(rawPointWidths && rawPointWidths.length >= 2);
  const outWidths: number[] | null = hasWidths ? [getDenseWidth(0) ?? 1] : null;

  let nextTargetDist = effectiveStep;
  let dIdx = 1;

  while (dIdx < densePts.length && nextTargetDist < denseTotal - 1e-4) {
    while (dIdx < densePts.length - 1 && denseCum[dIdx] < nextTargetDist) {
      dIdx++;
    }
    const prevD = denseCum[dIdx - 1];
    const currD = denseCum[dIdx];
    const segSpan = Math.max(1e-6, currD - prevD);
    const frac = Math.max(0, Math.min(1, (nextTargetDist - prevD) / segSpan));
    const pA = densePts[dIdx - 1];
    const pB = densePts[dIdx];
    outPts.push({
      x: pA.x + (pB.x - pA.x) * frac,
      y: pA.y + (pB.y - pA.y) * frac,
    });
    outCum.push(nextTargetDist);
    if (outWidths) {
      const wA = getDenseWidth(dIdx - 1) ?? 1;
      const wB = getDenseWidth(dIdx) ?? wA;
      outWidths.push(wA + (wB - wA) * frac);
    }
    nextTargetDist += effectiveStep;
  }

  const lastPt = densePts[densePts.length - 1];
  const prevOut = outPts[outPts.length - 1];
  if (Math.hypot(lastPt.x - prevOut.x, lastPt.y - prevOut.y) > 0.05) {
    outPts.push(lastPt);
    outCum.push(denseTotal);
    if (outWidths) {
      outWidths.push(getDenseWidth(densePts.length - 1) ?? outWidths[outWidths.length - 1]);
    }
  }

  return {
    points: outPts,
    widths: outWidths,
    cumDist: outCum,
    totalLen: denseTotal,
  };
}

/**
 * Computes natural stroke width at arc-length `s`.
 * Taper is strictly localized to fixed physical tip distances (never stretching across the stroke body).
 */
export function computeLocalStrokeWidth(opts: {
  baseWidth: number;
  strokeWidth: number;
  s: number;
  totalLen: number;
  taperStart: number;
  taperEnd: number;
  isHairSpike?: boolean;
}): number {
  const { baseWidth, strokeWidth, s, totalLen, taperStart, taperEnd, isHairSpike } = opts;
  if (totalLen < 2 || (taperStart >= 0.99 && taperEnd >= 0.99 && !isHairSpike)) {
    return Math.max(0.8, baseWidth);
  }

  const maxStartZone = Math.max(6, Math.min(26, strokeWidth * 1.4));
  const maxEndZone = isHairSpike
    ? Math.max(20, Math.min(64, strokeWidth * 3.4))
    : Math.max(6, Math.min(28, strokeWidth * 1.5));

  const startZone = taperStart < 0.99 ? Math.min(totalLen * 0.25, maxStartZone) : 0;
  const endZone =
    taperEnd < 0.99 || isHairSpike
      ? Math.min(totalLen * (isHairSpike ? 0.55 : 0.25), maxEndZone)
      : 0;

  let mult = 1;
  if (startZone > 0 && s < startZone) {
    const k = smoothstep(s / Math.max(1, startZone));
    mult *= taperStart + (1 - taperStart) * k;
  }
  const rem = totalLen - s;
  if (endZone > 0 && rem < endZone) {
    const effEndTaper = isHairSpike ? Math.min(taperEnd, 0.04) : taperEnd;
    const k = smoothstep(rem / Math.max(1, endZone));
    mult *= effEndTaper + (1 - effEndTaper) * k;
  }
  return Math.max(isHairSpike ? 0.45 : 0.8, baseWidth * mult);
}

/**
 * Emits stamps at exact arc-length multiples `k * spacingPx` so increasing stroke length
 * never shifts, stretches, or spaces out previously stamped elements.
 */
export function sampleArcLengthStamps(
  sampled: Point[],
  cumDist: number[],
  getWidthAt: (idx: number) => number,
  spacingPx: number,
  includeEndTip = true
): ArcLengthStamp[] {
  const n = sampled.length;
  if (n === 0) return [];
  if (n === 1) {
    return [
      {
        x: sampled[0].x,
        y: sampled[0].y,
        width: getWidthAt(0),
        nx: 0,
        ny: -1,
        ang: 0,
        dist: 0,
        stampIndex: 0,
      },
    ];
  }

  const step = Math.max(0.8, spacingPx);
  const totalLen = cumDist[n - 1] ?? 0;

  const tangentAt = (idx: number) => {
    const p0 = sampled[Math.max(0, idx - 1)];
    const p1 = sampled[Math.min(n - 1, idx + 1)];
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    return { nx: -dy / len, ny: dx / len, ang: Math.atan2(dy, dx) };
  };

  const t0 = tangentAt(0);
  const stamps: ArcLengthStamp[] = [
    {
      x: sampled[0].x,
      y: sampled[0].y,
      width: getWidthAt(0),
      nx: t0.nx,
      ny: t0.ny,
      ang: t0.ang,
      dist: 0,
      stampIndex: 0,
    },
  ];

  if (totalLen < 0.05) return stamps;

  let target = step;
  let seg = 1;
  let stampIndex = 1;
  const maxStamps = 3200;

  while (target <= totalLen + 1e-4 && stampIndex < maxStamps) {
    while (seg < n - 1 && cumDist[seg] < target) {
      seg++;
    }
    const d0 = cumDist[seg - 1];
    const d1 = cumDist[seg];
    const span = Math.max(1e-6, d1 - d0);
    const frac = Math.max(0, Math.min(1, (target - d0) / span));
    const pA = sampled[seg - 1];
    const pB = sampled[seg];
    const wA = getWidthAt(seg - 1);
    const wB = getWidthAt(seg);
    const ta = tangentAt(seg - 1);
    const tb = tangentAt(seg);
    const nxRaw = ta.nx + (tb.nx - ta.nx) * frac;
    const nyRaw = ta.ny + (tb.ny - ta.ny) * frac;
    const nLen = Math.hypot(nxRaw, nyRaw) || 1;
    const nx = nxRaw / nLen;
    const ny = nyRaw / nLen;
    stamps.push({
      x: pA.x + (pB.x - pA.x) * frac,
      y: pA.y + (pB.y - pA.y) * frac,
      width: wA + (wB - wA) * frac,
      nx,
      ny,
      ang: Math.atan2(-nx, ny),
      dist: target,
      stampIndex,
    });
    stampIndex++;
    target += step;
  }

  if (includeEndTip) {
    const lastStamp = stamps[stamps.length - 1];
    const endPt = sampled[n - 1];
    if (totalLen - lastStamp.dist > step * 0.45) {
      const tEnd = tangentAt(n - 1);
      stamps.push({
        x: endPt.x,
        y: endPt.y,
        width: getWidthAt(n - 1),
        nx: tEnd.nx,
        ny: tEnd.ny,
        ang: tEnd.ang,
        dist: totalLen,
        stampIndex,
      });
    }
  }

  return stamps;
}

/**
 * Adaptive low-latency pointer stabilizer (inspired by One-Euro / Lazy-Nezumi filtering).
 * Slow micro-movements get extra jitter suppression while fast sweeps catch up immediately with near-zero lag.
 */
export function computeAdaptiveStabilizedPoint(
  prev: Point,
  raw: Point,
  stabilizerLevel: number,
  velocityDynamics = true
): Point {
  const s = Math.max(0, Math.min(10, stabilizerLevel));
  if (s <= 0) return { x: raw.x, y: raw.y };
  const dx = raw.x - prev.x;
  const dy = raw.y - prev.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-4) return { x: prev.x, y: prev.y };

  // Base responsiveness decreases as stabilizer rises, while speed dynamically opens the filter
  const baseAlpha = Math.max(0.09, Math.min(0.92, 1 - s / 11.2));
  const speedBoost = velocityDynamics
    ? Math.min(0.68, Math.pow(dist / 36, 1.15) * (0.28 + s * 0.04))
    : Math.min(0.3, dist / 95);
  const alpha = Math.min(0.98, baseAlpha + speedBoost);
  return {
    x: prev.x + dx * alpha,
    y: prev.y + dy * alpha,
  };
}

/**
 * Computes responsive calligraphic stroke width from stylus pressure (with eased S-curve) or stroke velocity.
 */
export function computeDynamicStrokeWidth(opts: {
  baseWidth: number;
  prevWidth: number;
  pointerType: string;
  pressure: number;
  pressureSensitivity: number;
  velocityDynamics: boolean;
  stepDist: number;
  stabilizerLevel: number;
  isEraser?: boolean;
  isInvisible?: boolean;
}): number {
  const {
    baseWidth,
    prevWidth,
    pointerType,
    pressure,
    pressureSensitivity,
    velocityDynamics,
    stepDist,
    stabilizerLevel,
    isEraser,
    isInvisible,
  } = opts;

  if (isInvisible) return 2;
  let targetW = baseWidth;

  if (pointerType === 'pen' && pressure > 0 && pressureSensitivity > 0) {
    // Soft perceptual S-curve so light taps produce crisp hairlines and firm strokes swell effortlessly
    const clampedP = Math.max(0.01, Math.min(1, pressure));
    const curvedP = Math.pow(clampedP, 0.86);
    const minScale = Math.max(0.18, 1 - pressureSensitivity * 0.72);
    const maxScale = 1 + pressureSensitivity * 0.42;
    targetW = Math.max(0.55, baseWidth * (minScale + (maxScale - minScale) * curvedP));
  } else if (velocityDynamics && !isEraser) {
    const speedRatio = Math.min(1, stepDist / Math.max(16, baseWidth * 2.0 + 10));
    const velFactor = Math.max(0.52, Math.min(1.18, 1.14 - speedRatio * 0.56));
    targetW = Math.max(0.65, baseWidth * velFactor);
  }

  const damp = Math.min(0.82, 0.56 + Math.max(0, Math.min(10, stabilizerLevel)) * 0.02);
  return prevWidth * damp + targetW * (1 - damp);
}

