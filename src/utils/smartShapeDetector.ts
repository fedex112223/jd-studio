import { ArtSubLayer, BrushStyle, CanvasElement, Point } from '../types/animation';

export type SmartShapeKind =
  | 'sphere-3d'
  | 'circle'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'arc'
  | 'triangle'
  | 'square'
  | 'rect'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'star';

export interface SmartShapeDetectionResult {
  kind: SmartShapeKind;
  label: string;
  elements: CanvasElement[];
}

export interface SmartShapeOptions {
  layerId: string;
  subLayer?: ArtSubLayer;
  strokeColor: string;
  fillColor?: string;
  strokeWidth: number;
  opacity: number;
  brushStyle: BrushStyle;
  taperStart?: number;
  taperEnd?: number;
  circleAsSphere?: boolean;
}

function parseColorRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return [37, 99, 235];
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function polylineLength(pts: Point[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += dist(pts[i - 1], pts[i]);
  }
  return len;
}

function resamplePoints(pts: Point[], targetCount: number): Point[] {
  if (pts.length < 2 || targetCount < 2) return pts.map((p) => ({ ...p }));
  const total = polylineLength(pts);
  if (total < 1e-3) return [pts[0], pts[pts.length - 1]];
  const step = total / (targetCount - 1);
  const out: Point[] = [{ ...pts[0] }];
  let acc = 0;
  let prev = pts[0];
  let idx = 1;
  while (idx < pts.length && out.length < targetCount) {
    const cur = pts[idx];
    const seg = dist(prev, cur);
    if (acc + seg >= step) {
      const t = (step - acc) / Math.max(1e-6, seg);
      const np = { x: prev.x + (cur.x - prev.x) * t, y: prev.y + (cur.y - prev.y) * t };
      out.push(np);
      prev = np;
      acc = 0;
    } else {
      acc += seg;
      prev = cur;
      idx++;
    }
  }
  while (out.length < targetCount) {
    out.push({ ...pts[pts.length - 1] });
  }
  return out;
}

function perpDistToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return dist(p, { x: a.x + t * dx, y: a.y + t * dy });
}

