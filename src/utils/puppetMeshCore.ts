import { BoneNode, MeshCutLine, Point } from '../types/animation';

export interface PuppetMeshGeometryLike {
  layerId: string;
  bounds: { x: number; y: number; width: number; height: number };
  cols: number;
  rows: number;
  restVertices: { x: number; y: number }[];
  activeCells: boolean[];
  triangles: [number, number, number][];
  triangleRegionIds: number[];
  vertexRegionIds: number[];
  regionCount: number;
  contourEdges: [number, number][];
  cutSeamEdges?: [number, number][];
  cutLines?: MeshCutLine[];
}

export interface AlphaDistanceField {
  step: number;
  gw: number;
  gh: number;
  dist: Float32Array;
  sample: (x: number, y: number) => number;
  edgeCrossesInk: (ax: number, ay: number, bx: number, by: number, padPx?: number) => boolean;
}

export interface MeshTopology {
  triangleRegionIds: number[];
  vertexRegionIds: number[];
  regionCount: number;
  contourEdges: [number, number][];
}

export function distToSegment2D(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  const projX = ax + t * vx;
  const projY = ay + t * vy;
  return Math.hypot(px - projX, py - projY);
}

export function hasMovedBonesCore(bones: BoneNode[]): boolean {
  for (let i = 0; i < bones.length; i++) {
    if (
      Math.abs(bones[i].x - bones[i].restX) > 0.05 ||
      Math.abs(bones[i].y - bones[i].restY) > 0.05
    ) {
      return true;
    }
  }
  return false;
}

export function detectEffectiveAlphaThreshold(
  imgData: Uint8ClampedArray,
  w: number,
  h: number
): number {
  let hasSolid = false;
  for (let i = 3; i < w * h * 4; i += 4) {
    if (imgData[i] >= 12) {
      hasSolid = true;
      break;
    }
  }
  return hasSolid ? 12 : 1;
}

/**
 * Pure two-pass chamfer Euclidean distance field from inked pixels inside a sub-rect.
 * Uses up to 420 SDF samples across the major axis for near-pixel silhouette snapping.
 */
export function computeAlphaDistanceField(
  imgData: Uint8ClampedArray,
  w: number,
  h: number,
  minX: number,
  minY: number,
  bw: number,
  bh: number,
  alphaThreshold = 12
): AlphaDistanceField {
  const maxDim = Math.max(bw, bh);
  const step = Math.max(1, Math.ceil(maxDim / 420));
  const gw = Math.max(2, Math.ceil(bw / step));
  const gh = Math.max(2, Math.ceil(bh / step));
  const INF = 1e6;
  const dist = new Float32Array(gw * gh);

  for (let gy = 0; gy < gh; gy++) {
    const py0 = Math.max(0, Math.floor(minY + gy * step));
    const py1 = Math.min(h - 1, Math.ceil(minY + (gy + 1) * step - 1));
    for (let gx = 0; gx < gw; gx++) {
      const px0 = Math.max(0, Math.floor(minX + gx * step));
      const px1 = Math.min(w - 1, Math.ceil(minX + (gx + 1) * step - 1));
      let hit = false;
      for (let py = py0; py <= py1 && !hit; py++) {
        const rowOff = py * w;
        for (let px = px0; px <= px1; px++) {
          if (imgData[(rowOff + px) * 4 + 3] > alphaThreshold) {
            hit = true;
            break;
          }
        }
      }
      dist[gy * gw + gx] = hit ? 0 : INF;
    }
  }

  const dDiag = 1.41421356 * step;
  for (let gy = 0; gy < gh; gy++) {
    const row = gy * gw;
    for (let gx = 0; gx < gw; gx++) {
      const idx = row + gx;
      let d = dist[idx];
      if (d === 0) continue;
      if (gx > 0) d = Math.min(d, dist[idx - 1] + step);
      if (gy > 0) {
        const up = idx - gw;
        d = Math.min(d, dist[up] + step);
        if (gx > 0) d = Math.min(d, dist[up - 1] + dDiag);
        if (gx < gw - 1) d = Math.min(d, dist[up + 1] + dDiag);
      }
      dist[idx] = d;
    }
  }
  for (let gy = gh - 1; gy >= 0; gy--) {
    const row = gy * gw;
    for (let gx = gw - 1; gx >= 0; gx--) {
      const idx = row + gx;
      let d = dist[idx];
      if (d === 0) continue;
      if (gx < gw - 1) d = Math.min(d, dist[idx + 1] + step);
      if (gy < gh - 1) {
        const dn = idx + gw;
        d = Math.min(d, dist[dn] + step);
        if (gx < gw - 1) d = Math.min(d, dist[dn + 1] + dDiag);
        if (gx > 0) d = Math.min(d, dist[dn - 1] + dDiag);
      }
      dist[idx] = d;
    }
  }

  const sample = (x: number, y: number): number => {
    const fx = (x - minX) / step;
    const fy = (y - minY) / step;
    const x0 = Math.max(0, Math.min(gw - 1, Math.floor(fx)));
    const y0 = Math.max(0, Math.min(gh - 1, Math.floor(fy)));
    const x1 = Math.min(gw - 1, x0 + 1);
    const y1 = Math.min(gh - 1, y0 + 1);
    const tx = Math.max(0, Math.min(1, fx - x0));
    const ty = Math.max(0, Math.min(1, fy - y0));
    const d00 = dist[y0 * gw + x0];
    const d10 = dist[y0 * gw + x1];
    const d01 = dist[y1 * gw + x0];
    const d11 = dist[y1 * gw + x1];
    return (d00 * (1 - tx) + d10 * tx) * (1 - ty) + (d01 * (1 - tx) + d11 * tx) * ty;
  };

  const edgeCrossesInk = (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    padPx = 1.2
  ): boolean => {
    const len = Math.hypot(bx - ax, by - ay);
    const samples = Math.max(3, Math.ceil(len / Math.max(1, step)));
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t;
      if (sample(px, py) <= padPx) return true;
    }
    return false;
  };

  return { step, gw, gh, dist, sample, edgeCrossesInk };
}

