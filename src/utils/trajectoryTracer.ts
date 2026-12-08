import {
  CanvasElement,
  Point,
  Project,
  SelectionState,
} from '../types/animation';
import { drawElement } from './canvasRenderer';
import { captureLayerArtwork } from './transformMesh';

export type TrajectoryShapeKind =
  | 'line'
  | 'curve'
  | 'circle'
  | 'wave'
  | 'zigzag'
  | 'spiral'
  | 'figure8'
  | 'polygon'
  | 'freehand';

export type TrajectoryAnchorMode = 'from-object' | 'on-stroke';
export type TrajectoryLoopMode = 'once' | 'loop' | 'pingpong';

export interface TrajectoryArtwork {
  canvas: HTMLCanvasElement;
  center: Point;
  bounds: { x: number; y: number; width: number; height: number };
  layerId: string;
  hadSelection: boolean;
  selection: SelectionState | null;
}

export interface NearbyStrokeCandidate {
  elementId: string;
  points: Point[];
}

export interface TrajectoryTracerSession {
  layerId: string;
  artwork: TrajectoryArtwork;
  rawStroke: Point[];
  exactPath: Point[];
  geometricPath: Point[];
  detectedShape: TrajectoryShapeKind;
  detectedShapeLabel: string;
  anchorMode: TrajectoryAnchorMode;
  loopMode: TrajectoryLoopMode;
  useGeometricSnap: boolean;
  autoRotate: boolean;
  steps: number;
  easing: 'linear' | 'smooth';
  speed: number;
  nearbyStrokeCandidate: NearbyStrokeCandidate | null;
}