function rdpSimplify(pts: Point[], epsilon: number): Point[] {
  if (pts.length <= 2) return pts;
  let maxD = 0;
  let maxIdx = 0;
  const a = pts[0];
  const b = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perpDistToSegment(pts[i], a, b);
    if (d > maxD) {
      maxD = d;
      maxIdx = i;
    }
  }
  if (maxD > epsilon) {
    const left = rdpSimplify(pts.slice(0, maxIdx + 1), epsilon);
    const right = rdpSimplify(pts.slice(maxIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [a, b];
}

function render3DSphereElement(
  cx: number,
  cy: number,
  radius: number,
  opts: SmartShapeOptions,
  idPrefix: string
): CanvasElement | null {
  const r = Math.max(10, Math.round(radius));
  const outlineW = Math.max(1.5, Math.min(r * 0.14, opts.strokeWidth * 0.45));
  const pad = Math.ceil(outlineW + 8);
  const size = (r + pad) * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const localC = size / 2;
  const [cr, cg, cb] = parseColorRgb(opts.strokeColor);
  const lum = (0.299 * cr + 0.587 * cg + 0.114 * cb) / 255;

  // If pure black/near-black ink is selected, give the sphere an artistic slate-indigo studio shading so 3D volume reads clearly
  const br = lum < 0.14 ? 72 : cr;
  const bg = lum < 0.14 ? 85 : cg;
  const bb = lum < 0.14 ? 112 : cb;

  const hiR = Math.min(255, Math.round(br + (255 - br) * 0.85));
  const hiG = Math.min(255, Math.round(bg + (255 - bg) * 0.85));
  const hiB = Math.min(255, Math.round(bb + (255 - bb) * 0.85));

  const midR = Math.round(br);
  const midG = Math.round(bg);
  const midB = Math.round(bb);

  const shR = Math.max(0, Math.round(br * 0.24));
  const shG = Math.max(0, Math.round(bg * 0.24));
  const shB = Math.max(0, Math.round(bb * 0.3));

  const rimR = Math.min(255, Math.round(br * 0.55 + 58));
  const rimG = Math.min(255, Math.round(bg * 0.55 + 72));
  const rimB = Math.min(255, Math.round(bb * 0.55 + 95));

  ctx.save();
  // Subtle ambient contact shadow underneath sphere
  const dropGrad = ctx.createRadialGradient(
    localC,
    localC + r * 0.96,
    r * 0.08,
    localC,
    localC + r * 0.96,
    r * 0.88
  );
  dropGrad.addColorStop(0, 'rgba(0,0,0,0.28)');
  dropGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = dropGrad;
  ctx.beginPath();
  ctx.ellipse(localC, localC + r * 0.96, r * 0.88, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main 3D radial shading clipped cleanly inside sphere
  ctx.beginPath();
  ctx.arc(localC, localC, r, 0, Math.PI * 2);
  ctx.clip();

  const lx = localC - r * 0.34;
  const ly = localC - r * 0.36;
  const bodyGrad = ctx.createRadialGradient(lx, ly, r * 0.05, localC + r * 0.14, localC + r * 0.14, r * 1.18);
  bodyGrad.addColorStop(0, `rgb(${hiR},${hiG},${hiB})`);
  bodyGrad.addColorStop(0.28, `rgb(${midR},${midG},${midB})`);
  bodyGrad.addColorStop(0.76, `rgb(${shR},${shG},${shB})`);
  bodyGrad.addColorStop(1, `rgb(${rimR},${rimG},${rimB})`);

  ctx.fillStyle = bodyGrad;
  ctx.fillRect(localC - r - 2, localC - r - 2, (r + 2) * 2, (r + 2) * 2);

  // Soft glossy studio highlight spot
  const specGrad = ctx.createRadialGradient(
    localC - r * 0.36,
    localC - r * 0.38,
    0,
    localC - r * 0.36,
    localC - r * 0.38,
    r * 0.36
  );
  specGrad.addColorStop(0, 'rgba(255,255,255,0.88)');
  specGrad.addColorStop(0.45, 'rgba(255,255,255,0.26)');
  specGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = specGrad;
  ctx.beginPath();
  ctx.arc(localC - r * 0.36, localC - r * 0.38, r * 0.36, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Crisp subtle contour ring for anime/vector readability
  ctx.strokeStyle = opts.strokeColor;
  ctx.lineWidth = outlineW;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(localC, localC, r - outlineW * 0.3, 0, Math.PI * 2);
  ctx.stroke();

  return {
    id: `${idPrefix}-sphere`,
    layerId: opts.layerId,
    type: 'bitmap',
    x: Math.round(cx - size / 2),
    y: Math.round(cy - size / 2),
    width: size,
    height: size,
    dataUrl: canvas.toDataURL('image/png'),
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: opts.opacity,
    subLayer: opts.subLayer,
  };
}

function makePathElement(
  pts: Point[],
  opts: SmartShapeOptions,
  id: string,
  uniformTaper = true
): CanvasElement {
  return {
    id,
    layerId: opts.layerId,
    type: 'path',
    x: 0,
    y: 0,
    points: pts,
    fill: opts.fillColor || 'transparent',
    stroke: opts.strokeColor,
    strokeWidth: opts.strokeWidth,
    opacity: opts.opacity,
    brushStyle: opts.brushStyle,
    taperStart: uniformTaper ? Math.max(0.85, opts.taperStart ?? 0.9) : opts.taperStart ?? 0.85,
    taperEnd: uniformTaper ? Math.max(0.85, opts.taperEnd ?? 0.9) : opts.taperEnd ?? 0.85,
    subLayer: opts.subLayer,
  };
}

function buildPolygonLoop(vertices: Point[], samplesPerEdge = 6): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    for (let s = 0; s < samplesPerEdge; s++) {
      const t = s / samplesPerEdge;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  out.push({ ...vertices[0] });
  return out;
}

function fitEllipseOrCircle(pts: Point[]) {
  const n = pts.length;
  let cx = 0;
  let cy = 0;
  for (const p of pts) {
    cx += p.x;
    cy += p.y;
  }
  cx /= n;
  cy /= n;

  // Covariance matrix for orientation
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const p of pts) {
    const dx = p.x - cx;
    const dy = p.y - cy;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (const p of pts) {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const u = dx * cosA + dy * sinA;
    const v = -dx * sinA + dy * cosA;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }

  const rx = (maxU - minU) / 2;
  const ry = (maxV - minV) / 2;
  const uCenter = (minU + maxU) / 2;
  const vCenter = (minV + maxV) / 2;
  const refinedCx = cx + uCenter * cosA - vCenter * sinA;
  const refinedCy = cy + uCenter * sinA + vCenter * cosA;

  // Compute radial normalized fit error vs ellipse equation (u'/rx)^2 + (v'/ry)^2 == 1
  let errSum = 0;
  for (const p of pts) {
    const dx = p.x - refinedCx;
    const dy = p.y - refinedCy;
    const u = (dx * cosA + dy * sinA) / Math.max(1, rx);
    const v = (-dx * sinA + dy * cosA) / Math.max(1, ry);
    const normR = Math.hypot(u, v);
    errSum += Math.abs(normR - 1);
  }
  const meanRelErr = errSum / n;

  return {
    cx: refinedCx,
    cy: refinedCy,
    rx,
    ry,
    angle,
    meanRelErr,
  };
}

function tryDetectArrow(pts: Point[]): { tail: Point; tip: Point } | null {
  if (pts.length < 8) return null;
  // Arrow pattern: long straight segment (~55..82% of points) followed by crisp turnaround hook(s) near the tip
  const totalLen = polylineLength(pts);
  if (totalLen < 42) return null;

  const splitIdx = Math.floor(pts.length * 0.62);
  const firstHead = pts.slice(0, splitIdx);
  const endTail = pts.slice(splitIdx);
  const firstDirect = dist(firstHead[0], firstHead[firstHead.length - 1]);
  const firstLen = polylineLength(firstHead);
  if (firstLen > 24 && firstDirect / firstLen > 0.92 && polylineLength(endTail) > 14) {
    // Check if end hook bends backward or sharply sideways relative to shaft
    const tip = firstHead[firstHead.length - 1];
    const farDist = Math.max(...endTail.map((p) => dist(p, tip)));
    if (farDist >= 10 && farDist <= firstDirect * 0.52) {
      return { tail: pts[0], tip };
    }
  }
  return null;
}

export function detectSmartShape(
  rawPoints: Point[],
  opts: SmartShapeOptions
): SmartShapeDetectionResult | null {
  if (!rawPoints || rawPoints.length < 4) return null;
  const totalLen = polylineLength(rawPoints);
  if (totalLen < 28) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of rawPoints) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const bw = maxX - minX;
  const bh = maxY - minY;
  const diag = Math.hypot(bw, bh);
  if (diag < 22) return null;

  const idBase = `smart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const start = rawPoints[0];
  const end = rawPoints[rawPoints.length - 1];
  const closureDist = dist(start, end);
  const isClosed = closureDist <= Math.max(36, diag * 0.34) && totalLen >= diag * 1.45;

  // 1) Straight line detection (open and straight)
  if (!isClosed) {
    const endToEnd = dist(start, end);
    if (endToEnd >= 24) {
      const straightness = endToEnd / totalLen;
      let maxDev = 0;
      for (const p of rawPoints) {
        const d = perpDistToSegment(p, start, end);
        if (d > maxDev) maxDev = d;
      }
      if (straightness > 0.94 && maxDev <= Math.max(10, endToEnd * 0.08)) {
        // Snap nearly horizontal/vertical lines cleanly (< 6 degrees)
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const deg = Math.abs((Math.atan2(dy, dx) * 180) / Math.PI);
        let pEnd = { ...end };
        if (deg < 5 || deg > 175) {
          pEnd = { x: end.x, y: start.y };
        } else if (Math.abs(deg - 90) < 5) {
          pEnd = { x: start.x, y: end.y };
        }
        const linePts = resamplePoints([start, pEnd], 24);
        return {
          kind: 'line',
          label: 'Línea recta',
          elements: [makePathElement(linePts, opts, `${idBase}-line`, true)],
        };
      }
    }

    // 2) Arrow detection (shaft + arrowhead hook)
    const arrowMatch = tryDetectArrow(rawPoints);
    if (arrowMatch) {
      const { tail, tip } = arrowMatch;
      const dx = tip.x - tail.x;
      const dy = tip.y - tail.y;
      const ang = Math.atan2(dy, dx);
      const shaftLen = Math.hypot(dx, dy);
      const headLen = Math.max(14, Math.min(48, shaftLen * 0.24));
      const wingAngle = 0.52;
      const w1: Point = {
        x: tip.x - Math.cos(ang - wingAngle) * headLen,
        y: tip.y - Math.sin(ang - wingAngle) * headLen,
      };
      const w2: Point = {
        x: tip.x - Math.cos(ang + wingAngle) * headLen,
        y: tip.y - Math.sin(ang + wingAngle) * headLen,
      };
      const shaftEl = makePathElement(resamplePoints([tail, tip], 20), opts, `${idBase}-arrow-shaft`, true);
      const headEl = makePathElement(
        [...resamplePoints([w1, tip], 8), ...resamplePoints([tip, w2], 8).slice(1)],
        opts,
        `${idBase}-arrow-head`,
        true
      );
      return {
        kind: 'arrow',
        label: 'Flecha vectorial',
        elements: [shaftEl, headEl],
      };
    }

    // 3) Smooth circular arc detection (open curve)
    const resampled = resamplePoints(rawPoints, 40);
    const fit = fitEllipseOrCircle(resampled);
    const minR = Math.min(fit.rx, fit.ry);
    const maxR = Math.max(fit.rx, fit.ry);
    if (minR > 16 && maxR / Math.max(1, minR) < 1.38 && fit.meanRelErr < 0.14) {
      const rMean = (fit.rx + fit.ry) / 2;
      const a0 = Math.atan2(start.y - fit.cy, start.x - fit.cx);
      const aMid = Math.atan2(
        resampled[Math.floor(resampled.length / 2)].y - fit.cy,
        resampled[Math.floor(resampled.length / 2)].x - fit.cx
      );
      const a1 = Math.atan2(end.y - fit.cy, end.x - fit.cx);
      // Determine sweep direction via midpoint cross
      const normA = (ang: number) => (ang + Math.PI * 4) % (Math.PI * 2);
      const cwDist = (from: number, to: number) => (normA(to) - normA(from) + Math.PI * 2) % (Math.PI * 2);
      const ccwDist = (from: number, to: number) => (normA(from) - normA(to) + Math.PI * 2) % (Math.PI * 2);
      const isCW = cwDist(a0, aMid) < cwDist(a0, a1);
      const sweep = isCW ? cwDist(a0, a1) : -ccwDist(a0, a1);

      if (Math.abs(sweep) > 1.0 && Math.abs(sweep) < Math.PI * 1.78) {
        const arcPts: Point[] = [];
        const segs = 36;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const a = a0 + sweep * t;
          arcPts.push({
            x: fit.cx + Math.cos(a) * rMean,
            y: fit.cy + Math.sin(a) * rMean,
          });
        }
        return {
          kind: 'arc',
          label: 'Arco circular',
          elements: [makePathElement(arcPts, opts, `${idBase}-arc`, false)],
        };
      }
    }

    return null;
  }

  // CLOSED SHAPES
  const closedPts = resamplePoints([...rawPoints, rawPoints[0]], 64);

  // Simplify with RDP to detect clean polygonal corners vs round loops
  const eps = Math.max(7, diag * 0.055);
  let polyVerts = rdpSimplify(closedPts, eps);
  if (polyVerts.length > 2 && dist(polyVerts[0], polyVerts[polyVerts.length - 1]) < eps * 1.6) {
    polyVerts = polyVerts.slice(0, -1);
  }

  // 4) Star detection (radial peaks oscillating)
  const fit = fitEllipseOrCircle(closedPts);
  const cx = fit.cx;
  const cy = fit.cy;
  const radii = closedPts.map((p) => Math.hypot(p.x - cx, p.y - cy));
  const avgR = radii.reduce((a, b) => a + b, 0) / radii.length;
  let peaks = 0;
  for (let i = 2; i < radii.length - 2; i++) {
    if (
      radii[i] > avgR * 1.1 &&
      radii[i] >= radii[i - 1] &&
      radii[i] >= radii[i - 2] &&
      radii[i] > radii[i + 1] &&
      radii[i] > radii[i + 2]
    ) {
      peaks++;
    }
  }
  if (peaks >= 4 && peaks <= 7 && polyVerts.length >= 7) {
    const outerR = Math.max(fit.rx, fit.ry);
    const innerR = outerR * 0.44;
    const ptsCount = peaks;
    const starPts: Point[] = [];
    for (let i = 0; i <= ptsCount * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / ptsCount - Math.PI / 2;
      starPts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    const densified = resamplePoints(starPts, ptsCount * 8);
    return {
      kind: 'star',
      label: `Estrella (${ptsCount} puntas)`,
      elements: [makePathElement(densified, opts, `${idBase}-star`, true)],
    };
  }

  // 5) Circle / 3D Sphere & Ellipse detection (smooth low ellipse error or high vertex count)
  const aspect = Math.max(fit.rx, fit.ry) / Math.max(1, Math.min(fit.rx, fit.ry));
  if (fit.meanRelErr < 0.14 && (polyVerts.length >= 6 || fit.meanRelErr < 0.095)) {
    if (aspect < 1.24) {
      const r = (fit.rx + fit.ry) / 2;
      if (opts.circleAsSphere) {
        const sphereEl = render3DSphereElement(cx, cy, r, opts, idBase);
        if (sphereEl) {
          return {
            kind: 'sphere-3d',
            label: 'Esfera 3D',
            elements: [sphereEl],
          };
        }
      }
      const circlePts: Point[] = [];
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        circlePts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
      return {
        kind: 'circle',
        label: 'Círculo perfecto',
        elements: [makePathElement(circlePts, opts, `${idBase}-circle`, true)],
      };
    } else {
      // Smooth rotated ellipse
      const cosA = Math.cos(fit.angle);
      const sinA = Math.sin(fit.angle);
      const ellipsePts: Point[] = [];
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const ux = Math.cos(t) * fit.rx;
        const vy = Math.sin(t) * fit.ry;
        ellipsePts.push({
          x: cx + ux * cosA - vy * sinA,
          y: cy + ux * sinA + vy * cosA,
        });
      }
      return {
        kind: 'ellipse',
        label: 'Elipse perfecta',
        elements: [makePathElement(ellipsePts, opts, `${idBase}-ellipse`, true)],
      };
    }
  }

  // 6) Polygons by corner count (3 = Triangle, 4 = Rect / Square / Diamond, 5 = Pentagon, 6 = Hexagon)
  // Compute tighter RDP if needed
  const polyTight = rdpSimplify(closedPts, Math.max(8, diag * 0.068));
  let verts = polyTight;
  if (verts.length > 2 && dist(verts[0], verts[verts.length - 1]) < Math.max(14, diag * 0.1)) {
    verts = verts.slice(0, -1);
  }

  if (verts.length === 3) {
    // Snap near-equilateral/clean triangle edges cleanly
    return {
      kind: 'triangle',
      label: 'Triángulo',
      elements: [makePathElement(buildPolygonLoop(verts, 10), opts, `${idBase}-tri`, true)],
    };
  }

  if (verts.length === 4) {
    // Check if diamond (vertices close to top/bottom/left/right midpoints of bbox)
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const diamondTargets: Point[] = [
      { x: midX, y: minY },
      { x: maxX, y: midY },
      { x: midX, y: maxY },
      { x: minX, y: midY },
    ];
    let diamondScore = 0;
    for (const v of verts) {
      diamondScore += Math.min(...diamondTargets.map((t) => dist(v, t)));
    }
    if (diamondScore / 4 < diag * 0.14) {
      return {
        kind: 'diamond',
        label: 'Rombo geométrico',
        elements: [makePathElement(buildPolygonLoop(diamondTargets, 9), opts, `${idBase}-diamond`, true)],
      };
    }

    // Check if axis-aligned rectangle/square or oriented rectangle
    const rectAspect = Math.max(bw, bh) / Math.max(1, Math.min(bw, bh));
    const isSquare = rectAspect < 1.18;
    const side = (bw + bh) / 2;
    const rx0 = isSquare ? midX - side / 2 : minX;
    const ry0 = isSquare ? midY - side / 2 : minY;
    const rw = isSquare ? side : bw;
    const rh = isSquare ? side : bh;

    const axisCorners: Point[] = [
      { x: rx0, y: ry0 },
      { x: rx0 + rw, y: ry0 },
      { x: rx0 + rw, y: ry0 + rh },
      { x: rx0, y: ry0 + rh },
    ];
    let axisErr = 0;
    for (const v of verts) {
      axisErr += Math.min(...axisCorners.map((c) => dist(v, c)));
    }

    if (axisErr / 4 < diag * 0.16) {
      return {
        kind: isSquare ? 'square' : 'rect',
        label: isSquare ? 'Cuadrado' : 'Rectángulo',
        elements: [makePathElement(buildPolygonLoop(axisCorners, 9), opts, `${idBase}-rect`, true)],
      };
    }

    // Oriented rectangle via PCA angle
    const cosA = Math.cos(fit.angle);
    const sinA = Math.sin(fit.angle);
    const rotW = isSquare ? (fit.rx + fit.ry) : fit.rx * 2;
    const rotH = isSquare ? (fit.rx + fit.ry) : fit.ry * 2;
    const hw = rotW / 2;
    const hh = rotH / 2;
    const rotCorners: Point[] = [
      { x: -hw, y: -hh },
      { x: hw, y: -hh },
      { x: hw, y: hh },
      { x: -hw, y: hh },
    ].map((c) => ({
      x: cx + c.x * cosA - c.y * sinA,
      y: cy + c.x * sinA + c.y * cosA,
    }));
    return {
      kind: isSquare ? 'square' : 'rect',
      label: isSquare ? 'Cuadrado' : 'Rectángulo',
      elements: [makePathElement(buildPolygonLoop(rotCorners, 9), opts, `${idBase}-rotrect`, true)],
    };
  }

  if (verts.length === 5) {
    const r = (fit.rx + fit.ry) / 2;
    const pent: Point[] = [];
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      pent.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return {
      kind: 'pentagon',
      label: 'Pentágono',
      elements: [makePathElement(buildPolygonLoop(pent, 8), opts, `${idBase}-pent`, true)],
    };
  }

  if (verts.length === 6) {
    const r = (fit.rx + fit.ry) / 2;
    const hex: Point[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 - Math.PI / 2;
      hex.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return {
      kind: 'hexagon',
      label: 'Hexágono',
      elements: [makePathElement(buildPolygonLoop(hex, 8), opts, `${idBase}-hex`, true)],
    };
  }

  return null;
}