function triangleHasInk(
  imgData: Uint8ClampedArray,
  w: number,
  h: number,
  p0: Point,
  p1: Point,
  p2: Point,
  padPx = 1,
  alphaCutoff = 2
): boolean {
  const minX = Math.max(0, Math.floor(Math.min(p0.x, p1.x, p2.x) - padPx));
  const maxX = Math.min(w - 1, Math.ceil(Math.max(p0.x, p1.x, p2.x) + padPx));
  const minY = Math.max(0, Math.floor(Math.min(p0.y, p1.y, p2.y) - padPx));
  const maxY = Math.min(h - 1, Math.ceil(Math.max(p0.y, p1.y, p2.y) + padPx));

  const area = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
  const sign = area < 0 ? -1 : 1;
  const absArea = Math.abs(area) || 1;
  const avgScale = Math.sqrt(absArea);
  const margin = padPx * avgScale;

  for (let py = minY; py <= maxY; py++) {
    const rowOff = py * w;
    for (let px = minX; px <= maxX; px++) {
      if (imgData[(rowOff + px) * 4 + 3] < alphaCutoff) continue;
      const w0 = ((p2.x - p1.x) * (py - p1.y) - (p2.y - p1.y) * (px - p1.x)) * sign;
      if (w0 < -margin) continue;
      const w1 = ((p0.x - p2.x) * (py - p2.y) - (p0.y - p2.y) * (px - p2.x)) * sign;
      if (w1 < -margin) continue;
      const w2 = ((p1.x - p0.x) * (py - p0.y) - (p1.y - p0.y) * (px - p0.x)) * sign;
      if (w2 < -margin) continue;
      return true;
    }
  }
  return false;
}

function pointNearInk(
  imgData: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
  radiusPx: number,
  alphaCutoff = 4
): boolean {
  const cx = Math.round(x);
  const cy = Math.round(y);
  const r = Math.ceil(radiusPx);
  const x0 = Math.max(0, cx - r);
  const x1 = Math.min(w - 1, cx + r);
  const y0 = Math.max(0, cy - r);
  const y1 = Math.min(h - 1, cy + r);
  const r2 = radiusPx * radiusPx;
  for (let py = y0; py <= y1; py++) {
    const dy = py - y;
    const rowOff = py * w;
    for (let px = x0; px <= x1; px++) {
      const dx = px - x;
      if (dx * dx + dy * dy <= r2 && imgData[(rowOff + px) * 4 + 3] >= alphaCutoff) {
        return true;
      }
    }
  }
  return false;
}

function isPixelInk(
  imgData: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
  alphaThreshold: number
): boolean {
  const px = Math.max(0, Math.min(w - 1, Math.round(x)));
  const py = Math.max(0, Math.min(h - 1, Math.round(y)));
  return imgData[(py * w + px) * 4 + 3] >= alphaThreshold;
}

/**
 * Checks whether segment a -> b bridges an empty air gap separating two inked areas
 * (pattern: ink -> transparent gap with sdf >= gapThresh -> ink).
 * Returns normalized tGap in (0.05, 0.95) at the middle of the deepest empty gap, or null if continuous.
 */
function findAirGapAlongEdge(
  imgData: Uint8ClampedArray,
  w: number,
  h: number,
  alphaThreshold: number,
  sdfSample: (x: number, y: number) => number,
  a: Point,
  b: Point,
  gapSdfThreshold: number
): number | null {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 2.2) return null;
  const steps = Math.max(6, Math.min(32, Math.ceil(len * 1.4)));

  let seenFirstInk = false;
  let lastFirstInkIdx = -1;
  let inGap = false;
  let maxGapSdf = 0;
  let maxGapIdx = -1;
  let firstSecondInkIdx = -1;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const inked = isPixelInk(imgData, w, h, x, y, alphaThreshold);
    const d = inked ? 0 : sdfSample(x, y);

    if (!seenFirstInk) {
      if (inked || d <= 0.45) {
        seenFirstInk = true;
        lastFirstInkIdx = i;
      }
    } else if (!inGap) {
      if (inked || d <= 0.45) {
        lastFirstInkIdx = i;
      } else if (d >= gapSdfThreshold * 0.72) {
        inGap = true;
        maxGapSdf = d;
        maxGapIdx = i;
      }
    } else {
      if (inked || d <= 0.45) {
        firstSecondInkIdx = i;
        break;
      }
      if (d > maxGapSdf) {
        maxGapSdf = d;
        maxGapIdx = i;
      }
    }
  }

  if (
    firstSecondInkIdx > lastFirstInkIdx + 1 &&
    maxGapIdx >= 0 &&
    maxGapSdf >= gapSdfThreshold
  ) {
    const midIdx = (lastFirstInkIdx + firstSecondInkIdx) * 0.5;
    const blended = 0.5 * (midIdx / steps + maxGapIdx / steps);
    return Math.max(0.08, Math.min(0.92, blended));
  }
  return null;
}

export function computeMeshTopology(
  vertexCount: number,
  triangles: [number, number, number][],
  restVertices?: Point[]
): MeshTopology {
  const triCount = triangles.length;
  if (triCount === 0) {
    return {
      triangleRegionIds: [],
      vertexRegionIds: new Array(vertexCount).fill(0),
      regionCount: 1,
      contourEdges: [],
    };
  }

  const edgeMap = new Map<string, { a: number; b: number; count: number }>();
  const vertToTris: number[][] = Array.from({ length: vertexCount }, () => []);

  for (let t = 0; t < triCount; t++) {
    const [i0, i1, i2] = triangles[t];
    vertToTris[i0].push(t);
    vertToTris[i1].push(t);
    vertToTris[i2].push(t);

    const pairs: [number, number][] = [
      [i0, i1],
      [i1, i2],
      [i2, i0],
    ];
    for (const [u, v] of pairs) {
      const lo = Math.min(u, v);
      const hi = Math.max(u, v);
      const key = `${lo}:${hi}`;
      const existing = edgeMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        edgeMap.set(key, { a: u, b: v, count: 1 });
      }
    }
  }

  const contourEdges: [number, number][] = [];
  for (const e of edgeMap.values()) {
    if (e.count === 1) {
      contourEdges.push([e.a, e.b]);
    }
  }

  const rawTriComp = new Int32Array(triCount).fill(-1);
  const compSizes: { compId: number; count: number; centroidX: number; centroidY: number }[] = [];
  let compCounter = 0;
  const queue: number[] = [];

  for (let t = 0; t < triCount; t++) {
    if (rawTriComp[t] !== -1) continue;
    const cid = compCounter++;
    rawTriComp[t] = cid;
    queue.length = 0;
    queue.push(t);
    let head = 0;
    let count = 0;
    let sumX = 0;
    let sumY = 0;

    while (head < queue.length) {
      const cur = queue[head++];
      count += 1;
      const tri = triangles[cur];
      if (restVertices) {
        sumX += (restVertices[tri[0]].x + restVertices[tri[1]].x + restVertices[tri[2]].x) / 3;
        sumY += (restVertices[tri[0]].y + restVertices[tri[1]].y + restVertices[tri[2]].y) / 3;
      }
      for (let k = 0; k < 3; k++) {
        const vIdx = tri[k];
        const neighbors = vertToTris[vIdx];
        for (let n = 0; n < neighbors.length; n++) {
          const nt = neighbors[n];
          if (rawTriComp[nt] === -1) {
            rawTriComp[nt] = cid;
            queue.push(nt);
          }
        }
      }
    }
    compSizes.push({
      compId: cid,
      count,
      centroidX: count > 0 ? sumX / count : 0,
      centroidY: count > 0 ? sumY / count : 0,
    });
  }

  compSizes.sort(
    (a, b) => b.count - a.count || a.centroidY - b.centroidY || a.centroidX - b.centroidX
  );
  const remap = new Int32Array(compCounter);
  compSizes.forEach((c, sortedIdx) => {
    remap[c.compId] = sortedIdx;
  });

  const triangleRegionIds = new Array<number>(triCount);
  const vertexRegionIds = new Array<number>(vertexCount).fill(0);
  for (let t = 0; t < triCount; t++) {
    const reg = remap[rawTriComp[t]];
    triangleRegionIds[t] = reg;
    const [i0, i1, i2] = triangles[t];
    vertexRegionIds[i0] = reg;
    vertexRegionIds[i1] = reg;
    vertexRegionIds[i2] = reg;
  }

  return {
    triangleRegionIds,
    vertexRegionIds,
    regionCount: Math.max(1, compCounter),
    contourEdges,
  };
}