export function computePolylineLength(pts: Point[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

export function resamplePolyline(pts: Point[], targetCount: number): Point[] {
  if (pts.length === 0) return [];
  if (pts.length === 1 || targetCount <= 1) return [{ ...pts[0] }];
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const total = cum[cum.length - 1];
  if (total < 0.001) {
    return Array.from({ length: targetCount }, () => ({ ...pts[0] }));
  }

  const out: Point[] = [];
  let seg = 0;
  for (let i = 0; i < targetCount; i++) {
    const targetDist = (i / (targetCount - 1)) * total;
    while (seg < cum.length - 2 && cum[seg + 1] < targetDist) {
      seg++;
    }
    const segLen = Math.max(0.0001, cum[seg + 1] - cum[seg]);
    const t = Math.max(0, Math.min(1, (targetDist - cum[seg]) / segLen));
    out.push({
      x: pts[seg].x + (pts[seg + 1].x - pts[seg].x) * t,
      y: pts[seg].y + (pts[seg + 1].y - pts[seg].y) * t,
    });
  }
  return out;
}

export function smoothPolyline(pts: Point[], iterations = 2): Point[] {
  if (pts.length < 3) return pts.map((p) => ({ ...p }));
  let current = pts.map((p) => ({ ...p }));
  for (let it = 0; it < iterations; it++) {
    const next: Point[] = [{ ...current[0] }];
    for (let i = 1; i < current.length - 1; i++) {
      next.push({
        x: current[i - 1].x * 0.25 + current[i].x * 0.5 + current[i + 1].x * 0.25,
        y: current[i - 1].y * 0.25 + current[i].y * 0.5 + current[i + 1].y * 0.25,
      });
    }
    next.push({ ...current[current.length - 1] });
    current = next;
  }
  return current;
}

function getBounds(pts: Point[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

function segmentsIntersect(a1: Point, a2: Point, b1: Point, b2: Point): boolean {
  const ccw = (p1: Point, p2: Point, p3: Point) =>
    (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
  return ccw(a1, b1, b2) !== ccw(a2, b1, b2) && ccw(a1, a2, b1) !== ccw(a1, a2, b2);
}

function simplifyRdp(pts: Point[], eps: number): Point[] {
  if (pts.length < 3) return pts;
  const first = pts[0];
  const last = pts[pts.length - 1];
  const dx = last.x - first.x;
  const dy = last.y - first.y;
  const denom = Math.hypot(dx, dy) || 1;
  let maxD = 0;
  let maxIdx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i].x - dx * pts[i].y + last.x * first.y - last.y * first.x) / denom;
    if (d > maxD) {
      maxD = d;
      maxIdx = i;
    }
  }
  if (maxD > eps) {
    const left = simplifyRdp(pts.slice(0, maxIdx + 1), eps);
    const right = simplifyRdp(pts.slice(maxIdx), eps);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

export function analyzeDrawnTrajectory(rawPoints: Point[]): {
  shape: TrajectoryShapeKind;
  label: string;
  exactPath: Point[];
  geometricPath: Point[];
} {
  if (rawPoints.length < 2) {
    const p = rawPoints[0] || { x: 0, y: 0 };
    return {
      shape: 'line',
      label: 'Línea recta',
      exactPath: [p, { x: p.x + 120, y: p.y }],
      geometricPath: [p, { x: p.x + 120, y: p.y }],
    };
  }

  const resampled = resamplePolyline(rawPoints, 64);
  const exactPath = smoothPolyline(resampled, 2);
  const b = getBounds(exactPath);
  const diag = Math.max(12, Math.hypot(b.width, b.height));
  const arcLen = computePolylineLength(exactPath);
  const p0 = exactPath[0];
  const pEnd = exactPath[exactPath.length - 1];
  const chord = Math.hypot(pEnd.x - p0.x, pEnd.y - p0.y);

  // Max perpendicular deviation from start->end chord
  let maxDev = 0;
  const chordDenom = Math.max(1, chord);
  for (const p of exactPath) {
    const d =
      Math.abs((pEnd.y - p0.y) * p.x - (pEnd.x - p0.x) * p.y + pEnd.x * p0.y - pEnd.y * p0.x) /
      chordDenom;
    if (d > maxDev) maxDev = d;
  }

  // Signed turning angle sum + corner/reversal counts
  let signedTurnSum = 0;
  let absTurnSum = 0;
  let sharpCorners = 0;
  let signChanges = 0;
  let prevCrossSign = 0;

  const coarse = resamplePolyline(exactPath, 24);
  for (let i = 1; i < coarse.length - 1; i++) {
    const v1x = coarse[i].x - coarse[i - 1].x;
    const v1y = coarse[i].y - coarse[i - 1].y;
    const v2x = coarse[i + 1].x - coarse[i].x;
    const v2y = coarse[i + 1].y - coarse[i].y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (l1 < 0.5 || l2 < 0.5) continue;
    const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
    const cross = (v1x * v2y - v1y * v2x) / (l1 * l2);
    const ang = Math.atan2(cross, dot);
    signedTurnSum += ang;
    absTurnSum += Math.abs(ang);
    if (Math.abs(ang) > 0.72) sharpCorners++;
    if (Math.abs(cross) > 0.14) {
      const s = cross > 0 ? 1 : -1;
      if (prevCrossSign !== 0 && s !== prevCrossSign) {
        signChanges++;
      }
      prevCrossSign = s;
    }
  }

  // Self intersection check for figure-8
  let selfIntersections = 0;
  for (let i = 0; i < coarse.length - 3; i++) {
    for (let j = i + 2; j < coarse.length - 1; j++) {
      if (i === 0 && j === coarse.length - 2) continue;
      if (segmentsIntersect(coarse[i], coarse[i + 1], coarse[j], coarse[j + 1])) {
        selfIntersections++;
      }
    }
  }

  const isClosed = chord < Math.max(24, diag * 0.26) && arcLen > diag * 1.4;
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;

  let shape: TrajectoryShapeKind = 'freehand';
  let label = 'Forma libre';

  if (chord > 20 && chord / Math.max(1, arcLen) > 0.94 && maxDev < diag * 0.085) {
    shape = 'line';
    label = 'Línea recta';
  } else if (Math.abs(signedTurnSum) > Math.PI * 2.85) {
    shape = 'spiral';
    label = 'Espiral / Bucle';
  } else if (selfIntersections >= 1 && Math.abs(signedTurnSum) < Math.PI * 1.35) {
    shape = 'figure8';
    label = 'Ocho / Infinito';
  } else if (isClosed) {
    // Check circularity vs polygon
    const radii = exactPath.map((p) =>
      Math.hypot((p.x - cx) / Math.max(1, b.width / 2), (p.y - cy) / Math.max(1, b.height / 2))
    );
    const meanR = radii.reduce((a, r) => a + r, 0) / radii.length;
    const varianceR =
      radii.reduce((a, r) => a + (r - meanR) * (r - meanR), 0) / radii.length;
    if (varianceR < 0.055 && sharpCorners <= 2) {
      shape = 'circle';
      label = Math.abs(b.width - b.height) < diag * 0.16 ? 'Círculo' : 'Óvalo';
    } else {
      shape = 'polygon';
      label = 'Contorno cerrado';
    }
  } else if (signChanges >= 3 && sharpCorners >= 3) {
    shape = 'zigzag';
    label = 'Zig-Zag';
  } else if (signChanges >= 2) {
    shape = 'wave';
    label = 'Onda';
  } else if (absTurnSum < Math.PI * 1.35) {
    shape = 'curve';
    label = 'Curva / Arco';
  }

  // Build geometric fitted path
  let geometricPath: Point[];
  if (shape === 'line') {
    geometricPath = resamplePolyline([p0, pEnd], 64);
  } else if (shape === 'circle') {
    const rx = Math.max(14, b.width / 2);
    const ry = Math.max(14, b.height / 2);
    const startAngle = Math.atan2((p0.y - cy) / ry, (p0.x - cx) / rx);
    const dir = signedTurnSum >= 0 ? 1 : -1;
    geometricPath = Array.from({ length: 64 }, (_, i) => {
      const a = startAngle + dir * (i / 63) * Math.PI * 2;
      return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
    });
  } else if (shape === 'wave') {
    const dx = pEnd.x - p0.x;
    const dy = pEnd.y - p0.y;
    const len = Math.max(20, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;
    const cycles = Math.max(1, Math.round((signChanges + 1) / 2));
    const amp = Math.max(16, Math.min(diag * 0.45, maxDev * 0.92));
    geometricPath = Array.from({ length: 64 }, (_, i) => {
      const t = i / 63;
      const offset = Math.sin(t * Math.PI * 2 * cycles) * amp;
      return {
        x: p0.x + ux * len * t + px * offset,
        y: p0.y + uy * len * t + py * offset,
      };
    });
  } else if (shape === 'zigzag') {
    const simp = simplifyRdp(exactPath, Math.max(6, diag * 0.045));
    geometricPath = resamplePolyline(simp, 64);
  } else if (shape === 'polygon') {
    const simp = simplifyRdp(exactPath, Math.max(6, diag * 0.04));
    const closedSimp = [...simp, simp[0]];
    geometricPath = resamplePolyline(closedSimp, 64);
  } else if (shape === 'curve') {
    const mid = exactPath[Math.floor(exactPath.length / 2)];
    const ctrl = {
      x: 2 * mid.x - 0.5 * (p0.x + pEnd.x),
      y: 2 * mid.y - 0.5 * (p0.y + pEnd.y),
    };
    geometricPath = Array.from({ length: 64 }, (_, i) => {
      const t = i / 63;
      const mt = 1 - t;
      return {
        x: mt * mt * p0.x + 2 * mt * t * ctrl.x + t * t * pEnd.x,
        y: mt * mt * p0.y + 2 * mt * t * ctrl.y + t * t * pEnd.y,
      };
    });
  } else {
    geometricPath = smoothPolyline(exactPath, 5);
  }

  return {
    shape,
    label,
    exactPath,
    geometricPath,
  };
}

function getElementApproxBounds(el: CanvasElement): {
  x: number;
  y: number;
  width: number;
  height: number;
} | null {
  if (el.isEraser || el.type === 'erase-mask') return null;
  if (el.points && el.points.length > 0) {
    const b = getBounds(el.points);
    const pad = Math.max(2, (el.strokeWidth || 4) / 2);
    return {
      x: b.x - pad,
      y: b.y - pad,
      width: b.width + pad * 2,
      height: b.height + pad * 2,
    };
  }
  if (el.type === 'circle' || el.type === 'star') {
    const r = el.radius || 30;
    return { x: el.x - r, y: el.y - r, width: r * 2, height: r * 2 };
  }
  if (el.type === 'line') {
    const ex = el.endX ?? el.x;
    const ey = el.endY ?? el.y;
    const minX = Math.min(el.x, ex);
    const minY = Math.min(el.y, ey);
    return {
      x: minX,
      y: minY,
      width: Math.max(2, Math.abs(ex - el.x)),
      height: Math.max(2, Math.abs(ey - el.y)),
    };
  }
  return {
    x: el.x,
    y: el.y,
    width: Math.max(4, el.width || 40),
    height: Math.max(4, el.height || 40),
  };
}

function boundsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
  margin = 8
): boolean {
  return !(
    a.x + a.width + margin < b.x ||
    b.x + b.width + margin < a.x ||
    a.y + a.height + margin < b.y ||
    b.y + b.height + margin < a.y
  );
}

function captureSpecificElementsArtwork(
  project: Project,
  layerId: string,
  elements: CanvasElement[]
): TrajectoryArtwork | null {
  if (elements.length === 0) return null;
  const w = project.width;
  const h = project.height;
  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = w;
  fullCanvas.height = h;
  const fCtx = fullCanvas.getContext('2d');
  if (!fCtx) return null;

  for (const el of elements) {
    drawElement(fCtx, el);
  }

  const data = fCtx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 6) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;

  const pad = 4;
  const bx = Math.max(0, minX - pad);
  const by = Math.max(0, minY - pad);
  const bw = Math.min(w - bx, maxX - minX + 1 + pad * 2);
  const bh = Math.min(h - by, maxY - minY + 1 + pad * 2);

  const crop = document.createElement('canvas');
  crop.width = bw;
  crop.height = bh;
  const cCtx = crop.getContext('2d');
  if (!cCtx) return null;
  cCtx.drawImage(fullCanvas, bx, by, bw, bh, 0, 0, bw, bh);

  return {
    canvas: crop,
    layerId,
    bounds: { x: bx, y: by, width: bw, height: bh },
    center: { x: bx + bw / 2, y: by + bh / 2 },
    hadSelection: false,
    selection: null,
  };
}

/**
 * Detects the primary object/material on the active (or top visible) layer,
 * and checks if a separate nearby stroke already exists beside it on the same layer.
 */
export function detectObjectAndNearbyStroke(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  selection: SelectionState | null
): {
  artwork: TrajectoryArtwork;
  nearbyStrokeCandidate: NearbyStrokeCandidate | null;
} | null {
  const frame = project.frames[frameIndex];
  if (!frame) return null;

  if (selection) {
    const cap = captureLayerArtwork(project, frameIndex, preferredLayerId, selection);
    if (!cap) return null;
    return {
      artwork: {
        canvas: cap.canvas,
        layerId: cap.layerId,
        bounds: cap.bounds,
        center: {
          x: cap.bounds.x + cap.bounds.width / 2,
          y: cap.bounds.y + cap.bounds.height / 2,
        },
        hadSelection: cap.hadSelection,
        selection,
      },
      nearbyStrokeCandidate: null,
    };
  }

  let targetLayerId = preferredLayerId;
  let layerEls = frame.elements.filter((el) => el.layerId === targetLayerId && !el.isEraser && el.type !== 'erase-mask');
  if (layerEls.length === 0) {
    for (const l of [...project.layers].reverse()) {
      if (!l.visible) continue;
      const cand = frame.elements.filter((el) => el.layerId === l.id && !el.isEraser && el.type !== 'erase-mask');
      if (cand.length > 0) {
        targetLayerId = l.id;
        layerEls = cand;
        break;
      }
    }
  }
  if (layerEls.length === 0) return null;

  // Check if the last path element is a separate stroke drawn next to a material/object
  let nearbyCandidate: NearbyStrokeCandidate | null = null;
  if (layerEls.length >= 2) {
    const lastEl = layerEls[layerEls.length - 1];
    if (
      lastEl.type === 'path' &&
      lastEl.points &&
      lastEl.points.length >= 4 &&
      !lastEl.isInvisibleStroke
    ) {
      const lastB = getElementApproxBounds(lastEl);
      const otherEls = layerEls.slice(0, -1);
      if (lastB && otherEls.length > 0) {
        let otherMinX = Infinity;
        let otherMinY = Infinity;
        let otherMaxX = -Infinity;
        let otherMaxY = -Infinity;
        for (const o of otherEls) {
          const ob = getElementApproxBounds(o);
          if (!ob) continue;
          otherMinX = Math.min(otherMinX, ob.x);
          otherMinY = Math.min(otherMinY, ob.y);
          otherMaxX = Math.max(otherMaxX, ob.x + ob.width);
          otherMaxY = Math.max(otherMaxY, ob.y + ob.height);
        }
        if (otherMaxX > otherMinX) {
          const otherBounds = {
            x: otherMinX,
            y: otherMinY,
            width: otherMaxX - otherMinX,
            height: otherMaxY - otherMinY,
          };
          if (!boundsOverlap(otherBounds, lastB, 4)) {
            nearbyCandidate = {
              elementId: lastEl.id,
              points: lastEl.points,
            };
          }
        }
      }
    }
  }

  if (nearbyCandidate) {
    const objectEls = frame.elements.filter(
      (el) => el.layerId === targetLayerId && el.id !== nearbyCandidate!.elementId
    );
    const objArtwork = captureSpecificElementsArtwork(project, targetLayerId, objectEls);
    if (objArtwork) {
      return {
        artwork: objArtwork,
        nearbyStrokeCandidate: nearbyCandidate,
      };
    }
  }

  const cap = captureLayerArtwork(project, frameIndex, targetLayerId, null);
  if (!cap) return null;
  return {
    artwork: {
      canvas: cap.canvas,
      layerId: cap.layerId,
      bounds: cap.bounds,
      center: {
        x: cap.bounds.x + cap.bounds.width / 2,
        y: cap.bounds.y + cap.bounds.height / 2,
      },
      hadSelection: false,
      selection: null,
    },
    nearbyStrokeCandidate: null,
  };
}

export function createInitialTrajectorySession(
  artwork: TrajectoryArtwork,
  nearbyStrokeCandidate: NearbyStrokeCandidate | null = null
): TrajectoryTracerSession {
  return {
    layerId: artwork.layerId,
    artwork,
    rawStroke: [],
    exactPath: [],
    geometricPath: [],
    detectedShape: 'freehand',
    detectedShapeLabel: 'Dibuja un trazo al lado',
    anchorMode: 'from-object',
    loopMode: 'loop',
    useGeometricSnap: false,
    autoRotate: false,
    steps: 14,
    easing: 'smooth',
    speed: 1,
    nearbyStrokeCandidate,
  };
}

export function applyStrokeToTrajectorySession(
  session: TrajectoryTracerSession,
  rawStroke: Point[]
): TrajectoryTracerSession {
  const analysis = analyzeDrawnTrajectory(rawStroke);
  return {
    ...session,
    rawStroke: rawStroke.map((p) => ({ ...p })),
    exactPath: analysis.exactPath,
    geometricPath: analysis.geometricPath,
    detectedShape: analysis.shape,
    detectedShapeLabel: analysis.label,
  };
}

export function getTrajectoryWorldPoints(session: TrajectoryTracerSession): Point[] {
  const base = session.useGeometricSnap ? session.geometricPath : session.exactPath;
  if (base.length < 2) return [];

  let pts: Point[];
  if (session.anchorMode === 'from-object') {
    const dx = session.artwork.center.x - base[0].x;
    const dy = session.artwork.center.y - base[0].y;
    pts = base.map((p) => ({ x: p.x + dx, y: p.y + dy }));
  } else {
    pts = base.map((p) => ({ ...p }));
  }

  if (session.loopMode === 'loop' && pts.length >= 3) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    if (Math.hypot(end.x - start.x, end.y - start.y) > 20) {
      // Append smooth return segment to complete seamless loop
      const returnSteps = 10;
      for (let i = 1; i <= returnSteps; i++) {
        const t = i / returnSteps;
        pts.push({
          x: end.x + (start.x - end.x) * t,
          y: end.y + (start.y - end.y) * t,
        });
      }
    }
  }

  return pts;
}

export function samplePolylineWithTangent(
  pts: Point[],
  progress01: number,
  pingPong: boolean,
  easing: 'linear' | 'smooth'
): { point: Point; angleDeg: number } {
  if (pts.length === 0) return { point: { x: 0, y: 0 }, angleDeg: 0 };
  if (pts.length === 1) return { point: { ...pts[0] }, angleDeg: 0 };

  let u = ((progress01 % 1) + 1) % 1;
  if (pingPong) {
    u = u <= 0.5 ? u * 2 : (1 - u) * 2;
  }
  const t = easing === 'smooth' ? u * u * (3 - 2 * u) : u;

  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const total = cum[cum.length - 1];
  if (total < 0.001) return { point: { ...pts[0] }, angleDeg: 0 };

  // Compute initial tangent angle (from first non-trivial segment)
  let initialRad = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[0].x;
    const dy = pts[i].y - pts[0].y;
    if (Math.hypot(dx, dy) > 2) {
      initialRad = Math.atan2(dy, dx);
      break;
    }
  }

  const targetDist = t * total;
  let seg = 0;
  while (seg < cum.length - 2 && cum[seg + 1] < targetDist) {
    seg++;
  }
  const segLen = Math.max(0.0001, cum[seg + 1] - cum[seg]);
  const localT = Math.max(0, Math.min(1, (targetDist - cum[seg]) / segLen));

  const point = {
    x: pts[seg].x + (pts[seg + 1].x - pts[seg].x) * localT,
    y: pts[seg].y + (pts[seg + 1].y - pts[seg].y) * localT,
  };

  // Sample tangent slightly ahead/behind for smooth angle
  const lookAheadDist = Math.min(total, targetDist + Math.max(4, total * 0.025));
  const lookBehindDist = Math.max(0, targetDist - Math.max(4, total * 0.025));
  const sampleAtDist = (d: number): Point => {
    let s = 0;
    while (s < cum.length - 2 && cum[s + 1] < d) s++;
    const sl = Math.max(0.0001, cum[s + 1] - cum[s]);
    const lt = Math.max(0, Math.min(1, (d - cum[s]) / sl));
    return {
      x: pts[s].x + (pts[s + 1].x - pts[s].x) * lt,
      y: pts[s].y + (pts[s + 1].y - pts[s].y) * lt,
    };
  };

  const pA = sampleAtDist(lookBehindDist);
  const pB = sampleAtDist(lookAheadDist);
  const tdx = pB.x - pA.x;
  const tdy = pB.y - pA.y;
  let deltaDeg = 0;
  if (Math.hypot(tdx, tdy) > 0.5) {
    const curRad = Math.atan2(tdy, tdx);
    let diff = curRad - initialRad;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    deltaDeg = (diff * 180) / Math.PI;
  }

  return { point, angleDeg: deltaDeg };
}

export function getTrajectoryFrameSamples(
  session: TrajectoryTracerSession
): { point: Point; angleDeg: number }[] {
  const worldPts = getTrajectoryWorldPoints(session);
  if (worldPts.length < 2) return [];
  const steps = Math.max(2, session.steps);
  const isLoop = session.loopMode === 'loop' || session.loopMode === 'pingpong';
  const out: { point: Point; angleDeg: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const progress = isLoop
      ? i / steps
      : steps > 1
      ? i / (steps - 1)
      : 0;
    out.push(
      samplePolylineWithTangent(
        worldPts,
        progress,
        session.loopMode === 'pingpong',
        session.easing
      )
    );
  }
  return out;
}

/**
 * Evaluates a saved custom-path live motion loop at a given time in seconds.
 */
export function evaluateCustomPathMotion(
  customPath: Point[] | undefined,
  timeSec: number,
  speed: number,
  pingPong?: boolean,
  autoRotate?: boolean
): { offsetX: number; offsetY: number; rotationDeg: number } {
  if (!customPath || customPath.length < 2) {
    return { offsetX: 0, offsetY: 0, rotationDeg: 0 };
  }
  const spd = Math.max(0.15, speed || 1);
  const cycleSec = 2.4 / spd;
  const progress = (timeSec / cycleSec) % 1;
  const sampled = samplePolylineWithTangent(
    customPath,
    progress,
    Boolean(pingPong),
    'smooth'
  );
  return {
    offsetX: sampled.point.x,
    offsetY: sampled.point.y,
    rotationDeg: autoRotate ? sampled.angleDeg : 0,
  };
}

export function drawTrajectoryTracerOverlay(
  ctx: CanvasRenderingContext2D,
  session: TrajectoryTracerSession,
  activeStroke: Point[] | null,
  liveTimeSec: number,
  canvasWidth: number
) {
  const scaleFactor = Math.max(1, canvasWidth / 850);
  const lw = Math.max(2, 2.5 * scaleFactor);
  const { bounds, center } = session.artwork;

  ctx.save();

  // 1. Detected Object Bounding Box & Corner Brackets
  ctx.save();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
  ctx.lineWidth = lw;
  ctx.setLineDash([7 * scaleFactor, 5 * scaleFactor]);
  ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.setLineDash([]);

  // Center pivot crosshair
  const cr = 7 * scaleFactor;
  ctx.fillStyle = '#06b6d4';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = lw * 0.8;
  ctx.beginPath();
  ctx.arc(center.x, center.y, cr, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // "Objeto detectado" pill
  const labelFont = Math.max(11, Math.round(12 * scaleFactor));
  ctx.font = `bold ${labelFont}px sans-serif`;
  const pillText = 'Objeto detectado';
  const pillW = ctx.measureText(pillText).width + 16 * scaleFactor;
  const pillH = 22 * scaleFactor;
  const pillX = Math.max(4, bounds.x);
  const pillY = Math.max(4, bounds.y - pillH - 6 * scaleFactor);
  ctx.fillStyle = 'rgba(8, 51, 68, 0.9)';
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.8)';
  ctx.lineWidth = 1.5 * scaleFactor;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 6 * scaleFactor);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ecfeff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(pillText, pillX + 8 * scaleFactor, pillY + pillH / 2);
  ctx.restore();

  // 2. Active stroke currently being drawn by user
  if (activeStroke && activeStroke.length >= 2) {
    ctx.save();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
    ctx.lineWidth = 10 * scaleFactor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(activeStroke[0].x, activeStroke[0].y);
    for (let i = 1; i < activeStroke.length; i++) {
      ctx.lineTo(activeStroke[i].x, activeStroke[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3.5 * scaleFactor;
    ctx.stroke();
    ctx.restore();
  }

  // 3. Acquired Trajectory Path & Live Object Preview
  const worldPts = getTrajectoryWorldPoints(session);
  if (worldPts.length >= 2) {
    // If anchored from object, show the reference shape where the user drew it beside the object
    if (
      session.anchorMode === 'from-object' &&
      session.rawStroke.length >= 2 &&
      Math.hypot(session.rawStroke[0].x - center.x, session.rawStroke[0].y - center.y) > 22
    ) {
      ctx.save();
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.55)';
      ctx.lineWidth = 2 * scaleFactor;
      ctx.setLineDash([5 * scaleFactor, 5 * scaleFactor]);
      ctx.beginPath();
      ctx.moveTo(session.rawStroke[0].x, session.rawStroke[0].y);
      for (let i = 1; i < session.rawStroke.length; i++) {
        ctx.lineTo(session.rawStroke[i].x, session.rawStroke[i].y);
      }
      ctx.stroke();

      // Dotted connector from drawn shape start to object center
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
      ctx.beginPath();
      ctx.moveTo(session.rawStroke[0].x, session.rawStroke[0].y);
      ctx.lineTo(center.x, center.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const refLabel = `Forma: ${session.detectedShapeLabel}`;
      ctx.font = `bold ${Math.max(10, Math.round(11 * scaleFactor))}px sans-serif`;
      const rw = ctx.measureText(refLabel).width + 12 * scaleFactor;
      const rh = 19 * scaleFactor;
      const rx = session.rawStroke[0].x - rw / 2;
      const ry = session.rawStroke[0].y - rh - 8 * scaleFactor;
      ctx.fillStyle = 'rgba(46, 16, 101, 0.85)';
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, 5 * scaleFactor);
      ctx.fill();
      ctx.fillStyle = '#ddd6fe';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(refLabel, session.rawStroke[0].x, ry + rh / 2);
      ctx.restore();
    }

    // Main acquired trajectory ribbon
    ctx.save();
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.25)';
    ctx.lineWidth = 9 * scaleFactor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(worldPts[0].x, worldPts[0].y);
    for (let i = 1; i < worldPts.length; i++) {
      ctx.lineTo(worldPts[i].x, worldPts[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3 * scaleFactor;
    ctx.setLineDash([8 * scaleFactor, 5 * scaleFactor]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Directional arrows along trajectory
    const arrowProgresses = [0.22, 0.5, 0.78];
    for (const ap of arrowProgresses) {
      const sample = samplePolylineWithTangent(worldPts, ap, false, 'linear');
      const idxApprox = Math.min(
        worldPts.length - 2,
        Math.max(0, Math.floor(ap * (worldPts.length - 1)))
      );
      const a = worldPts[idxApprox];
      const bPt = worldPts[idxApprox + 1];
      const ang = Math.atan2(bPt.y - a.y, bPt.x - a.x);
      const sz = 7 * scaleFactor;
      ctx.save();
      ctx.translate(sample.point.x, sample.point.y);
      ctx.rotate(ang);
      ctx.fillStyle = '#a5f3fc';
      ctx.beginPath();
      ctx.moveTo(sz, 0);
      ctx.lineTo(-sz * 0.65, -sz * 0.6);
      ctx.lineTo(-sz * 0.65, sz * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Frame step dots
    const samples = getTrajectoryFrameSamples(session);
    const dotR = 9 * scaleFactor;
    ctx.font = `bold ${Math.max(9, Math.round(10 * scaleFactor))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    samples.forEach((s, idx) => {
      if (idx === 0) return;
      ctx.save();
      ctx.fillStyle = idx === samples.length - 1 ? '#f59e0b' : 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = idx === samples.length - 1 ? '#ffffff' : '#22d3ee';
      ctx.lineWidth = 1.6 * scaleFactor;
      ctx.beginPath();
      ctx.arc(s.point.x, s.point.y, dotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = idx === samples.length - 1 ? '#09090b' : '#ecfeff';
      ctx.fillText(String(idx + 1), s.point.x, s.point.y + 0.5);
      ctx.restore();
    });

    // Live animated ghost preview of the object moving along the trajectory
    const cycleSec = 2.4 / Math.max(0.15, session.speed || 1);
    const progress = (liveTimeSec / cycleSec) % 1;
    const liveSample = samplePolylineWithTangent(
      worldPts,
      progress,
      session.loopMode === 'pingpong',
      session.easing
    );

    ctx.save();
    ctx.globalAlpha = 0.68;
    ctx.translate(liveSample.point.x, liveSample.point.y);
    if (session.autoRotate) {
      ctx.rotate((liveSample.angleDeg * Math.PI) / 180);
    }
    ctx.drawImage(
      session.artwork.canvas,
      -bounds.width / 2,
      -bounds.height / 2,
      bounds.width,
      bounds.height
    );
    ctx.restore();
  }

  ctx.restore();
}