/**
 * Generates a high-resolution, air-gap-split, SDF shrink-wrapped silhouette mesh directly
 * from raw RGBA pixel data (DOM-free for fast unit testing & runtime parity).
 */
export function buildPrecisionMeshFromRgba(
  imgData: Uint8ClampedArray,
  w: number,
  h: number,
  layerId = 'layer'
): PuppetMeshGeometryLike | null {
  const alphaThreshold = detectEffectiveAlphaThreshold(imgData, w, h);

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      if (imgData[(rowOff + x) * 4 + 3] >= alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const pad = 2;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);

  const bw = Math.max(8, maxX - minX + 1);
  const bh = Math.max(8, maxY - minY + 1);

  // High-precision millimetric grid (up to 96 divisions, well under WebGL Uint16 limit)
  const aspect = Math.max(0.25, Math.min(4, bw / bh));
  const cols = Math.max(36, Math.min(96, Math.round(68 * Math.sqrt(aspect))));
  const rows = Math.max(36, Math.min(96, Math.round(68 / Math.sqrt(aspect))));
  const stride = cols + 1;
  const cellW = bw / cols;
  const cellH = bh / rows;
  const minCell = Math.min(cellW, cellH);

  const gridVertices: Point[] = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      gridVertices.push({
        x: minX + (c / cols) * bw,
        y: minY + (r / rows) * bh,
      });
    }
  }

  const sdf = computeAlphaDistanceField(
    imgData,
    w,
    h,
    minX,
    minY,
    bw,
    bh,
    Math.max(1, alphaThreshold - 2)
  );

  const activeCells: boolean[] = new Array(cols * rows).fill(false);
  let rawTris: [number, number, number][] = [];
  const triPad = Math.max(0.35, Math.min(0.85, minCell * 0.08));
  const inkCutoff = Math.max(2, alphaThreshold - 2);
  const diagSnapRadius = Math.max(0.9, Math.min(1.8, minCell * 0.25));

  for (let r = 0; r < rows; r++) {
    const y0 = Math.max(0, Math.floor(minY + (r / rows) * bh));
    const y1 = Math.min(h - 1, Math.ceil(minY + ((r + 1) / rows) * bh));
    for (let c = 0; c < cols; c++) {
      const x0 = Math.max(0, Math.floor(minX + (c / cols) * bw));
      const x1 = Math.min(w - 1, Math.ceil(minX + ((c + 1) / cols) * bw));
      let hasInk = false;
      for (let py = y0; py <= y1 && !hasInk; py++) {
        const rowOff = py * w;
        for (let px = x0; px <= x1; px++) {
          if (imgData[(rowOff + px) * 4 + 3] >= alphaThreshold) {
            hasInk = true;
            break;
          }
        }
      }
      activeCells[r * cols + c] = hasInk;
      if (!hasInk) continue;

      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;

      const ink00 = pointNearInk(imgData, w, h, gridVertices[i00].x, gridVertices[i00].y, diagSnapRadius, inkCutoff);
      const ink10 = pointNearInk(imgData, w, h, gridVertices[i10].x, gridVertices[i10].y, diagSnapRadius, inkCutoff);
      const ink01 = pointNearInk(imgData, w, h, gridVertices[i01].x, gridVertices[i01].y, diagSnapRadius, inkCutoff);
      const ink11 = pointNearInk(imgData, w, h, gridVertices[i11].x, gridVertices[i11].y, diagSnapRadius, inkCutoff);

      let useMainDiag = (r + c) % 2 === 0;
      if (ink00 && ink11 && !(ink10 && ink01)) useMainDiag = true;
      else if (ink10 && ink01 && !(ink00 && ink11)) useMainDiag = false;
      else if (ink00 !== ink11 && ink10 === ink01) useMainDiag = false;
      else if (ink10 !== ink01 && ink00 === ink11) useMainDiag = true;

      const candTris: [number, number, number][] = useMainDiag
        ? [
            [i00, i10, i11],
            [i00, i11, i01],
          ]
        : [
            [i00, i10, i01],
            [i10, i11, i01],
          ];

      for (const tri of candTris) {
        if (
          triangleHasInk(
            imgData,
            w,
            h,
            gridVertices[tri[0]],
            gridVertices[tri[1]],
            gridVertices[tri[2]],
            triPad,
            inkCutoff
          )
        ) {
          rawTris.push(tri);
        }
      }
    }
  }

  if (rawTris.length === 0) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!activeCells[r * cols + c]) continue;
        const i00 = r * stride + c;
        const i10 = i00 + 1;
        const i01 = i00 + stride;
        const i11 = i01 + 1;
        rawTris.push([i00, i10, i11], [i00, i11, i01]);
      }
    }
  }

  // Split any triangle edges bridging an empty air gap (e.g., hair <-> hand, armpit, thighs, fingers)
  // so no topological edge ever crosses white background while preserving 100% of inked shapes.
  const gapSdfThreshold = Math.max(0.85, Math.min(1.6, minCell * 0.2));
  const edgeGapT = new Map<string, number | null>();
  const edgeSplitVerts = new Map<string, [number, number]>();

  const getEdgeGapT = (u: number, v: number): number | null => {
    const lo = Math.min(u, v);
    const hi = Math.max(u, v);
    const key = `${lo}:${hi}`;
    if (edgeGapT.has(key)) return edgeGapT.get(key) ?? null;
    const rawT = findAirGapAlongEdge(
      imgData,
      w,
      h,
      alphaThreshold,
      sdf.sample,
      gridVertices[lo],
      gridVertices[hi],
      gapSdfThreshold
    );
    edgeGapT.set(key, rawT);
    return rawT;
  };

  const getSplitPairForEdge = (u: number, v: number, tLoToHi: number): [number, number] => {
    const lo = Math.min(u, v);
    const hi = Math.max(u, v);
    const key = `${lo}:${hi}`;
    const existing = edgeSplitVerts.get(key);
    if (existing) {
      return u === lo ? existing : [existing[1], existing[0]];
    }
    const pLo = gridVertices[lo];
    const pHi = gridVertices[hi];
    const gx = pLo.x + (pHi.x - pLo.x) * tLoToHi;
    const gy = pLo.y + (pHi.y - pLo.y) * tLoToHi;
    const dLen = Math.hypot(pHi.x - pLo.x, pHi.y - pLo.y) || 1;
    const ux = (pHi.x - pLo.x) / dLen;
    const uy = (pHi.y - pLo.y) / dLen;
    const eps = Math.min(0.32, dLen * 0.04);

    const vLoSide = gridVertices.length;
    gridVertices.push({ x: gx - ux * eps, y: gy - uy * eps });
    const vHiSide = gridVertices.length;
    gridVertices.push({ x: gx + ux * eps, y: gy + uy * eps });

    edgeSplitVerts.set(key, [vLoSide, vHiSide]);
    return u === lo ? [vLoSide, vHiSide] : [vHiSide, vLoSide];
  };

  const splitTris: [number, number, number][] = [];
  for (let t = 0; t < rawTris.length; t++) {
    const tri = rawTris[t];
    const t01 = getEdgeGapT(tri[0], tri[1]);
    const t12 = getEdgeGapT(tri[1], tri[2]);
    const t20 = getEdgeGapT(tri[2], tri[0]);

    const gapFlags = [t01 !== null, t12 !== null, t20 !== null];
    const gapCount = (gapFlags[0] ? 1 : 0) + (gapFlags[1] ? 1 : 0) + (gapFlags[2] ? 1 : 0);

    if (gapCount === 0) {
      splitTris.push(tri);
      continue;
    }

    if (gapCount === 2) {
      // Exactly one vertex is across the gap from the other two!
      // Edge e_k connects tri[k] and tri[(k+1)%3]. The non-gap edge is nonGapEdgeIdx:
      const nonGapEdge = !gapFlags[0] ? 0 : !gapFlags[1] ? 1 : 2;
      const bLocal = nonGapEdge;
      const cLocal = (nonGapEdge + 1) % 3;
      const aLocal = (nonGapEdge + 2) % 3;

      const idxA = tri[aLocal];
      const idxB = tri[bLocal];
      const idxC = tri[cLocal];

      const tAB = getEdgeGapT(idxA, idxB)!;
      const tAC = getEdgeGapT(idxA, idxC)!;
      const [gAB_A, gAB_B] = getSplitPairForEdge(idxA, idxB, Math.min(idxA, idxB) === idxA ? tAB : 1 - tAB);
      const [gAC_A, gAC_C] = getSplitPairForEdge(idxA, idxC, Math.min(idxA, idxC) === idxA ? tAC : 1 - tAC);

      const candSub: [number, number, number][] = [
        [idxA, gAB_A, gAC_A],
        [idxB, idxC, gAC_C],
        [idxB, gAC_C, gAB_B],
      ];
      for (const st of candSub) {
        if (
          triangleHasInk(
            imgData,
            w,
            h,
            gridVertices[st[0]],
            gridVertices[st[1]],
            gridVertices[st[2]],
            0.25,
            inkCutoff
          )
        ) {
          splitTris.push(st);
        }
      }
      continue;
    }

    if (gapCount === 1) {
      // 1 edge crosses a gap; third vertex sits in an empty corner or right on the seam.
      const gapEdge = gapFlags[0] ? 0 : gapFlags[1] ? 1 : 2;
      const u = tri[gapEdge];
      const v = tri[(gapEdge + 1) % 3];
      const opp = tri[(gapEdge + 2) % 3];
      const tUV = getEdgeGapT(u, v)!;
      const [gU, gV] = getSplitPairForEdge(u, v, Math.min(u, v) === u ? tUV : 1 - tUV);

      // Keep whichever sub-half touches real ink and do not reconnect u & v through an empty opp vertex
      const oppNearInk = pointNearInk(
        imgData,
        w,
        h,
        gridVertices[opp].x,
        gridVertices[opp].y,
        0.9,
        inkCutoff
      );
      if (!oppNearInk) {
        const oppDupl = gridVertices.length;
        gridVertices.push({ x: gridVertices[opp].x, y: gridVertices[opp].y });
        if (
          triangleHasInk(
            imgData,
            w,
            h,
            gridVertices[u],
            gridVertices[gU],
            gridVertices[opp],
            0.25,
            inkCutoff
          )
        ) {
          splitTris.push([u, gU, opp]);
        }
        if (
          triangleHasInk(
            imgData,
            w,
            h,
            gridVertices[gV],
            gridVertices[v],
            gridVertices[oppDupl],
            0.25,
            inkCutoff
          )
        ) {
          splitTris.push([gV, v, oppDupl]);
        }
      } else {
        // opp touches ink continuously with at least one side without crossing gap
        const dU = sdf.sample(
          (gridVertices[u].x + gridVertices[opp].x) * 0.5,
          (gridVertices[u].y + gridVertices[opp].y) * 0.5
        );
        const dV = sdf.sample(
          (gridVertices[v].x + gridVertices[opp].x) * 0.5,
          (gridVertices[v].y + gridVertices[opp].y) * 0.5
        );
        if (dU <= dV) {
          splitTris.push([u, gU, opp]);
        } else {
          splitTris.push([gV, v, opp]);
        }
      }
      continue;
    }

    // All 3 edges cross air gaps: separate corners completely using midpoint triangles
    const t01Val = getEdgeGapT(tri[0], tri[1])!;
    const t12Val = getEdgeGapT(tri[1], tri[2])!;
    const t20Val = getEdgeGapT(tri[2], tri[0])!;
    const [g01_0, g01_1] = getSplitPairForEdge(
      tri[0],
      tri[1],
      tri[0] < tri[1] ? t01Val : 1 - t01Val
    );
    const [g12_1, g12_2] = getSplitPairForEdge(
      tri[1],
      tri[2],
      tri[1] < tri[2] ? t12Val : 1 - t12Val
    );
    const [g20_2, g20_0] = getSplitPairForEdge(
      tri[2],
      tri[0],
      tri[2] < tri[0] ? t20Val : 1 - t20Val
    );
    const cornerTris: [number, number, number][] = [
      [tri[0], g01_0, g20_0],
      [tri[1], g12_1, g01_1],
      [tri[2], g20_2, g12_2],
    ];
    for (const ct of cornerTris) {
      if (
        triangleHasInk(
          imgData,
          w,
          h,
          gridVertices[ct[0]],
          gridVertices[ct[1]],
          gridVertices[ct[2]],
          0.25,
          inkCutoff
        )
      ) {
        splitTris.push(ct);
      }
    }
  }

  // Fallback if splitting filtered everything
  const effectiveTris = splitTris.length > 0 ? splitTris : rawTris;

  // Compact vertices so only active mesh vertices are stored (fast WebGL & geodesic graph)
  const usedVertMap = new Int32Array(gridVertices.length).fill(-1);
  const restVertices: Point[] = [];
  const triangles: [number, number, number][] = [];

  for (let t = 0; t < effectiveTris.length; t++) {
    const [a, b, c] = effectiveTris[t];
    const pa = gridVertices[a];
    const pb = gridVertices[b];
    const pc = gridVertices[c];
    const area2 = Math.abs((pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x));
    if (area2 < 1e-3) continue;

    const remapVert = (oldIdx: number): number => {
      const existing = usedVertMap[oldIdx];
      if (existing >= 0) return existing;
      const nextIdx = restVertices.length;
      restVertices.push({ x: gridVertices[oldIdx].x, y: gridVertices[oldIdx].y });
      usedVertMap[oldIdx] = nextIdx;
      return nextIdx;
    };

    triangles.push([remapVert(a), remapVert(b), remapVert(c)]);
  }

  if (triangles.length === 0) return null;

  // Precision multi-pass SDF silhouette shrink-wrap down to ~0.6px halo
  const initialTopo = computeMeshTopology(restVertices.length, triangles, restVertices);
  const boundaryVertSet = new Set<number>();
  const contourEdgeNeighbors = new Map<number, number[]>();
  for (const [a, b] of initialTopo.contourEdges) {
    boundaryVertSet.add(a);
    boundaryVertSet.add(b);
    if (!contourEdgeNeighbors.has(a)) contourEdgeNeighbors.set(a, []);
    if (!contourEdgeNeighbors.has(b)) contourEdgeNeighbors.set(b, []);
    contourEdgeNeighbors.get(a)!.push(b);
    contourEdgeNeighbors.get(b)!.push(a);
  }

  const vertTris: number[][] = Array.from({ length: restVertices.length }, () => []);
  const origTriAreas = new Float32Array(triangles.length);
  for (let t = 0; t < triangles.length; t++) {
    const tri = triangles[t];
    const [a, b, c] = tri;
    origTriAreas[t] =
      (restVertices[b].x - restVertices[a].x) * (restVertices[c].y - restVertices[a].y) -
      (restVertices[b].y - restVertices[a].y) * (restVertices[c].x - restVertices[a].x);
    vertTris[a].push(t);
    vertTris[b].push(t);
    vertTris[c].push(t);
  }

  const safeHalo = Math.max(0.45, Math.min(1.05, minCell * 0.12));
  const maxStepPerPass = minCell * 0.72;
  const gradEps = Math.max(1, sdf.step);
  const inkGuardPad = Math.max(0.15, safeHalo * 0.3);

  const isVertexMoveSafe = (vIdx: number, candX: number, candY: number): boolean => {
    const incTris = vertTris[vIdx];
    for (let k = 0; k < incTris.length; k++) {
      const tIdx = incTris[k];
      const [a, b, c] = triangles[tIdx];
      const pa = a === vIdx ? { x: candX, y: candY } : restVertices[a];
      const pb = b === vIdx ? { x: candX, y: candY } : restVertices[b];
      const pc = c === vIdx ? { x: candX, y: candY } : restVertices[c];
      const newArea = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x);
      if (
        origTriAreas[tIdx] * newArea <= 0 ||
        Math.abs(newArea) < Math.abs(origTriAreas[tIdx]) * 0.045
      ) {
        return false;
      }
    }
    const cNbs = contourEdgeNeighbors.get(vIdx);
    if (cNbs) {
      for (let n = 0; n < cNbs.length; n++) {
        const nb = restVertices[cNbs[n]];
        if (sdf.edgeCrossesInk(candX, candY, nb.x, nb.y, inkGuardPad)) {
          return false;
        }
      }
    }
    return true;
  };

  for (let pass = 0; pass < 5; pass++) {
    for (const vIdx of boundaryVertSet) {
      const v = restVertices[vIdx];
      const d = sdf.sample(v.x, v.y);
      if (d <= safeHalo + 0.15) continue;

      let dirX = -(sdf.sample(v.x + gradEps, v.y) - sdf.sample(v.x - gradEps, v.y));
      let dirY = -(sdf.sample(v.x, v.y + gradEps) - sdf.sample(v.x, v.y - gradEps));
      let gLen = Math.hypot(dirX, dirY);

      if (gLen < 1e-4) {
        // Fallback 8-direction scan when sitting on a flat chamfer plateau
        let bestNbD = d;
        let bx = 0;
        let by = 0;
        const probeR = gradEps * 1.5;
        for (let aIdx = 0; aIdx < 8; aIdx++) {
          const ang = (aIdx * Math.PI) / 4;
          const ox = Math.cos(ang);
          const oy = Math.sin(ang);
          const sd = sdf.sample(v.x + ox * probeR, v.y + oy * probeR);
          if (sd < bestNbD) {
            bestNbD = sd;
            bx = ox;
            by = oy;
          }
        }
        dirX = bx;
        dirY = by;
        gLen = Math.hypot(dirX, dirY);
      }
      if (gLen < 1e-4) continue;

      dirX /= gLen;
      dirY /= gLen;
      const targetTravel = Math.min(maxStepPerPass, Math.max(0, d - safeHalo));
      if (targetTravel < 0.25) continue;

      for (const frac of [1, 0.72, 0.48, 0.28, 0.14]) {
        const travel = targetTravel * frac;
        const candX = Math.max(minX, Math.min(maxX, v.x + dirX * travel));
        const candY = Math.max(minY, Math.min(maxY, v.y + dirY * travel));
        if (sdf.sample(candX, candY) < safeHalo) continue;
        if (isVertexMoveSafe(vIdx, candX, candY)) {
          restVertices[vIdx] = { x: candX, y: candY };
          break;
        }
      }
    }
  }

  // Two gentle contour fairing passes to convert stair-step corners into crisp smooth outlines
  for (let fairPass = 0; fairPass < 2; fairPass++) {
    const smoothedUpdates = new Map<number, Point>();
    for (const vIdx of boundaryVertSet) {
      const cNbs = contourEdgeNeighbors.get(vIdx);
      if (!cNbs || cNbs.length !== 2) continue;
      const v = restVertices[vIdx];
      const pA = restVertices[cNbs[0]];
      const pB = restVertices[cNbs[1]];
      const midX = (pA.x + pB.x) * 0.5;
      const midY = (pA.y + pB.y) * 0.5;
      const candX = v.x + (midX - v.x) * 0.28;
      const candY = v.y + (midY - v.y) * 0.28;
      if (sdf.sample(candX, candY) < safeHalo * 0.85) continue;
      if (isVertexMoveSafe(vIdx, candX, candY)) {
        smoothedUpdates.set(vIdx, { x: candX, y: candY });
      }
    }
    for (const [vIdx, pt] of smoothedUpdates) {
      restVertices[vIdx] = pt;
    }
  }

  const finalTopo = computeMeshTopology(restVertices.length, triangles, restVertices);

  return {
    layerId,
    bounds: { x: minX, y: minY, width: bw, height: bh },
    cols,
    rows,
    restVertices,
    activeCells,
    triangles,
    triangleRegionIds: finalTopo.triangleRegionIds,
    vertexRegionIds: finalTopo.vertexRegionIds,
    regionCount: finalTopo.regionCount,
    contourEdges: finalTopo.contourEdges,
    cutSeamEdges: [],
    cutLines: [],
  };
}

// ============================================================================
// CACHED GEODESIC & AIR-GAP-ISOLATED SKINNING ENGINE
// ============================================================================

interface CachedMeshGraph {
  triCount: number;
  vertCount: number;
  adjVerts: Int32Array[];
  adjLens: Float32Array[];
  avgEdgeLen: number;
  regionCentroids: Point[];
}

interface CachedGeodesicWeights {
  sig: string;
  // Dense compact skinning table per vertex: topK segment indices & normalized weights
  segCount: number;
  segKeys: string[]; // `${parent.id}->${child.id}` matching order
  vertSegIndices: Int32Array[];
  vertSegWeights: Float32Array[];
}

const meshGraphCache = new WeakMap<object, CachedMeshGraph>();
const meshWeightCache = new WeakMap<object, CachedGeodesicWeights>();

function getOrBuildMeshGraph(mesh: PuppetMeshGeometryLike): CachedMeshGraph {
  const cached = meshGraphCache.get(mesh);
  const vertCount = mesh.restVertices.length;
  const triCount = mesh.triangles.length;
  if (cached && cached.triCount === triCount && cached.vertCount === vertCount) {
    return cached;
  }

  const edgeSets: Map<number, number>[] = Array.from({ length: vertCount }, () => new Map());
  let edgeSum = 0;
  let edgeCount = 0;

  const addUndirected = (u: number, v: number) => {
    if (u === v || edgeSets[u].has(v)) return;
    const pu = mesh.restVertices[u];
    const pv = mesh.restVertices[v];
    const len = Math.max(0.1, Math.hypot(pv.x - pu.x, pv.y - pu.y));
    edgeSets[u].set(v, len);
    edgeSets[v].set(u, len);
    edgeSum += len;
    edgeCount += 1;
  };

  for (let t = 0; t < triCount; t++) {
    const [a, b, c] = mesh.triangles[t];
    addUndirected(a, b);
    addUndirected(b, c);
    addUndirected(c, a);
  }

  const adjVerts: Int32Array[] = new Array(vertCount);
  const adjLens: Float32Array[] = new Array(vertCount);
  for (let i = 0; i < vertCount; i++) {
    const m = edgeSets[i];
    const vs = new Int32Array(m.size);
    const ls = new Float32Array(m.size);
    let idx = 0;
    for (const [nb, len] of m) {
      vs[idx] = nb;
      ls[idx] = len;
      idx++;
    }
    adjVerts[i] = vs;
    adjLens[i] = ls;
  }

  const regionCount = Math.max(1, mesh.regionCount || 1);
  const regSumX = new Float64Array(regionCount);
  const regSumY = new Float64Array(regionCount);
  const regCnt = new Int32Array(regionCount);
  for (let i = 0; i < vertCount; i++) {
    const r = regionCount > 1 ? (mesh.vertexRegionIds[i] ?? 0) : 0;
    if (r >= 0 && r < regionCount) {
      regSumX[r] += mesh.restVertices[i].x;
      regSumY[r] += mesh.restVertices[i].y;
      regCnt[r] += 1;
    }
  }
  const regionCentroids: Point[] = [];
  for (let r = 0; r < regionCount; r++) {
    regionCentroids.push(
      regCnt[r] > 0
        ? { x: regSumX[r] / regCnt[r], y: regSumY[r] / regCnt[r] }
        : { x: 0, y: 0 }
    );
  }

  const built: CachedMeshGraph = {
    triCount,
    vertCount,
    adjVerts,
    adjLens,
    avgEdgeLen: edgeCount > 0 ? edgeSum / edgeCount : 8,
    regionCentroids,
  };
  meshGraphCache.set(mesh, built);
  return built;
}

function segmentsCross2D(a: Point, b: Point, c: Point, d: Point): boolean {
  const ccw = (p1: Point, p2: Point, p3: Point) =>
    (p3.y - p1.y) * (p2.x - p1.x) - (p2.y - p1.y) * (p3.x - p1.x);
  const d1 = ccw(a, b, c);
  const d2 = ccw(a, b, d);
  const d3 = ccw(c, d, a);
  const d4 = ccw(c, d, b);
  return (
    ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
    ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
  );
}

/**
 * Min-heap multi-source Dijkstra restricted to mesh vertices in `targetRegion` (or all if -1).
 */
function runMeshGeodesicDijkstra(
  graph: CachedMeshGraph,
  mesh: PuppetMeshGeometryLike,
  segAx: number,
  segAy: number,
  segBx: number,
  segBy: number,
  targetRegion: number,
  seedRadius: number
): Float32Array {
  const n = graph.vertCount;
  const regionCount = Math.max(1, mesh.regionCount || 1);
  const dist = new Float32Array(n).fill(Infinity);

  // Reusable small min-heap using parallel arrays
  const heapV: number[] = [];
  const heapD: number[] = [];
  const push = (v: number, d: number) => {
    let i = heapV.length;
    heapV.push(v);
    heapD.push(d);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapD[p] <= d) break;
      heapV[i] = heapV[p];
      heapD[i] = heapD[p];
      i = p;
    }
    heapV[i] = v;
    heapD[i] = d;
  };
  const pop = (): [number, number] => {
    const topV = heapV[0];
    const topD = heapD[0];
    const lastV = heapV.pop()!;
    const lastD = heapD.pop()!;
    if (heapV.length > 0) {
      let i = 0;
      const len = heapV.length;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        if (l >= len) break;
        let small = l;
        if (r < len && heapD[r] < heapD[l]) small = r;
        if (lastD <= heapD[small]) break;
        heapV[i] = heapV[small];
        heapD[i] = heapD[small];
        i = small;
      }
      heapV[i] = lastV;
      heapD[i] = lastD;
    }
    return [topV, topD];
  };

  let bestFallbackA = -1;
  let bestFallbackAD = Infinity;
  let bestFallbackB = -1;
  let bestFallbackBD = Infinity;

  for (let i = 0; i < n; i++) {
    if (regionCount > 1 && targetRegion >= 0 && (mesh.vertexRegionIds[i] ?? 0) !== targetRegion) {
      continue;
    }
    const v = mesh.restVertices[i];
    const d = distToSegment2D(v.x, v.y, segAx, segAy, segBx, segBy);
    if (d <= seedRadius) {
      dist[i] = d;
      push(i, d);
    }
    if (d < bestFallbackAD) {
      bestFallbackBD = bestFallbackAD;
      bestFallbackB = bestFallbackA;
      bestFallbackAD = d;
      bestFallbackA = i;
    } else if (d < bestFallbackBD) {
      bestFallbackBD = d;
      bestFallbackB = i;
    }
  }

  // If thin limb/island fell just outside seedRadius, seed nearest 2 vertices in that region
  if (heapV.length === 0) {
    if (bestFallbackA >= 0) {
      dist[bestFallbackA] = bestFallbackAD;
      push(bestFallbackA, bestFallbackAD);
    }
    if (bestFallbackB >= 0) {
      dist[bestFallbackB] = bestFallbackBD;
      push(bestFallbackB, bestFallbackBD);
    }
  }

  while (heapV.length > 0) {
    const [u, d] = pop();
    if (d > dist[u]) continue;
    const nbs = graph.adjVerts[u];
    const lens = graph.adjLens[u];
    for (let k = 0; k < nbs.length; k++) {
      const nb = nbs[k];
      if (
        regionCount > 1 &&
        targetRegion >= 0 &&
        (mesh.vertexRegionIds[nb] ?? 0) !== targetRegion
      ) {
        continue;
      }
      const nd = d + lens[k];
      if (nd < dist[nb]) {
        dist[nb] = nd;
        push(nb, nd);
      }
    }
  }

  return dist;
}

export function findMeshRegionAtRestPointCore(
  mesh: PuppetMeshGeometryLike,
  x: number,
  y: number
): number {
  if ((mesh.regionCount || 1) <= 1 || mesh.restVertices.length === 0) return 0;
  let bestIdx = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < mesh.restVertices.length; i++) {
    const rv = mesh.restVertices[i];
    const dx = rv.x - x;
    const dy = rv.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }
  return mesh.vertexRegionIds[bestIdx] ?? 0;
}

/**
 * Computes deformed mesh vertices using cached Mesh-Graph Geodesic + Air-Gap Detour Penalty skinning.
 * Moving an arm near hair or opposite leg will NOT pull across white gaps because geodesic path distance
 * through connected silhouette ink dwarfs short Euclidean air-gap distances.
 */
export function computeDeformedMeshVerticesCore(
  mesh: PuppetMeshGeometryLike,
  bones: BoneNode[],
  falloffPad = 12,
  falloffPower = 2.8
): Point[] {
  const verts = mesh.restVertices;
  if (bones.length === 0 || !hasMovedBonesCore(bones)) {
    return verts.map((v) => ({ x: v.x, y: v.y }));
  }

  const regionCount = Math.max(1, mesh.regionCount || 1);
  const boneMap = new Map<string, BoneNode>();
  const boneRegionMap = new Map<string, number>();

  for (const b of bones) {
    boneMap.set(b.id, b);
    const reg =
      typeof b.regionId === 'number' && b.regionId >= 0 && b.regionId < regionCount
        ? b.regionId
        : findMeshRegionAtRestPointCore(mesh, b.restX, b.restY);
    boneRegionMap.set(b.id, reg);
  }

  const hasOwnLayerBones = bones.some((b) => b.layerId === mesh.layerId);
  const bonesByRegion = new Map<number, BoneNode[]>();
  for (const b of bones) {
    const r = boneRegionMap.get(b.id) ?? 0;
    if (!bonesByRegion.has(r)) bonesByRegion.set(r, []);
    bonesByRegion.get(r)!.push(b);
  }

  interface SegTransform {
    key: string;
    parent: BoneNode;
    child: BoneNode;
    pReg: number;
    cReg: number;
    rCos: number;
    rSin: number;
    cCos: number;
    cSin: number;
    stretch: number;
    perpScale: number;
    layerWeight: number;
  }

  const cutLines = mesh.cutLines || [];
  const allSegs: SegTransform[] = [];
  for (const b of bones) {
    if (!b.parentId) continue;
    const p = boneMap.get(b.parentId);
    if (!p) continue;
    const pReg = boneRegionMap.get(p.id) ?? 0;
    const cReg = boneRegionMap.get(b.id) ?? 0;

    // Never allow a bone segment separated by a user scissor cut line to deform across the cut
    if (regionCount > 1 && pReg !== cReg && cutLines.length > 0) {
      const crossesExplicitCut = cutLines.some((cl) =>
        segmentsCross2D(
          cl.a,
          cl.b,
          { x: p.restX, y: p.restY },
          { x: b.restX, y: b.restY }
        )
      );
      if (crossesExplicitCut) continue;
    }

    const rdx = b.restX - p.restX;
    const rdy = b.restY - p.restY;
    const rAngle = Math.atan2(rdy, rdx);
    const rLen = Math.hypot(rdx, rdy) || 1;

    const cdx = b.x - p.x;
    const cdy = b.y - p.y;
    const cLen = Math.hypot(cdx, cdy) || 1;
    const cAngle = Math.atan2(cdy, cdx);

    const stretch = Math.max(0.84, Math.min(1.2, cLen / rLen));
    const perpScale = 1 + (stretch - 1) * 0.35;

    let layerWeight = 1;
    if (hasOwnLayerBones) {
      const pMatch = p.layerId === mesh.layerId;
      const cMatch = b.layerId === mesh.layerId;
      if (pMatch && cMatch) layerWeight = 4.0;
      else if (pMatch || cMatch) layerWeight = 1.5;
      else layerWeight = 0.08;
    }

    allSegs.push({
      key: `${p.id}->${b.id}`,
      parent: p,
      child: b,
      pReg,
      cReg,
      rCos: Math.cos(-rAngle),
      rSin: Math.sin(-rAngle),
      cCos: Math.cos(cAngle),
      cSin: Math.sin(cAngle),
      stretch,
      perpScale,
      layerWeight,
    });
  }

  // If there are segments, compute or reuse cached geodesic + air-gap-penalty skinning weights
  const effPad = Math.max(4, Math.min(14, falloffPad));
  const effPower = Math.max(2.5, Math.min(4.0, falloffPower));

  let skinTable: CachedGeodesicWeights | null = null;
  if (allSegs.length > 0 && mesh.triangles && mesh.triangles.length > 0) {
    const restSig =
      `${mesh.triangles.length}:${verts.length}:${effPad.toFixed(1)}:${effPower.toFixed(2)}:` +
      allSegs
        .map(
          (s) =>
            `${s.key}:${Math.round(s.parent.restX * 4)},${Math.round(s.parent.restY * 4)}->${Math.round(s.child.restX * 4)},${Math.round(s.child.restY * 4)}@${s.pReg},${s.cReg},${s.layerWeight}`
        )
        .join('|');

    const cachedWeights = meshWeightCache.get(mesh);
    if (cachedWeights && cachedWeights.sig === restSig) {
      skinTable = cachedWeights;
    } else {
      const graph = getOrBuildMeshGraph(mesh);
      const seedRadius = Math.max(graph.avgEdgeLen * 1.15, 6);

      // Map which segments participate in each region
      const segsInRegion = new Map<number, number[]>();
      for (let r = 0; r < regionCount; r++) segsInRegion.set(r, []);

      for (let sIdx = 0; sIdx < allSegs.length; sIdx++) {
        const s = allSegs[sIdx];
        if (regionCount <= 1) {
          segsInRegion.get(0)!.push(sIdx);
        } else {
          segsInRegion.get(s.cReg)?.push(sIdx);
          if (s.pReg !== s.cReg) {
            // Only attach parent-region if not separated by scissor cut line
            segsInRegion.get(s.pReg)?.push(sIdx);
          }
        }
      }

      // Build per-(region, segIdx) geodesic distance tables
      const geoByRegionSeg = new Map<number, Map<number, Float32Array>>();
      for (let r = 0; r < regionCount; r++) {
        const list = segsInRegion.get(r)!;
        if (list.length === 0) continue;
        const map = new Map<number, Float32Array>();
        for (const sIdx of list) {
          const s = allSegs[sIdx];
          map.set(
            sIdx,
            runMeshGeodesicDijkstra(
              graph,
              mesh,
              s.parent.restX,
              s.parent.restY,
              s.child.restX,
              s.child.restY,
              r,
              seedRadius
            )
          );
        }
        geoByRegionSeg.set(r, map);
      }

      const vertSegIndices: Int32Array[] = new Array(verts.length);
      const vertSegWeights: Float32Array[] = new Array(verts.length);

      for (let i = 0; i < verts.length; i++) {
        const v = verts[i];
        const vReg = regionCount > 1 ? (mesh.vertexRegionIds[i] ?? 0) : 0;
        const regSegList = segsInRegion.get(vReg);
        const regGeoMap = geoByRegionSeg.get(vReg);

        if (regSegList && regSegList.length > 0 && regGeoMap) {
          // Compute weights with massive air-gap detour penalty + top-K sparsity
          const rawW: { sIdx: number; w: number }[] = [];
          let maxW = 0;
          for (let k = 0; k < regSegList.length; k++) {
            const sIdx = regSegList[k];
            const s = allSegs[sIdx];
            const euclid = distToSegment2D(
              v.x,
              v.y,
              s.parent.restX,
              s.parent.restY,
              s.child.restX,
              s.child.restY
            );
            const geo = regGeoMap.get(sIdx)![i];
            let effectiveDist = euclid;
            if (Number.isFinite(geo)) {
              const detour = Math.max(0, geo - euclid);
              effectiveDist = geo + detour * 2.5;
            } else {
              effectiveDist = euclid + 1000;
            }
            const w = s.layerWeight / Math.pow(effectiveDist + effPad, effPower);
            if (w > maxW) maxW = w;
            rawW.push({ sIdx, w });
          }

          // Prune negligible weights (< 1.2% of dominant bone) & keep top 4 influences
          const cutoff = maxW * 0.012;
          const kept = rawW
            .filter((item) => item.w >= cutoff)
            .sort((a, b) => b.w - a.w)
            .slice(0, 4);

          let sumW = 0;
          for (const item of kept) sumW += item.w;
          const idxArr = new Int32Array(kept.length);
          const wArr = new Float32Array(kept.length);
          for (let k = 0; k < kept.length; k++) {
            idxArr[k] = kept[k].sIdx;
            wArr[k] = sumW > 0 ? kept[k].w / sumW : 1 / Math.max(1, kept.length);
          }
          vertSegIndices[i] = idxArr;
          vertSegWeights[i] = wArr;
          continue;
        }

        // Un-rigged small island (0 bones inside this island):
        // Check if this island has no point bones either; if truly un-boned floating detail
        // (e.g., eyebrow/eye/accessory separated by AA white border), bind to nearest segment by island centroid.
        const regBones = bonesByRegion.get(vReg);
        if ((!regBones || regBones.length === 0) && cutLines.length === 0) {
          const cent = graph.regionCentroids[vReg] || v;
          let bestS = 0;
          let bestD = Infinity;
          for (let sIdx = 0; sIdx < allSegs.length; sIdx++) {
            const s = allSegs[sIdx];
            const d = distToSegment2D(
              cent.x,
              cent.y,
              s.parent.restX,
              s.parent.restY,
              s.child.restX,
              s.child.restY
            );
            if (d < bestD) {
              bestD = d;
              bestS = sIdx;
            }
          }
          vertSegIndices[i] = new Int32Array([bestS]);
          vertSegWeights[i] = new Float32Array([1]);
        } else {
          vertSegIndices[i] = new Int32Array(0);
          vertSegWeights[i] = new Float32Array(0);
        }
      }

      skinTable = {
        sig: restSig,
        segCount: allSegs.length,
        segKeys: allSegs.map((s) => s.key),
        vertSegIndices,
        vertSegWeights,
      };
      meshWeightCache.set(mesh, skinTable);
    }
  }

  const deformed = new Array<Point>(verts.length);

  for (let i = 0; i < verts.length; i++) {
    const v = verts[i];

    if (skinTable && skinTable.vertSegIndices[i].length > 0) {
      const sIdxs = skinTable.vertSegIndices[i];
      const sWs = skinTable.vertSegWeights[i];
      let sumX = 0;
      let sumY = 0;
      for (let k = 0; k < sIdxs.length; k++) {
        const s = allSegs[sIdxs[k]];
        const w = sWs[k];
        const vx = v.x - s.parent.restX;
        const vy = v.y - s.parent.restY;
        const lx = (vx * s.rCos - vy * s.rSin) * s.stretch;
        const ly = (vx * s.rSin + vy * s.rCos) * s.perpScale;
        const tx = s.parent.x + (lx * s.cCos - ly * s.cSin);
        const ty = s.parent.y + (lx * s.cSin + ly * s.cCos);
        sumX += tx * w;
        sumY += ty * w;
      }
      deformed[i] = { x: sumX, y: sumY };
      continue;
    }

    // Fallback for meshes with point-only bones (no parent->child segments) or manual point pins
    const vReg = regionCount > 1 ? (mesh.vertexRegionIds[i] ?? 0) : 0;
    const regBones = bonesByRegion.get(vReg);
    if (!regBones || regBones.length === 0) {
      deformed[i] = { x: v.x, y: v.y };
    } else if (regBones.length === 1) {
      const b = regBones[0];
      deformed[i] = {
        x: v.x + (b.x - b.restX),
        y: v.y + (b.y - b.restY),
      };
    } else {
      let sumX = 0;
      let sumY = 0;
      let totalW = 0;
      for (const b of regBones) {
        const d = Math.hypot(v.x - b.restX, v.y - b.restY);
        const w = 1 / Math.pow(d + effPad, effPower);
        sumX += (v.x + (b.x - b.restX)) * w;
        sumY += (v.y + (b.y - b.restY)) * w;
        totalW += w;
      }
      deformed[i] = { x: sumX / (totalW || 1), y: sumY / (totalW || 1) };
    }
  }

  return deformed;
}
